// Drawing the table from duel state: plates, intent banner, both hands,
// played slots, chain meter and the end screens. No rules live here.

import { CARD_BY_ID, SIGILS, KIND_MARK } from './cards.js';
import { sigilSvg, cardFaceHtml, cardBackHtml } from './card-art.js';
import { INTENT_LABEL, counterBonus } from './opponent-ai.js';

const el = (id) => document.getElementById(id);

export function showScreen(name) {
  el('screen-title').classList.toggle('hidden', name !== 'title');
  el('screen-table').classList.toggle('hidden', name !== 'table');
  el('screen-end').classList.toggle('hidden', name !== 'end');
}

export function renderTitle() {
  el('title-sigils').innerHTML = ['ember', 'tide', 'thorn', 'gale'].map((s) => sigilSvg(s)).join('');
  const showcase = ['magma-fall', 'glass-wave', 'old-growth', 'tempest-crown'];
  el('title-cards').innerHTML = showcase.map((id) => {
    const card = CARD_BY_ID[id];
    return `<div class="card" style="border-color:${SIGILS[card.sigil].deep}">${cardFaceHtml(card, { kindMark: KIND_MARK[card.kind] })}</div>`;
  }).join('');
}

function plateHtml(name, sub, duelist, extraRow) {
  const pct = Math.max(0, Math.round((duelist.life / duelist.maxLife) * 100));
  return `
    <div class="plate-name">${name}</div>
    <div class="plate-sub">${sub}</div>
    <div class="life-row">
      <span class="life-heart">♥</span>
      <span class="life-number">${duelist.life}</span>
      <span class="life-max">/ ${duelist.maxLife}</span>
      <span class="shield-chip">⛨ ${duelist.shield}</span>
    </div>
    <div class="life-bar"><div class="life-fill" style="width:${pct}%"></div></div>
    ${extraRow || ''}`;
}

function intentHtml(duel) {
  const intent = duel.intent;
  const house = SIGILS[intent.sigil];
  const counterHouse = Object.values(SIGILS).find((h) => h.beats === intent.sigil);
  const shown = Math.max(0, intent.power - duel.weakened);
  return `
    <div class="intent-kicker">⚠ NEXT MOVE — READ IT, COUNTER IT</div>
    <div class="intent-main">
      ${sigilSvg(intent.sigil)}
      <span class="intent-text" style="color:${house.pale}">${house.name.toUpperCase()} ${INTENT_LABEL[intent.kind]}</span>
      <span class="intent-number">${shown}</span>
    </div>
    <div class="intent-counter">A <b>${counterHouse.name}</b> strike counters for +3${duel.weakened ? ` · weakened by ${duel.weakened}` : ''}</div>`;
}

function foeHandHtml(duel) {
  const backs = Array.from({ length: duel.foe.handCount }, () =>
    `<div class="card-back">${cardBackHtml()}</div>`).join('');
  return `<div class="foe-hand-label">RIVAL HAND · ${duel.foe.handCount} CARDS</div><div class="foe-backs">${backs}</div>`;
}

function playedSlotHtml(label, cardId, foeCard) {
  let inner = '<div class="slot-empty">✦</div>';
  if (cardId) {
    const card = CARD_BY_ID[cardId];
    inner = `<div class="card slamming" style="border-color:${SIGILS[card.sigil].deep}">${cardFaceHtml(card, { kindMark: KIND_MARK[card.kind] })}</div>`;
  } else if (foeCard) {
    const house = SIGILS[foeCard.sigil];
    const ghost = {
      name: `${house.name} ${foeCard.kind}`,
      sigil: foeCard.sigil,
      cost: 0,
      kind: foeCard.kind === 'hex' ? 'trick' : foeCard.kind,
      power: foeCard.power,
      text: foeCard.kind === 'hex' ? `Drain ${foeCard.power} life` : `${foeCard.kind} ${foeCard.power}`,
    };
    inner = `<div class="card slamming" style="border-color:${house.deep}">${cardFaceHtml(ghost, { kindMark: KIND_MARK[ghost.kind] })}</div>`;
  }
  return `<div class="slot-label">${label}</div>${inner}`;
}

function handHtml(duel, focusedIndex, freshDeal) {
  const count = duel.you.hand.length;
  return duel.you.hand.map((id, index) => {
    const card = CARD_BY_ID[id];
    const playable = card.cost <= duel.you.energy;
    const counters = card.kind === 'strike' && counterBonus(card.sigil, duel.intent.sigil) > 0;
    const tilt = (index - (count - 1) / 2) * 2.1;
    const lift = Math.abs(index - (count - 1) / 2) * 5;
    const classes = ['card', 'hand-card'];
    if (!playable) classes.push('unplayable');
    if (counters && playable) classes.push('countering');
    if (index === focusedIndex) classes.push('focused');
    if (freshDeal) classes.push('dealing');
    return `<div class="${classes.join(' ')}" data-index="${index}" role="button"
      aria-label="${card.name}, cost ${card.cost}, ${card.text}"
      style="border-color:${SIGILS[card.sigil].deep}; transform: rotate(${tilt}deg) translateY(${lift}px); animation-delay:${index * 70}ms">
      <span class="hand-key">${index + 1}</span>
      ${cardFaceHtml(card, { kindMark: KIND_MARK[card.kind] })}
      ${counters && playable ? '<span class="counter-tag">COUNTER +3</span>' : ''}
    </div>`;
  }).join('');
}

