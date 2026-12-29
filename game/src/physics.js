// Stone physics: sliding friction, curl from rotation, sweeping, and
// stone-on-stone collisions. Pure functions over plain stone objects so the
// same code drives the live game, the aim prediction, the AI skip's shot
// search and the headless logic tests.

import { SHEET } from './sheet-data.js';

// Ice numbers, tuned so the weight scale reads like a real sheet: a draw to
// the button leaves the hand near 3.5 m/s, a firm hit near 5.2 m/s.
export const ICE = {
  friction: 0.27,        // m/s^2 of sliding deceleration on unswept ice
  sweptFriction: 0.225,  // sweeping polishes the path: the stone runs farther
  curl: 0.038,           // lateral m/s^2 at full rotation, grows as it slows
  sweptCurl: 0.55,        // sweeping also holds the stone straighter
  restitution: 0.94,     // granite on granite is lively but not a billiard ball
  stopSpeed: 0.035,      // below this a stone is considered at rest
};

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,
    x, y,
    vx: 0, vy: 0,
    spin: 0,        // -1 curls one way, +1 the other, 0 for a stone at rest
    moving: false,
    inPlay: true,
    delivered: false, // true for the stone currently being thrown
  };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

// Launch parameters for a delivery: aimY is where the skip's broom sits
// (the line the stone starts on, measured at the tee), speed is the weight,
// spin is the turn. The stone leaves the hack already travelling toward the
// broom line; curl then bends it back across.
export function launchVelocity(aimY, speed) {
  const dx = SHEET.teeX - SHEET.hackX;
  const ang = Math.atan2(aimY, dx);
  return { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed };
}

// Advance every moving stone by dt seconds of ice time. `sweeping` says the
// delivered stone is being swept this step. Returns collision events
// ({a, b, strength}) so the caller can play clacks and flash impacts.
export function stepStones(stones, dt, sweeping) {
  const events = [];
  for (const s of stones) {
    if (!s.inPlay || !s.moving) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed <= ICE.stopSpeed) {
      s.vx = 0; s.vy = 0; s.moving = false; s.spin = 0;
      continue;
    }
    const swept = sweeping && s.delivered;
    const fric = swept ? ICE.sweptFriction : ICE.friction;
    // Curl bites harder as the stone slows: the classic late bend.
    const curlScale = 0.55 + 0.9 * Math.max(0, 1 - speed / 3.2);
    const curlAcc = s.spin * ICE.curl * curlScale * (swept ? ICE.sweptCurl : 1);
    // Lateral direction is perpendicular to travel.
    const px = -s.vy / speed;
    const py = s.vx / speed;
    s.vx += px * curlAcc * dt;
    s.vy += py * curlAcc * dt;
    // Friction opposes travel and can stop the stone dead.
    const newSpeed = Math.max(0, speed - fric * dt);
    const k = speed > 0 ? newSpeed / speed : 0;
    s.vx *= k; s.vy *= k;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (newSpeed <= ICE.stopSpeed) {
      s.vx = 0; s.vy = 0; s.moving = false; s.spin = 0;
    }
  }
  resolveCollisions(stones, events);
  retireOutOfPlay(stones);
  return events;
}

function resolveCollisions(stones, events) {
  const minDist = SHEET.stoneR * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.inPlay) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.inPlay) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minDist * minDist || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      // Separate the overlap evenly so stones never interpenetrate.
      const push = (minDist - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      // Equal masses: exchange the normal component of velocity, scaled by
      // restitution. A struck stone keeps a whisper of the shooter's turn.
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const along = rvx * nx + rvy * ny;
      if (along < 0) {
        const impulse = (-(1 + ICE.restitution) / 2) * along;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        if (Math.abs(impulse) > 0.12) {
          events.push({ a, b, strength: Math.abs(impulse) });
        }
        for (const s of [a, b]) {
          if (Math.hypot(s.vx, s.vy) > ICE.stopSpeed) {
            s.moving = true;
            if (!s.delivered && s.spin === 0) s.spin = (a.delivered ? a.spin : b.spin) * 0.35;
          }
        }
      }
    }
  }
}

// Stones that leave the sheet are out of the end: fully past a side line or
// fully past the back line. (The hog-line rule is judged in match-state,
// because it depends on whether the stone touched anything.)
function retireOutOfPlay(stones) {
  for (const s of stones) {
    if (!s.inPlay) continue;
    if (Math.abs(s.y) - SHEET.stoneR > SHEET.halfWidth) s.inPlay = false;
    if (s.x - SHEET.stoneR > SHEET.backX) s.inPlay = false;
    if (s.x + SHEET.stoneR < 0) s.inPlay = false;
  }
}

export function anyMoving(stones) {
  return stones.some((s) => s.inPlay && s.moving);
}

// Run a whole delivery headlessly on a clone: the AI skip's imagination and
// the player's dotted aim line both come from here. `sweepPlan` is either
// null (never sweep) or a function(step, stone) -> boolean. Returns the
// final cloned stones plus where the delivered stone finished.
export function simulateShot(stones, team, aimY, speed, spin, sweepPlan) {
  const sim = cloneStones(stones);
  const thrown = makeStone(team, SHEET.hackX, 0);
  const v = launchVelocity(aimY, speed);
  thrown.vx = v.vx; thrown.vy = v.vy;
  thrown.spin = spin;
  thrown.moving = true;
  thrown.delivered = true;
  sim.push(thrown);
  const path = [{ x: thrown.x, y: thrown.y }];
  const dt = 1 / 60;
  let touched = false;
  for (let step = 0; step < 60 * 30; step++) {
    const sweeping = sweepPlan ? sweepPlan(step, thrown) : false;
    const events = stepStones(sim, dt, sweeping);
    if (events.length) touched = true;
    if (step % 6 === 0) path.push({ x: thrown.x, y: thrown.y });
    if (!anyMoving(sim)) break;
  }
  path.push({ x: thrown.x, y: thrown.y });
  return { stones: sim, thrown, path, touched };
}

// Weight vocabulary a skip would call, for a given release speed.
export function weightName(speed) {
  if (speed < 3.25) return 'guard weight';
  if (speed < 3.45) return 'draw weight';
  if (speed < 3.75) return 'tee weight';
  if (speed < 4.3) return 'firm — hack weight';
  if (speed < 4.9) return 'take-out weight';
  return 'peel weight';
}
