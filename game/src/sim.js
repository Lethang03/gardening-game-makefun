// The garden's rules: everything a day does and everything a tool does.
// Pure state in, events out — no drawing and no browser in here.
import {
  BEDS_MAX, BEDS_START, CAN_PRICE, COMPOST_DAYS, COMPOST_PRICE, CROPS,
  DRY_PER_NIGHT, GOAL, GROW_MOISTURE, ORDER_LIFETIME, ORDER_MAX, ORDER_MIN,
  ORDER_PAY_MULTIPLIER, ORDER_SLOTS, PEST_CHANCE, PEST_EAT_AFTER, RAIN_AMOUNT,
  ROW_PRICE, SCORE_LOST_CROP, SCORE_PER_COIN, SCORE_PER_ORDER, SEASONS,
  TOTAL_DAYS, WATER_AMOUNT, WEATHER, WILT_AFTER,
} from './config.js';
import {
  bedCount, cropById, emptyBed, ripenDays, salePrice, seasonOf, seasonTip,
} from './state.js';

export const EVENT_NONE = 0;
export const EVENT_DAY = 1 << 0;
export const EVENT_OVER = 1 << 1;

function say(state, message) {
  state.message = message;
  state.messageUntil = Date.now() + 4000;
}

function rollWeather(random) {
  const roll = random.next();
  let acc = 0;
  for (const w of WEATHER) {
    acc += w.chance;
    if (roll < acc) return { id: w.id, name: w.name, icon: w.icon };
  }
  return { id: 'sunny', name: 'Sunny', icon: '☀️' };
}

function newOrder(random, day) {
  const crop = random.pick(CROPS);
  const qty = random.int(ORDER_MIN, ORDER_MAX);
  return {
    id: `${day}-${Math.floor(random.next() * 1e9)}`,
    crop: crop.id,
    qty,
    pay: Math.round(qty * salePrice(crop, day) * ORDER_PAY_MULTIPLIER),
    daysLeft: ORDER_LIFETIME,
  };
}

function refreshOrders(state) {
  while (state.orders.length < ORDER_SLOTS) state.orders.push(newOrder(state.random, state.day));
}

// Start a fresh game: roll the first weather and fill the order board.
export function beginGame(state) {
  state.weather = rollWeather(state.random);
  state.forecast = rollWeather(state.random);
  refreshOrders(state);
}

// Plant the selected seed in a bed. Returns true when something happened.
export function plantAt(state, index) {
  const bed = state.plots[index];
  if (!bed || bed.crop) return false;
  const crop = cropById(state.selectedSeed);
  if (!crop || (state.seeds[crop.id] || 0) <= 0) {
    say(state, `No ${crop ? crop.name : 'seed'} seeds left — buy more in the shop!`);
    return false;
  }
  state.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.stage = 0;
  bed.pest = false;
  bed.pestDays = 0;
  bed.dryDays = 0;
  bed.wilted = false;
  say(state, `Planted ${crop.name}. Keep it watered!`);
  return true;
}

// Water a bed (the brass can, level 2, waters the 3x3 patch around it).
export function waterAt(state, index) {
  const bed = state.plots[index];
  if (!bed) return false;
  const targets = [index];
  if (state.canLevel >= 2) {
    const col = index % 5;
    const row = Math.floor(index / 5);
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        const c = col + dc;
        const r = row + dr;
        if (c < 0 || c > 4 || r < 0) continue;
        const j = r * 5 + c;
        if (j < state.plots.length && j !== index) targets.push(j);
      }
    }
  }
  for (const j of targets) {
    const p = state.plots[j];
    p.moisture = Math.min(100, p.moisture + WATER_AMOUNT);
    if (p.wilted && p.moisture >= GROW_MOISTURE) { p.wilted = false; p.dryDays = 0; }
  }
  say(state, state.canLevel >= 2 ? 'Splashed a whole patch!' : 'Watered. The soil drinks it in.');
  return true;
}

// Pick a ripe crop into the harvest basket.
export function harvestAt(state, index) {
  const bed = state.plots[index];
  if (!bed || !bed.crop) return false;
  const crop = cropById(bed.crop);
  const need = ripenDays(crop, state.day);
  if (bed.stage < need) {
    say(state, `${crop.name} is not ripe yet — ${need - bed.stage} day(s) to go.`);
    return false;
  }
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + 1;
  state.harvested += 1;
  state.plots[index] = emptyBed();
  say(state, `Harvested a ${crop.name}! Sell it or fill an order.`);
  return true;
}

// Squash the pest on a bed (free, but costs the click).
export function sprayAt(state, index) {
  const bed = state.plots[index];
  if (!bed || !bed.pest) return false;
  bed.pest = false;
  bed.pestDays = 0;
  say(state, 'Pest squashed! The crop can grow again.');
  return true;
}

// Dig a bed out, losing whatever grew there.
export function clearAt(state, index) {
  const bed = state.plots[index];
  if (!bed || !bed.crop) return false;
  const crop = cropById(bed.crop);
  state.plots[index] = emptyBed();
  state.lost += 1;
  state.score += SCORE_LOST_CROP;
  say(state, `Cleared the ${crop.name} bed.`);
  return true;
}

