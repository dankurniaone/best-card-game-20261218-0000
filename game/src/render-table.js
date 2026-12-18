// Drawing the table from duel state: plates with status chips, the
// intent banner with its trait line, both hands, played slots, the
// warden lanes with the aim banner, the chain meter, the draft offers
// and the end screens. No rules live here; numbers come from
// duel-state.js already settled.

import { CARD_BY_ID, SIGILS, KIND_MARK } from './cards.js';
import { sigilSvg, sceneSvg, cardFaceHtml, cardBackHtml, cardClass } from './card-art.js';
import { LANE_MAX, lanePower } from './wardens.js';
import { INTENT_LABEL, counterBonus, counterHouseFor } from './opponent-ai.js';
import { activeStatuses, statusStacks } from './status-effects.js';
import { shownIntentPower } from './duel-state.js';
import { RELIC_BY_ID } from './draft.js';

const el = (id) => document.getElementById(id);

export function showScreen(name) {
  el('screen-title').classList.toggle('hidden', name !== 'title');
  el('screen-table').classList.toggle('hidden', name !== 'table');
  el('screen-end').classList.toggle('hidden', name !== 'end');
}

export function renderTitle() {
  el('title-sigils').innerHTML = ['ember', 'tide', 'thorn', 'gale'].map((s) => sigilSvg(s)).join('');
  const showcase = ['magma-fall', 'drowned-leviathan', 'briar-stag', 'tempest-crown'];
  el('title-cards').innerHTML = showcase.map((id) => {
    const card = CARD_BY_ID[id];
    return `<div class="${cardClass(card)}">${cardFaceHtml(card, { kindMark: KIND_MARK[card.kind] })}</div>`;
  }).join('');
}

