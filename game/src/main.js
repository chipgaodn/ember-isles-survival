// Ember Isles — the game itself: state, the loop, movement, gathering,
// building, hunger, the wolves, and the day/night cycle.
import { TILE, VIEW_W, VIEW_H, DAY_LENGTH, DAYLIGHT_FRACTION, PLAYER_SPEED, PLAYER_REACH, SWING_COOLDOWN, WOLF_SPEED, WOLF_DAMAGE, WOLF_HEALTH, WOLF_SPAWN_PER_NIGHT, HUNGER_DRAIN_DAY, HUNGER_DRAIN_NIGHT, HEALTH_REGEN_FIRE, HEALTH_REGEN_SHELTER, STARVE_DAMAGE, COSTS, FOOD, START_KIT } from './config.js';
import { generateWorld, walkable, nearestGatherable, gatherYield, tileAt, TERRAIN } from './world.js';
import { createInput, moveVector } from './input.js';
import { createAudio } from './audio.js';
import { drawTerrain, drawObject, drawCampfire, drawWall, drawShelter, drawPlayer, drawWolf, drawFireGlow, drawNight, drawDaySky, drawHUD, drawTitle, drawGameOver } from './render.js';
import { applyShot, SHOTS } from './shots.js';
import { mulberry32, range } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') ?? 7);
const SHOT = params.get('shot') ?? null;

export function createGame(seed) {
  const world = generateWorld(seed);
  const game = {
    seed,
    world,
    input: createInput(canvas),
    audio: createAudio(),
    state: SHOT === 'title' ? 'title' : 'playing',
    day: 1,
    timeOfDay: 0.15, // 0..1 across the day; <0.6 is daylight
    isNight: false,
    player: {
      x: world.camp.x * TILE + TILE / 2,
      y: world.camp.y * TILE + TILE / 2 + 40,
      facing: { x: 0, y: 1 },
      moving: false,
      health: 100,
      hunger: 100,
      inv: { ...START_KIT },
      swing: 0,
      swingCooldown: 0,
      hurtFlash: 0,
    },
    wolves: [],
    structures: [],
    toasts: [],
    stats: { wood: 0, wolves: 0, built: 0 },
    objective: 'Gather wood & stone — build a campfire before night',
    selected: 0,
    time: 0,
    won: false,
    over: false,
    spawnedNight: 0,
    announcedNight: false,
    rng: mulberry32(seed * 7919 + 13),
  };
  if (SHOT) applyShot(game, SHOT);
  return game;
}

function toast(game, text) {
  game.toasts.push({ text, life: 4 });
  if (game.toasts.length > 4) game.toasts.shift();
}

function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] ?? 0) >= v);
}

function pay(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

function addInv(inv, gains) {
  for (const [k, v] of Object.entries(gains)) inv[k] = (inv[k] ?? 0) + v;
}

function nearestWolf(game, x, y, radius) {
  let best = null, bestD = radius;
  for (const w of game.wolves) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bestD) { best = w; bestD = d; }
  }
  return best;
}

function swing(game) {
  const p = game.player;
  if (p.swingCooldown > 0 || game.state !== 'playing') return;
  p.swingCooldown = SWING_COOLDOWN;
  p.swing = 0.28;
  game.audio.chop();
  const tx = p.x + p.facing.x * PLAYER_REACH;
  const ty = p.y + p.facing.y * PLAYER_REACH;
  // A wolf in reach takes the hit first.
  const wolf = nearestWolf(game, tx, ty, 34);
  if (wolf) {
    wolf.hp -= 1;
    wolf.x += p.facing.x * 14; wolf.y += p.facing.y * 14;
    if (wolf.hp <= 0) {
      game.wolves = game.wolves.filter((w) => w !== wolf);
      addInv(p.inv, { rawMeat: 1 });
      game.stats.wolves += 1;
      toast(game, 'Wolf driven off! +1 raw meat — cook it at a campfire');
      game.audio.pickup();
    }
    return;
  }
  const obj = nearestGatherable(game.world, tx, ty, PLAYER_REACH + 14);
  if (obj) {
    obj.hp -= 1;
    const gains = gatherYield(obj.kind);
    addInv(p.inv, gains);
    game.stats.wood += gains.wood ?? 0;
    if (obj.hp <= 0) {
      game.world.objects = game.world.objects.filter((o) => o !== obj);
      toast(game, obj.kind === 'bush' ? 'Picked berries — press 4 to eat' : `Gathered ${Object.keys(gains).join(', ')}`);
    }
    game.audio.pickup();
  }
}

