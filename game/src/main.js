// Sigilfall entry point: campaign flow, event animation, stage scaling.
// Rules settle in duel-state.js; this file turns their event list into
// sound, floaters and card flight, and routes the draft pick.

import { newCampaign, startDuel, playCard, endTurn, nextRival, restartCampaign, toggleAim } from './duel-state.js';
import { pickDraft } from './draft.js';
import { offerRoads, pickRoad } from './route.js';
import { renderTitle, renderTable, renderEnd, showScreen } from './render-table.js';
import { flyPlayedCard, spawnFloater, flashPlate, shatterGuard, pulseChain, sigilBurst } from './fx.js';
import { STATUS_DEFS } from './status-effects.js';
import { bindInput } from './input.js';
import { playSound, toggleMute, isMuted } from './audio.js';
import { stageShot } from './stage-shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 20261218;
const shot = params.get('shot');
const campaign = newCampaign(seed);
let focusedIndex = -1;
let busy = false;

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

function draw(freshDeal) {
  if (campaign.screen === 'title') {
    renderTitle(campaign);
    showScreen('title');
  } else if (campaign.screen === 'table') {
    renderTable(campaign, { focusedIndex, freshDeal });
    showScreen('table');
  } else {
    renderEnd(campaign);
    showScreen('end');
  }
}

const PLATE_SPOT = { foe: [150, 128], you: [150, 566] };

function animateEvents(events) {
  for (const event of events || []) {
    if (event.type === 'play') {
      playSound(event.chain >= 2 ? 'chain' : 'snap');
      if (event.chain >= 2) pulseChain();
    }
    if (event.type === 'counter') {
      playSound('counter');
      spawnFloater('COUNTER +3', '#ffd257', 520, 300, true);
    }
    if (event.type === 'damage') {
      playSound('hit');
      flashPlate(event.side, 'hit');
      const [x, y] = PLATE_SPOT[event.side];
      spawnFloater(`-${event.amount}`, event.side === 'foe' ? '#ff8a5c' : '#ff5a6e', x, y, event.amount >= 10);
      if (event.brokeShield) { playSound('shatter'); shatterGuard(event.side); }
    }
    if (event.type === 'thorns') {
      playSound('thorns');
      flashPlate(event.side, 'hit');
      const [x, y] = PLATE_SPOT[event.side];
      spawnFloater(`✜ -${event.amount}`, '#54d96a', x + 130, y + 34);
    }
    if (event.type === 'burnTick') {
      playSound('burn');
      flashPlate(event.side, 'hit');
      const [x, y] = PLATE_SPOT[event.side];
      spawnFloater(`♨ -${event.amount}`, '#ff8a3c', x + 130, y);
    }
    if (event.type === 'regenTick' || event.type === 'mend') {
      playSound(event.type === 'mend' ? 'mend' : 'regen');
      flashPlate(event.side, 'mend');
      const [x, y] = PLATE_SPOT[event.side];
      spawnFloater(`+${event.amount} ♥`, '#7be495', x, y);
    }
    if (event.type === 'status') {
      const def = STATUS_DEFS[event.key];
      playSound(event.key === 'burn' ? 'burn' : event.key === 'regen' ? 'regen' : event.key === 'thorns' ? 'thorns' : 'chain');
      const [x, y] = PLATE_SPOT[event.side];
      spawnFloater(`${def.mark} ${def.name} ×${event.stacks}`, def.color, x + 40, y + 64);
    }
    if (event.type === 'guard') playSound('guard');
    if (event.type === 'summon') {
      playSound('draft');
      const y = event.side === 'you' ? 452 : 252;
      spawnFloater(`♞ ${event.name} ⚔${event.atk} ♥${event.hp}`, event.side === 'you' ? '#a8e6c3' : '#ffb59a', 470, y, true);
    }
    if (event.type === 'wardenClash') {
      playSound(event.fell ? 'shatter' : 'hit');
      const y = event.side === 'you' ? 252 : 452;
      spawnFloater(event.fell ? `♞ ${event.target} FALLS` : `⚔ -${event.amount} ${event.target}`,
        event.side === 'you' ? '#ffd257' : '#ff8a5c', 500, y, event.fell);
    }
    if (event.type === 'wardenHit') {
      playSound('hit');
      const hurtSide = event.side === 'you' ? 'foe' : 'you';
      flashPlate(hurtSide, 'hit');
      const [x, y] = PLATE_SPOT[hurtSide];
      spawnFloater(`♞ -${event.amount}`, event.side === 'you' ? '#ffd257' : '#ff5a6e', x, y, event.amount >= 6);
      if (event.brokeShield) { playSound('shatter'); shatterGuard(hurtSide); }
    }
    if (event.type === 'surge') spawnFloater('SIGIL SURGE', '#ffd257', 500, 330, true);
    if (event.type === 'phase') {
      playSound('shatter');
      spawnFloater(`♛ PHASE ${['I', 'II', 'III'][event.phase - 1]} · ${event.house.toUpperCase()}`, '#ffd257', 430, 210, true);
    }
    if (event.type === 'over') {
      playSound(event.result === 'win' ? 'win' : 'loss');
      if (event.result === 'win') setTimeout(sigilBurst, 120);
    }
  }
}

