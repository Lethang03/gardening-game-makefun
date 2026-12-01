// Boot and the one loop: clicks and keys are drained every frame, the sim
// runs the garden's rules, and the renderer paints what is there. The game
// moves between three screens: title, play and season over, with a help
// overlay.
//
// ?seed=N fixes the weather, pests and orders. ?shot=start|play|harvest|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, GOAL } from './config.js';
import { createRandom } from './random.js';
import { TOOLS, createState, resetState } from './state.js';
import { beginGame, buySeed, buyUpgrade, clearAt, endDay, fillOrder, harvestAt, plantAt, sellHarvest, sprayAt, waterAt } from './sim.js';
import { ACTION_CONFIRM, ACTION_END_DAY, createInput } from './input.js';
import { computeLayout } from './layout.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
let layout = computeLayout(state);
let screen = SCREEN_TITLE;
let showHelp = false;
let best = readBest();
let started = false;

const input = createInput(
  canvas,
  () => screen,
  () => layout,
  () => state,
);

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
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

// Start a fresh season from the title or the results screen.
function startGame() {
  resetState(state);
  layout = computeLayout(state);
  beginGame(state);
  screen = SCREEN_PLAY;
  showHelp = false;
  started = true;
  state.audioMuted = audio.muted;
  announce('Day 1 of Spring. Plant a seed, water it, harvest by Day 20.');
}

function finishSeason() {
  screen = SCREEN_OVER;
  if (state.score > best) {
    best = state.score;
    saveBest(best);
  }
  if (state.won) audio.win();
  else audio.lose();
  announce(state.won
    ? `Season complete! You earned ${state.earned} coins. Score ${state.score}.`
    : `Season over. You earned ${state.earned} of ${GOAL} coins. Score ${state.score}.`);
}

// One click, routed to the tool, the shop, an order or a screen button.
function handleClick(click) {
  if (!click) return;
  audio.unlock();
  if (click.kind === 'mute') {
    state.audioMuted = audio.toggleMute();
    return;
  }
  if (screen === SCREEN_TITLE) {
    if (click.kind === 'start') { audio.day(); startGame(); }
    else if (click.kind === 'help') showHelp = !showHelp;
    return;
  }
  if (screen === SCREEN_OVER) {
    if (click.kind === 'restart') { audio.day(); startGame(); }
    else if (click.kind === 'title') { screen = SCREEN_TITLE; showHelp = false; }
    return;
  }
  if (showHelp) { showHelp = false; return; }
  switch (click.kind) {
    case 'tool': {
      state.tool = TOOLS[click.index].id;
      if (state.tool === 'plant') announce(`Planting ${state.selectedSeed}. Click a bed.`);
      break;
    }
    case 'selectSeed':
      state.selectedSeed = click.crop;
      state.tool = 'plant';
      break;
    case 'buySeed':
      if (buySeed(state, click.crop, click.count)) audio.coin();
      else audio.error();
      break;
    case 'sell':
      if (sellHarvest(state)) audio.coin();
      else audio.error();
      break;
    case 'fillOrder': {
      const order = state.orders[click.index];
      if (order && fillOrder(state, order.id)) audio.coin();
      else audio.error();
      break;
    }
    case 'upgrade': {
      const kinds = ['row', 'can', 'compost'];
      const kind = kinds[click.index];
      if (kind && buyUpgrade(state, kind)) {
        layout = computeLayout(state);
        audio.coin();
      } else audio.error();
      break;
    }
    case 'endDay': {
      const events = endDay(state);
      audio.day();
      layout = computeLayout(state);
      if (events & 2) finishSeason();
      break;
    }
    case 'plot': {
      const index = click.index;
      let done = false;
      if (state.tool === 'plant') { done = plantAt(state, index); if (done) audio.plant(); }
      else if (state.tool === 'water') { done = waterAt(state, index); if (done) audio.water(); }
      else if (state.tool === 'harvest') { done = harvestAt(state, index); if (done) audio.harvest(); }
      else if (state.tool === 'spray') { done = sprayAt(state, index); if (done) audio.spray(); }
      else if (state.tool === 'shovel') { done = clearAt(state, index); if (done) audio.dig(); }
      if (!done) audio.error();
      break;
    }
    default:
      break;
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  screen = scene.screen;
  best = scene.best;
  layout = computeLayout(state);
  let painted = 0;
  function paint() {
    renderer.draw(state, screen, best, layout, state.mouse ?? input.mouse, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  function frame() {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    const click = input.takeClick();
    if (click) handleClick(click);
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY && !showHelp) {
      handleClick({ kind: 'endDay' });
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE && !showHelp) {
      handleClick({ kind: 'start' });
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_OVER) {
      handleClick({ kind: 'restart' });
    }
    if (started && screen === SCREEN_PLAY) state.audioMuted = audio.muted;
    renderer.draw(state, screen, best, layout, input.mouse, showHelp);
  }
  announce('Sunny Hollow Garden. Press Space or click Start Gardening.');
  requestAnimationFrame(frame);
}

// What the playtest driver and the screenshot tool read: the live state,
// the screen, the layout's rectangles and the goal.
window.__garden = {
  get state() { return state; },
  get screen() { return screen; },
  get layout() { return layout; },
  get best() { return best; },
};

if (shot) runShot(shot);
else runGame();
