// Card artwork as inline SVG. Each house gets a layered scene, not a
// glyph on a black box: Ember is a rayed sun over a ridge, Tide is
// moonlit wave layers, Thorn is a vine arch, Gale is wind streaks
// curling round a spiral. The house sigil sits in the middle of its
// scene, told apart by colour and shape at thumbnail size. Particle
// placement is seeded by card id, so no two cards scatter alike.

import { SIGILS, RARITY_LABEL, KIND_MARK, wardenHp } from './cards.js';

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

// A tiny deterministic scatter from the card id: same card, same sparks.
function scatter(id, count, width, height) {
  let state = 7;
  for (const ch of id) state = (state * 31 + ch.charCodeAt(0)) >>> 0;
  const points = [];
  for (let i = 0; i < count; i++) {
    state = (state * 1103515245 + 12345) >>> 0;
    const x = (state % 1000) / 1000 * width;
    state = (state * 1103515245 + 12345) >>> 0;
    const y = (state % 1000) / 1000 * height;
    points.push({ x: x.toFixed(1), y: y.toFixed(1), r: 1.4 + (i % 3) });
  }
  return points;
}

function emberScene(card, house) {
  const sunX = 62 + cardSeed(card.id) * 76;
  const sunY = 44 + cardSeed(`${card.id}y`) * 30;
  let rays = '';
  for (let i = 0; i < 12; i++) {
    const angle = (i * 30 * Math.PI) / 180 + cardSeed(card.id);
    const x1 = sunX + Math.cos(angle) * 34;
    const y1 = sunY + Math.sin(angle) * 34;
    const x2 = sunX + Math.cos(angle + 0.16) * 96;
    const y2 = sunY + Math.sin(angle + 0.16) * 96;
    const x3 = sunX + Math.cos(angle - 0.16) * 96;
    const y3 = sunY + Math.sin(angle - 0.16) * 96;
    rays += `<polygon points="${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)}" fill="${house.color}" opacity="${i % 2 ? 0.16 : 0.3}"/>`;
  }
  const sparks = scatter(card.id, 16, 200, 104)
    .map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="#ffd257" opacity="0.85"/>`).join('');
  return `${rays}
    <circle cx="${sunX}" cy="${sunY}" r="40" fill="url(#glow-${card.id})"/>
    <circle cx="${sunX}" cy="${sunY}" r="27" fill="#ffb35c" opacity="0.9"/>
    ${sparks}
    <path d="M0 120 L34 92 L64 108 L96 88 L130 106 L162 90 L200 110 L200 120 Z" fill="#2a0d04" opacity="0.92"/>`;
}

function wavePath(y, lift) {
  return `M0 ${y} C 28 ${y - lift}, 52 ${y + lift}, 82 ${y} S 138 ${y - lift}, 168 ${y} S 196 ${y + lift * 0.6}, 200 ${y} L200 120 L0 120 Z`;
}

function tideScene(card, house) {
  const bubbles = scatter(card.id, 14, 200, 110)
    .map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${p.r + 1}" fill="none" stroke="${house.pale}" stroke-width="1.3" opacity="0.65"/>`).join('');
  const moonX = 36 + cardSeed(card.id) * 128;
  return `
    <circle cx="${moonX}" cy="26" r="17" fill="#eaf7ff" opacity="0.95"/>
    <circle cx="${moonX - 8}" cy="21" r="15" fill="${house.deep}" opacity="0.55"/>
    <circle cx="100" cy="58" r="42" fill="url(#glow-${card.id})"/>
    ${bubbles}
    <path d="${wavePath(74, 9)}" fill="#0e5d8f" opacity="0.75"/>
    <path d="${wavePath(90, 10)}" fill="#083f66" opacity="0.88"/>
    <path d="${wavePath(104, 8)}" fill="#052a47" opacity="0.96"/>
    <path d="M0 74 C 28 65, 52 83, 82 74 S 138 65, 168 74" fill="none" stroke="${house.pale}" stroke-width="2.4" opacity="0.8"/>`;
}

function thornScene(card, house) {
  let leaves = '';
  const spots = scatter(card.id, 11, 176, 96);
  spots.forEach((p, i) => {
    const x = 12 + Number(p.x);
    const y = 8 + Number(p.y);
    leaves += `<ellipse cx="${x}" cy="${y}" rx="${12 + (i % 3) * 4}" ry="6" fill="${i % 2 ? '#35b558' : house.color}" opacity="0.95" transform="rotate(${(i * 47) % 140 - 70} ${x} ${y})"/>`;
  });
  let thorns = '';
  for (let i = 0; i < 7; i++) {
    const x = 16 + i * 28;
    thorns += `<polygon points="${x},120 ${x + 7},${96 + (i % 3) * 6} ${x + 14},120" fill="#0a3319"/>`;
  }
  return `
    <circle cx="100" cy="58" r="42" fill="url(#glow-${card.id})"/>
    <path d="M-6 118 C 26 52, 58 18, 104 12 C 150 6, 186 34, 206 84" fill="none" stroke="#1d7a3c" stroke-width="7" stroke-linecap="round"/>
    <path d="M-6 84 C 34 96, 66 78, 98 88 C 138 100, 172 88, 206 104" fill="none" stroke="#145c2c" stroke-width="6" stroke-linecap="round"/>
    ${leaves}${thorns}`;
}

