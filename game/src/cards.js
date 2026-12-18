// The four houses and every card in Sigilfall. A house is told apart by
// colour and by shape, so a card reads at thumbnail size without its text.
// Ember burns, Tide weakens and regrows, Thorn reflects, Gale pierces.

export const SIGILS = {
  ember: { name: 'Ember', shape: 'triangle', beats: 'thorn', color: '#ff7a2f', deep: '#7a2408', pale: '#ffd9b0' },
  tide: { name: 'Tide', shape: 'drop', beats: 'ember', color: '#2fb7ff', deep: '#073a5c', pale: '#c4ecff' },
  thorn: { name: 'Thorn', shape: 'leaf', beats: 'gale', color: '#54d96a', deep: '#0d4a22', pale: '#d2f7c9' },
  gale: { name: 'Gale', shape: 'spiral', beats: 'tide', color: '#c07bff', deep: '#3c1366', pale: '#ecd9ff' },
};

export const SIGIL_ORDER = ['ember', 'tide', 'thorn', 'gale'];

// kind: strike deals power damage, guard adds power shield, mend heals
// power, trick does its extras only, warden summons a creature that
// stays in the lane (power is its attack, hpN its life; see
// wardens.js). extras: drawN, surge1 (energy),
// pierce (ignores shield), drain (mend half the damage), mendN, and the
// status stacks burnN / regenN / weakenN / thornsN (see status-effects.js).
// combo names a status on the rival: the strike gains +2 per stack of it.
function card(id, name, sigil, cost, kind, power, rarity, extras, text, combo) {
  return { id, name, sigil, cost, kind, power, rarity, extras: extras || [], text, combo: combo || null };
}

