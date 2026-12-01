// Ember Isles — the island itself: terrain, trees, rocks, berry bushes,
// the pond, and everything the player can gather or build on.
import { TILE, WORLD_W, WORLD_H } from './config.js';
import { mulberry32, range, rangeInt, chance, pick } from './random.js';

// Terrain kinds. Water and deep forest block walking only where an object
// stands; the pond itself is shallow enough to wade through slowly.
export const TERRAIN = { GRASS: 0, MEADOW: 1, SAND: 2, WATER: 3, DIRT: 4 };

export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const tiles = new Uint8Array(WORLD_W * WORLD_H);
  const shade = new Float32Array(WORLD_W * WORLD_H); // per-tile tint 0..1
  // A soft radial falloff: meadow in the middle, sand at the shore.
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const d = Math.hypot(x - cx, y - cy) / (WORLD_W / 2);
      const i = y * WORLD_W + x;
      if (d > 0.92) tiles[i] = TERRAIN.WATER;
      else if (d > 0.84) tiles[i] = TERRAIN.SAND;
      else if (d < 0.35 && chance(rng, 0.35)) tiles[i] = TERRAIN.MEADOW;
      else tiles[i] = TERRAIN.GRASS;
      shade[i] = rng();
    }
  }
  // The pond: a second water body on the west side, ringed with sand.
  const pond = { x: 14, y: 30, rx: 7, ry: 5 };
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const d = ((x - pond.x) / pond.rx) ** 2 + ((y - pond.y) / pond.ry) ** 2;
      const i = y * WORLD_W + x;
      if (d < 0.55) tiles[i] = TERRAIN.WATER;
      else if (d < 0.9 && tiles[i] !== TERRAIN.WATER) tiles[i] = TERRAIN.SAND;
    }
  }
  // A dirt clearing near the middle where the survivor washed ashore.
  const camp = { x: 32, y: 32 };
  for (let y = camp.y - 3; y <= camp.y + 3; y++) {
    for (let x = camp.x - 4; x <= camp.x + 4; x++) {
      if (Math.hypot(x - camp.x, y - camp.y) < 4.2) tiles[y * WORLD_W + x] = TERRAIN.DIRT;
    }
  }

  // Scatter the things to gather. Nothing spawns on water or in the camp.
  const objects = [];
  const isClear = (x, y) =>
    tiles[y * WORLD_W + x] !== TERRAIN.WATER &&
    Math.hypot(x - camp.x, y - camp.y) > 5 &&
    !objects.some((o) => o.tx === x && o.ty === y);
  const scatter = (kind, count, minD) => {
    let placed = 0, guard = 0;
    while (placed < count && guard++ < count * 40) {
      const x = rangeInt(rng, 2, WORLD_W - 3);
      const y = rangeInt(rng, 2, WORLD_H - 3);
      if (!isClear(x, y)) continue;
      if (minD && Math.hypot(x - camp.x, y - camp.y) < minD) continue;
      objects.push({ kind, tx: x, ty: y, hp: kind === 'tree' ? 3 : kind === 'rock' ? 3 : 2, wobble: rng() * Math.PI * 2 });
      placed++;
    }
  };
  scatter('tree', 150, 0);
  scatter('pine', 70, 0);
  scatter('rock', 55, 6);
  scatter('bush', 45, 6);
  scatter('flowers', 60, 0);
  scatter('grassTuft', 120, 0);

  return { seed, tiles, shade, objects, camp, pond };
}

export function tileAt(world, x, y) {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return TERRAIN.WATER;
  return world.tiles[ty * WORLD_W + tx];
}

export function tileShade(world, tx, ty) {
  return world.shade[ty * WORLD_W + tx];
}

/** True when a point can be walked on: not water, and not inside an object. */
export function walkable(world, x, y, structures) {
  if (tileAt(world, x, y) === TERRAIN.WATER) return false;
  for (const o of world.objects) {
    if (o.kind === 'flowers' || o.kind === 'grassTuft') continue;
    const ox = o.tx * TILE + TILE / 2, oy = o.ty * TILE + TILE / 2;
    if (Math.hypot(x - ox, y - oy) < 15) return false;
  }
  for (const s of structures) {
    if (s.kind === 'wall' && Math.abs(x - s.x) < 18 && Math.abs(y - s.y) < 18) return false;
    if (s.kind === 'shelter' && Math.hypot(x - s.x, y - s.y) < 26) return false;
  }
  return true;
}

/** The nearest gatherable object within `radius` of a point, or null. */
export function nearestGatherable(world, x, y, radius) {
  let best = null, bestD = radius;
  for (const o of world.objects) {
    if (o.kind !== 'tree' && o.kind !== 'pine' && o.kind !== 'rock' && o.kind !== 'bush' && o.kind !== 'grassTuft') continue;
    const ox = o.tx * TILE + TILE / 2, oy = o.ty * TILE + TILE / 2;
    const d = Math.hypot(x - ox, y - oy);
    if (d < bestD) { best = o; bestD = d; }
  }
  return best;
}

/** What one hit on an object yields. */
export function gatherYield(kind) {
  if (kind === 'tree' || kind === 'pine') return { wood: 1 };
  if (kind === 'rock') return { stone: 1 };
  if (kind === 'bush') return { berries: 2 };
  if (kind === 'grassTuft') return { fiber: 1 };
  return {};
}

export function objectName(kind) {
  return { tree: 'Oak', pine: 'Pine', rock: 'Boulder', bush: 'Berry bush', grassTuft: 'Tall grass', flowers: 'Wildflowers' }[kind] ?? kind;
}

export { pick, range };
