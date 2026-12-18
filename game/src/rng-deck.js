// Seeded randomness and deck handling. Same seed, same shuffle, so a
// screenshot staged with ?seed= shows the same real hand every time.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function shuffleInPlace(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const held = list[i];
    list[i] = list[j];
    list[j] = held;
  }
  return list;
}

export function drawCards(duelist, count, rng) {
  const drawn = [];
  for (let n = 0; n < count; n++) {
    if (duelist.hand.length >= 7) break;
    if (duelist.deck.length === 0) {
      if (duelist.discard.length === 0) break;
      duelist.deck = shuffleInPlace(duelist.discard.splice(0), rng);
    }
    const id = duelist.deck.pop();
    duelist.hand.push(id);
    drawn.push(id);
  }
  return drawn;
}
