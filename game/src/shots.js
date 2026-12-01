// Ember Isles — screenshot presets. `?shot=<name>&seed=7` stages one
// deterministic scene of the game, so the screenshots are real renders of
// the game's own code, taken again exactly the same way.
import { TILE } from './config.js';

export const SHOTS = ['title', 'day', 'night', 'build'];

export function applyShot(game, name) {
  const p = game.player;
  const campX = game.world.camp.x * TILE + TILE / 2;
  const campY = game.world.camp.y * TILE + TILE / 2;
  if (name === 'title') {
    game.state = 'title';
    p.x = campX; p.y = campY + 30;
    return;
  }
  game.state = 'playing';
  if (name === 'day') {
    // Midday, axe in hand, pack half full, a campfire warming beside the camp.
    game.timeOfDay = 0.3;
    game.isNight = false;
    p.x = campX - 60; p.y = campY + 90;
    p.facing = { x: 0.7, y: -0.7 };
    p.health = 100; p.hunger = 84;
    p.inv = { wood: 8, stone: 5, fiber: 4, berries: 6, rawMeat: 0, cookedMeat: 1, torch: 1 };
    game.structures = [{ kind: 'campfire', x: campX + 40, y: campY + 40 }];
    game.objective = 'Gather wood & stone — build a campfire before night';
    game.toasts = [{ text: 'Gathered wood +1', life: 4 }];
  } else if (name === 'night') {
    // Deep night: the fire is lit, three wolves close in, the pack is low.
    game.timeOfDay = 0.78;
    game.isNight = true;
    p.x = campX; p.y = campY + 20;
    p.facing = { x: -1, y: 0.2 };
    p.health = 72; p.hunger = 58;
    p.inv = { wood: 3, stone: 2, fiber: 1, berries: 2, rawMeat: 2, cookedMeat: 1, torch: 1 };
    game.structures = [{ kind: 'campfire', x: campX + 70, y: campY - 10 }];
    game.wolves = [
      { x: campX - 260, y: campY - 60, hp: 3, facing: { x: 1, y: 0.2 }, phase: 0.5, biteCooldown: 0 },
      { x: campX - 210, y: campY + 130, hp: 2, facing: { x: 1, y: -0.3 }, phase: 2.1, biteCooldown: 0 },
      { x: campX + 230, y: campY + 170, hp: 3, facing: { x: -1, y: -0.4 }, phase: 4.0, biteCooldown: 0 },
    ];
    game.objective = 'Night is coming — keep the fire burning, stay fed';
    game.toasts = [{ text: 'Night falls — wolves approach from the dark!', life: 4 }];
  } else if (name === 'build') {
    // Morning of day 2: a shelter, a wall and a fire — a camp that holds.
    game.day = 2;
    game.timeOfDay = 0.18;
    game.isNight = false;
    p.x = campX + 10; p.y = campY + 110;
    p.facing = { x: 0, y: -1 };
    p.health = 96; p.hunger = 91;
    p.inv = { wood: 6, stone: 4, fiber: 3, berries: 5, rawMeat: 1, cookedMeat: 3, torch: 2 };
    game.structures = [
      { kind: 'shelter', x: campX - 40, y: campY - 60 },
      { kind: 'campfire', x: campX + 50, y: campY - 20 },
      { kind: 'wall', x: campX - 110, y: campY + 40 },
      { kind: 'wall', x: campX - 110, y: campY + 90 },
    ];
    game.objective = 'Survive 3 days — the isle provides, if you work for it';
    game.toasts = [{ text: 'Shelter raised! Rest inside to heal', life: 4 }];
  }
}
