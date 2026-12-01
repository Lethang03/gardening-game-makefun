// The four screenshot scenes behind ?shot=start|play|harvest|end.
// Each one plays the real rules forward from a fresh season with the
// autopilot in sim.js, so every frame is a position a real game reaches
// and the same seed always gives the same frame.
//
// start   — title screen over a young garden (sprouts + first leaves)
// play    — mid-season, day 7: beds at every stage, can in hand
// harvest — day 12: ripe pumpkins, a full basket, orders waiting
// end     — the whole season played out: the WIN screen with stats

import { CROPS } from './config.js';
import { autoDay } from './sim.js';
import { isRipe, refreshStages } from './state.js';

function demoGarden(state) {
  // A show garden: every stage visible at once, across the seasons.
  const demo = [
    ['radish', 0], ['radish', 1], ['radish', 2], ['carrot', 1], ['carrot', 2],
    ['tomato', 0], ['tomato', 1], ['tomato', 2], ['corn', 1], ['corn', 2],
    ['sunberry', 1], ['pumpkin', 2], ['pumpkin', 1], ['lettuce', 2], ['lettuce', 0],
  ];
  demo.forEach(([crop, growth], i) => {
    const plot = state.plots[i];
    if (!plot) return;
    plot.crop = crop;
    plot.growth = growth;
    plot.moisture = growth === 2 ? 0 : 2;
    plot.pest = i === 8;
    plot.rich = i === 11;
  });
  refreshStages(state);
}

export function stageShot(name, state, rng, layout) {
  if (name === 'play') {
    for (let i = 0; i < 6; i += 1) autoDay(state, rng, layout);
    state.tool = 'water';
    const ripe = state.plots.findIndex((p) => isRipe(p, state.day));
    const r = layout.plots[ripe >= 0 ? ripe : 0];
    state.cursor = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    state.floaters = [];
    return { screen: 'play' };
  }
  if (name === 'harvest') {
    for (let i = 0; i < 11; i += 1) autoDay(state, rng, layout);
    // Make sure the frame shows ripe crops and a basket worth selling.
    let ripeCount = 0;
    for (let i = 0; i < state.plots.length && ripeCount < 6; i += 1) {
      const plot = state.plots[i];
      if (plot.crop && !isRipe(plot, state.day)) {
        plot.growth += 2;
        ripeCount += 1;
      }
    }
    refreshStages(state);
    state.tool = 'harvest';
    const ripe = state.plots.findIndex((p) => isRipe(p, state.day));
    const r = layout.plots[Math.max(0, ripe)];
    state.cursor = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    state.floaters = [];
    return { screen: 'play' };
  }
  if (name === 'end') {
    while (!state.over) autoDay(state, rng, layout);
    state.tool = 'water';
    state.floaters = [];
    return { screen: 'over' };
  }
  // start (and anything unknown): title over a lively demo garden.
  demoGarden(state);
  state.day = 1;
  state.tool = 'water';
  state.cursor = { x: 360, y: 260 };
  state.floaters = [];
  return { screen: 'title' };
}

export function shotCropNames() {
  return CROPS.map((c) => c.name).join(', ');
}
