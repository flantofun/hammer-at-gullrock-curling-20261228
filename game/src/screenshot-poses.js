// Deterministic posed moments for the entry screenshots (?pose=cover etc).
// Each pose is a real match state the game itself could reach, frozen at
// the instant that tells the story: a swept draw, an aimed shot, a
// take-out, and the final scoreboard.

import { createMatch } from './match-state.js';
import { makeStone } from './physics.js';

function placed(team, x, y) {
  const s = makeStone(team, x, y);
  return s;
}

function flying(team, x, y, vx, vy, spin) {
  const s = makeStone(team, x, y);
  s.vx = vx; s.vy = vy; s.spin = spin;
  s.moving = true; s.delivered = true;
  return s;
}

// A curving trail behind a stone, as the sweepers have polished it.
function trailTo(x, y, fromX, bend) {
  const pts = [];
  const n = 42;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push({
      x: fromX + (x - fromX) * t,
      y: y - bend * Math.sin(t * Math.PI * 0.62) * (1 - t * 0.35),
    });
  }
  pts.swept = true;
  return pts;
}

function baseMatch(end, score, hammer, thrown, endScores) {
  const m = createMatch();
  m.end = end;
  m.score = score;
  m.hammer = hammer;
  m.thrown = thrown;
  m.endScores = endScores;
  return m;
}

export function applyPose(name) {
  if (name === 'cover') {
    const match = baseMatch(4, [3, 2], 0, [6, 7], [
      { end: 1, scorer: 0, points: 2, hammer: 0 },
      { end: 2, scorer: 1, points: 2, hammer: 1 },
      { end: 3, scorer: 0, points: 1, hammer: 0 },
    ]);
    const stone = flying(0, 24.05, -0.3, 1.5, 0.1, 1);
    match.stones = [
      placed(1, 26.85, 0.18),   // red lying shot, brass-ringed
      placed(0, 27.38, -0.58),
      placed(1, 27.72, 0.78),
      placed(0, 26.18, -0.98),
      placed(1, 28.18, -0.38),
      placed(0, 22.35, 0.18),   // centre guard
      placed(1, 23.55, 1.18),   // corner guard
      stone,
    ];
    return {
      match, phase: 'sliding', frozen: true, sweeping: true,
      banner: 'SWEEP!  Draw to the button',
      sub: 'End 4 · Gullrock hold the hammer · Saltmarsh lying one',
      trail: trailTo(24.05, -0.3, 16.8, 0.85),
      aim: null,
    };
  }
  if (name === 'aim') {
    const match = baseMatch(2, [1, 0], 1, [3, 3], [
      { end: 1, scorer: 0, points: 1, hammer: 0 },
    ]);
    match.stones = [
      placed(1, 22.6, 0.05),    // their centre guard, protected
      placed(0, 23.4, -1.12),   // our corner guard
      placed(1, 26.62, -0.62),
      placed(0, 27.25, 0.52),
      placed(1, 27.85, 0.95),
    ];
    return {
      match, phase: 'aim', frozen: true, sweeping: false,
      banner: 'Draw around their guard',
      sub: 'Free guard zone: their centre guard cannot be removed yet',
      trail: null,
      aim: { aimY: -1.28, speed: 3.54, spin: 1 },
    };
  }
  if (name === 'takeout') {
    const match = baseMatch(5, [4, 3], 0, [6, 7], [
      { end: 1, scorer: 0, points: 2, hammer: 0 },
      { end: 2, scorer: 1, points: 2, hammer: 1 },
      { end: 3, scorer: 0, points: 1, hammer: 0 },
      { end: 4, scorer: 1, points: 1, hammer: 1 },
    ]);
    const shooter = flying(0, 26.42, -0.22, 0.85, -0.62, 1);
    const victim = placed(1, 26.95, 0.22);
    victim.vx = 2.3; victim.vy = 0.55; victim.moving = true;
    match.stones = [
      victim,
      placed(0, 27.45, 0.72),
      placed(1, 27.9, -0.85),
      placed(0, 22.5, -0.1),
      shooter,
    ];
    return {
      match, phase: 'sliding', frozen: true, sweeping: false,
      banner: 'TAKE-OUT!',
      sub: 'Hit and roll — clear the shot stone, stay for the count',
      trail: trailTo(26.42, -0.22, 19.5, 0.5),
      aim: null,
      impact: { x: 26.7, y: 0.02 },
    };
  }
  if (name === 'final') {
    const match = baseMatch(6, [5, 4], 1, [8, 8], [
      { end: 1, scorer: 0, points: 2, hammer: 0 },
      { end: 2, scorer: 1, points: 2, hammer: 1 },
      { end: 3, scorer: 0, points: 1, hammer: 0 },
      { end: 4, scorer: 1, points: 1, hammer: 1 },
      { end: 5, scorer: 0, points: 2, hammer: 0 },
      { end: 6, scorer: 1, points: 1, hammer: 1 },
    ]);
    match.finished = true;
    match.winner = 0;
    match.stones = [
      placed(0, 26.9, 0.12),
      placed(1, 27.4, -0.6),
      placed(0, 27.8, 0.8),
      placed(1, 26.3, -0.9),
      placed(0, 22.6, 0.1),
    ];
    return {
      match, phase: 'final', frozen: true, sweeping: false,
      banner: '', sub: '', trail: null, aim: null,
    };
  }
  return null;
}
