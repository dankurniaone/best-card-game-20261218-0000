// Duel rules, no DOM. The screen renders this state and the headless
// playtest drives the same functions, so what is tested is what ships.
//
// A turn: you hold energy and a hand. Playing a card of the same sigil
// as the last one this turn adds power (the chain); a third in a row
// also draws a card (sigil surge). A strike whose sigil beats the
// rival's telegraphed intent sigil deals +3 (counter). Status stacks
// tick over turns: Burn and Regen fire and fade, Weaken shaves the
// shown intent, Thorns bites strikers. Warden cards summon creatures
// into the lane between the duelists: they clash with the front enemy
// warden at the end of their owner's turn and reach the duelist only
// when the lane is clear. Your strikes aim at the rival or at its
// front warden (toggleAim), and the rival summons through its intent.
// End the turn and your wardens strike, then the rival does exactly
// what its intent banner promised, trait and all, then its wardens
// strike and it shows the next intent. Fell a rival and the draft
// offers three rewards.

import { CARD_BY_ID, RIVALS, RIVAL_WARDENS, buildDeckList, wardenHp } from './cards.js';
import { emptyLanes, laneFull, frontWarden, summonWarden, hurtWarden, wardensStrike } from './wardens.js';
import { makeRng, shuffleInPlace, drawCards } from './rng-deck.js';
import { chooseIntent, counterBonus } from './opponent-ai.js';
import { emptyStatus, addStatus, statusStacks, tickStatuses, fadeWeaken, thornsBite } from './status-effects.js';
import { offerDraft, hasRelic } from './draft.js';
import { ROAD_BY_ID } from './route.js';

// The Fourfold Warden turns house as it falls: Ember, then Tide at
// two thirds life, then Gale at one third. Each turn of house raises
// Guard 6, summons a warden of the new house and changes which of
// your strikes counters its intent (opponent-ai reads phaseHouse).
export const BOSS_PHASE_HOUSES = ['ember', 'tide', 'gale'];

export function checkBossPhase(campaign, events) {
  const duel = campaign.duel;
  if (!duel || duel.rival.trait.id !== 'enrage' || duel.foe.life <= 0) return;
  const phase = duel.foe.life <= duel.foe.maxLife / 3 ? 3
    : duel.foe.life <= (duel.foe.maxLife * 2) / 3 ? 2 : 1;
  if (phase <= duel.phase) return;
  duel.phase = phase;
  duel.phaseHouse = BOSS_PHASE_HOUSES[phase - 1];
  duel.foe.shield += 6;
  let summoned = '';
  if (!laneFull(duel, 'foe')) {
    const spec = RIVAL_WARDENS[duel.phaseHouse];
    const warden = summonWarden(duel, 'foe',
      { ...spec, atk: spec.atk + 2, hp: spec.hp + 4 }, false);
    summoned = ` ${warden.name} ⚔${warden.atk} ♥${warden.hp} joins its lane.`;
    events.push({ type: 'summon', side: 'foe', name: warden.name, atk: warden.atk, hp: warden.hp });
  }
  duel.log = `PHASE ${['I', 'II', 'III'][phase - 1]}: the Warden turns to ${duel.phaseHouse.toUpperCase()}, Guard +6.${summoned} Counter it with a new house.`;
  events.push({ type: 'phase', phase, house: duel.phaseHouse });
}

// The road you picked after the last draft lands on this table: boon
// and bane together, named in the opening log line.
function applyRoad(campaign, duel) {
  const roadId = campaign.pendingRoad;
  campaign.pendingRoad = null;
  duel.road = roadId;
  duel.roadBonus = 0;
  if (!roadId) return;
  const road = ROAD_BY_ID[roadId];
  if (roadId === 'ember-road') {
    duel.foe.life += 8; duel.foe.maxLife += 8;
    addStatus(duel.foe, 'burn', 3);
  } else if (roadId === 'still-road') {
    duel.you.life = Math.min(duel.you.maxLife, duel.you.life + 8);
    duel.foe.shield += 10;
  } else if (roadId === 'thorn-road') {
    addStatus(duel.you, 'thorns', 3);
    const spec = RIVAL_WARDENS.thorn;
    summonWarden(duel, 'foe', { ...spec }, false);
  } else if (roadId === 'gale-road') {
    drawCards(duel.you, 2, campaign.rng);
    duel.you.energy += 1;
    duel.roadBonus = 2;
  }
  duel.log = `${road.name}: ${road.boon}. ${road.bane}. ${duel.log}`;
}

