/* ============================================================
   game.js — the pixel Christmas gift (scene, gifts, music, flow)
   You shouldn't need to edit this file: names, photos, songs and
   messages all live in config.js
   ============================================================ */
(() => {
'use strict';

/* ============================================================
   helpers
   ============================================================ */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const rand = (a, b) => a + Math.random() * (b - a);
const fill = (s) => String(s).replace(/\{her\}/g, CONFIG.herName).replace(/\{you\}/g, CONFIG.yourName);
const HER = CONFIG.herName.toUpperCase();
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ============================================================
   audio: chiptune carols (public domain) or your own song file
   ============================================================ */
const SEMI = { C:0, 'C#':1, D:2, 'D#':3, E:4, F:5, 'F#':6, G:7, 'G#':8, A:9, 'A#':10, B:11 };
function nf(n) {
  const m = n.match(/^([A-G]#?)(\d)$/);
  return 440 * Math.pow(2, ((+m[2] - 4) * 12 + SEMI[m[1]] - 9) / 12);
}
const TUNES = [
  { // Jingle Bells
    beat: 0.4, bpb: 4,
    m: [
      ['E4',1],['E4',1],['E4',2], ['E4',1],['E4',1],['E4',2], ['E4',1],['G4',1],['C4',1.5],['D4',.5], ['E4',4],
      ['F4',1],['F4',1],['F4',1.5],['F4',.5], ['F4',1],['E4',1],['E4',1],['E4',.5],['E4',.5], ['E4',1],['D4',1],['D4',1],['E4',1], ['D4',2],['G4',2],
      ['E4',1],['E4',1],['E4',2], ['E4',1],['E4',1],['E4',2], ['E4',1],['G4',1],['C4',1.5],['D4',.5], ['E4',4],
      ['F4',1],['F4',1],['F4',1.5],['F4',.5], ['F4',1],['E4',1],['E4',1],['E4',.5],['E4',.5], ['G4',1],['G4',1],['F4',1],['D4',1], ['C4',4],
    ],
    bass: ['C3','C3','C3','C3','F3','F3','C3','G3','C3','C3','C3','C3','F3','F3','G3','C3'],
  },
  { // We Wish You a Merry Christmas
    beat: 0.36, bpb: 3,
    m: [
      ['G4',1],
      ['C5',1],['C5',.5],['D5',.5],['C5',.5],['B4',.5],
      ['A4',1],['A4',1],['A4',1],
      ['D5',1],['D5',.5],['E5',.5],['D5',.5],['C5',.5],
      ['B4',1],['G4',1],['G4',1],
      ['E5',1],['E5',.5],['F5',.5],['E5',.5],['D5',.5],
      ['C5',1],['A4',1],['G4',.5],['G4',.5],
      ['A4',1],['D5',1],['B4',1],
      ['C5',3],
    ],
    bass: null,
  },
];
const Music = {
  ctx: null, master: null, audio: null, mode: 'none', muted: false, timer: null,
  tune: 0, mi: 0, pos: 0, nextT: 0, songAudio: null,
  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 1;
      this.master.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  start() {
    this.init();
    const list = (CONFIG.playlist || []).filter(Boolean);
    if (list.length) {
      this.pl = list.map((f) => encodeURI(f)); this.pi = 0; this.fails = 0; this.mode = 'list';
      this.playIdx();
      return;
    }
    this.startChip();
  },
  playIdx() {            // background playlist: plays every song in order, then loops
    if (this.mode !== 'list') return;
    const a = new Audio(this.pl[this.pi]);
    a.volume = 0.6; a.muted = this.muted; this.audio = a;
    a.addEventListener('ended', () => { this.fails = 0; this.pi = (this.pi + 1) % this.pl.length; this.playIdx(); });
    a.addEventListener('error', () => this.skip());
    const p = a.play();
    if (p && p.catch) p.catch((e) => { if (!(e && e.name === 'NotAllowedError')) this.skip(); });
  },
  skip() {               // a file is missing/unreadable: try the next one, or fall back to the built-in carols
    this.fails++;
    if (this.fails >= this.pl.length) { this.mode = 'none'; this.audio = null; this.startChip(); return; }
    this.pi = (this.pi + 1) % this.pl.length; this.playIdx();
  },
  startChip() {
    if (this.mode === 'chip' || !this.ctx) return;
    this.mode = 'chip';
    this.nextT = this.ctx.currentTime + 0.2;
    this.timer = setInterval(() => this.tick(), 120);
  },
  lead(f, t, d) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.04, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.018, t + d * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + 0.02);
  },
  bassNote(f, t, d) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + 0.02);
  },
  tick() {
    const c = this.ctx; if (!c) return;
    if (this.nextT < c.currentTime) this.nextT = c.currentTime + 0.05;
    while (this.nextT < c.currentTime + 0.45) {
      const tu = TUNES[this.tune], [n, d] = tu.m[this.mi], dur = d * tu.beat;
      if (tu.bass && this.pos % tu.bpb === 0) this.bassNote(nf(tu.bass[(this.pos / tu.bpb) % tu.bass.length]), this.nextT, tu.bpb * tu.beat * 0.95);
      this.lead(nf(n) * 2, this.nextT, dur * 0.92);
      this.nextT += dur; this.pos += d; this.mi++;
      if (this.mi >= tu.m.length) { this.mi = 0; this.pos = 0; this.nextT += tu.beat * 2; this.tune = (this.tune + 1) % TUNES.length; }
    }
  },
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.03);
    if (this.audio) this.audio.muted = m;
    if (this.songAudio) this.songAudio.muted = m;
  },
  duck(on) { // pause the background while a memory song plays
    if (this.master) this.master.gain.setTargetAtTime((on || this.muted) ? 0 : 1, this.ctx.currentTime, 0.05);
    if (this.audio) { if (on) this.audio.pause(); else this.audio.play().catch(() => {}); }
  },
  playSong(src) {
    this.stopSong();
    try {
      const a = new Audio(encodeURI(src)); a.loop = true; a.volume = 0.8; a.muted = this.muted;
      a.addEventListener('error', () => { this.songAudio = null; this.duck(false); });
      this.songAudio = a; this.duck(true);
      const p = a.play(); if (p && p.catch) p.catch(() => { this.songAudio = null; this.duck(false); });
    } catch (e) {}
  },
  stopSong() {
    if (this.songAudio) { this.songAudio.pause(); this.songAudio = null; this.duck(false); }
  },
  blip(f, d, type, v, delay, slideTo) {
    const c = this.ctx; if (!c || this.muted) return;
    const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v || 0.06, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
  },
  sfx(k) {
    if (k === 'whoosh') this.blip(300, .35, 'triangle', .06, 0, 900);
    else if (k === 'shake') this.blip(150, .06, 'square', .05);
    else if (k === 'pop') { this.blip(200, .25, 'sawtooth', .07, 0, 1200); this.blip(1568, .3, 'square', .05, .05); }
    else if (k === 'reveal') [784, 988, 1175, 1568, 1976].forEach((f, i) => this.blip(f, .25, 'square', .045, i * .07));
    else if (k === 'no') this.blip(120, .18, 'square', .06, 0, 80);
    else if (k === 'tap') this.blip(880, .06, 'square', .04);
    else if (k === 'fanfare') [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.blip(f, .32, 'square', .05, i * .12));
    else if (k === 'boom') this.blip(110, .4, 'sawtooth', .07, 0, 40);
  },
};

