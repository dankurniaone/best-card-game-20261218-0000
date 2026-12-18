// Screenshot staging by honest play. Each ?shot= state is reached by
// running the real duel rules with a greedy auto-player (or a passive
// one for the loss), never by writing numbers into the page.

import { CARD_BY_ID } from './cards.js';
import { startDuel, playCard, endTurn, nextRival } from './duel-state.js';
import { counterBonus } from './opponent-ai.js';

export function greedyChoice(campaign) {
  const duel = campaign.duel;
  let best = -1;
  let bestScore = 0;
  duel.you.hand.forEach((id, index) => {
    const card = CARD_BY_ID[id];
    if (card.cost > duel.you.energy) return;
    let score = card.power + (duel.lastSigil === card.sigil ? 2 : 0);
    if (card.kind === 'strike') score += counterBonus(card.sigil, duel.intent.sigil);
    if (card.kind === 'guard' && duel.intent.kind === 'strike') score += 4;
    if (card.kind === 'mend' && duel.you.life > 22) score -= 6;
    if (card.kind === 'trick') score += 3;
    score -= card.cost * 0.4;
    if (score > bestScore) { bestScore = score; best = index; }
  });
  return best;
}

export function autoPlayTurn(campaign) {
  let guard = 0;
  while (!campaign.duel.over && guard < 12) {
    const index = greedyChoice(campaign);
    if (index < 0) break;
    playCard(campaign, index);
    guard += 1;
  }
  if (!campaign.duel.over) endTurn(campaign);
}

export function stageShot(campaign, shot) {
  if (shot === 'title') {
    campaign.screen = 'title';
    return;
  }
  startDuel(campaign);
  if (shot === 'table') {
    // Two full turns of real play, then stop mid-turn with cards in hand.
    autoPlayTurn(campaign);
    autoPlayTurn(campaign);
    const index = greedyChoice(campaign);
    if (index >= 0 && !campaign.duel.over) playCard(campaign, index);
    campaign.screen = 'table';
    return;
  }
  if (shot === 'win') {
    let guard = 0;
    while (!campaign.duel.over && guard < 60) {
      autoPlayTurn(campaign);
      guard += 1;
    }
    return;
  }
  if (shot === 'loss') {
    // Play the whole campaign greedily; the run ends where it ends.
    let guard = 0;
    while (campaign.screen !== 'loss' && campaign.screen !== 'champion' && guard < 600) {
      if (campaign.screen === 'win') nextRival(campaign);
      else autoPlayTurn(campaign);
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
