// Drawing only: the garden's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred. All art
// is drawn in code with canvas vector shapes — no images, no network.
import {
  CROPS, FONT, GOAL, PALETTE, SEASONS, TOTAL_DAYS,
} from './config.js';
import { GARDEN, SIDEBAR, TOP_BAR, bedRect, lockedRowRect } from './layout.js';
import { TOOLS, cropById, ripenDays, salePrice, seasonOf } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const UPGRADES = [
  { kind: 'row', name: 'Extra Row', price: 120, icon: '🪴' },
  { kind: 'can', name: 'Brass Can', price: 150, icon: '🚿' },
  { kind: 'compost', name: 'Compost', price: 60, icon: '🍂' },
];

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / 1280, height / 720);
    view.x = (width - 1280 * view.scale) / 2;
    view.y = (height - 720 * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', weight = '') {
    const key = `${weight}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function panel(x, y, w, h, fill = PALETTE.panel) {
    context.fillStyle = PALETTE.shadow;
    roundRect(x + 2, y + 3, w, h, 10);
    context.fill();
    context.fillStyle = fill;
    roundRect(x, y, w, h, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.stroke();
  }

  function button(rect, label, sub, enabled, active, labelSize = 17) {
    context.fillStyle = active ? '#ffe9a8' : enabled ? '#fff8e7' : '#e8ddc4';
    roundRect(rect.x, rect.y, rect.w, rect.h, 8);
    context.fill();
    context.strokeStyle = active ? PALETTE.gold : PALETTE.panelEdge;
    context.lineWidth = active ? 2.5 : 1.5;
    context.stroke();
    text(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + (sub ? 2 : 6), sub ? labelSize : 18, enabled ? PALETTE.text : PALETTE.muted, 'center', 'bold');
    if (sub) text(sub, rect.x + rect.w / 2, rect.y + rect.h - 7, 11, PALETTE.muted, 'center');
  }

  // ---- crops: recognisable at every stage, drawn from the crop's colours ----
  function drawCrop(bed, rect, day) {
    const crop = cropById(bed.crop);
    const need = ripenDays(crop, day);
    const cx = rect.x + rect.w / 2;
    const baseY = rect.y + rect.h - 26;
    const progress = Math.min(1, bed.stage / Math.max(1, need));
    const size = 14 + progress * 30;
    const wilt = bed.wilted;
    const leaf = wilt ? '#a89a6a' : crop.leaf;
    // Stem.
    context.strokeStyle = wilt ? '#8a7a4a' : '#3f7d33';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx, baseY);
    context.quadraticCurveTo(cx - 4, baseY - size * 0.6, cx, baseY - size);
    context.stroke();
    // Leaves, more of them as the crop grows.
    context.fillStyle = leaf;
    const leaves = progress < 0.34 ? 2 : progress < 0.67 ? 4 : 6;
    for (let i = 0; i < leaves; i += 1) {
      const angle = -Math.PI / 2 + ((i - (leaves - 1) / 2) * 0.55);
      const lx = cx + Math.cos(angle) * size * 0.55;
      const ly = baseY - size * 0.45 + Math.sin(angle) * size * 0.35;
      context.beginPath();
      context.ellipse(lx, ly, size * 0.32, size * 0.16, angle, 0, Math.PI * 2);
      context.fill();
    }
    // Fruit appears as the crop ripens; ripe crops sparkle.
    if (bed.stage >= 1) {
      const fruits = Math.min(3, bed.stage);
      context.fillStyle = crop.color;
      for (let i = 0; i < fruits; i += 1) {
        const fx = cx + (i - 1) * size * 0.42;
        const fy = baseY - size * (0.55 + (i % 2) * 0.25);
        context.beginPath();
        context.arc(fx, fy, 5 + progress * 4, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = 'rgba(255,255,255,0.5)';
        context.beginPath();
        context.arc(fx - 2, fy - 2, 2, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = crop.color;
      }
    }
    if (bed.stage >= need) {
      context.fillStyle = '#fff3b0';
      context.beginPath();
      context.arc(cx + size * 0.7, baseY - size - 6, 3, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.arc(cx - size * 0.7, baseY - size * 0.3, 2, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawBed(bed, index, state, day) {
    const rect = bedRect(index);
    const moist = bed.moisture;
    // Soil: darker when wet, pale when dry.
    const soil = moist >= 60 ? PALETTE.soil : moist >= 30 ? '#8a6a42' : PALETTE.soilDry;
    context.fillStyle = PALETTE.bed;
    roundRect(rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 10);
    context.fill();
    context.fillStyle = soil;
    roundRect(rect.x, rect.y, rect.w, rect.h, 8);
    context.fill();
    // Furrows.
    context.strokeStyle = 'rgba(0,0,0,0.12)';
    context.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      context.beginPath();
      context.moveTo(rect.x + 8, rect.y + (rect.h / 4) * i);
      context.lineTo(rect.x + rect.w - 8, rect.y + (rect.h / 4) * i);
      context.stroke();
    }
    if (bed.crop) {
      const crop = cropById(bed.crop);
      drawCrop(bed, rect, day);
      const need = ripenDays(crop, day);
      const ripe = bed.stage >= need;
      text(ripe ? '✅ RIPE!' : `${crop.name}`, rect.x + 8, rect.y + 18, 12, ripe ? '#fff3b0' : '#fff8e7', 'left', 'bold');
      text(`${bed.stage}/${need} days`, rect.x + rect.w - 8, rect.y + 18, 11, '#fff8e7', 'right');
      if (bed.wilted) text('🥀 wilted — water!', rect.x + rect.w / 2, rect.y + rect.h - 8, 12, '#ffd27f', 'center', 'bold');
    } else {
      text('empty bed', rect.x + rect.w / 2, rect.y + rect.h / 2 - 4, 13, 'rgba(255,248,231,0.75)', 'center');
      text('plant a seed 🌱', rect.x + rect.w / 2, rect.y + rect.h / 2 + 14, 11, 'rgba(255,248,231,0.6)', 'center');
    }
    // Moisture bar along the bottom of the bed.
    context.fillStyle = 'rgba(0,0,0,0.25)';
    roundRect(rect.x + 8, rect.y + rect.h - 14, rect.w - 16, 6, 3);
    context.fill();
    context.fillStyle = moist >= 30 ? PALETTE.water : '#d08a3a';
    if (moist > 0) {
      roundRect(rect.x + 8, rect.y + rect.h - 14, (rect.w - 16) * (moist / 100), 6, 3);
      context.fill();
    }
    // Pest: a bug that must be sprayed.
    if (bed.pest) {
      context.fillStyle = '#fff3b0';
      context.beginPath();
      context.arc(rect.x + rect.w - 18, rect.y + 34, 13, 0, Math.PI * 2);
      context.fill();
      text('🐛', rect.x + rect.w - 18, rect.y + 40, 16, '#3a2a18', 'center');
      text('PEST!', rect.x + rect.w - 18, rect.y + 58, 10, '#d64533', 'center', 'bold');
    }
  }

  function drawTopBar(state, layout) {
    const season = SEASONS[seasonOf(state.day).index];
    context.fillStyle = '#fff8e7';
    context.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, TOP_BAR.h - 2, TOP_BAR.w, 2);
    text('🌻 Sunny Hollow', 16, 34, 24, PALETTE.text, 'left', 'bold');
    // Coins and goal progress. The goal bar sits between the end of the
    // day-chip calendar (x=918) and the weather (x=1080), so the chips
    // never cover it.
    text(`🪙 ${state.coins}¢`, 250, 34, 20, PALETTE.text, 'left', 'bold');
    const goalX = 930;
    const goalW = 130;
    context.fillStyle = '#e8ddc4';
    roundRect(goalX, 18, goalW, 18, 9);
    context.fill();
    context.fillStyle = PALETTE.gold;
    roundRect(goalX, 18, goalW * Math.min(1, state.earned / GOAL), 18, 9);
    context.fill();
    text(`goal ${state.earned}/${GOAL}¢`, goalX + goalW / 2, 31, 11, PALETTE.text, 'center', 'bold');
    // Season calendar: 20 day chips, coloured by season, today ringed.
    for (const chip of layout.seasonChips) {
      const s = SEASONS[seasonOf(chip.day).index];
      context.fillStyle = s.color;
      roundRect(chip.x, chip.y, chip.w, chip.h, 5);
      context.fill();
      if (chip.day === state.day) {
        context.strokeStyle = PALETTE.text;
        context.lineWidth = 2.5;
        context.stroke();
      } else if (chip.day < state.day) {
        context.fillStyle = 'rgba(255,255,255,0.45)';
        roundRect(chip.x, chip.y, chip.w, chip.h, 5);
        context.fill();
      }
      text(String(chip.day), chip.x + chip.w / 2, chip.y + 18, 11, '#3a2a18', 'center', chip.day === state.day ? 'bold' : '');
    }
    text(`${season.name} · Day ${state.day}/${TOTAL_DAYS}`, 640, 52, 12, PALETTE.muted, 'center', 'bold');
    // Weather today and tomorrow's forecast.
    text(`${state.weather.icon} ${state.weather.name}`, 1080, 26, 16, PALETTE.text, 'left', 'bold');
    text(`tomorrow: ${state.forecast.icon} ${state.forecast.name}`, 1080, 44, 12, PALETTE.muted, 'left');
    text(state.audioMuted ? '🔇' : '🔊', 1240, 36, 18, PALETTE.text, 'left');
  }

  function drawSidebar(state, layout) {
    // Tool belt — the watering can is the gardener's hand tool.
    for (let i = 0; i < layout.tools.length; i += 1) {
      const tool = TOOLS[i];
      const rect = layout.tools[i];
      const active = state.tool === tool.id;
      button(rect, tool.icon, `${tool.name} (${tool.key})`, true, active);
    }
    // Seed shop.
    text('🌱 SEED SHOP — click a row to pick it', SIDEBAR.x, layout.seedHeader.y + 14, 13, PALETTE.text, 'left', 'bold');
    for (let i = 0; i < layout.seeds.length; i += 1) {
      const crop = CROPS[i];
      const row = layout.seeds[i];
      const selected = state.selectedSeed === crop.id && state.tool === 'plant';
      const inSeason = crop.season === SEASONS[seasonOf(state.day).index].id;
      context.fillStyle = selected ? '#ffe9a8' : i % 2 ? '#fffdf4' : '#fff8e7';
      roundRect(row.x, row.y, row.w, row.h, 7);
      context.fill();
      if (selected) {
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 2;
        context.stroke();
      }
      context.fillStyle = crop.color;
      context.beginPath();
      context.arc(row.x + 18, row.y + 18, 9, 0, Math.PI * 2);
      context.fill();
      text(crop.name, row.x + 32, row.y + 15, 13, PALETTE.text, 'left', 'bold');
      text(`${crop.days}d · sells ${salePrice(crop, state.day)}¢${inSeason ? ' ★in season' : ''} · own ${state.seeds[crop.id] || 0}`, row.x + 32, row.y + 30, 11, inSeason ? PALETTE.green : PALETTE.muted, 'left');
      button(row.buy1, `+1 ${crop.seed}¢`, null, state.coins >= crop.seed, false, 13);
      button(row.buy5, `+5 ${crop.seed * 5}¢`, null, state.coins >= crop.seed * 5, false, 13);
    }
    // Harvest basket.
    panel(layout.harvestBox.x, layout.harvestBox.y, layout.harvestBox.w, layout.harvestBox.h);
    const basket = CROPS.filter((c) => (state.harvest[c.id] || 0) > 0)
      .map((c) => `${c.emoji}×${state.harvest[c.id]}`).join('  ') || 'basket is empty';
    text('🧺 Harvest:', layout.harvestBox.x + 10, layout.harvestBox.y + 19, 13, PALETTE.text, 'left', 'bold');
    text(basket, layout.harvestBox.x + 10, layout.harvestBox.y + 37, 13, PALETTE.text, 'left');
    const value = CROPS.reduce((sum, c) => sum + (state.harvest[c.id] || 0) * salePrice(c, state.day), 0);
    button(layout.sellButton, `Sell ${value}¢`, null, value > 0, false);
    // Market orders.
    text('📋 MARKET ORDERS — fill for bonus pay', SIDEBAR.x, layout.orderHeader.y + 14, 13, PALETTE.text, 'left', 'bold');
    for (let i = 0; i < layout.orders.length; i += 1) {
      const row = layout.orders[i];
      const order = state.orders[i];
      if (!order) continue;
      const crop = cropById(order.crop);
      const have = state.harvest[order.crop] || 0;
      const canFill = have >= order.qty;
      context.fillStyle = i % 2 ? '#fffdf4' : '#fff8e7';
      roundRect(row.x, row.y, row.w, row.h, 7);
      context.fill();
      text(`${crop.emoji} ${order.qty}× ${crop.name}`, row.x + 10, row.y + 16, 13, PALETTE.text, 'left', 'bold');
      text(`${order.pay}¢ · ${have}/${order.qty} · ${order.daysLeft}d left`, row.x + 10, row.y + 32, 11, canFill ? PALETTE.green : PALETTE.muted, 'left');
      button(row.fill, 'Fill', null, canFill, false);
    }
    // Upgrades.
    text('🛠️ GARDEN UPGRADES', SIDEBAR.x, layout.upgradeHeader.y + 14, 13, PALETTE.text, 'left', 'bold');
    for (let i = 0; i < layout.upgrades.length; i += 1) {
      const up = UPGRADES[i];
      const rect = layout.upgrades[i];
      const owned = (up.kind === 'row' && state.extraRow) || (up.kind === 'can' && state.canLevel >= 2);
      const active = up.kind === 'compost' && state.compostDays > 0;
      button(rect, `${up.icon} ${up.name}`, owned ? 'owned ✓' : active ? `${state.compostDays}d left` : `${up.price}¢`, !owned && state.coins >= up.price, false);
    }
    // End the day.
    button(layout.endDayButton, state.day >= TOTAL_DAYS ? '🌙 Finish the Season' : '🌙 End Day — sleep & grow', null, true, false);
  }

  function drawGarden(state, layout) {
    // Grass, then the beds.
    context.fillStyle = PALETTE.grass;
    context.fillRect(GARDEN.x - 16, GARDEN.y - 8, 1280, 720);
    context.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = 20 + ((i * 173) % 840);
      const gy = 90 + ((i * 97) % 600);
      context.beginPath();
      context.arc(gx, gy, 3, 0, Math.PI * 2);
      context.fill();
    }
    for (let i = 0; i < layout.plots.length; i += 1) drawBed(state.plots[i], i, state, state.day);
    if (!state.extraRow) {
      const rect = lockedRowRect();
      context.fillStyle = 'rgba(58, 42, 24, 0.25)';
      roundRect(rect.x, rect.y, rect.w, rect.h, 10);
      context.fill();
      context.strokeStyle = 'rgba(255,248,231,0.8)';
      context.setLineDash([8, 6]);
      context.lineWidth = 2;
      roundRect(rect.x, rect.y, rect.w, rect.h, 10);
      context.stroke();
      context.setLineDash([]);
      text('🪴 Locked row — buy the Extra Row upgrade (120¢) to plant here', rect.x + rect.w / 2, rect.y + rect.h / 2 + 5, 15, '#fff8e7', 'center', 'bold');
    }
    // The gardener, standing at the garden's edge with the held tool in hand.
    drawGardener(state);
  }

  function drawGardener(state) {
    const x = 60;
    const y = 668;
    // Body and hat.
    context.fillStyle = '#4a7a3a';
    roundRect(x - 14, y - 34, 28, 30, 8);
    context.fill();
    context.fillStyle = '#f2c98a';
    context.beginPath();
    context.arc(x, y - 42, 11, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8b64c';
    context.beginPath();
    context.ellipse(x, y - 50, 18, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(x - 10, y - 58, 20, 9);
    // The tool in hand: a watering can when the can is selected.
    if (state.tool === 'water') {
      context.fillStyle = '#3aa7e0';
      roundRect(x + 12, y - 30, 20, 14, 4);
      context.fill();
      context.beginPath();
      context.moveTo(x + 30, y - 24);
      context.lineTo(x + 42, y - 30);
      context.lineTo(x + 42, y - 22);
      context.closePath();
      context.fill();
      context.fillStyle = '#7fc9f0';
      context.beginPath();
      context.arc(x + 44, y - 26, 2.5, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.arc(x + 46, y - 20, 2, 0, Math.PI * 2);
      context.fill();
    } else if (state.tool === 'plant') {
      text('🌱', x + 24, y - 18, 18, PALETTE.text, 'left');
    } else if (state.tool === 'harvest') {
      text('🧺', x + 24, y - 18, 18, PALETTE.text, 'left');
    } else if (state.tool === 'spray') {
      text('🧴', x + 24, y - 18, 18, PALETTE.text, 'left');
    } else {
      text('🪏', x + 24, y - 18, 18, PALETTE.text, 'left');
    }
    text('Pip the gardener', x, y + 16, 10, '#fff8e7', 'center');
  }

  function drawCursorTool(state, mouse) {
    if (!mouse.inside || !mouse.x) return;
    const tool = TOOLS.find((t) => t.id === state.tool);
    if (!tool) return;
    // A watering can follows the cursor while the can is held — the
    // "watering can in hand" is visible in every play screenshot.
    if (state.tool === 'water') {
      context.fillStyle = 'rgba(58,167,224,0.95)';
      roundRect(mouse.x + 8, mouse.y - 6, 26, 18, 5);
      context.fill();
      context.beginPath();
      context.moveTo(mouse.x + 32, mouse.y + 2);
      context.lineTo(mouse.x + 46, mouse.y - 4);
      context.lineTo(mouse.x + 46, mouse.y + 6);
      context.closePath();
      context.fill();
      context.fillStyle = '#7fc9f0';
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.arc(mouse.x + 48 + i * 3, mouse.y + 4 + i * 4, 2, 0, Math.PI * 2);
        context.fill();
      }
    } else {
      text(tool.icon, mouse.x + 12, mouse.y + 6, 20, PALETTE.text, 'left');
    }
  }

  function drawMessage(state) {
    if (!state.message || Date.now() > state.messageUntil) return;
    // Along the bottom edge of the garden, clear of the beds and the
    // sidebar: centred on the garden (x 16..872), never reaching x 880+.
    const w = Math.min(720, 40 + state.message.length * 7.5);
    const x = 444 - w / 2;
    context.fillStyle = 'rgba(58, 42, 24, 0.88)';
    roundRect(x, 678, w, 34, 17);
    context.fill();
    text(state.message, 444, 701, 14, '#fff8e7', 'center');
  }

  function drawTitle(state, best) {
    context.fillStyle = SEASONS[0].sky;
    context.fillRect(0, 0, 1280, 720);
    // A cheerful title garden: rows of beds with crops at every stage.
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        const rect = { x: 140 + c * 200, y: 420 + r * 78, w: 180, h: 62 };
        context.fillStyle = PALETTE.soil;
        roundRect(rect.x, rect.y, rect.w, rect.h, 8);
        context.fill();
        const crop = CROPS[(r * 5 + c) % CROPS.length];
        const fake = { crop: crop.id, stage: (r * 5 + c) % 5, moisture: 70, pest: false, wilted: false };
        drawCrop(fake, { x: rect.x, y: rect.y - 8, w: rect.w, h: rect.h + 8 }, 1);
      }
    }
    context.fillStyle = '#f2b705';
    context.beginPath();
    context.arc(1120, 110, 46, 0, Math.PI * 2);
    context.fill();
    text('🌻', 140, 150, 90, PALETTE.text, 'left');
    text('Sunny Hollow', 640, 190, 72, PALETTE.text, 'center', 'bold');
    text('A pocket gardening game — plant, water, harvest, sell.', 640, 240, 22, PALETTE.muted, 'center');
    text(`Grow a fortune in 20 days: earn ${GOAL}¢ by the end of Day ${TOTAL_DAYS} to win the season.`, 640, 276, 18, PALETTE.text, 'center');
    text('In-season crops ripen faster and sell for +50%. Rain waters for free. Pests eat lazy crops.', 640, 304, 16, PALETTE.muted, 'center');
    if (best > 0) text(`Best score: ${best}`, 640, 336, 16, PALETTE.green, 'center', 'bold');
    return { screen: SCREEN_TITLE };
  }

  function drawHelp() {
    context.fillStyle = 'rgba(58, 42, 24, 0.72)';
    context.fillRect(0, 0, 1280, 720);
    panel(340, 110, 600, 470);
    text('How to play', 640, 160, 28, PALETTE.text, 'center', 'bold');
    const lines = [
      '1 · Pick a seed in the shop (Q W A S D F), then Plant 🌱 on a bed.',
      '2 · Water 💧 every day — dry soil stops growth, rain is free water.',
      '3 · Harvest 🧺 ripe crops, sell them or fill market orders for +40%.',
      '4 · Spray 🧴 pests before they eat a crop; clear 🪏 a bed to start over.',
      '5 · End the day 🌙 (E) to grow overnight — seasons change every 5 days.',
      '6 · Buy seeds, an extra row, a brass can and compost in the shop.',
      `Goal: earn ${GOAL}¢ by the end of Day ${TOTAL_DAYS}. Good luck, gardener!`,
    ];
    lines.forEach((line, i) => text(line, 370, 205 + i * 44, 16, PALETTE.text, 'left'));
    text('Click anywhere to close', 640, 540, 14, PALETTE.muted, 'center');
  }

  function drawOver(state, best) {
    context.fillStyle = state.won ? '#fff3b0' : '#e8e0d0';
    context.fillRect(0, 0, 1280, 720);
    text(state.won ? '🏆 Season Complete!' : '🥀 The Season Ended', 640, 150, 52, PALETTE.text, 'center', 'bold');
    text(
      state.won
        ? `You earned ${state.earned}¢ — the garden paid off! Sunny Hollow thrives.`
        : `You earned ${state.earned}¢ of the ${GOAL}¢ goal. The soil will wait for next season.`,
      640, 210, 20, PALETTE.text, 'center',
    );
    panel(440, 250, 400, 250);
    const rows = [
      ['Score', String(state.score)],
      ['Coins earned', `${state.earned}¢`],
      ['Crops harvested', String(state.harvested)],
      ['Orders filled', String(state.ordersDone)],
      ['Crops lost', String(state.lost)],
      ['Best score', String(Math.max(best, state.score))],
    ];
    rows.forEach(([label, value], i) => {
      text(label, 470, 292 + i * 36, 17, PALETTE.muted, 'left');
      text(value, 810, 292 + i * 36, 17, PALETTE.text, 'right', 'bold');
    });
  }

  function draw(state, screen, best, layout, mouse, showHelp) {
    resize();
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.clearRect(0, 0, 1280, 720);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      button(layout.startButton, '▶  Start Gardening', `20 days · earn ${GOAL}¢`, true, false);
      button(layout.helpButton, 'How to play', null, true, false);
      if (showHelp) drawHelp();
      return;
    }
    if (screen === SCREEN_OVER) {
      drawOver(state, best);
      button(layout.restartButton, '↻  Play Again', null, true, false);
      button(layout.titleButton, 'Back to Title', null, true, false);
      return;
    }
    // Play screen.
    context.fillStyle = SEASONS[seasonOf(state.day).index].sky;
    context.fillRect(0, 0, 1280, 720);
    drawGarden(state, layout);
    panel(SIDEBAR.x - 8, SIDEBAR.y - 8, SIDEBAR.w + 16, SIDEBAR.h + 16);
    drawSidebar(state, layout);
    drawTopBar(state, layout);
    drawMessage(state);
    drawCursorTool(state, mouse);
    if (showHelp) drawHelp();
  }

  return { draw, resize };
}
