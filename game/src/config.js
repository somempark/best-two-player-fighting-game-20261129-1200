// Ember Clash — shared tuning: arena, fighters, moves, rounds.
// One place for every number the rest of the game reads, so a balance
// change is a one-line edit here, never a hunt through the logic.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const GROUND_Y = 620;
export const ARENA = { left: 90, right: 1190 };

export const FIGHTER = {
  width: 64,
  height: 132,
  walkSpeed: 270,
  jumpVel: -1020,
  gravity: 2600,
};

export const MAX_HP = 100;
export const MAX_METER = 100;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// Moves: reach in pixels from the attacker's front, damage in HP, and the
// frame counts that shape each move (startup / active / recover at 60 fps).
// meter is gained on a clean hit; chip is the damage a block still takes.
export const MOVES = {
  jab: { range: 62, damage: 5, startup: 4, active: 3, recover: 8, meter: 6, hitstop: 5, knock: 70, chip: 1 },
  kick: { range: 108, damage: 9, startup: 8, active: 4, recover: 16, meter: 9, hitstop: 8, knock: 170, chip: 1 },
  dive: { range: 70, damage: 7, startup: 2, active: 8, recover: 10, meter: 7, hitstop: 6, knock: 120, chip: 1 },
};

export const SPECIAL = {
  cost: 50,
  damage: 12,
  speed: 640,
  radius: 15,
  chip: 2,
  hitstop: 10,
  height: 96,
};

// Fighter identities: name, title, colours, and the small stat skew that
// makes the match-up worth learning (KIRA is quicker, BRAM hits harder).
export const FIGHTER_DEFS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Duelist',
    color: '#e8392e',
    dark: '#8f1d16',
    glow: '#ff7a1a',
    skin: '#f2c29b',
    speed: 1.06,
    power: 1.0,
    blurb: 'Fast hands, faster feet. Her jab is the quickest move in the game.',
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'Storm Brawler',
    color: '#2e7fe8',
    dark: '#173f7d',
    glow: '#7ec8ff',
    skin: '#d9a06b',
    speed: 0.94,
    power: 1.15,
    blurb: 'Slow to move, heavy to meet. His kick reaches further and hurts more.',
  },
};

// Keyboard map. P1 on the left half of the keyboard, P2 on arrows + J/K/L.
export const KEYS = {
  p1: {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    block: 'KeyS',
    jab: 'KeyF',
    kick: 'KeyG',
    special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    block: 'ArrowDown',
    jab: 'KeyJ',
    kick: 'KeyK',
    special: 'KeyL',
  },
};

export const ACTION = {
  CONFIRM: 1,
  PAUSE: 2,
  MODE_2P: 4,
  MODE_CPU: 8,
};
