// Title, end summary, match result and the how-to-play card. Drawn over the
// live sheet so the house is always in frame behind the words.

import { TEAMS } from './sheet-data.js';
import { roundRect, VIEW } from './ice-render.js';
import { drawHammerMark } from './hud-render.js';

function panel(ctx, w, h) {
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2 + 30;
  ctx.fillStyle = 'rgba(10,24,36,0.9)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.75)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  return { x, y, w, h };
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(8,18,28,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const p = panel(ctx, 860, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d9a441';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('G U L L R O C K   C U R L I N G   C L U B   ·   F R O Z E N   H A R B O U R', VIEW.w / 2, p.y + 52);
  ctx.fillStyle = '#f6ecd2';
  ctx.font = '800 74px Georgia, serif';
  ctx.fillText('Hammer at Gullrock', VIEW.w / 2, p.y + 132);
  ctx.font = 'italic 600 23px Georgia, serif';
  ctx.fillStyle = 'rgba(220,235,242,0.95)';
  ctx.fillText('Six ends on the harbour ice. Guards, draws, take-outs —', VIEW.w / 2, p.y + 176);
  ctx.fillText('and the last stone, the hammer, is everything.', VIEW.w / 2, p.y + 206);
  // The two clubs.
  for (let team = 0; team < 2; team++) {
    const cx = VIEW.w / 2 + (team === 0 ? -210 : 210);
    ctx.fillStyle = TEAMS[team].handle;
    ctx.beginPath();
    ctx.arc(cx, p.y + 262, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8e2d2';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 12, p.y + 262);
    ctx.lineTo(cx + 12, p.y + 262);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillStyle = '#f4f8f9';
    ctx.fillText(team === 0 ? 'GULLROCK (you)' : 'SALTMARSH (the skip)', cx, p.y + 312);
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(220,235,242,0.85)';
    ctx.fillText(TEAMS[team].motto, cx, p.y + 336);
  }
  const pulse = 0.75 + 0.25 * Math.sin(time * 3);
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillStyle = `rgba(255,217,138,${pulse})`;
  ctx.fillText('PRESS ENTER OR CLICK TO PLAY', VIEW.w / 2, p.y + 396);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(220,235,242,0.9)';
  ctx.fillText('Mouse aims the broom · wheel / W S sets weight · C flips the turn · hold SPACE to sweep · H help', VIEW.w / 2, p.y + 428);
}

export function drawEndSummary(ctx, match, lastEnd) {
  const p = panel(ctx, 640, 340);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d9a441';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`END ${lastEnd.end} COMPLETE`, VIEW.w / 2, p.y + 48);
  ctx.font = '800 44px Georgia, serif';
  ctx.fillStyle = '#f6ecd2';
  const headline = lastEnd.scorer === null
    ? 'Blank end — hammer stays'
    : `${TEAMS[lastEnd.scorer].name} score${lastEnd.scorer === 0 ? '' : 's'} ${lastEnd.points}`;
  ctx.fillText(headline, VIEW.w / 2, p.y + 104);
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].handle;
  ctx.fillText(`GULLROCK  ${match.score[0]}`, VIEW.w / 2 - 150, p.y + 168);
  ctx.fillStyle = TEAMS[1].handle;
  ctx.fillText(`${match.score[1]}  SALTMARSH`, VIEW.w / 2 + 150, p.y + 168);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(220,235,242,0.95)';
  const next = match.finished
    ? 'The match is decided.'
    : `End ${match.end} next — ${TEAMS[match.hammer].name} hold the hammer and throw last.`;
  ctx.fillText(next, VIEW.w / 2, p.y + 216);
  if (!match.finished) {
    drawHammerMark(ctx, VIEW.w / 2 - 250, p.y + 206);
  }
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(match.finished ? 'PRESS ENTER FOR THE RESULT' : 'PRESS ENTER FOR THE NEXT END', VIEW.w / 2, p.y + 282);
}

export function drawFinal(ctx, match) {
  ctx.fillStyle = 'rgba(8,18,28,0.34)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const p = panel(ctx, 800, 470);
  const winner = match.winner;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d9a441';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('FULL TIME ON THE HARBOUR ICE', VIEW.w / 2, p.y + 50);
  ctx.font = '800 52px Georgia, serif';
  ctx.fillStyle = '#f6ecd2';
  ctx.fillText(winner === 0 ? 'Gullrock take the hammer home' : 'Saltmarsh steal the harbour', VIEW.w / 2, p.y + 118);
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].handle;
  ctx.fillText(`GULLROCK  ${match.score[0]}`, VIEW.w / 2 - 190, p.y + 190);
  ctx.fillStyle = 'rgba(220,235,242,0.9)';
  ctx.fillText('—', VIEW.w / 2, p.y + 190);
  ctx.fillStyle = TEAMS[1].handle;
  ctx.fillText(`${match.score[1]}  SALTMARSH`, VIEW.w / 2 + 190, p.y + 190);
  // End by end.
  ctx.font = '700 16px system-ui, sans-serif';
  const colW = 74;
  const tableX = VIEW.w / 2 - (match.endScores.length * colW) / 2;
  match.endScores.forEach((rec, i) => {
    const cx = tableX + i * colW + colW / 2;
    ctx.fillStyle = 'rgba(220,235,242,0.75)';
    ctx.fillText(`END ${rec.end}`, cx, p.y + 246);
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillStyle = rec.scorer === 0 ? TEAMS[0].handle : 'rgba(220,235,242,0.55)';
    ctx.fillText(String(rec.scorer === 0 ? rec.points : 0), cx, p.y + 284);
    ctx.fillStyle = rec.scorer === 1 ? TEAMS[1].handle : 'rgba(220,235,242,0.55)';
    ctx.fillText(String(rec.scorer === 1 ? rec.points : 0), cx, p.y + 320);
    ctx.font = '700 16px system-ui, sans-serif';
  });
  ctx.font = 'italic 600 20px Georgia, serif';
  ctx.fillStyle = 'rgba(220,235,242,0.95)';
  ctx.fillText(winner === 0
    ? 'The lanterns stay lit for Gullrock tonight.'
    : 'The Saltmarsh skip reads ice like a tide table. Run it back.', VIEW.w / 2, p.y + 384);
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('PRESS R FOR A REMATCH', VIEW.w / 2, p.y + 442);
}

export function drawHelp(ctx) {
  const p = panel(ctx, 880, 560);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f6ecd2';
  ctx.font = '800 34px Georgia, serif';
  ctx.fillText('How an end is won', p.x + 44, p.y + 58);
  const lines = [
    ['The shape', 'Six ends, eight stones each per end. Teams alternate; the team'],
    ['', 'with the hammer throws the last stone. Closest stone to the'],
    ['', 'button scores one for every stone nearer than the opponents’ best.'],
    ['Guards', 'Stones short of the house block the way in. For the first four'],
    ['', 'stones the free guard zone protects them: try to remove one and'],
    ['', 'it is restored and your stone is taken out instead.'],
    ['Weight', 'Guard weight stops short, draw weight reaches the button,'],
    ['', 'take-out weight clears the house. The dotted line is the'],
    ['', 'unswept path — sweeping polishes the ice so the stone runs'],
    ['', 'farther and straighter. Curl bends it late; aim wide of target.'],
    ['Controls', 'Mouse: aim the broom · Wheel or W/S: weight · A/D: fine aim'],
    ['', 'C: flip the turn · SPACE / click: deliver, then hold to sweep'],
    ['', 'F: fast-forward · P: pause · M: mute · H: this card'],
  ];
  let y = p.y + 104;
  for (const [head, text] of lines) {
    if (head) {
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.fillStyle = '#d9a441';
      ctx.fillText(head, p.x + 44, y);
    }
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(232,242,246,0.96)';
    ctx.fillText(text, p.x + 170, y);
    y += 30;
  }
  ctx.textAlign = 'center';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('PRESS H OR ESC TO RETURN TO THE ICE', VIEW.w / 2, p.y + p.h - 30);
}
