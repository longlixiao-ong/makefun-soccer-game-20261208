# Comet Cup Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/longlixiao-ong/makefun-soccer-game-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/longlixiao-ong/makefun-soccer-game-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete 5-a-side soccer game, built for [make.fun's "Make the best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600) ($100 in USDC). No libraries, no network: one canvas, plain scripts, and a whistle, kick and crowd cheer synthesized live with WebAudio.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080).

- **WASD / arrows** move, **Shift** sprint (watch the stamina bar)
- **J** pass, **K** shoot — aim with the direction you are moving
- **Mouse**: click to run there; with the ball, click where the ball should go
- **Enter** kick off, **P** pause, **M** mute, **R** play again after full time

Crimson Comets vs Azure Arrows, a 90-minute match in two real minutes. You
drive the gold-ringed player — the Comets' man nearest the ball — while your
teammates hold their shape and offer passing lanes and the Arrows press, mark
and shoot back. Their keeper tracks the ball along the line and rushes a shot
that comes close. Goals bring a banner, confetti and a crowd on its feet;
throw-ins, corners and goal kicks keep the ball honest; the whistle blows at
90:00 and the full-time screen names the winner.

## Layout

- `game/index.html` — the page, one canvas
- `game/src/config.js` — every tuning number in one place
- `game/src/audio.js` — whistle, kick, pass and crowd cheer, synthesized
- `game/src/physics.js` — ball and player physics, posts, dribbling, shots that rise
- `game/src/ai.js` — teammate shape, opponent pressing and marking, keeper
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — pitch, goals, kits, ball, scoreboard, crowd, screens
- `game/src/game.js` — the match: kickoff, goals, restarts, clock, full time
- `game/src/shots.js` — staged screenshots, played by the real game
- `game/src/main.js` — boot and the fixed-step loop

`?shot=start|play|goal|end` stages a screenshot scene from the real game and
sets `window.__shotReady` once it has rendered.

## Build

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored
`vendor/makefun-game.ts` library:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
