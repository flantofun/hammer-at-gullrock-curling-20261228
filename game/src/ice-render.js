// The sheet and its harbour setting. The main view is a broadcast camera
// looking down at the house end of the ice (it pans back to the hack while a
// stone is delivered); a thin strip above it always shows the whole sheet,
// so the player can read guards, hog line and house in one glance.

import { SHEET, HOUSE_RINGS, TEAMS, makeRng } from './sheet-data.js';

export const VIEW = {
  w: 1280,
  h: 800,
  sheetTop: 196,          // main ice band
  sheetBottom: 668,
  metresAcross: 15.6,     // world metres visible in the main view
};

export function makeView(camX) {
  const scale = VIEW.w / VIEW.metresAcross;
  const cy = (VIEW.sheetTop + VIEW.sheetBottom) / 2;
  return {
    camX,
    scale,
    px: (x) => (x - camX) * scale,
    py: (y) => cy + y * scale,
    stoneR: SHEET.stoneR * scale,
  };
}

// Pebble: the frozen droplets that make curling ice fast. Precomputed once
// in world space so it does not swim as the camera pans.
const pebble = [];
{
  const rng = makeRng(20261229);
  for (let i = 0; i < 2600; i++) {
    pebble.push({ x: rng() * SHEET.length, y: (rng() * 2 - 1) * SHEET.halfWidth, r: 0.6 + rng() * 1.5 });
  }
}

export function drawHarbour(ctx, time) {
  // Dawn sky band above the boards, harbour water below: Gullrock plays on
  // the frozen harbour itself, lanterns still lit.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.sheetTop);
  sky.addColorStop(0, '#16283d');
  sky.addColorStop(0.75, '#2c4a63');
  sky.addColorStop(1, '#7d94a4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.sheetTop);
  const water = ctx.createLinearGradient(0, VIEW.sheetBottom, 0, VIEW.h);
  water.addColorStop(0, '#274b5e');
  water.addColorStop(1, '#10222f');
  ctx.fillStyle = water;
  ctx.fillRect(0, VIEW.sheetBottom, VIEW.w, VIEW.h - VIEW.sheetBottom);
  // Water glints.
  ctx.strokeStyle = 'rgba(190,220,230,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = VIEW.sheetBottom + 18 + ((i * 37) % 104);
    const x = ((i * 173 + Math.sin(time * 0.4 + i) * 14) % (VIEW.w + 120)) - 60;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 34 + (i % 4) * 12, y);
    ctx.stroke();
  }
  drawHarbourProps(ctx, time);
  drawBoards(ctx);
  drawLanterns(ctx, time);
}

function drawBoards(ctx) {
  // Timber boards framing the ice, with painted club names.
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(0, VIEW.sheetTop - 26, VIEW.w, 26);
  ctx.fillRect(0, VIEW.sheetBottom, VIEW.w, 26);
  ctx.fillStyle = '#5d4832';
  for (let x = 0; x < VIEW.w; x += 64) {
    ctx.fillRect(x + 2, VIEW.sheetTop - 24, 60, 3);
    ctx.fillRect(x + 2, VIEW.sheetBottom + 3, 60, 3);
  }
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8dcc0';
  ctx.fillText('G U L L R O C K   C U R L I N G   C L U B   ·   E S T .  1 8 9 4', VIEW.w / 2, VIEW.sheetTop - 8);
  ctx.fillStyle = 'rgba(232,220,192,0.75)';
  ctx.fillText('S A L T M A R S H   v i s i t i n g', VIEW.w / 2, VIEW.sheetBottom + 18);
}

function drawLanterns(ctx, time) {
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 142;
    for (const y of [VIEW.sheetTop - 44, VIEW.sheetBottom + 44]) {
      const flicker = 0.82 + 0.18 * Math.sin(time * 7 + i * 2.3 + y);
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 46);
      glow.addColorStop(0, `rgba(255,190,90,${0.5 * flicker})`);
      glow.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2c2118';
      ctx.fillRect(x - 5, y - 9, 10, 18);
      ctx.fillStyle = `rgba(255,205,110,${flicker})`;
      ctx.fillRect(x - 3, y - 6, 6, 12);
    }
  }
}

