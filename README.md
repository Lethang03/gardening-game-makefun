# Sunny Hollow Garden — a pocket gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Lethang03/gardening-game-makefun/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Lethang03/gardening-game-makefun/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunny Hollow Garden** is an original 2D canvas gardening game: **Pip the
gardener** tends 15 beds across a 20-day season — four seasons of five days
— planting, watering, harvesting and selling, with the goal of earning
**2000¢** before the season ends.

## How to play

- **Plant 🌱 (1)** — pick a seed in the shop (Q / W / A / S / D / F), then
  click a bed. Six crops, each with its own ripening time and price.
- **Water 💧 (2)** — soil dries every night; a dry crop stops growing and
  wilts. Rain waters every bed for free.
- **Harvest 🧺 (3)** — pick ripe crops into the basket, then sell them or
  fill market orders for +40% pay.
- **Spray 🧴 (4)** — pests land on grown crops each morning; spray them
  before they eat the crop.
- **Clear 🪏 (5)** — dig a bed out to start over.
- **E** ends the day: crops grow overnight, the weather rolls, orders age,
  and the season turns every 5 days. **M** mutes.

## The garden

- **Seasons matter.** In-season crops ripen a day faster and sell for
  +50%: Ruby Radish in spring, Sun Tomato and Golden Sunberry in summer,
  Amber Carrot and Moon Pumpkin in autumn, Frost Lettuce in winter. The
  choice is always what to plant *now* versus what the season rewards.
- **Water and soil carry between days.** Moisture is a per-bed resource
  that decays overnight; compost makes everything grow an extra stage.
- **Market orders** — three standing orders with quantities, pay and a
  3-day clock; filling them is the fastest money.
- **Upgrades** — an extra row of beds (120¢), a brass can that waters a
  3×3 patch (150¢), and compost for five days of fast growth (60¢).
- **Win / lose** — earn 2000¢ by the end of Day 20 to win the season, with
  a results screen showing score, harvests, orders and losses.

## The game

- Title, help and season-end screens; a season calendar (20 day chips)
  across the top bar, weather today and tomorrow's forecast, a goal
  progress bar, and a message line that narrates what just happened.
- All art is drawn in code with canvas vector shapes (no images) and all
  sounds are synthesized live with WebAudio (plant, water, harvest, coins,
  day bell — no audio files). No network requests: the game runs fully
  offline from its own files.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome. No build step: `game/`
is plain static files.

## Layout

- `game/index.html`, `game/style.css` — page and frame
- `game/src/config.js` — tuning numbers, crops, seasons, weather, palette
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/state.js` — the garden's state: beds, seeds, harvest, orders
- `game/src/sim.js` — the rules: plant, water, harvest, pests, days, orders
- `game/src/layout.js` — every clickable rectangle, shared by draw and input
- `game/src/input.js` — keyboard, mouse and the held-tool cursor
- `game/src/render.js` — all canvas drawing: beds, crops, HUD, calendar, screens
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/shots.js` — screenshot staging (plays the real game forward)
- `game/src/main.js` — game loop and screen state machine
- `main.ts` — the make.fun entrypoint: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game: title, mid-season garden,
  harvest morning, season results

---

<sub>Entered on [make.fun](https://make.fun/?ref=15dh68ty&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