/* ============================================================
   canvas + layout  (the whole scene is drawn in low-res pixels)
   ============================================================ */
const cv = $('scene'), ctx = cv.getContext('2d');
let S = 3, W = 240, H = 140;
const L = {};
const PAL = [
  { body:'#d9363e', light:'#ff6b6b', dark:'#9c1f26', ribbon:'#ffd76a', ribbonL:'#fff2a8', lid:'#e84a52' },
  { body:'#2f9e5f', light:'#5fd18a', dark:'#1f6b41', ribbon:'#d9363e', ribbonL:'#ff7b80', lid:'#3ab870' },
  { body:'#3a6fd8', light:'#6e9bff', dark:'#264a99', ribbon:'#e8e8ff', ribbonL:'#ffffff', lid:'#4f82ea' },
  { body:'#8a4bd8', light:'#b27aff', dark:'#5b2e99', ribbon:'#ffb3d9', ribbonL:'#ffd9ec', lid:'#9a5de8' },
  { body:'#e8b53a', light:'#ffe27a', dark:'#a37a1a', ribbon:'#d9363e', ribbonL:'#ff7b80', lid:'#f0c452' },
  { body:'#2bb3a6', light:'#62e0d3', dark:'#1b7a70', ribbon:'#ffffff', ribbonL:'#d9fffb', lid:'#3cc7b9' },
  { body:'#ff7ab6', light:'#ffa8d1', dark:'#c24d85', ribbon:'#ffffff', ribbonL:'#ffe0ef', lid:'#ff8fc3' },
  { body:'#f08a2b', light:'#ffb261', dark:'#a85a14', ribbon:'#2f9e5f', ribbonL:'#5fd18a', lid:'#f79c45' },
];
const GIFTS = CONFIG.gifts.map((g, i, a) => Object.assign({}, g, {
  i, open: false, done: false, nudge: 0,
  pal: i === a.length - 1 ? { body:'#f2c230', light:'#fff0a0', dark:'#a87a10', ribbon:'#d9363e', ribbonL:'#ff7b80', lid:'#ffd54a' } : PAL[i % PAL.length],
  w: 0, h: 0, slotX: 0,
}));
const N = GIFTS.length;

let lights = [], balls = [];
function layout() {
  const vw = window.innerWidth, vh = window.innerHeight;
  S = clamp(Math.round(vw / 270), 2, 5);
  W = Math.ceil(vw / S);
  H = Math.min(Math.ceil(vh / S), Math.round(W * 1.65));
  cv.width = W; cv.height = H;
  cv.style.width = (W * S) + 'px'; cv.style.height = (H * S) + 'px';
  ctx.imageSmoothingEnabled = false;

  L.floorH = Math.min(Math.round(H * 0.58), 120);
  L.floorY = H - L.floorH;
  L.feetY = L.floorY + Math.round(L.floorH * 0.42);
  L.girlX = Math.round(W * 0.34);
  L.stageX = Math.round(W * 0.64);
  L.queueBase = H - 8;
  L.treeX = Math.round(W * 0.5);
  L.treeBase = L.floorY + 18;
  L.treeH = clamp(L.floorY - 2, 56, 104);

  // gifts: smallest -> biggest, spread across the bottom
  const avail = W - 18, minW = 12, maxW = Math.min(36, Math.round(W / 7));
  let ws = GIFTS.map((_, i) => lerp(minW, maxW, N === 1 ? 1 : i / (N - 1)));
  const sum = ws.reduce((a, b) => a + b, 0);
  const f = Math.min(1, (avail - 3 * (N - 1)) / sum);
  ws = ws.map((w) => Math.max(9, Math.round(w * f)));
  const sw = ws.reduce((a, b) => a + b, 0);
  const gap = N > 1 ? clamp((avail - sw) / (N - 1), 3, 12) : 0;
  let x = (W - (sw + gap * (N - 1))) / 2;
  GIFTS.forEach((g, i) => { g.w = ws[i]; g.h = Math.round(ws[i] * 0.86); g.slotX = Math.round(x + ws[i] / 2); x += ws[i] + gap; });

  // tree decorations (deterministic)
  const r = rng(7), top = L.treeBase - L.treeH;
  lights = []; balls = [];
  for (let k = 0; k < 16; k++) {
    const t = r(), y = top + 6 + t * (L.treeH - 16);
    const hw = 3 + t * 21;
    lights.push({ x: Math.round(L.treeX + (r() * 2 - 1) * hw), y: Math.round(y), ph: Math.floor(r() * 4) });
  }
  const bc = ['#d9363e', '#ffd76a', '#6e9bff', '#ff8fb8', '#fff'];
  for (let k = 0; k < 10; k++) {
    const t = 0.15 + r() * 0.8, y = top + 6 + t * (L.treeH - 16), hw = 3 + t * 20;
    balls.push({ x: Math.round(L.treeX + (r() * 2 - 1) * hw), y: Math.round(y), c: bc[k % bc.length] });
  }
}

