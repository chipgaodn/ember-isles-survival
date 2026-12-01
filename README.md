# Ember Isles — a top-down 2D survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/chipgaodn/ember-isles-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/chipgaodn/ember-isles-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Entry for the [make.fun bounty best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200): build the best survival game.

You wash ashore on a forested island with nothing but an axe: gather, build, cook, and survive 3 days while wolves hunt you at night.

## How to play

Serve it (`node serve.ts`) and open http://localhost:8080

- WASD / arrows — move
- Click — chop, mine, gather, attack (toward the click)
- 1–6 — select / eat (4 berries, 5 raw meat, 6 cooked meat)
- C — campfire · V — shelter · B — wall · F — cook meat at a fire
- R — play again after game over

## Layout

`game/index.html` is the page; `game/src/` is the game, one job per file (config.js tuning, random.js seeded RNG, world.js island, input.js, audio.js synthesised sounds, render.js all drawing, shots.js screenshot presets, main.js the loop). `main.ts` hands the game in (copies `game/` and `screenshots/`, writes `dossier.json` with the vendored make.fun library). `vendor/makefun-game.ts` is the kit's library, unchanged.