export const CARD_POOL = [
  // Ember: set the rival burning, then cash the fire in.
  card('cinder-jab', 'Cinder Jab', 'ember', 1, 'strike', 4, 'common', [], 'Strike 4'),
  card('ashen-ward', 'Ashen Ward', 'ember', 1, 'guard', 5, 'common', [], 'Guard 5'),
  card('kindle', 'Kindle', 'ember', 1, 'trick', 0, 'common', ['surge1', 'draw1'], '+1 energy, draw 1'),
  card('ember-brand', 'Ember Brand', 'ember', 1, 'trick', 0, 'common', ['burn2'], 'Burn 2: hurts each turn'),
  card('flame-lance', 'Flame Lance', 'ember', 2, 'strike', 7, 'common', [], 'Strike 7'),
  card('pyre-heart', 'Pyre Heart', 'ember', 2, 'mend', 5, 'rare', ['draw1'], 'Mend 5, draw 1'),
  card('pyre-choir', 'Pyre Choir', 'ember', 2, 'strike', 4, 'rare', [], 'Strike 4, +2 per Burn', 'burn'),
  card('magma-fall', 'Magma Fall', 'ember', 3, 'strike', 11, 'legendary', ['burn2'], 'Strike 11, Burn 2'),
  card('cinder-hound', 'Cinder Hound', 'ember', 2, 'warden', 3, 'common', ['hp6'], 'Warden 3/6: strikes each turn'),
  card('pyre-titan', 'Pyre Titan', 'ember', 3, 'warden', 5, 'legendary', ['hp9', 'burn1'], 'Warden 5/9, Burn 1'),

  // Tide: weaken the intent you can see, mend through the rest.
  card('ripple-cut', 'Ripple Cut', 'tide', 1, 'strike', 4, 'common', ['draw1'], 'Strike 4, draw 1'),
  card('foam-aegis', 'Foam Aegis', 'tide', 1, 'guard', 6, 'common', [], 'Guard 6'),
  card('slow-rain', 'Slow Rain', 'tide', 1, 'trick', 0, 'common', ['regen2', 'draw1'], 'Regen 2, draw 1'),
  card('still-pool', 'Still Pool', 'tide', 2, 'mend', 7, 'common', [], 'Mend 7'),
  card('deep-current', 'Deep Current', 'tide', 2, 'trick', 0, 'common', ['draw2'], 'Draw 2 cards'),
  card('undertow', 'Undertow', 'tide', 2, 'strike', 6, 'rare', ['weaken3'], 'Strike 6, Weaken 3'),
  card('riptide-verdict', 'Riptide Verdict', 'tide', 2, 'strike', 5, 'rare', [], 'Strike 5, +2 per Weaken', 'weaken'),
  card('glass-wave', 'Glass Wave', 'tide', 3, 'strike', 10, 'legendary', ['weaken3'], 'Strike 10, Weaken 3'),
  card('foam-serpent', 'Foam Serpent', 'tide', 2, 'warden', 2, 'common', ['hp8'], 'Warden 2/8: strikes each turn'),
  card('drowned-leviathan', 'Old Leviathan', 'tide', 3, 'warden', 4, 'rare', ['hp12'], 'Warden 4/12: strikes each turn'),

  // Thorn: guard up, grow thorns, let the rival hurt itself.
  card('briar-spike', 'Briar Spike', 'thorn', 1, 'strike', 5, 'common', [], 'Strike 5'),
  card('sap-draught', 'Sap Draught', 'thorn', 1, 'mend', 4, 'common', [], 'Mend 4'),
  card('seed-burst', 'Seed Burst', 'thorn', 2, 'strike', 5, 'common', ['draw1'], 'Strike 5, draw 1'),
  card('root-wall', 'Root Wall', 'thorn', 2, 'guard', 9, 'common', [], 'Guard 9'),
  card('briar-mantle', 'Briar Mantle', 'thorn', 2, 'guard', 4, 'rare', ['thorns3'], 'Guard 4, Thorns 3'),
  card('sap-heart', 'Sap Heart', 'thorn', 2, 'trick', 0, 'rare', ['regen3', 'draw1'], 'Regen 3, draw 1'),
  card('thorn-lash', 'Thorn Lash', 'thorn', 2, 'strike', 6, 'rare', ['drain'], 'Strike 6, mend half'),
  card('old-growth', 'Old Growth', 'thorn', 3, 'guard', 8, 'legendary', ['mend4', 'thorns2'], 'Guard 8, mend 4, Thorns 2'),
  card('briar-stag', 'Briar Stag', 'thorn', 2, 'warden', 2, 'common', ['hp9'], 'Warden 2/9: strikes each turn'),
  card('elder-treant', 'Elder Treant', 'thorn', 3, 'warden', 3, 'rare', ['hp14', 'thorns2'], 'Warden 3/14, Thorns 2'),

  // Gale: pierce guards, shave intents, ward the wind itself.
  card('gust-dagger', 'Gust Dagger', 'gale', 1, 'strike', 4, 'common', ['pierce'], 'Strike 4, pierces'),
  card('mist-veil', 'Mist Veil', 'gale', 1, 'guard', 4, 'common', ['draw1'], 'Guard 4, draw 1'),
  card('crosswind', 'Crosswind', 'gale', 1, 'trick', 0, 'common', ['weaken2', 'draw1'], 'Weaken 2, draw 1'),
  card('cutting-gale', 'Cutting Gale', 'gale', 1, 'strike', 3, 'common', ['weaken2'], 'Strike 3, Weaken 2'),
  card('sky-shear', 'Sky Shear', 'gale', 2, 'strike', 8, 'common', [], 'Strike 8'),
  card('second-breath', 'Second Breath', 'gale', 2, 'mend', 5, 'rare', ['surge1'], 'Mend 5, +1 energy'),
  card('storm-ward', 'Storm Ward', 'gale', 2, 'guard', 6, 'rare', ['thorns2'], 'Guard 6, Thorns 2'),
  card('tempest-crown', 'Tempest Crown', 'gale', 4, 'strike', 14, 'legendary', ['draw1'], 'Strike 14, draw 1'),
  card('zephyr-hawk', 'Zephyr Hawk', 'gale', 2, 'warden', 4, 'common', ['hp4'], 'Warden 4/4: strikes each turn'),
  card('storm-roc', 'Storm Roc', 'gale', 3, 'warden', 6, 'rare', ['hp6'], 'Warden 6/6: strikes each turn'),
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));

