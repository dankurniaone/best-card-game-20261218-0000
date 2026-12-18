// The four sigils and every card in Sigilfall. A sigil is told apart by
// colour and by shape, so a card reads at thumbnail size without its text.

export const SIGILS = {
  ember: { name: 'Ember', shape: 'triangle', beats: 'thorn', color: '#ff7a2f', deep: '#7a2408', pale: '#ffd9b0' },
  tide: { name: 'Tide', shape: 'drop', beats: 'ember', color: '#2fb7ff', deep: '#073a5c', pale: '#c4ecff' },
  thorn: { name: 'Thorn', shape: 'leaf', beats: 'gale', color: '#54d96a', deep: '#0d4a22', pale: '#d2f7c9' },
  gale: { name: 'Gale', shape: 'spiral', beats: 'tide', color: '#c07bff', deep: '#3c1366', pale: '#ecd9ff' },
};

export const SIGIL_ORDER = ['ember', 'tide', 'thorn', 'gale'];

// kind: strike deals power damage, guard adds power shield, mend heals power,
// trick does its named extra. extra: draw N, weaken (next intent -N),
// pierce (ignores shield), drain (heal half the damage), surge (gain energy).
function card(id, name, sigil, cost, kind, power, extra, text) {
  return { id, name, sigil, cost, kind, power, extra: extra || null, text };
}

export const CARD_POOL = [
  card('cinder-jab', 'Cinder Jab', 'ember', 1, 'strike', 4, null, 'Strike 4'),
  card('ashen-ward', 'Ashen Ward', 'ember', 1, 'guard', 5, null, 'Guard 5'),
  card('kindle', 'Kindle', 'ember', 1, 'trick', 0, 'surge1', '+1 energy, draw 1'),
  card('flame-lance', 'Flame Lance', 'ember', 2, 'strike', 7, null, 'Strike 7'),
  card('pyre-heart', 'Pyre Heart', 'ember', 2, 'mend', 5, 'draw1', 'Mend 5, draw 1'),
  card('magma-fall', 'Magma Fall', 'ember', 3, 'strike', 11, null, 'Strike 11'),

  card('ripple-cut', 'Ripple Cut', 'tide', 1, 'strike', 4, 'draw1', 'Strike 4, draw 1'),
  card('foam-aegis', 'Foam Aegis', 'tide', 1, 'guard', 6, null, 'Guard 6'),
  card('still-pool', 'Still Pool', 'tide', 2, 'mend', 7, null, 'Mend 7'),
  card('undertow', 'Undertow', 'tide', 2, 'strike', 6, 'weaken3', 'Strike 6, weaken 3'),
  card('glass-wave', 'Glass Wave', 'tide', 3, 'strike', 10, 'draw1', 'Strike 10, draw 1'),
  card('deep-current', 'Deep Current', 'tide', 2, 'trick', 0, 'draw2', 'Draw 2 cards'),

  card('briar-spike', 'Briar Spike', 'thorn', 1, 'strike', 5, null, 'Strike 5'),
  card('root-wall', 'Root Wall', 'thorn', 2, 'guard', 9, null, 'Guard 9'),
  card('sap-draught', 'Sap Draught', 'thorn', 1, 'mend', 4, null, 'Mend 4'),
  card('thorn-lash', 'Thorn Lash', 'thorn', 2, 'strike', 6, 'drain', 'Strike 6, mend half'),
  card('old-growth', 'Old Growth', 'thorn', 3, 'guard', 8, 'mend4', 'Guard 8, mend 4'),
  card('seed-burst', 'Seed Burst', 'thorn', 2, 'strike', 5, 'draw1', 'Strike 5, draw 1'),

  card('gust-dagger', 'Gust Dagger', 'gale', 1, 'strike', 4, 'pierce', 'Strike 4, pierces'),
  card('mist-veil', 'Mist Veil', 'gale', 1, 'guard', 4, 'draw1', 'Guard 4, draw 1'),
  card('crosswind', 'Crosswind', 'gale', 1, 'trick', 0, 'weaken4', 'Weaken 4, draw 1'),
  card('sky-shear', 'Sky Shear', 'gale', 2, 'strike', 8, null, 'Strike 8'),
  card('second-breath', 'Second Breath', 'gale', 2, 'mend', 5, 'surge1', 'Mend 5, +1 energy'),
  card('tempest-crown', 'Tempest Crown', 'gale', 4, 'strike', 14, null, 'Strike 14'),
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));

export const KIND_LABEL = { strike: 'STRIKE', guard: 'GUARD', mend: 'MEND', trick: 'TRICK' };
export const KIND_MARK = { strike: '⚔', guard: '⛨', mend: '✚', trick: '✦' };

// The five rivals, weakest first. intentBonus fattens their telegraphed
// numbers, and each favours one sigil so their intent suit is readable.
export const RIVALS = [
  { name: 'Pell the Sparksquire', title: 'Rival I', sigil: 'ember', life: 30, intentBonus: 0, hue: '#ff7a2f' },
  { name: 'Mira of the Shallows', title: 'Rival II', sigil: 'tide', life: 36, intentBonus: 1, hue: '#2fb7ff' },
  { name: 'Old Bramblethorn', title: 'Rival III', sigil: 'thorn', life: 42, intentBonus: 2, hue: '#54d96a' },
  { name: 'Vex, Herald of Gusts', title: 'Rival IV', sigil: 'gale', life: 48, intentBonus: 3, hue: '#c07bff' },
  { name: 'The Fourfold Warden', title: 'Final Rival', sigil: 'ember', life: 56, intentBonus: 4, hue: '#ffd257' },
];

// A fresh 30-card deck: every card once, plus a second copy of the cheap ones.
export function buildDeckList() {
  const ids = CARD_POOL.map((c) => c.id);
  const cheap = CARD_POOL.filter((c) => c.cost <= 1).map((c) => c.id).slice(0, 6);
  return ids.concat(cheap);
}
