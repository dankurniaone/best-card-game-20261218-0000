// The Oath Route: the road between rivals is a choice, not a corridor.
// After the draft you pick 1 of 3 roads to the next rival. Every road
// pays you something and charges you something, and both halves land
// on the table when the next duel starts (applied in duel-state.js),
// so the route you took is visible in the fight that follows it.

export const ROADS = [
  {
    id: 'ember-road', name: 'Ember Road', sigil: 'ember', mark: '▲',
    boon: 'Rival starts with Burn 3', bane: 'Rival gains +8 life',
    line: 'Ash underfoot. The fire is already lit when you arrive.',
  },
  {
    id: 'still-road', name: 'Still Road', sigil: 'tide', mark: '◆',
    boon: 'Mend 8 before the duel', bane: 'Rival starts with Guard 10',
    line: 'A quiet causeway. You rest. So does their wall.',
  },
  {
    id: 'thorn-road', name: 'Thorn Road', sigil: 'thorn', mark: '✜',
    boon: 'You start with Thorns 3', bane: 'A Briar Stag guards their lane',
    line: 'The briars bite both ways here.',
  },
  {
    id: 'gale-road', name: 'Gale Road', sigil: 'gale', mark: '◎',
    boon: 'Draw 2 extra, +1 energy on turn 1', bane: 'Rival intents hit +2 all duel',
    line: 'Wind at your back, and at theirs.',
  },
];

export const ROAD_BY_ID = Object.fromEntries(ROADS.map((r) => [r.id, r]));

// Three distinct roads, shuffled by the campaign rng so a seed always
// walks the same map.
export function offerRoads(campaign) {
  const pool = ROADS.slice();
  const offers = [];
  while (offers.length < 3 && pool.length > 0) {
    const index = Math.floor(campaign.rng() * pool.length);
    offers.push(pool.splice(index, 1)[0].id);
  }
  campaign.roadOffers = offers;
  campaign.screen = 'road';
  return offers;
}

// Locks the road in. duel-state applies it when the next duel starts.
export function pickRoad(campaign, index) {
  const offers = campaign.roadOffers;
  if (!offers || !offers[index]) return null;
  const road = ROAD_BY_ID[offers[index]];
  campaign.roadOffers = null;
  campaign.pendingRoad = road.id;
  campaign.roadsTaken = (campaign.roadsTaken || []).concat(road.id);
  return `You take the ${road.name}. ${road.boon}. ${road.bane}.`;
}
