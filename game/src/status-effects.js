// Status stacks that tick over turns. Burn and Regen fire once a round
// and then shed a stack. Weaken shaves the rival's shown intent and
// sheds a stack after the rival acts. Thorns stays up all duel and
// bites whoever strikes its owner. Chips on both portraits show every
// stack, so the board state is readable at a glance.

export const STATUS_DEFS = {
  burn: { name: 'BURN', mark: '♨', color: '#ff8a3c', text: 'takes that much damage each turn, through guard' },
  regen: { name: 'REGEN', mark: '✚', color: '#7be495', text: 'mends that much each turn' },
  weaken: { name: 'WEAKEN', mark: '▼', color: '#c07bff', text: 'the shown intent is that much weaker' },
  thorns: { name: 'THORNS', mark: '✜', color: '#54d96a', text: 'striking this side bites back for that much' },
};

export const STATUS_ORDER = ['burn', 'regen', 'weaken', 'thorns'];

const STACK_CAP = { burn: 9, regen: 9, weaken: 9, thorns: 6 };

export function emptyStatus() {
  return { burn: 0, regen: 0, weaken: 0, thorns: 0 };
}

export function addStatus(duelist, key, amount) {
  duelist.status[key] = Math.min(STACK_CAP[key], duelist.status[key] + amount);
  return duelist.status[key];
}

export function statusStacks(duelist, key) {
  return duelist.status ? duelist.status[key] : 0;
}

export function activeStatuses(duelist) {
  return STATUS_ORDER
    .filter((key) => statusStacks(duelist, key) > 0)
    .map((key) => ({ key, stacks: duelist.status[key], ...STATUS_DEFS[key] }));
}

// One round of ticking for one side. Burn ignores shield. Both shed a
// stack after firing, so a Burn 3 deals 3, then 2, then 1. Returns the
// events the screen floats over the portrait.
export function tickStatuses(duelist, side) {
  const events = [];
  const status = duelist.status;
  if (status.burn > 0) {
    const amount = status.burn;
    duelist.life = Math.max(0, duelist.life - amount);
    status.burn -= 1;
    events.push({ type: 'burnTick', side, amount });
  }
  if (status.regen > 0 && duelist.life > 0) {
    const amount = Math.min(duelist.maxLife - duelist.life, status.regen);
    duelist.life += amount;
    status.regen -= 1;
    if (amount > 0) events.push({ type: 'regenTick', side, amount });
  }
  return events;
}

// Weaken fades after the rival has acted on the weakened intent.
export function fadeWeaken(duelist) {
  if (duelist.status.weaken > 0) duelist.status.weaken -= 1;
}

// Damage a striker takes for hitting a thorned side. Thorns ignore
// shield: the bite lands on life, which is what makes big multi-strike
// turns against Old Bramblethorn a real choice.
export function thornsBite(defender, attacker) {
  const bite = statusStacks(defender, 'thorns');
  if (bite <= 0) return 0;
  attacker.life = Math.max(0, attacker.life - bite);
  return bite;
}
