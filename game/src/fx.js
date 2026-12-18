// Table feel: cards fly to their slot, damage numbers float, portraits
// flash and shake, guards shatter, the chain meter pulses and a win
// bursts into house sigils. Everything here is decoration over state
// the rules already settled, and all of it stands down when the player
// asks their system for reduced motion.

import { SIGILS, SIGIL_ORDER } from './cards.js';
import { sigilSvg } from './card-art.js';

const el = (id) => document.getElementById(id);
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A played card lifts out of the hand, slides to the played slot and
// snaps flat. The real slot card renders underneath; this clone is the
// journey. Rects are in stage coordinates, so stage scaling cancels out.
export function flyPlayedCard(cardHtml, fromRect, toRect, stageRect) {
  if (reducedMotion() || !fromRect || !toRect) return;
  const scale = stageRect.width / 1280;
  const clone = document.createElement('div');
  clone.className = 'flying-card';
  clone.innerHTML = cardHtml;
  clone.style.left = `${(fromRect.left - stageRect.left) / scale}px`;
  clone.style.top = `${(fromRect.top - stageRect.top) / scale}px`;
  clone.style.width = `${fromRect.width / scale}px`;
  clone.style.height = `${fromRect.height / scale}px`;
  el('floater-layer').appendChild(clone);
  const dx = (toRect.left - fromRect.left) / scale;
  const dy = (toRect.top - fromRect.top) / scale;
  const shrink = (toRect.width / fromRect.width).toFixed(3);
  const flight = clone.animate([
    { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
    { transform: `translate(${dx * 0.55}px, ${dy - 90}px) scale(1.06) rotate(-4deg)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dx}px, ${dy}px) scale(${shrink}) rotate(0deg)`, opacity: 0.96 },
  ], { duration: 380, easing: 'cubic-bezier(0.25, 1.2, 0.4, 1)' });
  flight.onfinish = () => clone.remove();
  setTimeout(() => clone.remove(), 600);
}

export function spawnFloater(text, color, x, y, big) {
  const node = document.createElement('div');
  node.className = big ? 'floater floater-big' : 'floater';
  node.textContent = text;
  node.style.color = color;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  el('floater-layer').appendChild(node);
  setTimeout(() => node.remove(), 1250);
}

// Portrait hit: shake plus a red wash. Mend washes green instead.
export function flashPlate(side, kind) {
  const node = el(side === 'foe' ? 'foe-plate' : 'you-plate');
  node.classList.remove('shaking', 'hit-flash', 'mend-flash');
  void node.offsetWidth;
  if (kind === 'hit') node.classList.add('shaking', 'hit-flash');
  if (kind === 'mend') node.classList.add('mend-flash');
}

// Guard shatter: blue shards burst off the shield chip.
export function shatterGuard(side) {
  if (reducedMotion()) return;
  const plate = el(side === 'foe' ? 'foe-plate' : 'you-plate');
  const layer = el('floater-layer');
  const stageRect = el('stage').getBoundingClientRect();
  const plateRect = plate.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const cx = (plateRect.right - stageRect.left) / scale - 52;
  const cy = (plateRect.top - stageRect.top) / scale + 78;
  for (let i = 0; i < 9; i++) {
    const shard = document.createElement('span');
    shard.className = 'guard-shard';
    shard.style.left = `${cx}px`;
    shard.style.top = `${cy}px`;
    layer.appendChild(shard);
    const angle = (i / 9) * Math.PI * 2;
    const dist = 46 + (i % 3) * 22;
    shard.animate([
      { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
      { transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist + 26}px) rotate(${140 + i * 40}deg)`, opacity: 0 },
    ], { duration: 520, easing: 'ease-out' }).onfinish = () => shard.remove();
    setTimeout(() => shard.remove(), 700);
  }
}

export function pulseChain() {
  const node = el('chain-meter');
  node.classList.remove('chain-pulse');
  void node.offsetWidth;
  node.classList.add('chain-pulse');
}

// Win flourish: the four house sigils burst outward over the end
// screen, mixed with gold sparks. Loss gets none of this.
export function sigilBurst() {
  if (reducedMotion()) return;
  const layer = el('confetti-layer');
  for (let i = 0; i < 26; i++) {
    const bit = document.createElement('span');
    bit.className = 'burst-sigil';
    const sigil = SIGIL_ORDER[i % 4];
    bit.innerHTML = sigilSvg(sigil);
    bit.style.color = SIGILS[sigil].color;
    bit.style.left = '50%';
    bit.style.top = '38%';
    layer.appendChild(bit);
    const angle = (i / 26) * Math.PI * 2 + (i % 5) * 0.12;
    const dist = 230 + (i % 4) * 95;
    bit.animate([
      { transform: 'translate(-50%, -50%) scale(0.4) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist * 0.72 + 130}px)) scale(1.15) rotate(${i % 2 ? 160 : -160}deg)`, opacity: 0 },
    ], { duration: 1500 + (i % 5) * 160, easing: 'cubic-bezier(0.15, 0.8, 0.4, 1)' }).onfinish = () => bit.remove();
    setTimeout(() => bit.remove(), 2400);
  }
}
