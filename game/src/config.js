// Ember Isles — tuning constants. One place for every number the game
// balances on, so a reader can see the survival economy at a glance.
export const TILE = 32;
export const WORLD_W = 64;
export const WORLD_H = 64;
export const VIEW_W = 1280;
export const VIEW_H = 720;

// A day lasts 100 seconds: 60 of daylight, 40 of night.
export const DAY_LENGTH = 100;
export const DAYLIGHT_FRACTION = 0.6;

export const PLAYER_SPEED = 150; // pixels per second
export const PLAYER_REACH = 56; // pixels: how far a swing or gather reaches
export const SWING_COOLDOWN = 0.45; // seconds between swings
export const WOLF_SPEED = 95;
export const WOLF_DAMAGE = 9;
export const WOLF_HEALTH = 3; // axe hits to kill one
export const WOLF_SPAWN_PER_NIGHT = 4;

export const HUNGER_DRAIN_DAY = 0.55; // hunger points per second
export const HUNGER_DRAIN_NIGHT = 0.9;
export const HEALTH_REGEN_FIRE = 1.2; // per second near a lit campfire
export const HEALTH_REGEN_SHELTER = 2.0; // per second inside a shelter
export const STARVE_DAMAGE = 2.0; // per second at 0 hunger

// What gathering and building cost, and what eating gives back.
export const COSTS = {
  campfire: { wood: 5, stone: 3 },
  torch: { wood: 1, fiber: 1 },
  wall: { wood: 4 },
  shelter: { wood: 10, fiber: 5 },
};
export const FOOD = {
  berries: { hunger: 22, health: 4 },
  cookedMeat: { hunger: 45, health: 12 },
  rawMeat: { hunger: 12, health: -6 },
};
export const START_KIT = { wood: 2, stone: 1, fiber: 2, berries: 2, rawMeat: 0, cookedMeat: 0, torch: 0 };
