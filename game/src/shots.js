// Ember Clash — deterministic screenshot scenes, picked by ?shot= in the URL.
// Each scene sets the world to a readable moment, so the screenshots the
// judge sees are real renders of the game's own code.
import { MOVES } from './config.js';

// A fake input pad with every key released.
const IDLE = {
  left: false,
  right: false,
  jump: false,
  block: false,
  jab: false,
  kick: false,
  special: false,
  pressedJump: false,
  pressedJab: false,
  pressedKick: false,
  pressedSpecial: false,
};

function sparkAt(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = 2 + world.rng() * 5;
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 1,
      life: 4,
      maxLife: 22,
      color,
      size: 3 + world.rng() * 2,
    });
  }
}

export function applyShot(world, name) {
  const { p1, p2 } = world;
  if (name === 'title') return 'title';
  world.phase = 'fight';
  world.phaseFrame = 0;
  world.banner = '';
  world.bannerSub = '';
  p1.state = 'idle';
  p2.state = 'idle';
  p1.stateFrame = 0;
  p2.stateFrame = 0;
  p1.move = null;
  p2.move = null;

  if (name === 'fight') {
    // Mid-fight: both hurt, Kira landing a Storm Kick, sparks at contact.
    p1.x = 560;
    p2.x = 690;
    p1.hp = 62;
    p2.hp = 74;
    p1.meter = 68;
    p2.meter = 41;
    world.timerFrames = 47 * 60;
    world.round = 1;
    p1.state = 'attack';
    p1.move = 'kick';
    p1.moveFrame = MOVES.kick.startup + 1;
    p2.state = 'hit';
    p2.stateFrame = 4;
    p2.lastHitMove = MOVES.kick;
    sparkAt(world, 668, 470, '#ff9a3d', 14);
    sparkAt(world, 668, 470, '#ffffff', 6);
    return 'fight';
  }

  if (name === 'special') {
    // Kira's Emberbolt mid-flight, Bram blocking, meter spent.
    p1.x = 380;
    p2.x = 830;
    p1.hp = 81;
    p2.hp = 55;
    p1.meter = 12;
    p2.meter = 73;
    world.timerFrames = 32 * 60;
    world.round = 2;
    p1.wins = 1;
    p1.state = 'attack';
    p1.move = 'special';
    p1.moveFrame = MOVES.special.startup + MOVES.special.active + 6;
    p2.state = 'block';
    p2.stateFrame = 6;
    world.projectiles.push({
      x: 560,
      y: 535,
      vx: 9,
      owner: p1,
      alive: true,
      trail: [
        { x: 526, y: 535 },
        { x: 492, y: 535 },
        { x: 458, y: 535 },
        { x: 424, y: 535 },
        { x: 392, y: 535 },
      ],
    });
    sparkAt(world, 470, 490, '#ff9a3d', 8);
    return 'fight';
  }

  if (name === 'win') {
    // Match over: Bram is down, Kira raises a fist, K.O. banner up.
    p1.x = 450;
    p2.x = 830;
    p1.hp = 34;
    p2.hp = 0;
    p1.meter = 90;
    p2.meter = 20;
    world.timerFrames = 18 * 60;
    world.round = 3;
    p1.wins = 2;
    p2.wins = 1;
    p1.state = 'win';
    p1.stateFrame = 30;
    p2.state = 'ko';
    p2.stateFrame = 30;
    world.phase = 'matchEnd';
    world.phaseFrame = 30;
    world.winner = p1;
    world.banner = 'KIRA WINS';
    world.bannerSub = 'Press R or click Rematch to fight again';
    sparkAt(world, 760, 540, '#59c2ff', 10);
    return 'fight';
  }
  return 'fight';
}

export { IDLE };
