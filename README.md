# hammer-at-gullrock-curling-20261228

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/flantofun/hammer-at-gullrock-curling-20261228/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/flantofun/hammer-at-gullrock-curling-20261228/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Hammer at Gullrock — a curling match on a frozen harbour at dawn. You skip
Gullrock (teal handles) against the Saltmarsh skip (rust) over six ends,
eight stones each per end, with the hammer passing to the team that did not
score and a blank end keeping it. The real rules shape every end: hog-line
removal, and the five-rock free guard zone — try to remove a protected guard
and it is restored while your stone comes out. Stones slide, curl late, and
clack granite on granite; sweeping polishes the ice so a stone runs farther
and straighter, leaving a brush trail behind it. Aim the broom with the
mouse, set weight in named zones (guard, draw, firm, take-out), flip the
turn, read the dotted predicted path, then hold SPACE to sweep. The
Saltmarsh skip imagines guards, draws, freezes, take-outs, hit-and-rolls and
peels through the same physics and plays the best of them. Broadcast camera,
whole-sheet strip, per-end scoreboard, lanterns and harbour water. Pure
static files, zero dependencies, plays offline; keyboard, mouse and touch,
synthesized stone rumble, clacks and broom swish.

## Run it

```sh
python3 -m http.server --directory game 8000
# then open http://localhost:8000 — or simply open game/index.html in a browser.
# Hand in the entry (copies game/ + screenshots/ and writes dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
