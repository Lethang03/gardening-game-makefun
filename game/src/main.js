// Sunny Hollow Garden — boot and the one loop.
// Input is handled the moment it arrives; the renderer repaints every
// frame; floaters and the message line tick down with real time.
//
// ?seed=N fixes the weather, pests and orders. ?shot=start|play|harvest|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
//
// The driver, the playtest and the screenshots all read window.__garden:
// { screen, state, layout } — screen is 'title' | 'play' | 'over',
// state is the live garden state, layout is this frame's rectangles.

import { GOAL_COINS, TOOLS } from './config.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { bindKeys, bindPointer } from './input.js';
import { computeLayout, pointIn } from './layout.js';
import { refreshStages } from './state.js';
import { createSfx } from './audio.js';
import { stageShot } from './shots.js';
import {
  buySeedPack,
  buyUpgrade,
  compostAt,
  endDay,
  fillOrder,
  harvestAt,
  newSeasonState,
  plantAt,
  sellBasket,
  setMessage,
  sprayAt,
  waterAt,
} from './sim.js';

const BEST_KEY = 'sunny-hollow-best';
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const rng = createRandom(seed);
const sfx = createSfx();
const renderer = createRenderer(canvas);

let state = newSeasonState(rng);
let screen = 'title';
let layout = computeLayout(state, screen);
let best = readBest();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}

function announce(message) {
  statusEl.textContent = message;
}

function startSeason() {
  state = newSeasonState(createRandom(Math.floor(Math.random() * 4294967296)));
  layout = computeLayout(state, screen);
  screen = 'play';
  sfx.unlock();
  announce('Playing. Plant seeds, water the beds, and earn 2,000 coins in 20 days.');
}

function finishSeason() {
  screen = 'over';
  if (state.earned > best) {
    best = state.earned;
    saveBest(best);
  }
  if (state.won) sfx.win();
  else sfx.lose();
  announce(state.won
    ? `You win! Pip earned ${state.earned} coins.`
    : `Season over. Pip earned ${state.earned} of ${GOAL_COINS} coins.`);
}

function applyTool(index) {
  let ok = false;
  if (state.tool === 'plant') ok = plantAt(state, index, layout);
  else if (state.tool === 'water') ok = waterAt(state, index, layout);
  else if (state.tool === 'harvest') ok = harvestAt(state, index, layout);
  else if (state.tool === 'spray') ok = sprayAt(state, index, layout);
  else if (state.tool === 'compost') ok = compostAt(state, index, layout);
  if (ok) {
    if (state.tool === 'plant') sfx.plant();
    else if (state.tool === 'water') sfx.water();
    else if (state.tool === 'harvest') sfx.harvest();
    else if (state.tool === 'spray') sfx.spray();
    else sfx.plant();
  } else if (state.tool === 'plant' || state.tool === 'compost') {
    sfx.error();
  }
  refreshStages(state);
}

function handleTap(x, y) {
  sfx.unlock();
  layout = computeLayout(state, screen);
  if (screen === 'title') {
    if (pointIn(layout.startButton, x, y)) {
      sfx.click();
      startSeason();
      return;
    }
    if (pointIn(layout.howButton, x, y)) {
      state.showHow = !state.showHow;
      sfx.click();
      return;
    }
    return;
  }
  if (screen === 'over') {
    if (pointIn(layout.againButton, x, y)) {
      sfx.click();
      startSeason();
    }
    return;
  }
  if (state.paused) {
    state.paused = false;
    announce('Playing.');
    return;
  }
  if (pointIn(layout.muteButton, x, y)) {
    const muted = sfx.toggleMuted();
    setMessage(state, muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (pointIn(layout.pauseButton, x, y)) {
    state.paused = true;
    announce('Paused.');
    return;
  }
  if (pointIn(layout.endDayButton, x, y)) {
    const result = endDay(state, rng);
    sfx.day();
    if (result.over) finishSeason();
    return;
  }
  if (pointIn(layout.sellButton, x, y)) {
    if (sellBasket(state) > 0) sfx.coin();
    else sfx.error();
    return;
  }
  for (const btn of layout.tools) {
    if (pointIn(btn, x, y)) {
      state.tool = btn.tool;
      sfx.click();
      return;
    }
  }
  for (const row of layout.seeds) {
    if (pointIn(row.buy5, x, y)) {
      if (buySeedPack(state, row.crop)) sfx.coin();
      else sfx.error();
      return;
    }
    if (pointIn(row, x, y)) {
      state.plantCrop = row.crop;
      state.tool = 'plant';
      sfx.click();
      return;
    }
  }
  for (let i = 0; i < layout.orders.length; i += 1) {
    if (pointIn(layout.orders[i].fill, x, y)) {
      if (fillOrder(state, i)) sfx.coin();
      else sfx.error();
      return;
    }
  }
  for (const btn of layout.upgrades) {
    if (pointIn(btn, x, y)) {
      if (buyUpgrade(state, btn.id)) sfx.coin();
      else sfx.error();
      return;
    }
  }
  for (let i = 0; i < layout.plots.length; i += 1) {
    if (pointIn(layout.plots[i], x, y)) {
      applyTool(i);
      return;
    }
  }
}

function handleKey(key) {
  sfx.unlock();
  if (screen === 'title' && (key === 'space' || key === 'enter')) {
    startSeason();
    return;
  }
  if (screen === 'over' && (key === 'space' || key === 'enter')) {
    startSeason();
    return;
  }
  if (screen !== 'play') return;
  if (key === 'p') {
    state.paused = !state.paused;
    announce(state.paused ? 'Paused.' : 'Playing.');
    return;
  }
  if (state.paused) return;
  const tool = TOOLS.find((t) => t.key === key);
  if (tool) {
    state.tool = tool.id;
    sfx.click();
    return;
  }
  if (key === 's') {
    if (sellBasket(state) > 0) sfx.coin();
    return;
  }
  if (key === 'e') {
    const result = endDay(state, rng);
    sfx.day();
    if (result.over) finishSeason();
    return;
  }
  if (key === 'm') {
    const muted = sfx.toggleMuted();
    setMessage(state, muted ? 'Sound off.' : 'Sound on.');
  }
}

bindPointer(canvas, handleTap, (x, y) => {
  state.cursor = x === null ? null : { x, y };
});
bindKeys(handleKey);

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'play' && !state.paused) {
    state.paused = true;
    announce('Paused.');
  }
});

// The handle the outside world (driver, screenshots, playtest) reads.
window.__garden = {
  get screen() { return screen; },
  get state() { return state; },
  get layout() { return computeLayout(state, screen); },
};

function runShot(name) {
  const scene = stageShot(name, state, rng, computeLayout(state, 'play'));
  screen = scene.screen;
  layout = computeLayout(state, screen);
  refreshStages(state);
  let painted = 0;
  function paint() {
    layout = computeLayout(state, screen);
    renderer.draw(state, screen, layout, { best });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(100, now - last);
    last = now;
    if (state.messageT > 0) state.messageT = Math.max(0, state.messageT - dt);
    for (const f of state.floaters) f.t -= dt;
    state.floaters = state.floaters.filter((f) => f.t > 0);
    layout = computeLayout(state, screen);
    refreshStages(state);
    renderer.draw(state, screen, layout, { best });
  }
  announce('Sunny Hollow Garden. Press Space or click Start Gardening.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