function build(game, kind) {
  const p = game.player;
  const cost = COSTS[kind];
  if (!canAfford(p.inv, cost)) {
    toast(game, `Not enough — a ${kind} needs ${Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(' + ')}`);
    return;
  }
  pay(p.inv, cost);
  const bx = p.x + p.facing.x * 44, by = p.y + p.facing.y * 44;
  game.structures.push({ kind, x: bx, y: by });
  game.stats.built += 1;
  game.audio.craft();
  if (kind === 'campfire') {
    toast(game, 'Campfire lit! Wolves keep their distance — stand close to cook meat');
    game.objective = 'Night is coming — keep the fire burning, stay fed';
  } else if (kind === 'shelter') {
    toast(game, 'Shelter raised! Rest inside to heal');
    game.objective = 'Survive 3 days — the isle provides, if you work for it';
  } else {
    toast(game, 'Wooden wall built — wolves cannot pass it');
  }
}

function eat(game, kind) {
  const p = game.player;
  if ((p.inv[kind] ?? 0) <= 0) return;
  const food = FOOD[kind];
  if (!food) return;
  p.inv[kind] -= 1;
  p.hunger = Math.min(100, p.hunger + food.hunger);
  p.health = Math.min(100, p.health + food.health);
  game.audio.eat();
  toast(game, kind === 'berries' ? 'Ate berries (+22 hunger)' : kind === 'cookedMeat' ? 'Ate cooked meat (+45 hunger, +12 health)' : 'Ate raw meat… (-6 health)');
}

function cookAtFire(game) {
  const p = game.player;
  if ((p.inv.rawMeat ?? 0) <= 0) return;
  const fire = game.structures.find((s) => s.kind === 'campfire' && Math.hypot(s.x - p.x, s.y - p.y) < 70);
  if (!fire) return;
  p.inv.rawMeat -= 1;
  p.inv.cookedMeat = (p.inv.cookedMeat ?? 0) + 1;
  game.audio.fire();
  toast(game, 'Cooked meat at the campfire (+1 cooked meat)');
}

function spawnWolves(game) {
  const p = game.player;
  for (let k = 0; k < WOLF_SPAWN_PER_NIGHT; k++) {
    const ang = game.rng() * Math.PI * 2;
    const dist = 420 + game.rng() * 160;
    const wx = p.x + Math.cos(ang) * dist;
    const wy = p.y + Math.sin(ang) * dist;
    game.wolves.push({ x: wx, y: wy, hp: WOLF_HEALTH, facing: { x: 0, y: 1 }, phase: game.rng() * 6, biteCooldown: 0 });
  }
  game.audio.wolf();
  toast(game, 'Night falls — wolves approach from the dark!');
}

function updateWolves(game, dt) {
  const p = game.player;
  const fires = game.structures.filter((s) => s.kind === 'campfire');
  for (const w of game.wolves) {
    // Wolves shy away from a lit campfire.
    const nearFire = fires.some((f) => Math.hypot(f.x - w.x, f.y - w.y) < 120);
    const dx = p.x - w.x, dy = p.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    w.facing = { x: dx / d, y: dy / d };
    if (nearFire && d < 170) {
      w.x -= (dx / d) * WOLF_SPEED * 0.7 * dt;
      w.y -= (dy / d) * WOLF_SPEED * 0.7 * dt;
    } else {
      w.x += (dx / d) * WOLF_SPEED * dt;
      w.y += (dy / d) * WOLF_SPEED * dt;
    }
    w.biteCooldown -= dt;
    if (d < 30 && w.biteCooldown <= 0) {
      p.health -= WOLF_DAMAGE;
      p.hurtFlash = 0.35;
      w.biteCooldown = 1.1;
      game.audio.hurt();
      toast(game, `A wolf bites! -${WOLF_DAMAGE} health`);
    }
  }
}

