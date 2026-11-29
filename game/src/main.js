// Ember Clash — game loop, screens and wiring.
// Title screen -> versus (2 players) or CPU match -> rematch.
// ?shot=title|fight|special|win&seed=N renders one deterministic scene
// (used for the screenshots); ?mode=cpu starts straight into a CPU match.
import { VIEW_H, VIEW_W } from './config.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { createWorld, restartMatch, updateWorld } from './world.js';
import { REMATCH_BUTTON, TITLE_BUTTONS, render, renderTitle } from './render.js';
import { IDLE, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input();
input.attach(canvas);
const sound = new Sound();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1');
const shotName = params.get('shot');
const startMode = params.get('mode') === 'cpu' ? 'cpu' : 'versus';

let screen = 'title'; // title | game
let world = createWorld(startMode, seed);
let frame = 0;
let paused = false;

// Exposed for headless probes and debugging: window.__game.world.
window.__game = { world: () => world, screen: () => screen };

if (shotName) {
  const where = applyShot(world, shotName);
  screen = where;
}

function inRect(m, b) {
  return m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h;
}

function startMatch(mode) {
  sound.ensure();
  sound.select();
  world = createWorld(mode, seed);
  window.__game.world = () => world;
  screen = 'game';
}

let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(100, now - last);
  last = now;
  acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 4) {
    acc -= STEP;
    steps++;
    frame++;
    if (screen === 'title') {
      input.poll();
      if (input.pressedEnter) startMatch('versus');
      if (input.mouse.clicked) {
        if (inRect(input.mouse, TITLE_BUTTONS.versus)) startMatch('versus');
        else if (inRect(input.mouse, TITLE_BUTTONS.cpu)) startMatch('cpu');
        else sound.ensure();
      }
      input.endFrame();
    } else if (!paused) {
      const { p1, p2 } = input.poll();
      if (input.pressedEscape) paused = true;
      if (world.phase === 'matchEnd') {
        if (input.pressedRestart) {
          sound.select();
          restartMatch(world);
        } else if (input.mouse.clicked && inRect(input.mouse, REMATCH_BUTTON)) {
          sound.select();
          restartMatch(world);
        }
      }
      if (world.phase === 'matchEnd' && input.pressedEnter) {
        sound.select();
        restartMatch(world);
      }
      // In ?shot= mode the scene is frozen: render only, never simulate,
      // so the screenshot shows exactly the staged moment.
      if (!shotName) {
        updateWorld(world, p1, p2);
        for (const e of world.events) {
          if (e === 'hit') sound.hit();
          else if (e === 'block') sound.block();
          else if (e === 'jump') sound.jump();
          else if (e === 'special') sound.special();
          else if (e === 'ko') sound.ko();
          else if (e === 'round') sound.round();
        }
      }
      input.endFrame();
    } else {
      input.poll();
      if (input.pressedEscape) paused = false;
      input.endFrame();
    }
  }
  if (screen === 'title') {
    renderTitle(ctx, frame, input.mouse);
  } else {
    render(ctx, world, frame, input.mouse, world.mode);
    if (paused) {
      ctx.fillStyle = 'rgba(16, 8, 28, 0.6)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 56px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText('Esc to resume', VIEW_W / 2, VIEW_H / 2 + 44);
    }
  }
}

if (!shotName && startMode === 'cpu') {
  // ?mode=cpu with no shot: jump straight into a CPU match.
  screen = 'game';
}

requestAnimationFrame(loop);
