// Screenshot staging by honest play. Each ?shot= state is reached by
// running the real duel rules with a greedy auto-player (or a passive
// one for the loss), never by writing numbers into the page. The table
// shot stops mid-turn once the board is rich: wardens in both lanes,
// status stacks up, a chain running, a counter in hand. The win shot
// stops on the draft offer.

import { CARD_BY_ID, wardenHp } from './cards.js';
import { newCampaign, startDuel, playCard, endTurn, nextRival, toggleAim } from './duel-state.js';
import { pickDraft } from './draft.js';
import { offerRoads, pickRoad } from './route.js';
import { counterBonus } from './opponent-ai.js';
import { statusStacks } from './status-effects.js';

// Rough value of a card right now. Status cards are worth their future
// ticks, combo strikes scale with the stacks already on the rival, and
// thorns or regen rise when the intent says a strike is coming.
export function greedyChoice(campaign) {
  const duel = campaign.duel;
  let best = -1;
  let bestScore = 0;
  duel.you.hand.forEach((id, index) => {
    const card = CARD_BY_ID[id];
    if (card.cost > duel.you.energy) return;
    if (card.kind === 'warden' && duel.wardens.you.length >= 3) return;
    let score = card.power + (duel.lastSigil === card.sigil ? 2 : 0);
    if (card.kind === 'warden') {
      // A warden swings every turn it lives and walls the lane: worth
      // roughly two strikes, less when the rival is about to fall.
      score = card.power * 2.1 + wardenHp(card) * 0.55
        + (duel.lastSigil === card.sigil ? 1.5 : 0)
        - (duel.foe.life <= 10 ? 5 : 0);
    }
    if (card.kind === 'strike') {
      score += counterBonus(card.sigil, duel.intent.sigil);
      if (card.combo) score += Math.min(8, statusStacks(duel.foe, card.combo) * 2);
      if (statusStacks(duel.foe, 'thorns') > 0) score -= statusStacks(duel.foe, 'thorns') * 0.8;
    }
    if (card.kind === 'guard' && duel.intent.kind === 'strike') score += 4;
    if (card.kind === 'mend' && duel.you.life > 22) score -= 6;
    for (const extra of card.extras) {
      if (extra.startsWith('burn')) score += Number(extra.slice(4)) * 2.2;
      if (extra.startsWith('weaken')) score += Number(extra.slice(6)) * 1.6;
      if (extra.startsWith('regen')) score += Number(extra.slice(5)) * 1.4;
      if (extra.startsWith('thorns')) score += Number(extra.slice(6)) * 1.8;
      if (extra.startsWith('draw')) score += Number(extra.slice(4)) * 2;
      if (extra === 'surge1') score += 2.5;
      if (extra === 'pierce' && duel.foe.shield > 0) score += 3;
    }
    score -= card.cost * 0.4;
    if (score > bestScore) { bestScore = score; best = index; }
  });
  return best;
}

// Aim like a person: fell the front rival warden when a strike in hand
// can finish it and it swings hard, otherwise race the rival. Uses the
// same toggleAim the T key uses, so staging plays by the real rules.
export function chooseAim(campaign, card) {
  const duel = campaign.duel;
  const front = duel.wardens.foe[0];
  if (!front || !card || card.kind !== 'strike') {
    if (duel.aim === 'warden') toggleAim(campaign);
    return;
  }
  const lethal = card.power + 3 >= front.hp;
  const worthKilling = front.atk >= 3 || duel.wardens.you.length > 0;
  const wantWarden = lethal && worthKilling && duel.foe.life > card.power + 3;
  if (wantWarden && duel.aim !== 'warden') toggleAim(campaign);
  if (!wantWarden && duel.aim === 'warden') toggleAim(campaign);
}

export function playGreedy(campaign, index) {
  const card = CARD_BY_ID[campaign.duel.you.hand[index]];
  chooseAim(campaign, card);
  return playCard(campaign, index);
}

