import { createGerald, stepUmbrella, SILLIEST_MISHAP } from './umbrella.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const ledgerEl = document.getElementById('ledger');
const ledgerTextEl = document.getElementById('ledger-text');

let width = 0, height = 0;
const gerald = createGerald();
const GERALD_WIDTH = 50;
const keys = { left: false, right: false };
let pointerX = 0, pointerActive = false;
let audioCtx = null;
let time = 0;
const MARGIN = 40;
let ledgerShown = false;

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
  if (isPointerOnGerald(x, y)) playHonk();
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

function drawDawn() {
  ctx.fillStyle = '#dc8e5d';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#e8b87a';
  ctx.fillRect(0, height * 0.5, width, height * 0.5);
  ctx.fillStyle = '#5d7c62';
  ctx.fillRect(0, height * 0.75, width, height * 0.25);
  ctx.fillStyle = '#8fb58d';
  ctx.fillRect(0, height * 0.85, width, height * 0.15);
  ctx.save();
  ctx.shadowColor = '#ffd88a';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffd88a';
  for (const lx of [0.2, 0.5, 0.8]) {
    ctx.beginPath();
    ctx.arc(width * lx, height * 0.23, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGerald() {
  const x = getGeraldPixelX();
  const y = getGeraldY();
  const baseWobble = Math.sin(time * 6) * 0.08 + gerald.vx * 0.6;
  const nod = gerald.won ? Math.sin(time * 4) * 0.2 : 0;
  const wobbleAngle = baseWobble + nod;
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
  ctx.fillStyle = '#e8e3d5';
  ctx.beginPath();
  ctx.moveTo(-6, -22);
  ctx.quadraticCurveTo(-12, -46, -4, -52);
  ctx.quadraticCurveTo(2, -58, 8, -54);
  ctx.quadraticCurveTo(14, -48, 6, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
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

function showLedger() {
  ledgerTextEl.textContent = `Gerald has arrived, upright at last. The ${SILLIEST_MISHAP} occurred ${gerald.incidents} ${gerald.incidents === 1 ? 'time' : 'times'} in the course of this undignified attempt. A soggy crime ledger, read aloud with the deepest regret and the butler's most withering tone.`;
  ledgerEl.classList.remove('hidden');
  ledgerShown = true;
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
  if (result.finished && !ledgerShown) {
    showLedger();
  }
}

let lastTime = performance.now();
function loop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0.016);
  lastTime = timestamp;
  update(dt);
  if (gerald.won) {
    drawDawn();
  } else {
    drawRain();
  }
  drawGerald();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
