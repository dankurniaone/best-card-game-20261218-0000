// The between-duel draft. Fell a rival and the table offers three
// rewards: rare and legendary cards for the deck, or a relic that bends
// a rule for the rest of the run. Pick one with a click or keys 1 to 3.
// This is where a run takes its shape: burn engine, thorns wall, or raw
// energy and cards.

import { CARD_BY_ID, draftableCards } from './cards.js';

export const RELICS = [
  { id: 'kindled-heart', name: 'Kindled Heart', mark: '♨', color: '#ff8a3c', text: '+1 max energy every turn' },
  { id: 'deep-satchel', name: 'Deep Satchel', mark: '▣', color: '#2fb7ff', text: 'Draw 1 extra card each turn' },
  { id: 'briar-sigil', name: 'Briar Sigil', mark: '✜', color: '#54d96a', text: 'Start each duel with Thorns 3' },
  { id: 'giants-cup', name: "Giant's Cup", mark: '♥', color: '#ff5a6e', text: '+8 max life, mend 8 now' },
  { id: 'twin-sigil', name: 'Twin Sigil', mark: '✦', color: '#c07bff', text: 'Chain bonus is +3 instead of +2' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function hasRelic(campaign, id) {
  return campaign.relics.includes(id);
}

function weightedPick(candidates, rng) {
  const total = candidates.reduce((sum, c) => sum + c.weight, 0);
  let roll = rng() * total;
  for (const candidate of candidates) {
    roll -= candidate.weight;
    if (roll <= 0) return candidate;
  }
  return candidates[candidates.length - 1];
}

// Three distinct offers. Legendaries are scarcer than rares, relics sit
// between, and a relic you already hold never shows again. At least one
// offer is always a card, so the deck keeps growing.
export function offerDraft(campaign) {
  const rng = campaign.rng;
  const pool = [];
  for (const card of draftableCards()) {
    pool.push({ type: 'card', id: card.id, weight: card.rarity === 'legendary' ? 2 : 3 });
  }
  for (const relic of RELICS) {
    if (!hasRelic(campaign, relic.id)) pool.push({ type: 'relic', id: relic.id, weight: 3 });
  }
  const offers = [];
  while (offers.length < 3 && pool.length > 0) {
    const pick = weightedPick(pool, rng);
    offers.push({ type: pick.type, id: pick.id });
    pool.splice(pool.indexOf(pick), 1);
  }
  if (!offers.some((offer) => offer.type === 'card')) {
    const cards = draftableCards();
    offers[2] = { type: 'card', id: cards[Math.floor(rng() * cards.length)].id };
  }
  campaign.draftOffers = offers;
  return offers;
}

// Applies the chosen reward and clears the offer. Returns a log line
// naming what joined the run, or null for a bad index.
export function pickDraft(campaign, index) {
  const offers = campaign.draftOffers;
  if (!offers || !offers[index]) return null;
  const offer = offers[index];
  campaign.draftOffers = null;
  if (offer.type === 'card') {
    campaign.deckList.push(offer.id);
    return `${CARD_BY_ID[offer.id].name} joins your deck (${campaign.deckList.length} cards).`;
  }
  campaign.relics.push(offer.id);
  if (offer.id === 'giants-cup') {
    campaign.maxLife += 8;
    campaign.lifeCarry = Math.min(campaign.maxLife, campaign.lifeCarry + 8);
  }
  return `${RELIC_BY_ID[offer.id].name} is yours for the rest of the run.`;
}
