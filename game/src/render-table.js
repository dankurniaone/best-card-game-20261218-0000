// Drawing the table from duel state: plates with status chips, the
// intent banner with its trait line, both hands, played slots, the
// warden lanes with the aim banner, the chain meter, the draft offers
// and the end screens. No rules live here; numbers come from
// duel-state.js already settled.

import { CARD_BY_ID, SIGILS, SIGIL_ORDER, RIVALS, KIND_MARK } from './cards.js';
import { sigilSvg, sceneSvg, cardFaceHtml, cardClass } from './card-art.js';
import { ROAD_BY_ID } from './route.js';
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

// The Oath Route as a strip of five stops. Felled rivals get a tick,
// the stop you stand on glows, the Fourfold Gate wears a crown mark.
// The same strip runs on the title, the table edge and the end
// screens, so the run always shows where it has been and what is left.
export function routeStripHtml(campaign, current) {
  const nodes = RIVALS.map((rival, index) => {
    const state = index < campaign.wins ? 'felled' : index === current ? 'current' : 'ahead';
    const mark = state === 'felled' ? '✓' : index === RIVALS.length - 1 ? '♛' : '●';
    return `<div class="route-node ${state}" style="--house:${SIGILS[rival.sigil].color}">
      <div class="route-dot">${sigilSvg(rival.sigil)}<span class="route-mark">${mark}</span></div>
      <div class="route-name">${rival.short}</div>
      <div class="route-place">${rival.place} · ♥${rival.life}</div>
      <div class="route-trait">${rival.trait.name}</div>
    </div>`;
  });
  return `<div class="route-strip">${nodes.join('<div class="route-link"></div>')}</div>`;
}

// Compact vertical route for the table corner, replacing the rival's
// face-down hand, which told the player nothing.
function routeBoxHtml(campaign) {
  const rows = RIVALS.map((rival, index) => {
    const state = index < campaign.wins ? 'felled' : index === campaign.rivalIndex ? 'current' : 'ahead';
    const mark = state === 'felled' ? '✓' : state === 'current' ? '▶' : index === RIVALS.length - 1 ? '♛' : '·';
    return `<div class="route-row ${state}"><span class="route-row-mark" style="color:${SIGILS[rival.sigil].color}">${mark}</span>
      <span class="route-row-name">${rival.short}</span><span class="route-row-place">${rival.place}</span></div>`;
  });
  const road = campaign.duel && campaign.duel.road ? ROAD_BY_ID[campaign.duel.road] : null;
  return `<div class="route-box-title">THE OATH ROUTE</div>${rows.join('')}
    ${road ? `<div class="route-road">via ${road.name}</div>` : ''}`;
}

// Your deck as it stands: house mix as a coloured bar, card count,
// relics held and roads walked. Deck-building you can see.
export function deckStripHtml(campaign) {
  const counts = Object.fromEntries(SIGIL_ORDER.map((s) => [s, 0]));
  let rares = 0;
  for (const id of campaign.deckList) {
    counts[CARD_BY_ID[id].sigil] += 1;
    if (CARD_BY_ID[id].rarity !== 'common') rares += 1;
  }
  const total = campaign.deckList.length;
  const bar = SIGIL_ORDER.map((s) =>
    `<span style="width:${(counts[s] / total) * 100}%;background:${SIGILS[s].color}"></span>`).join('');
  const legend = SIGIL_ORDER.map((s) =>
    `<span style="color:${SIGILS[s].color}">${SIGILS[s].name} ${counts[s]}</span>`).join(' · ');
  const relics = campaign.relics.length
    ? campaign.relics.map((id) => RELIC_BY_ID[id].name).join(', ') : 'no relics yet';
  const roads = (campaign.roadsTaken || []).length
    ? campaign.roadsTaken.map((id) => ROAD_BY_ID[id].name).join(' → ') : 'no road walked yet';
  return `<div class="deck-strip-title">YOUR DECK · ${total} CARDS · ${rares} DRAFTED CARDS · ${campaign.relics.length} RELICS</div>
    <div class="deck-bar">${bar}</div>
    <div class="deck-legend">${legend} &nbsp;|&nbsp; Relics: ${relics} &nbsp;|&nbsp; Roads: ${roads}</div>`;
}

