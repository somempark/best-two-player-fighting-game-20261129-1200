// The fighters: a small state machine (idle, walk, jump, attack, block,
// hit, ko) plus the CPU brain that drives player two in VS CPU mode.
// Pure logic, no DOM: Node can import this file for headless probes.
import { FIGHTER, GROUND_Y, ARENA, MOVES, SPECIAL, MAX_HP, MAX_METER } from './config.js';

// Frames of hitstun by damage: light hits recover fast, heavy hits linger.
function hitstunFrames(damage) {
  return damage >= 12 ? 22 : damage >= 9 ? 16 : 11;
}

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.homeX = x;
    this.reset(x, facing);
    this.rounds = 0;
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = MAX_HP;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;
    this.moveT = 0;
    this.hasHit = false;
    this.onGround = true;
    this.walkPhase = 0;
    this.blockstun = 0;
    this.flash = 0;
  }

  get width() {
    return FIGHTER.width;
  }

  get height() {
    return FIGHTER.height;
  }

  get speed() {
    return FIGHTER.walkSpeed * this.def.speed;
  }

  get power() {
    return this.def.power;
  }

  frontX() {
    return this.x + this.facing * (this.width / 2);
  }

  canAct() {
    return this.state === 'idle' || this.state === 'walk' || this.state === 'block';
  }

  canSpecial() {
    return this.meter >= SPECIAL.cost && this.onGround && this.canAct();
  }

  spendMeter() {
    this.meter -= SPECIAL.cost;
  }

  gainMeter(amount) {
    this.meter = Math.min(MAX_METER, this.meter + amount);
  }

  // Begin a move. Jab/kick need the ground; dive kick needs the air.
  startMove(key) {
    if (key === 'dive') {
      if (this.onGround || this.state === 'attack') return false;
      this.state = 'attack';
      this.move = 'dive';
      this.moveT = 0;
      this.hasHit = false;
      this.stateT = 0;
      return true;
    }
    if (!this.onGround || !this.canAct()) return false;
    this.state = 'attack';
    this.move = key;
    this.moveT = 0;
    this.hasHit = false;
    this.stateT = 0;
    this.vx = 0;
    return true;
  }

  // Take a hit. A block still takes chip damage and a short blockstun;
  // a clean hit costs full damage, knockback and longer hitstun.
  applyHit(damage, knockDir, knock, blocked) {
    if (this.hp <= 0) return;
    this.hp = Math.max(0, this.hp - damage);
    this.flash = 4;
    if (blocked) {
      this.state = 'block';
      this.blockstun = 6;
      this.vx = knockDir * knock * 0.3;
    } else {
      this.state = 'hit';
      this.stateT = 0;
      this.hitstun = hitstunFrames(damage);
      this.vx = knockDir * knock;
      if (!this.onGround) this.vy = Math.min(this.vy, -160);
    }
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.vx = knockDir * knock * 0.6;
      this.vy = -260;
      this.onGround = false;
    }
  }

  attackActive() {
    if (this.state !== 'attack' || !this.move) return false;
    const m = MOVES[this.move];
    return this.moveT >= m.startup && this.moveT < m.startup + m.active;
  }

  attackRange() {
    return this.move ? MOVES[this.move].range : 0;
  }

  update(dt, input) {
    this.stateT += dt;
    if (this.flash > 0) this.flash -= 1;
    if (this.blockstun > 0) this.blockstun -= 1;

    if (this.state === 'ko') {
      // A knocked-out fighter tumbles to the floor and stays down.
      this.vy += FIGHTER.gravity * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vx *= 0.9;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.vx = 0;
        this.onGround = true;
      }
      return;
    }

    if (this.state === 'hit') {
      if (this.stateT * 60 >= this.hitstun) {
        this.state = 'idle';
        this.stateT = 0;
      }
    } else if (this.state === 'attack') {
      const m = MOVES[this.move];
      this.moveT += 1;
      if (this.move === 'dive') {
        this.vy += FIGHTER.gravity * dt;
        this.y += this.vy * dt;
        if (this.y >= GROUND_Y) {
          this.y = GROUND_Y;
          this.vy = 0;
          this.onGround = true;
        }
      }
      if (this.moveT >= m.startup + m.active + m.recover) {
        this.state = 'idle';
        this.move = null;
        this.stateT = 0;
      }
    } else {
      // Idle / walk / block / jump: read the input.
      const wantBlock = input.block && this.onGround && this.blockstun <= 0;
      if (this.state === 'block' && (!input.block || !this.onGround)) {
        this.state = 'idle';
        this.stateT = 0;
      }
      if (wantBlock && this.state !== 'block') {
        this.state = 'block';
        this.stateT = 0;
        this.vx = 0;
      }
      if (this.state !== 'block') {
        const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (dir !== 0 && this.onGround) {
          this.state = 'walk';
          this.vx = dir * this.speed;
          this.walkPhase += dt * 12;
        } else if (this.onGround) {
          this.state = 'idle';
          this.vx = 0;
        } else if (dir !== 0) {
          // Air steering: a jumping fighter can still drift.
          this.vx = dir * this.speed * 0.8;
        }
        if (input.jump && this.onGround) {
          this.vy = FIGHTER.jumpVel;
          this.onGround = false;
          this.state = 'jump';
          this.stateT = 0;
        }
        if (!this.onGround && (input.jab || input.kick)) this.startMove('dive');
        else if (input.jab) this.startMove('jab');
        else if (input.kick) this.startMove('kick');
      }
    }

    // Gravity and the floor, for jumps and knockback launches.
    if (!this.onGround) {
      this.vy += FIGHTER.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') {
          this.state = 'idle';
          this.stateT = 0;
        }
      }
    }
    this.x += this.vx * dt;
    if (this.state === 'hit' || this.state === 'block') this.vx *= 0.82;
    this.x = Math.max(ARENA.left + this.width / 2, Math.min(ARENA.right - this.width / 2, this.x));
  }
}