/* ============================================================
   state
   ============================================================ */
let time = 0;
let mode = 'title';           // title | intro | play | finale
let busy = false;
let anim = null;              // the gift currently being opened
let girl = { x: -20, pose: 'walk', face: 1, hop: 0 };
let parts = [], flakes = [], wflakes = [], fireworks = [];
const KEY = 'xmas-pixel-gifts-v1';

function nextIdx() { return GIFTS.findIndex((g) => !g.done); }
function saveProgress() { try { localStorage.setItem(KEY, String(GIFTS.filter((g) => g.done).length)); } catch (e) {} }
function loadProgress() {
  let n = 0;
  try { n = clamp(parseInt(localStorage.getItem(KEY) || '0', 10) || 0, 0, N); } catch (e) {}
  GIFTS.forEach((g, i) => { g.done = g.open = i < n; });
}
function updateProg() { $('prog').textContent = `GIFTS ${GIFTS.filter((g) => g.done).length}/${N}`; }

let hintTimer = null;
function say(html, ms) {
  const h = $('hint');
  h.innerHTML = html; h.classList.remove('hidden', 'pop'); void h.offsetWidth; h.classList.add('pop');
  clearTimeout(hintTimer);
  if (ms) hintTimer = setTimeout(() => h.classList.add('hidden'), ms);
}
const OPEN_LINES = ['Ooh, a tiny one!', 'It got bigger!', 'Hehe, what is it?', 'Wow, even bigger!', 'So big now!', 'THE BIGGEST ONE!!'];

/* ============================================================
   drawing helpers
   ============================================================ */
const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

function drawRoom() {
  const fy = L.floorY;
  // wall
  R(0, 0, W, fy, '#2b1b4f');
  for (let y = 0; y < fy; y += 8) for (let x = ((y / 8) % 2) * 4; x < W; x += 8) { R(x, y, 1, 1, '#3a2766'); R(x + 1, y, 1, 1, '#3a2766'); }
  // wainscot
  R(0, fy - 14, W, 14, '#1f1240'); R(0, fy - 14, W, 1, '#d4a74a'); R(0, fy - 13, W, 1, '#8a6a2a');
  for (let x = 6; x < W; x += 20) R(x, fy - 11, 1, 11, '#2c1c58');
  // floor
  R(0, fy, W, L.floorH, '#8a5530');
  for (let y = fy, row = 0; y < H; y += 7, row++) {
    R(0, y, W, 1, '#6f4224');
    for (let x = (row % 2) * 12; x < W; x += 24) R(x, y + 1, 1, 6, '#6f4224');
  }
  R(0, fy, W, 1, '#4a2a14');
  // rug
  const rcx = Math.round(W * 0.49), rcy = L.feetY - 1, rh = Math.min(18, Math.round(L.floorH * 0.22)), rw = Math.min(96, Math.round(W * 0.38));
  for (let dy = -rh; dy <= rh; dy++) {
    const hw = Math.round(rw * Math.sqrt(1 - (dy / rh) * (dy / rh)));
    R(rcx - hw, rcy + dy, hw * 2, 1, '#f6e7b4');
    const hw2 = Math.round((rw - 4) * Math.sqrt(1 - (dy / (rh - 2)) * (dy / (rh - 2)))) || 0;
    if (Math.abs(dy) < rh - 2) R(rcx - hw2, rcy + dy, hw2 * 2, 1, (dy % 6 === 0) ? '#8f1f26' : '#b8272f');
  }
}

function drawWindow() {
  const w = 36, h = 44, x = 12, y = Math.max(12, L.floorY - 86);
  R(x - 3, y - 3, w + 6, h + 6, '#6a3b1e'); R(x - 3, y - 3, w + 6, 1, '#8a5530');
  const sky = ['#070b2e', '#0e1a52', '#16296e', '#1e3a8a'];
  for (let r = 0; r < h; r++) R(x, y + r, w, 1, sky[Math.min(3, Math.floor(r / (h / 4)))]);
  // stars + moon
  [[5, 6], [14, 3], [27, 9], [20, 15], [31, 4], [8, 20]].forEach(([sx, sy], i) => { if ((Math.floor(time * 1.5) + i) % 3) R(x + sx, y + sy, 1, 1, '#fff'); });
  R(x + 22, y + 5, 7, 7, '#fff3b0'); R(x + 24, y + 4, 3, 9, '#fff3b0'); R(x + 20, y + 7, 11, 3, '#fff3b0'); R(x + 26, y + 6, 3, 5, '#e8d68a');
  // snowy hill + tiny house
  for (let c = 0; c < w; c++) R(x + c, y + h - 9 + Math.round(Math.sin(c / 5) * 1.5), 1, 12, '#e8f0ff');
  R(x + 6, y + h - 16, 9, 8, '#7a3b2a'); R(x + 5, y + h - 18, 11, 3, '#e8f0ff'); R(x + 9, y + h - 13, 3, 3, '#ffd76a');
  // snow inside the window
  wflakes.forEach((f) => R(x + f.x, y + f.y, f.s, f.s, '#fff'));
  // mullions + sill
  R(x + w / 2 - 1, y, 2, h, '#6a3b1e'); R(x, y + h / 2 - 1, w, 2, '#6a3b1e');
  R(x - 5, y + h + 3, w + 10, 3, '#8a5530'); R(x - 5, y + h + 6, w + 10, 1, '#4a2a14');
}

