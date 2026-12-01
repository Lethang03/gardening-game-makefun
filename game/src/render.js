// Every pixel of Sunny Hollow Garden, drawn in code on one canvas:
// the season sky, the beds and their crops at three stages, Pip the
// gardener, the shop and order boards, the calendar, and the title and
// season-end screens. No images, no fonts from the network.

import { CROP_BY_ID, CROPS, GOAL_COINS, SEASONS, TOOLS, UPGRADES, VIEW_H, VIEW_W } from './config.js';
import { basketCount } from './sim.js';
import { isRipe, plotStage, seasonOfDay } from './state.js';

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A crop at its stage, centred at (cx, cy) inside a bed. */
function drawCrop(ctx, crop, stage, cx, cy, scale, sparkle) {
  const s = scale;
  if (stage === 0) {
    ctx.strokeStyle = '#3e8f3e';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 8 * s);
    ctx.lineTo(cx, cy - 4 * s);
    ctx.stroke();
    leaf(ctx, cx, cy - 4 * s, 16 * s, -0.6, '#5cb85c');
    leaf(ctx, cx, cy - 4 * s, 16 * s, 0.6 + Math.PI, '#4da34a');
    return;
  }
  // Stem and leaves for growing and ripe plants.
  ctx.strokeStyle = '#2f7a33';
  ctx.lineWidth = 3.5 * s;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 12 * s);
  ctx.lineTo(cx, cy - 14 * s);
  ctx.stroke();
  leaf(ctx, cx, cy - 2 * s, 22 * s, -0.7, crop.leaf);
  leaf(ctx, cx, cy - 6 * s, 22 * s, Math.PI + 0.7, crop.leaf);
  leaf(ctx, cx, cy - 12 * s, 18 * s, -1.9, crop.leaf);
  if (stage === 1) return;
  // Ripe fruit, shaped per crop.
  const f = crop.fruit;
  if (crop.shape === 'round') {
    ellipse(ctx, cx - 9 * s, cy - 6 * s, 8 * s, 8 * s, f);
    ellipse(ctx, cx + 10 * s, cy - 2 * s, 8 * s, 8 * s, f);
    ellipse(ctx, cx, cy - 14 * s, 8 * s, 8 * s, f);
  } else if (crop.shape === 'cone') {
    ctx.fillStyle = f;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 14 * s);
    ctx.lineTo(cx - 9 * s, cy - 8 * s);
    ctx.lineTo(cx + 9 * s, cy - 8 * s);
    ctx.closePath();
    ctx.fill();
  } else if (crop.shape === 'long') {
    ctx.fillStyle = f;
    rr(ctx, cx - 7 * s, cy - 26 * s, 14 * s, 30 * s, 7 * s);
    ctx.fill();
    ctx.strokeStyle = '#d9a400';
    ctx.lineWidth = 1.5 * s;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx - 6 * s, cy - 20 * s + i * 9 * s);
      ctx.lineTo(cx + 6 * s, cy - 20 * s + i * 9 * s);
      ctx.stroke();
    }
  } else if (crop.shape === 'berry') {
    for (const [dx, dy] of [[-10, -8], [8, -12], [0, -2], [12, 2], [-12, 4]]) {
      ellipse(ctx, cx + dx * s, cy + dy * s, 5.5 * s, 5.5 * s, f);
    }
  } else if (crop.shape === 'oval') {
    ellipse(ctx, cx, cy - 2 * s, 17 * s, 12 * s, f);
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 14 * s);
    ctx.quadraticCurveTo(cx + 3 * s, cy - 20 * s, cx + 6 * s, cy - 18 * s);
    ctx.stroke();
  } else {
    // leafy: layered lettuce head
    ellipse(ctx, cx, cy + 2 * s, 16 * s, 11 * s, '#5da244');
    ellipse(ctx, cx, cy - 2 * s, 12 * s, 9 * s, crop.fruit);
    ellipse(ctx, cx, cy - 6 * s, 8 * s, 6 * s, '#a8d88a');
  }
  if (sparkle) {
    ctx.fillStyle = 'rgba(255, 240, 150, 0.9)';
    const px = cx + 16 * s;
    const py = cy - 20 * s;
    ctx.beginPath();
    ctx.moveTo(px, py - 6 * s);
    ctx.lineTo(px + 2 * s, py - 2 * s);
    ctx.lineTo(px + 6 * s, py);
    ctx.lineTo(px + 2 * s, py + 2 * s);
    ctx.lineTo(px, py + 6 * s);
    ctx.lineTo(px - 2 * s, py + 2 * s);
    ctx.lineTo(px - 6 * s, py);
    ctx.lineTo(px - 2 * s, py - 2 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPest(ctx, x, y) {
  ctx.fillStyle = '#3a2a1a';
  ellipse(ctx, x, y, 9, 7, '#3a2a1a');
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 2;
  for (const dy of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.moveTo(x - 6, y + dy);
    ctx.lineTo(x - 13, y + dy - 3);
    ctx.moveTo(x + 6, y + dy);
    ctx.lineTo(x + 13, y + dy - 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x - 3, y - 3, 2, 0, Math.PI * 2);
  ctx.arc(x + 3, y - 3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.font = '700 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', x + 16, y - 8);
}

/** Pip, the gardener: straw hat, smile, green overalls. `can` gives him his watering can. */
function drawPip(ctx, x, y, s, can) {
  // body
  ctx.fillStyle = '#4c9a3f';
  rr(ctx, x - 13 * s, y - 26 * s, 26 * s, 26 * s, 8 * s);
  ctx.fill();
  ctx.fillStyle = '#f7c98f';
  ellipse(ctx, x, y - 36 * s, 12 * s, 11 * s, '#f7c98f');
  // hat
  ctx.fillStyle = '#e8b64c';
  ellipse(ctx, x, y - 44 * s, 19 * s, 5 * s, '#e8b64c');
  ctx.beginPath();
  ctx.arc(x, y - 45 * s, 10 * s, Math.PI, 0);
  ctx.fill();
  // eyes + smile
  ctx.fillStyle = '#2a1c10';
  ctx.beginPath();
  ctx.arc(x - 4.5 * s, y - 37 * s, 1.6 * s, 0, Math.PI * 2);
  ctx.arc(x + 4.5 * s, y - 37 * s, 1.6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a1c10';
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.arc(x, y - 34 * s, 4 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  if (can) {
    ctx.fillStyle = '#5b8fd6';
    rr(ctx, x + 12 * s, y - 22 * s, 16 * s, 11 * s, 3 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 26 * s, y - 20 * s);
    ctx.lineTo(x + 36 * s, y - 28 * s);
    ctx.lineTo(x + 34 * s, y - 16 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function drawToolGlyph(ctx, tool, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2 * s;
  if (tool === 'plant') {
    ctx.beginPath();
    ctx.moveTo(0, 6 * s);
    ctx.lineTo(0, -6 * s);
    ctx.stroke();
    leaf(ctx, 0, -6 * s, 12 * s, -0.7, color);
    leaf(ctx, 0, -6 * s, 12 * s, Math.PI + 0.7, color);
  } else if (tool === 'water') {
    rr(ctx, -9 * s, -4 * s, 18 * s, 11 * s, 3 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9 * s, -2 * s);
    ctx.lineTo(16 * s, -9 * s);
    ctx.lineTo(14 * s, 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9fd8ff';
    for (const [dx, dy] of [[18, -4], [21, 0], [17, 3]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'harvest') {
    ctx.beginPath();
    ctx.moveTo(-10 * s, -2 * s);
    ctx.lineTo(10 * s, -2 * s);
    ctx.lineTo(7 * s, 8 * s);
    ctx.lineTo(-7 * s, 8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -2 * s, 8 * s, Math.PI, 0);
    ctx.stroke();
    ellipse(ctx, -3 * s, -6 * s, 4 * s, 4 * s, '#e5484d');
    ellipse(ctx, 4 * s, -5 * s, 4 * s, 4 * s, '#ef8f2e');
  } else if (tool === 'spray') {
    rr(ctx, -5 * s, -8 * s, 10 * s, 16 * s, 3 * s);
    ctx.fill();
    ctx.fillRect(-2 * s, -12 * s, 4 * s, 5 * s);
    ctx.fillStyle = '#9fd8ff';
    for (const [dx, dy] of [[8, -10], [12, -6], [9, -3]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 1.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ellipse(ctx, 0, 5 * s, 11 * s, 5 * s, color);
    leaf(ctx, -4 * s, 0, 10 * s, -0.8, '#4da34a');
    leaf(ctx, 3 * s, -2 * s, 10 * s, 0.9, '#5cb85c');
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let t = 0;

  function panel(x, y, w, h, fill, stroke) {
    ctx.fillStyle = fill;
    rr(ctx, x, y, w, h, 12);
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function drawBackground(state) {
    const season = seasonOfDay(state.day);
    const sky = ctx.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, season.sky);
    sky.addColorStop(1, '#eaf6d8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // sun + drifting clouds
    const sunX = 1140;
    const sunY = 60;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const [cx, cy, s] of [[200, 46, 1], [520, 30, 0.7], [860, 52, 0.9]]) {
      const drift = ((t * 6 + cx) % 1400) - 60;
      ellipse(ctx, drift, cy, 34 * s, 13 * s, 'rgba(255,255,255,0.85)');
      ellipse(ctx, drift + 26 * s, cy + 4, 26 * s, 11 * s, 'rgba(255,255,255,0.85)');
    }
    // hills + fence + grass
    ctx.fillStyle = season.hill;
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.quadraticCurveTo(320, 60, 640, 110);
    ctx.quadraticCurveTo(960, 150, 1280, 100);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8fce6e';
    ctx.fillRect(0, 84, VIEW_W, VIEW_H - 84);
    ctx.fillStyle = '#79c25f';
    for (let x = 0; x < VIEW_W; x += 46) {
      ctx.beginPath();
      ctx.ellipse(x + 20, 700, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // white picket fence behind the beds
    ctx.fillStyle = '#f4ead8';
    for (let x = 8; x < VIEW_W; x += 34) {
      ctx.fillRect(x, 84, 16, 22);
      ctx.beginPath();
      ctx.moveTo(x, 84);
      ctx.lineTo(x + 8, 76);
      ctx.lineTo(x + 16, 84);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(0, 96, VIEW_W, 5);
  }

  function drawGarden(state, layout) {
    state.plots.forEach((plot, i) => {
      const r = layout.plots[i];
      if (!r) return;
      ctx.fillStyle = plot.moisture > 0 ? '#54371f' : '#6b4a2f';
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // furrows
      ctx.strokeStyle = 'rgba(0,0,0,0.14)';
      ctx.lineWidth = 2;
      for (let fy = r.y + 24; fy < r.y + r.h - 8; fy += 22) {
        ctx.beginPath();
        ctx.moveTo(r.x + 10, fy);
        ctx.lineTo(r.x + r.w - 10, fy);
        ctx.stroke();
      }
      if (plot.moisture > 0) {
        ctx.fillStyle = 'rgba(120, 190, 255, 0.75)';
        for (const [dx, dy] of [[14, 12], [r.w - 18, 14], [20, r.h - 14]]) {
          ctx.beginPath();
          ctx.arc(r.x + dx, r.y + dy, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        const stage = plotStage(plot, state.day);
        drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h / 2 + 8, 1.05, stage === 2);
        if (plot.rich) {
          ctx.fillStyle = '#d8b28a';
          ctx.font = '700 11px "Trebuchet MS", sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('rich', r.x + 8, r.y + 16);
        }
        if (stage === 2) {
          ctx.fillStyle = '#2f7a33';
          ctx.font = '700 11px "Trebuchet MS", sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText('RIPE!', r.x + r.w - 8, r.y + 16);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.font = '600 12px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('empty bed', r.x + r.w / 2, r.y + r.h / 2 + 4);
      }
      if (plot.pest) drawPest(ctx, r.x + r.w - 26, r.y + 30);
    });
    // Pip watches from the grass below the beds (or the top corner once the 4th row lands).
    if (state.rows <= 3) drawPip(ctx, 700, 556, 0.85, state.tool === 'water');
    else drawPip(ctx, 742, 96, 0.6, state.tool === 'water');
  }

  function drawHud(state, layout) {
    const season = seasonOfDay(state.day);
    // Pip portrait + title
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(52, 42, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(52, 42, 28, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#bfe8a8';
    ctx.fillRect(24, 14, 56, 56);
    drawPip(ctx, 52, 62, 0.75, false);
    ctx.restore();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(52, 42, 28, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, 'Sunny Hollow Garden', 92, 34, 20, '#2a4a1e', 'left', '800');
    text(ctx, `${season.name} · ${state.weather.icon} ${state.weather.label} · Pip's farm`, 92, 60, 14, '#3c5a2e');
    // calendar: 20 day cells in four season colours
    layout.calendar.forEach((cell) => {
      const s = SEASONS[Math.floor((cell.day - 1) / 5)];
      ctx.fillStyle = cell.day === state.day ? '#ffd94d' : s.tint;
      rr(ctx, cell.x, cell.y, cell.w, cell.h, 7);
      ctx.fill();
      ctx.strokeStyle = cell.day === state.day ? '#b3541e' : 'rgba(0,0,0,0.15)';
      ctx.lineWidth = cell.day === state.day ? 3 : 1;
      ctx.stroke();
      text(ctx, String(cell.day), cell.x + cell.w / 2, cell.y + 20, 14, '#2a3a22', 'center', '800');
      text(ctx, cell.day < state.day ? '✓' : '·', cell.x + cell.w / 2, cell.y + 38, 12, '#4c6a3f', 'center');
    });
    SEASONS.forEach((s, i) => {
      text(ctx, s.name, 340 + i * 160 + 80, 78, 11, '#3c5a2e', 'center');
    });
    // coins + goal
    const box = layout.coinsBox;
    panel(box.x, box.y, box.w, box.h, 'rgba(255,251,235,0.95)', '#d9b64a');
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.arc(box.x + 26, box.y + 18, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87c1e';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'c', box.x + 26, box.y + 22, 13, '#7a5a00', 'center', '800');
    text(ctx, `${state.coins}`, box.x + 44, box.y + 26, 22, '#7a5a00', 'left', '800');
    text(ctx, `Goal ${state.earned} / ${GOAL_COINS}c`, box.x + 14, box.y + 48, 13, '#5a4a1e');
    const frac = Math.min(1, state.earned / GOAL_COINS);
    ctx.fillStyle = '#e8dcc0';
    rr(ctx, box.x + 132, box.y + 34, 112, 12, 6);
    ctx.fill();
    ctx.fillStyle = frac >= 1 ? '#4c9a3f' : '#e8a13c';
    if (frac > 0) {
      rr(ctx, box.x + 132, box.y + 34, Math.max(12, 112 * frac), 12, 6);
      ctx.fill();
    }
  }

  function drawSidebar(state, layout) {
    panel(768, 84, 496, 482, 'rgba(255,251,235,0.96)', '#cbb98a');
    text(ctx, 'Seed Shop — click a row to plant it', 784, 110, 15, '#4a3419', 'left', '800');
    layout.seeds.forEach((row, i) => {
      const crop = CROPS[i];
      const selected = state.tool === 'plant' && state.plantCrop === crop.id;
      const inSeason = crop.season === seasonOfDay(state.day).id;
      ctx.fillStyle = selected ? '#ffe9a8' : i % 2 ? '#f7efdb' : '#fffaf0';
      rr(ctx, row.x, row.y, row.w, row.h, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#d97b1e';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ellipse(ctx, row.x + 16, row.y + 16, 7, 7, crop.fruit);
      text(ctx, crop.name, row.x + 30, row.y + 21, 14, '#2a3a22', 'left', '700');
      text(ctx, inSeason ? '★ in season' : crop.season, row.x + 128, row.y + 21, 12, inSeason ? '#2f7a33' : '#8a7a5a');
      text(ctx, `${crop.seed}c / seed`, row.x + 216, row.y + 21, 12, '#5a4a1e');
      text(ctx, `×${state.seeds[crop.id]}`, row.x + 300, row.y + 21, 13, '#2a3a22', 'left', '800');
      ctx.fillStyle = '#4c9a3f';
      rr(ctx, row.buy5.x, row.buy5.y, row.buy5.w, row.buy5.h, 6);
      ctx.fill();
      text(ctx, `+5 · ${crop.seed * 5}c`, row.buy5.x + row.buy5.w / 2, row.buy5.y + 18, 11, '#fff', 'center', '800');
    });
    text(ctx, 'Market Orders — sell to the market for +40%', 784, 392, 15, '#4a3419', 'left', '800');
    if (layout.orders.length === 0) text(ctx, 'No orders right now — check back tomorrow.', 784, 424, 13, '#7a6a4a');
    layout.orders.forEach((row, i) => {
      const order = state.orders[i];
      if (!order) return;
      const crop = CROP_BY_ID[order.crop];
      const have = state.harvest[order.crop] ?? 0;
      const canFill = have >= order.qty;
      ctx.fillStyle = canFill ? '#e2f2d5' : '#f7efdb';
      rr(ctx, row.x, row.y, row.w, row.h, 8);
      ctx.fill();
      ellipse(ctx, row.x + 16, row.y + 16, 7, 7, crop.fruit);
      text(ctx, `${order.qty}× ${crop.name}`, row.x + 30, row.y + 21, 14, '#2a3a22', 'left', '700');
      text(ctx, `have ${have}`, row.x + 170, row.y + 21, 12, canFill ? '#2f7a33' : '#8a7a5a');
      text(ctx, `+${order.reward}c`, row.x + 260, row.y + 21, 13, '#7a5a00', 'left', '800');
      text(ctx, `${order.daysLeft}d left`, row.x + 330, row.y + 21, 12, '#8a7a5a');
      ctx.fillStyle = canFill ? '#2f7a33' : '#b8ab8a';
      rr(ctx, row.fill.x, row.fill.y, row.fill.w, row.fill.h, 6);
      ctx.fill();
      text(ctx, 'Fill ✓', row.fill.x + row.fill.w / 2, row.fill.y + 18, 12, '#fff', 'center', '800');
    });
    text(ctx, 'Upgrades', 784, 530, 15, '#4a3419', 'left', '800');
    layout.upgrades.forEach((btn) => {
      const up = UPGRADES.find((u) => u.id === btn.id);
      const owned = btn.id === 'row' ? state.upgrades.row : btn.id === 'can' ? state.upgrades.can : false;
      const afford = state.coins >= up.cost;
      ctx.fillStyle = owned ? '#d8e8c8' : afford ? '#ffe9a8' : '#efe8d5';
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 8);
      ctx.fill();
      ctx.strokeStyle = owned ? '#4c9a3f' : '#cbb98a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const label = owned ? `${up.name} ✓` : `${up.name} · ${up.cost}c`;
      text(ctx, label, btn.x + btn.w / 2, btn.y + 19, 12, owned ? '#2f7a33' : '#4a3419', 'center', '700');
    });
  }

  function drawBottomBar(state, layout) {
    panel(12, 574, 1256, 134, 'rgba(255,251,235,0.96)', '#cbb98a');
    layout.tools.forEach((btn) => {
      const tool = TOOLS.find((t) => t.id === btn.tool);
      const selected = state.tool === btn.tool;
      ctx.fillStyle = selected ? '#ffe9a8' : '#fffaf0';
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? '#d97b1e' : '#cbb98a';
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.stroke();
      drawToolGlyph(ctx, btn.tool, btn.x + 22, btn.y + 24, 1, selected ? '#b3541e' : '#7a6a4a');
      const label = btn.tool === 'plant' ? `Plant · ${CROP_BY_ID[state.plantCrop].name}` : tool.name;
      text(ctx, label, btn.x + 40, btn.y + 21, 13, '#2a3a22', 'left', '700');
      text(ctx, `[${tool.key}]`, btn.x + 40, btn.y + 38, 11, '#8a7a5a');
    });
    const basket = basketCount(state);
    const sell = layout.sellButton;
    ctx.fillStyle = basket > 0 ? '#4c9a3f' : '#b8ab8a';
    rr(ctx, sell.x, sell.y, sell.w, sell.h, 10);
    ctx.fill();
    text(ctx, `Sell (${basket})`, sell.x + sell.w / 2, sell.y + 29, 16, '#fff', 'center', '800');
    const end = layout.endDayButton;
    ctx.fillStyle = '#b3541e';
    rr(ctx, end.x, end.y, end.w, end.h, 10);
    ctx.fill();
    text(ctx, state.day >= 20 ? 'Finish Season →' : `End Day ${state.day} →`, end.x + end.w / 2, end.y + 29, 17, '#fff', 'center', '800');
    // basket contents + message line
    const parts = CROPS.filter((c) => state.harvest[c.id] > 0).map((c) => `${state.harvest[c.id]} ${c.name}`);
    const basketText = parts.length > 0 ? `Basket: ${parts.join(' · ')}` : 'Basket is empty — harvest ripe crops, then sell.';
    text(ctx, basketText, 20, 660, 14, '#4a3419');
    text(ctx, state.message, 20, 692, 14, '#5a4a1e', 'left', '600');
    const mute = layout.muteButton;
    ctx.fillStyle = '#efe8d5';
    rr(ctx, mute.x, mute.y, mute.w, mute.h, 6);
    ctx.fill();
    text(ctx, 'Sound', mute.x + mute.w / 2, mute.y + 19, 12, '#4a3419', 'center', '700');
    const pause = layout.pauseButton;
    ctx.fillStyle = '#efe8d5';
    rr(ctx, pause.x, pause.y, pause.w, pause.h, 6);
    ctx.fill();
    text(ctx, 'Pause', pause.x + pause.w / 2, pause.y + 19, 12, '#4a3419', 'center', '700');
  }

  function drawCursorTool(state) {
    const c = state.cursor;
    if (!c) return;
    ctx.save();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b3541e';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawToolGlyph(ctx, state.tool, c.x, c.y + 1, 0.9, '#b3541e');
    ctx.restore();
  }

  function drawFloaters(state) {
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.t / 700));
      ctx.font = '800 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, layout, best) {
    ctx.fillStyle = 'rgba(30, 50, 25, 0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawPip(ctx, 250, 560, 3.2, true);
    panel(400, 90, 520, 540, 'rgba(255,251,235,0.98)', '#cbb98a');
    text(ctx, '☀ Sunny Hollow', 660, 160, 44, '#2a4a1e', 'center', '800');
    text(ctx, 'Garden', 660, 208, 44, '#b3541e', 'center', '800');
    text(ctx, 'Pip the gardener has 20 days to earn 2,000 coins.', 660, 246, 16, '#4a3419', 'center');
    text(ctx, 'Plant seeds, water the beds, chase off pests,', 660, 272, 15, '#5a4a1e', 'center');
    text(ctx, 'fill market orders for +40% — and mind the seasons:', 660, 294, 15, '#5a4a1e', 'center');
    text(ctx, 'in-season crops ripen a day sooner and sell for +50%.', 660, 316, 15, '#5a4a1e', 'center');
    text(ctx, 'How to play', 660, 356, 17, '#2a4a1e', 'center', '800');
    text(ctx, '1 · Click a seed row, then click a bed to plant.', 660, 382, 14, '#4a3419', 'center');
    text(ctx, '2 · Water every day — wet soil still grows tomorrow.', 660, 404, 14, '#4a3419', 'center');
    text(ctx, '3 · Harvest ripe crops, fill orders, sell, End Day.', 660, 426, 14, '#4a3419', 'center');
    text(ctx, '4 · Spray pests before nightfall or lose the crop.', 660, 448, 14, '#4a3419', 'center');
    if (best > 0) text(ctx, `Best season so far: ${best}c earned`, 660, 478, 14, '#7a5a00', 'center', '700');
    const start = layout.startButton;
    ctx.fillStyle = '#4c9a3f';
    rr(ctx, start.x, start.y, start.w, start.h, 12);
    ctx.fill();
    text(ctx, '▶  Start Gardening', start.x + start.w / 2, start.y + 40, 22, '#fff', 'center', '800');
    const how = layout.howButton;
    ctx.fillStyle = '#efe8d5';
    rr(ctx, how.x, how.y, how.w, how.h, 10);
    ctx.fill();
    text(ctx, state.showHow ? 'Got it — hide tips' : 'Tips & season guide', how.x + how.w / 2, how.y + 28, 14, '#4a3419', 'center', '700');
    if (state.showHow) {
      panel(430, 96, 460, 528, 'rgba(255,251,235,0.99)', '#b3541e');
      text(ctx, 'Season guide', 660, 140, 24, '#2a4a1e', 'center', '800');
      SEASONS.forEach((s, i) => {
        const crops = CROPS.filter((c) => c.season === s.id);
        text(ctx, `${s.name} (days ${i * 5 + 1}–${i * 5 + 5}): ${crops.map((c) => c.name).join(', ')}`, 660, 180 + i * 30, 15, '#4a3419', 'center');
      });
      text(ctx, 'Radish 2d · Carrot 3d · Tomato 3d · Corn 4d', 660, 320, 14, '#5a4a1e', 'center');
      text(ctx, 'Sunberry 4d · Pumpkin 4d · Lettuce 2d', 660, 344, 14, '#5a4a1e', 'center');
      text(ctx, 'Upgrades: Extra Row 120c · Brass Can 150c', 660, 384, 14, '#5a4a1e', 'center');
      text(ctx, 'Compost 60c for 5 boosts (+1 growth, +25% price).', 660, 408, 14, '#5a4a1e', 'center');
      text(ctx, 'Rain waters the beds for free. Wind brings pests.', 660, 448, 14, '#5a4a1e', 'center');
      text(ctx, 'Keys: 1–5 tools · S sell · E end day · M sound · P pause', 660, 492, 13, '#7a6a4a', 'center');
    }
  }

  function drawOver(state, layout, best) {
    ctx.fillStyle = 'rgba(30, 50, 25, 0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    panel(340, 96, 600, 528, 'rgba(255,251,235,0.98)', state.won ? '#4c9a3f' : '#b3541e');
    text(ctx, state.won ? 'Season Complete — YOU WIN!' : 'Season Complete', 640, 170, 36, state.won ? '#2f7a33' : '#b3541e', 'center', '800');
    text(ctx, state.won
      ? `Pip earned ${state.earned}c — past the ${GOAL_COINS}c goal!`
      : `Pip earned ${state.earned}c of the ${GOAL_COINS}c goal. The hollow believes in you — try again!`,
    640, 212, 16, '#4a3419', 'center');
    const rows = [
      ['Coins earned', `${state.earned}c`],
      ['Crops harvested', String(state.harvested)],
      ['Market orders filled', String(state.ordersDone)],
      ['Crops lost to pests', String(state.lost)],
      ['Best season yet', `${Math.max(best, state.earned)}c`],
    ];
    rows.forEach(([label, value], i) => {
      const y = 260 + i * 40;
      ctx.fillStyle = i % 2 ? '#f7efdb' : '#fffaf0';
      rr(ctx, 400, y, 480, 32, 8);
      ctx.fill();
      text(ctx, label, 420, y + 22, 15, '#4a3419');
      text(ctx, value, 860, y + 22, 15, '#2a3a22', 'right', '800');
    });
    const again = layout.againButton;
    ctx.fillStyle = '#4c9a3f';
    rr(ctx, again.x, again.y, again.w, again.h, 12);
    ctx.fill();
    text(ctx, '↻  Play Again', again.x + again.w / 2, again.y + 40, 22, '#fff', 'center', '800');
    text(ctx, 'Press Space to play again', 640, 606, 13, '#7a6a4a', 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(30, 50, 25, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'Paused', 640, 340, 44, '#fff', 'center', '800');
    text(ctx, 'Press P or click anywhere to keep gardening', 640, 384, 17, '#ffe9a8', 'center');
  }

  return {
    draw(state, screen, layout, ui) {
      t += 1 / 60;
      drawBackground(state);
      drawGarden(state, layout);
      drawHud(state, layout);
      drawSidebar(state, layout);
      drawBottomBar(state, layout);
      drawFloaters(state);
      if (screen === 'title') drawTitle(state, layout, ui.best);
      else if (screen === 'over') drawOver(state, layout, ui.best);
      else if (state.paused) drawPaused();
      else drawCursorTool(state);
    },
  };
}
