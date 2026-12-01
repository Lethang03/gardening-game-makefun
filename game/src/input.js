// Pointer and keyboard input for Sunny Hollow Garden.
// The canvas is a fixed 1280×720 stage scaled to the window, so every
// pointer position is mapped back into stage coordinates before the game
// sees it. Clicks go to onTap, moves to onMove, keys to onKey.

import { VIEW_H, VIEW_W } from './config.js';

export function toStage(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

export function bindPointer(canvas, onTap, onMove) {
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const p = toStage(canvas, event.clientX, event.clientY);
    onTap(p.x, p.y);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toStage(canvas, event.clientX, event.clientY);
    onMove(p.x, p.y);
  });
  canvas.addEventListener('pointerleave', () => onMove(null, null));
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

export function bindKeys(onKey) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    onKey(key === ' ' ? 'space' : key);
  });
}
