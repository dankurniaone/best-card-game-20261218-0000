// The rival's brain. It always shows its next move before you act: the
// intent banner names the kind, the sigil and the number, so every turn
// is a counter-pick. Sigil wheel: Tide douses Ember, Ember burns Thorn,
// Thorn snags Gale, Gale scatters Tide.
//
// Traits bend the intent in the open. Mirror Gale copies the last sigil
// you played, so you choose what Vex shows you. Enrage fattens the
// Warden's numbers below half life. A burning rival mends more often,
// which tells you the burn is working. From turn two it may instead
// summon a warden into its lane: the banner names the beast and its
// numbers, so you get a turn to aim strikes at it or race past it. It
// summons sooner when your lane is already swinging at it.

import { SIGILS, SIGIL_ORDER, RIVAL_WARDENS } from './cards.js';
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
  let bonus = rival.intentBonus + (state.roadBonus || 0);
  // The Fourfold Warden fights in phases: each new house hits harder,
  // and its intent always shows the phase house, so the counter you
  // need changes under you at 2/3 and 1/3 life.
  if (rival.trait.id === 'enrage') bonus += ((state.phase || 1) - 1) * 3;

  let sigil;
  if (rival.trait.id === 'enrage' && state.phaseHouse) {
    sigil = state.phaseHouse;
  } else if (rival.trait.id === 'mirror' && state.lastSigilEver) {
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
  const laneOpen = state.wardens && state.wardens.foe.length < 2;
  const yourLaneSwinging = state.wardens && state.wardens.you.length > 0;
  if (laneOpen && state.turn >= 2 && roll < (yourLaneSwinging ? 0.52 : 0.4)) {
    const beast = RIVAL_WARDENS[sigil];
    const scale = Math.floor((state.rivalIndex || 0) / 2);
    return {
      kind: 'summon', sigil, power: beast.atk + scale,
      wardenName: beast.name, wardenHp: beast.hp + scale * 2,
    };
  }
  return { kind: 'strike', sigil, power: 6 + bonus + Math.floor(rng() * 5) };
}

export const INTENT_LABEL = {
  strike: 'STRIKES',
  guard: 'GUARDS',
  mend: 'MENDS',
  hex: 'HEX DRAIN',
  summon: 'SUMMONS',
};