function afterAction(events) {
  animateEvents(events);
  const handSize = campaign.duel ? campaign.duel.you.hand.length : 0;
  focusedIndex = Math.max(0, Math.min(focusedIndex, handSize - 1));
  draw(false);
}

const handlers = {
  start() {
    playSound('deal');
    startDuel(campaign);
    focusedIndex = 0;
    draw(true);
  },
  playCard(index) {
    if (busy || campaign.screen !== 'table') return;
    const handNode = document.getElementById('your-hand');
    const cardNode = handNode.children[index];
    const fromRect = cardNode ? cardNode.getBoundingClientRect() : null;
    const cardHtml = cardNode ? cardNode.outerHTML : null;
    const events = playCard(campaign, index);
    if (!events) { playSound('denied'); return; }
    focusedIndex = index;
    afterAction(events);
    if (campaign.screen === 'table' && fromRect) {
      const slotCard = document.querySelector('#you-slot .card');
      const stageRect = document.getElementById('stage').getBoundingClientRect();
      if (slotCard) flyPlayedCard(cardHtml, fromRect, slotCard.getBoundingClientRect(), stageRect);
    }
  },
  toggleAim() {
    if (campaign.screen !== 'table') return;
    if (toggleAim(campaign)) {
      playSound('snap');
      draw(false);
    } else {
      playSound('denied');
    }
  },
  pickDraft(index) {
    if (campaign.screen === 'road') { handlers.pickRoad(index); return; }
    if (campaign.screen !== 'win') return;
    const line = pickDraft(campaign, index);
    if (!line) { playSound('denied'); return; }
    campaign.draftLog = line;
    playSound('draft');
    offerRoads(campaign);
    draw(false);
  },
  pickRoad(index) {
    if (campaign.screen !== 'road') return;
    const line = pickRoad(campaign, index);
    if (!line) { playSound('denied'); return; }
    playSound('deal');
    nextRival(campaign);
    focusedIndex = 0;
    draw(true);
  },
  numberKey(index) {
    if (campaign.screen === 'win' || campaign.screen === 'road') handlers.pickDraft(index);
    else handlers.playCard(index);
  },
  endTurn() {
    if (busy || campaign.screen !== 'table') return;
    busy = true;
    const events = endTurn(campaign);
    afterAction(events);
    playSound('deal');
    setTimeout(() => { busy = false; }, 350);
  },
  endTurnOrAdvance() {
    if (campaign.screen === 'table') handlers.endTurn();
    else if (campaign.screen !== 'win' && campaign.screen !== 'road') handlers.advance();
  },
  confirm() {
    if (campaign.screen === 'title') handlers.start();
    else if (campaign.screen === 'table') handlers.playCard(Math.max(0, focusedIndex));
    else if (campaign.screen !== 'win' && campaign.screen !== 'road') handlers.advance();
  },
  advance() {
    if (campaign.screen === 'loss' || campaign.screen === 'champion') {
      restartCampaign(campaign);
      focusedIndex = 0;
      draw(true);
    } else if (campaign.screen === 'title') {
      handlers.start();
    }
  },
  focusCard(index) {
    if (focusedIndex !== index) {
      focusedIndex = index;
      if (campaign.screen === 'table') draw(false);
    }
  },
  moveFocus(step) {
    if (campaign.screen !== 'table') return;
    const size = campaign.duel.you.hand.length;
    if (size === 0) return;
    focusedIndex = focusedIndex < 0 ? 0 : (focusedIndex + step + size) % size;
    draw(false);
  },
  toggleMute() {
    const nowMuted = toggleMute();
    document.getElementById('mute-button').textContent = nowMuted ? 'SOUND OFF' : 'SOUND ON';
  },
  restart() {
    if (campaign.screen === 'title') return;
    restartCampaign(campaign);
    focusedIndex = 0;
    draw(true);
  },
};

bindInput(handlers);
if (isMuted()) document.getElementById('mute-button').textContent = 'SOUND OFF';

if (shot) {
  stageShot(campaign, shot);
  draw(false);
} else {
  draw(false);
}
