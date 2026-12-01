// Sunny Hollow Garden — tuning and content tables.
// Every number lives here so the rules in sim.js stay readable and the
// whole economy can be rebalanced by editing this one file.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const GOAL_COINS = 2000;
export const SEASON_DAYS = 20;
export const DAYS_PER_SEASON = 5;
export const PLOT_COLS = 5;
export const BASE_ROWS = 3;
export const SEED_PACK = 5;

export const SEASONS = [
  { id: 'spring', name: 'Spring', tint: '#bfe8a8', sky: '#aee3f5', hill: '#7cc47a', accent: '#4c9a3f' },
  { id: 'summer', name: 'Summer', tint: '#ffe9a8', sky: '#8fd4ff', hill: '#5fb35a', accent: '#d97b1e' },
  { id: 'autumn', name: 'Autumn', tint: '#ffd2a0', sky: '#f7c98f', hill: '#c98a4b', accent: '#b3541e' },
  { id: 'winter', name: 'Winter', tint: '#d8e8f8', sky: '#c3d9ee', hill: '#9db8c9', accent: '#3f6d8e' },
];

export const WEATHERS = [
  { id: 'sunny', label: 'Sunny', icon: '☀', chance: 0.58 },
  { id: 'rain', label: 'Rainy', icon: '☂', chance: 0.16 },
  { id: 'cloud', label: 'Cloudy', icon: '☁', chance: 0.16 },
  { id: 'wind', label: 'Windy', icon: '≈', chance: 0.10 },
];

// One row per crop. `grow` is days of watering to ripen out of season;
// in its own season a crop ripens one day sooner and sells for half again.
export const CROPS = [
  { id: 'radish', name: 'Radish', season: 'spring', grow: 2, seed: 4, sell: 14, leaf: '#3e9e4d', fruit: '#e5484d', shape: 'round' },
  { id: 'carrot', name: 'Carrot', season: 'spring', grow: 3, seed: 6, sell: 24, leaf: '#4da34a', fruit: '#ef8f2e', shape: 'cone' },
  { id: 'tomato', name: 'Tomato', season: 'summer', grow: 3, seed: 8, sell: 30, leaf: '#3c8f3e', fruit: '#d92b2b', shape: 'round' },
  { id: 'corn', name: 'Corn', season: 'summer', grow: 4, seed: 10, sell: 45, leaf: '#57a047', fruit: '#f2c230', shape: 'long' },
  { id: 'sunberry', name: 'Sunberry', season: 'summer', grow: 4, seed: 15, sell: 70, leaf: '#6a5acd', fruit: '#8a5cf6', shape: 'berry' },
  { id: 'pumpkin', name: 'Pumpkin', season: 'autumn', grow: 4, seed: 12, sell: 55, leaf: '#4a8f3c', fruit: '#ef7d1a', shape: 'oval' },
  { id: 'lettuce', name: 'Lettuce', season: 'winter', grow: 2, seed: 5, sell: 18, leaf: '#69b455', fruit: '#8fce6e', shape: 'leafy' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Pip starts with a small handful of seeds and a few coins, nothing to buy.
export const START_SEEDS = { radish: 5, tomato: 3, sunberry: 2 };
export const START_COINS = 40;

export const TOOLS = [
  { id: 'plant', name: 'Plant', key: '1', hint: 'Pick a seed, then click a bed' },
  { id: 'water', name: 'Water', key: '2', hint: 'Click a bed to water it' },
  { id: 'harvest', name: 'Harvest', key: '3', hint: 'Click a ripe crop to pick it' },
  { id: 'spray', name: 'Spray', key: '4', hint: 'Click a pest to chase it off' },
  { id: 'compost', name: 'Compost', key: '5', hint: 'Boost one crop: +1 growth, +25% price' },
];

export const UPGRADES = [
  { id: 'row', name: 'Extra Row', cost: 120, blurb: '+5 beds, a whole 4th row' },
  { id: 'can', name: 'Brass Can', cost: 150, blurb: 'Water waters a 3×3 patch' },
  { id: 'compost', name: 'Compost ×5', cost: 60, blurb: 'Five boosts for hungry crops' },
];

export const PEST_CHANCE = 0.07;
export const ORDER_SLOTS = 3;
export const ORDER_BONUS = 1.4;