export function drawSheet(ctx, view) {
  const top = view.py(-SHEET.halfWidth);
  const bottom = view.py(SHEET.halfWidth);
  const left = view.px(0);
  const right = view.px(SHEET.length);
  // Ice body with a soft centre sheen.
  const ice = ctx.createLinearGradient(0, top, 0, bottom);
  ice.addColorStop(0, '#cfe3ea');
  ice.addColorStop(0.5, '#eef6f7');
  ice.addColorStop(1, '#c9dde7');
  ctx.fillStyle = ice;
  ctx.fillRect(Math.max(0, left), top, Math.min(VIEW.w, right) - Math.max(0, left), bottom - top);
  // Pebble speckle.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (const p of pebble) {
    const x = view.px(p.x);
    if (x < -4 || x > VIEW.w + 4) continue;
    ctx.beginPath();
    ctx.arc(x, view.py(p.y), p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  drawHouse(ctx, view);
  drawLines(ctx, view, top, bottom);
  // Side lines.
  ctx.strokeStyle = '#31566b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, top); ctx.lineTo(VIEW.w, top);
  ctx.moveTo(0, bottom); ctx.lineTo(VIEW.w, bottom);
  ctx.stroke();
}

function drawHouse(ctx, view) {
  const cx = view.px(SHEET.teeX);
  const cy = view.py(0);
  for (const ring of HOUSE_RINGS) {
    ctx.fillStyle = ring.fill;
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r * view.scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(24,48,64,0.35)';
  ctx.lineWidth = 1.5;
  for (const ring of HOUSE_RINGS) {
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r * view.scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The button: a brass pin at the very centre.
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawLines(ctx, view, top, bottom) {
  const line = (x, colour, width, dash) => {
    const px = view.px(x);
    if (px < -10 || px > VIEW.w + 10) return;
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    ctx.moveTo(px, top);
    ctx.lineTo(px, bottom);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  // Centre line the length of the sheet.
  ctx.strokeStyle = 'rgba(49,86,107,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(Math.max(0, view.px(0)), view.py(0));
  ctx.lineTo(Math.min(VIEW.w, view.px(SHEET.length)), view.py(0));
  ctx.stroke();
  line(SHEET.hogX, '#b5502f', 5);            // hog line
  line(SHEET.teeX, 'rgba(49,86,107,0.55)', 2); // tee line
  line(SHEET.backX, '#31566b', 4);           // back line
  // Free guard zone shading between hog and house.
  const fgzL = Math.max(0, view.px(SHEET.hogX));
  const fgzR = Math.min(VIEW.w, view.px(SHEET.teeX - SHEET.houseR));
  if (fgzR > fgzL) {
    ctx.fillStyle = 'rgba(217,164,65,0.10)';
    ctx.fillRect(fgzL, top, fgzR - fgzL, bottom - top);
  }
  // Labels a new curler can read off the ice.
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = (x, text, colour) => {
    const px = view.px(x);
    if (px < 30 || px > VIEW.w - 30) return;
    ctx.fillStyle = colour;
    ctx.fillText(text, px, top + 20);
  };
  label(SHEET.hackX, 'HACK', 'rgba(49,86,107,0.8)');
  label(SHEET.hogX, 'HOG LINE', 'rgba(150,64,38,0.9)');
  label((SHEET.hogX + SHEET.teeX - SHEET.houseR) / 2, 'FREE GUARD ZONE', 'rgba(140,105,30,0.85)');
  label(SHEET.backX, 'BACK', 'rgba(49,86,107,0.8)');
  // The hack itself: two rubber footholds.
  const hx = view.px(SHEET.hackX);
  if (hx > -20 && hx < VIEW.w + 20) {
    ctx.fillStyle = '#22303c';
    ctx.fillRect(hx - 16, view.py(-0.22), 26, 9);
    ctx.fillRect(hx - 16, view.py(0.13), 26, 9);
  }
}

// The whole-sheet strip: every stone, the house, and where the camera is.
export function drawOverview(ctx, match, view, trail) {
  const x0 = 56;
  const x1 = VIEW.w - 56;
  const y = 138;
  const h = 40;
  const sx = (wx) => x0 + (wx / SHEET.length) * (x1 - x0);
  ctx.fillStyle = 'rgba(10,24,36,0.72)';
  roundRect(ctx, x0 - 12, y - h / 2 - 16, x1 - x0 + 24, h + 34, 10);
  ctx.fill();
  ctx.fillStyle = '#d7e6ec';
  ctx.fillRect(x0, y - h / 2, x1 - x0, h);
  // House rings in miniature.
  const houseCx = sx(SHEET.teeX);
  for (const ring of HOUSE_RINGS) {
    ctx.fillStyle = ring.fill;
    ctx.beginPath();
    ctx.ellipse(houseCx, y, ring.r * (x1 - x0) / SHEET.length, ring.r / SHEET.halfWidth * h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lines.
  ctx.strokeStyle = '#b5502f';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx(SHEET.hogX), y - h / 2); ctx.lineTo(sx(SHEET.hogX), y + h / 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(49,86,107,0.6)';
  ctx.beginPath(); ctx.moveTo(sx(SHEET.backX), y - h / 2); ctx.lineTo(sx(SHEET.backX), y + h / 2); ctx.stroke();
  // Brush trail of the stone in flight.
  if (trail && trail.length > 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    trail.forEach((p, i) => {
      const px = sx(p.x);
      const py = y + (p.y / SHEET.halfWidth) * (h / 2);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  // Stones as coloured dots.
  for (const s of match.stones) {
    if (!s.inPlay) continue;
    ctx.fillStyle = TEAMS[s.team].handle;
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sx(s.x), y + (s.y / SHEET.halfWidth) * (h / 2), s.delivered ? 6 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Camera window marker.
  ctx.strokeStyle = 'rgba(255,205,110,0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(sx(view.camX), y - h / 2 - 4, (VIEW.metresAcross / SHEET.length) * (x1 - x0), h + 8);
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(220,235,242,0.9)';
  ctx.fillText('HACK', sx(SHEET.hackX) - 12, y + h / 2 + 14);
  ctx.fillText('HOG', sx(SHEET.hogX) - 10, y + h / 2 + 14);
  ctx.fillText('HOUSE', houseCx - 16, y + h / 2 + 14);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Harbour life around the ice: a crowd of bundled spectators behind the top
// boards, crates and barrels on the quay below, and a moored boat's mast
// with rigging against the dawn. Pure silhouette, so the ice stays readable.
function drawHarbourProps(ctx, time) {
  // Spectators: heads and shoulders along the top, scarves in club colours.
  const rng = makeRng(1894);
  for (let i = 0; i < 34; i++) {
    const x = 26 + i * 37 + rng() * 10;
    const y = VIEW.sheetTop - 52 - rng() * 14;
    const bob = Math.sin(time * 1.8 + i * 1.7) * 1.6;
    ctx.fillStyle = 'rgba(16,30,44,0.92)';
    ctx.beginPath();
    ctx.ellipse(x, y + 16 + bob, 13, 12, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y + bob, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 3 === 0 ? '#1f9e8f' : i % 3 === 1 ? '#c8502e' : '#d9a441';
    ctx.fillRect(x - 7, y + 6 + bob, 14, 4);
  }
  // Crates and barrels on the lower quay.
  const crate = (x, y, s) => {
    ctx.fillStyle = '#5d4832';
    ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = 'rgba(30,20,12,0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y); ctx.lineTo(x, y + s);
    ctx.stroke();
  };
  crate(56, VIEW.h - 64, 40);
  crate(102, VIEW.h - 52, 30);
  crate(70, VIEW.h - 102, 34);
  crate(VIEW.w - 150, VIEW.h - 60, 38);
  crate(VIEW.w - 104, VIEW.h - 48, 28);
  for (const bx of [168, VIEW.w - 196]) {
    ctx.fillStyle = '#4a3826';
    ctx.beginPath();
    ctx.ellipse(bx, VIEW.h - 42, 17, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,164,65,0.65)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(bx, VIEW.h - 52, 16, 6, 0, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(bx, VIEW.h - 32, 16, 6, 0, 0, Math.PI);
    ctx.stroke();
  }
  // Moored boat: hull and mast at the lower right, rigging lines.
  const hx = VIEW.w - 330;
  const hy = VIEW.h - 34;
  ctx.fillStyle = 'rgba(14,26,38,0.95)';
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + 150, hy);
  ctx.lineTo(hx + 128, hy + 22);
  ctx.lineTo(hx + 24, hy + 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(14,26,38,0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hx + 74, hy);
  ctx.lineTo(hx + 74, hy - 96);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(220,235,242,0.5)';
  ctx.beginPath();
  ctx.moveTo(hx + 74, hy - 96);
  ctx.lineTo(hx + 8, hy);
  ctx.moveTo(hx + 74, hy - 96);
  ctx.lineTo(hx + 142, hy);
  ctx.stroke();
  // A furled sail bundle on the boom.
  ctx.fillStyle = 'rgba(232,220,192,0.85)';
  ctx.fillRect(hx + 76, hy - 30, 58, 7);
}