function drawGarland() {
  const blink = ['#ff5a5f', '#ffd76a', '#5fd18a', '#6e9bff'];
  for (let x = 0; x < W; x += 2) {
    const y = 5 + Math.round(Math.abs(Math.sin(x / W * Math.PI * 5)) * 7);
    R(x, y, 2, 2, (x % 6 < 3) ? '#2e9b4f' : '#237a3d');
    R(x, y + 2, 2, 1, '#1a5a2c');
  }
  for (let x = 8; x < W; x += 14) {
    const y = 5 + Math.round(Math.abs(Math.sin(x / W * Math.PI * 5)) * 7);
    R(x, y + 2, 2, 2, blink[(Math.floor(time * 2) + (x / 14 | 0)) % 4]);
  }
}

function drawFireplace() {
  const w = 46, h = 38, x = W - w - 10, y = L.floorY - h + 8;
  // soft glow on the floor
  const gl = 0.05 + 0.025 * Math.sin(time * 6);
  ctx.globalAlpha = gl; R(x - 26, L.floorY, w + 52, 30, '#ff9a3c');
  ctx.globalAlpha = gl; R(x - 16, L.floorY, w + 32, 22, '#ff9a3c');
  ctx.globalAlpha = gl; R(x - 6, L.floorY, w + 12, 14, '#ffd23c');
  ctx.globalAlpha = 1;
  R(x, y, w, h, '#8a3b2a');
  for (let r = 0; r < h; r += 5) { R(x, y + r, w, 1, '#5e2418'); for (let c = ((r / 5) % 2) * 6; c < w; c += 12) R(x + c, y + r, 1, 5, '#5e2418'); }
  R(x - 3, y - 4, w + 6, 4, '#6a3b1e'); R(x - 3, y - 4, w + 6, 1, '#8a5530');
  const ox = x + 8, oy = y + 12, ow = w - 16, oh = h - 12;
  R(ox, oy, ow, oh, '#150810');
  R(ox + 2, oy + oh - 3, ow - 4, 3, '#5a3414'); R(ox + 2, oy + oh - 3, ow - 4, 1, '#7a4a1e');
  const fl = Math.floor(time * 9);
  for (let c = 1; c < ow - 1; c += 3) {
    const fh = 4 + ((Math.sin(fl * 1.7 + c * 2.3) + 1) * 3.5 | 0);
    R(ox + c, oy + oh - 3 - fh, 3, fh, '#ff6a1f');
    R(ox + c, oy + oh - 3 - Math.max(2, fh - 3), 2, Math.max(2, fh - 3), '#ffd23c');
  }
  // stockings
  [[6, '#d9363e'], [Math.round(w / 2) - 2, '#2f9e5f'], [w - 12, '#ffd76a']].forEach(([sx, c]) => {
    R(x + sx, y, 5, 9, c); R(x + sx - 2, y + 7, 7, 3, c); R(x + sx, y, 5, 2, '#fff');
  });
  // wreath above (only when there's room)
  const wy = y - 22;
  if (wy > 16) {
    const cx = x + w / 2 | 0;
    for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d <= 9 && d >= 5) R(cx + dx, wy + dy, 1, 1, (dx + dy) % 3 ? '#2e9b4f' : '#1a5a2c');
    }
    R(cx - 3, wy + 7, 7, 3, '#d9363e'); R(cx - 1, wy + 6, 3, 5, '#ff7b80');
  }
}

function drawTree() {
  const cx = L.treeX, base = L.treeBase, h = L.treeH, top = base - h;
  R(cx - 3, base - 6, 6, 7, '#6a3b1e'); R(cx - 3, base - 6, 2, 7, '#8a5530');
  const tiers = 4, tierH = Math.round(h * 0.34), hws = [10, 15, 20, 25];
  const step = (h - tierH - 5) / (tiers - 1);
  for (let i = 0; i < tiers; i++) {
    const yTop = Math.round(top + i * step);
    for (let r = 0; r < tierH; r++) {
      const hw = Math.round(2 + (hws[i] - 2) * (r / (tierH - 1)));
      R(cx - hw, yTop + r, hw * 2 + 1, 1, (r % 4 < 2) ? '#2e9b4f' : '#237a3d');
      R(cx - hw, yTop + r, 1, 1, '#1a5a2c'); R(cx + hw, yTop + r, 1, 1, '#1a5a2c');
    }
    const hwb = hws[i];
    R(cx - hwb + 1, yTop + tierH - 1, 3, 1, '#fff'); R(cx + hwb - 3, yTop + tierH - 1, 3, 1, '#fff'); R(cx - 2, yTop + tierH - 1, 4, 1, '#e8f0ff');
  }
  balls.forEach((b) => { R(b.x, b.y, 3, 3, b.c); R(b.x, b.y, 1, 1, '#fff'); });
  const lc = ['#ff5a5f', '#ffd76a', '#5fd18a', '#6e9bff'];
  lights.forEach((l) => { const c = lc[(Math.floor(time * 2.2) + l.ph) % 4]; R(l.x, l.y, 2, 2, c); });
  // star
  const tw = Math.floor(time * 3) % 2;
  R(cx - 1, top - 8, 3, 8, '#ffd76a'); R(cx - 4, top - 5, 9, 3, '#ffd76a'); R(cx - 3, top - 7, 1, 1, '#ffd76a'); R(cx + 3, top - 7, 1, 1, '#ffd76a');
  R(cx, top - 5, 1, 3, tw ? '#fff' : '#fff6b0');
}