function galeScene(card, house) {
  const lean = cardSeed(card.id) > 0.5 ? 1 : -1;
  let streaks = '';
  for (let i = 0; i < 6; i++) {
    const y = 18 + i * 17;
    const bend = (i % 2 ? 14 : -12) * lean;
    streaks += `<path d="M-8 ${y} C 52 ${y + bend}, 128 ${y - bend}, 208 ${y + bend * 0.5}" fill="none" stroke="${house.pale}" stroke-width="${3.6 - i * 0.3}" stroke-linecap="round" opacity="${0.9 - i * 0.1}"/>`;
  }
  const motes = scatter(card.id, 12, 200, 110)
    .map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="${house.pale}" opacity="0.8"/>`).join('');
  return `
    <circle cx="100" cy="58" r="44" fill="url(#glow-${card.id})"/>
    ${streaks}
    <ellipse cx="42" cy="102" rx="42" ry="13" fill="#24103f" opacity="0.9"/>
    <ellipse cx="160" cy="108" rx="48" ry="14" fill="#1a0b30" opacity="0.95"/>
    ${motes}`;
}

const SCENES = { ember: emberScene, tide: tideScene, thorn: thornScene, gale: galeScene };

// A stable 0..1 seed from the card id. Scenes lean on it for sun and
// moon placement, streak bend and leaf tilt, so two cards of one house
// share weather without sharing a picture.
export function cardSeed(id) {
  let state = 13;
  for (const ch of id) state = (state * 41 + ch.charCodeAt(0)) >>> 0;
  return (state % 997) / 997;
}

const KIND_EMBLEM = { strike: '⚔', guard: '⛨', mend: '✚', trick: '✦', warden: '♞' };

// The full card window: sky gradient, house scene, sigil in the middle
// with a pale rim so the shape pops against its own weather. A kind
// emblem sits in the corner, so what a card does reads before its text.
export function sceneSvg(card) {
  const house = SIGILS[card.sigil];
  const sigil = house.shape === 'spiral'
    ? `<path d="${SPIRAL}" transform="translate(66 24) scale(0.68)" fill="none" stroke="${house.pale}" stroke-width="13" stroke-linecap="round" opacity="0.9"/>
       <path d="${SPIRAL}" transform="translate(66 24) scale(0.68)" fill="none" stroke="${house.color}" stroke-width="9" stroke-linecap="round"/>`
    : `<path d="${PATHS[house.shape]}" transform="translate(66 24) scale(0.68)" fill="${house.color}" fill-rule="evenodd" stroke="${house.pale}" stroke-width="3.4"/>`;
  return `<svg class="card-scene" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="glow-${card.id}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${house.color}" stop-opacity="0.95"/>
        <stop offset="62%" stop-color="${house.deep}" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="${house.deep}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="sky-${card.id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${house.deep}"/>
        <stop offset="100%" stop-color="#161c2e"/>
      </linearGradient>
    </defs>
    <rect width="200" height="120" fill="url(#sky-${card.id})"/>
    ${SCENES[card.sigil](card, house)}
    ${sigil}
    ${card.kind ? `<circle cx="178" cy="98" r="17" fill="rgba(10,12,20,0.82)" stroke="${house.pale}" stroke-width="2.4"/>
    <text x="178" y="106" text-anchor="middle" font-size="21" fill="${house.pale}">${KIND_EMBLEM[card.kind] || ''}</text>` : ''}
  </svg>`;
}

export function cardClass(card) {
  return `card rarity-${card.rarity || 'common'} house-${card.sigil}`;
}

export function cardFaceHtml(card, options) {
  const house = SIGILS[card.sigil];
  const opts = options || {};
  const power = card.kind === 'trick' ? '✦'
    : card.kind === 'warden' ? `<span class="warden-power">⚔${card.power} ♥${wardenHp(card)}</span>`
    : card.power;
  return `
    <div class="card-top">
      <span class="card-cost" title="Energy cost">${card.cost}</span>
      <span class="card-house" style="color:${house.deep}">${house.name.toUpperCase()}</span>
      <span class="rarity-gem" title="${RARITY_LABEL[card.rarity || 'common']}">◆</span>
    </div>
    <div class="card-name">${card.name}</div>
    <div class="card-window">${sceneSvg(card)}</div>
    <div class="card-power-row">
      <span class="card-kind">${card.kind === 'warden' ? '♞' : `${opts.kindMark || ''} ${card.kind.toUpperCase()}`}</span>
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
