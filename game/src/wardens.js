// The warden lane. Wardens are creatures that stay on the table: each
// side holds up to three, and at the end of its owner's turn every
// ready warden strikes. Wardens clash with the front enemy warden
// first and only reach the duelist behind it once the lane is clear,
// so a summon is both a clock and a wall. Your strike cards can be
// aimed: at the rival, or at the front rival warden to clear the lane
// before it eats your own. The rival summons through its telegraphed
// intent, so its warden is a move you read a turn ahead, like the rest.

export const LANE_MAX = 3;

export function emptyLanes() {
  return { you: [], foe: [] };
}

export function laneFull(duel, side) {
  return duel.wardens[side].length >= LANE_MAX;
}

export function frontWarden(duel, side) {
  return duel.wardens[side][0] || null;
}

// A warden from a card (yours) or from an intent (the rival's). The
// chain that summoned it is baked in as +1 attack, named on the token.
export function summonWarden(duel, side, spec, chainBonus) {
  const warden = {
    id: spec.id,
    name: spec.name,
    sigil: spec.sigil,
    atk: spec.atk + (chainBonus ? 1 : 0),
    hp: spec.hp,
    maxHp: spec.hp,
    chained: Boolean(chainBonus),
    ready: side === 'you',
  };
  duel.wardens[side].push(warden);
  return warden;
}

// Damage to one warden. Returns true when it falls and leaves the lane.
export function hurtWarden(duel, side, warden, amount) {
  warden.hp = Math.max(0, warden.hp - amount);
  if (warden.hp > 0) return false;
  duel.wardens[side] = duel.wardens[side].filter((w) => w !== warden);
  if (side === 'foe' && duel.wardens.foe.length === 0) duel.aim = 'foe';
  return true;
}

// One side's wardens strike, front to back. Each hits the front enemy
// warden if there is one, else the duelist (through hurtFace, which
// owns shield rules). Events carry names so the screen can float them.
export function wardensStrike(duel, side, hurtFace) {
  const events = [];
  const enemy = side === 'you' ? 'foe' : 'you';
  for (const warden of duel.wardens[side].slice()) {
    if (!warden.ready) {
      warden.ready = true;
      continue;
    }
    const target = frontWarden(duel, enemy);
    if (target) {
      const fell = hurtWarden(duel, enemy, target, warden.atk);
      events.push({
        type: 'wardenClash', side, name: warden.name, target: target.name,
        amount: warden.atk, fell,
      });
    } else {
      const hit = hurtFace(enemy, warden.atk);
      events.push({
        type: 'wardenHit', side, name: warden.name, amount: warden.atk,
        dealt: hit.dealt, brokeShield: hit.brokeShield,
      });
    }
  }
  return events;
}

export function lanePower(duel, side) {
  return duel.wardens[side].reduce((sum, w) => sum + w.atk, 0);
}