/* ---------- the girl ---------- */
function drawGirl() {
  const t = time, x = Math.round(girl.x), y = Math.round(L.feetY - girl.hop);
  const c = { skin:'#ffd2b0', hair:'#4a2a22', hairH:'#6b3d33', hat:'#d9363e', hatD:'#a3151f', w:'#ffffff', sw:'#2f9e5f', swD:'#1f7444', sk:'#c0392b', skD:'#8f2a20', boot:'#6a3b1e', k:'#1a1020', cheek:'#ff8fa3', mouth:'#b83a4b' };
  // shadow
  R(x - 8, y, 16, 2, 'rgba(0,0,0,.28)');
  ctx.save();
  ctx.translate(x, y);
  if (girl.face < 0) ctx.scale(-1, 1);
  const P = girl.pose;
  const walk = P === 'walk' ? Math.floor(t * 8) % 2 : 0;
  const bob = (P === 'idle' && Math.floor(t * 2) % 2) ? 1 : 0;
  const lean = P === 'reach' ? 1 : 0;
  const r = (rx, ry, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(rx, ry - bob, w, h); };
  // legs + boots
  ctx.fillStyle = c.boot;
  const l1 = walk ? -1 : 0, l2 = walk ? 1 : 0;
  ctx.fillRect(-4 + l1, -3, 3, 3); ctx.fillRect(1 + l2, -3, 3, 3);
  ctx.fillStyle = c.w;
  ctx.fillRect(-4 + l1, -8, 3, 5); ctx.fillRect(1 + l2, -8, 3, 5);
  // skirt
  r(-6, -12, 12, 5, c.sk); r(-6, -8, 12, 1, c.skD); r(-6, -7, 12, 1, c.w);
  // torso
  r(-5, -18, 10, 6, c.sw); r(3, -18, 2, 6, c.swD); r(-2, -16, 1, 1, c.w); r(1, -15, 1, 1, c.w); r(-3, -13, 1, 1, c.w);
  // arms
  if (P === 'cheer' || P === 'dance') {
    const up2 = P === 'dance' ? (Math.floor(t * 6) % 2) : 0;
    r(-8, -26, 2, 9, c.sw); r(-8, -28, 2, 2, c.skin);
    if (up2) { r(6, -17, 2, 7, c.sw); r(6, -10, 2, 2, c.skin); } else { r(6, -26, 2, 9, c.sw); r(6, -28, 2, 2, c.skin); }
  } else if (P === 'reach') {
    r(5, -17, 6, 2, c.sw); r(11, -17, 2, 2, c.skin); r(-8, -17, 2, 7, c.sw); r(-8, -10, 2, 2, c.skin);
  } else {
    const sw = walk ? 1 : 0;
    r(-8, -17 + sw, 2, 7, c.sw); r(-8, -10 + sw, 2, 2, c.skin);
    r(6, -17 - sw, 2, 7, c.sw); r(6, -10 - sw, 2, 2, c.skin);
  }
  // head
  const hx = lean;
  r(-6 + hx, -27, 12, 10, c.skin);
  r(-7 + hx, -28, 14, 4, c.hair); r(-6 + hx, -25, 3, 2, c.hair); r(1 + hx, -25, 3, 1, c.hair); r(-7 + hx, -24, 2, 8, c.hair); r(5 + hx, -24, 2, 8, c.hair);
  r(-4 + hx, -27, 5, 1, c.hairH);
  // pigtails
  r(-10 + hx, -22, 3, 7, c.hair); r(7 + hx, -22, 3, 7, c.hair); r(-10 + hx, -23, 3, 2, '#d9363e'); r(7 + hx, -23, 3, 2, '#d9363e');
  // face
  const blink = (Math.floor(t * 10) % 36) === 0;
  const happy = P === 'cheer' || P === 'dance';
  if (happy) { r(-4 + hx, -22, 3, 1, c.k); r(2 + hx, -22, 3, 1, c.k); r(-5 + hx, -21, 1, 1, c.k); r(5 + hx, -21, 1, 1, c.k); }
  else if (blink) { r(-4 + hx, -21, 3, 1, c.k); r(2 + hx, -21, 3, 1, c.k); }
  else { r(-4 + hx, -22, 2, 3, c.k); r(3 + hx, -22, 2, 3, c.k); r(-4 + hx, -22, 1, 1, c.w); r(3 + hx, -22, 1, 1, c.w); }
  r(-6 + hx, -19, 2, 1, c.cheek); r(4 + hx, -19, 2, 1, c.cheek);
  if (happy) { r(-2 + hx, -19, 5, 1, c.mouth); r(-1 + hx, -18, 3, 1, c.mouth); } else r(-1 + hx, -18, 3, 1, c.mouth);
  // santa hat
  r(-8 + hx, -31, 16, 3, c.w);
  r(-7 + hx, -33, 14, 2, c.hat); r(-6 + hx, -35, 12, 2, c.hat); r(-4 + hx, -37, 9, 2, c.hat); r(0 + hx, -39, 7, 2, c.hat);
  r(3 + hx, -33, 4, 2, c.hatD); r(2 + hx, -35, 4, 2, c.hatD);
  r(5 + hx, -41, 4, 4, c.w);
  ctx.restore();
}

