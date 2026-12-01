// Seeded randomness for Sunny Hollow Garden.
// A small four-state generator (sfc32): the same seed replays the same
// weather, pests and orders, which is what makes the ?shot= scenes and
// the playtest repeatable. Anything gameplay-facing goes through it;
// cosmetic wobble (petals, sparkles) uses Math.random instead.

function hashSeed(seed) {
  let h = (seed >>> 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad);
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97);
  return (h ^ (h >>> 15)) >>> 0;
}

export function createRandom(seed) {
  let a = hashSeed(seed);
  let b = hashSeed(seed + 1013904223);
  let c = hashSeed(seed + 2026132823);
  let d = hashSeed(seed + 3030341531);
  return function random() {
    const t = (a + b + d) >>> 0;
    d = (d + 1) >>> 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) >>> 0;
    return t / 4294967296;
  };
}

export function pickWeighted(rng, entries) {
  let total = 0;
  for (const e of entries) total += e.chance;
  let roll = rng() * total;
  for (const e of entries) {
    roll -= e.chance;
    if (roll <= 0) return e;
  }
  return entries[entries.length - 1];
}

export function pickOne(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function rangeInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
