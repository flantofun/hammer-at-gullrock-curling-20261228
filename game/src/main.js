// Hammer at Gullrock — match flow and the render loop. Phases: title, aim
// (the player reads the end and sets broom, weight and turn), aiAim (the
// Saltmarsh skip shows her call), sliding (physics, sweeping, collisions),
// settle, end summary, final. Physics runs on ice time, faster than the
// clock, so a draw takes about five seconds of watching.

import { SHEET, TEAMS, makeRng, clamp, lerp, inHouse } from './sheet-data.js';
import { makeStone, launchVelocity, stepStones, anyMoving, simulateShot } from './physics.js';
import {
  createMatch, throwerOf, judgeDelivery, closeEnd, lyingShot, shotCall,
} from './match-state.js';
import { chooseAiShot, aiWantsSweep } from './ai-skip.js';
import { VIEW, makeView, drawHarbour, drawSheet, drawOverview } from './ice-render.js';
import { drawStone, drawBrushTrail, drawSweepers, drawSkip, drawGull } from './stone-art.js';
import {
  drawScoreboard, drawBanner, drawWeightMeter, drawAimLine,
  drawControlsHint, drawSweepMeter,
} from './hud-render.js';
import { drawTitle, drawEndSummary, drawFinal, drawHelp } from './screens.js';
import { HarbourSound } from './sound.js';
import { attachInput } from './input.js';
import { applyPose } from './screenshot-poses.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const statusEl = document.getElementById('status');

const ICE_TIME_SCALE = 2.7;   // ice seconds per real second
const HOUSE_CAM = 15.2;       // camera left edge framing the house
const HACK_CAM = 1.2;

const game = {
  match: createMatch(),
  phase: 'title',
  aim: { aimY: -1.22, speed: 3.54, spin: 1 },
  prediction: null,
  predictionKey: '',
  aiShot: null,
  aiTimer: 0,
  thrown: null,
  beforeLayout: null,
  touched: false,
  trail: [],
  sweeping: false,
  sweepArmed: true,
  mouseHeld: false,
  spaceHeld: false,
  camX: HOUSE_CAM,
  banner: '',
  sub: '',
  settleTimer: 0,
  lastEnd: null,
  help: false,
  paused: false,
  fast: false,
  frozen: false,
  impact: null,
  flashes: [],
  time: 0,
  rng: makeRng((Date.now() % 2147483647) || 7),
  sound: new HarbourSound(),
};

function setBanner(text, sub = '') {
  game.banner = text;
  game.sub = sub;
  if (statusEl) statusEl.textContent = sub ? `${text}. ${sub}` : text;
}

function currentThrower() {
  return throwerOf(game.match);
}

function beginTurn() {
  const team = currentThrower();
  game.thrown = null;
  game.trail = [];
  game.sweeping = false;
  if (team === null) {
    finishEnd();
    return;
  }
  if (team === 0) {
    game.phase = 'aim';
    game.predictionKey = '';
    setBanner(`Your stone — ${shotCall(game.match, 0)}`,
      lyingText());
  } else {
    game.aiShot = chooseAiShot(game.match, 1, game.rng);
    game.phase = 'aiAim';
    game.aiTimer = 1.15;
    setBanner(`Saltmarsh skip calls: ${game.aiShot.call}`, lyingText());
  }
}

function lyingText() {
  const lying = lyingShot(game.match.stones);
  const endBit = `End ${game.match.end} · hammer ${TEAMS[game.match.hammer].name}`;
  if (!lying) return `${endBit} · house empty`;
  return `${endBit} · ${TEAMS[lying.team].name} lying ${lying.points}`;
}

function deliver(team, shot) {
  game.beforeLayout = game.match.stones.map((s) => ({ ...s }));
  const stone = makeStone(team, SHEET.hackX, 0);
  const v = launchVelocity(shot.aimY, shot.speed);
  stone.vx = v.vx;
  stone.vy = v.vy;
  stone.spin = shot.spin;
  stone.moving = true;
  stone.delivered = true;
  stone.rotation = shot.spin > 0 ? -0.9 : 0.9;
  game.match.stones.push(stone);
  game.thrown = stone;
  game.touched = false;
  game.trail = [{ x: stone.x, y: stone.y }];
  game.trail.swept = false;
  game.phase = 'sliding';
  game.sweepArmed = false; // the delivering press must release before it sweeps
  game.sound.ensure();
}