export function newCampaign(seed) {
  return {
    seed,
    rng: makeRng(seed),
    rivalIndex: 0,
    score: 0,
    wins: 0,
    totals: { counters: 0, damageDealt: 0, chains: 0, wardens: 0 },
    maxLife: 30,
    lifeCarry: 30,
    deckList: buildDeckList(),
    relics: [],
    draftOffers: null,
    roadOffers: null,
    pendingRoad: null,
    roadsTaken: [],
    draftLog: '',
    screen: 'title',
    duel: null,
  };
}

function baseEnergy(campaign, turn) {
  const growth = Math.min(6, 3 + Math.floor((turn - 1) / 2));
  return growth + (hasRelic(campaign, 'kindled-heart') ? 1 : 0);
}

export function startDuel(campaign) {
  const rival = RIVALS[campaign.rivalIndex];
  const rng = campaign.rng;
  const you = {
    life: campaign.lifeCarry,
    maxLife: campaign.maxLife,
    shield: 0,
    energy: baseEnergy(campaign, 1),
    maxEnergy: baseEnergy(campaign, 1),
    status: emptyStatus(),
    deck: shuffleInPlace(campaign.deckList.slice(), rng),
    hand: [],
    discard: [],
  };
  if (hasRelic(campaign, 'briar-sigil')) addStatus(you, 'thorns', 3);
  drawCards(you, 5, rng);
  const foe = { life: rival.life, maxLife: rival.life, shield: 0, handCount: 5, status: emptyStatus() };
  if (rival.trait.id === 'briarhide') addStatus(foe, 'thorns', 2);
  const duel = {
    rival,
    rivalIndex: campaign.rivalIndex,
    you,
    foe,
    turn: 1,
    chain: 0,
    lastSigil: null,
    lastSigilEver: null,
    intent: null,
    log: `${rival.name} steps onto the felt. Trait: ${rival.trait.text}.`,
    lastPlayed: null,
    lastFoeCard: null,
    wardens: emptyLanes(),
    aim: 'foe',
    phase: 1,
    phaseHouse: rival.trait.id === 'enrage' ? BOSS_PHASE_HOUSES[0] : null,
    road: null,
    roadBonus: 0,
    over: null,
    stats: { played: 0, counters: 0, chains: 0, damageDealt: 0, wardens: 0 },
  };
  campaign.duel = duel;
  applyRoad(campaign, duel);
  duel.intent = chooseIntent(duel, rng);
  campaign.screen = 'table';
  return duel;
}

// Shield soaks first unless the hit pierces. Reports how much reached
// life and whether the shield broke, so the screen can shatter it.
function hurt(target, amount, pierce) {
  let left = amount;
  let soaked = 0;
  const hadShield = target.shield > 0;
  if (!pierce && target.shield > 0) {
    soaked = Math.min(target.shield, left);
    target.shield -= soaked;
    left -= soaked;
  }
  target.life = Math.max(0, target.life - left);
  return { dealt: left, soaked, brokeShield: hadShield && target.shield === 0 && soaked > 0 };
}

export function playableCards(duel) {
  return duel.you.hand.map((id, index) => {
    const card = CARD_BY_ID[id];
    const ok = card.cost <= duel.you.energy
      && !(card.kind === 'warden' && laneFull(duel, 'you'));
    return { id, index, ok };
  });
}

