// Scoreboard, stone pips, the weight meter, aim line and banners. The
// scoreboard is the classic curling kind: ends across the top, a hammer
// mark beside the team throwing last, and the running total at the right.

import { SHEET, TEAMS, STONES_PER_END } from './sheet-data.js';
import { roundRect, VIEW } from './ice-render.js';
import { weightName } from './physics.js';

export function drawScoreboard(ctx, match, phase) {
  const x = 40;
  const y = 14;
  const w = VIEW.w - 80;
  const h = 86;
  ctx.fillStyle = 'rgba(12,26,38,0.88)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Title block.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2e7c9';
  ctx.font = '800 25px Georgia, serif';
  ctx.fillText('HAMMER AT GULLROCK', x + 22, y + 34);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(220,235,242,0.85)';
  const endLabel = match.finished
    ? 'MATCH COMPLETE'
    : `END ${match.end} OF ${match.endsTotal}${match.end > 6 ? ' — EXTRA END' : ''}`;
  ctx.fillText(endLabel, x + 22, y + 58);
  ctx.fillStyle = '#d9a441';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`HAMMER: ${TEAMS[match.hammer].name} throws last`, x + 22, y + 78);

  // Per-end table.
  const tableX = x + 430;
  const colW = 52;
  ctx.textAlign = 'center';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(220,235,242,0.75)';
  for (let e = 1; e <= match.endsTotal; e++) {
    ctx.fillText(String(e), tableX + (e - 1) * colW + colW / 2, y + 24);
  }
  ctx.fillText('TOTAL', tableX + match.endsTotal * colW + 34, y + 24);
  for (let team = 0; team < 2; team++) {
    const rowY = y + 46 + team * 26;
    ctx.textAlign = 'left';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillStyle = TEAMS[team].handle;
    ctx.fillText(TEAMS[team].short, tableX - 52, rowY);
    if (match.hammer === team && !match.finished) drawHammerMark(ctx, tableX - 78, rowY - 6);
    ctx.textAlign = 'center';
    ctx.font = '700 17px system-ui, sans-serif';
    for (let e = 1; e <= match.endsTotal; e++) {
      const rec = match.endScores.find((r) => r.end === e);
      const cx = tableX + (e - 1) * colW + colW / 2;
      if (e === match.end && !match.finished) {
        ctx.fillStyle = 'rgba(217,164,65,0.22)';
        roundRect(ctx, cx - 20, rowY - 18, 40, 24, 6);
        ctx.fill();
      }
      ctx.fillStyle = '#f4f8f9';
      ctx.fillText(rec ? String(rec.scorer === team ? rec.points : 0) : '·', cx, rowY);
    }
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(String(match.score[team]), tableX + match.endsTotal * colW + 34, rowY + 2);
  }

  // Stones remaining as pips, right side.
  const pipX = x + w - 196;
  ctx.textAlign = 'left';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(220,235,242,0.8)';
  ctx.fillText('STONES LEFT THIS END', pipX, y + 24);
  for (let team = 0; team < 2; team++) {
    const rowY = y + 46 + team * 26;
    ctx.fillStyle = TEAMS[team].handle;
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(TEAMS[team].short, pipX, rowY);
    for (let i = 0; i < STONES_PER_END; i++) {
      const cx = pipX + 44 + i * 17;
      const left = i < STONES_PER_END - match.thrown[team];
      ctx.beginPath();
      ctx.arc(cx, rowY - 5, 6.5, 0, Math.PI * 2);
      if (left) {
        ctx.fillStyle = TEAMS[team].handle;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(220,235,242,0.35)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
  }
  void phase;
}

export function drawHammerMark(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(-2, -2, 4, 16);
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(-8, -9, 16, 8);
  ctx.restore();
}

// The call banner across the top of the ice: what shot is being played.
export function drawBanner(ctx, text, sub, colour = '#f2e7c9') {
  if (!text) return;
  ctx.font = '800 30px Georgia, serif';
  const titleW = ctx.measureText(text).width;
  ctx.font = '600 16px system-ui, sans-serif';
  const subW = sub ? ctx.measureText(sub).width : 0;
  const w = Math.max(titleW, subW) + 72;
  const x = (VIEW.w - w) / 2;
  const y = 198;
  ctx.fillStyle = 'rgba(12,26,38,0.82)';
  roundRect(ctx, x, y, w, sub ? 66 : 48, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '800 30px Georgia, serif';
  ctx.fillStyle = colour;
  ctx.fillText(text, VIEW.w / 2, y + 34);
  if (sub) {
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(220,235,242,0.92)';
    ctx.fillText(sub, VIEW.w / 2, y + 56);
  }
}

// Weight meter: release speed with the zones a skip calls, and a marker for
// where the predicted stone finishes.
export function drawWeightMeter(ctx, speed, spin, predicted) {
  const x = 40;
  const y = VIEW.h - 108;
  const w = 430;
  const h = 92;
  ctx.fillStyle = 'rgba(12,26,38,0.88)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillStyle = '#f2e7c9';
  ctx.fillText(`WEIGHT  ${speed.toFixed(2)} m/s — ${weightName(speed)}`, x + 18, y + 24);
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = spin > 0 ? '#7fd4c4' : '#ffb59a';
  ctx.fillText(spin > 0 ? 'TURN: in-turn, curls right  (C to flip)' : 'TURN: out-turn, curls left  (C to flip)', x + 18, y + 44);
  // Zone bar.
  const lo = 2.6;
  const hi = 5.6;
  const barX = x + 18;
  const barW = w - 36;
  const zones = [
    [2.6, 3.25, '#5b7d8c', 'GUARD'],
    [3.25, 3.75, '#1f9e8f', 'DRAW'],
    [3.75, 4.3, '#d9a441', 'FIRM'],
    [4.3, 5.6, '#c8502e', 'TAKE-OUT'],
  ];
  for (const [a, b, colour, label] of zones) {
    const zx = barX + ((a - lo) / (hi - lo)) * barW;
    const zw = ((b - a) / (hi - lo)) * barW;
    ctx.fillStyle = colour;
    ctx.fillRect(zx, y + 52, zw - 2, 10);
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(244,248,249,0.95)';
    ctx.textAlign = 'center';
    ctx.fillText(label, zx + zw / 2, y + 60);
  }
  const mx = barX + ((speed - lo) / (hi - lo)) * barW;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx, y + 50);
  ctx.lineTo(mx - 7, y + 40);
  ctx.lineTo(mx + 7, y + 40);
  ctx.closePath();
  ctx.fill();
  if (predicted) {
    ctx.textAlign = 'left';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(220,235,242,0.9)';
    ctx.fillText(predicted, x + 18, y + 80);
  }
}

// Dotted predicted path and the ghost ring where the stone would stop
// (before any collision — the ice keeps some secrets).
export function drawAimLine(ctx, view, path, stop, team) {
  if (!path || path.length < 2) return;
  ctx.strokeStyle = TEAMS[team].handle;
  ctx.lineWidth = 3;
  ctx.setLineDash([2, 9]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  path.forEach((p, i) => {
    const x = view.px(p.x);
    const y = view.py(p.y);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineCap = 'butt';
  if (stop) {
    const x = view.px(stop.x);
    const y = view.py(stop.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, view.stoneR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = TEAMS[team].handle;
    ctx.beginPath();
    ctx.arc(x, y, view.stoneR * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawControlsHint(ctx, text) {
  ctx.textAlign = 'right';
  ctx.font = '600 15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 36;
  ctx.fillStyle = 'rgba(12,26,38,0.82)';
  roundRect(ctx, VIEW.w - w - 24, VIEW.h - 52, w, 36, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(230,240,245,0.95)';
  ctx.fillText(text, VIEW.w - 42, VIEW.h - 29);
}

export function drawSweepMeter(ctx, sweeping, stone) {
  if (!stone || !stone.moving) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  const x = VIEW.w / 2 - 210;
  const y = VIEW.h - 92;
  ctx.fillStyle = sweeping ? 'rgba(31,158,143,0.92)' : 'rgba(12,26,38,0.85)';
  roundRect(ctx, x, y, 420, 58, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(sweeping ? 'SWEEPING — ice polished, stone runs' : 'HOLD SPACE / MOUSE TO SWEEP', VIEW.w / 2, y + 27);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(235,245,248,0.92)';
  const reach = stone.x + (speed * speed) / (2 * 0.27);
  const where = reach < SHEET.hogX ? 'short of the hog line!'
    : reach < SHEET.teeX - SHEET.houseR ? 'running to guard depth'
    : reach < SHEET.teeX ? 'running to the top of the house'
    : reach < SHEET.backX ? 'running through the house'
    : 'running out the back!';
  ctx.fillText(`stone ${speed.toFixed(1)} m/s · ${where}`, VIEW.w / 2, y + 48);
}