function settleDelivery() {
  const team = game.thrown.team;
  const ruling = judgeDelivery(game.match, game.beforeLayout, game.thrown, game.touched);
  game.match.thrown[team]++;
  game.thrown.delivered = false;
  game.sweeping = false;
  game.sound.setRunning(0, false);
  if (ruling) {
    setBanner(ruling, lyingText());
  } else {
    const lying = lyingShot(game.match.stones);
    setBanner(
      lying ? `${TEAMS[lying.team].name} lying ${lying.points}` : 'House empty',
      lyingText(),
    );
  }
  game.phase = 'settle';
  game.settleTimer = 1.5;
}

function finishEnd() {
  const result = closeEnd(game.match);
  game.lastEnd = game.match.endScores[game.match.endScores.length - 1];
  game.phase = 'endSummary';
  game.sound.chime(result.scorer === 0);
  setBanner('', '');
}

function startMatch() {
  game.match = createMatch();
  game.lastEnd = null;
  beginTurn();
}

function updatePrediction() {
  const key = [
    game.aim.aimY.toFixed(3), game.aim.speed.toFixed(3), game.aim.spin,
    game.match.stones.filter((s) => s.inPlay).length,
    game.match.thrown.join(','),
  ].join('|');
  if (key === game.predictionKey) return;
  game.predictionKey = key;
  const sim = simulateShot(game.match.stones, 0, game.aim.aimY, game.aim.speed, game.aim.spin, null);
  game.prediction = sim;
}

function predictedText() {
  if (!game.prediction) return '';
  const stop = game.prediction.thrown;
  if (!stop.inPlay) return 'predicted: through the house and out (before collisions)';
  if (stop.x <= SHEET.hogX) return 'predicted: hogged — too light';
  if (inHouse(stop)) return 'predicted: finishes in the house (before collisions)';
  if (stop.x < SHEET.teeX - SHEET.houseR) return 'predicted: finishes as a guard';
  return 'predicted: finishes behind the tee line';
}

function stepSliding(dtReal) {
  const stone = game.thrown;
  if (!stone) return;
  const scale = ICE_TIME_SCALE * (game.fast ? 2.2 : 1);
  let iceDt = dtReal * scale;
  const sub = 1 / 120;
  game.sweeping = stone.team === 0
    ? game.sweepArmed && (game.mouseHeld || game.spaceHeld)
    : aiWantsSweep(stone);
  if (game.sweeping) game.trail.swept = true;
  while (iceDt > 0) {
    const dt = Math.min(sub, iceDt);
    const events = stepStones(game.match.stones, dt, game.sweeping);
    for (const e of events) {
      game.touched = true;
      game.flashes.push({ x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2, t: 0.35, strength: e.strength });
      game.sound.clack(e.strength);
    }
    iceDt -= dt;
    if (!anyMoving(game.match.stones)) break;
  }
  for (const s of game.match.stones) {
    if (s.moving) s.rotation = (s.rotation ?? 0) + s.spin * dtReal * 1.4;
  }
  const last = game.trail[game.trail.length - 1];
  if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 0.14) {
    game.trail.push({ x: stone.x, y: stone.y });
  }
  const speed = Math.hypot(stone.vx, stone.vy);
  game.sound.setRunning(speed, game.sweeping);
  if (stone.team === 0 && stone.moving) {
    setBanner(game.sweeping ? 'SWEEP!' : 'Stone running…',
      game.sweeping ? 'Ice polished — it runs farther and straighter' : 'Hold SPACE or mouse to sweep');
  }
  if (!anyMoving(game.match.stones)) settleDelivery();
}