function update(game, dt) {
  const p = game.player;
  game.time += dt;
  if (game.state === 'title') return;
  if (game.state === 'over') {
    if (game.input.keys.has('r')) resetGame(game);
    return;
  }
  // Clock
  game.timeOfDay += dt / DAY_LENGTH;
  if (game.timeOfDay >= 1) {
    game.timeOfDay -= 1;
    game.day += 1;
    game.spawnedNight = 0;
    game.announcedNight = false;
    game.audio.dawn();
    toast(game, `Day ${game.day} dawns — the isle wakes`);
    if (game.day > 3) {
      game.won = true;
      game.state = 'over';
      return;
    }
  }
  const wasNight = game.isNight;
  game.isNight = game.timeOfDay >= DAYLIGHT_FRACTION;
  if (game.isNight && !wasNight) {
    spawnWolves(game);
  }
  // Movement
  const mv = moveVector(game.input);
  p.moving = mv.x !== 0 || mv.y !== 0;
  if (p.moving) {
    p.facing = { x: mv.x, y: mv.y };
    const nx = p.x + mv.x * PLAYER_SPEED * dt;
    const ny = p.y + mv.y * PLAYER_SPEED * dt;
    const inWater = tileAt(game.world, nx, ny) === TERRAIN.WATER;
    const speed = inWater ? 0.55 : 1;
    if (walkable(game.world, nx, p.y, game.structures)) p.x = p.x + mv.x * PLAYER_SPEED * speed * dt;
    if (walkable(game.world, p.x, ny, game.structures)) p.y = p.y + mv.y * PLAYER_SPEED * speed * dt;
  }
  // Swing on click
  const click = game.input.consumeClick();
  if (click && game.state === 'playing') {
    const wx = game.cam.x + click.x, wy = game.cam.y + click.y;
    const dx = wx - p.x, dy = wy - p.y;
    const d = Math.hypot(dx, dy) || 1;
    p.facing = { x: dx / d, y: dy / d };
    swing(game);
  }
  p.swingCooldown = Math.max(0, p.swingCooldown - dt);
  p.swing = Math.max(0, p.swing - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  // Hotkeys: eat, build, cook
  if (game.input.keys.has('1')) { game.selected = 0; }
  if (game.input.keys.has('4')) eat(game, 'berries');
  if (game.input.keys.has('5')) eat(game, 'rawMeat');
  if (game.input.keys.has('6')) eat(game, 'cookedMeat');
  if (game.input.keys.has('c')) { build(game, 'campfire'); game.input.keys.delete('c'); }
  if (game.input.keys.has('v')) { build(game, 'shelter'); game.input.keys.delete('v'); }
  if (game.input.keys.has('b')) { build(game, 'wall'); game.input.keys.delete('b'); }
  if (game.input.keys.has('f')) { cookAtFire(game); game.input.keys.delete('f'); }
  // Hunger and health
  p.hunger -= (game.isNight ? HUNGER_DRAIN_NIGHT : HUNGER_DRAIN_DAY) * dt;
  if (p.hunger <= 0) {
    p.hunger = 0;
    p.health -= STARVE_DAMAGE * dt;
  }
  const nearFire = game.structures.some((s) => s.kind === 'campfire' && Math.hypot(s.x - p.x, s.y - p.y) < 90);
  const inShelter = game.structures.some((s) => s.kind === 'shelter' && Math.hypot(s.x - p.x, s.y - p.y) < 34);
  if (nearFire) p.health = Math.min(100, p.health + HEALTH_REGEN_FIRE * dt);
  if (inShelter) p.health = Math.min(100, p.health + HEALTH_REGEN_SHELTER * dt);
  if (p.health <= 0) {
    p.health = 0;
    game.state = 'over';
  }
  updateWolves(game, dt);
  for (const t of game.toasts) t.life -= dt;
  game.toasts = game.toasts.filter((t) => t.life > 0);
}

function resetGame(game) {
  const fresh = createGame(game.seed);
  Object.assign(game, fresh);
  game.state = 'playing';
}

function draw(game) {
  const p = game.player;
  const cam = {
    x: Math.max(0, Math.min(64 * TILE - VIEW_W, p.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(64 * TILE - VIEW_H, p.y - VIEW_H / 2)),
  };
  game.cam = cam;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawTerrain(ctx, game.world, cam);
  // Structures under the player, objects sorted by y for depth.
  const drawables = [];
  for (const o of game.world.objects) drawables.push({ y: o.ty * TILE + 16, draw: () => drawObject(ctx, o, cam, game.time) });
  for (const s of game.structures) {
    drawables.push({
      y: s.y,
      draw: () => {
        if (s.kind === 'campfire') drawCampfire(ctx, s, cam, game.time);
        else if (s.kind === 'wall') drawWall(ctx, s, cam);
        else drawShelter(ctx, s, cam);
      },
    });
  }
  for (const w of game.wolves) drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, cam, game.time) });
  drawables.push({ y: p.y, draw: () => drawPlayer(ctx, p, cam, game.time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  // Firelight, then the night itself.
  const fires = game.structures.filter((s) => s.kind === 'campfire');
  if (fires.length) drawFireGlow(ctx, fires, cam, game.time);
  const nightAmount = game.isNight
    ? Math.min(1, (game.timeOfDay - DAYLIGHT_FRACTION) / 0.08)
    : Math.max(0, 1 - game.timeOfDay / 0.04);
  drawNight(ctx, nightAmount, game.time, game.seed);
  drawDaySky(ctx, game.timeOfDay, game.timeOfDay);
  if (game.state === 'playing' || game.state === 'over') drawHUD(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game, game.time);
  if (game.state === 'over') drawGameOver(ctx, game);
  if (p.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200,30,20,${(p.hurtFlash * 0.5).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

const game = createGame(SEED);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.state === 'title') {
    game.time += dt;
    const click = game.input.consumeClick();
    if (click) {
      game.state = 'playing';
      game.audio.unlock();
      toast(game, 'Gather wood & stone — press C to build a campfire');
    }
  } else {
    update(game, dt);
  }
  draw(game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