// One pill per active status: mark, name and stack count in the
// status colour. Empty row still holds its height so plates do not
// jump when the first Burn lands.
export function statusChipsHtml(duelist) {
  const chips = activeStatuses(duelist).map((status) =>
    `<span class="status-chip" style="border-color:${status.color};color:${status.color}" title="${status.name}: ${status.text}">${status.mark} ${status.name} ×${status.stacks}</span>`);
  return `<div class="status-row">${chips.join('') || '<span class="status-none">no status</span>'}</div>`;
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
    ${statusChipsHtml(duelist)}
    ${extraRow || ''}`;
}

function intentHtml(duel) {
  const intent = duel.intent;
  const house = SIGILS[intent.sigil];
  const counterHouse = SIGILS[counterHouseFor(intent.sigil)];
  const weaken = statusStacks(duel.foe, 'weaken');
  const shown = shownIntentPower(duel);
  const thorns = statusStacks(duel.you, 'thorns');
  const notes = [`A <b>${counterHouse.name}</b> strike counters for +3`];
  if (weaken > 0 && intent.kind !== 'summon') notes.push(`▼ weakened ${intent.power} → ${shown}`);
  if (intent.kind === 'strike' && thorns > 0) notes.push(`✜ your Thorns bite back ${thorns}`);
  if (intent.kind === 'strike' && duel.rival.trait.id === 'kindled') notes.push('♨ leaves Burn 1 on you');
  if (intent.kind === 'summon') notes.push(`♞ ${intent.wardenName} joins its lane, strikes from next turn`);
  const headline = intent.kind === 'summon'
    ? `${INTENT_LABEL[intent.kind]} ${intent.wardenName.toUpperCase()}`
    : `${house.name.toUpperCase()} ${INTENT_LABEL[intent.kind]}`;
  const number = intent.kind === 'summon' ? `⚔${intent.power} ♥${intent.wardenHp}` : shown;
  return `
    <div class="intent-kicker">⚠ NEXT MOVE: READ IT, COUNTER IT</div>
    <div class="intent-main">
      ${sigilSvg(intent.sigil)}
      <span class="intent-text" style="color:${house.pale}">${headline}</span>
      <span class="intent-number${intent.kind === 'summon' ? ' intent-number-small' : ''}">${number}</span>
    </div>
    <div class="intent-counter">${notes.join(' · ')}</div>
    <div class="intent-trait">TRAIT ${duel.rival.trait.name}: ${duel.rival.trait.text}</div>`;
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
    inner = `<div class="${cardClass(card)} slamming">${cardFaceHtml(card, { kindMark: KIND_MARK[card.kind] })}</div>`;
  } else if (foeCard) {
    const house = SIGILS[foeCard.sigil];
    const ghost = {
      id: `foe-${foeCard.sigil}-${foeCard.kind}`,
      name: foeCard.kind === 'summon' ? `${house.name} warden` : `${house.name} ${foeCard.kind}`,
      sigil: foeCard.sigil,
      cost: 0,
      kind: foeCard.kind === 'hex' ? 'trick' : foeCard.kind === 'summon' ? 'warden' : foeCard.kind,
      power: foeCard.power,
      rarity: 'common',
      extras: foeCard.kind === 'summon' ? ['hp6'] : [],
      text: foeCard.kind === 'hex' ? `Drain ${foeCard.power} life`
        : foeCard.kind === 'summon' ? 'A warden joins its lane'
        : `${foeCard.kind} ${foeCard.power}`,
    };
    inner = `<div class="${cardClass(ghost)} slamming">${cardFaceHtml(ghost, { kindMark: KIND_MARK[ghost.kind] })}</div>`;
  }
  return `<div class="slot-label">${label}</div>${inner}`;
}

function handHtml(duel, focusedIndex, freshDeal) {
  const count = duel.you.hand.length;
  return duel.you.hand.map((id, index) => {
    const card = CARD_BY_ID[id];
    const playable = card.cost <= duel.you.energy
      && !(card.kind === 'warden' && duel.wardens.you.length >= LANE_MAX);
    const counters = card.kind === 'strike' && counterBonus(card.sigil, duel.intent.sigil) > 0;
    const tilt = (index - (count - 1) / 2) * 2.1;
    const lift = Math.abs(index - (count - 1) / 2) * 5;
    const classes = [cardClass(card), 'hand-card'];
    if (!playable) classes.push('unplayable');
    if (counters && playable) classes.push('countering');
    if (index === focusedIndex) classes.push('focused');
    if (freshDeal) classes.push('dealing');
    return `<div class="${classes.join(' ')}" data-index="${index}" role="button"
      aria-label="${card.name}, cost ${card.cost}, ${card.text}"
      style="transform: rotate(${tilt}deg) translateY(${lift}px); animation-delay:${index * 70}ms">
      <span class="hand-key">${index + 1}</span>
      ${cardFaceHtml(card, { kindMark: KIND_MARK[card.kind] })}
      ${counters && playable ? '<span class="counter-tag">COUNTER +3</span>' : ''}
    </div>`;
  }).join('');
}

// One lane of wardens: beast medallion in its house colours, name,
// attack and life badges big enough to read shrunk, a moon while it
// settles, and an AIMED tag on the rival warden your strikes target.
// Empty slots stay as dashed outlines so the lane reads as a place.
export function wardenLaneHtml(duel, side) {
  const lane = duel.wardens[side];
  const label = side === 'foe' ? 'RIVAL WARDENS' : 'YOUR WARDENS';
  const tokens = lane.map((warden, index) => {
    const house = SIGILS[warden.sigil];
    const aimed = side === 'foe' && index === 0 && duel.aim === 'warden';
    const hurtPct = Math.round((warden.hp / warden.maxHp) * 100);
    return `<div class="warden-token house-${warden.sigil}${aimed ? ' aimed' : ''}${warden.ready ? '' : ' settling'}"
      style="border-color:${house.color}" title="${warden.name}: strikes for ${warden.atk} at the end of ${side === 'foe' ? 'the rival' : 'your'} turn">
      <div class="warden-window">${sceneSvg({ id: warden.id, sigil: warden.sigil })}</div>
      <div class="warden-name">${warden.name}</div>
      <div class="warden-stats"><span class="warden-atk">⚔ ${warden.atk}</span><span class="warden-hp">♥ ${warden.hp}</span></div>
      <div class="warden-life"><div style="width:${hurtPct}%;background:${house.color}"></div></div>
      ${aimed ? '<span class="aimed-tag">◎ AIMED</span>' : ''}
      ${warden.ready ? '' : '<span class="settling-tag">☾ settling</span>'}
    </div>`;
  });
  while (tokens.length < LANE_MAX) tokens.push('<div class="warden-empty">♞</div>');
  const swing = lanePower(duel, side);
  return `<div class="lane-label">${label}${swing ? ` · ⚔${swing} A TURN` : ''}</div><div class="lane-tokens">${tokens.join('')}</div>`;
}

function aimHtml(duel) {
  const front = duel.wardens.foe[0];
  if (!front) return '♞ Wardens clash each turn. Summon one and it holds the lane.';
  return duel.aim === 'warden'
    ? `◎ STRIKES AIMED AT ${front.name.toUpperCase()} ♥${front.hp} — press T for the rival`
    : `◎ STRIKES AIMED AT THE RIVAL — press T to fell ${front.name} ♥${front.hp} first`;
}

function chainHtml(duel) {
  if (duel.chain <= 0) return 'CHAIN: one house twice for +2, three times to draw';
  const house = SIGILS[duel.lastSigil];
  const pips = '●'.repeat(duel.chain) + '○'.repeat(Math.max(0, 3 - duel.chain));
  const next = duel.chain === 2 ? 'one more draws a card' : 'same sigil again for +2';
  return `<span style="color:${house.color}">${house.name.toUpperCase()} CHAIN ${pips}</span> ${next}`;
}

function relicsHtml(campaign) {
  if (!campaign.relics.length) return '';
  const chips = campaign.relics.map((id) => {
    const relic = RELIC_BY_ID[id];
    return `<span class="relic-chip" style="border-color:${relic.color};color:${relic.color}" title="${relic.name}: ${relic.text}">${relic.mark} ${relic.name}</span>`;
  });
  return `<div class="relic-row">${chips.join('')}</div>`;
}

export function renderTable(campaign, options) {
  const duel = campaign.duel;
  const opts = options || {};
  el('header-rival').textContent = `${duel.rival.title.toUpperCase()} · ${duel.rival.name.toUpperCase()}`;
  el('header-turn').textContent = `TURN ${duel.turn}`;
  el('header-score').textContent = `SCORE ${campaign.score}`;

  el('foe-plate').innerHTML = plateHtml(
    duel.rival.name,
    `${duel.rival.title} · ${SIGILS[duel.rival.sigil].name} · ${duel.rival.trait.name}`,
    duel.foe,
  );
  el('intent-banner').innerHTML = intentHtml(duel);
  el('foe-hand').innerHTML = foeHandHtml(duel);

  el('foe-slot').innerHTML = playedSlotHtml('RIVAL PLAYED', null, duel.lastFoeCard);
  el('you-slot').innerHTML = playedSlotHtml('YOU PLAYED', duel.lastPlayed, null);

  el('foe-wardens').innerHTML = wardenLaneHtml(duel, 'foe');
  el('you-wardens').innerHTML = wardenLaneHtml(duel, 'you');
  el('aim-banner').textContent = aimHtml(duel);
  el('chain-meter').innerHTML = chainHtml(duel);
  el('duel-log').textContent = duel.log;
  el('pile-counts').textContent = `DECK ${duel.you.deck.length} · DISCARD ${duel.you.discard.length} · RIVALS FELLED ${campaign.wins} / 5`;

  const pips = Array.from({ length: duel.you.maxEnergy }, (_, i) =>
    `<span class="energy-pip${i < duel.you.energy ? ' full' : ''}"></span>`).join('');
  const youPlate = el('you-plate');
  youPlate.className = 'plate you';
  youPlate.innerHTML = plateHtml('You, the Sigilbearer', 'Four houses, one hand', duel.you,
    `<div class="energy-row">ENERGY ${duel.you.energy}/${duel.you.maxEnergy} ${pips}</div>${relicsHtml(campaign)}`);

  const handNode = el('your-hand');
  const handCount = duel.you.hand.length;
  handNode.style.zoom = handCount >= 7 ? '0.74' : handCount === 6 ? '0.85' : '1';
  handNode.innerHTML = handHtml(duel, opts.focusedIndex, opts.freshDeal);
}

// The draft row on the win screen: three rewards face up, numbered for
// the keyboard. Cards show their full face; relics show mark and rule.
function draftHtml(campaign) {
  if (!campaign.draftOffers) return '';
  const offers = campaign.draftOffers.map((offer, index) => {
    if (offer.type === 'card') {
      const card = CARD_BY_ID[offer.id];
      return `<div class="draft-pick" data-draft="${index}" role="button" aria-label="Take ${card.name}">
        <span class="hand-key draft-key">${index + 1}</span>
        <div class="${cardClass(card)}">${cardFaceHtml(card, { kindMark: KIND_MARK[card.kind] })}</div>
        <div class="draft-caption">Add to your deck</div>
      </div>`;
    }
    const relic = RELIC_BY_ID[offer.id];
    return `<div class="draft-pick" data-draft="${index}" role="button" aria-label="Take ${relic.name}">
      <span class="hand-key draft-key">${index + 1}</span>
      <div class="relic-card" style="border-color:${relic.color}">
        <div class="relic-mark" style="color:${relic.color}">${relic.mark}</div>
        <div class="relic-name">${relic.name}</div>
        <div class="relic-kind">RELIC</div>
        <div class="relic-text">${relic.text}</div>
      </div>
      <div class="draft-caption">Yours all run</div>
    </div>`;
  });
  return `<div id="draft-title">CHOOSE ONE REWARD</div><div id="draft-row">${offers.join('')}</div>`;
}

export function renderEnd(campaign) {
  const duel = campaign.duel;
  const screen = campaign.screen;
  const end = el('screen-end');
  end.classList.toggle('lost', screen === 'loss');
  end.classList.toggle('drafting', screen === 'win');
  el('end-sigil').innerHTML = sigilSvg(screen === 'loss' ? duel.rival.sigil : 'ember');
  el('end-title').textContent = screen === 'loss' ? 'DEFEAT' : screen === 'champion' ? 'CHAMPION' : 'VICTORY';
  el('end-line').textContent = screen === 'loss'
    ? `${duel.rival.name} keeps the table. Your sigils scatter, for now.`
    : screen === 'champion'
      ? 'All five rivals felled. The four houses answer to you.'
      : `${duel.rival.name} is felled. Life mended +9. Take one reward, then face the next rival.`;
  const stats = [
    [campaign.score, 'SCORE'],
    [`${campaign.wins} / 5`, 'RIVALS FELLED'],
    [campaign.totals.counters, 'COUNTERS LANDED'],
    [campaign.totals.wardens, 'WARDENS SUMMONED'],
    [campaign.totals.chains, 'CHAINS STRUNG'],
    [campaign.totals.damageDealt, 'DAMAGE DEALT'],
  ];
  el('end-stats').innerHTML = stats.map(([value, label]) =>
    `<div class="stat-box"><div class="stat-value">${value}</div><div class="stat-label">${label}</div></div>`).join('');
  el('draft-zone').innerHTML = screen === 'win' ? draftHtml(campaign) : '';
  const button = el('end-button');
  button.classList.toggle('hidden', screen === 'win');
  button.textContent = screen === 'loss' ? 'TRY AGAIN' : 'PLAY AGAIN';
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
