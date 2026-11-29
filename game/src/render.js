// Ember Clash — all drawing: sunset arena, vector fighters with distinct
// silhouettes, HUD (health, meter, timer, round pips), hit sparks, banners
// and the title / winner screens. Canvas 2D only, no images.
import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

export const TITLE_BUTTONS = {
  versus: { x: 390, y: 566, w: 220, h: 52 },
  cpu: { x: 670, y: 566, w: 220, h: 52 },
};
export const REMATCH_BUTTON = { x: 530, y: 500, w: 220, h: 64 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, frame) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e85d3d');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Low sun.
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 190);
  sun.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  sun.addColorStop(0.5, 'rgba(255, 170, 80, 0.55)');
  sun.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(380, 210, 520, 520);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(640, 470, 62, 0, Math.PI * 2);
  ctx.fill();
  // Distant rooftops.
  ctx.fillStyle = '#3a2150';
  ctx.beginPath();
  ctx.moveTo(0, 612);
  ctx.lineTo(0, 520);
  ctx.lineTo(90, 520);
  ctx.lineTo(130, 470);
  ctx.lineTo(180, 520);
  ctx.lineTo(300, 520);
  ctx.lineTo(300, 560);
  ctx.lineTo(420, 560);
  ctx.lineTo(470, 500);
  ctx.lineTo(520, 560);
  ctx.lineTo(760, 560);
  ctx.lineTo(810, 495);
  ctx.lineTo(860, 560);
  ctx.lineTo(980, 560);
  ctx.lineTo(1030, 505);
  ctx.lineTo(1090, 560);
  ctx.lineTo(1280, 560);
  ctx.lineTo(1280, 612);
  ctx.closePath();
  ctx.fill();
  // Stone platform.
  ctx.fillStyle = '#4a3a52';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#5d4a68';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  ctx.fillStyle = '#6b5878';
  for (let x = 20; x < VIEW_W; x += 130) ctx.fillRect(x, GROUND_Y + 34, 84, 6);
  for (let x = 80; x < VIEW_W; x += 130) ctx.fillRect(x, GROUND_Y + 66, 84, 6);
  // Lantern posts at both ends.
  for (const lx of [96, 1184]) {
    ctx.fillStyle = '#2e2138';
    ctx.fillRect(lx - 5, GROUND_Y - 150, 10, 150);
    ctx.fillStyle = '#ff5a3c';
    rr(ctx, lx - 24, GROUND_Y - 196, 48, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    rr(ctx, lx - 14, GROUND_Y - 186, 28, 32, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 180, 90, 0.25)';
    ctx.beginPath();
    ctx.arc(lx, GROUND_Y - 170, 46 + Math.sin(frame / 22) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Drifting embers, deterministic from the frame number.
  for (let i = 0; i < 26; i++) {
    const x = (i * 97 + Math.sin(frame / 90 + i) * 22 + 1280) % 1280;
    const y = GROUND_Y - ((frame * 0.35 + i * 53) % 560);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 150, 60, 0.8)' : 'rgba(255, 210, 120, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y, i % 3 === 0 ? 3 : 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Draw one fighter at (x, y = feet). The canvas is pre-transformed so the
// fighter faces right; `facing` flips it. Poses read from fighter.state.
function drawFighter(ctx, f, frame) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(frame / 18 + (f.id === 'kira' ? 0 : 2)) * 2 : 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  if (f.state === 'ko') {
    ctx.rotate(f.facing * -Math.PI * 0.5 * 0.9);
    ctx.translate(0, -14);
  } else {
    ctx.scale(f.facing, 1);
  }
  const lean = f.state === 'hit' ? -0.18 : f.state === 'walk' ? 0.08 : 0;
  ctx.rotate(lean);
  const h = f.height;
  const s = h / 168; // scale to Kira's height
  ctx.scale(s, s);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(20, 10, 20, 0.85)';
  ctx.lineJoin = 'round';

  const legSwing = f.state === 'walk' ? Math.sin(f.walkCycle / 6) * 14 : 0;
  const crouch = f.state === 'block' ? 14 : 0;
  const hipY = -86 + crouch;
  const headY = -146 + crouch;

  // Back leg + front leg (dark trousers, boots).
  ctx.fillStyle = d.dark;
  ctx.strokeStyle = 'rgba(20, 10, 20, 0.85)';
  ctx.beginPath();
  ctx.moveTo(-6, hipY);
  ctx.lineTo(-16 - legSwing, -6);
  ctx.lineTo(-4 - legSwing, -6);
  ctx.lineTo(4, hipY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, hipY);
  ctx.lineTo(18 + legSwing, -6);
  ctx.lineTo(6 + legSwing, -6);
  ctx.lineTo(-2, hipY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Kira's scarf flows behind; Bram's shoulder pads sit on top.
  if (f.id === 'kira') {
    ctx.fillStyle = d.secondary;
    const wave = Math.sin(frame / 10) * 8;
    ctx.beginPath();
    ctx.moveTo(-8, headY + 16);
    ctx.quadraticCurveTo(-52, headY + 8 + wave, -78, headY + 26 + wave);
    ctx.quadraticCurveTo(-48, headY + 30, -10, headY + 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Torso.
  ctx.fillStyle = d.primary;
  rr(ctx, -24, hipY - 52, 48, 56, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = d.dark;
  ctx.fillRect(-24, hipY - 10, 48, 8);
  ctx.fillStyle = d.secondary;
  ctx.fillRect(-4, hipY - 10, 8, 8);

  // Head + hair.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(6, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (f.id === 'kira') {
    ctx.fillStyle = '#2b1210';
    ctx.beginPath();
    ctx.arc(4, headY - 6, 17, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); // ponytail
    ctx.moveTo(-10, headY - 12);
    ctx.quadraticCurveTo(-34, headY - 30, -26, headY + 2 + Math.sin(frame / 12) * 5);
    ctx.quadraticCurveTo(-18, headY - 8, -8, headY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.secondary; // headband
    ctx.fillRect(-11, headY - 12, 34, 5);
  } else {
    ctx.fillStyle = '#1c2733';
    ctx.beginPath(); // mohawk
    ctx.moveTo(-8, headY - 12);
    ctx.quadraticCurveTo(6, headY - 44, 20, headY - 12);
    ctx.quadraticCurveTo(6, headY - 26, -8, headY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.secondary;
    ctx.fillRect(-11, headY - 12, 34, 5);
  }
  // Eye.
  ctx.fillStyle = '#14100e';
  ctx.beginPath();
  ctx.arc(14, headY - 2, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Arms depend on the pose.
  const armY = hipY - 44;
  ctx.strokeStyle = d.skin;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  if (f.state === 'attack' && f.move === 'jab') {
    ctx.beginPath(); // extended punch
    ctx.moveTo(10, armY);
    ctx.lineTo(58, armY - 2);
    ctx.stroke();
    ctx.fillStyle = d.primary;
    ctx.beginPath();
    ctx.arc(60, armY - 2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); // rear guard
    ctx.moveTo(-6, armY);
    ctx.lineTo(-2, armY + 16);
    ctx.stroke();
  } else if (f.state === 'attack' && f.move === 'kick') {
    ctx.beginPath(); // guard arms
    ctx.moveTo(8, armY);
    ctx.lineTo(20, armY + 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, armY);
    ctx.lineTo(2, armY + 18);
    ctx.stroke();
    // Extended leg (drawn after torso, see below).
  } else if (f.state === 'attack' && (f.move === 'airKick' || f.move === 'special')) {
    ctx.beginPath(); // both arms forward, channelling
    ctx.moveTo(8, armY);
    ctx.lineTo(46, armY - 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, armY + 8);
    ctx.lineTo(44, armY + 10);
    ctx.stroke();
  } else if (f.state === 'block' || f.state === 'blockstun') {
    ctx.strokeStyle = d.primary;
    ctx.beginPath(); // crossed guard
    ctx.moveTo(6, armY);
    ctx.lineTo(30, armY - 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, armY + 10);
    ctx.lineTo(28, armY - 6);
    ctx.stroke();
  } else if (f.state === 'win') {
    ctx.beginPath(); // raised fist
    ctx.moveTo(8, armY);
    ctx.lineTo(16, armY - 44);
    ctx.stroke();
    ctx.fillStyle = d.primary;
    ctx.beginPath();
    ctx.arc(17, armY - 48, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, armY);
    ctx.lineTo(2, armY + 18);
    ctx.stroke();
  } else {
    ctx.beginPath(); // idle guard
    ctx.moveTo(6, armY);
    ctx.lineTo(24, armY + 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, armY + 4);
    ctx.lineTo(16, armY + 18);
    ctx.stroke();
  }

  // Extended kick leg (drawn last so it reads over the torso).
  if (f.state === 'attack' && (f.move === 'kick' || f.move === 'airKick')) {
    ctx.fillStyle = d.dark;
    ctx.strokeStyle = 'rgba(20, 10, 20, 0.85)';
    ctx.lineWidth = 4;
    const reach = f.move === 'kick' ? 104 : 76;
    const legY = f.move === 'kick' ? -34 : -18;
    ctx.beginPath();
    ctx.moveTo(6, hipY - 6);
    ctx.lineTo(reach, legY);
    ctx.lineTo(reach, legY + 14);
    ctx.lineTo(6, hipY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = d.secondary; // boot flash
    ctx.fillRect(reach - 12, legY - 2, 16, 18);
  }
  ctx.restore();
}

function drawHealthBar(ctx, x, y, w, align, hp, displayHp, color, name, wins) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 16, 0.85)';
  rr(ctx, x - 4, y - 4, w + 8, 34, 6);
  ctx.fill();
  // Trailing white damage, then the live red/green fill.
  const frac = Math.max(0, hp / 100);
  const dfrac = Math.max(0, displayHp / 100);
  ctx.fillStyle = '#f5f0e6';
  if (align === 'left') ctx.fillRect(x, y, w * dfrac, 26);
  else ctx.fillRect(x + w * (1 - dfrac), y, w * dfrac, 26);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd76a');
  ctx.fillStyle = grad;
  if (align === 'left') ctx.fillRect(x, y, w * frac, 26);
  else ctx.fillRect(x + w * (1 - frac), y, w * frac, 26);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, 26, 4);
  ctx.stroke();
  // Name + round pips.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = align === 'left' ? 'left' : 'right';
  ctx.fillText(name, align === 'left' ? x : x + w, y + 56);
  for (let i = 0; i < 2; i++) {
    const px = align === 'left' ? x + 130 + i * 28 : x + w - 130 - i * 28;
    ctx.beginPath();
    ctx.arc(px, y + 48, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? '#ffd76a' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.stroke();
  }
  ctx.restore();
}

function drawMeter(ctx, x, y, w, align, meter, label) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 16, 0.85)';
  rr(ctx, x - 3, y - 3, w + 6, 18, 5);
  ctx.fill();
  const frac = meter / 100;
  ctx.fillStyle = meter >= 50 ? '#59c2ff' : '#3d7ea6';
  if (align === 'left') ctx.fillRect(x, y, w * frac, 12);
  else ctx.fillRect(x + w * (1 - frac), y, w * frac, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = align === 'left' ? 'left' : 'right';
  ctx.fillText(label, align === 'left' ? x : x + w, y + 32);
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = 1 - p.life / p.maxLife;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
    ctx.fill();
    // Spark cross.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x - p.size * 2, p.y);
    ctx.lineTo(p.x + p.size * 2, p.y);
    ctx.moveTo(p.x, p.y - p.size * 2);
    ctx.lineTo(p.x, p.y + p.size * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawProjectiles(ctx, projectiles, frame) {
  for (const pr of projectiles) {
    const c = pr.owner.def.secondary;
    for (let i = 0; i < pr.trail.length; i++) {
      const t = pr.trail[i];
      ctx.globalAlpha = (i / pr.trail.length) * 0.4;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, 48);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.35, c);
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 48 + Math.sin(frame / 4) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBanner(ctx, text, sub, frame) {
  if (!text) return;
  const pop = Math.min(1, frame / 12);
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(0.7 + pop * 0.3, 0.7 + pop * 0.3);
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20, 8, 16, 0.9)';
  ctx.strokeText(text, 0, 0);
  const grad = ctx.createLinearGradient(0, -70, 0, 20);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 0, 52);
  }
  ctx.restore();
}

function drawTitle(ctx, frame, mouse) {
  ctx.fillStyle = 'rgba(16, 8, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20, 8, 16, 0.95)';
  ctx.strokeText('EMBER CLASH', 640, 150);
  const grad = ctx.createLinearGradient(0, 70, 0, 160);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 150);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A two-player fighting game — best of 3 rounds', 640, 196);

  // Fighter cards.
  for (const [i, f] of [
    [0, { id: 'kira', name: 'KIRA', title: 'Ember Duelist', primary: '#e8442e' }],
    [1, { id: 'bram', name: 'BRAM', title: 'Storm Brawler', primary: '#2e6fe8' }],
  ]) {
    const cx = i === 0 ? 420 : 860;
    ctx.fillStyle = 'rgba(24, 12, 36, 0.8)';
    rr(ctx, cx - 150, 225, 300, 225, 14);
    ctx.fill();
    ctx.strokeStyle = f.primary;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Portrait: draw the fighter small, standing on the card.
    ctx.save();
    ctx.translate(cx, 440);
    ctx.scale(0.75, 0.75);
    drawFighter(ctx, { def: { ...f, secondary: f.primary === '#e8442e' ? '#ff9a3d' : '#59c2ff', dark: '#222', skin: f.id === 'kira' ? '#f2c79b' : '#c98d5f', height: 168, width: 54 }, id: f.id, x: 0, y: 0, facing: i === 0 ? 1 : -1, state: 'idle', walkCycle: 0, move: null }, frame);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText(f.name, cx, 262);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = f.primary === '#e8442e' ? '#ffb08a' : '#9fd0ff';
    ctx.fillText(f.title, cx, 290);
  }

  // Controls.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G kick · H Emberbolt', 640, 478);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , jab · . kick · / Emberbolt', 640, 504);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Jab is quick and short · Kick reaches further · Emberbolt flies full-screen and costs 50 meter', 640, 530);
  ctx.fillText('Block with S / ↓ — a blocked hit only chips 1 HP. First to 2 rounds wins.', 640, 552);

  // Buttons.
  for (const [key, b] of Object.entries(TITLE_BUTTONS)) {
    const hover = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
    ctx.fillStyle = hover ? '#ff5a3c' : 'rgba(10, 6, 16, 0.85)';
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(key === 'versus' ? '2 PLAYERS' : 'VS CPU', b.x + b.w / 2, b.y + 36);
  }
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('or press Enter for 2 players', 640, 644);
}

function drawMatchEnd(ctx, world, mouse) {
  ctx.fillStyle = 'rgba(16, 8, 28, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawBanner(ctx, world.banner, world.bannerSub, world.phaseFrame);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`Rounds: KIRA ${world.p1.wins} — ${world.p2.wins} BRAM`, 640, 400);
  const b = REMATCH_BUTTON;
  const hover = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
  ctx.fillStyle = hover ? '#ff5a3c' : 'rgba(10, 6, 16, 0.85)';
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText('REMATCH', b.x + b.w / 2, b.y + 40);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('or press R', 640, b.y + 92);
}

// The renderer keeps the trailing white damage bar easing toward real HP.
const displayHp = { p1: 100, p2: 100 };

export function render(ctx, world, frame, mouse, mode) {
  ctx.save();
  if (world.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawStage(ctx, frame);
  drawProjectiles(ctx, world.projectiles, frame);
  drawFighter(ctx, world.p1, frame);
  drawFighter(ctx, world.p2, frame);
  drawParticles(ctx, world.particles);
  ctx.restore();

  // HUD.
  displayHp.p1 += (world.p1.hp - displayHp.p1) * 0.08;
  displayHp.p2 += (world.p2.hp - displayHp.p2) * 0.08;
  drawHealthBar(ctx, 60, 30, 480, 'left', world.p1.hp, displayHp.p1, '#e8442e', 'KIRA', world.p1.wins);
  drawHealthBar(ctx, 740, 30, 480, 'right', world.p2.hp, displayHp.p2, '#2e6fe8', 'BRAM', world.p2.wins);
  // Timer.
  ctx.fillStyle = 'rgba(10, 6, 16, 0.85)';
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(world.timerFrames / 60))), 640, 63);
  // Meters.
  drawMeter(ctx, 60, 668, 300, 'left', world.p1.meter, 'METER — H: Emberbolt (50)');
  drawMeter(ctx, 920, 668, 300, 'right', world.p2.meter, 'METER — /: Emberbolt (50)');
  // Round label.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`ROUND ${world.round}  ·  ${mode === 'cpu' ? 'VS CPU' : '2 PLAYERS'}`, 640, 116);

  if (world.phase === 'intro' || world.phase === 'roundEnd') {
    drawBanner(ctx, world.banner, world.bannerSub, world.phaseFrame);
  }
  if (world.phase === 'matchEnd') {
    drawMatchEnd(ctx, world, mouse);
  }
}

export function renderTitle(ctx, frame, mouse) {
  drawStage(ctx, frame);
  drawTitle(ctx, frame, mouse);
}
