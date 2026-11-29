// Ember Clash — one fighter: body, health, meter, state machine and moves.
// Pure logic, no DOM or canvas: the Node probe drives this directly.
import {
  ARENA_LEFT,
  ARENA_RIGHT,
  FIGHTERS,
  GRAVITY,
  GROUND_Y,
  JUMP_SPEED,
  MAX_HP,
  MAX_METER,
  MOVES,
  SPECIAL_COST,
  WALK_SPEED,
} from './config.js';

export class Fighter {
  constructor(id, x) {
    this.def = FIGHTERS[id];
    this.id = id;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = id === 'kira' ? 1 : -1;
    this.hp = MAX_HP;
    this.meter = 0;
    this.wins = 0;
    this.state = 'intro'; // intro | idle | walk | jump | attack | hit | blockstun | block | ko | win
    this.stateFrame = 0;
    this.move = null; // key into MOVES while attacking
    this.moveFrame = 0;
    this.hasHit = false;
    this.onGround = true;
    this.walkCycle = 0;
  }

  get width() {
    return this.def.width;
  }

  get height() {
    return this.def.height;
  }

  // Hurtbox: the body the opponent's attacks must overlap.
  hurtbox() {
    return {
      left: this.x - this.width / 2,
      right: this.x + this.width / 2,
      top: this.y - this.height,
      bottom: this.y,
    };
  }

  // Hitbox of the active attack, or null when no attack is landing now.
  attackBox() {
    if (this.state !== 'attack' || !this.move) return null;
    const m = MOVES[this.move];
    if (this.moveFrame < m.startup || this.moveFrame >= m.startup + m.active) return null;
    const front = this.x + (this.facing * this.width) / 2;
    const reach = this.move === 'special' ? 0 : m.range;
    const top = this.move === 'airKick' ? this.y - this.height * 0.55 : this.y - this.height * 0.92;
    return {
      left: Math.min(front, front + this.facing * reach),
      right: Math.max(front, front + this.facing * reach),
      top,
      bottom: this.y - this.height * 0.15,
    };
  }

  get busy() {
    return ['attack', 'hit', 'blockstun', 'ko', 'intro'].includes(this.state);
  }

  get blocking() {
    return this.state === 'block';
  }

  resetForRound(x) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.hp = MAX_HP;
    this.meter = Math.min(this.meter, MAX_METER);
    this.state = 'intro';
    this.stateFrame = 0;
    this.move = null;
    this.moveFrame = 0;
    this.hasHit = false;
    this.onGround = true;
  }

  startAttack(moveKey) {
    if (moveKey === 'special' && this.meter < SPECIAL_COST) return false;
    if (moveKey === 'special') this.meter -= SPECIAL_COST;
    this.state = 'attack';
    this.stateFrame = 0;
    this.move = moveKey;
    this.moveFrame = 0;
    this.hasHit = false;
    this.vx = 0;
    return true;
  }

  takeHit(move, blocked) {
    this.lastHitMove = move;
    if (blocked) {
      this.hp = Math.max(0, this.hp - 1); // chip damage through a block
      this.state = 'blockstun';
      this.stateFrame = 0;
      this.vx = move.knockback * 0.35 * this.facing * -1;
      this.meter = Math.min(MAX_METER, this.meter + 4);
      return 'block';
    }
    this.hp = Math.max(0, this.hp - move.damage);
    this.state = 'hit';
    this.stateFrame = 0;
    this.vx = move.knockback * this.facing * -1;
    this.vy = move.knockback > 6 ? -3 : 0;
    if (this.vy !== 0) this.onGround = false;
    this.meter = Math.min(MAX_METER, this.meter + 5);
    return this.hp <= 0 ? 'ko' : 'hit';
  }

  face(opponent) {
    this.facing = opponent.x >= this.x ? 1 : -1;
  }

  // One fixed step. `input` is {left,right,jump,block,pressedJab,...}.
  // Returns an event string ('jump' | 'special' | null) for sound cues.
  step(input, opponent) {
    this.stateFrame++;
    let event = null;
    if (this.state === 'ko' || this.state === 'win' || this.state === 'intro') {
      this._physics();
      return event;
    }
    if (this.state === 'hit' || this.state === 'blockstun') {
      const m = this.lastHitMove || MOVES.jab;
      const stun = this.state === 'hit' ? m.hitstun : m.blockstun;
      if (this.stateFrame >= stun) {
        this.state = 'idle';
        this.stateFrame = 0;
        this.vx = 0;
      }
      this._physics();
      return event;
    }
    if (this.state === 'attack') {
      const m = MOVES[this.move];
      this.moveFrame++;
      if (this.move === 'special' && this.moveFrame === m.startup && !this.hasHit) {
        event = 'special'; // the projectile spawns in world.js
        this.hasHit = true;
      }
      if (this.moveFrame >= m.startup + m.active + m.recovery) {
        this.state = 'idle';
        this.stateFrame = 0;
        this.move = null;
      }
      this._physics();
      return event;
    }

    // Free state: idle / walk / jump / block.
    if (this.onGround) this.face(opponent);
    if (input.block && this.onGround) {
      this.state = 'block';
      this.vx = 0;
    } else if (input.pressedJab || input.pressedKick || input.pressedSpecial) {
      if (!this.onGround) {
        this.startAttack('airKick');
      } else if (input.pressedSpecial) {
        if (this.startAttack('special')) event = 'specialCharge';
      } else if (input.pressedKick) {
        this.startAttack('kick');
      } else {
        this.startAttack('jab');
      }
    } else if (input.pressedJump && this.onGround) {
      this.vy = -JUMP_SPEED;
      this.onGround = false;
      this.state = 'jump';
      event = 'jump';
    } else if (input.left || input.right) {
      const dir = input.left ? -1 : 1;
      // Walking backwards while facing the foe is a retreat, never a block:
      // the block button is the only guard.
      this.vx = dir * WALK_SPEED;
      this.state = 'walk';
      this.walkCycle++;
    } else {
      this.vx = 0;
      this.state = this.onGround ? 'idle' : 'jump';
    }
    this._physics();
    return event;
  }

  _physics() {
    this.x += this.vx;
    this.y += this.vy;
    if (!this.onGround) this.vy += GRAVITY;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      if (this.state === 'jump') {
        this.state = 'idle';
        this.stateFrame = 0;
      }
    }
    if (this.x < ARENA_LEFT) this.x = ARENA_LEFT;
    if (this.x > ARENA_RIGHT) this.x = ARENA_RIGHT;
  }
}

export function rectsOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