function update(dt) {
  game.time += dt;
  for (const f of game.flashes) f.t -= dt;
  game.flashes = game.flashes.filter((f) => f.t > 0);
  if (game.frozen || game.paused || game.help) return;

  // Camera: house view for reading the end, following the stone in flight.
  let camTarget = HOUSE_CAM;
  if (game.phase === 'sliding' && game.thrown) {
    camTarget = clamp(game.thrown.x - 5.4, HACK_CAM, HOUSE_CAM);
  } else if (game.phase === 'aiAim') {
    camTarget = HOUSE_CAM;
  }
  game.camX = lerp(game.camX, camTarget, Math.min(1, dt * 3.2));

  if (game.phase === 'aiAim') {
    game.aiTimer -= dt * (game.fast ? 2.2 : 1);
    if (game.aiTimer <= 0) deliver(1, game.aiShot);
  } else if (game.phase === 'sliding') {
    stepSliding(dt);
  } else if (game.phase === 'settle') {
    game.settleTimer -= dt * (game.fast ? 2.2 : 1);
    if (game.settleTimer <= 0) beginTurn();
  }
}

function render() {
  const view = makeView(game.camX);
  drawHarbour(ctx, game.time);
  drawSheet(ctx, view);
  drawOverview(ctx, game.match, view, game.trail);

  // Aim line and skip while aiming (player or AI).
  if (game.phase === 'aim') {
    updatePrediction();
    drawAimLine(ctx, view, game.prediction.path, game.prediction.thrown, 0);
    drawSkip(ctx, view, 0, game.aim.aimY, game.time);
  } else if (game.phase === 'aiAim' && game.aiShot) {
    const sim = simulateShot(game.match.stones, 1, game.aiShot.aimY, game.aiShot.speed, game.aiShot.spin, null);
    drawAimLine(ctx, view, sim.path, sim.thrown, 1);
    drawSkip(ctx, view, 1, game.aiShot.aimY, game.time);
  }

  drawBrushTrail(ctx, view, game.trail, game.sweeping);
  const lying = lyingShot(game.match.stones);
  for (const stone of game.match.stones) {
    if (!stone.inPlay) continue;
    drawStone(ctx, view, stone, {
      handleAngle: stone.rotation ?? (stone.id % 7) * 0.45,
      shotRing: lying && lying.best.id === stone.id && game.phase !== 'title',
    });
  }
  if (game.phase === 'sliding' && game.thrown) {
    drawSweepers(ctx, view, game.thrown, game.sweeping, game.time);
  }
  // Impact flashes.
  for (const f of game.flashes) {
    const x = view.px(f.x);
    const y = view.py(f.y);
    ctx.strokeStyle = `rgba(255,220,140,${Math.min(1, f.t * 3)})`;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10);
      ctx.lineTo(x + Math.cos(a) * (22 + f.strength * 10), y + Math.sin(a) * (22 + f.strength * 10));
      ctx.stroke();
    }
  }
  if (game.impact) {
    const x = view.px(game.impact.x);
    const y = view.py(game.impact.y);
    ctx.strokeStyle = 'rgba(255,220,140,0.95)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
      ctx.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34);
      ctx.stroke();
    }
  }
  // A gull crosses now and then.
  const gullT = (game.time % 23) / 23;
  if (gullT < 0.4) {
    drawGull(ctx, -40 + gullT * 3400, 120 + Math.sin(game.time * 0.9) * 16, game.time * 9);
  }

  drawScoreboard(ctx, game.match, game.phase);
  if (game.phase !== 'title' && game.phase !== 'endSummary' && game.phase !== 'final') {
    drawBanner(ctx, game.banner, game.sub);
  }
  if (game.phase === 'aim') {
    drawWeightMeter(ctx, game.aim.speed, game.aim.spin, predictedText());
    drawControlsHint(ctx, 'Mouse aim · wheel weight · C turn · SPACE deliver · H help');
  } else if (game.phase === 'sliding' && game.thrown && game.thrown.team === 0) {
    drawSweepMeter(ctx, game.sweeping, game.thrown);
  } else if (game.phase === 'sliding' || game.phase === 'aiAim') {
    drawControlsHint(ctx, 'F fast-forward · P pause · M mute');
  }
  if (game.paused) drawBanner(ctx, 'PAUSED', 'Press P to return to the ice');
  if (game.phase === 'title') drawTitle(ctx, game.time);
  if (game.phase === 'endSummary' && game.lastEnd) drawEndSummary(ctx, game.match, game.lastEnd);
  if (game.phase === 'final') drawFinal(ctx, game.match);
  if (game.help) drawHelp(ctx);
}

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// --- input wiring -----------------------------------------------------------

