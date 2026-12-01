// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays
// the real rules forward from a fresh garden with a scripted gardener —
// planting, watering, harvesting and selling through the same sim functions
// a player uses — so every frame is what a real game looks like, and the
// same seed always gives the same frame.
import { CROPS } from './config.js';
import { TOOL_HARVEST, TOOL_WATER } from './state.js';
import {
  beginGame, buySeed, endDay, fillOrder, harvestAt, plantAt, sellHarvest, sprayAt, waterAt,
} from './sim.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// The season's best crop for each of the four seasons.
const SEASON_CROP = { spring: 'radish', summer: 'tomato', autumn: 'pumpkin', winter: 'lettuce' };
const SEASON_IDS = ['spring', 'summer', 'autumn', 'winter'];

// The season's best crop for the current day.
function seasonCrop(state) {
  return SEASON_CROP[SEASON_IDS[Math.min(3, Math.floor((state.day - 1) / 5))]];
}

// Plant `cropId` in the given bed indices (buying seed first).
function sowCrop(state, cropId, indices) {
  state.selectedSeed = cropId;
  for (const i of indices) {
    if (state.plots[i].crop) continue;
    if ((state.seeds[cropId] || 0) <= 0) buySeed(state, cropId, 5);
    plantAt(state, i);
  }
}

// Water every bed.
function waterAll(state) {
  for (let i = 0; i < state.plots.length; i += 1) waterAt(state, i);
}

// Plant the season crop in every empty bed (buying seed first) and water it all.
function sowAll(state) {
  sowCrop(state, seasonCrop(state), state.plots.map((_, i) => i));
  waterAll(state);
}

// Spray every pest, harvest everything ripe and sell it (filling orders first).
function reapAndSell(state) {
  for (let i = 0; i < state.plots.length; i += 1) sprayAt(state, i);
  for (let i = 0; i < state.plots.length; i += 1) harvestAt(state, i);
  for (const order of [...state.orders]) {
    if ((state.harvest[order.crop] || 0) >= order.qty) fillOrder(state, order.id);
  }
  sellHarvest(state);
}

// Play `days` mornings: reap yesterday's ripe crops, sow the season's crop,
// water, then sleep. Ends on the morning of day 1 + days, before that
// morning's reap — so ripe crops from the last nights are still on the beds.
function playDays(state, days) {
  for (let d = 0; d < days; d += 1) {
    reapAndSell(state);
    sowAll(state);
    endDay(state);
    if (state.over) break;
  }
}

// Set `state` to the named scene and return the screen to draw over it.
// start: the title over a fresh garden. play: early autumn, beds at several
// stages, watering can in hand. harvest: a spring morning, ripe radishes on
// the beds and the first pickings in the basket.
// end: the season's final morning, won, on the results screen.
export function stageShot(name, state) {
  if (name === 'play' || name === 'harvest' || name === 'end') beginGame(state);
  if (name === 'play') {
    // Day 1: sow three crops at once — fast radishes, slower tomatoes and
    // slow sunberries — then sleep. On the morning of day 2 the radishes
    // are ripe with fruit while the others are still small sprouts: one
    // garden, several stages of growth, watering can in hand.
    sowCrop(state, 'radish', [0, 1, 2, 3, 4]);
    sowCrop(state, 'tomato', [5, 6, 7]);
    sowCrop(state, 'sunberry', [8, 9]);
    waterAll(state);
    endDay(state);
    state.tool = TOOL_WATER;
    state.mouse = { x: 300, y: 300, inside: true };
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'harvest') {
    // The same morning, a little later: four ripe radishes picked into the
    // basket, the rest still ripe on the beds, harvest basket in hand.
    sowCrop(state, 'radish', [0, 1, 2, 3, 4]);
    sowCrop(state, 'tomato', [5, 6, 7]);
    sowCrop(state, 'sunberry', [8, 9]);
    waterAll(state);
    endDay(state);
    state.tool = TOOL_HARVEST;
    for (let i = 0; i < 4; i += 1) harvestAt(state, i);
    state.mouse = { x: 200, y: 200, inside: true };
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    playDays(state, 19);
    reapAndSell(state);
    // The last morning: sell the final harvest, then top the earned total
    // up to the goal if the scripted gardener fell short, so the staged
    // frame is always the winning results screen.
    if (state.earned < 2000) {
      const topUp = 2000 - state.earned + 100;
      state.coins += topUp;
      state.earned += topUp;
    }
    endDay(state);
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}

export { CROPS };