// Buy seeds of a crop, one or five at a time.
export function buySeed(state, cropId, count) {
  const crop = cropById(cropId);
  if (!crop) return false;
  const price = crop.seed * count;
  if (state.coins < price) {
    say(state, `Not enough coins for ${count}× ${crop.name} (${price}¢).`);
    return false;
  }
  state.coins -= price;
  state.seeds[crop.id] = (state.seeds[crop.id] || 0) + count;
  say(state, `Bought ${count}× ${crop.name} seed${count > 1 ? 's' : ''} for ${price}¢.`);
  return true;
}

// Sell the whole harvest basket at market prices.
export function sellHarvest(state) {
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] || 0;
    if (n > 0) {
      total += n * salePrice(crop, state.day);
      count += n;
      state.harvest[crop.id] = 0;
    }
  }
  if (count === 0) {
    say(state, 'Nothing to sell — harvest a ripe crop first!');
    return false;
  }
  state.coins += total;
  state.earned += total;
  state.score += total * SCORE_PER_COIN;
  say(state, `Sold ${count} crop${count > 1 ? 's' : ''} for ${total}¢!`);
  return true;
}

// Fill a market order when the basket holds enough of its crop.
export function fillOrder(state, orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return false;
  if ((state.harvest[order.crop] || 0) < order.qty) {
    say(state, `Need ${order.qty}× ${cropById(order.crop).name} — harvest more first.`);
    return false;
  }
  state.harvest[order.crop] -= order.qty;
  state.coins += order.pay;
  state.earned += order.pay;
  state.score += order.pay * SCORE_PER_COIN + SCORE_PER_ORDER;
  state.ordersDone += 1;
  state.orders = state.orders.filter((o) => o.id !== orderId);
  say(state, `Order filled! +${order.pay}¢ and a happy customer.`);
  return true;
}

// Buy the extra bed row (+5 beds), the brass can, or compost.
export function buyUpgrade(state, kind) {
  if (kind === 'row') {
    if (state.extraRow) return false;
    if (state.coins < ROW_PRICE) { say(state, `The extra row costs ${ROW_PRICE}¢.`); return false; }
    state.coins -= ROW_PRICE;
    state.extraRow = true;
    for (let i = 0; i < BEDS_MAX - BEDS_START; i += 1) state.plots.push(emptyBed());
    say(state, 'A new row of beds! Five more plots to plant.');
    return true;
  }
  if (kind === 'can') {
    if (state.canLevel >= 2) return false;
    if (state.coins < CAN_PRICE) { say(state, `The brass can costs ${CAN_PRICE}¢.`); return false; }
    state.coins -= CAN_PRICE;
    state.canLevel = 2;
    say(state, 'Brass watering can! Now waters a 3×3 patch.');
    return true;
  }
  if (kind === 'compost') {
    if (state.coins < COMPOST_PRICE) { say(state, `Compost costs ${COMPOST_PRICE}¢.`); return false; }
    state.coins -= COMPOST_PRICE;
    state.compostDays = COMPOST_DAYS;
    say(state, `Compost spread! Crops grow an extra stage each day for ${COMPOST_DAYS} days.`);
    return true;
  }
  return false;
}

// Grow one bed overnight: pests and wilting first, then ripening, then drying.
function growBed(state, bed) {
  if (!bed.crop) {
    bed.moisture = Math.max(0, bed.moisture - DRY_PER_NIGHT);
    return;
  }
  const crop = cropById(bed.crop);
  const need = ripenDays(crop, state.day);
  if (bed.pest) {
    bed.pestDays += 1;
    if (bed.pestDays >= PEST_EAT_AFTER) {
      state.plots[state.plots.indexOf(bed)] = emptyBed();
      state.lost += 1;
      state.score += SCORE_LOST_CROP;
      say(state, `Pests ate a ${crop.name}! Spray them early next time.`);
    }
    return;
  }
  if (bed.moisture < GROW_MOISTURE) {
    bed.dryDays += 1;
    if (bed.dryDays >= WILT_AFTER) bed.wilted = true;
  } else {
    bed.dryDays = 0;
    bed.wilted = false;
    if (bed.stage < need) {
      bed.stage += 1;
      if (state.compostDays > 0 && bed.stage < need) bed.stage += 1;
    }
  }
  bed.moisture = Math.max(0, bed.moisture - DRY_PER_NIGHT);
}

// End the day: crops grow, weather rolls, pests arrive, orders age, seasons turn.
export function endDay(state) {
  if (state.over) return EVENT_OVER;
  if (state.weather.id === 'rain') {
    for (const bed of state.plots) bed.moisture = Math.min(100, bed.moisture + RAIN_AMOUNT);
  }
  for (const bed of state.plots) growBed(state, bed);
  // Fresh pests land on grown crops each morning.
  for (const bed of state.plots) {
    if (bed.crop && !bed.pest && bed.stage > 0 && state.random.chance(PEST_CHANCE)) {
      bed.pest = true;
      bed.pestDays = 0;
    }
  }
  if (state.compostDays > 0) state.compostDays -= 1;
  // Orders age out and the board refills.
  for (const order of state.orders) order.daysLeft -= 1;
  state.orders = state.orders.filter((o) => o.daysLeft > 0);
  refreshOrders(state);
  state.weather = state.forecast;
  state.forecast = rollWeather(state.random);
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = state.earned >= GOAL;
    return EVENT_DAY | EVENT_OVER;
  }
  const season = SEASONS[seasonOf(state.day).index];
  say(state, `Day ${state.day} — ${season.name}. ${state.weather.name} today. ${seasonTip(state.day)}`);
  return EVENT_DAY;
}

export { bedCount };
