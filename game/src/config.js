// Sunny Hollow Garden — all the numbers that tune the game live here.
// The playfield is a fixed 1280x720 logical space; the renderer scales it
// to fit the window, so nothing in this file cares about screen size.
export const FIELD_W = 1280;
export const FIELD_H = 720;

// One season lasts 20 days: four seasons, five days each.
export const TOTAL_DAYS = 20;
export const DAYS_PER_SEASON = 5;

// The win line: earn this many coins before the end of Day 20.
export const GOAL = 2000;

// Coins in the gardener's pocket on the morning of Day 1.
export const START_COINS = 40;

// The garden starts with 15 beds (3 rows of 5); the shop sells a 4th row.
export const BEDS_START = 15;
export const BEDS_MAX = 20;
export const ROW_PRICE = 120;

// The brass can waters a 3x3 patch instead of a single bed.
export const CAN_PRICE = 150;
export const COMPOST_PRICE = 60;
export const COMPOST_DAYS = 5;

// Moisture: how much a bed dries overnight, the minimum for growth,
// how much one watering adds, and how much rain adds.
export const DRY_PER_NIGHT = 35;
export const GROW_MOISTURE = 30;
export const WATER_AMOUNT = 60;
export const RAIN_AMOUNT = 50;

// Each morning, a grown crop has this chance of picking up a pest.
export const PEST_CHANCE = 0.14;
// A pest left alone this many mornings eats its crop.
export const PEST_EAT_AFTER = 2;

// A crop left bone dry this many mornings wilts (water revives it).
export const WILT_AFTER = 2;

// The six crops: id, display name, days to ripen, seed price, sale price,
// home season, colours and a one-line shop blurb.
export const CROPS = [
  {
    id: 'radish', name: 'Ruby Radish', days: 2, seed: 4, sell: 10,
    season: 'spring', color: '#e2543e', leaf: '#4da34a', emoji: '🌱',
    blurb: 'Quick and cheap — the spring workhorse.',
  },
  {
    id: 'tomato', name: 'Sun Tomato', days: 3, seed: 8, sell: 22,
    season: 'summer', color: '#e86a2c', leaf: '#3f8f3a', emoji: '🍅',
    blurb: 'Steady money under the summer sun.',
  },
  {
    id: 'sunberry', name: 'Golden Sunberry', days: 4, seed: 12, sell: 34,
    season: 'summer', color: '#f2b705', leaf: '#4da34a', emoji: '🫐',
    blurb: 'Slow, sweet, and worth the wait.',
  },
  {
    id: 'carrot', name: 'Amber Carrot', days: 3, seed: 6, sell: 16,
    season: 'autumn', color: '#e8912d', leaf: '#5aa844', emoji: '🥕',
    blurb: 'Autumn gold, pulled from deep soil.',
  },
  {
    id: 'pumpkin', name: 'Moon Pumpkin', days: 5, seed: 15, sell: 45,
    season: 'autumn', color: '#e07b1f', leaf: '#3f7d33', emoji: '🎃',
    blurb: 'The big autumn prize — five patient days.',
  },
  {
    id: 'lettuce', name: 'Frost Lettuce', days: 2, seed: 5, sell: 12,
    season: 'winter', color: '#7fc76a', leaf: '#8fd07a', emoji: '🥬',
    blurb: 'Loves the cold; the winter staple.',
  },
];

// In-season crops ripen one day faster and sell for 50% more.
export const SEASON_GROW_BONUS_DAYS = 1;
export const SEASON_SELL_MULTIPLIER = 1.5;

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7fc76a', sky: '#bfe3f0' },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: '#ffe9a8' },
  { id: 'autumn', name: 'Autumn', color: '#e07b1f', sky: '#f6d9b0' },
  { id: 'winter', name: 'Winter', color: '#8fb8d8', sky: '#dfe9f2' },
];

// Weather rolled each morning; rain waters every bed for free.
export const WEATHER = [
  { id: 'sunny', name: 'Sunny', chance: 0.6, icon: '☀️' },
  { id: 'cloudy', name: 'Cloudy', chance: 0.2, icon: '☁️' },
  { id: 'rain', name: 'Rain', chance: 0.2, icon: '🌧️' },
];

// Market orders: how many sit on the board, their sizes and pay multiplier.
export const ORDER_SLOTS = 3;
export const ORDER_MIN = 2;
export const ORDER_MAX = 4;
export const ORDER_PAY_MULTIPLIER = 1.4; // orders pay 40% over market price
export const ORDER_LIFETIME = 3;

// Score: every coin earned counts, orders add a bonus, a lost crop costs.
export const SCORE_PER_COIN = 1;
export const SCORE_PER_ORDER = 25;
export const SCORE_LOST_CROP = -10;

export const PALETTE = {
  sky: '#a8d8ea',
  grass: '#79b657',
  grassDark: '#5f9c44',
  soil: '#7a5230',
  soilDry: '#9c7a52',
  bed: '#8a5f38',
  panel: '#fff8e7',
  panelEdge: '#d9c08a',
  text: '#3a2a18',
  muted: '#7a6a52',
  gold: '#f2b705',
  water: '#3aa7e0',
  red: '#d64533',
  green: '#3f8f3a',
  shadow: 'rgba(58, 42, 24, 0.18)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// localStorage key for the best score (this browser only).
export const BEST_KEY = 'sunny-hollow-garden.best';
