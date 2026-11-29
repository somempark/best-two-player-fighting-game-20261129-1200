// Ember Clash — the match: rounds, timer, projectiles, hitstop, particles
// and the CPU opponent. Pure logic, no DOM or canvas.
import {
  ARENA_LEFT,
  ARENA_RIGHT,
  GROUND_Y,
  MAX_METER,
  MOVES,
  PROJECTILE_RADIUS,
  PROJECTILE_SPEED,
  ROUND_TIME,
  ROUNDS_TO_WIN,
} from './config.js';
import { Fighter, rectsOverlap } from './fighters.js';
import { makeRng, range } from './random.js';

const INTRO_FRAMES = 90;
const ROUND_END_FRAMES = 110;
const P1_START_X = 420;
const P2_START_X = 860;

export function createWorld(mode, seed) {
  const rng = makeRng(seed ?? 1);
  const world = {
    mode, // 'versus' | 'cpu'
    rng,
    p1: new Fighter('kira', P1_START_X),
    p2: new Fighter('bram', P2_START_X),
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseFrame: 0,
    round: 1,
    timerFrames: ROUND_TIME * 60,
    projectiles: [],
    particles: [],
    hitstop: 0,
    shake: 0,
    banner: '',
    bannerSub: '',
    events: [], // sound cues drained by main.js each frame
    winner: null,
    roundWinner: null,
    aiTimer: 0,
    aiPlan: 'approach',
    frame: 0,
  };
  world.banner = 'ROUND 1';
  world.bannerSub = 'KIRA  vs  BRAM — best of 3';
  return world;
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 1,
      life: 0,
      maxLife: Math.floor(range(world.rng, 14, 26)),
      color,
      size: range(world.rng, 2, 5),
    });
  }
}

function startRound(world) {
  world.p1.resetForRound(P1_START_X);
  world.p2.resetForRound(P2_START_X);
  world.projectiles = [];
  world.timerFrames = ROUND_TIME * 60;
  world.phase = 'intro';
  world.phaseFrame = 0;
  world.banner = `ROUND ${world.round}`;
  world.bannerSub = world.round === 1 ? 'KIRA  vs  BRAM — best of 3' : 'First to 2 rounds takes the match';
  world.events.push('round');
}

function endRound(world, winner, reason) {
  world.phase = 'roundEnd';
  world.phaseFrame = 0;
  world.roundWinner = winner;
  world.winner = winner;
  if (winner) {
    winner.wins += 1;
    winner.state = 'win';
    winner.stateFrame = 0;
    const loser = winner === world.p1 ? world.p2 : world.p1;
    loser.state = 'ko';
    loser.stateFrame = 0;
    loser.vx = 0;
  }
  world.banner = reason === 'time' ? 'TIME UP' : 'K.O.!';
  world.bannerSub =
    winner === null
      ? 'Draw — the round is replayed'
      : `${winner.def.name} takes round ${world.round}`;
  world.events.push('ko');
  world.shake = 10;
}

function endMatch(world) {
  world.phase = 'matchEnd';
  world.phaseFrame = 0;
  world.banner = `${world.winner.def.name} WINS`;
  world.bannerSub = 'Press R or click Rematch to fight again';
}

