// The rules of Sunny Hollow Garden: planting, watering, growth, pests,
// orders, the market and the turn of each day. Every function answers
// with true/false (or a small result) so the caller can play a sound,
// and every rule reads its numbers from config.js through state.js.

import {
  CROPS,
  CROP_BY_ID,
  GOAL_COINS,
  ORDER_BONUS,
  ORDER_SLOTS,
  PEST_CHANCE,
  PLOT_COLS,
  SEASON_DAYS,
  SEED_PACK,
  UPGRADES,
  WEATHERS,
} from './config.js';
import {
  createGardenState,
  freshPlot,
  growDaysFor,
  isRipe,
  refreshStages,
  salePriceFor,
  seasonOfDay,
} from './state.js';
import { pickOne, pickWeighted, rangeInt } from './random.js';

export function setMessage(state, text) {
  state.message = text;
  state.messageT = 4200;
}

export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color ?? '#fff8e0', t: 1500 });
  if (state.floaters.length > 24) state.floaters.shift();
}

export function plotCenter(state, index, layout) {
  const r = layout.plots[index];
  return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : { x: 0, y: 0 };
}

export function plantAt(state, index, layout) {
  const plot = state.plots[index];
  if (!plot || plot.crop) return false;
  const cropId = state.plantCrop;
  if ((state.seeds[cropId] ?? 0) <= 0) {
    setMessage(state, `No ${CROP_BY_ID[cropId].name} seeds left — buy a pack in the Seed Shop.`);
    return false;
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.moisture = 0;
  plot.pest = false;
  plot.rich = false;
  refreshStages(state);
  const c = plotCenter(state, index, layout);
  addFloater(state, c.x, c.y - 20, `Planted ${CROP_BY_ID[cropId].name}`, '#cfe8a8');
  return true;
}

export function waterOne(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop) return false;
  plot.moisture = 2;
  return true;
}

export function waterAt(state, index, layout) {
  const plot = state.plots[index];
  if (!plot) return false;
  if (state.upgrades.can) {
    const row = Math.floor(index / PLOT_COLS);
    const col = index % PLOT_COLS;
    let any = false;
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r >= state.rows || c < 0 || c >= PLOT_COLS) continue;
        if (waterOne(state, r * PLOT_COLS + c)) any = true;
      }
    }
    if (any) {
      const p = plotCenter(state, index, layout);
      addFloater(state, p.x, p.y - 20, 'Splish splash! 3×3 watered', '#9fd8ff');
    }
    return any;
  }
  if (!waterOne(state, index)) return false;
  const p = plotCenter(state, index, layout);
  addFloater(state, p.x, p.y - 20, 'Watered', '#9fd8ff');
  return true;
}

export function harvestAt(state, index, layout) {
  const plot = state.plots[index];
  if (!plot || !isRipe(plot, state.day)) return false;
  const cropId = plot.crop;
  state.harvest[cropId] += 1;
  if (plot.rich) state.richHarvest[cropId] += 1;
  state.harvested += 1;
  const name = CROP_BY_ID[cropId].name;
  const p = plotCenter(state, index, layout);
  addFloater(state, p.x, p.y - 20, `+1 ${name}`, '#ffe9a8');
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 0;
  plot.pest = false;
  plot.rich = false;
  refreshStages(state);
  return true;
}

export function sprayAt(state, index, layout) {
  const plot = state.plots[index];
  if (!plot || !plot.pest) return false;
  plot.pest = false;
  const p = plotCenter(state, index, layout);
  addFloater(state, p.x, p.y - 20, 'Pest chased off!', '#ffd2a0');
  return true;
}

export function compostAt(state, index, layout) {
  const plot = state.plots[index];
  if (!plot || !plot.crop) return false;
  if (state.upgrades.compost <= 0) {
    setMessage(state, 'No compost left — buy more in the shop below.');
    return false;
  }
  state.upgrades.compost -= 1;
  plot.growth += 1;
  plot.rich = true;
  refreshStages(state);
  const p = plotCenter(state, index, layout);
  addFloater(state, p.x, p.y - 20, 'Compost! Rich soil +25%', '#d8b28a');
  return true;
}

export function buySeedPack(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  const cost = crop.seed * SEED_PACK;
  if (state.coins < cost) {
    setMessage(state, `Need ${cost}c for 5 ${crop.name} seeds — you have ${state.coins}c.`);
    return false;
  }
  state.coins -= cost;
  state.seeds[cropId] += SEED_PACK;
  setMessage(state, `Bought 5 ${crop.name} seeds for ${cost}c.`);
  return true;
}

export function buyUpgrade(state, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up) return false;
  if (id === 'row' && state.upgrades.row) return false;
  if (id === 'can' && state.upgrades.can) return false;
  if (state.coins < up.cost) {
    setMessage(state, `Need ${up.cost}c for ${up.name} — you have ${state.coins}c.`);
    return false;
  }
  state.coins -= up.cost;
  if (id === 'row') {
    state.upgrades.row = true;
    state.rows = 4;
    for (let i = 0; i < PLOT_COLS; i += 1) state.plots.push(freshPlot());
    setMessage(state, 'A whole new row of beds! 20 plots now.');
  } else if (id === 'can') {
    state.upgrades.can = true;
    setMessage(state, 'Brass Can! Watering now covers a 3×3 patch.');
  } else {
    state.upgrades.compost += 5;
    setMessage(state, 'Compost bought: 5 boosts ready (tool 5).');
  }
  return true;
}

export function basketCount(state) {
  return Object.values(state.harvest).reduce((a, b) => a + b, 0);
}

