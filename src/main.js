import { createGerald, stepUmbrella, TEACUP_POSITION, FLOOD_SECONDS, RAILING_POSITION, UMBRELLA_STATES, flipUmbrella, popUmbrellaOpen, recoverUmbrella } from './umbrella.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let width = 0, height = 0;
const gerald = createGerald();
const GERALD_WIDTH = 50;
const keys = { left: false, right: false };
let pointerX = 0, pointerActive = false;
let floodTimer = 0;
let lastIncidentCount = 0;
let audioCtx = null;
let time = 0;
const MARGIN = 40;

function getGeraldPixelX() {
  return MARGIN + gerald.x * Math.max(1, width - MARGIN * 2);
}
function getGeraldY() {
  return height * 0.75;
}
function normalizePointerX(px) {
  const usable = Math.max(1, width - MARGIN * 2);
  return Math.max(0, Math.min(1, (px - MARGIN) / usable));
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  width = canvas.width = rect.width;
  height = canvas.height = rect.height;
}
window.addEventListener('resize', resize);
resize();

function initAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}
function playHonk() {
  initAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(180, now + 0.25);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.15, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.45);
}

function isPointerOnGerald(x, y) {
  const dx = x - getGeraldPixelX();
  const dy = y - getGeraldY();
  return dx * dx + dy * dy < (GERALD_WIDTH * 0.8) ** 2;
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'a' || k === 'arrowleft') keys.left = true;
  if (k === 'd' || k === 'arrowright') keys.right = true;
  if (k === 'h') playHonk();
  if (k === 'f') {
    if (gerald.umbrella === UMBRELLA_STATES.UP) flipUmbrella(gerald);
    else if (gerald.umbrella === UMBRELLA_STATES.INSIDE_OUT) popUmbrellaOpen(gerald);
    else if (gerald.umbrella === UMBRELLA_STATES.SNAGGED) recoverUmbrella(gerald);
  }
  if (k === ' ' || k === 'w' || k === 'arrowup') { e.preventDefault(); playHonk(); }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'a' || k === 'arrowleft') keys.left = false;
  if (k === 'd' || k === 'arrowright') keys.right = false;
});

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  initAudio();
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  pointerX = x;
  pointerActive = true;
  if (isPointerOnGerald(x, y)) {
    playHonk();
    if (gerald.umbrella === UMBRELLA_STATES.UP) flipUmbrella(gerald);
    else if (gerald.umbrella === UMBRELLA_STATES.INSIDE_OUT) popUmbrellaOpen(gerald);
    else if (gerald.umbrella === UMBRELLA_STATES.SNAGGED) recoverUmbrella(gerald);
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (!pointerActive) return;
  const rect = canvas.getBoundingClientRect();
  pointerX = e.clientX - rect.left;
});
canvas.addEventListener('pointerup', () => { pointerActive = false; });
canvas.addEventListener('pointercancel', () => { pointerActive = false; });

function drawRain() {
  ctx.fillStyle = '#1a2c36';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#2f444d';
  ctx.fillRect(0, height * 0.55, width, height * 0.45);
  ctx.fillStyle = '#3c525b';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.9);
  ctx.lineTo(width, height * 0.9);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#486873';
  for (let i = 0; i < 5; i++) {
    const px = (i * 173) % width;
    const py = height * 0.75 + (i * 37) % (height * 0.2);
    ctx.beginPath();
    ctx.ellipse(px, py, 30 + i * 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(180, 220, 240, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const rx = (i * 97 + time * 40) % width;
    const ry = (i * 53 + time * 80) % height;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 2, ry + 8);
  }
  ctx.stroke();
}