// --- CPU opponent: a simple, readable brain. It walks in, strikes when in
// range, guards when the player winds up, and sometimes jumps in.
function cpuInput(world) {
  const me = world.p2;
  const foe = world.p1;
  const pad = {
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
  if (me.busy || me.state === 'ko') return pad;
  world.aiTimer--;
  if (world.aiTimer <= 0) {
    world.aiTimer = Math.floor(range(world.rng, 14, 30));
    const dist = Math.abs(foe.x - me.x);
    const foeAttacking = foe.state === 'attack' && foe.moveFrame < 12;
    if (foeAttacking && world.rng() < 0.55) world.aiPlan = 'block';
    else if (me.meter >= 50 && dist > 320 && world.rng() < 0.5) world.aiPlan = 'special';
    else if (dist > 130) world.aiPlan = world.rng() < 0.12 ? 'jumpIn' : 'approach';
    else world.aiPlan = world.rng() < 0.5 ? 'kick' : 'jab';
  }
  const towardFoe = foe.x > me.x;
  if (world.aiPlan === 'approach' || world.aiPlan === 'jumpIn') {
    pad.left = !towardFoe;
    pad.right = towardFoe;
    if (world.aiPlan === 'jumpIn') pad.pressedJump = me.onGround;
  } else if (world.aiPlan === 'block') {
    pad.block = true;
  } else if (world.aiPlan === 'jab') {
    pad.pressedJab = true;
  } else if (world.aiPlan === 'kick') {
    pad.pressedKick = true;
  } else if (world.aiPlan === 'special') {
    pad.pressedSpecial = true;
  }
  return pad;
}

function resolveAttack(world, attacker, defender) {
  const box = attacker.attackBox();
  if (!box || attacker.hasHit) return;
  if (!rectsOverlap(box, defender.hurtbox())) return;
  const move = MOVES[attacker.move];
  attacker.hasHit = true;
  const blocked = defender.blocking && defender.facing === -attacker.facing;
  const result = defender.takeHit(move, blocked);
  attacker.meter = Math.min(MAX_METER, attacker.meter + move.meterGain);
  const cx = (box.left + box.right) / 2;
  const cy = (box.top + box.bottom) / 2;
  if (blocked) {
    burst(world, cx, cy, '#9fd8ff', 8, 4);
    world.events.push('block');
    world.hitstop = 3;
  } else {
    burst(world, cx, cy, attacker.def.secondary, 16, 7);
    burst(world, cx, cy, '#ffffff', 6, 4);
    world.events.push('hit');
    world.hitstop = result === 'ko' ? 14 : 5;
    world.shake = result === 'ko' ? 12 : 5;
  }
}

function spawnProjectile(world, shooter) {
  world.projectiles.push({
    x: shooter.x + shooter.facing * (shooter.width / 2 + 20),
    y: shooter.y - shooter.height * 0.62,
    vx: shooter.facing * PROJECTILE_SPEED,
    owner: shooter,
    alive: true,
    trail: [],
  });
  burst(world, shooter.x + shooter.facing * 60, shooter.y - shooter.height * 0.6, shooter.def.secondary, 8, 4);
  world.events.push('special');
}

function updateProjectiles(world) {
  for (const pr of world.projectiles) {
    pr.x += pr.vx;
    pr.trail.push({ x: pr.x, y: pr.y });
    if (pr.trail.length > 8) pr.trail.shift();
    if (pr.x < ARENA_LEFT - 40 || pr.x > ARENA_RIGHT + 40) pr.alive = false;
  }
  // Projectile vs projectile: they clash and cancel in a burst of sparks.
  for (let i = 0; i < world.projectiles.length; i++) {
    for (let j = i + 1; j < world.projectiles.length; j++) {
      const a = world.projectiles[i];
      const b = world.projectiles[j];
      if (a.owner === b.owner || !a.alive || !b.alive) continue;
      if (Math.abs(a.x - b.x) < PROJECTILE_RADIUS * 2 && Math.abs(a.y - b.y) < 40) {
        a.alive = false;
        b.alive = false;
        burst(world, (a.x + b.x) / 2, a.y, '#ffd76a', 18, 6);
        world.events.push('block');
      }
    }
  }
  for (const pr of world.projectiles) {
    if (!pr.alive) continue;
    const foe = pr.owner === world.p1 ? world.p2 : world.p1;
    if (foe.state === 'ko') continue;
    const box = {
      left: pr.x - PROJECTILE_RADIUS,
      right: pr.x + PROJECTILE_RADIUS,
      top: pr.y - PROJECTILE_RADIUS,
      bottom: pr.y + PROJECTILE_RADIUS,
    };
    if (!rectsOverlap(box, foe.hurtbox())) continue;
    const move = MOVES.special;
    const blocked = foe.blocking && foe.facing === -pr.owner.facing;
    const result = foe.takeHit(move, blocked);
    burst(world, pr.x, pr.y, pr.owner.def.secondary, 14, 6);
    world.events.push(blocked ? 'block' : 'hit');
    world.hitstop = result === 'ko' ? 14 : 5;
    world.shake = result === 'ko' ? 12 : 4;
    pr.alive = false;
  }
  world.projectiles = world.projectiles.filter((p) => p.alive);
}

function updateParticles(world) {
  for (const p of world.particles) {
    p.life++;
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.15;
    if (p.y > GROUND_Y) {
      p.y = GROUND_Y;
      p.vy *= -0.4;
    }
  }
  world.particles = world.particles.filter((p) => p.life < p.maxLife);
}

// One fixed 60 Hz step. `p1pad`/`p2pad` are input pads; in CPU mode p2pad
// is ignored and the AI drives player 2.
export function updateWorld(world, p1pad, p2pad) {
  world.frame++;
  world.events = [];
  if (world.shake > 0) world.shake *= 0.85;
  if (world.shake < 0.3) world.shake = 0;

  if (world.phase === 'intro') {
    world.phaseFrame++;
    world.p1.step({ left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false, pressedJump: false, pressedJab: false, pressedKick: false, pressedSpecial: false }, world.p2);
    world.p2.step({ left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false, pressedJump: false, pressedJab: false, pressedKick: false, pressedSpecial: false }, world.p1);
    if (world.phaseFrame === Math.floor(INTRO_FRAMES / 2)) {
      world.banner = 'FIGHT!';
      world.bannerSub = '';
    }
    if (world.phaseFrame >= INTRO_FRAMES) {
      world.phase = 'fight';
      world.phaseFrame = 0;
      world.banner = '';
      world.p1.state = 'idle';
      world.p2.state = 'idle';
    }
    updateParticles(world);
    return;
  }

  if (world.phase === 'roundEnd') {
    world.phaseFrame++;
    updateParticles(world);
    if (world.phaseFrame >= ROUND_END_FRAMES) {
      if (world.roundWinner === null) {
        startRound(world); // draw: replay the same round
      } else if (world.winner.wins >= ROUNDS_TO_WIN) {
        endMatch(world);
      } else {
        world.round++;
        startRound(world);
      }
    }
    return;
  }

  if (world.phase === 'matchEnd') {
    world.phaseFrame++;
    updateParticles(world);
    return;
  }

  // phase === 'fight'
  if (world.hitstop > 0) {
    world.hitstop--;
    updateParticles(world);
    return;
  }
  world.timerFrames--;
  const p2 = world.mode === 'cpu' ? cpuInput(world) : p2pad;
  const e1 = world.p1.step(p1pad, world.p2);
  const e2 = world.p2.step(p2, world.p1);
  if (e1 === 'jump' || e2 === 'jump') world.events.push('jump');
  if (e1 === 'special') spawnProjectile(world, world.p1);
  if (e2 === 'special') spawnProjectile(world, world.p2);

  // Keep the fighters from walking through each other.
  const overlap = world.p1.width / 2 + world.p2.width / 2 - Math.abs(world.p1.x - world.p2.x);
  if (overlap > 0 && Math.abs(world.p1.y - world.p2.y) < 120) {
    const push = overlap / 2;
    if (world.p1.x < world.p2.x) {
      world.p1.x -= push;
      world.p2.x += push;
    } else {
      world.p1.x += push;
      world.p2.x -= push;
    }
  }

  resolveAttack(world, world.p1, world.p2);
  resolveAttack(world, world.p2, world.p1);
  updateProjectiles(world);
  updateParticles(world);

  const p1Dead = world.p1.hp <= 0;
  const p2Dead = world.p2.hp <= 0;
  if (p1Dead && p2Dead) endRound(world, null, 'ko');
  else if (p2Dead) endRound(world, world.p1, 'ko');
  else if (p1Dead) endRound(world, world.p2, 'ko');
  else if (world.timerFrames <= 0) {
    if (world.p1.hp === world.p2.hp) endRound(world, null, 'time');
    else endRound(world, world.p1.hp > world.p2.hp ? world.p1 : world.p2, 'time');
  }
}

export function restartMatch(world) {
  world.p1.wins = 0;
  world.p2.wins = 0;
  world.p1.meter = 0;
  world.p2.meter = 0;
  world.round = 1;
  world.winner = null;
  world.roundWinner = null;
  startRound(world);
}