/* ---------- gifts ---------- */
function drawLid(x, ytop, w, lh, p, bow) {
  const left = Math.round(x - w / 2) - 1;
  R(left, ytop, w + 2, lh, p.lid); R(left, ytop, w + 2, 1, p.light); R(left, ytop + lh - 1, w + 2, 1, p.dark);
  const rw = Math.max(2, Math.round(w * 0.2)), rx = Math.round(x - rw / 2);
  R(rx, ytop, rw, lh, p.ribbon);
  if (bow) {
    const bw = Math.max(3, Math.round(w * 0.2));
    R(Math.round(x) - bw - 1, ytop - bw + 1, bw + 1, bw, p.ribbon); R(Math.round(x) + 1, ytop - bw + 1, bw + 1, bw, p.ribbon);
    R(Math.round(x) - 1, ytop - 1, 3, 3, p.ribbonL);
  }
}
function drawGift(g, cx, base, opts) {
  opts = opts || {};
  const w = g.w, h = g.h, p = g.pal, lh = Math.max(3, Math.round(h * 0.28));
  const left = Math.round(cx - w / 2), top = Math.round(base - h), bt = top + lh;
  R(left - 1, base, w + 2, 1, 'rgba(0,0,0,.32)');
  R(left, bt, w, h - lh, p.body); R(left, bt, 2, h - lh, p.light); R(left + w - 2, bt, 2, h - lh, p.dark);
  const rw = Math.max(2, Math.round(w * 0.2)), rx = Math.round(cx - rw / 2);
  R(rx, bt, rw, h - lh, p.ribbon); R(rx, bt, 1, h - lh, p.ribbonL);
  R(left, bt + Math.round((h - lh) / 2) - 1, w, 2, p.ribbon);
  if (g.open) {
    R(left - 1, bt - 1, w + 2, 2, p.lid);
    R(left + 1, bt - 3, w - 2, 2, '#1a0d2c');
    if (opts.glow) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(time * 8); R(left + 2, bt - 4, w - 4, 1, '#fff6b0'); ctx.globalAlpha = 1; }
  } else {
    drawLid(cx, top, w, lh, p, true);
    if (g.i === N - 1) { const tw = Math.floor(time * 4) % 2; R(Math.round(cx), top - Math.max(3, Math.round(w * 0.2)) - 3, 1, 3, tw ? '#fff' : '#ffd76a'); R(Math.round(cx) - 1, top - Math.max(3, Math.round(w * 0.2)) - 2, 3, 1, tw ? '#fff' : '#ffd76a'); }
  }
}
function giftBox(g) { // hit box in the queue
  const top = L.queueBase - g.h - Math.max(4, Math.round(g.w * 0.2)) - 3;
  return { l: g.slotX - g.w / 2 - 3, r: g.slotX + g.w / 2 + 3, t: top, b: L.queueBase + 3 };
}

function drawHeart(x, y, c1, c2) {
  const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  rows.forEach((row, ry) => { for (let rx = 0; rx < 7; rx++) if (row[rx] === 'X') R(x - 3 + rx, y + ry, 1, 1, (rx < 2 && ry < 2) ? c2 : c1); });
}

/* ---------- particles ---------- */
function burst(x, y, n, colors, spd, grav, life) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), s = rand(spd * 0.3, spd);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.3, g: grav, life: 0, max: rand(life * 0.6, life), c: colors[(Math.random() * colors.length) | 0], s: Math.random() < 0.25 ? 2 : 1 });
  }
}
const CONF = ['#ff5a5f', '#ffd76a', '#5fd18a', '#6e9bff', '#ff8fb8', '#ffffff'];

/* ============================================================
   update
   ============================================================ */
function update(dt) {
  time += dt;

  // snow
  while (flakes.length < 70) flakes.push({ x: rand(0, W), y: rand(-H, 0), vy: rand(8, 22), dr: rand(0, 6.28), s: Math.random() < 0.2 ? 2 : 1 });
  while (wflakes.length < 16) wflakes.push({ x: rand(0, 36), y: rand(-10, 0), vy: rand(6, 14), s: Math.random() < 0.3 ? 2 : 1 });
  flakes.forEach((f) => { f.y += f.vy * dt; f.x += Math.sin(time * 1.5 + f.dr) * 6 * dt; if (f.y > H) { f.y = -2; f.x = rand(0, W); } });
  wflakes.forEach((f) => { f.y += f.vy * dt; if (f.y > 44) { f.y = -2; f.x = rand(0, 36); } });

  // girl: intro walk
  if (mode === 'intro') {
    girl.pose = 'walk'; girl.face = 1;
    girl.x += 46 * dt;
    if (girl.x >= L.girlX) { girl.x = L.girlX; mode = 'play'; girl.pose = 'idle'; startPlay(); }
  }

  GIFTS.forEach((g) => { if (g.nudge > 0) g.nudge -= dt; });

  if (anim) {
    anim.t += dt;
    const g = GIFTS[anim.i];
    if (anim.phase === 'moving') {
      const k = ease(clamp(anim.t / 0.8, 0, 1));
      anim.x = lerp(anim.fx, L.stageX, k);
      anim.y = lerp(anim.fy, L.feetY - 2, k) - Math.sin(k * Math.PI) * 26;
      girl.pose = 'idle'; girl.face = 1;
      if (k >= 1) { anim.phase = 'shaking'; anim.t = 0; }
    } else if (anim.phase === 'shaking') {
      anim.shake = (Math.floor(anim.t * 20) % 2) ? 1 : -1;
      if (Math.floor(anim.t * 20) !== anim.lastTick) { anim.lastTick = Math.floor(anim.t * 20); if (anim.lastTick % 3 === 0) Music.sfx('shake'); }
      girl.pose = 'reach';
      if (Math.random() < 0.5) parts.push({ x: anim.x + rand(-g.w / 2, g.w / 2), y: anim.y - rand(0, g.h), vx: rand(-8, 8), vy: rand(-20, -5), g: 10, life: 0, max: 0.5, c: '#fff6b0', s: 1 });
      if (anim.t > 1.0) {
        anim.phase = 'rising'; anim.t = 0; anim.shake = 0;
        g.open = true;
        const lh = Math.max(3, Math.round(g.h * 0.28));
        anim.lid = { x: anim.x, y: anim.y - g.h + lh / 2, vx: 34, vy: -120, on: true, w: g.w, lh };
        burst(anim.x, anim.y - g.h, 46, CONF, 90, 140, 1.4);
        Music.sfx('pop');
      }
    } else if (anim.phase === 'rising') {
      girl.pose = 'cheer'; girl.hop = Math.abs(Math.sin(anim.t * 9)) * 3;
      if (Math.random() < 0.5) parts.push({ x: anim.x + rand(-g.w / 2, g.w / 2), y: anim.y - g.h, vx: rand(-6, 6), vy: rand(-40, -15), g: 20, life: 0, max: 0.7, c: '#fff6b0', s: 1 });
      if (anim.t > 1.15 && !anim.modal) { anim.modal = true; Music.sfx('reveal'); openModal(anim.i, false); }
    } else if (anim.phase === 'modal') {
      girl.pose = 'cheer'; girl.hop = Math.abs(Math.sin(time * 5)) * 2;
    } else if (anim.phase === 'returning') {
      const k = ease(clamp(anim.t / 0.8, 0, 1));
      anim.x = lerp(L.stageX, g.slotX, k);
      anim.y = lerp(L.feetY - 2, L.queueBase, k) - Math.sin(k * Math.PI) * 26;
      girl.pose = 'idle'; girl.hop = 0;
      if (k >= 1) { finishGift(g); }
    }
    if (anim && anim.lid && anim.lid.on) {
      const ld = anim.lid; ld.x += ld.vx * dt; ld.y += ld.vy * dt; ld.vy += 260 * dt;
      if (ld.y > L.feetY + 30) ld.on = false;
    }
  } else if (mode === 'finale') {
    girl.pose = 'dance'; girl.hop = Math.abs(Math.sin(time * 6)) * 3;
    fireworkTimer -= dt;
    if (fireworkTimer <= 0) { fireworkTimer = rand(0.35, 0.8); launchFirework(); }
    if (Math.random() < 0.3) parts.push({ x: rand(0, W), y: -2, vx: rand(-6, 6), vy: rand(18, 36), g: 0, life: 0, max: 6, c: CONF[(Math.random() * CONF.length) | 0], s: 1 });
  } else if (mode === 'play') {
    girl.pose = 'idle'; girl.hop = 0;
  }

  // particles
  parts.forEach((p) => { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; });
  parts = parts.filter((p) => p.life < p.max && p.y < H + 4);
  // fireworks rockets
  fireworks.forEach((f) => {
    f.y += f.vy * dt; f.vy += 40 * dt;
    if (!f.boom && (f.vy > -8 || f.y < f.ty)) {
      f.boom = true; Music.sfx('boom');
      burst(f.x, f.y, 44, f.colors, 62, 50, 1.4);
    }
  });
  fireworks = fireworks.filter((f) => !f.boom);
}

