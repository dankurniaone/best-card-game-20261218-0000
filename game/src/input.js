// Mouse and keyboard. Click a card or press its number; arrows move the
// focus ring, Enter plays the focused card, Space ends the turn.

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

  document.getElementById('end-turn-button').addEventListener('click', () => handlers.endTurn());
  document.getElementById('start-button').addEventListener('click', () => handlers.start());
  document.getElementById('end-button').addEventListener('click', () => handlers.advance());
  document.getElementById('mute-button').addEventListener('click', () => handlers.toggleMute());
  document.getElementById('restart-button').addEventListener('click', () => handlers.restart());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key >= '1' && key <= '7') handlers.playCard(Number(key) - 1);
    else if (key === ' ' || key === 'Spacebar') { event.preventDefault(); handlers.endTurnOrAdvance(); }
    else if (key === 'Enter') handlers.confirm();
    else if (key === 'ArrowLeft' || key === 'a') handlers.moveFocus(-1);
    else if (key === 'ArrowRight' || key === 'd') handlers.moveFocus(1);
    else if (key === 'm' || key === 'M') handlers.toggleMute();
    else if (key === 'r' || key === 'R') handlers.restart();
  });
}
