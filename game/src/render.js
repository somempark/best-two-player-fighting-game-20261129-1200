// The renderer: everything the eye sees, drawn on one canvas. Sunset
// arena, two fighters with readable poses, health and meter bars, banners
// and the title / mode-select screens. No images, no network: every pixel
// is vector-drawn here, so the game works fully offline.
import { VIEW, GROUND_Y, MAX_HP, MAX_METER, ROUND_TIME, ARENA } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';

// Mode-select buttons, in canvas pixels: main.js tests clicks against
// these, so they live here beside the code that draws them.
export const BUTTONS = {
  twoPlayer: { x: 290, y: 430, w: 320, h: 84 },
  cpu: { x: 670, y: 430, w: 320, h: 84 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Arial Black", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size / 8);
  ctx.strokeStyle = 'rgba(20,8,20,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, '#2b1055');
    sky.addColorStop(0.45, '#7597de');
    sky.addColorStop(0.62, '#ff7e5f');
    sky.addColorStop(0.78, '#feb47b');
    sky.addColorStop(1, '#3a1c4d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // Low sun with a warm halo.
    const sunX = 640;
    const sunY = 430;
    const halo = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 260);
    halo.addColorStop(0, 'rgba(255, 214, 120, 0.9)');
    halo.addColorStop(0.4, 'rgba(255, 150, 80, 0.35)');
    halo.addColorStop(1, 'rgba(255, 150, 80, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
    ctx.fillStyle = '#ffd678';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9e4f';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
    ctx.fill();

    // Drifting clouds: soft, warm, layered so they read as clouds.
    ctx.fillStyle = 'rgba(255, 228, 205, 0.28)';
    for (const [cx, cy, cw] of [[210, 120, 150], [980, 90, 190], [620, 170, 120]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + cw * 0.35, cy + 8, cw * 0.55, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx - cw * 0.4, cy + 9, cw * 0.45, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mountain ridges.
    ctx.fillStyle = '#4a2560';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(180, 420);
    ctx.lineTo(360, 540);
    ctx.lineTo(560, 430);
    ctx.lineTo(760, 550);
    ctx.lineTo(980, 410);
    ctx.lineTo(1180, 540);
    ctx.lineTo(1280, 470);
    ctx.lineTo(1280, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#33173f';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(240, 520);
    ctx.lineTo(520, 590);
    ctx.lineTo(820, 510);
    ctx.lineTo(1100, 590);
    ctx.lineTo(1280, 540);
    ctx.lineTo(1280, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Ground and the marked fighting strip.
    const ground = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW.height);
    ground.addColorStop(0, '#5c2e4a');
    ground.addColorStop(1, '#241028');
    ctx.fillStyle = ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = 'rgba(255, 214, 120, 0.25)';
    ctx.fillRect(ARENA.left, GROUND_Y, ARENA.right - ARENA.left, 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(0, GROUND_Y + 46, VIEW.width, 2);
  }

  function drawShadow(f) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 12, 52, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function limb(x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawFighter(f) {
    const def = f.def;
    const dir = f.facing;
    const bob = f.state === 'idle' ? Math.sin(f.stateT * 6) * 2 : 0;
    const hipY = f.y - 62 + bob;
    const shoulderY = f.y - 108 + bob;
    const headY = f.y - 128 + bob;
    const flash = f.flash > 0;

    drawShadow(f);
    ctx.save();
    if (f.meter >= 50) {
      ctx.shadowColor = def.glow;
      ctx.shadowBlur = 22;
    }

    if (f.state === 'ko') {
      // Lying flat on the ground, head toward the side they fell from.
      // No hit-flash here: the loser reads in their own colour.
      ctx.fillStyle = def.color;
      rr(ctx, f.x - 66, GROUND_Y - 26, 132, 24, 10);
      ctx.fill();
      ctx.fillStyle = def.skin;
      ctx.beginPath();
      ctx.arc(f.x - dir * 72, GROUND_Y - 14, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
    const lean = f.state === 'hit' ? -dir * 10 : f.state === 'attack' ? dir * 8 : 0;

    // Legs.
    const hipX = f.x + lean * 0.4;
    limb(hipX - 8, hipY, hipX - 14 + swing, f.y, '#2a1a2e', 13);
    limb(hipX + 8, hipY, hipX + 14 - swing, f.y, '#2a1a2e', 13);
    // Torso.
    ctx.fillStyle = flash ? '#ffffff' : def.color;
    rr(ctx, hipX - 24, shoulderY, 48, hipY - shoulderY + 8, 12);
    ctx.fill();
    // Belt.
    ctx.fillStyle = def.dark;
    ctx.fillRect(hipX - 24, hipY - 4, 48, 9);
    // Head + headband.
    ctx.fillStyle = flash ? '#ffffff' : def.skin;
    ctx.beginPath();
    ctx.arc(f.x + lean, headY, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.glow;
    ctx.fillRect(f.x + lean - 17, headY - 8, 34, 6);
    // Headband tails flowing behind.
    limb(f.x + lean - dir * 16, headY - 5, f.x + lean - dir * 34, headY + 2 + Math.sin(f.stateT * 9) * 3, def.glow, 4);
    limb(f.x + lean - dir * 16, headY - 1, f.x + lean - dir * 30, headY + 10, def.glow, 4);

    // Arms, by pose.
    const shoulderX = f.x + lean;
    if (f.state === 'block') {
      limb(shoulderX + dir * 6, shoulderY + 8, shoulderX + dir * 30, shoulderY - 6, def.skin, 11);
      limb(shoulderX + dir * 6, shoulderY + 8, shoulderX + dir * 26, shoulderY + 22, def.skin, 11);
      ctx.strokeStyle = def.glow;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(shoulderX + dir * 34, shoulderY + 6, 26, -Math.PI / 2.4, Math.PI / 2.4);
      ctx.stroke();
    } else if (f.state === 'attack' && f.move === 'jab') {
      limb(shoulderX, shoulderY + 10, shoulderX + dir * 58, shoulderY + 2, def.skin, 12);
      limb(shoulderX, shoulderY + 10, shoulderX - dir * 10, shoulderY + 26, def.skin, 11);
    } else if (f.state === 'attack' && f.move === 'kick') {
      limb(shoulderX, shoulderY + 10, shoulderX + dir * 16, shoulderY + 24, def.skin, 11);
      limb(hipX, hipY, hipX + dir * 62, hipY + 26, '#2a1a2e', 14);
    } else if (f.state === 'attack' && f.move === 'dive') {
      limb(shoulderX, shoulderY + 10, shoulderX + dir * 20, shoulderY + 26, def.skin, 11);
      limb(hipX, hipY, hipX + dir * 30, hipY + 34, '#2a1a2e', 14);
      limb(hipX, hipY, hipX - dir * 12, hipY + 30, '#2a1a2e', 14);
    } else {
      const armSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 8 : Math.sin(f.stateT * 3) * 2;
      limb(shoulderX, shoulderY + 10, shoulderX + dir * 14, shoulderY + 34 + armSwing, def.skin, 11);
      limb(shoulderX, shoulderY + 10, shoulderX - dir * 12, shoulderY + 32 - armSwing, def.skin, 11);
    }
    ctx.restore();

    // Ember glow under a fighter whose special is ready.
    if (f.meter >= 50 && f.state !== 'ko') {
      ctx.fillStyle = def.glow;
      ctx.font = '800 13px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('READY', f.x, f.y - 152);
    }
  }

  function drawProjectile(p) {
    const color = p.owner.def.glow;
    const trail = ctx.createLinearGradient(p.x - Math.sign(p.vx) * 110, p.y, p.x, p.y);
    trail.addColorStop(0, 'rgba(255, 122, 26, 0)');
    trail.addColorStop(1, color);
    ctx.fillStyle = trail;
    ctx.fillRect(p.x - Math.sign(p.vx) * 110, p.y - 12, 110, 24);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSparks(sparks) {
    for (const s of sparks) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function bar(x, y, w, h, frac, fill, flip) {
    ctx.fillStyle = 'rgba(10, 6, 16, 0.8)';
    rr(ctx, x, y, w, h, 6);
    ctx.fill();
    const inner = Math.max(0, Math.min(1, frac));
    if (inner > 0) {
      const fw = (w - 6) * inner;
      const fx = flip ? x + 3 + (w - 6 - fw) : x + 3;
      const grad = ctx.createLinearGradient(x, y, x + w, y);
      grad.addColorStop(0, fill);
      grad.addColorStop(1, '#ffffff');
      ctx.fillStyle = grad;
      rr(ctx, fx, y + 3, fw, h - 6, 4);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 6);
    ctx.stroke();
  }

  function drawHud(world, mode) {
    const { f1, f2 } = world;
    // Names + health.
    text(ctx, f1.def.name, 60, 34, 26, '#ffffff', 'left');
    text(ctx, f2.def.name, 1220, 34, 26, '#ffffff', 'right');
    bar(60, 52, 480, 24, f1.hp / MAX_HP, f1.def.color, false);
    bar(740, 52, 480, 24, f2.hp / MAX_HP, f2.def.color, true);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < f1.rounds ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(78 + i * 26, 94, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < f2.rounds ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(1202 - i * 26, 94, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    // Timer.
    ctx.fillStyle = 'rgba(10, 6, 16, 0.85)';
    ctx.beginPath();
    ctx.moveTo(640, 30);
    ctx.lineTo(676, 52);
    ctx.lineTo(676, 88);
    ctx.lineTo(640, 108);
    ctx.lineTo(604, 88);
    ctx.lineTo(604, 52);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, String(Math.max(0, Math.ceil(world.timer))), 640, 68, 34, '#ffd23e');
    text(ctx, `ROUND ${world.round}`, 640, 122, 15, '#ffffff');
    // Meter bars.
    bar(60, 112, 300, 12, f1.meter / MAX_METER, '#ffb020', false);
    bar(920, 112, 300, 12, f2.meter / MAX_METER, '#ffb020', true);
    text(ctx, 'METER', 60, 138, 12, '#ffd9a0', 'left', 700);
    text(ctx, 'METER', 1220, 138, 12, '#ffd9a0', 'right', 700);
    if (f1.meter >= MAX_METER) text(ctx, 'SPECIAL READY — H', 366, 118, 13, '#ffd23e', 'left', 800);
    if (f2.meter >= MAX_METER) text(ctx, 'SPECIAL READY — L', 914, 118, 13, '#ffd23e', 'right', 800);
    // Controls hint.
    const hint = mode === 'cpu'
      ? 'P1: A/D move · W jump · S block · F jab · G kick · H special — Esc pauses'
      : 'P1: A/D · W · S · F/G/H      P2: Arrows · J/K/L — Esc pauses';
    text(ctx, hint, 640, 700, 14, 'rgba(255,255,255,0.75)', 'center', 600);
  }

  function drawBanner(big, small) {
    ctx.fillStyle = 'rgba(10, 4, 18, 0.35)';
    ctx.fillRect(0, 250, VIEW.width, 150);
    text(ctx, big, 640, 310, 84, '#ffd23e');
    if (small) text(ctx, small, 640, 368, 22, '#ffffff');
  }

  function drawTitle() {
    ctx.fillStyle = 'rgba(16, 6, 28, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'EMBER CLASH', 640, 108, 96, '#ff7a1a');
    text(ctx, 'A TWO-PLAYER FIGHTING GAME', 640, 168, 24, '#ffd9a0');
    // Fighter cards.
    const cards = [
      { def: { name: 'KIRA', title: 'Ember Duelist', color: '#e8392e', glow: '#ff7a1a', blurb: 'Fast hands, faster feet. The quickest jab in the game.' }, x: 300 },
      { def: { name: 'BRAM', title: 'Storm Brawler', color: '#2e7fe8', glow: '#7ec8ff', blurb: 'Slow to move, heavy to meet. The longest, hardest kick.' }, x: 980 },
    ];
    for (const card of cards) {
      ctx.fillStyle = 'rgba(10, 6, 16, 0.72)';
      rr(ctx, card.x - 190, 210, 380, 220, 18);
      ctx.fill();
      ctx.strokeStyle = card.def.color;
      ctx.lineWidth = 3;
      ctx.stroke();
      text(ctx, card.def.name, card.x, 252, 40, card.def.color);
      text(ctx, card.def.title, card.x, 286, 17, '#ffd9a0');
      text(ctx, card.def.blurb, card.x, 330, 15, '#ffffff', 'center', 600);
      text(ctx, 'HP 100 · Best of 3 · 60s rounds', card.x, 392, 14, 'rgba(255,255,255,0.75)', 'center', 600);
    }
    text(ctx, 'VS', 640, 320, 52, '#ffd23e');
    text(ctx, 'P1  A/D move · W jump · S block · F jab · G kick · H special', 640, 480, 18, '#ffffff', 'center', 600);
    text(ctx, 'P2  Arrows move · Up jump · Down block · J jab · K kick · L special', 640, 512, 18, '#ffffff', 'center', 600);
    text(ctx, 'PRESS ENTER OR CLICK TO START', 640, 580, 24, '#ffd23e');
    text(ctx, 'Best of 3 rounds · First to 2 wins · Block to survive the Emberbolt', 640, 640, 15, 'rgba(255,255,255,0.75)', 'center', 600);
  }

  function drawSelect() {
    ctx.fillStyle = 'rgba(16, 6, 28, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'CHOOSE YOUR BATTLE', 640, 200, 54, '#ffd23e');
    text(ctx, 'KIRA vs BRAM — best of 3 rounds, 60 seconds each', 640, 256, 19, '#ffffff', 'center', 600);
    for (const [key, label, sub] of [
      ['twoPlayer', '2 PLAYERS', 'Two humans, one keyboard  [ 1 ]'],
      ['cpu', 'VS CPU', 'Fight BRAM, driven by the machine  [ 2 ]'],
    ]) {
      const b = BUTTONS[key];
      ctx.fillStyle = 'rgba(10, 6, 16, 0.85)';
      rr(ctx, b.x, b.y, b.w, b.h, 16);
      ctx.fill();
      ctx.strokeStyle = '#ff7a1a';
      ctx.lineWidth = 3;
      ctx.stroke();
      text(ctx, label, b.x + b.w / 2, b.y + 30, 30, '#ffffff');
      text(ctx, sub, b.x + b.w / 2, b.y + 62, 13, '#ffd9a0', 'center', 600);
    }
    text(ctx, 'Press 1 or 2, or click a button — Esc goes back', 640, 580, 16, 'rgba(255,255,255,0.75)', 'center', 600);
  }

  function draw(world, screen, mode) {
    drawBackground();
    if (screen === SCREEN_TITLE) {
      drawTitle();
      return;
    }
    if (screen === SCREEN_SELECT) {
      drawSelect();
      return;
    }
    for (const f of [world.f2, world.f1]) drawFighter(f);
    for (const p of world.projectiles) drawProjectile(p);
    drawSparks(world.sparks);
    drawHud(world, mode);
    if (world.phase === 'intro') {
      if (world.phaseT < 0.7) drawBanner(world.message, '');
      else drawBanner('FIGHT!', '');
    } else if (world.phase === 'roundEnd') {
      drawBanner(world.message, world.winner ? '' : 'No round scored — fight it again');
    } else if (world.phase === 'matchEnd' && world.winner) {
      drawBanner(`${world.winner.def.name} WINS`, 'Press Enter for a rematch — Esc for the title screen');
    }
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10, 4, 18, 0.6)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      drawBanner('PAUSED', 'Press Esc to resume');
    }
  }

  return { draw };
}
