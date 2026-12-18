// The rival's brain. It always shows its next move before you act: the
// intent banner names the kind, the sigil and the number, so every turn
// is a counter-pick. Sigil wheel: Tide douses Ember, Ember burns Thorn,
// Thorn snags Gale, Gale scatters Tide.
//
// Traits bend the intent in the open. Mirror Gale copies the last sigil
// you played, so you choose what Vex shows you. Enrage fattens the
// Warden's numbers below half life. A burning rival mends more often,
// which tells you the burn is working.

import { SIGILS, SIGIL_ORDER } from './cards.js';
import { statusStacks } from './status-effects.js';

export function counterBonus(playedSigil, intentSigil) {
  return SIGILS[playedSigil].beats === intentSigil ? 3 : 0;
}

export function counterHouseFor(intentSigil) {
  return SIGIL_ORDER.find((sigil) => SIGILS[sigil].beats === intentSigil);
}

export function chooseIntent(state, rng) {
  const rival = state.rival;
  const foe = state.foe;
  let bonus = rival.intentBonus;
  if (rival.trait.id === 'enrage' && foe.life <= foe.maxLife / 2) bonus += 4;

  let sigil;
  if (rival.trait.id === 'mirror' && state.lastSigilEver) {
    sigil = state.lastSigilEver;
  } else {
    sigil = rng() < 0.62 ? rival.sigil : SIGIL_ORDER[Math.floor(rng() * 4)];
  }

  const hurt = foe.life <= foe.maxLife * 0.35;
  const burning = statusStacks(foe, 'burn') >= 2;
  const playerArmed = state.you.shield >= 6 || state.chain >= 2 || statusStacks(state.you, 'thorns') >= 3;
  const roll = rng();

  if ((hurt && roll < 0.45) || (burning && roll < 0.3)) {
    return { kind: 'mend', sigil, power: 6 + bonus + Math.floor(rng() * 4) };
  }
  if (playerArmed && roll < 0.4) {
    return { kind: 'guard', sigil, power: 7 + bonus + Math.floor(rng() * 4) };
  }
  if (roll < 0.16) {
    return { kind: 'hex', sigil, power: 4 + Math.floor(bonus / 2) };
  }
  return { kind: 'strike', sigil, power: 6 + bonus + Math.floor(rng() * 5) };
}

export const INTENT_LABEL = {
  strike: 'STRIKES FOR',
  guard: 'GUARDS FOR',
  mend: 'MENDS FOR',
  hex: 'HEXES: DRAIN',
};