export function sellBasket(state) {
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    if (n <= 0) continue;
    const richN = Math.min(state.richHarvest[crop.id], n);
    const plainN = n - richN;
    total += plainN * salePriceFor(crop.id, state.day, false);
    total += richN * salePriceFor(crop.id, state.day, true);
    count += n;
    state.harvest[crop.id] = 0;
    state.richHarvest[crop.id] = 0;
  }
  if (count === 0) {
    setMessage(state, 'Basket is empty — harvest a ripe crop first.');
    return 0;
  }
  state.coins += total;
  state.earned += total;
  state.score = state.earned;
  state.sold += count;
  setMessage(state, `Sold ${count} crops for ${total}c! Earned ${state.earned}c of ${GOAL_COINS}c.`);
  return total;
}

export function fillOrder(state, index) {
  const order = state.orders[index];
  if (!order) return false;
  if ((state.harvest[order.crop] ?? 0) < order.qty) {
    setMessage(state, `Need ${order.qty} ${CROP_BY_ID[order.crop].name} in the basket first.`);
    return false;
  }
  let left = order.qty;
  const richTake = Math.min(state.richHarvest[order.crop], left);
  state.richHarvest[order.crop] -= richTake;
  left -= richTake;
  state.harvest[order.crop] -= left;
  state.coins += order.reward;
  state.earned += order.reward;
  state.score = state.earned;
  state.ordersDone += 1;
  state.orders.splice(index, 1);
  setMessage(state, `Order filled! +${order.reward}c (${CROP_BY_ID[order.crop].name} ×${order.qty}, market bonus).`);
  return true;
}

function makeOrder(rng, day) {
  const season = seasonOfDay(day);
  const inSeason = CROPS.filter((c) => c.season === season.id);
  const crop = rng() < 0.65 ? pickOne(rng, inSeason) : pickOne(rng, CROPS);
  const qty = rangeInt(rng, 3, 5);
  return {
    crop: crop.id,
    qty,
    reward: Math.round(qty * salePriceFor(crop.id, day, false) * ORDER_BONUS),
    daysLeft: 3,
  };
}

export function refillOrders(state, rng) {
  while (state.orders.length < ORDER_SLOTS) state.orders.push(makeOrder(rng, state.day));
}

export function rollWeather(state, rng) {
  state.weather = pickWeighted(rng, WEATHERS);
  if (state.weather.id === 'rain') {
    for (const plot of state.plots) plot.moisture = Math.max(plot.moisture, 1);
  }
}

export function spawnPests(state, rng) {
  const chance = state.weather.id === 'wind' ? PEST_CHANCE * 2 : PEST_CHANCE;
  for (const plot of state.plots) {
    if (plot.crop && !plot.pest && rng() < chance) plot.pest = true;
  }
}

/** Close one day: growth, pests, then morning of the next day. */
export function endDay(state, rng) {
  let lost = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (plot.pest) {
      lost += 1;
      state.lost += 1;
      plot.crop = null;
      plot.growth = 0;
      plot.moisture = 0;
      plot.pest = false;
      plot.rich = false;
      continue;
    }
    if (plot.moisture > 0) {
      plot.growth += 1;
      plot.moisture -= 1;
    }
  }
  if (lost > 0) setMessage(state, `Pests ate ${lost} crop${lost > 1 ? 's' : ''} overnight! Spray them next time.`);
  state.day += 1;
  refreshStages(state);
  if (state.day > SEASON_DAYS) {
    state.day = SEASON_DAYS;
    state.over = true;
    state.won = state.earned >= GOAL_COINS;
    state.score = state.earned;
    return { lost, over: true };
  }
  for (const order of state.orders) order.daysLeft -= 1;
  state.orders = state.orders.filter((o) => o.daysLeft > 0);
  rollWeather(state, rng);
  spawnPests(state, rng);
  refillOrders(state, rng);
  if (lost === 0) {
    const season = seasonOfDay(state.day);
    setMessage(state, `Day ${state.day} — ${season.name}, ${state.weather.label.toLowerCase()}. ${state.weather.id === 'rain' ? 'Rain watered the beds!' : 'Time to tend the garden.'}`);
  }
  return { lost, over: false };
}

/** The autopilot the ?shot= scenes (and a lazy gardener) use: plant the
 *  season's quickest crop, water, harvest, fill orders, sell, spray. */
const BEST_CROP = { spring: 'radish', summer: 'tomato', autumn: 'pumpkin', winter: 'lettuce' };

export function autoDay(state, rng, layout) {
  const season = seasonOfDay(state.day);
  const best = BEST_CROP[season.id];
  // Harvest what is ripe before planting over it.
  for (let i = 0; i < state.plots.length; i += 1) harvestAt(state, i, layout);
  // Buy enough seed for every bed, then plant every empty bed.
  while (state.seeds[best] < state.plots.length && state.coins >= CROP_BY_ID[best].seed * SEED_PACK) {
    buySeedPack(state, best);
  }
  state.plantCrop = best;
  state.tool = 'plant';
  for (let i = 0; i < state.plots.length; i += 1) plantAt(state, i, layout);
  state.tool = 'water';
  for (let i = 0; i < state.plots.length; i += 1) waterAt(state, i, layout);
  for (let i = 0; i < state.plots.length; i += 1) harvestAt(state, i, layout);
  for (let i = state.orders.length - 1; i >= 0; i -= 1) fillOrder(state, i);
  sellBasket(state);
  state.tool = 'spray';
  for (let i = 0; i < state.plots.length; i += 1) sprayAt(state, i, layout);
  state.tool = 'water';
  return endDay(state, rng);
}

export function newSeasonState(rng) {
  const state = createGardenState();
  rollWeather(state, rng);
  refillOrders(state, rng);
  refreshStages(state);
  return state;
}