export function renderTable(campaign, options) {
  const duel = campaign.duel;
  const opts = options || {};
  el('header-rival').textContent = `${duel.rival.title.toUpperCase()} · ${duel.rival.name.toUpperCase()}`;
  el('header-turn').textContent = `TURN ${duel.turn}`;
  el('header-score').textContent = `SCORE ${campaign.score}`;

  const foePlate = el('foe-plate');
  foePlate.innerHTML = plateHtml(duel.rival.name, `${duel.rival.title} · ${SIGILS[duel.rival.sigil].name} house`, duel.foe);
  el('intent-banner').innerHTML = intentHtml(duel);
  el('foe-hand').innerHTML = foeHandHtml(duel);

  el('foe-slot').innerHTML = playedSlotHtml('RIVAL PLAYED', null, duel.lastFoeCard);
  el('you-slot').innerHTML = playedSlotHtml('YOU PLAYED', duel.lastPlayed, null);

  el('center-sigils').innerHTML = ['ember', 'tide', 'thorn', 'gale'].map((s) => sigilSvg(s)).join('');
  el('chain-meter').textContent = duel.chain > 0
    ? `${SIGILS[duel.lastSigil].name.toUpperCase()} CHAIN ×${duel.chain}${duel.chain === 2 ? ' — one more draws a card' : ' — same sigil again for +2'}`
    : 'CHAIN: play one house twice for +2, three times to draw';
  el('duel-log').textContent = duel.log;
  el('pile-counts').textContent = `DECK ${duel.you.deck.length} · DISCARD ${duel.you.discard.length} · RIVALS FELLED ${campaign.wins} / 5`;

  const pips = Array.from({ length: duel.you.maxEnergy }, (_, i) =>
    `<span class="energy-pip${i < duel.you.energy ? ' full' : ''}"></span>`).join('');
  const youPlate = el('you-plate');
  youPlate.className = 'plate you';
  youPlate.innerHTML = plateHtml('You, the Sigilbearer', 'Four houses, one hand', duel.you,
    `<div class="energy-row">ENERGY ${duel.you.energy}/${duel.you.maxEnergy} ${pips}</div>`);

  const handNode = el('your-hand');
  const handCount = duel.you.hand.length;
  handNode.style.zoom = handCount >= 7 ? '0.74' : handCount === 6 ? '0.85' : '1';
  handNode.innerHTML = handHtml(duel, opts.focusedIndex, opts.freshDeal);
}

export function spawnFloater(text, color, x, y) {
  const node = document.createElement('div');
  node.className = 'floater';
  node.textContent = text;
  node.style.color = color;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  el('floater-layer').appendChild(node);
  setTimeout(() => node.remove(), 1200);
}

export function shakePlate(side) {
  const node = el(side === 'foe' ? 'foe-plate' : 'you-plate');
  node.classList.remove('shaking');
  void node.offsetWidth;
  node.classList.add('shaking');
}

export function renderEnd(campaign) {
  const duel = campaign.duel;
  const screen = campaign.screen;
  const end = el('screen-end');
  end.classList.toggle('lost', screen === 'loss');
  el('end-sigil').innerHTML = sigilSvg(screen === 'loss' ? duel.rival.sigil : 'ember');
  el('end-title').textContent = screen === 'loss' ? 'DEFEAT' : screen === 'champion' ? 'CHAMPION' : 'VICTORY';
  el('end-line').textContent = screen === 'loss'
    ? `${duel.rival.name} keeps the table. Your sigils scatter, for now.`
    : screen === 'champion'
      ? 'All five rivals felled. The four houses answer to you.'
      : `${duel.rival.name} is felled. Life mended +12 for the next duel.`;
  const stats = [
    [campaign.score, 'SCORE'],
    [`${campaign.wins} / 5`, 'RIVALS FELLED'],
    [campaign.totals.counters, 'COUNTERS LANDED'],
    [campaign.totals.damageDealt, 'DAMAGE DEALT'],
  ];
  el('end-stats').innerHTML = stats.map(([value, label]) =>
    `<div class="stat-box"><div class="stat-value">${value}</div><div class="stat-label">${label}</div></div>`).join('');
  el('end-button').textContent = screen === 'loss' ? 'TRY AGAIN' : screen === 'champion' ? 'PLAY AGAIN' : 'NEXT RIVAL →';
  el('confetti-layer').innerHTML = screen === 'loss' ? '' : confettiHtml();
}

function confettiHtml() {
  const colors = ['#ff7a2f', '#2fb7ff', '#54d96a', '#c07bff', '#ffd257'];
  let html = '';
  for (let i = 0; i < 90; i++) {
    const left = (i * 137) % 1240;
    const delay = -(((i * 53) % 240) / 100);
    const fall = 2.4 + ((i * 29) % 160) / 100;
    const size = 8 + (i % 4) * 3;
    html += `<span class="confetti-bit" style="left:${left}px;width:${size}px;height:${size * 0.55}px;background:${colors[i % 5]};animation-delay:${delay}s;animation-duration:${fall}s"></span>`;
  }
  return html;
}
