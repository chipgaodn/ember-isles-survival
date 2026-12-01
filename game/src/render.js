// Ember Isles — drawing. Every picture in the game is drawn here from the
// state, with canvas shapes only: terrain, trees, the survivor, the wolves,
// campfire light, the night, and the HUD.
import { TILE, VIEW_W, VIEW_H, COSTS } from './config.js';
import { TERRAIN, tileShade } from './world.js';

const GRASS_COLORS = ['#4d8a3f', '#549647', '#47853a', '#5a9c4b'];
const MEADOW_COLORS = ['#7aa844', '#82b04c', '#74a03f'];
const SAND_COLORS = ['#d9c27a', '#e0c983', '#d2b96e'];
const DIRT_COLORS = ['#8a6b46', '#93744e', '#82643f'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shadeColor(base, f) {
  // f in [-0.12, 0.12]: darken or lighten a hex colour slightly.
  const n = parseInt(base.slice(1), 16);
  const r = Math.min(255, Math.max(0, (n >> 16) + f * 255));
  const g = Math.min(255, Math.max(0, ((n >> 8) & 255) + f * 255));
  const b = Math.min(255, Math.max(0, (n & 255) + f * 255));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

export function drawTerrain(ctx, world, cam) {
  const x0 = Math.max(0, Math.floor(cam.x / TILE));
  const y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(63, Math.ceil((cam.x + VIEW_W) / TILE));
  const y1 = Math.min(63, Math.ceil((cam.y + VIEW_H) / TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const i = ty * 64 + tx;
      const t = world.tiles[i];
      const s = tileShade(world, tx, ty);
      const px = tx * TILE - cam.x, py = ty * TILE - cam.y;
      let palette;
      if (t === TERRAIN.WATER) {
        const wob = Math.sin((tx * 3 + ty * 5) * 0.7) * 0.03;
        ctx.fillStyle = shadeColor('#2f6f9e', wob);
      } else if (t === TERRAIN.SAND) {
        palette = SAND_COLORS;
        ctx.fillStyle = shadeColor(palette[Math.floor(s * palette.length) % palette.length], (s - 0.5) * 0.1);
      } else if (t === TERRAIN.DIRT) {
        palette = DIRT_COLORS;
        ctx.fillStyle = shadeColor(palette[Math.floor(s * palette.length) % palette.length], (s - 0.5) * 0.1);
      } else if (t === TERRAIN.MEADOW) {
        palette = MEADOW_COLORS;
        ctx.fillStyle = shadeColor(palette[Math.floor(s * palette.length) % palette.length], (s - 0.5) * 0.12);
      } else {
        palette = GRASS_COLORS;
        ctx.fillStyle = shadeColor(palette[Math.floor(s * palette.length) % palette.length], (s - 0.5) * 0.12);
      }
      ctx.fillRect(px, py, TILE + 1, TILE + 1);
      if (t === TERRAIN.WATER) {
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.moveTo(px + 6, py + 10 + Math.sin(tx + ty) * 2);
        ctx.lineTo(px + 22, py + 10 + Math.sin(tx + ty) * 2);
        ctx.stroke();
      }
    }
  }
}

function drawTree(ctx, x, y, kind, time) {
  const sway = Math.sin(time * 1.2 + x * 0.05) * 1.5;
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(x - 3, y - 2, 6, 14);
  if (kind === 'pine') {
    ctx.fillStyle = '#2c6b34';
    for (let k = 0; k < 3; k++) {
      const w = 26 - k * 7, yy = y - 8 - k * 12;
      ctx.beginPath();
      ctx.moveTo(x + sway, yy - 14);
      ctx.lineTo(x - w / 2 + sway, yy + 4);
      ctx.lineTo(x + w / 2 + sway, yy + 4);
      ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.fillStyle = '#3f7d33';
    ctx.beginPath(); ctx.arc(x - 9 + sway, y - 12, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 9 + sway, y - 12, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + sway, y - 20, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#57a047';
    ctx.beginPath(); ctx.arc(x - 4 + sway, y - 22, 6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRock(ctx, x, y) {
  ctx.fillStyle = '#8d8d94';
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 6); ctx.lineTo(x - 8, y - 10); ctx.lineTo(x + 6, y - 12);
  ctx.lineTo(x + 13, y - 2); ctx.lineTo(x + 8, y + 7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9a9b0';
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 10); ctx.lineTo(x + 6, y - 12); ctx.lineTo(x + 2, y - 4); ctx.lineTo(x - 6, y - 3);
  ctx.closePath(); ctx.fill();
}

function drawBush(ctx, x, y, time) {
  ctx.fillStyle = '#2f6b2a';
  ctx.beginPath(); ctx.arc(x - 7, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 7, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 7, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d6455a';
  const bob = Math.sin(time * 2 + x) * 0.5;
  for (const [dx, dy] of [[-5, -4], [4, -8], [7, 0], [-1, -10]]) {
    ctx.beginPath(); ctx.arc(x + dx, y + dy + bob, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFlowers(ctx, x, y) {
  ctx.strokeStyle = '#3f7d33';
  ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x, y - 4); ctx.stroke();
  ctx.fillStyle = '#e8b93e';
  ctx.beginPath(); ctx.arc(x, y - 6, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x - 2, y - 7, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 2, y - 7, 1.4, 0, Math.PI * 2); ctx.fill();
}

function drawGrassTuft(ctx, x, y, time) {
  const sway = Math.sin(time * 1.6 + x * 0.3) * 2;
  ctx.strokeStyle = '#6aa84f';
  ctx.lineWidth = 2;
  for (const dx of [-5, 0, 5]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y + 6);
    ctx.quadraticCurveTo(x + dx + sway, y - 4, x + dx + sway * 1.6, y - 10);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
}

export function drawObject(ctx, o, cam, time) {
  const x = o.tx * TILE + TILE / 2 - cam.x;
  const y = o.ty * TILE + TILE / 2 - cam.y;
  if (x < -40 || x > VIEW_W + 40 || y < -50 || y > VIEW_H + 40) return;
  if (o.kind === 'tree' || o.kind === 'pine') drawTree(ctx, x, y + 6, o.kind, time + o.wobble);
  else if (o.kind === 'rock') drawRock(ctx, x, y + 4);
  else if (o.kind === 'bush') drawBush(ctx, x, y + 4, time);
  else if (o.kind === 'flowers') drawFlowers(ctx, x, y + 4);
  else if (o.kind === 'grassTuft') drawGrassTuft(ctx, x, y + 4, time);
}

export function drawCampfire(ctx, s, cam, time) {
  const x = s.x - cam.x, y = s.y - cam.y;
  ctx.fillStyle = '#7d7d84';
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 13, y + Math.sin(a) * 9, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x - 8, y - 2, 16, 4);
  const flick = 0.85 + Math.sin(time * 9 + s.x) * 0.1 + Math.sin(time * 23) * 0.05;
  ctx.fillStyle = '#e86a17';
  ctx.beginPath();
  ctx.moveTo(x, y - 26 * flick);
  ctx.quadraticCurveTo(x + 9, y - 8, x, y + 2);
  ctx.quadraticCurveTo(x - 9, y - 8, x, y - 26 * flick);
  ctx.fill();
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.moveTo(x, y - 16 * flick);
  ctx.quadraticCurveTo(x + 5, y - 4, x, y + 2);
  ctx.quadraticCurveTo(x - 5, y - 4, x, y - 16 * flick);
  ctx.fill();
}

export function drawWall(ctx, s, cam) {
  const x = s.x - cam.x, y = s.y - cam.y;
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x - 16, y - 14, 32, 22);
  ctx.fillStyle = '#8f6238';
  for (let k = 0; k < 3; k++) ctx.fillRect(x - 16, y - 14 + k * 8, 32, 3);
  ctx.fillStyle = '#5e3d20';
  ctx.fillRect(x - 16, y - 16, 32, 4);
}

export function drawShelter(ctx, s, cam) {
  const x = s.x - cam.x, y = s.y - cam.y;
  ctx.fillStyle = '#6b4a2b';
  ctx.beginPath();
  ctx.moveTo(x - 30, y + 14); ctx.lineTo(x, y - 26); ctx.lineTo(x + 30, y + 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6b46';
  ctx.beginPath();
  ctx.moveTo(x - 30, y + 14); ctx.lineTo(x, y - 26); ctx.lineTo(x + 30, y + 14); ctx.lineTo(x + 24, y + 14); ctx.lineTo(x, y - 16); ctx.lineTo(x - 24, y + 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c1f12';
  ctx.fillRect(x - 8, y - 2, 16, 16);
  ctx.fillStyle = '#3f7d33';
  ctx.beginPath(); ctx.arc(x - 34, y + 10, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 34, y + 10, 7, 0, Math.PI * 2); ctx.fill();
}

export function drawPlayer(ctx, p, cam, time) {
  const x = p.x - cam.x, y = p.y - cam.y;
  const bob = p.moving ? Math.sin(time * 14) * 2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 12, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  // Legs
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - 7, y + 4 + bob, 5, 9);
  ctx.fillRect(x + 2, y + 4 - bob, 5, 9);
  // Cloak body
  ctx.fillStyle = '#b3402e';
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 8); ctx.lineTo(x - 7, y - 8); ctx.lineTo(x + 7, y - 8); ctx.lineTo(x + 9, y + 8);
  ctx.closePath(); ctx.fill();
  // Belt + pack
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(x - 8, y - 1, 16, 3);
  ctx.fillRect(x + (p.facing.x >= 0 ? -12 : 6), y - 7, 6, 9);
  // Head + straw hat
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(x, y - 13, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9b45b';
  ctx.beginPath(); ctx.ellipse(x, y - 17, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 6, y - 23, 12, 7);
  // Axe in hand when swinging
  if (p.swing > 0) {
    const a = -0.6 - p.swing * 2.2;
    ctx.save();
    ctx.translate(x + (p.facing.x >= 0 ? 10 : -10), y - 4);
    ctx.rotate(p.facing.x >= 0 ? a : -a);
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(0, -2, 16, 4);
    ctx.fillStyle = '#c8c8ce'; ctx.fillRect(13, -7, 7, 10);
    ctx.restore();
  }
}

export function drawWolf(ctx, w, cam, time) {
  const x = w.x - cam.x, y = w.y - cam.y;
  const bob = Math.sin(time * 10 + w.phase) * 1.5;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 9, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
  const dir = w.facing.x >= 0 ? 1 : -1;
  ctx.fillStyle = '#5a5a63';
  ctx.beginPath(); ctx.ellipse(x, y, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
  // Head
  ctx.beginPath(); ctx.arc(x + dir * 15, y - 4 + bob * 0.3, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + dir * 11, y - 10); ctx.lineTo(x + dir * 13, y - 18); ctx.lineTo(x + dir * 16, y - 10);
  ctx.closePath(); ctx.fill();
  // Snout + glowing eyes
  ctx.fillStyle = '#3c3c44';
  ctx.beginPath(); ctx.ellipse(x + dir * 21, y - 2, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(x + dir * 15, y - 6, 1.8, 0, Math.PI * 2); ctx.fill();
  // Tail
  ctx.strokeStyle = '#5a5a63';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - dir * 15, y - 2); ctx.lineTo(x - dir * 23, y - 8 + bob); ctx.stroke();
  ctx.lineWidth = 1;
  // Legs
  ctx.strokeStyle = '#46464e';
  ctx.lineWidth = 3;
  for (const [lx, ph] of [[-9, 0], [-3, 1], [5, 0], [11, 1]]) {
    ctx.beginPath();
    ctx.moveTo(x + lx, y + 5);
    ctx.lineTo(x + lx + Math.sin(time * 10 + ph * Math.PI) * 3, y + 11);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  // Health ticks
  if (w.hp < 3) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - 12, y - 26, 24, 4);
    ctx.fillStyle = '#e84c3d';
    ctx.fillRect(x - 11, y - 25, 22 * (w.hp / 3), 2);
  }
}

export function drawFireGlow(ctx, fires, cam, time) {
  for (const s of fires) {
    const x = s.x - cam.x, y = s.y - cam.y;
    const r = 150 + Math.sin(time * 7 + s.x) * 10;
    const g = ctx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, 'rgba(255,170,60,0.30)');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

export function drawNight(ctx, nightAmount, time, seed) {
  if (nightAmount <= 0) return;
  ctx.fillStyle = `rgba(8,12,38,${(nightAmount * 0.55).toFixed(3)})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stars, seeded so they do not twinkle between runs.
  const rng = (i) => {
    const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  ctx.fillStyle = `rgba(255,255,255,${(nightAmount * 0.9).toFixed(2)})`;
  for (let i = 0; i < 90; i++) {
    const sx = rng(i) * VIEW_W, sy = rng(i + 1000) * VIEW_H * 0.7;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.5 + i));
    ctx.globalAlpha = tw * nightAmount;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Moon
  ctx.fillStyle = `rgba(240,238,210,${(nightAmount * 0.95).toFixed(2)})`;
  ctx.beginPath(); ctx.arc(VIEW_W - 130, 90, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(200,198,175,${(nightAmount * 0.95).toFixed(2)})`;
  ctx.beginPath(); ctx.arc(VIEW_W - 140, 82, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(VIEW_W - 122, 98, 4, 0, Math.PI * 2); ctx.fill();
}

export function drawDaySky(ctx, dayFraction, timeOfDay) {
  // A warm band at dawn and dusk, drawn under the HUD.
  const dawn = Math.exp(-((timeOfDay - 0.04) ** 2) / 0.0012) + Math.exp(-((timeOfDay - 0.62) ** 2) / 0.0012);
  if (dawn > 0.05) {
    const g = ctx.createLinearGradient(0, 0, 0, 90);
    g.addColorStop(0, `rgba(255,150,80,${(0.25 * dawn).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, 90);
  }
}

// ---------------------------------------------------------------- the HUD
const ITEM_ICONS = {
  wood: '#8a5a2b', stone: '#9a9aa2', fiber: '#7fae4e', berries: '#d6455a',
  rawMeat: '#c96a5e', cookedMeat: '#a8542e', torch: '#f7c948',
};

export function drawIcon(ctx, kind, x, y, size) {
  ctx.fillStyle = ITEM_ICONS[kind] ?? '#ccc';
  if (kind === 'wood') {
    ctx.fillRect(x, y + size * 0.25, size, size * 0.5);
    ctx.fillStyle = '#c89a5e';
    ctx.beginPath(); ctx.arc(x + size, y + size / 2, size * 0.25, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'stone') {
    ctx.beginPath();
    ctx.moveTo(x + size * 0.15, y + size * 0.8); ctx.lineTo(x + size * 0.25, y + size * 0.15);
    ctx.lineTo(x + size * 0.8, y + size * 0.1); ctx.lineTo(x + size * 0.9, y + size * 0.75);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'fiber') {
    ctx.strokeStyle = '#7fae4e'; ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath(); ctx.moveTo(x + size * (0.2 + k * 0.3), y + size * 0.85);
      ctx.quadraticCurveTo(x + size * (0.3 + k * 0.3), y + size * 0.3, x + size * (0.15 + k * 0.35), y + size * 0.1);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  } else if (kind === 'berries') {
    ctx.fillStyle = '#d6455a';
    for (const [dx, dy] of [[0.3, 0.4], [0.65, 0.55], [0.45, 0.75]]) {
      ctx.beginPath(); ctx.arc(x + size * dx, y + size * dy, size * 0.16, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'rawMeat' || kind === 'cookedMeat') {
    ctx.fillStyle = kind === 'rawMeat' ? '#c96a5e' : '#a8542e';
    ctx.beginPath(); ctx.ellipse(x + size / 2, y + size / 2, size * 0.4, size * 0.28, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#efe6d8';
    ctx.beginPath(); ctx.arc(x + size * 0.82, y + size * 0.2, size * 0.14, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'torch') {
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x + size * 0.42, y + size * 0.4, size * 0.16, size * 0.5);
    ctx.fillStyle = '#f7c948';
    ctx.beginPath(); ctx.arc(x + size / 2, y + size * 0.3, size * 0.22, 0, Math.PI * 2); ctx.fill();
  }
}

function heart(ctx, x, y, size, filled, half) {
  ctx.fillStyle = filled ? '#e84c3d' : 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.35);
  ctx.bezierCurveTo(x - size * 0.55, y - size * 0.25, x - size * 0.2, y - size * 0.7, x, y - size * 0.2);
  ctx.bezierCurveTo(x + size * 0.2, y - size * 0.7, x + size * 0.55, y - size * 0.25, x, y + size * 0.35);
  ctx.fill();
  if (half) {
    ctx.fillStyle = '#e84c3d';
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.35);
    ctx.bezierCurveTo(x - size * 0.55, y - size * 0.25, x - size * 0.2, y - size * 0.7, x, y - size * 0.2);
    ctx.lineTo(x, y + size * 0.35);
    ctx.closePath(); ctx.fill();
  }
}

export function drawHUD(ctx, game) {
  const { player, day, timeOfDay, isNight } = game;
  ctx.save();
  // Top-left vitals panel
  ctx.fillStyle = 'rgba(12,20,14,0.72)';
  roundRect(ctx, 14, 12, 250, 86, 10); ctx.fill();
  // Hearts: 5 hearts, each 20 health
  for (let k = 0; k < 5; k++) {
    const v = player.health - k * 20;
    heart(ctx, 36 + k * 26, 40, 20, v >= 20, v > 0 && v < 20);
  }
  // Hunger bar
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, 26, 58, 200, 12, 6); ctx.fill();
  ctx.fillStyle = '#e8a33d';
  roundRect(ctx, 26, 58, 200 * Math.max(0, player.hunger / 100), 12, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('HUNGER', 26, 52);
  ctx.fillText(`${Math.ceil(player.hunger)}`, 228, 52);
  // Day / time dial, top-right
  ctx.fillStyle = 'rgba(12,20,14,0.72)';
  roundRect(ctx, VIEW_W - 214, 12, 200, 62, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`DAY ${day}`, VIEW_W - 198, 38);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = isNight ? '#9fb6ff' : '#ffd97a';
  ctx.fillText(isNight ? 'Night — wolves hunt' : 'Daylight — gather & build', VIEW_W - 198, 60);
  // Sun/moon arc
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.arc(VIEW_W - 40, 58, 14, Math.PI, 0); ctx.stroke();
  const ang = Math.PI + timeOfDay * Math.PI;
  ctx.fillStyle = isNight ? '#e8e6d2' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(VIEW_W - 40 + Math.cos(ang) * 14, 58 - Math.sin(ang) * 14, 5, 0, Math.PI * 2);
  ctx.fill();
  // Objective, top-center
  ctx.fillStyle = 'rgba(12,20,14,0.6)';
  const obj = game.objective;
  ctx.font = 'bold 14px sans-serif';
  const ow = ctx.measureText(obj).width + 28;
  roundRect(ctx, (VIEW_W - ow) / 2, 12, ow, 30, 8); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(obj, (VIEW_W - ow) / 2 + 14, 32);
  // Inventory hotbar, bottom-center
  const items = ['wood', 'stone', 'fiber', 'berries', 'rawMeat', 'cookedMeat'];
  const labels = { wood: 'Wood', stone: 'Stone', fiber: 'Fiber', berries: 'Berries', rawMeat: 'Raw meat', cookedMeat: 'Cooked' };
  const slotW = 86, slotH = 52, gap = 8;
  const totalW = items.length * slotW + (items.length - 1) * gap;
  let sx = (VIEW_W - totalW) / 2;
  const sy = VIEW_H - slotH - 14;
  items.forEach((kind, i) => {
    const selected = game.selected === i;
    ctx.fillStyle = selected ? 'rgba(255,210,90,0.9)' : 'rgba(12,20,14,0.72)';
    roundRect(ctx, sx, sy, slotW, slotH, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 2; roundRect(ctx, sx, sy, slotW, slotH, 8); ctx.stroke(); ctx.lineWidth = 1; }
    drawIcon(ctx, kind, sx + 8, sy + 6, 26);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`x${player.inv[kind] ?? 0}`, sx + 40, sy + 26);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#cfe3c8';
    ctx.fillText(`${i + 1} ${labels[kind]}`, sx + 8, sy + 44);
    sx += slotW + gap;
  });
  // Crafting panel, bottom-left
  const crafts = [
    { key: 'campfire', name: 'Campfire', cost: '5 wood · 3 stone', can: canAfford(player.inv, COSTS.campfire) },
    { key: 'shelter', name: 'Shelter', cost: '10 wood · 5 fiber', can: canAfford(player.inv, COSTS.shelter) },
    { key: 'wall', name: 'Wooden wall', cost: '4 wood', can: canAfford(player.inv, COSTS.wall) },
  ];
  ctx.fillStyle = 'rgba(12,20,14,0.72)';
  roundRect(ctx, 14, VIEW_H - 118, 218, 104, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('BUILD  [C] campfire  [V] shelter  [B] wall', 26, VIEW_H - 98);
  ctx.font = '12px sans-serif';
  crafts.forEach((c, i) => {
    ctx.fillStyle = c.can ? '#b8e6a0' : '#8a9a8c';
    ctx.fillText(`• ${c.name} — ${c.cost}`, 26, VIEW_H - 76 + i * 18);
  });
  // Toasts
  let ty = 120;
  for (const toast of game.toasts) {
    ctx.globalAlpha = Math.min(1, toast.life);
    ctx.fillStyle = 'rgba(12,20,14,0.8)';
    ctx.font = 'bold 14px sans-serif';
    const tw = ctx.measureText(toast.text).width + 24;
    roundRect(ctx, 14, ty, tw, 30, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(toast.text, 26, ty + 20);
    ty += 38;
  }
  ctx.globalAlpha = 1;
  // Crosshair hint near the mouse
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath(); ctx.arc(game.input.mouse.x, game.input.mouse.y, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] ?? 0) >= v);
}

export function drawTitle(ctx, game, time) {
  ctx.fillStyle = 'rgba(6,14,8,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7c948';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('EMBER ISLES', VIEW_W / 2, 220);
  ctx.fillStyle = '#fff';
  ctx.font = '28px Georgia, serif';
  ctx.fillText('A survival game — gather, build, survive the night', VIEW_W / 2, 268);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#cfe3c8';
  ctx.fillText('WASD move  ·  Click to chop, mine & gather  ·  1–6 eat & use  ·  C campfire  ·  V shelter  ·  B wall', VIEW_W / 2, 330);
  ctx.fillText('Berries feed you. Wolves hunt at night. A campfire keeps them back — and cooks the meat.', VIEW_W / 2, 360);
  const pulse = 0.65 + Math.sin(time * 3) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd25a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('— Click to begin —', VIEW_W / 2, 440);
  ctx.globalAlpha = 1;
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#9fb6a0';
  ctx.fillText('Survive 3 days. The island provides — if you work for it.', VIEW_W / 2, 500);
  ctx.textAlign = 'left';
}

export function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(10,6,6,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e84c3d';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(game.won ? 'YOU SURVIVED' : 'THE ISLE CLAIMS YOU', VIEW_W / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = '22px sans-serif';
  ctx.fillText(`Days survived: ${game.day}  ·  Wood ${game.stats.wood}  ·  Wolves driven off ${game.stats.wolves}`, VIEW_W / 2, 350);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#cfe3c8';
  ctx.fillText('Press R to play again', VIEW_W / 2, 400);
  ctx.textAlign = 'left';
}
