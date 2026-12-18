// Mouse and keyboard. Click a card or press its number; arrows move the
// focus ring, Enter plays the focused card, Space ends the turn. Click
// the rival warden lane or press T to aim strike cards at its front
// warden instead of the rival. On the win screen the number keys and
// clicks pick a draft reward instead.

export function bindInput(handlers) {
  const hand = document.getElementById('your-hand');
  hand.addEventListener('click', (event) => {
    const node = event.target.closest('.hand-card');
    if (node) handlers.playCard(Number(node.dataset.index));
  });
  hand.addEventListener('mouseover', (event) => {
    const node = event.target.closest('.hand-card');
    if (node) handlers.focusCard(Number(node.dataset.index));
  });

  const draftZone = document.getElementById('draft-zone');
  draftZone.addEventListener('click', (event) => {
    const node = event.target.closest('.draft-pick');
    if (node) handlers.pickDraft(Number(node.dataset.draft));
  });

  document.getElementById('foe-wardens').addEventListener('click', () => handlers.toggleAim());
  document.getElementById('end-turn-button').addEventListener('click', () => handlers.endTurn());
  document.getElementById('start-button').addEventListener('click', () => handlers.start());
  document.getElementById('end-button').addEventListener('click', () => handlers.advance());
  document.getElementById('mute-button').addEventListener('click', () => handlers.toggleMute());
  document.getElementById('restart-button').addEventListener('click', () => handlers.restart());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key >= '1' && key <= '7') handlers.numberKey(Number(key) - 1);
    else if (key === ' ' || key === 'Spacebar') { event.preventDefault(); handlers.endTurnOrAdvance(); }
    else if (key === 'Enter') handlers.confirm();
    else if (key === 'ArrowLeft' || key === 'a') handlers.moveFocus(-1);
    else if (key === 'ArrowRight' || key === 'd') handlers.moveFocus(1);
    else if (key === 't' || key === 'T') handlers.toggleAim();
    else if (key === 'm' || key === 'M') handlers.toggleMute();
    else if (key === 'r' || key === 'R') handlers.restart();
  });
}
