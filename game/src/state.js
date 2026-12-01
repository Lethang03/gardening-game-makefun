// The garden's state, with no drawing and no browser in it: beds, seeds,
// the harvest basket, orders, tools and the season calendar.
//
// A bed: { crop, stage, moisture, pest, pestDays, dryDays, wilted }.
// stage 0 = just sown; stage == days-to-ripen = ripe and ready to pick.
import {
  BEDS_MAX, BEDS_START, CROPS, ORDER_SLOTS, SEASONS, START_COINS,
} from './config.js';

export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_SPRAY = 'spray';
export const TOOL_SHOVEL = 'shovel';

export const TOOLS = [
  { id: TOOL_PLANT, name: 'Plant', key: '1', icon: '🌱' },
  { id: TOOL_WATER, name: 'Water', key: '2', icon: '💧' },
  { id: TOOL_HARVEST, name: 'Harvest', key: '3', icon: '🧺' },
  { id: TOOL_SPRAY, name: 'Spray', key: '4', icon: '🧴' },
  { id: TOOL_SHOVEL, name: 'Clear', key: '5', icon: '🪏' },
];

// Which season a day number (1..20) falls in, and which day of that season.
export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / 5));
  return { index, id: SEASONS[index].id, dayInSeason: ((day - 1) % 5) + 1 };
}

// Days a crop needs when it is judged on `day`: in-season crops ripen
// one day faster. (Judged on the current day, so a crop planted late in
// one season and ripening in the next loses the bonus.)
export function ripenDays(crop, day) {
  const bonus = crop.season === seasonOf(day).id ? 1 : 0;
  return Math.max(1, crop.days - bonus);
}

// Sale price of one harvested crop on `day`, with the in-season bonus.
export function salePrice(crop, day) {
  const multiplier = crop.season === seasonOf(day).id ? 1.5 : 1;
  return Math.round(crop.sell * multiplier);
}

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

export function emptyBed() {
  return { crop: null, stage: 0, moisture: 40, pest: false, pestDays: 0, dryDays: 0, wilted: false };
}

export function createState(random) {
  const state = {
    random,
    day: 1,
    coins: START_COINS,
    earned: 0, // coins earned in total — the goal counts this, not the pocket
    score: 0,
    plots: [],
    seeds: {}, // crop id -> count owned
    harvest: {}, // crop id -> count picked and waiting in the basket
    orders: [],
    weather: { id: 'sunny', name: 'Sunny', icon: '☀️' },
    forecast: { id: 'sunny', name: 'Sunny', icon: '☀️' },
    tool: TOOL_WATER,
    selectedSeed: 'radish',
    canLevel: 1,
    compostDays: 0,
    extraRow: false,
    harvested: 0,
    lost: 0,
    ordersDone: 0,
    over: false,
    won: false,
    message: 'Welcome to Sunny Hollow! Plant a seed, water it, and harvest by Day 20.',
    messageUntil: 0,
  };
  for (let i = 0; i < BEDS_START; i += 1) state.plots.push(emptyBed());
  for (const crop of CROPS) {
    state.seeds[crop.id] = 0;
    state.harvest[crop.id] = 0;
  }
  // Starting seeds, day 1 — no purchase needed to get going.
  state.seeds.radish = 5;
  state.seeds.tomato = 3;
  state.seeds.sunberry = 2;
  return state;
}

// Fresh state for a new game, keeping the same random source.
export function resetState(state) {
  const fresh = createState(state.random);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

// How many beds are in play (15, or 20 once the extra row is bought).
export function bedCount(state) {
  return state.extraRow ? BEDS_MAX : BEDS_START;
}

// Total market value of everything sitting in the harvest basket.
export function harvestValue(state) {
  let total = 0;
  for (const crop of CROPS) total += (state.harvest[crop.id] || 0) * salePrice(crop, state.day);
  return total;
}

// A short status line for the HUD: what the current season rewards.
export function seasonTip(day) {
  const seasonId = seasonOf(day).id;
  const best = CROPS.filter((c) => c.season === seasonId).map((c) => c.name).join(' & ');
  return `${best} ripen faster and sell for +50% this season.`;
}

// The season name for the HUD.
export function seasonName(day) {
  return SEASONS[seasonOf(day).index].name;
}

export { ORDER_SLOTS };
