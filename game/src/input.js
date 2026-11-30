// Keyboard + mouse input. Held keys drive movement and blocking; attacks,
// jumps and menu keys are edge-triggered (they fire once per press, taken
// by the loop each frame). Clicks are reported in canvas pixels for the
// menu buttons. Nothing is read before the first call: the page only starts
// listening once a game is created.
import { ACTION, KEYS } from './config.js';

const GAME_KEYS = new Set([
  ...Object.values(KEYS.p1),
  ...Object.values(KEYS.p2),
  'Enter',
  'Space',
  'Escape',
  'KeyP',
  'Digit1',
  'Digit2',
]);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let click = null;

  function onKeyDown(event) {
    if (!GAME_KEYS.has(event.code)) return;
    event.preventDefault();
    if (!held.has(event.code)) pressed.add(event.code);
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onBlur() {
    held.clear();
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  function edge(code) {
    return pressed.has(code);
  }

  function fighter(map) {
    return {
      left: held.has(map.left),
      right: held.has(map.right),
      jump: edge(map.jump),
      block: held.has(map.block),
      jab: edge(map.jab),
      kick: edge(map.kick),
      special: edge(map.special),
    };
  }

  return {
    // Menu actions since the last call; clears the edge set and the click.
    takeActions() {
      let actions = 0;
      if (pressed.has('Enter') || pressed.has('Space')) actions |= ACTION.CONFIRM;
      if (pressed.has('Escape') || pressed.has('KeyP')) actions |= ACTION.PAUSE;
      if (pressed.has('Digit1')) actions |= ACTION.MODE_2P;
      if (pressed.has('Digit2')) actions |= ACTION.MODE_CPU;
      pressed.clear();
      const taken = click;
      click = null;
      return { actions, click: taken };
    },
    // Per-frame fighter input; edges are consumed by takeActions, so the
    // loop must call takeActions once per frame before reading these.
    p1() {
      return fighter(KEYS.p1);
    },
    p2() {
      return fighter(KEYS.p2);
    },
    // The raw edge set, for a frame that reads inputs without menu actions.
    consumeEdges() {
      pressed.clear();
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