// The CPU brain: a plan (approach, block, strike, fire, jump-in) picked
// every few hundred milliseconds, then held until it expires. Deterministic
// for a given random stream, so screenshot scenes replay exactly.
export function createBrain(rng) {
  const brain = {
    plan: 'approach',
    planT: 0,
    fired: false,
    decide(self, foe) {
      const dist = Math.abs(foe.x - self.x);
      const toward = foe.x > self.x ? 1 : -1;
      const out = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
      this.planT -= 1 / 60;
      if (this.planT <= 0) {
        this.fired = false;
        const foeAttacking = foe.state === 'attack' && foe.moveT < 10;
        if (foeAttacking && dist < 170 && rng.chance(0.5)) {
          this.plan = 'block';
          this.planT = rng.range(0.25, 0.45);
        } else if (self.meter >= SPECIAL.cost && dist > 260 && rng.chance(0.6)) {
          this.plan = 'fire';
          this.planT = 0.3;
        } else if (dist > 130) {
          this.plan = rng.chance(0.12) ? 'jump-in' : 'approach';
          this.planT = rng.range(0.25, 0.6);
        } else {
          const roll = rng.next();
          this.plan = roll < 0.5 ? 'jab' : roll < 0.85 ? 'kick' : 'jump-in';
          this.planT = rng.range(0.2, 0.45);
        }
      }
      if (this.plan === 'block') {
        out.block = true;
      } else if (this.plan === 'approach') {
        if (toward > 0) out.right = true;
        else out.left = true;
      } else if (this.plan === 'fire') {
        if (!this.fired) {
          out.special = true;
          this.fired = true;
        }
      } else if (this.plan === 'jab') {
        if (!this.fired) {
          out.jab = true;
          this.fired = true;
        }
      } else if (this.plan === 'kick') {
        if (!this.fired) {
          out.kick = true;
          this.fired = true;
        }
      } else if (this.plan === 'jump-in') {
        if (!this.fired && self.onGround) {
          out.jump = true;
          this.fired = true;
        } else if (!self.onGround) {
          if (toward > 0) out.right = true;
          else out.left = true;
          if (Math.abs(foe.x - self.x) < 110 && self.y < GROUND_Y - 60) out.jab = true;
        }
      }
      return out;
    },
  };
  return brain;
}