function advanceScreens() {
  if (game.help) { game.help = false; return true; }
  if (game.phase === 'title') { game.sound.ensure(); startMatch(); return true; }
  if (game.phase === 'endSummary') {
    if (game.match.finished) game.phase = 'final';
    else beginTurn();
    return true;
  }
  if (game.phase === 'final') { startMatch(); return true; }
  return false;
}

attachInput(canvas, {
  keyDown(code) {
    if (code === 'KeyH') { game.help = !game.help; return; }
    if (code === 'Escape') { game.help = false; return; }
    if (code === 'KeyM') { game.sound.ensure(); game.sound.toggleMute(); return; }
    if (code === 'KeyP') { game.paused = !game.paused; return; }
    if (code === 'KeyF') { game.fast = !game.fast; return; }
    if (code === 'Space') {
      game.spaceHeld = true;
      if (game.phase === 'aim') deliver(0, game.aim);
      else advanceScreens();
      return;
    }
    if (code === 'Enter') { advanceScreens(); return; }
    if (code === 'KeyR' && game.phase === 'final') { startMatch(); return; }
    if (game.phase !== 'aim') return;
    if (code === 'KeyC') game.aim.spin *= -1;
    if (code === 'KeyW' || code === 'ArrowUp') game.aim.speed = clamp(game.aim.speed + 0.03, 2.6, 5.6);
    if (code === 'KeyS' || code === 'ArrowDown') game.aim.speed = clamp(game.aim.speed - 0.03, 2.6, 5.6);
    if (code === 'KeyA' || code === 'ArrowLeft') game.aim.aimY = clamp(game.aim.aimY - 0.04, -2.3, 2.3);
    if (code === 'KeyD' || code === 'ArrowRight') game.aim.aimY = clamp(game.aim.aimY + 0.04, -2.3, 2.3);
  },
  keyUp(code) {
    if (code === 'Space') {
      game.spaceHeld = false;
      game.sweepArmed = true;
    }
  },
  mouseMove(x, y) {
    if (game.phase !== 'aim') return;
    const view = makeView(game.camX);
    const worldY = (y - view.py(0)) / view.scale;
    game.aim.aimY = clamp(worldY, -2.3, 2.3);
    void x;
  },
  mouseDown() {
    game.mouseHeld = true;
    game.sound.ensure();
    if (game.phase === 'aim') deliver(0, game.aim);
    else advanceScreens();
  },
  mouseUp() {
    game.mouseHeld = false;
    game.sweepArmed = true;
  },
  wheel(dir) {
    if (game.phase === 'aim') {
      game.aim.speed = clamp(game.aim.speed + dir * 0.04, 2.6, 5.6);
    }
  },
  blur() {
    game.mouseHeld = false;
    game.spaceHeld = false;
  },
});

// Posed screenshot moments, and a small handle for headless verification.
const poseName = new URLSearchParams(location.search).get('pose');
if (poseName) {
  const pose = applyPose(poseName);
  if (pose) {
    game.match = pose.match;
    game.phase = pose.phase;
    game.frozen = pose.frozen;
    game.sweeping = pose.sweeping;
    game.trail = pose.trail || [];
    game.impact = pose.impact || null;
    if (pose.aim) game.aim = pose.aim;
    if (pose.phase === 'sliding') {
      game.thrown = pose.match.stones.find((s) => s.delivered) || null;
    }
    setBanner(pose.banner, pose.sub);
  }
}
window.__gullrock = game;

requestAnimationFrame(frame);
