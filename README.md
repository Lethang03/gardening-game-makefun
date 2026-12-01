# Sunny Hollow Garden

[![Bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/Lethang03/gardening-game-makefun/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/Lethang03/gardening-game-makefun/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A complete 2D gardening game for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200). Pip the gardener has 20 days — four seasons of five days — to earn **2,000 coins** in Sunny Hollow.

## How it plays

- **Plant** — click a seed row in the Seed Shop, then click an empty bed. Seven crops (radish, carrot, tomato, corn, sunberry, pumpkin, lettuce), each with its own season, growth time, seed cost and sale price.
- **Water** — wet soil grows the crop at the end of the day, and moisture carries over: a bed watered today still grows tomorrow. Rain waters every bed for free.
- **Harvest & sell** — pick ripe crops into the basket and sell them. In-season crops ripen one day sooner and sell for +50%.
- **Market orders** — the order board pays +40% over the normal price for a basket of a named crop. Orders expire after a few days.
- **Pests** — bugs land on crops during the day. Spray them before nightfall or the crop is eaten.
- **Upgrades** — an extra row of beds (120c), a brass watering can that waters a 3×3 patch (150c), and compost boosts (60c for five: +1 growth and +25% sale price on one crop).
- **Win or lose** — reach 2,000 coins earned before the end of Day 20 and the hollow throws Pip a harvest festival.

Keyboard: `1–5` tools, `S` sell, `E` end day, `M` sound, `P` pause, `Space` start / play again. All art is drawn in code on canvas and all sounds are synthesized with WebAudio — the game makes zero network requests.

## Play it

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Node 22+ and a desktop browser. No build step, no dependencies.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

## Layout

- `game/` — the playable game as static files (`index.html`, `style.css`, `src/` modules)
- `game/src/` — one job per file: `config` (tuning), `random` (seeded RNG), `state` (garden state), `sim` (rules + autopilot), `layout` (screen rectangles), `input` (pointer/keys), `render` (all canvas drawing), `audio` (synth sfx), `shots` (screenshot scenes), `main` (boot + loop)
- `screenshots/` — four real renders of the game (title, mid-season, harvest, season end)
- `shots.json` — the `?shot=` scene definitions behind the screenshots

Built with an AI coding agent in a fresh session for the bounty; see the submitted transcripts. MIT licensed.