export function renderTitle(campaign) {
  el('title-sigils').innerHTML = ['ember', 'tide', 'thorn', 'gale'].map((s) => sigilSvg(s)).join('');
  el('title-route').innerHTML = routeStripHtml(campaign, 0);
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
    <div class="intent-trait">${traitLine(duel)}</div>`;
}

function traitLine(duel) {
  if (duel.rival.trait.id === 'enrage') {
    const houses = ['EMBER', 'TIDE', 'GALE'];
    const pips = '●'.repeat(duel.phase) + '○'.repeat(3 - duel.phase);
    const next = duel.phase < 3
      ? `turns to ${houses[duel.phase]} at ${Math.floor(duel.foe.maxLife * (3 - duel.phase) / 3)} life`
      : 'final house, intents +6';
    return `♛ PHASE ${['I', 'II', 'III'][duel.phase - 1]} ${pips} ${houses[duel.phase - 1]} · ${next}`;
  }
  return `TRAIT ${duel.rival.trait.name}: ${duel.rival.trait.text}`;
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
  if (!front) return '♞ wardens clash each turn';
  return duel.aim === 'warden'
    ? `◎ AIM: ${front.name.toUpperCase()} ♥${front.hp} (T = rival)`
    : `◎ AIM: RIVAL (T = ${front.name} ♥${front.hp})`;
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
  el('route-box').innerHTML = routeBoxHtml(campaign);

  el('foe-wardens').innerHTML = wardenLaneHtml(duel, 'foe');
  el('you-wardens').innerHTML = wardenLaneHtml(duel, 'you');
  el('chain-meter').innerHTML = `${chainHtml(duel)} <span class="aim-note">${aimHtml(duel)}</span>`;
  el('duel-log').textContent = duel.log;

  const pips = Array.from({ length: duel.you.maxEnergy }, (_, i) =>
    `<span class="energy-pip${i < duel.you.energy ? ' full' : ''}"></span>`).join('');
  const youPlate = el('you-plate');
  youPlate.className = 'plate you';
  youPlate.innerHTML = plateHtml('You, the Sigilbearer',
    `Deck ${duel.you.deck.length} · Discard ${duel.you.discard.length} · Felled ${campaign.wins}/5`, duel.you,
    `<div class="energy-row">ENERGY ${duel.you.energy}/${duel.you.maxEnergy} ${pips}</div>${relicsHtml(campaign)}`);

  const handNode = el('your-hand');
  const handCount = duel.you.hand.length;
  handNode.style.zoom = handCount >= 7 ? '0.68' : handCount === 6 ? '0.78' : handCount === 5 ? '0.9' : '1';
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

// The road choice: three roads to the next rival, boon and bane in
// plain sight. Number keys and clicks pick, same as the draft.
function roadHtml(campaign) {
  if (!campaign.roadOffers) return '';
  const next = RIVALS[campaign.rivalIndex + 1];
  const offers = campaign.roadOffers.map((id, index) => {
    const road = ROAD_BY_ID[id];
    const house = SIGILS[road.sigil];
    return `<div class="draft-pick road-pick" data-draft="${index}" role="button" aria-label="Take the ${road.name}">
      <span class="hand-key draft-key">${index + 1}</span>
      <div class="road-card" style="border-color:${house.color}">
        <div class="road-sigil">${sigilSvg(road.sigil)}</div>
        <div class="road-name">${road.name}</div>
        <div class="road-line">${road.line}</div>
        <div class="road-boon">✚ ${road.boon}</div>
        <div class="road-bane">✕ ${road.bane}</div>
      </div>
      <div class="draft-caption">To ${next ? next.place : 'the gate'}</div>
    </div>`;
  });
  return `<div id="draft-title">CHOOSE YOUR ROAD${next ? ` TO ${next.short.toUpperCase()}` : ''}</div><div id="draft-row">${offers.join('')}</div>`;
}

export function renderEnd(campaign) {
  const duel = campaign.duel;
  const screen = campaign.screen;
  const end = el('screen-end');
  end.classList.toggle('lost', screen === 'loss');
  end.classList.toggle('drafting', screen === 'win' || screen === 'road');
  el('end-sigil').innerHTML = sigilSvg(screen === 'loss' ? duel.rival.sigil : 'ember');
  el('end-title').textContent = screen === 'loss' ? 'DEFEAT' : screen === 'champion' ? 'CHAMPION' : 'VICTORY';
  el('end-line').textContent = screen === 'loss'
    ? `${duel.rival.name} keeps the table. Your sigils scatter, for now.`
    : screen === 'champion'
      ? 'All five rivals felled. The four houses answer to you.'
      : screen === 'road'
        ? `${campaign.draftLog || 'Reward taken.'} Now pick the road. Every road pays and charges.`
        : `${duel.rival.name} is felled. Life mended +9. Take one reward, then choose your road.`;
  const current = screen === 'loss' ? campaign.rivalIndex
    : screen === 'champion' ? -1 : campaign.wins;
  el('end-route').innerHTML = routeStripHtml(campaign, current);
  el('deck-strip').innerHTML = deckStripHtml(campaign);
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
  el('draft-zone').innerHTML = screen === 'win' ? draftHtml(campaign)
    : screen === 'road' ? roadHtml(campaign) : '';
  const button = el('end-button');
  button.classList.toggle('hidden', screen === 'win' || screen === 'road');
  button.textContent = screen === 'loss' ? 'TRY AGAIN' : 'PLAY AGAIN';
  el('confetti-layer').innerHTML = screen === 'loss' ? '' : confettiHtml();
}

function confettiHtml() {
  const colors = ['#ff7a2f', '#2fb7ff', '#54d96a', '#c07bff', '#ffd257'];
  let html = '';
  for (let i = 0; i < 42; i++) {
    const left = (i * 137) % 1240;
    const delay = -(((i * 53) % 240) / 100);
    const fall = 2.4 + ((i * 29) % 160) / 100;
    const size = 8 + (i % 4) * 3;
    html += `<span class="confetti-bit" style="left:${left}px;width:${size}px;height:${size * 0.55}px;background:${colors[i % 5]};animation-delay:${delay}s;animation-duration:${fall}s"></span>`;
  }
  return html;
}
