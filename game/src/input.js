// Ember Clash — keyboard + mouse input.
// Player 1 (left side): A/D move, W jump, S block, F jab, G kick, H special.
// Player 2 (right side): arrows move/jump/block, , jab, . kick, / special.
// Enter starts / confirms, R restarts a finished match, Esc pauses.
// Mouse: clicking the on-screen buttons on the title screen does the same.
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'Comma',
  kick: 'Period',
  special: 'Slash',
};

function emptyPad() {
  return {
    left: false,
    right: false,
    jump: false,
    block: false,
    jab: false,
    kick: false,
    special: false,
    // Edge-triggered presses, true for exactly one frame.
    pressedJump: false,
    pressedJab: false,
    pressedKick: false,
    pressedSpecial: false,
  };
}

export class Input {
  constructor() {
    this.keys = new Set();
    this.p1 = emptyPad();
    this.p2 = emptyPad();
    this.pressedEnter = false;
    this.pressedRestart = false;
    this.pressedEscape = false;
    this.mouse = { x: 0, y: 0, clicked: false };
    this._onKeyDown = (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Enter') this.pressedEnter = true;
      if (e.code === 'KeyR') this.pressedRestart = true;
      if (e.code === 'Escape') this.pressedEscape = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onMouse = (e) => {
      const rect = e.target.getBoundingClientRect();
      const scaleX = 1280 / rect.width;
      const scaleY = 720 / rect.height;
      this.mouse.x = (e.clientX - rect.left) * scaleX;
      this.mouse.y = (e.clientY - rect.top) * scaleY;
      this.mouse.clicked = true;
    };
  }

  attach(canvas) {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousedown', this._onMouse);
  }

  detach(canvas) {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    canvas.removeEventListener('mousedown', this._onMouse);
  }

  _fill(pad, map) {
    const was = { ...pad };
    pad.left = this.keys.has(map.left);
    pad.right = this.keys.has(map.right);
    pad.jump = this.keys.has(map.jump);
    pad.block = this.keys.has(map.block);
    pad.jab = this.keys.has(map.jab);
    pad.kick = this.keys.has(map.kick);
    pad.special = this.keys.has(map.special);
    pad.pressedJump = pad.jump && !was.jump;
    pad.pressedJab = pad.jab && !was.jab;
    pad.pressedKick = pad.kick && !was.kick;
    pad.pressedSpecial = pad.special && !was.special;
  }

  // Call once per frame: refreshes both pads and returns them.
  poll() {
    this._fill(this.p1, P1_KEYS);
    this._fill(this.p2, P2_KEYS);
    return { p1: this.p1, p2: this.p2 };
  }

  // Call at the end of the frame: one-shot flags live for one frame only.
  endFrame() {
    this.pressedEnter = false;
    this.pressedRestart = false;
    this.pressedEscape = false;
    this.mouse.clicked = false;
  }
}
