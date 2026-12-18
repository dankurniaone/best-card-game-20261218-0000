// Sigil artwork as inline SVG. Each house has its own silhouette:
// Ember a triangle flame, Tide a drop, Thorn a leaf, Gale a spiral.

import { SIGILS } from './cards.js';

const PATHS = {
  triangle: 'M50 6 L92 88 L8 88 Z M50 38 L68 76 L32 76 Z',
  drop: 'M50 4 C50 4 12 46 12 66 A38 32 0 0 0 88 66 C88 46 50 4 50 4 Z M50 44 C58 56 66 62 66 70 A16 14 0 0 1 34 70 C34 62 42 56 50 44 Z',
  leaf: 'M88 10 C40 14 14 40 12 90 C62 86 86 60 88 10 Z M22 80 C38 54 58 34 80 20 L84 26 C60 42 42 62 28 84 Z',
};

const SPIRAL = 'M50 50 m-5 0 a5 5 0 1 1 10 0 a11 11 0 1 1 -22 0 a17 17 0 1 1 34 0 a24 24 0 1 1 -48 0 a31 31 0 1 1 62 0 a38 38 0 1 1 -76 0';

export function sigilSvg(sigil, sizeClass) {
  const house = SIGILS[sigil];
  if (house.shape === 'spiral') {
    return `<svg class="sigil-art ${sizeClass || ''}" viewBox="0 0 100 100" aria-hidden="true"><path d="${SPIRAL}" fill="none" stroke="${house.color}" stroke-width="9" stroke-linecap="round"/></svg>`;
  }
  return `<svg class="sigil-art ${sizeClass || ''}" viewBox="0 0 100 100" aria-hidden="true"><path d="${PATHS[house.shape]}" fill="${house.color}" fill-rule="evenodd"/></svg>`;
}

export function cardFaceHtml(card, options) {
  const house = SIGILS[card.sigil];
  const opts = options || {};
  const power = card.kind === 'trick' ? '✦' : card.power;
  return `
    <div class="card-top">
      <span class="card-cost" title="Energy cost">${card.cost}</span>
      <span class="card-house" style="color:${house.color}">${house.name.toUpperCase()}</span>
      ${sigilSvg(card.sigil, 'sigil-small')}
    </div>
    <div class="card-name">${card.name}</div>
    <div class="card-window" style="background:radial-gradient(circle at 50% 38%, ${house.deep} 0%, #10131f 78%)">
      ${sigilSvg(card.sigil, 'sigil-big')}
    </div>
    <div class="card-power-row">
      <span class="card-kind">${opts.kindMark || ''} ${card.kind.toUpperCase()}</span>
      <span class="card-power">${power}</span>
    </div>
    <div class="card-text">${card.text}</div>`;
}

export function cardBackHtml() {
  return `<div class="card-back-inner">
    <div class="back-ring">${sigilSvg('ember', 'sigil-tiny')}${sigilSvg('tide', 'sigil-tiny')}${sigilSvg('thorn', 'sigil-tiny')}${sigilSvg('gale', 'sigil-tiny')}</div>
    <div class="back-word">SIGILFALL</div>
  </div>`;
}