export function autoPlayTurn(campaign) {
  let guard = 0;
  while (!campaign.duel.over && guard < 12) {
    const index = greedyChoice(campaign);
    if (index < 0) break;
    playGreedy(campaign, index);
    guard += 1;
  }
  if (!campaign.duel.over) endTurn(campaign);
}

// The auto-player drafts like a person would: energy and draw relics
// first, then legendaries, then the rest.
function autoDraft(campaign) {
  const offers = campaign.draftOffers || [];
  const rank = (offer) => {
    if (offer.type === 'relic') return offer.id === 'kindled-heart' || offer.id === 'deep-satchel' ? 5 : 3;
    return CARD_BY_ID[offer.id].rarity === 'legendary' ? 4 : 2;
  };
  let best = 0;
  offers.forEach((offer, index) => { if (rank(offer) > rank(offers[best])) best = index; });
  campaign.draftLog = pickDraft(campaign, best);
  offerRoads(campaign);
}

// Roads are picked like a person: mend when hurt, else take the wind.
export function autoRoad(campaign) {
  const offers = campaign.roadOffers || [];
  const want = campaign.lifeCarry <= 16
    ? ['still-road', 'thorn-road', 'gale-road', 'ember-road']
    : ['gale-road', 'ember-road', 'thorn-road', 'still-road'];
  let best = 0;
  offers.forEach((id, index) => { if (want.indexOf(id) < want.indexOf(offers[best])) best = index; });
  pickRoad(campaign, best);
}

// How much of the game one board shows at once: wardens facing off in
// both lanes, status chips on both plates, a chain running, a counter
// glowing in hand, drafted rares and relics on show, a strike or
// summon intent worth reading. Both life totals must still be chunky;
// a corpse makes a poor cover.
function boardScore(campaign) {
  const duel = campaign.duel;
  if (!duel || duel.over || campaign.screen !== 'table') return -Infinity;
  const foeStatus = statusStacks(duel.foe, 'burn') + statusStacks(duel.foe, 'weaken') + statusStacks(duel.foe, 'thorns');
  const yourStatus = statusStacks(duel.you, 'regen') + statusStacks(duel.you, 'thorns') + statusStacks(duel.you, 'burn');
  const counterInHand = duel.you.hand.some((id) => {
    const card = CARD_BY_ID[id];
    return card.kind === 'strike' && card.cost <= duel.you.energy
      && counterBonus(card.sigil, duel.intent.sigil) > 0;
  });
  const raresInHand = duel.you.hand.filter((id) => CARD_BY_ID[id].rarity !== 'common').length;
  let score = foeStatus * 3 + yourStatus * 3 + duel.chain * 3 + raresInHand * 2
    + campaign.relics.length * 2 + duel.you.hand.length
    + duel.wardens.you.length * 7 + duel.wardens.foe.length * 7;
  if (duel.wardens.you.length && duel.wardens.foe.length) score += 8;
  if (duel.aim === 'warden') score += 4;
  if (counterInHand) score += 5;
  if (duel.intent.kind === 'strike' || duel.intent.kind === 'summon') score += 3;
  if (duel.intent.power >= 8) score += 2;
  if (duel.foe.life < 12 || duel.you.life < 12) score -= 14;
  if (duel.you.hand.length < 4) score -= 8;
  // A spent hand photographs grey: the cover needs a move still to make.
  if (duel.you.energy <= 0) score -= 16;
  else if (duel.you.energy >= 2) score += 4;
  if (duel.turn < 2) score -= 6;
  return score;
}

