// Stones, sweepers, the skip at the far end, and the polished brush trail
// a swept stone leaves behind it. All drawn top-down, broadcast style.

import { SHEET, TEAMS, makeRng } from './sheet-data.js';

// Granite speckle per stone, fixed by id so stones keep their faces.
function speckle(id) {
  const rng = makeRng(id * 7919 + 13);
  const dots = [];
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * 0.78;
    dots.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, r: 0.05 + rng() * 0.09 });
  }
  return dots;
}

export function drawStone(ctx, view, stone, opts = {}) {
  const x = view.px(stone.x);
  const y = view.py(stone.y);
  const r = view.stoneR;
  if (x < -r * 2 || x > 1280 + r * 2) return;
  const team = TEAMS[stone.team];
  // Shadow.
  ctx.fillStyle = 'rgba(24,48,64,0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 5, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  // Granite body.
  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.2, x, y, r);
  body.addColorStop(0, '#9aa7ad');
  body.addColorStop(0.7, '#6e7d84');
  body.addColorStop(1, '#4c5a61');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(240,246,248,0.5)';
  for (const d of speckle(stone.id)) {
    ctx.beginPath();
    ctx.arc(x + d.x * r, y + d.y * r, d.r * r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Running band and the coloured handle plate.
  ctx.strokeStyle = 'rgba(30,42,50,0.55)';
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = team.handle;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Handle bar, turned by the stone's rotation as it travels.
  const ang = opts.handleAngle ?? -0.5;
  ctx.strokeStyle = '#e8e2d2';
  ctx.lineWidth = Math.max(3, r * 0.3);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(ang) * r * 0.34, y - Math.sin(ang) * r * 0.34);
  ctx.lineTo(x + Math.cos(ang) * r * 0.34, y + Math.sin(ang) * r * 0.34);
  ctx.stroke();
  ctx.lineCap = 'butt';
  if (opts.shotRing) {
    // The stone lying shot wears a pulsing brass ring.
    ctx.strokeStyle = 'rgba(217,164,65,0.95)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(x, y, r + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (opts.number != null) {
    ctx.font = `800 ${Math.round(r * 0.72)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(String(opts.number), x, y + 1);
    ctx.textBaseline = 'alphabetic';
  }
}

// The brush trail: two polished streaks where the brooms have worked the
// ice in front of the stone, plus the stone's own faint track.
export function drawBrushTrail(ctx, view, trail, sweeping) {
  if (!trail || trail.length < 2) return;
  const drawPath = (offset, width, colour) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    trail.forEach((p, i) => {
      const x = view.px(p.x);
      const y = view.py(p.y + offset);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.lineCap = 'butt';
  };
  drawPath(0, view.stoneR * 1.15, 'rgba(255,255,255,0.20)');
  if (sweeping || trail.swept) {
    drawPath(-0.17, view.stoneR * 0.62, 'rgba(255,255,255,0.55)');
    drawPath(0.17, view.stoneR * 0.62, 'rgba(255,255,255,0.55)');
    drawPath(-0.17, view.stoneR * 0.3, 'rgba(190,225,238,0.8)');
    drawPath(0.17, view.stoneR * 0.3, 'rgba(190,225,238,0.8)');
  }
}

// Two sweepers flank the travelling stone, brooms working the ice ahead of
// it. When sweeping hard they lean in and the brooms blur; otherwise they
// jog alongside, brooms up.
export function drawSweepers(ctx, view, stone, sweeping, time) {
  if (!stone || !stone.moving) return;
  // On hit weight the sweepers stand clear; nobody sweeps a take-out
  // through the house.
  if (Math.hypot(stone.vx, stone.vy) > 2.3) return;
  const team = TEAMS[stone.team];
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const fx = stone.vx / speed;
  const fy = stone.vy / speed;
  for (const side of [-1, 1]) {
    const wx = stone.x + fx * 0.42 - fy * side * 0.52;
    const wy = stone.y + fy * 0.42 + fx * side * 0.52;
    const x = view.px(wx);
    const y = view.py(wy);
    if (x < -40 || x > 1320) continue;
    const bob = Math.sin(time * 11 + side * 2) * 2.2;
    // Legs in motion.
    ctx.strokeStyle = '#26313c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const stride = Math.sin(time * 11 + side * 2) * 9;
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x - 7 + stride * 0.4, y + 22);
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x + 7 - stride * 0.4, y + 22);
    ctx.stroke();
    // Coat.
    ctx.fillStyle = team.coat;
    ctx.beginPath();
    ctx.ellipse(x, y + bob * 0.4, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(x - 13, y + bob * 0.4 + 4, 26, 4);
    // Head with a woollen hat in team colours.
    ctx.fillStyle = '#e8c39a';
    ctx.beginPath();
    ctx.arc(x, y - 16 + bob * 0.4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.handle;
    ctx.beginPath();
    ctx.arc(x, y - 19 + bob * 0.4, 8.4, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 8.4, y - 20 + bob * 0.4, 16.8, 3.4);
    // Broom: shaft to the ice in front of the stone, head scrubbing.
    const scrub = sweeping ? Math.sin(time * 26 + side * 3) * 10 : 0;
    const bx = view.px(stone.x + fx * 0.34) + scrub * 0.4;
    const by = view.py(stone.y + fy * 0.34) + side * 8 + scrub;
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x + fx * 8, y + bob * 0.4);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.fillStyle = sweeping ? '#d9a441' : '#a8895a';
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(fy, fx) + Math.PI / 2);
    ctx.fillRect(-13, -4, 26, 8);
    ctx.restore();
    ctx.lineCap = 'butt';
  }
}

// The skip stands behind the house holding the broom the thrower aims at.
export function drawSkip(ctx, view, teamId, aimY, time) {
  const team = TEAMS[teamId];
  const x = view.px(SHEET.teeX + 0.4);
  const y = view.py(aimY);
  if (x < -40 || x > 1320) return;
  const sway = Math.sin(time * 1.6) * 1.6;
  ctx.fillStyle = 'rgba(24,48,64,0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 24, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#26313c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x - 7, y + 24);
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x + 7, y + 24);
  ctx.stroke();
  ctx.fillStyle = team.coat;
  ctx.beginPath();
  ctx.ellipse(x + sway * 0.3, y, 13, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(x + sway * 0.3, y - 20, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.handle;
  ctx.beginPath();
  ctx.arc(x + sway * 0.3, y - 23, 8.4, Math.PI, Math.PI * 2);
  ctx.fill();
  // Broom planted on the aim point, head up like a target.
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 2);
  ctx.lineTo(x - 26, y + 16);
  ctx.stroke();
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(x - 38, y + 12, 24, 8);
  ctx.lineCap = 'butt';
}

// A gull that occasionally crosses the harbour for luck.
export function drawGull(ctx, x, y, flap) {
  ctx.strokeStyle = 'rgba(240,246,248,0.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const lift = Math.sin(flap) * 7;
  ctx.beginPath();
  ctx.moveTo(x - 16, y - lift);
  ctx.quadraticCurveTo(x - 6, y + 3, x, y);
  ctx.quadraticCurveTo(x + 6, y + 3, x + 16, y - lift);
  ctx.stroke();
  ctx.lineCap = 'butt';
}
