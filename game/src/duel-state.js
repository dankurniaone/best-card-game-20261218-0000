// Duel rules, no DOM. The screen renders this state and the headless
// playtest drives the same functions, so what is tested is what ships.
//
// A turn: you hold energy and a hand. Playing a card of the same sigil as
// the last one this turn adds +2 power (the chain); a third in a row also
// draws a card (sigil surge). A strike whose sigil beats the rival's
// telegraphed intent sigil deals +3 (counter). End the turn and the rival
// does exactly what its intent banner promised, then shows the next one.

import { CARD_BY_ID, RIVALS, buildDeckList } from './cards.js';
import { makeRng, shuffleInPlace, drawCards } from './rng-deck.js';
import { chooseIntent, counterBonus } from './opponent-ai.js';

export function newCampaign(seed) {
  return {
    seed,
    rng: makeRng(seed),
    rivalIndex: 0,
    score: 0,
    wins: 0,
    totals: { counters: 0, damageDealt: 0 },
    lifeCarry: 30,
    screen: 'title',
    duel: null,
  };
}

export function startDuel(campaign) {
  const rival = RIVALS[campaign.rivalIndex];
  const rng = campaign.rng;
  const you = {
    life: campaign.lifeCarry,
    maxLife: 30,
    shield: 0,
    energy: 3,
    maxEnergy: 3,
    deck: shuffleInPlace(buildDeckList(), rng),
    hand: [],
    discard: [],
  };
  drawCards(you, 5, rng);
  const duel = {
    rival,
    you,
    foe: { life: rival.life, maxLife: rival.life, shield: 0, handCount: 5 },
    turn: 1,
    chain: 0,
    lastSigil: null,
    weakened: 0,
    intent: null,
    log: `${rival.name} steps onto the felt. Read the intent, then counter it.`,
    lastPlayed: null,
    lastFoeCard: null,
    over: null,
    stats: { played: 0, counters: 0, chains: 0, damageDealt: 0 },
  };
  duel.intent = chooseIntent(duel, rng);
  campaign.duel = duel;
  campaign.screen = 'table';
  return duel;
}

function hurt(target, amount, pierce) {
  let left = amount;
  if (!pierce && target.shield > 0) {
    const soaked = Math.min(target.shield, left);
    target.shield -= soaked;
    left -= soaked;
  }
  target.life = Math.max(0, target.life - left);
  return left;
}

export function playableCards(duel) {
  return duel.you.hand.map((id, index) => ({ id, index, ok: CARD_BY_ID[id].cost <= duel.you.energy }));
}

// Plays hand[index]. Returns an event list the screen animates, or null
// when the card cannot be paid for.
export function playCard(campaign, index) {
  const duel = campaign.duel;
  if (!duel || duel.over) return null;
  const you = duel.you;
  const id = you.hand[index];
  if (!id) return null;
  const card = CARD_BY_ID[id];
  if (card.cost > you.energy) return null;

  you.hand.splice(index, 1);
  you.discard.push(id);
  you.energy -= card.cost;
  duel.stats.played += 1;

  const chained = duel.lastSigil === card.sigil;
  duel.chain = chained ? duel.chain + 1 : 1;
  duel.lastSigil = card.sigil;
  const chainBonus = chained ? 2 : 0;
  if (chained) duel.stats.chains += 1;

  const events = [{ type: 'play', card: id, chain: duel.chain }];
  let power = card.power + chainBonus;
  const notes = [];

  if (card.kind === 'strike') {
    const counter = counterBonus(card.sigil, duel.intent.sigil);
    if (counter > 0) {
      power += counter;
      duel.stats.counters += 1;
      notes.push('COUNTER +3');
    }
    const pierce = card.extra === 'pierce';
    const dealt = hurt(duel.foe, power, pierce);
    duel.stats.damageDealt += dealt;
    events.push({ type: 'damage', side: 'foe', amount: power, dealt });
    notes.push(`hits for ${power}`);
    if (card.extra === 'drain') {
      const mended = Math.min(you.maxLife - you.life, Math.ceil(dealt / 2));
      you.life += mended;
      if (mended > 0) events.push({ type: 'mend', side: 'you', amount: mended });
    }
  } else if (card.kind === 'guard') {
    you.shield += power;
    events.push({ type: 'guard', side: 'you', amount: power });
    notes.push(`guard +${power}`);
  } else if (card.kind === 'mend') {
    const mended = Math.min(you.maxLife - you.life, power);
    you.life += mended;
    events.push({ type: 'mend', side: 'you', amount: mended });
    notes.push(`mend ${mended}`);
  }

  if (card.extra === 'draw1') drawCards(you, 1, campaign.rng);
  if (card.extra === 'draw2') drawCards(you, 2, campaign.rng);
  if (card.extra === 'mend4') you.life = Math.min(you.maxLife, you.life + 4);
  if (card.extra === 'surge1') { you.energy += 1; drawCards(you, card.kind === 'trick' ? 1 : 0, campaign.rng); }
  if (card.extra && card.extra.startsWith('weaken')) {
    const amount = Number(card.extra.slice(6));
    duel.weakened += amount;
    notes.push(`foe weakened ${amount}`);
    if (card.kind === 'trick') drawCards(you, 1, campaign.rng);
  }

  if (duel.chain >= 3) {
    drawCards(you, 1, campaign.rng);
    events.push({ type: 'surge', sigil: card.sigil });
    notes.push('SIGIL SURGE: draw 1');
    duel.chain = 0;
    duel.lastSigil = null;
  }

  duel.lastPlayed = id;
  duel.log = `${card.name} ${notes.join(', ')}.`;
  campaign.score += power * 10 + (chained ? 25 : 0);

  if (duel.foe.life <= 0) finishDuel(campaign, 'win', events);
  return events;
}