function drawFloodPuddle() {
  if (floodTimer <= 0) return;
  const progress = 1 - floodTimer / FLOOD_SECONDS;
  const alpha = 0.3 + 0.5 * progress;
  const x = MARGIN + TEACUP_POSITION * Math.max(1, width - MARGIN * 2);
  const y = getGeraldY() + 30;
  const maxRadius = 70;
  const radius = maxRadius * progress;
  ctx.fillStyle = `rgba(140, 170, 190, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSoggyTrail() {
  if (gerald.umbrella === UMBRELLA_STATES.UP) return;
  const x = getGeraldPixelX();
  const y = getGeraldY() + 22;
  const direction = gerald.vx >= 0 ? -1 : 1;
  for (let i = 1; i <= 4; i++) {
    const offset = i * 8 * direction;
    ctx.fillStyle = `rgba(140, 170, 190, ${0.4 - i * 0.08})`;
    ctx.beginPath();
    ctx.ellipse(x + offset, y + i * 4, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRailing() {
  const x = MARGIN + RAILING_POSITION * Math.max(1, width - MARGIN * 2);
  const y = getGeraldY();
  ctx.strokeStyle = '#7a8c99';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y - 35);
  ctx.lineTo(x, y + 35);
  ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 2) {
    ctx.beginPath();
    ctx.moveTo(x + i * 14, y - 35);
    ctx.lineTo(x + i * 14, y + 35);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 30);
  ctx.lineTo(x + 18, y - 30);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 18, y + 30);
  ctx.lineTo(x + 18, y + 30);
  ctx.stroke();
}

function drawTeacup() {
  const x = MARGIN + TEACUP_POSITION * Math.max(1, width - MARGIN * 2);
  const y = getGeraldY();
  ctx.fillStyle = '#7a8c99';
  ctx.beginPath();
  ctx.ellipse(x, y + 22, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9d7e0';
  ctx.beginPath();
  ctx.ellipse(x, y, 16, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8c9ba6';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b78c4f';
  ctx.beginPath();
  ctx.ellipse(x, y - 6, 12, 6, 0, 0, Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 16, y - 2, 6, -0.5, 0.5, false);
  ctx.stroke();
}

function drawGerald() {
  const x = getGeraldPixelX();
  const y = getGeraldY();
  const wobbleAngle = Math.sin(time * 6) * 0.08 + gerald.vx * 0.6;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wobbleAngle);
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(-8, 20, 5, 22);
  ctx.fillRect(3, 20, 5, 22);
  ctx.fillStyle = '#e8e3d5';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8c8578';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#cfc8bb';
  ctx.beginPath();
  ctx.ellipse(-14, 4, 8, 16, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = gerald.umbrella === UMBRELLA_STATES.INSIDE_OUT ? '#d4c4b4' : gerald.umbrella === UMBRELLA_STATES.SNAGGED ? '#b8a894' : '#e8e3d5';
  ctx.beginPath();
  ctx.moveTo(-6, -22);
  ctx.quadraticCurveTo(-12, -46, -4, -52);
  ctx.quadraticCurveTo(2, -58, 8, -54);
  ctx.quadraticCurveTo(14, -48, 6, -24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8c8578';
  ctx.stroke();
  if (gerald.umbrella === UMBRELLA_STATES.SNAGGED) {
    ctx.strokeStyle = '#7a6a5a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -44);
    ctx.lineTo(0, -38);
    ctx.lineTo(4, -42);
    ctx.stroke();
    ctx.strokeStyle = '#8c8578';
  }
  ctx.fillStyle = '#e8e3d5';
  ctx.beginPath();
  ctx.ellipse(0, -56, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e07b39';
  ctx.beginPath();
  ctx.moveTo(8, -58);
  ctx.lineTo(22, -54);
  ctx.lineTo(8, -50);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1a1c1e';
  ctx.beginPath();
  ctx.arc(3, -58, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function update(dt) {
  time += dt;
  const input = { left: keys.left, right: keys.right };
  if (pointerActive) {
    input.left = false;
    input.right = false;
    input.pointerX = normalizePointerX(pointerX);
  }
  const result = stepUmbrella(gerald, input, dt);
  if (gerald.incidentLog.length > lastIncidentCount) {
    lastIncidentCount = gerald.incidentLog.length;
    document.getElementById('ledger-text').innerHTML = gerald.incidentLog.join('<br>');
    document.getElementById('ledger').classList.remove('hidden');
  }
  if (result.flood) {
    floodTimer = FLOOD_SECONDS;
  } else if (floodTimer > 0) {
    floodTimer = Math.max(0, floodTimer - dt);
  }
}

let lastTime = performance.now();
function loop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0.016);
  lastTime = timestamp;
  update(dt);
  drawRain();
  drawFloodPuddle();
  drawSoggyTrail();
  drawRailing();
  drawTeacup();
  drawGerald();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