// Showcase play for the camera: status cards first, no killing blow
// while the board is still building. Still the real rules throughout.
function showcaseChoice(campaign) {
  const duel = campaign.duel;
  let best = -1;
  let bestScore = -Infinity;
  duel.you.hand.forEach((id, index) => {
    const card = CARD_BY_ID[id];
    if (card.cost > duel.you.energy) return;
    if (card.kind === 'warden' && duel.wardens.you.length >= 3) return;
    let score = card.power * 0.5 + (duel.lastSigil === card.sigil ? 5 : 0);
    if (card.kind === 'warden') score += 11;
    for (const extra of card.extras) {
      if (extra.startsWith('burn') || extra.startsWith('weaken')
        || extra.startsWith('regen') || extra.startsWith('thorns')) score += 9;
    }
    if (card.kind === 'strike' && duel.foe.life <= card.power + 6) score -= 24;
    if (card.kind === 'mend' && duel.you.life > 20) score -= 8;
    if (score > bestScore) { bestScore = score; best = index; }
  });
  return bestScore > -4 ? best : -1;
}

function stageTable(campaign) {
  // Play the campaign honestly through two rivals and two drafts, then
  // showcase-play the third duel, scoring the board after every action.
  // The camera stops at the richest board: replay the same seed and
  // the same actions up to that point. Nothing is faked; the stop
  // point is the only choice.
  const actions = [];
  const act = (action) => {
    actions.push(action);
    if (action.type === 'play') playGreedy(campaign, action.index);
    else if (action.type === 'end') endTurn(campaign);
    else if (action.type === 'draft') { autoDraft(campaign); autoRoad(campaign); nextRival(campaign); }
  };
  let guard = 0;
  while (campaign.rivalIndex < 2 && guard < 400) {
    guard += 1;
    if (campaign.screen === 'win') act({ type: 'draft' });
    else if (campaign.screen === 'table') {
      const index = greedyChoice(campaign);
      act(index >= 0 ? { type: 'play', index } : { type: 'end' });
    } else break;
  }
  let bestAt = actions.length;
  let bestScore = boardScore(campaign);
  guard = 0;
  while (campaign.screen === 'table' && !campaign.duel.over && campaign.duel.turn <= 6 && guard < 80) {
    guard += 1;
    const index = showcaseChoice(campaign);
    act(index >= 0 ? { type: 'play', index } : { type: 'end' });
    const score = boardScore(campaign);
    if (score > bestScore) { bestScore = score; bestAt = actions.length; }
  }
  const replay = newCampaign(campaign.seed);
  startDuel(replay);
  for (const action of actions.slice(0, bestAt)) {
    if (action.type === 'play') playGreedy(replay, action.index);
    else if (action.type === 'end') endTurn(replay);
    else if (action.type === 'draft') { autoDraft(replay); autoRoad(replay); nextRival(replay); }
  }
  Object.assign(campaign, replay);
  campaign.screen = 'table';
}

export function stageShot(campaign, shot) {
  if (shot === 'title') {
    campaign.screen = 'title';
    return;
  }
  startDuel(campaign);
  if (shot === 'table') {
    stageTable(campaign);
    return;
  }
  if (shot === 'win') {
    // Fell the first rival honestly, draft a reward, and stop on the
    // road choice: route, deck and the boon/bane cards in one frame.
    let guard = 0;
    while (!campaign.duel.over && guard < 60) {
      autoPlayTurn(campaign);
      guard += 1;
    }
    if (campaign.screen === 'win') autoDraft(campaign);
    return;
  }
  if (shot === 'loss') {
    // Play the whole campaign greedily, drafting between duels; the
    // run ends where it ends.
    let guard = 0;
    while (campaign.screen !== 'loss' && campaign.screen !== 'champion' && guard < 600) {
      if (campaign.screen === 'win') {
        autoDraft(campaign);
        autoRoad(campaign);
        nextRival(campaign);
      } else {
        autoPlayTurn(campaign);
      }
      guard += 1;
    }
    if (campaign.screen === 'champion') {
      // This seed wins outright, so show the honest passive loss instead.
      campaign.rivalIndex = 2;
      campaign.wins = 2;
      startDuel(campaign);
      guard = 0;
      while (!campaign.duel.over && guard < 60) {
        endTurn(campaign);
        guard += 1;
      }
    }
  }
}
