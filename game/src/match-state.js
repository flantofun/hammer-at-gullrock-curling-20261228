// Match structure: ends, throwing order, the hammer, scoring, and the two
// rules that give an end its shape — the hog line and the five-rock free
// guard zone. No rendering here; the main loop and the tests both drive it.

import {
  SHEET, STONES_PER_END, ENDS_IN_MATCH,
  distToButton, inHouse, inFreeGuardZone,
} from './sheet-data.js';

export function createMatch() {
  return {
    end: 1,                    // current end, 1-based
    endsTotal: ENDS_IN_MATCH,
    hammer: 0,                 // Gullrock won the toss and throws last
    thrown: [0, 0],            // stones thrown this end, per team
    stones: [],                // stones on the sheet this end
    score: [0, 0],             // match score
    endScores: [],             // [{end, scorer, points, hammer}] per finished end
    finished: false,
    winner: null,
    lastCall: '',
  };
}

// The team without the hammer throws first; teams then alternate, so the
// hammer team always throws the last stone of the end.
export function throwerOf(match) {
  const total = match.thrown[0] + match.thrown[1];
  if (total >= STONES_PER_END * 2) return null;
  const first = 1 - match.hammer;
  return total % 2 === 0 ? first : match.hammer;
}

export function stonesLeft(match, team) {
  return STONES_PER_END - match.thrown[team];
}

export function isLastStone(match) {
  return match.thrown[0] + match.thrown[1] === STONES_PER_END * 2 - 1;
}

// Stones currently counting, best first, for the scoreboard and the AI.
export function countingStones(stones) {
  return stones
    .filter((s) => s.inPlay && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
}

// Who is lying shot right now, and by how much. Returns
// {team, points} or null for a blank house.
export function lyingShot(stones) {
  const counting = countingStones(stones);
  if (!counting.length) return null;
  const team = counting[0].team;
  let points = 0;
  for (const s of counting) {
    if (s.team !== team) break;
    points++;
  }
  return { team, points, best: counting[0] };
}

// Judge a finished delivery. `before` is the stone layout before the throw
// (clones with ids), `thrown` the delivered stone now at rest, `touched`
// whether it struck anything. Applies, in order:
//   hog line — a stone that stops short of the hog without touching a stone
//              in play is removed;
//   free guard zone — before the fifth stone of the end, a guard in the FGZ
//              may not be removed by the opponent: if it was, every stone
//              is restored and the thrown stone is taken out instead.
// Returns a short ruling string for the banner ('' when nothing to rule).
export function judgeDelivery(match, before, thrown, touched) {
  const throwIndex = match.thrown[0] + match.thrown[1]; // stones already thrown
  if (thrown.inPlay && !touched && thrown.x + SHEET.stoneR <= SHEET.hogX) {
    thrown.inPlay = false;
    return 'Hogged — short of the hog line, stone removed';
  }
  if (throwIndex < 4) {
    const removedGuard = before.find((old) => {
      if (old.team === thrown.team || !old.inPlay) return false;
      if (!inFreeGuardZone(old)) return false;
      const now = match.stones.find((s) => s.id === old.id);
      return !now || !now.inPlay;
    });
    if (removedGuard) {
      // Restore the sheet exactly as it was; the thrown stone comes out.
      match.stones = before.map((s) => ({ ...s, moving: false, delivered: false }));
      return 'Free guard zone — guard restored, thrown stone removed';
    }
  }
  return '';
}

// Close the end: score it, hand the hammer to the team that did not score
// (a blank end keeps the hammer where it is), and set up the next end or
// finish the match. A tie after the last end plays one more.
export function closeEnd(match) {
  const result = lyingShot(match.stones);
  const scorer = result ? result.team : null;
  const points = result ? result.points : 0;
  if (scorer !== null) match.score[scorer] += points;
  match.endScores.push({ end: match.end, scorer, points, hammer: match.hammer });
  if (scorer !== null) match.hammer = 1 - scorer;

  const lastScheduled = match.end >= match.endsTotal;
  if (lastScheduled && match.score[0] !== match.score[1]) {
    match.finished = true;
    match.winner = match.score[0] > match.score[1] ? 0 : 1;
    return { scorer, points, matchOver: true };
  }
  if (lastScheduled) match.endsTotal = match.end + 1; // extra end
  match.end += 1;
  match.thrown = [0, 0];
  match.stones = [];
  return { scorer, points, matchOver: false };
}

// The skip's call for the player's next stone, from the shape of the end.
// Also used to caption the AI's intentions, so the player can read the game.
export function shotCall(match, team) {
  const thrown = match.thrown[0] + match.thrown[1];
  const lying = lyingShot(match.stones);
  const guards = match.stones.filter(
    (s) => s.inPlay && inFreeGuardZone(s),
  );
  const myGuard = guards.some((s) => s.team === team);
  const theirGuard = guards.some((s) => s.team !== team);
  if (thrown === 0) return 'Centre guard — set the table';
  if (!lying) {
    return myGuard ? 'Draw behind your guard, to the button' : 'Draw to the button';
  }
  if (lying.team === team) {
    if (lying.points >= 2) return 'Guard the house — protect the count';
    return myGuard ? 'Draw another one in behind cover' : 'Centre guard — freeze them out';
  }
  // Opponent lying shot.
  if (theirGuard && thrown < 4) return 'Draw around their guard — it is protected';
  if (isLastStone(match) && match.hammer === team) {
    return lying.points >= 2 ? 'Hit and stay — you need two' : 'Draw for the point, hammer in hand';
  }
  if (distToButton(lying.best) < 0.45) return 'Take-out — remove the shot stone';
  return 'Hit and roll — clear the house, stay for shot';
}
