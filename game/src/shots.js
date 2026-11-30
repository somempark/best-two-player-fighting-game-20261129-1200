// The screenshot scenes behind ?shot=title|fight|special|win. Each one
// plays the real rules forward from a fresh world, so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { createBrain } from './fighters.js';
import { SCREEN_FIGHT, SCREEN_TITLE } from './render.js';

function runCpuMatch(world, maxSteps) {
  const brain1 = createBrain(world.rng);
  const brain2 = createBrain(world.rng);
  for (let i = 0; i < maxSteps; i += 1) {
    if (world.phase === 'matchEnd') break;
    world.step(STEP, brain1.decide(world.f1, world.f2), brain2.decide(world.f2, world.f1));
  }
}

// Stage `world` into the named scene and return the screen to draw over it.
export function stageShot(name, world) {
  if (name === 'title') {
    world.reset();
    return { screen: SCREEN_TITLE };
  }
  if (name === 'special') {
    // KIRA, meter full, firing the Emberbolt at a blocking BRAM.
    world.reset();
    world.f1.x = 420;
    world.f1.meter = 100;
    world.f2.x = 880;
    world.f2.state = 'block';
    world.phase = 'fight';
    world.phaseT = 0;
    world.message = '';
    world.fireSpecial(world.f1);
    for (let i = 0; i < 26; i += 1) {
      world.step(STEP, { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false }, { left: false, right: false, jump: false, block: true, jab: false, kick: false, special: false });
    }
    return { screen: SCREEN_FIGHT };
  }
  if (name === 'win') {
    // A whole CPU match, fast-forwarded to its winner.
    world.reset();
    runCpuMatch(world, 14000);
    if (world.phase !== 'matchEnd') {
      // A very defensive match can outlast the cap: finish it by hand.
      world.f2.hp = 1;
      world.phase = 'fight';
      world.timer = 60;
      const brain1 = createBrain(world.rng);
      const brain2 = createBrain(world.rng);
      for (let i = 0; i < 3000 && world.phase !== 'matchEnd'; i += 1) {
        world.step(STEP, brain1.decide(world.f1, world.f2), brain2.decide(world.f2, world.f1));
      }
    }
    return { screen: SCREEN_FIGHT };
  }
  // 'fight' (and anything else): a few seconds of CPU vs CPU, stopped
  // once the exchange is developed (at least 4 seconds in, both fighters
  // already hurt) so the frame shows a real mid-fight, not the first poke.
  world.reset();
  const brain1 = createBrain(world.rng);
  const brain2 = createBrain(world.rng);
  let steps = 0;
  for (steps = 0; steps < 600; steps += 1) {
    world.step(STEP, brain1.decide(world.f1, world.f2), brain2.decide(world.f2, world.f1));
    if (steps > 240 && world.phase === 'fight' && world.f1.hp < 100 && world.f2.hp < 100) break;
  }
  return { screen: SCREEN_FIGHT };
}