let fireworkTimer = 0;
function launchFirework() {
  const palettes = [['#ff5a5f', '#ffd76a'], ['#6e9bff', '#fff'], ['#5fd18a', '#ffd76a'], ['#ff8fb8', '#fff'], ['#ffd76a', '#ff9a3c']];
  fireworks.push({ x: rand(W * 0.1, W * 0.9), y: L.floorY, vy: rand(-120, -90), ty: rand(8, L.floorY * 0.6), colors: palettes[(Math.random() * palettes.length) | 0] });
}

/* ============================================================
   flow: opening gifts
   ============================================================ */
function startPlay() {
  busy = false;
  $('hud').classList.remove('hidden');
  updateProg();
  const n = nextIdx();
  if (n < 0) { say('Tap any gift to remember it ♥'); }
  else say(`Merry Christmas, <b>${HER}</b>! Open the glowing gift first. Small to big!`);
}
function startOpen(i) {
  if (busy) return;
  busy = true;
  const g = GIFTS[i];
  anim = { i, phase: 'moving', t: 0, fx: g.slotX, fy: L.queueBase, x: g.slotX, y: L.queueBase, shake: 0, lid: null };
  say(OPEN_LINES[Math.min(OPEN_LINES.length - 1, Math.round(i / Math.max(1, N - 1) * (OPEN_LINES.length - 1)))]);
  Music.sfx('whoosh');
}

/* ---------- memory modal ---------- */
let reviewing = false;
function pixelPhoto(src, box) {
  box.innerHTML = '';
  box.onclick = null;
  const tag = document.createElement('div'); tag.className = 'tag'; tag.textContent = src ? 'ADD ' + src.split('/').pop().toUpperCase() : '';
  if (src) box.appendChild(tag);
  if (!src) return;
  const img = new Image();
  img.onload = () => {
    tag.remove();
    box.innerHTML = '';
    box.appendChild(img);
  };
  img.src = src;
}
function openModal(i, review) {
  reviewing = review;
  const g = GIFTS[i];
  $('m-badge').textContent = `GIFT ${i + 1} / ${N}`;
  $('m-title').textContent = fill(g.title);
  $('m-date').textContent = fill(g.date || '');
  $('m-date').classList.toggle('hidden', !g.date);
  $('m-text').textContent = fill(g.text);
  $('m-text').classList.toggle('long', g.text.length > 200);
  document.querySelector('.mcard').classList.toggle('long', g.text.length > 200);
  pixelPhoto(g.img, $('m-photo'));
  const sg = $('m-song');
  if (g.song) { sg.textContent = '♪ NOW PLAYING: ' + (g.songTitle || 'our song'); sg.classList.remove('hidden'); Music.playSong(g.song); }
  else sg.classList.add('hidden');
  $('m-next').textContent = review ? 'CLOSE' : (i === N - 1 ? 'FINISH ♥' : 'NEXT GIFT ▶');
  $('modal').classList.remove('hidden');
  if (anim) anim.phase = 'modal';
}
$('m-next').addEventListener('click', () => {
  Music.init(); Music.sfx('tap');
  Music.stopSong();
  $('modal').classList.add('hidden');
  if (reviewing) { reviewing = false; return; }
  if (anim) { anim.phase = 'returning'; anim.t = 0; Music.sfx('whoosh'); }
});
function finishGift(g) {
  g.done = true; g.open = true;
  anim = null; busy = false; girl.hop = 0;
  saveProgress(); updateProg();
  const n = nextIdx();
  if (n < 0) startFinale();
  else say(`Next one is a bit <b>bigger</b>! Tap the glowing gift.`);
}

/* ---------- finale ---------- */
function startFinale() {
  mode = 'finale'; busy = false;
  Music.sfx('fanfare');
  $('hint').classList.add('hidden');
  $('f-title').textContent = fill(CONFIG.finale.title);
  $('f-text').textContent = fill(CONFIG.finale.text);
  setTimeout(() => $('finale').classList.remove('hidden'), 900);
  for (let k = 0; k < 4; k++) setTimeout(launchFirework, k * 250);
}
$('f-memories').addEventListener('click', () => {
  $('finale').classList.add('hidden');
  say('Tap any gift to relive a memory ♥');
});
$('f-again').addEventListener('click', () => {
  try { localStorage.removeItem(KEY); } catch (e) {}
  GIFTS.forEach((g) => { g.done = g.open = false; });
  $('finale').classList.add('hidden');
  mode = 'play'; busy = false; anim = null; parts = []; fireworks = [];
  updateProg(); startPlay();
});

