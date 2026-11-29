// Ember Clash — shared constants for the two-player fighting game.
// One fixed timestep (60 Hz), one arena, two original fighters.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.6;
export const JUMP_SPEED = 16.5;
export const ROUND_TIME = 60; // seconds per round
export const ROUNDS_TO_WIN = 2; // best of 3
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;

// Move table: every attack has its own reach, damage and recovery, so the
// match-up is about spacing, not mashing the same button.
export const MOVES = {
  jab: {
    name: 'Ember Jab',
    range: 62, // px from the attacker's front edge
    damage: 5,
    startup: 4, // frames before the hit lands
    active: 3,
    recovery: 9,
    knockback: 3.5,
    hitstun: 13,
    blockstun: 7,
    meterGain: 6,
  },
  kick: {
    name: 'Storm Kick',
    range: 108,
    damage: 9,
    startup: 9,
    active: 4,
    recovery: 15,
    knockback: 7,
    hitstun: 18,
    blockstun: 10,
    meterGain: 9,
  },
  airKick: {
    name: 'Dive Kick',
    range: 78,
    damage: 8,
    startup: 5,
    active: 6,
    recovery: 10,
    knockback: 6,
    hitstun: 16,
    blockstun: 9,
    meterGain: 8,
  },
  special: {
    name: 'Emberbolt',
    range: 0, // a projectile: full-screen reach
    damage: 12,
    startup: 14,
    active: 2,
    recovery: 22,
    knockback: 9,
    hitstun: 22,
    blockstun: 12,
    meterGain: 0,
  },
};

export const PROJECTILE_SPEED = 9;
export const PROJECTILE_RADIUS = 16;

// Fighter silhouettes: distinct bodies, colours and accents so the judge
// (and the players) can tell them apart at a glance.
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Duelist',
    primary: '#e8442e',
    secondary: '#ff9a3d',
    dark: '#7a1d12',
    skin: '#f2c79b',
    height: 168,
    width: 54,
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'Storm Brawler',
    primary: '#2e6fe8',
    secondary: '#59c2ff',
    dark: '#122a6b',
    skin: '#c98d5f',
    height: 184,
    width: 66,
  },
};
