export const WORLD_WIDTH = 3950;
export const VIRTUAL_HEIGHT = 540;
export const GROUND_Y = 460;
export const TILE = 42;

export const PHYSICS = {
  gravity: 1580,
  jumpVelocity: -650,
  minJumpVelocity: -290,
  moveSpeed: 295,
  accel: 2100,
  friction: 2200,
  coyoteTime: 0.11,
  jumpBuffer: 0.12,
};

// Ground segments (leaving 2 small snowy gaps for classic Mario jumping!)
export const GROUND_SEGMENTS = [
  { x: 0, w: 1080 },
  { x: 1190, w: 960 },
  { x: 2270, w: 1680 },
];

// Green snowy Mario pipes
export const PIPES = [
  { x: 440, w: 58, h: 72 },
  { x: 930, w: 58, h: 92 },
  { x: 1450, w: 58, h: 76 },
  { x: 2020, w: 58, h: 98 },
  { x: 2820, w: 58, h: 76 },
];

// Platforms & Blocks:
// kind: 'brick' | 'coin_block' | 'gift_block' | 'step'
export function createInitialBlocks() {
  return [
    // Section 1: Introductory Mario row with Gift Block #1
    { id: 'b1', x: 556, y: 326, w: TILE, h: TILE, kind: 'brick', hit: false, bumpY: 0 },
    { id: 'g1', x: 598, y: 326, w: TILE, h: TILE, kind: 'gift_block', giftIndex: 0, hit: false, bumpY: 0 },
    { id: 'b2', x: 640, y: 326, w: TILE, h: TILE, kind: 'coin_block', hit: false, bumpY: 0 },
    { id: 'b3', x: 682, y: 326, w: TILE, h: TILE, kind: 'brick', hit: false, bumpY: 0 },
    { id: 'b4', x: 760, y: 216, w: TILE, h: TILE, kind: 'coin_block', hit: false, bumpY: 0 },

    // Section 2: Mid-level elevated platform & Gift Block #2
    { id: 'b5', x: 1280, y: 344, w: TILE, h: TILE, kind: 'brick', hit: false, bumpY: 0 },
    { id: 'b6', x: 1322, y: 344, w: TILE, h: TILE, kind: 'coin_block', hit: false, bumpY: 0 },
    { id: 'b7', x: 1364, y: 344, w: TILE, h: TILE, kind: 'brick', hit: false, bumpY: 0 },

    { id: 'b8', x: 1560, y: 318, w: TILE, h: TILE, kind: 'brick', hit: false, bumpY: 0 },
    { id: 'g2', x: 1602, y: 318, w: TILE, h: TILE, kind: 'gift_block', giftIndex: 1, hit: false, bumpY: 0 },
    { id: 'b9', x: 1644, y: 318, w: TILE, h: TILE, kind: 'brick', hit: false, bumpY: 0 },
    { id: 'b10', x: 1745, y: 212, w: TILE, h: TILE, kind: 'coin_block', hit: false, bumpY: 0 },

    // Section 3: Staircase & Gift Block #3
    { id: 's1', x: 2340, y: 418, w: TILE, h: TILE, kind: 'step', hit: false, bumpY: 0 },
    { id: 's2', x: 2382, y: 376, w: TILE, h: TILE, kind: 'step', hit: false, bumpY: 0 },
    { id: 's3', x: 2382, y: 418, w: TILE, h: TILE, kind: 'step', hit: false, bumpY: 0 },

    { id: 'b11', x: 2510, y: 310, w: TILE, h: TILE, kind: 'brick', hit: false, bumpY: 0 },
    { id: 'g3', x: 2552, y: 310, w: TILE, h: TILE, kind: 'gift_block', giftIndex: 2, hit: false, bumpY: 0 },
    { id: 'b12', x: 2594, y: 310, w: TILE, h: TILE, kind: 'coin_block', hit: false, bumpY: 0 },
    { id: 'b13', x: 2636, y: 310, w: TILE, h: TILE, kind: 'brick', hit: false, bumpY: 0 },

    // Section 4: Gift Block #4 before final flagpole stretch
    { id: 'b14', x: 3020, y: 316, w: TILE, h: TILE, kind: 'brick', hit: false, bumpY: 0 },
    { id: 'g4', x: 3062, y: 316, w: TILE, h: TILE, kind: 'gift_block', giftIndex: 3, hit: false, bumpY: 0 },
    { id: 'b15', x: 3104, y: 316, w: TILE, h: TILE, kind: 'coin_block', hit: false, bumpY: 0 },
    { id: 'b16', x: 3146, y: 316, w: TILE, h: TILE, kind: 'brick', hit: false, bumpY: 0 },

    // Final Mario-style pyramid stairs before flagpole
    { id: 'f1', x: 3420, y: 418, w: TILE, h: TILE, kind: 'step', hit: false, bumpY: 0 },
    { id: 'f2', x: 3462, y: 376, w: TILE, h: TILE, kind: 'step', hit: false, bumpY: 0 },
    { id: 'f3', x: 3462, y: 418, w: TILE, h: TILE, kind: 'step', hit: false, bumpY: 0 },
    { id: 'f4', x: 3504, y: 334, w: TILE, h: TILE, kind: 'step', hit: false, bumpY: 0 },
    { id: 'f5', x: 3504, y: 376, w: TILE, h: TILE, kind: 'step', hit: false, bumpY: 0 },
    { id: 'f6', x: 3504, y: 418, w: TILE, h: TILE, kind: 'step', hit: false, bumpY: 0 },
  ];
}

export function createInitialCoins() {
  const coords = [
    [250, 415], [290, 415], [330, 415],
    [575, 278], [660, 278],
    [1110, 340], [1145, 325], [1180, 340],
    [1342, 295],
    [1622, 268],
    [1860, 415], [1900, 415],
    [2185, 330], [2225, 315], [2265, 330],
    [2530, 262], [2614, 262],
    [2740, 415], [2780, 415],
    [3040, 268], [3125, 268],
    [3250, 415], [3290, 415],
  ];
  return coords.map(([x, y], idx) => ({
    id: `c-${idx}`,
    x,
    y,
    collected: false,
  }));
}

// Goomba-style Grumpy Gingerbread / Snow-Slime enemies patrolling safe zones
export function createInitialEnemies() {
  return [
    { id: 'e1', x: 740, y: GROUND_Y - 34, w: 34, h: 34, vx: -68, minX: 520, maxX: 900, alive: true, squashTimer: 0 },
    { id: 'e2', x: 1700, y: GROUND_Y - 34, w: 34, h: 34, vx: 76, minX: 1520, maxX: 1990, alive: true, squashTimer: 0 },
    { id: 'e3', x: 2560, y: GROUND_Y - 34, w: 34, h: 34, vx: -82, minX: 2430, maxX: 2790, alive: true, squashTimer: 0 },
    { id: 'e4', x: 3120, y: GROUND_Y - 34, w: 34, h: 34, vx: 74, minX: 2910, maxX: 3370, alive: true, squashTimer: 0 },
  ];
}

export const FLAGPOLE = {
  x: 3640,
  baseY: GROUND_Y,
  height: 230,
};
