// The Saltmarsh skip. She does not follow a script: for every stone she
// imagines a menu of real curling shots — centre and corner guards, draws
// to the button and behind cover, freezes, take-outs, hit-and-rolls, peels —
// plays each one through the same physics the player throws against, and
// keeps the shot that leaves the end in the best shape. A little execution
// error is added after the choice, because she is a club skip, not a robot.

import { SHEET, distToButton, inHouse, inFreeGuardZone } from './sheet-data.js';
import { ICE, simulateShot } from './physics.js';
import { lyingShot, stonesLeft, isLastStone } from './match-state.js';

// How far a stone bends sideways on its way to the house, by weight. The
// skip aims the broom this far the other side of her target.
function curlAllowance(speed) {
  if (speed < 3.6) return 1.22;
  if (speed < 4.2) return 0.95;
  if (speed < 4.8) return 0.58;
  return 0.42;
}

// Release speed to stop near a given x on unswept ice.
function speedToReach(x) {
  return Math.sqrt(2 * ICE.friction * Math.max(1, x - SHEET.hackX)) + 0.04;
}

function gauss(rng) {
  return (rng() + rng() + rng() - 1.5) / 1.5; // roughly -1..1, centred
}

// Value of a layout for `team`. Points lying shot dominate, guards and
// buried stones are the currency that buys them, and the weights shift as
// the end runs out of stones: late, only the count matters.
export function evaluateLayout(match, stones, team) {
  const thrown = match.thrown[0] + match.thrown[1];
  const late = thrown >= 12;
  const last = isLastStone(match);
  let value = 0;
  const lying = lyingShot(stones);
  if (lying) {
    const sign = lying.team === team ? 1 : -1;
    const perPoint = last ? 40 : late ? 16 : 9;
    // With the hammer, lying one early is worth less than blanking for two;
    // without it, stealing one is gold. The skip knows which end she is in.
    let pointValue = lying.points * perPoint;
    if (!late && match.hammer === team && lying.team === team && lying.points === 1) {
      pointValue *= 0.55;
    }
    if (!late && match.hammer !== team && lying.team === team) pointValue *= 1.35;
    value += sign * pointValue;
    value += sign * Math.max(0, 1.4 - distToButton(lying.best)) * 2.2;
  } else if (match.hammer === team && !last) {
    value += 1.2; // a blank end keeps the hammer: quietly fine
  }
  for (const s of stones) {
    if (!s.inPlay) continue;
    const mine = s.team === team;
    const sign = mine ? 1 : -1;
    if (inHouse(s)) {
      value += sign * 1.3;
      // Buried behind a guard of the same colour: hard to remove, worth more.
      const covered = stones.some((g) =>
        g.inPlay && g.team === s.team && inFreeGuardZone(g) &&
        Math.abs(g.y - s.y) < 0.42 && g.x < s.x);
      if (covered) value += sign * 2.0;
    } else if (inFreeGuardZone(s)) {
      const centre = Math.abs(s.y) < 0.45;
      const tight = s.x > 21.5;
      value += sign * (centre ? (tight ? 2.4 : 1.9) : 1.15);
    }
  }
  return value;
}

