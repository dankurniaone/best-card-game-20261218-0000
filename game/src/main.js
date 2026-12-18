// Sigilfall entry point: campaign flow, event animation, stage scaling.

import { newCampaign, startDuel, playCard, endTurn, nextRival, restartCampaign } from './duel-state.js';
import { renderTitle, renderTable, renderEnd, showScreen, spawnFloater, shakePlate } from './render-table.js';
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
    renderTitle();
    showScreen('title');
  } else if (campaign.screen === 'table') {
    renderTable(campaign, { focusedIndex, freshDeal });
    showScreen('table');
  } else {
    renderEnd(campaign);
    showScreen('end');
  }
}

function animateEvents(events) {
  for (const event of events || []) {
    if (event.type === 'play') playSound('snap');
    if (event.type === 'damage' && event.side === 'foe') {
      playSound('hit');
      shakePlate('foe');
      spawnFloater(`-${event.amount}`, '#ff8a5c', 170, 120);
    }
    if (event.type === 'damage' && event.side === 'you') {
      playSound('hit');
      shakePlate('you');
      spawnFloater(`-${event.amount}`, '#ff5a6e', 170, 470);
    }
    if (event.type === 'mend') {
      playSound('mend');
      spawnFloater(`+${event.amount} ♥`, '#7be495', event.side === 'foe' ? 170 : 170, event.side === 'foe' ? 120 : 470);
    }
    if (event.type === 'guard') playSound('guard');
    if (event.type === 'surge') spawnFloater('SIGIL SURGE', '#ffd257', 520, 330);
    if (event.type === 'over') playSound(event.result === 'win' ? 'win' : 'loss');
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
    const events = playCard(campaign, index);
    if (!events) { playSound('denied'); return; }
    focusedIndex = index;
    afterAction(events);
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
    else handlers.advance();
  },
  confirm() {
    if (campaign.screen === 'title') handlers.start();
    else if (campaign.screen === 'table') handlers.playCard(Math.max(0, focusedIndex));
    else handlers.advance();
  },
  advance() {
    if (campaign.screen === 'win') {
      nextRival(campaign);
      focusedIndex = 0;
      draw(true);
    } else if (campaign.screen === 'loss' || campaign.screen === 'champion') {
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
