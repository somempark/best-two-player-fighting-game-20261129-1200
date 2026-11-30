// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. Screens: title, mode select, fight, paused.
//
// ?seed=N fixes the random stream. ?shot=title|fight|special|win (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { STEP, ACTION } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT, blankInput } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createBrain } from './fighters.js';
import { createRenderer, SCREEN_FIGHT, SCREEN_PAUSED, SCREEN_SELECT, SCREEN_TITLE, BUTTONS } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, 'cpu');
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  const brain2 = createBrain(createRandom(seed ^ 0x9e3779b9));
  let screen = SCREEN_TITLE;
  let mode = 'cpu';
  let paused = false;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startMatch(nextMode) {
    mode = nextMode;
    world.reset();
    screen = SCREEN_FIGHT;
    paused = false;
    accumulator = 0;
    audio.sfx('select');
    announce(`Ember Clash. ${mode === 'cpu' ? 'You are KIRA, fighting the CPU as BRAM.' : 'Two players. KIRA versus BRAM.'} Round 1.`);
  }

  function toTitle() {
    screen = SCREEN_TITLE;
    paused = false;
    announce('Ember Clash. Press Enter or click to start.');
  }

  function playEvents(events) {
    if (events & EVENT.HIT) audio.sfx(world.f1.hp <= 0 || world.f2.hp <= 0 ? 'ko' : 'kick');
    if (events & EVENT.BLOCK) audio.sfx('block');
    if (events & EVENT.SPECIAL) audio.sfx('special');
    if (events & EVENT.ROUND) audio.sfx('round');
    if (events & EVENT.MATCH) audio.sfx('ko');
  }

  function step(in1, in2) {
    if (in1.jump || in2.jump) audio.sfx('jump');
    const events = world.step(STEP, in1, in2);
    playEvents(events);
    if (world.phase === 'matchEnd' && (in1.jab || in1.kick || in1.special)) {
      // Any attack key restarts the match after a win.
      startMatch(mode);
    }
  }

  // The same frame's later steps reuse the held keys only: an attack edge
  // fires once, on the frame's first step.
  function heldOnly(input) {
    return { left: input.left, right: input.right, jump: false, block: input.block, jab: false, kick: false, special: false };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Fighter inputs are captured BEFORE takeActions: takeActions clears
    // the edge set the attacks and jumps read from.
    const raw1 = input.p1();
    const raw2 = mode === 'cpu' ? brain2.decide(world.f2, world.f1) : input.p2();
    const { actions, click } = input.takeActions();
    if (actions & ACTION.CONFIRM) audio.unlock();
    if (click) audio.unlock();

    if (screen === SCREEN_TITLE) {
      if (actions & ACTION.CONFIRM || click) {
        screen = SCREEN_SELECT;
        audio.sfx('select');
      }
    } else if (screen === SCREEN_SELECT) {
      if (actions & ACTION.MODE_2P || (click && inside(click, BUTTONS.twoPlayer))) startMatch('2p');
      else if (actions & ACTION.MODE_CPU || (click && inside(click, BUTTONS.cpu))) startMatch('cpu');
      else if (actions & ACTION.PAUSE) toTitle();
    } else if (screen === SCREEN_FIGHT) {
      if (actions & ACTION.PAUSE) {
        paused = !paused;
        audio.sfx('select');
        announce(paused ? 'Paused.' : 'Playing.');
      }
      if (!paused) {
        let first = true;
        while (accumulator >= STEP) {
          step(first ? raw1 : heldOnly(raw1), first ? raw2 : heldOnly(raw2));
          first = false;
          accumulator -= STEP;
          if (screen !== SCREEN_FIGHT) break;
        }
      } else {
        accumulator = 0;
      }
      if (actions & ACTION.CONFIRM && world.phase === 'matchEnd') startMatch(mode);
    }

    renderer.draw(world, paused ? SCREEN_PAUSED : screen, mode);
    input.consumeEdges();
  }

  function inside(point, rect) {
    return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_FIGHT && !paused) {
      paused = true;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
