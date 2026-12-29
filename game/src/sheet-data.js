// Sheet geometry, teams and small shared helpers for Hammer at Gullrock.
// World units are metres. x runs down the sheet from the hack (left) to the
// house (right); y runs across the sheet, 0 on the centre line. The sheet is
// a slightly shortened club sheet so a draw takes seconds, not half a minute,
// but every line a curler reads is where it should be relative to the house.

export const SHEET = {
  length: 31,          // painted ice from x=0 to x=31
  halfWidth: 2.375,    // side lines at y = +/-2.375
  hackX: 4,            // delivery starts here
  hogX: 13,            // a stone must fully cross this to stay in play
  teeX: 27,            // centre of the house (the button)
  houseR: 1.83,        // outer (12-foot) ring radius
  backX: 27 + 1.83,    // back line, tangent to the house
  stoneR: 0.145,       // a curling stone is about 29 cm across
};

// Rings of the house, outermost first, with their broadcast colours. The
// house is painted teal and rust to match the two harbour clubs.
export const HOUSE_RINGS = [
  { r: 1.83, fill: '#2e7f8f' },
  { r: 1.22, fill: '#eef4f2' },
  { r: 0.61, fill: '#b5502f' },
  { r: 0.15, fill: '#eef4f2' },
];

export const TEAMS = [
  {
    id: 0,
    name: 'GULLROCK',
    short: 'GUL',
    handle: '#1f9e8f',   // teal handles: the player's club
    dark: '#14665c',
    coat: '#1d6f64',
    motto: 'the gull harbour club',
  },
  {
    id: 1,
    name: 'SALTMARSH',
    short: 'SAL',
    handle: '#c8502e',   // rust-red handles: the visiting club
    dark: '#8c3520',
    coat: '#93391f',
    motto: 'up from the salt pans',
  },
];

export const STONES_PER_END = 8;   // per team, as in a real end
export const ENDS_IN_MATCH = 6;    // a harbour-evening match, extra end if tied

// Deterministic little RNG so AI choices and ice pebble are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function distToButton(stone) {
  const dx = stone.x - SHEET.teeX;
  return Math.hypot(dx, stone.y);
}

// A stone counts in the house when any part of it touches the outer ring.
export function inHouse(stone) {
  return distToButton(stone) <= SHEET.houseR + SHEET.stoneR;
}

// In the free guard zone: between hog line and tee line, outside the house.
export function inFreeGuardZone(stone) {
  return stone.x > SHEET.hogX && stone.x < SHEET.teeX && !inHouse(stone);
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