export const KIND_LABEL = { strike: 'STRIKE', guard: 'GUARD', mend: 'MEND', trick: 'TRICK', warden: 'WARDEN' };
export const KIND_MARK = { strike: '⚔', guard: '⛨', mend: '✚', trick: '✦', warden: '♞' };

// Life printed on a warden card, from its hpN extra.
export function wardenHp(card) {
  const extra = card.extras.find((e) => e.startsWith('hp'));
  return extra ? Number(extra.slice(2)) : 1;
}

// What each rival summons when its intent says so: one beast per
// house, scaled by the rival in duel-state. Named like the player's
// wardens so the lane reads the same from both sides.
export const RIVAL_WARDENS = {
  ember: { id: 'rival-cinder-hound', name: 'Cinder Hound', sigil: 'ember', atk: 3, hp: 6 },
  tide: { id: 'rival-foam-serpent', name: 'Foam Serpent', sigil: 'tide', atk: 2, hp: 8 },
  thorn: { id: 'rival-briar-stag', name: 'Briar Stag', sigil: 'thorn', atk: 2, hp: 9 },
  gale: { id: 'rival-zephyr-hawk', name: 'Zephyr Hawk', sigil: 'gale', atk: 4, hp: 4 },
};
export const RARITY_LABEL = { common: 'COMMON', rare: 'RARE', legendary: 'LEGENDARY' };

// The five rivals, weakest first. Each favours one sigil so the intent
// suit is readable, and each carries a trait that bends one rule in the
// open: the trait chip sits on the portrait and in the intent banner.
export const RIVALS = [
  {
    name: 'Pell the Sparksquire', short: 'Pell', place: 'Spark Steps', title: 'Rival I', sigil: 'ember', life: 34, intentBonus: 0, hue: '#ff7a2f',
    trait: { id: 'kindled', name: 'KINDLED', text: 'His strikes leave Burn 1 on you' },
  },
  {
    name: 'Mira of the Shallows', short: 'Mira', place: 'The Shallows', title: 'Rival II', sigil: 'tide', life: 44, intentBonus: 1, hue: '#2fb7ff',
    trait: { id: 'armored', name: 'ARMORED', text: 'Gains Guard 4 at the start of your turn' },
  },
  {
    name: 'Old Bramblethorn', short: 'Bramblethorn', place: 'Briarwood', title: 'Rival III', sigil: 'thorn', life: 52, intentBonus: 2, hue: '#54d96a',
    trait: { id: 'briarhide', name: 'BRIARHIDE', text: 'Thorns 2: your strikes bite you back' },
  },
  {
    name: 'Vex, Herald of Gusts', short: 'Vex', place: 'Gust Spire', title: 'Rival IV', sigil: 'gale', life: 60, intentBonus: 3, hue: '#c07bff',
    trait: { id: 'mirror', name: 'MIRROR GALE', text: 'Intent copies the last sigil you played' },
  },
  {
    name: 'The Fourfold Warden', short: 'Fourfold Warden', place: 'Fourfold Gate', title: 'Final Rival', sigil: 'ember', life: 70, intentBonus: 5, hue: '#ffd257',
    trait: { id: 'enrage', name: 'THREE PHASES', text: 'At 2/3 and 1/3 life it turns house (Ember, Tide, Gale), gains Guard 6 and summons a warden' },
  },
];

// The starter deck: every common card, plus a second copy of one cheap
// card per house and two more. Rares and legendaries join through the
// draft after each win, so the deck you finish with is one you built.
const STARTER_DUPES = ['cinder-jab', 'ripple-cut', 'briar-spike', 'gust-dagger', 'ember-brand', 'foam-aegis'];

export function buildDeckList() {
  const commons = CARD_POOL.filter((c) => c.rarity === 'common').map((c) => c.id);
  return commons.concat(STARTER_DUPES);
}

export function draftableCards() {
  return CARD_POOL.filter((c) => c.rarity !== 'common');
}