// Ends your turn: the rival performs its telegraphed intent, then a new
// turn starts with more energy and a fresh intent to read.
export function endTurn(campaign) {
  const duel = campaign.duel;
  if (!duel || duel.over) return null;
  const events = [];
  const intent = duel.intent;
  const power = Math.max(0, intent.power - duel.weakened);
  duel.lastFoeCard = { kind: intent.kind, sigil: intent.sigil, power };

  if (intent.kind === 'strike') {
    const dealt = hurt(duel.you, power, false);
    events.push({ type: 'damage', side: 'you', amount: power, dealt });
    duel.log = `${duel.rival.name} strikes for ${power}${dealt < power ? ', your guard soaks the rest' : ''}.`;
  } else if (intent.kind === 'guard') {
    duel.foe.shield += power;
    events.push({ type: 'guard', side: 'foe', amount: power });
    duel.log = `${duel.rival.name} raises a guard of ${power}. Pierce it or wait it out.`;
  } else if (intent.kind === 'mend') {
    const mended = Math.min(duel.foe.maxLife - duel.foe.life, power);
    duel.foe.life += mended;
    events.push({ type: 'mend', side: 'foe', amount: mended });
    duel.log = `${duel.rival.name} mends ${mended}. Press the attack.`;
  } else if (intent.kind === 'hex') {
    const drained = Math.min(duel.you.life, power);
    duel.you.life -= drained;
    duel.foe.life = Math.min(duel.foe.maxLife, duel.foe.life + drained);
    events.push({ type: 'damage', side: 'you', amount: power, dealt: drained });
    duel.log = `The hex drains ${drained} life straight through your guard.`;
  }

  duel.weakened = 0;
  duel.chain = 0;
  duel.lastSigil = null;

  if (duel.you.life <= 0) {
    finishDuel(campaign, 'loss', events);
    return events;
  }

  duel.turn += 1;
  duel.you.maxEnergy = Math.min(6, 3 + Math.floor((duel.turn - 1) / 2));
  duel.you.energy = duel.you.maxEnergy;
  duel.you.shield = Math.floor(duel.you.shield / 2);
  duel.foe.shield = Math.floor(duel.foe.shield / 2);
  duel.foe.handCount = 3 + Math.floor(campaign.rng() * 4);
  drawCards(duel.you, 2, campaign.rng);
  duel.intent = chooseIntent(duel, campaign.rng);
  events.push({ type: 'newTurn', turn: duel.turn });
  return events;
}

function finishDuel(campaign, result, events) {
  const duel = campaign.duel;
  duel.over = result;
  campaign.totals.counters += duel.stats.counters;
  campaign.totals.damageDealt += duel.stats.damageDealt;
  if (result === 'win') {
    campaign.wins += 1;
    campaign.score += 500 + duel.you.life * 20;
    campaign.lifeCarry = Math.min(30, duel.you.life + 12);
    campaign.screen = campaign.rivalIndex >= RIVALS.length - 1 ? 'champion' : 'win';
  } else {
    campaign.screen = 'loss';
  }
  events.push({ type: 'over', result });
}

export function nextRival(campaign) {
  campaign.rivalIndex += 1;
  return startDuel(campaign);
}

export function restartCampaign(campaign) {
  const fresh = newCampaign(campaign.seed + 1);
  Object.assign(campaign, fresh);
  return startDuel(campaign);
}
