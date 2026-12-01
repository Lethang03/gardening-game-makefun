// The garden's state: one plain object the sim mutates and the renderer
// reads. Nothing here draws or listens; it only knows what a season is.

import {
  BASE_ROWS,
  CROPS,
  CROP_BY_ID,
  DAYS_PER_SEASON,
  SEASONS,
  SEASON_DAYS,
  START_COINS,
  START_SEEDS,
} from './config.js';

export function seasonIndexOfDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonOfDay(day) {
  return SEASONS[seasonIndexOfDay(day)];
}

export function seasonOfCrop(cropId) {
  return CROP_BY_ID[cropId].season;
}

/** Days of watering a crop needs to ripen on this day of the season. */
export function growDaysFor(cropId, day) {
  const crop = CROP_BY_ID[cropId];
  const inSeason = crop.season === seasonOfDay(day).id;
  return inSeason ? Math.max(1, crop.grow - 1) : crop.grow;
}

/** What one harvested unit sells for today (season bonus, compost bonus). */
export function salePriceFor(cropId, day, rich) {
  const crop = CROP_BY_ID[cropId];
  let price = crop.sell;
  if (crop.season === seasonOfDay(day).id) price *= 1.5;
  if (rich) price *= 1.25;
  return Math.round(price);
}

/** 0 = sprout, 1 = growing, 2 = ripe and ready to pick. */
export function plotStage(plot, day) {
  if (!plot.crop) return 0;
  if (plot.growth >= growDaysFor(plot.crop, day)) return 2;
  return plot.growth === 0 ? 0 : 1;
}

export function isRipe(plot, day) {
  return plot.crop !== null && plotStage(plot, day) === 2;
}

export function freshPlot() {
  return { crop: null, growth: 0, moisture: 0, pest: false, rich: false, stage: 0 };
}

export function refreshStages(state) {
  for (const plot of state.plots) plot.stage = plotStage(plot, state.day);
}

export function createGardenState() {
  const plots = [];
  for (let i = 0; i < BASE_ROWS * 5; i += 1) plots.push(freshPlot());
  const seeds = {};
  const harvest = {};
  const richHarvest = {};
  for (const crop of CROPS) {
    seeds[crop.id] = START_SEEDS[crop.id] ?? 0;
    harvest[crop.id] = 0;
    richHarvest[crop.id] = 0;
  }
  return {
    day: 1,
    coins: START_COINS,
    earned: 0,
    score: 0,
    over: false,
    won: false,
    rows: BASE_ROWS,
    plots,
    seeds,
    harvest,
    richHarvest,
    orders: [],
    ordersDone: 0,
    harvested: 0,
    lost: 0,
    sold: 0,
    weather: { id: 'sunny', label: 'Sunny', icon: '☀' },
    tool: 'water',
    plantCrop: 'radish',
    upgrades: { row: false, can: false, compost: 0 },
    message: 'Welcome to Sunny Hollow! Plant your radish seeds.',
    messageT: 0,
    floaters: [],
    cursor: null,
    showHow: false,
    paused: false,
    best: 0,
    seasonLength: SEASON_DAYS,
  };
}