// Aim your strike cards at the rival or at its front warden. With no
// rival warden on the table the aim stays on the rival.
export function toggleAim(campaign) {
  const duel = campaign.duel;
  if (!duel || duel.over || !frontWarden(duel, 'foe')) return null;
  duel.aim = duel.aim === 'warden' ? 'foe' : 'warden';
  const target = frontWarden(duel, 'foe');
  duel.log = duel.aim === 'warden'
    ? `Strikes aimed at ${target.name} (♥${target.hp}). Click the lane or press T to aim at the rival.`
    : `Strikes aimed at ${duel.rival.name}. Click the lane or press T to aim at ${target.name}.`;
  return duel.aim;
}

// The number the intent banner shows: raw power shaved by Weaken.
export function shownIntentPower(duel) {
  return Math.max(0, duel.intent.power - statusStacks(duel.foe, 'weaken'));
}

function applyExtras(campaign, card, events, notes) {
  const duel = campaign.duel;
  const you = duel.you;
  for (const extra of card.extras) {
    if (extra.startsWith('draw')) drawCards(you, Number(extra.slice(4)), campaign.rng);
    else if (extra === 'surge1') you.energy += 1;
    else if (extra.startsWith('mend')) {
      const amount = Math.min(you.maxLife - you.life, Number(extra.slice(4)));
      you.life += amount;
      if (amount > 0) events.push({ type: 'mend', side: 'you', amount });
    } else if (extra.startsWith('burn')) {
      const stacks = addStatus(duel.foe, 'burn', Number(extra.slice(4)));
      events.push({ type: 'status', side: 'foe', key: 'burn', stacks });
      notes.push(`Burn ${stacks} on the rival`);
    } else if (extra.startsWith('regen')) {
      const stacks = addStatus(you, 'regen', Number(extra.slice(5)));
      events.push({ type: 'status', side: 'you', key: 'regen', stacks });
      notes.push(`Regen ${stacks} on you`);
    } else if (extra.startsWith('weaken')) {
      const stacks = addStatus(duel.foe, 'weaken', Number(extra.slice(6)));
      events.push({ type: 'status', side: 'foe', key: 'weaken', stacks });
      notes.push(`intent weakened to ${shownIntentPower(duel)}`);
    } else if (extra.startsWith('thorns')) {
      const stacks = addStatus(you, 'thorns', Number(extra.slice(6)));
      events.push({ type: 'status', side: 'you', key: 'thorns', stacks });
      notes.push(`Thorns ${stacks} up`);
    }
  }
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
  if (card.kind === 'warden' && laneFull(duel, 'you')) return null;

  you.hand.splice(index, 1);
  you.discard.push(id);
  you.energy -= card.cost;
  duel.stats.played += 1;

  const chained = duel.lastSigil === card.sigil;
  duel.chain = chained ? duel.chain + 1 : 1;
  duel.lastSigil = card.sigil;
  duel.lastSigilEver = card.sigil;
  const chainStep = hasRelic(campaign, 'twin-sigil') ? 3 : 2;
  const chainBonus = chained ? chainStep : 0;
  if (chained) duel.stats.chains += 1;

  const events = [{ type: 'play', card: id, chain: duel.chain }];
  let power = card.power + chainBonus;
  const notes = [];

  if (card.kind === 'strike') {
    const counter = counterBonus(card.sigil, duel.intent.sigil);
    if (counter > 0) {
      power += counter;
      duel.stats.counters += 1;
      events.push({ type: 'counter' });
      notes.push('COUNTER +3');
    }
    if (card.combo) {
      const stacks = statusStacks(duel.foe, card.combo);
      const comboBonus = Math.min(8, stacks * 2);
      if (comboBonus > 0) {
        power += comboBonus;
        notes.push(`+${comboBonus} from ${card.combo} stacks`);
      }
    }
    const pierce = card.extras.includes('pierce');
    const aimedWarden = duel.aim === 'warden' ? frontWarden(duel, 'foe') : null;
    let hit;
    if (aimedWarden) {
      const fell = hurtWarden(duel, 'foe', aimedWarden, power);
      hit = { dealt: power, soaked: 0, brokeShield: false };
      events.push({ type: 'wardenClash', side: 'you', name: card.name, target: aimedWarden.name, amount: power, fell });
      notes.push(fell ? `fells ${aimedWarden.name}` : `hits ${aimedWarden.name} for ${power}, ♥${aimedWarden.hp} left`);
    } else {
      hit = hurt(duel.foe, power, pierce);
      events.push({ type: 'damage', side: 'foe', amount: power, dealt: hit.dealt, brokeShield: hit.brokeShield });
      notes.push(`hits for ${power}`);
    }
    duel.stats.damageDealt += hit.dealt;
    const bite = thornsBite(duel.foe, you);
    if (bite > 0) {
      events.push({ type: 'thorns', side: 'you', amount: bite });
      notes.push(`thorns bite you for ${bite}`);
    }
    if (card.extras.includes('drain')) {
      const mended = Math.min(you.maxLife - you.life, Math.ceil(hit.dealt / 2));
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
  } else if (card.kind === 'warden') {
    const warden = summonWarden(duel, 'you',
      { id: card.id, name: card.name, sigil: card.sigil, atk: card.power, hp: wardenHp(card) },
      chained);
    duel.stats.wardens += 1;
    power = warden.atk;
    events.push({ type: 'summon', side: 'you', name: warden.name, atk: warden.atk, hp: warden.hp });
    notes.push(`joins your lane ⚔${warden.atk} ♥${warden.hp}${chained ? ' (chain +1 ⚔)' : ''}, strikes when you end the turn`);
  }

  applyExtras(campaign, card, events, notes);

  if (duel.chain >= 3) {
    drawCards(you, 1, campaign.rng);
    events.push({ type: 'surge', sigil: card.sigil });
    notes.push('SIGIL SURGE: draw 1');
    duel.chain = 0;
    duel.lastSigil = null;
  }

  duel.lastPlayed = id;
  duel.log = `${card.name} ${notes.length ? notes.join(', ') : 'played'}.`;
  campaign.score += power * 10 + (chained ? 25 : 0);
  checkBossPhase(campaign, events);

  if (duel.foe.life <= 0) finishDuel(campaign, 'win', events);
  else if (you.life <= 0) finishDuel(campaign, 'loss', events);
  return events;
}

// Ends your turn: your wardens strike first, then the rival performs
// its telegraphed intent and its wardens strike, status stacks tick
// on both sides, then a new turn starts with fresh energy, fresh
// cards and a fresh intent to read.
export function endTurn(campaign) {
  const duel = campaign.duel;
  if (!duel || duel.over) return null;
  const events = [];
  const hurtFace = (side, amount) => hurt(side === 'foe' ? duel.foe : duel.you, amount, false);

  const yourClash = wardensStrike(duel, 'you', hurtFace);
  events.push(...yourClash);
  checkBossPhase(campaign, events);
  for (const clash of yourClash) {
    if (clash.type === 'wardenHit') duel.stats.damageDealt += clash.dealt;
  }
  if (duel.foe.life <= 0) {
    finishDuel(campaign, 'win', events);
    return events;
  }

  const intent = duel.intent;
  const power = shownIntentPower(duel);
  duel.lastFoeCard = { kind: intent.kind, sigil: intent.sigil, power };

  if (intent.kind === 'strike') {
    const hit = hurt(duel.you, power, false);
    events.push({ type: 'damage', side: 'you', amount: power, dealt: hit.dealt, brokeShield: hit.brokeShield });
    duel.log = `${duel.rival.name} strikes for ${power}${hit.soaked > 0 ? ', your guard soaks the rest' : ''}.`;
    if (duel.rival.trait.id === 'kindled' && power > 0) {
      const stacks = addStatus(duel.you, 'burn', 1);
      events.push({ type: 'status', side: 'you', key: 'burn', stacks });
      duel.log += ' Sparks catch: Burn 1 on you.';
    }
    const bite = thornsBite(duel.you, duel.foe);
    if (bite > 0) {
      events.push({ type: 'thorns', side: 'foe', amount: bite });
      duel.log += ` Your thorns bite back for ${bite}.`;
    }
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
  } else if (intent.kind === 'summon') {
    const spec = RIVAL_WARDENS[intent.sigil];
    const warden = summonWarden(duel, 'foe',
      { ...spec, atk: intent.power, hp: intent.wardenHp }, false);
    events.push({ type: 'summon', side: 'foe', name: warden.name, atk: warden.atk, hp: warden.hp });
    duel.log = `${duel.rival.name} summons ${warden.name} ⚔${warden.atk} ♥${warden.hp}. Aim strikes at it with T, or race the rival down.`;
  }

  // The rival's wardens strike after its intent. One summoned this
  // turn is still settling and only becomes ready (wardens.js).
  const foeClash = wardensStrike(duel, 'foe', hurtFace);
  events.push(...foeClash);
  const clashEvents = [...yourClash, ...foeClash];
  const clashLine = clashEvents.length > 2
    ? `Wardens clash: ${clashEvents.filter((c) => c.fell).map((c) => `${c.target} falls`).join(', ') || 'both lanes hold'}`
    : clashEvents
      .map((c) => c.type === 'wardenClash'
        ? `${c.name} hits ${c.target} for ${c.amount}${c.fell ? ', it falls' : ''}`
        : `${c.name} strikes ${c.side === 'you' ? 'the rival' : 'you'} for ${c.amount}`)
      .join('. ');
  if (clashLine) duel.log = `${clashLine}. ${duel.log}`;

  fadeWeaken(duel.foe);
  duel.chain = 0;
  duel.lastSigil = null;

  // The rival's own stacks tick after it acts. Burn can finish it here,
  // which is the whole point of setting the fire early.
  events.push(...tickStatuses(duel.foe, 'foe'));
  checkBossPhase(campaign, events);
  if (duel.foe.life <= 0) {
    finishDuel(campaign, 'win', events);
    return events;
  }
  if (duel.you.life <= 0) {
    finishDuel(campaign, 'loss', events);
    return events;
  }

  duel.turn += 1;
  duel.you.maxEnergy = baseEnergy(campaign, duel.turn);
  duel.you.energy = duel.you.maxEnergy;
  duel.you.shield = Math.floor(duel.you.shield / 2);
  duel.foe.shield = Math.floor(duel.foe.shield / 2);
  if (duel.rival.trait.id === 'armored') {
    duel.foe.shield += 4;
    events.push({ type: 'guard', side: 'foe', amount: 4, trait: true });
  }
  duel.foe.handCount = 3 + Math.floor(campaign.rng() * 4);
  drawCards(duel.you, hasRelic(campaign, 'deep-satchel') ? 3 : 2, campaign.rng);

  // Your stacks tick as your turn opens, before you spend anything.
  events.push(...tickStatuses(duel.you, 'you'));
  if (duel.you.life <= 0) {
    finishDuel(campaign, 'loss', events);
    return events;
  }

  duel.intent = chooseIntent(duel, campaign.rng);
  events.push({ type: 'newTurn', turn: duel.turn });
  return events;
}

function finishDuel(campaign, result, events) {
  const duel = campaign.duel;
  duel.over = result;
  campaign.totals.counters += duel.stats.counters;
  campaign.totals.damageDealt += duel.stats.damageDealt;
  campaign.totals.chains += duel.stats.chains;
  campaign.totals.wardens += duel.stats.wardens;
  if (result === 'win') {
    campaign.wins += 1;
    campaign.score += 500 + duel.you.life * 20;
    campaign.lifeCarry = Math.min(campaign.maxLife, duel.you.life + 9);
    if (campaign.rivalIndex >= RIVALS.length - 1) {
      campaign.screen = 'champion';
    } else {
      campaign.screen = 'win';
      offerDraft(campaign);
    }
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