/* ============================================================
   input
   ============================================================ */
cv.addEventListener('pointerdown', (e) => {
  if (mode === 'title' || mode === 'intro' || busy) return;
  Music.init();
  const r = cv.getBoundingClientRect();
  const lx = (e.clientX - r.left) / (r.width / W), ly = (e.clientY - r.top) / (r.height / H);
  for (let i = 0; i < N; i++) {
    const b = giftBox(GIFTS[i]);
    if (lx >= b.l && lx <= b.r && ly >= b.t && ly <= b.b) {
      const g = GIFTS[i];
      if (g.done) { if (mode === 'finale') $('finale').classList.add('hidden'); openModal(i, true); return; }
      if (i === nextIdx()) { startOpen(i); return; }
      g.nudge = 0.4; Music.sfx('no'); say('Not yet! Open the <b>glowing</b> gift first ♥', 2500);
      return;
    }
  }
});

$('go').addEventListener('click', () => {
  Music.start();
  $('start').classList.add('hidden');
  mode = 'intro'; girl.x = -16; girl.pose = 'walk';
  Music.sfx('tap');
});
$('mute').addEventListener('click', () => {
  Music.init();
  Music.setMuted(!Music.muted);
  $('mute').textContent = Music.muted ? '♪ OFF' : '♪ ON';
});

/* ============================================================
   render
   ============================================================ */
function render() {
  drawRoom();
  drawWindow();
  drawGarland();
  drawFireplace();
  drawTree();

  if (mode !== 'title') drawGirl();
  else { girl.x = -40; }

  const n = nextIdx();
  GIFTS.forEach((g) => {
    if (anim && anim.i === g.i) return;
    const nudge = g.nudge > 0 ? Math.round(Math.sin(g.nudge * 50) * 1.5) : 0;
    drawGift(g, g.slotX + nudge, L.queueBase, {});
    if (g.i === n && !busy && mode === 'play') {
      // glowing outline + bouncing arrow
      const b = giftBox(g);
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(time * 6);
      const gx = Math.round(g.slotX - g.w / 2) - 2, gy = Math.round(L.queueBase - g.h) - Math.max(4, Math.round(g.w * 0.2)) - 3;
      R(gx, gy, g.w + 4, 1, '#fff6b0'); R(gx, L.queueBase + 1, g.w + 4, 1, '#fff6b0');
      R(gx, gy, 1, L.queueBase - gy + 2, '#fff6b0'); R(gx + g.w + 3, gy, 1, L.queueBase - gy + 2, '#fff6b0');
      ctx.globalAlpha = 1;
      const ay = Math.round(b.t - 9 + Math.abs(Math.sin(time * 5)) * 3), ax = Math.round(g.slotX);
      R(ax - 3, ay, 7, 2, '#ffd76a'); R(ax - 2, ay + 2, 5, 2, '#ffd76a'); R(ax - 1, ay + 4, 3, 2, '#ffd76a'); R(ax, ay + 6, 1, 1, '#ffd76a');
      if (Math.floor(time * 4) % 2) R(gx - 3, gy + 2, 1, 1, '#fff'); else R(gx + g.w + 6, gy + 6, 1, 1, '#fff');
    }
  });

  if (anim) {
    const g = GIFTS[anim.i];
    drawGift(g, anim.x + (anim.shake || 0), anim.y, { glow: anim.phase !== 'moving' });
    if (anim.lid && anim.lid.on) drawLid(anim.lid.x, anim.lid.y, anim.lid.w, anim.lid.lh, g.pal, true);
    if (anim.phase === 'rising' || anim.phase === 'modal') {
      const k = anim.phase === 'rising' ? ease(clamp(anim.t / 1.1, 0, 1)) : 1;
      const hy = anim.y - g.h - 6 - k * 26 + Math.sin(time * 4) * 1.5;
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(time * 8);
      R(anim.x - 6, hy + 6, 12, anim.y - g.h - hy - 4, '#fff6b0');
      ctx.globalAlpha = 1;
      drawHeart(Math.round(anim.x), Math.round(hy), '#ff4d7a', '#ffb3c8');
    }
  }

  parts.forEach((p) => { ctx.globalAlpha = clamp(1 - p.life / p.max, 0, 1); R(p.x, p.y, p.s, p.s, p.c); });
  ctx.globalAlpha = 1;
  fireworks.forEach((f) => { R(f.x, f.y, 1, 2, '#fff'); R(f.x, f.y + 2, 1, 2, '#ffd76a'); });

  ctx.fillStyle = '#fff';
  flakes.forEach((f) => ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s));
  if (mode === 'finale') { ctx.globalAlpha = 0.18; R(0, 0, W, H, '#05021a'); ctx.globalAlpha = 1; }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

/* ============================================================
   boot
   ============================================================ */
$('s-for').textContent = 'A GIFT FOR ' + HER;
$('s-tip').textContent = `${N} little gifts are waiting for you, from the smallest to the biggest. Each one is a memory of us.`;
layout();
window.addEventListener('resize', () => { layout(); });
loadProgress();
if (GIFTS.every((g) => g.done)) { GIFTS.forEach((g) => { g.done = g.open = false; }); }
requestAnimationFrame(frame);

// tiny read-only hook used for automated testing
window.__xmas = () => ({ S, W, H, mode, busy, next: nextIdx(), gifts: GIFTS.map((g) => ({ x: g.slotX, w: g.w, h: g.h, done: g.done })), box: GIFTS.map(giftBox), anim: anim && anim.phase });

})();