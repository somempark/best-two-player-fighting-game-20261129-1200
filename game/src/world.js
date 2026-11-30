// The match engine: rounds, timer, hit resolution, projectiles, sparks,
// hitstop. Fighters own their state machines; the world owns everything
// that needs both of them at once. Pure logic, no DOM: Node can import
// this file for headless probes.
import { ARENA, FIGHTER, FIGHTER_DEFS, GROUND_Y, MOVES, ROUNDS_TO_WIN, ROUND_TIME, SPECIAL, STEP } from './config.js';
import { Fighter } from './fighters.js';

export const EVENT = {
  HIT: 1,
  BLOCK: 2,
  SPECIAL: 4,
  KO: 8,
  ROUND: 16,
  MATCH: 32,
};

const INTRO_SECONDS = 1.2;
const ROUND_END_SECONDS = 2.2;

export function createWorld(rng) {
  const world = {
    rng,
    f1: new Fighter(FIGHTER_DEFS.kira, 420, 1),
    f2: new Fighter(FIGHTER_DEFS.bram, 860, -1),
    projectiles: [],
    sparks: [],
    timer: ROUND_TIME,
    round: 1,
    phase: 'intro',
    phaseT: 0,
    hitstop: 0,
    winner: null,
    message: 'ROUND 1',
    time: 0,

    reset() {
      this.f1.rounds = 0;
      this.f2.rounds = 0;
      this.round = 1;
      this.winner = null;
      this.resetRound();
    },

    resetRound() {
      this.f1.reset(420, 1);
      this.f2.reset(860, -1);
      this.projectiles = [];
      this.sparks = [];
      this.timer = ROUND_TIME;
      this.phase = 'intro';
      this.phaseT = 0;
      this.hitstop = 0;
      this.message = `ROUND ${this.round}`;
    },

    fireSpecial(fighter) {
      const dir = fighter.facing;
      this.projectiles.push({
        x: fighter.frontX() + dir * 30,
        y: fighter.y - SPECIAL.height,
        vx: dir * SPECIAL.speed,
        owner: fighter,
        radius: SPECIAL.radius,
        damage: Math.round(SPECIAL.damage * fighter.power),
      });
      fighter.spendMeter();
    },

    addSpark(x, y, color, count) {
      for (let i = 0; i < count; i += 1) {
        const angle = this.rng.range(0, Math.PI * 2);
        const speed = this.rng.range(60, 320);
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          life: this.rng.range(0.15, 0.4),
          maxLife: 0.4,
          color,
          size: this.rng.range(2, 5),
        });
      }
    },

    resolveMelee(attacker, defender) {
      if (!attacker.attackActive() || attacker.hasHit) return 0;
      const move = MOVES[attacker.move];
      const dx = defender.x - attacker.x;
      if (Math.sign(dx) !== attacker.facing && Math.abs(dx) > 4) return 0;
      const dist = Math.abs(dx);
      const reach = move.range + FIGHTER.width / 2;
      if (dist > reach) return 0;
      // A ground move whiffs a jumping defender; a dive kick needs the
      // attacker above and the defender on the ground.
      if (attacker.move === 'dive') {
        if (defender.onGround === false || attacker.onGround) return 0;
        if (attacker.y > defender.y - 30) return 0;
      } else if (!attacker.onGround || !defender.onGround) {
        return 0;
      }
      attacker.hasHit = true;
      const blocked = defender.state === 'block' && defender.facing === -attacker.facing;
      const damage = blocked
        ? move.chip
        : Math.max(1, Math.round(move.damage * attacker.power));
      const hitX = defender.x - attacker.facing * (FIGHTER.width / 2);
      const hitY = defender.y - FIGHTER.height * 0.55;
      if (blocked) {
        defender.applyHit(damage, attacker.facing, move.knock, true);
        defender.gainMeter(2);
        this.addSpark(hitX, hitY, '#7ec8ff', 8);
        this.hitstop = Math.max(this.hitstop, 3);
        return EVENT.BLOCK;
      }
      defender.applyHit(damage, attacker.facing, move.knock, false);
      attacker.gainMeter(move.meter);
      this.addSpark(hitX, hitY, '#ffb020', 12);
      this.hitstop = Math.max(this.hitstop, move.hitstop);
      return EVENT.HIT;
    },

    resolveProjectile(p, defender) {
      const inX = Math.abs(p.x - defender.x) <= FIGHTER.width / 2 + p.radius;
      const inY = p.y >= defender.y - FIGHTER.height && p.y <= defender.y;
      if (!inX || !inY) return 0;
      const blocked = defender.state === 'block' && defender.facing === -Math.sign(p.vx);
      if (blocked) {
        defender.applyHit(SPECIAL.chip, Math.sign(p.vx), 60, true);
        this.addSpark(p.x, p.y, '#7ec8ff', 8);
        return EVENT.BLOCK;
      }
      defender.applyHit(p.damage, Math.sign(p.vx), 140, false);
      this.addSpark(p.x, p.y, '#ff7a1a', 14);
      this.hitstop = Math.max(this.hitstop, SPECIAL.hitstop);
      return EVENT.HIT;
    },

    faceEachOther() {
      for (const [self, foe] of [[this.f1, this.f2], [this.f2, this.f1]]) {
        if ((self.state === 'idle' || self.state === 'walk' || self.state === 'block') && self.onGround) {
          self.facing = foe.x >= self.x ? 1 : -1;
        }
      }
    },

    pushApart() {
      const a = this.f1;
      const b = this.f2;
      if (!a.onGround || !b.onGround) return;
      const overlap = FIGHTER.width - Math.abs(a.x - b.x);
      if (overlap <= 0) return;
      const push = overlap / 2;
      if (a.x < b.x) {
        a.x = Math.max(ARENA.left + a.width / 2, a.x - push);
        b.x = Math.min(ARENA.right - b.width / 2, b.x + push);
      } else {
        a.x = Math.min(ARENA.right - a.width / 2, a.x + push);
        b.x = Math.max(ARENA.left + b.width / 2, b.x - push);
      }
    },

    endRound(winner) {
      this.phase = 'roundEnd';
      this.phaseT = 0;
      if (winner) {
        winner.rounds += 1;
        this.message = this.timer <= 0 ? 'TIME UP' : 'K.O.!';
      } else {
        this.message = 'DRAW';
      }
      return EVENT.KO;
    },

    step(dt, in1, in2) {
      this.time += dt;
      let events = 0;
      if (this.hitstop > 0) {
        this.hitstop -= 1;
        return 0;
      }
      if (this.phase === 'intro') {
        this.phaseT += dt;
        if (this.phaseT >= INTRO_SECONDS) {
          this.phase = 'fight';
          this.phaseT = 0;
          this.message = 'FIGHT!';
          events |= EVENT.ROUND;
        }
        return events;
      }
      if (this.phase === 'roundEnd') {
        this.phaseT += dt;
        if (this.phaseT >= ROUND_END_SECONDS) {
          const champion = this.f1.rounds >= ROUNDS_TO_WIN ? this.f1 : this.f2.rounds >= ROUNDS_TO_WIN ? this.f2 : null;
          if (champion) {
            this.phase = 'matchEnd';
            this.winner = champion;
            this.message = `${champion.def.name} WINS`;
            events |= EVENT.MATCH;
          } else {
            this.round += 1;
            this.resetRound();
          }
        }
        return events;
      }
      if (this.phase === 'matchEnd') return 0;

      // Fight phase.
      this.timer -= dt;
      if (in1.special && this.f1.canSpecial()) {
        this.fireSpecial(this.f1);
        events |= EVENT.SPECIAL;
      }
      if (in2.special && this.f2.canSpecial()) {
        this.fireSpecial(this.f2);
        events |= EVENT.SPECIAL;
      }
      this.f1.update(dt, in1);
      this.f2.update(dt, in2);
      this.faceEachOther();
      this.pushApart();
      events |= this.resolveMelee(this.f1, this.f2);
      events |= this.resolveMelee(this.f2, this.f1);

      // Projectiles move, hit, and clash with each other.
      for (const p of this.projectiles) p.x += p.vx * dt;
      this.projectiles = this.projectiles.filter((p) => p.x > ARENA.left - 40 && p.x < ARENA.right + 40);
      const dead = new Set();
      for (const p of this.projectiles) {
        const defender = p.owner === this.f1 ? this.f2 : this.f1;
        if (defender.hp <= 0) continue;
        const hit = this.resolveProjectile(p, defender);
        if (hit) {
          events |= hit;
          dead.add(p);
        }
      }
      for (let i = 0; i < this.projectiles.length; i += 1) {
        for (let j = i + 1; j < this.projectiles.length; j += 1) {
          const a = this.projectiles[i];
          const b = this.projectiles[j];
          if (a.owner !== b.owner && Math.abs(a.x - b.x) < a.radius + b.radius && Math.abs(a.y - b.y) < 30) {
            dead.add(a);
            dead.add(b);
            this.addSpark((a.x + b.x) / 2, (a.y + b.y) / 2, '#ffffff', 16);
            events |= EVENT.BLOCK;
          }
        }
      }
      if (dead.size > 0) this.projectiles = this.projectiles.filter((p) => !dead.has(p));

      for (const s of this.sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 500 * dt;
        s.life -= dt;
      }
      this.sparks = this.sparks.filter((s) => s.life > 0);

      if (this.f1.hp <= 0 || this.f2.hp <= 0) {
        const winner = this.f1.hp <= 0 && this.f2.hp <= 0 ? null : this.f1.hp > 0 ? this.f1 : this.f2;
        events |= this.endRound(winner);
        return events;
      }
      if (this.timer <= 0) {
        this.timer = 0;
        const winner = this.f1.hp === this.f2.hp ? null : this.f1.hp > this.f2.hp ? this.f1 : this.f2;
        events |= this.endRound(winner);
        return events;
      }
      return events;
    },
  };
  world.reset();
  return world;
}

// A blank input (no keys): used by probes and by a fighter standing idle.
export function blankInput() {
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
}

export { STEP };