function candidateShots(match, team) {
  const shots = [];
  const thrown = match.thrown[0] + match.thrown[1];
  const add = (kind, call, targetX, targetY, speed) => {
    for (const spin of [1, -1]) {
      shots.push({
        kind, call, spin, speed,
        aimY: targetY - curlAllowance(speed) * spin,
      });
    }
  };
  // Guards: centre and corner, at two depths.
  add('guard', 'Centre guard', 22.6, 0, speedToReach(22.6));
  add('guard', 'Long centre guard', 24.0, 0, speedToReach(24.0));
  add('guard', 'Corner guard', 23.2, 1.05, speedToReach(23.2));
  add('guard', 'Corner guard', 23.2, -1.05, speedToReach(23.2));
  // Draws: button, top of the house, back of the house, either side.
  add('draw', 'Draw to the button', SHEET.teeX, 0, speedToReach(SHEET.teeX));
  add('draw', 'Draw to the top four', 26.1, 0.35, speedToReach(26.1));
  add('draw', 'Draw to the top four', 26.1, -0.35, speedToReach(26.1));
  add('draw', 'Draw to the back of the house', 27.95, 0.55, speedToReach(27.95));
  add('draw', 'Draw to the back of the house', 27.95, -0.55, speedToReach(27.95));
  // Draw behind our own guard, if we have one.
  const myGuard = match.stones.find(
    (s) => s.inPlay && s.team === team && inFreeGuardZone(s));
  if (myGuard) {
    add('draw', 'Draw behind the guard', myGuard.x + 2.6, myGuard.y,
      speedToReach(myGuard.x + 2.6));
  }
  // Hits on the opponent's counting stones, hardest on the shot stone.
  const theirHouse = match.stones
    .filter((s) => s.inPlay && s.team !== team && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b))
    .slice(0, 4);
  for (const target of theirHouse) {
    add('takeout', 'Take-out', target.x, target.y, 4.95);
    add('hitroll', 'Hit and roll', target.x, target.y + 0.18, 4.45);
    add('hitroll', 'Hit and roll', target.x, target.y - 0.18, 4.45);
    // Freeze onto the shot stone when it is sitting pretty.
    if (target === theirHouse[0] && distToButton(target) < 0.8) {
      add('freeze', 'Freeze to the shot stone', target.x - 0.34, target.y,
        speedToReach(target.x - 0.34));
    }
  }
  // Peel their guard once the free guard zone opens (fifth stone onward).
  if (thrown >= 4) {
    const theirGuard = match.stones.find(
      (s) => s.inPlay && s.team !== team && inFreeGuardZone(s) && Math.abs(s.y) < 0.6);
    if (theirGuard) add('peel', 'Peel the guard', theirGuard.x, theirGuard.y, 5.35);
  }
  // Raise our own guard into the house when it sits on the centre line.
  if (myGuard && Math.abs(myGuard.y) < 0.4 && thrown >= 6) {
    add('raise', 'Raise the guard in', myGuard.x, myGuard.y, 4.35);
  }
  return shots;
}

// Choose and throw: returns the delivery the AI will actually make, with
// execution error folded in, plus the call to show the player.
export function chooseAiShot(match, team, rng) {
  const before = evaluateLayout(match, match.stones, team);
  let best = null;
  for (const shot of candidateShots(match, team)) {
    const sim = simulateShot(match.stones, team, shot.aimY, shot.speed, shot.spin,
      shot.speed < 4.0 ? (step, st) => aiWantsSweep(st) : null);
    let value = evaluateLayout(match, sim.stones, team);
    // A stone thrown away for nothing is a small sin; a hogged stone worse.
    if (!sim.thrown.inPlay && value <= before + 0.01) value -= 1.6;
    if (sim.thrown.inPlay && sim.thrown.x <= SHEET.hogX) value -= 3;
    // Early in the end, build the house rather than clearing it: spectators
    // (and the player) came to see stones accumulate behind guards.
    const thrownNow = match.thrown[0] + match.thrown[1];
    if (thrownNow < 6 && shot.kind === 'draw') value += 0.9;
    if (thrownNow < 4 && shot.kind === 'guard') value += 0.5;
    if (thrownNow < 8 && (shot.kind === 'hitroll' || shot.kind === 'takeout')) value -= 0.8;
    value += rng() * 0.35; // tie-break variety between near-equal shots
    if (!best || value > best.value) best = { ...shot, value };
  }
  // Execution error: club-level, tighter on draws than on hits.
  const aimErr = gauss(rng) * (best.speed > 4.4 ? 0.09 : 0.07);
  const speedErr = 1 + gauss(rng) * 0.011;
  return {
    aimY: best.aimY + aimErr,
    speed: best.speed * speedErr,
    spin: best.spin,
    call: best.call,
    kind: best.kind,
    stonesLeftAfter: stonesLeft(match, team) - 1,
  };
}

// While her stone slides, the AI sweepers work when the stone looks light
// for the house or is curling away from the line late.
export function aiWantsSweep(stone) {
  if (!stone.moving) return false;
  const speed = Math.hypot(stone.vx, stone.vy);
  const reach = stone.x + (speed * speed) / (2 * ICE.friction);
  const lightForHouse = reach < SHEET.teeX - 0.4 && stone.x > SHEET.hogX;
  const curlingAway = stone.x > 21 && Math.abs(stone.y) > 0.85 && speed < 1.6;
  return lightForHouse || curlingAway;
}
