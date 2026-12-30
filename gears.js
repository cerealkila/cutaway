// The gear trainer: engine model, sound, 3D views and screens.
import * as THREE from './three.module.min.js';
import { C, mat, box, rod, mini } from './models.js';
import { gear } from './scenes2.js';

/* ---------- The car ---------- */
// Speed in km/h that each gear reaches at 12,000 rpm. Example ratios, close to an F1 car's.
export const TOP = [0, 95, 130, 165, 200, 235, 270, 305, 342];
export const LIMIT = 12500, LIGHT0 = 9500, CLEAN_UP = 10800, LATE = 7600; // LATE: a change down that lands below this has lost its engine braking
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const CORNERS = [
  { n: 'Hairpin', g: 2, v: 90, run: 620 }, { n: 'Medium right', g: 4, v: 160, run: 480 }, { n: 'Chicane', g: 3, v: 130, run: 560 }, { n: 'Fast left', g: 6, v: 220, run: 600 },
  { n: 'Tight left', g: 2, v: 100, run: 640 }, { n: 'Sweeper', g: 5, v: 190, run: 520 }, { n: 'Fast kink', g: 7, v: 250, run: 700 }, { n: 'Last corner', g: 3, v: 125, run: 640 }
];
export const DRILLS = {
  learn: { t: 'Downshift school', d: 'Learn it one small step at a time. Six levels, from very slow to full speed. You move up only when you can repeat it.', runs: 1, shifts: 6 },
  up: { t: 'Changing up', d: 'Hold Go. Change up as the last lights come on. Twice from 1st to 8th.', runs: 2, shifts: 14 },
  down: { t: 'Changing down', d: 'You arrive at 325 km/h in 8th. Hold Brake and work down to 2nd. Three times.', runs: 3, shifts: 18 },
  corners: { t: 'Corners', d: 'Eight corners. Brake, find the right gear, then go. This is the one that feels like a lap.', runs: 1, shifts: 8 }
};

export class Sim {
  constructor(drill) { Object.assign(this, { drill, run: 0, good: 0, total: 0, rightGear: 0, wide: 0, log: [], over: false, time: 0, go: 0, brake: 0, cut: 0, limT: 0, msg: ['', ''], events: [], pause: 0 }); this.begin(); }
  begin() {
    this.limT = 0; this.cut = 0;
    if (this.drill === 'up') { this.v = 0; this.g = 1; this.say('Hold Go', ''); }
    else if (this.drill === 'down') { this.v = 325; this.g = 8; this.cruise = 1.6; this.say('Get ready to brake', ''); }
    else { this.v = this.v || 100; this.g = this.g || 2; this.i = 0; this.next(); this.say('Go', ''); }
  }
  next() { this.c = CORNERS[this.i]; this.dist = this.c.run; this.inCorner = 0; }
  say(t, k) { this.msg = [t, k]; this.msgAt = this.time; }
  rpmIn(g) { return 12000 * this.v / TOP[g]; }
  get rpm() { return clamp(this.rpmIn(this.g), 4000, LIMIT); }
  // Metres needed to slow from here to a corner's speed.
  need(to) { let v = this.v / 3.6, d = 0; const t = to / 3.6; while (v > t) { const a = 15 + 0.0045 * v * v; v -= a * 0.02; d += v * 0.02; } return d; }
  // What a good driver would do now: 'up', 'down' or nothing.
  cue() {
    if (this.over || this.pause > 0) return '';
    if (this.drill !== 'up' && this.brake && this.g > (this.c ? this.c.g : 2) && this.rpmIn(this.g - 1) < 11600) return 'down';
    if (this.c && this.inCorner > 0 && this.g > this.c.g && this.rpmIn(this.g - 1) < 11600) return 'down';
    if (this.go && !this.brake && this.g < 8 && this.rpm > 11150) return 'up';
    return '';
  }
  pedal() { if (this.over || this.pause > 0) return ''; if (this.drill === 'up') return 'go'; if (this.drill === 'down') return this.cruise > 0 ? '' : 'brake'; if (this.inCorner > 0) return ''; return this.v > this.c.v + 6 && this.dist < this.need(this.c.v) + 14 + this.v * 0.06 ? 'brake' : 'go'; }
  mark(ok, text) { if (this.drill !== 'corners') { this.total++; if (ok) this.good++; } else { this.total++; if (ok) this.good++; } this.log.push([ok, text]); this.say(text, ok ? 'good' : 'bad'); }
  up() {
    if (this.over || this.pause > 0 || this.cut > 0) return; if (this.g >= 8) { this.say('8th is the top gear', ''); return; } if (this.drill === 'down') { this.say('Wrong way. Change down', 'bad'); this.events.push('no'); return; }
    const r = this.rpm, late = this.limT > 0.14; if (this.inCorner > 0) { this.say('Wait for the exit', 'bad'); this.events.push('no'); return; }
    this.g++; this.cut = 0.045; this.events.push('up');
    if (r < CLEAN_UP) this.mark(false, `Early: ${(Math.round(r / 100) * 100).toLocaleString('en-GB')} rpm`); else if (late) this.mark(false, `Late: ${this.limT.toFixed(1)} s on the limiter`); else this.mark(true, 'Clean');
    this.limT = 0; if (this.drill === 'up' && this.g === 8) this.finish();
  }
  down() {
    if (this.over || this.pause > 0 || this.cut > 0) return; if (this.g <= 1) { this.say('1st is the lowest gear', ''); return; } if (this.drill === 'up') { this.say('Wrong way. Change up', 'bad'); this.events.push('no'); return; }
    const r = this.rpmIn(this.g - 1); if (r > LIMIT) { this.mark(false, 'Too soon: gearbox said no'); this.refused = (this.refused || 0) + 1; this.events.push('no'); return; }
    this.g--; this.cut = 0.03; this.limT = 0; this.events.push('down'); this.mark(r >= LATE, r >= LATE ? 'Clean' : 'Late: the revs had dropped too far');
    if (this.drill === 'down' && this.g === 2) this.finish();
  }
  finish() { this.pause = 1.5; }
  step(dt) {
    if (this.over) return; this.time += dt;
    if (this.pause > 0) { this.pause -= dt; if (this.drill === 'down') this.v = Math.max(60, this.v - dt * 40); if (this.pause <= 0) { this.run++; if (this.run >= DRILLS[this.drill].runs) this.over = true; else this.begin(); } return; }
    let go = this.go && !this.brake, brake = this.brake; if (this.cruise > 0 && this.drill === 'down') { this.cruise -= dt; if (this.cruise <= 0) this.say('Brake now', ''); this.v = 325; return; }
    this.cut = Math.max(0, this.cut - dt); let v = this.v / 3.6;
    if (this.inCorner > 0) {
      this.v += (this.c.v - this.v) * (1 - Math.exp(-dt * 6)); this.inCorner -= dt;
      if (this.inCorner <= 0) { const ok = this.g === this.c.g; if (ok) this.rightGear++; this.say(ok ? 'Right gear. Go!' : `That was a ${ord(this.c.g)} gear corner`, ok ? 'good' : 'bad'); this.i++; if (this.i >= CORNERS.length) this.finish(); else this.next(); }
      return;
    }
    const r = this.rpmIn(this.g), lim = r >= LIMIT - 20; let a = -0.0011 * v * v - 0.3;
    if (go && this.cut <= 0 && !lim) a += Math.min(12, 925 / Math.max(8, v)) * clamp(1 - Math.max(0, 10500 - (this.g === 1 ? Math.max(r, 9500) : r)) / 7500, 0.25, 1);
    if (brake) a -= 15 + 0.0034 * v * v; else if (!go) a -= 3 + r / 6000;
    if (lim) a = Math.min(a, -0.2); v = Math.max(0, v + a * dt); this.v = Math.min(v * 3.6, TOP[this.g] * LIMIT / 12000);
    if (lim && go) { this.limT += dt; if (this.limT > 0.25 && this.g < 8) this.say('On the limiter. Change up', 'bad'); }
    if (this.drill === 'down' && this.v < 62) { const miss = this.g - 2; this.total += miss; this.say(`${miss} ${miss === 1 ? 'gear' : 'gears'} missed`, 'bad'); this.finish(); }
    if (this.drill === 'corners') { this.dist -= v * dt; if (this.dist <= 0) { if (this.v > this.c.v + 22) { this.wide++; this.say('Too fast. You ran wide', 'bad'); this.events.push('no'); } this.inCorner = 1.5; } }
  }
  score() { const base = this.drill === 'corners' ? 0.5 * (this.good / Math.max(1, this.total)) + 0.5 * ((this.rightGear - this.wide * 0.5) / CORNERS.length) : this.good / Math.max(1, this.total); return clamp(Math.round(base * 100), 0, 100); }
}
// Six levels. Each adds one thing. A miss stops the run at once and shows where you clicked.
export const LEVELS = [
  { t: 'See the moment', d: 'The car brakes for you, very slowly. When all the shift lights are out, time stops and waits. Click Down. That is the moment to learn.', from: 8, n: 6, need: 2, k: 0.4 },
  { t: 'One gear', d: 'One change at a time, from any gear. Time no longer stops. Wait for the lights to go out, hear the tick, then click.', from: 0, n: 1, need: 5, k: 0.4 },
  { t: 'Three in a row', d: 'Click, let the lights come back, wait for them to go out, click again. Start to feel the beat.', from: 0, n: 3, need: 4, k: 0.5 },
  { t: 'You brake too', d: 'Now hold Brake yourself. All the way from 8th to 2nd.', from: 8, n: 6, need: 3, k: 0.55 },
  { t: 'Lights only', d: 'No bar, no tick, nearly full speed. Click as the last lights are going, not after. Keep an even beat.', from: 8, n: 6, need: 3, k: 0.8 },
  { t: 'The real thing', d: 'Full speed. The gears come about three a second, too fast to wait for each light. Keep the beat you learned and use the lights to check it. Three clean stops in a row.', from: 8, n: 6, need: 3, k: 1 }
];
export const OUT = LIGHT0; // revs at which the last light goes out: a safe click in every gear
export class School extends Sim {
  constructor(level) { super('down'); this.level = level; this.L = LEVELS[level - 1]; this.streak = 0; this.ease = 1; this.misses = { soon: 0, late: 0 }; this.fresh(); }
  begin() {}
  bot() { if (this.demo && this.pause <= 0 && this.cruise <= 0 && this.rpm <= OUT && this.g > this.to) this.down(); }
  get slow() { return this.L ? this.L.k * (this.level === 6 ? 1 : this.ease) : 1; }
  get auto() { return this.level < 4; }
  fresh() { const n = this.L.n; this.g = this.L.from || n + 2 + Math.floor(Math.random() * (7 - n)); this.to = this.g - n; this.v = TOP[this.g] * 0.98; this.cruise = 0.7 * this.slow; this.hit = null; this.ticked = false; this.failed = false; this.say('Get ready', ''); }
  // Highest and lowest revs at which a change down is clean from the current gear.
  window() { const k = TOP[this.g - 1] / TOP[this.g]; return [LATE * k, LIMIT * k]; }
  get waiting() { return this.level === 1 && this.pause <= 0 && this.cruise <= 0 && this.rpm <= OUT; }
  cue() { return !this.over && this.pause <= 0 && this.cruise <= 0 && this.level < 4 && this.rpm <= OUT ? 'down' : ''; }
  pedal() { return !this.auto && !this.over && this.pause <= 0 && this.cruise <= 0 ? 'brake' : ''; }
  up() { this.say('Only Down is needed here', ''); }
  down() {
    if (this.over || this.pause > 0) return; if (this.cruise > 0) { this.say('Not yet. Wait for the braking', ''); return; }
    const r = this.rpm, [lo, hi] = this.window(); if (r > hi) return this.miss('soon', r); if (r < lo) return this.miss('late', r);
    this.hit = { r, ok: true, w: [lo, hi] }; this.hitAt = this.time; this.g--; this.ticked = false; this.events.push('down'); this.say(r > OUT ? 'Clean, but a little eager' : 'Clean', 'good');
    if (this.g === this.to) { this.streak++; this.ease = Math.min(1, this.ease / 0.85); this.pause = 1.1 * this.slow; if (this.demo || this.streak >= this.L.need) this.passed = true; }
  }
  miss(why, r) { this.misses[why]++; this.hit = { r, ok: false, w: this.window() }; this.failed = true; this.streak = 0; this.ease = Math.max(0.6, this.ease * 0.85); this.events.push('no'); this.say(why === 'soon' ? `Too soon. ${Math.max(1, Math.ceil((r - OUT) / 160))} lights were still on` : 'Too late. Click as the last light goes', 'bad'); this.pause = 2.2 * this.slow; }
  step(dt) {
    if (this.over) return; this.time += dt;
    if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) { if (this.passed) this.over = true; else this.fresh(); } return; }
    if (this.cruise > 0) { this.cruise -= dt; if (this.cruise <= 0) this.say(this.auto ? 'Braking for you' : 'Hold Brake', ''); return; }
    if (this.auto || this.demo) this.brake = 1; if (!this.brake) return; if (this.demo) this.bot(); if (this.waiting) { if (this.msg[0] !== 'Lights out. Click Down') this.say('Lights out. Click Down', 'good'); this.tick1(); return; }
    let v = this.v / 3.6; v -= (15.3 + 0.0045 * v * v) * dt; this.v = v * 3.6; if (this.rpm <= OUT) this.tick1(); if (this.rpm < this.window()[0]) this.miss('late', this.rpm);
  }
  tick1() { if (!this.ticked) { this.ticked = true; if (this.level < 5) this.events.push('tick'); } }
}
export const ord = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');

/* ---------- The sound: made in code, no recordings ---------- */
export class Sound {
  constructor() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    const x = this.x = new A(), n = 40, re = new Float32Array(n), im = new Float32Array(n);
    // One full engine cycle. A V6 fires six times in it, so harmonics 6, 12 and 18 carry the note.
    for (const [k, a] of [[1, 0.05], [2, 0.06], [3, 0.42], [4, 0.08], [6, 1], [7, 0.07], [9, 0.34], [12, 0.55], [15, 0.2], [18, 0.32], [21, 0.1], [24, 0.2], [30, 0.12], [36, 0.07]]) { im[k] = a * Math.cos(k); re[k] = a * Math.sin(k); }
    const w = x.createPeriodicWave(re, im), mix = x.createGain(); mix.gain.value = 0.5; this.o = [0, 7].map(d => { const o = x.createOscillator(); o.setPeriodicWave(w); o.detune.value = d; o.connect(mix); o.start(); return o; });
    const sh = x.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) cv[i] = Math.tanh((i / 511.5 - 1) * 2.6); sh.curve = cv; this.lp = x.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 0.8;
    this.eng = x.createGain(); this.eng.gain.value = 0; mix.connect(sh); sh.connect(this.lp); this.lp.connect(this.eng);
    const b = this.nb = x.createBuffer(1, x.sampleRate, x.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ns = x.createBufferSource(); ns.buffer = b; ns.loop = true; this.bp = x.createBiquadFilter(); this.bp.type = 'bandpass'; this.bp.Q.value = 1.1; this.ng = x.createGain(); this.ng.gain.value = 0; ns.connect(this.bp); this.bp.connect(this.ng); ns.start();
    this.wh = x.createOscillator(); this.wh.type = 'triangle'; this.wg = x.createGain(); this.wg.gain.value = 0; this.wh.connect(this.wg); this.wh.start();
    this.out = x.createGain(); this.out.gain.value = 0.55; const c = x.createDynamicsCompressor(); for (const q of [this.eng, this.ng, this.wg]) q.connect(this.out); this.out.connect(c); c.connect(x.destination);
  }
  wake() { if (this.x && this.x.state !== 'running') this.x.resume().catch(() => {}); }
  mute(on) { if (this.x) this.out.gain.setTargetAtTime(on ? 0 : 0.55, this.x.currentTime, 0.02); }
  set(rpm, go, brake, cut, lim, v, quiet) {
    if (!this.x) return; const t = this.x.currentTime, f = rpm / 120, chop = lim && Math.floor(t * 26) % 2 ? 0.15 : 1, q = quiet ? 0 : 1;
    for (const o of this.o) o.frequency.setTargetAtTime(f, t, 0.012); this.lp.frequency.setTargetAtTime(go ? 1800 + rpm * 0.42 : 700 + rpm * 0.14, t, 0.03);
    this.eng.gain.setTargetAtTime(q * chop * (cut ? 0.05 : go ? 0.5 : brake ? 0.3 : 0.24), t, 0.008); this.bp.frequency.setTargetAtTime(f * 9, t, 0.02); this.ng.gain.setTargetAtTime(q * (go ? 0.13 : 0.06), t, 0.03);
    this.wh.frequency.setTargetAtTime(300 + v * 9, t, 0.03); this.wg.gain.setTargetAtTime(q * (0.008 + v / 340 * 0.022), t, 0.05);
  }
  burst(freq, len, vol, type = 'bandpass') { if (!this.x) return; const t = this.x.currentTime, s = this.x.createBufferSource(), f = this.x.createBiquadFilter(), g = this.x.createGain(); s.buffer = this.nb; f.type = type; f.frequency.value = freq; f.Q.value = 0.7; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.5, len + 0.02); }
  tick() { if (!this.x) return; const t = this.x.currentTime, o = this.x.createOscillator(), g = this.x.createGain(); o.frequency.value = 1760; g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.1); }
  play(e) { if (e === 'tick') this.tick(); else if (e === 'up') { this.burst(1500, 0.08, 3.4); this.burst(260, 0.11, 3.2, 'lowpass'); } else if (e === 'down') { this.burst(620, 0.1, 2.6); this.burst(180, 0.13, 3.4, 'lowpass'); } else { this.burst(140, 0.18, 6, 'lowpass'); } }
  close() { if (this.x) this.x.close().catch(() => {}); this.x = null; }
}

/* ---------- 3D views ---------- */
function boxScene(sim) { // eight pairs of gears on two shafts, always turning together. The locked pair is the gear you are in.
  const g = new THREE.Group(), S = 0.86, pairs = [], idle = mat(0xc4cbcc), idle2 = mat(0x8f999e), on = mat(C.yellow), on2 = mat(C.cut); g.add(rod([0, 0.95, -1.75], [0, 0.95, 1.75], 0.05, mat(C.ink)), rod([S, 0.95, -1.75], [S, 0.95, 1.75], 0.05, mat(C.ink)));
  for (let i = 1; i <= 8; i++) { const r = TOP[i] / 230, a = S * r / (1 + r), b = S - a, A = gear(Math.round(a * 44), a, idle, 0.2), B = gear(Math.round(b * 44), b, idle2, 0.2), z = (4.5 - i) * 0.41; A.position.set(0, 0.95, z); B.position.set(S, 0.95, z); g.add(A, B); pairs.push({ A, B, r: a / b }); }
  let t = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { group: g, view: { yaw: 0.72, pitch: 0.5, target: [S / 2, 0.86, 0], wide: 2.15, tall: 1.12 }, tags: [{ at: () => new THREE.Vector3(S / 2, 1.72, (4.5 - sim().g) * 0.41), text: () => ord(sim().g) }],
    update(dt) { const s = sim(); if (!calm) t += dt * s.rpm / 12000 * 9; pairs.forEach((p, i) => { p.A.rotation.z = -t; p.B.rotation.z = t * p.r; const me = i + 1 === s.g; p.A.material = me ? on : idle; p.B.material = me ? on2 : idle2; }); return true; } };
}
function roadScene(sim) {
  const g = new THREE.Group(), road = box(44, 0.05, 3.4, mat(0x4a5157, { roughness: 1 }), 14, -0.025, 0); road.castShadow = false; g.add(road); const c = mini(C.cut); c.position.x = 2.3; c.scale.setScalar(1.15); g.add(c);
  const dash = Array.from({ length: 24 }, () => { const d = box(0.7, 0.01, 0.07, mat(0xffffff), 0, 0.006, 0); d.castShadow = false; g.add(d); return d; }), kerb = Array.from({ length: 44 }, (_, i) => { const k = box(1, 0.05, 0.22, mat(i % 2 ? C.cut : 0xffffff), 0, 0.02, i < 22 ? -1.75 : 1.75); k.castShadow = false; g.add(k); return k; });
  const boards = [100, 50].map(m => { const b = box(0.06, 0.62, 0.7, mat(m === 100 ? C.yellow : C.cut), 0, 0.75, -2.35), p = box(0.05, 0.5, 0.05, mat(C.ink), 0, 0.22, -2.35); g.add(b, p); return { m, b, p }; }); let x = 0, turn = 0;
  return { group: g, view: { yaw: Math.PI, pitch: 0.24, target: [2.7, 0.42, 0], wide: 1.05, tall: 0.95 }, tags: [],
    update(dt) { const s = sim(), k = 0.12, mv = s.over || s.pause > 0 ? 0 : s.v / 3.6 * dt * k * (s.slow || 1); x += mv; dash.forEach((d, i) => { d.position.x = ((i * 1.75 - x) % 42 + 42) % 42 - 6; }); kerb.forEach((q, i) => { q.position.x = (((i % 22) * 2 - x) % 44 + 44) % 44 - 7; });
      for (const b of boards) { const X = (s.dist - b.m) * k + 2.3; b.b.visible = b.p.visible = s.inCorner <= 0 && X > -5 && X < 34; b.b.position.x = b.p.position.x = X; }
      const w = s.inCorner > 0 ? (/left|Chicane|Sweeper/.test(s.c.n) ? 1 : -1) : 0; turn += (w - turn) * Math.min(1, dt * 5); c.rotation.y = turn * 0.4; c.rotation.x = turn * 0.05; for (const q of c.userData.w) q.rotation.y -= mv * 8; return true; } };
}

/* ---------- Screens ---------- */
const $ = (s, r = document) => r.querySelector(s);
const svgI = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BACK = svgI('M15 5l-7 7 7 7'), SQ = svgI('M5 5h14v14H5z'), CR = svgI('M5 5l14 14M19 5L5 19'), SPK = svgI('M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6'), MUT = svgI('M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6');
export const TONE = '#e9775f';
const best = (store, k) => { const s = store.get('game:' + k); return s ? s.best : null; };

export function gearsHome(page, store) {
  page.className = 'gearsHome';
  page.innerHTML = `<header class="top"><a class="round" href="#garage" aria-label="Back to the garage">${BACK}</a><h1>Gear trainer</h1></header>
    <p class="intro">Practise manual gears by ear and by the shift lights. No steering, just timing.</p>
    <nav class="drills" aria-label="Drills">${Object.entries(DRILLS).map(([k, d]) => `<a href="#gears-${k}"><b>${d.t}</b><small>${d.d}</small><em>${k === 'learn' ? (best(store, k) ? (best(store, k) >= 6 ? 'All 6 levels passed' : `Level ${best(store, k) + 1} of 6`) : 'Start here') : best(store, k) === null ? 'No score yet' : 'Best ' + best(store, k) + '%'}</em></a>`).join('')}</nav>
    <div class="paper"><h2>Changing up</h2><p>The engine pulls hardest near the top of its revs. Change up as the last shift lights come on, at about 11,500 to 12,000 rpm. Sooner and the revs drop too low. Later and it hits the limiter, stutters and stops gaining speed.</p>
      <h2>Changing down</h2><p>Brake first, then change down one gear at a time, each time as the last lights go out. When you brake hard they come about three a second, so learn the beat slowly first and use the lights to check it. If you ask too soon, the lower gear would spin the engine too fast, so the gearbox refuses. Listen for the note: it falls, you click, it jumps back up.</p>
      <h2>Which gear?</h2><p>Slow hairpins are usually 1st or 2nd. Medium corners are 3rd to 5th. Fast ones are 6th or higher. Be in the gear before you turn in.</p>
      <h2>On your PlayStation</h2><div class="map"><p><b>R2</b> Go</p><p><b>L2</b> Brake</p><p><b>${CR}</b> Gear up</p><p><b>${SQ}</b> Gear down</p></div>
      <p>Those are the usual controller buttons in EA’s F1 games. In the assists menu, set the gearbox to manual. If your game offers suggested gears, turn that on at first. Start in Time Trial, where nobody can hit you. The exact revs and gears change with the car and the track, so trust the lights in the game over the numbers here.</p>
      <h2>If you have the controller</h2><p>Pair it with your iPhone in Bluetooth settings and press a button on it during a drill. If your iPhone passes it through, the same four buttons will work here.</p></div>`;
}

export function gearsDrill(page, store, stage, holder, drill) {
  const school = drill === 'learn'; let level = school ? Math.min(6, (best(store, 'learn') || 0) + 1) : 0; const make = () => school ? new School(level) : new Sim(drill);
  const D = DRILLS[drill], scores = () => best(store, drill); let help = true, sim = make(), on = false, snd = null, muted = false, raf = 0, last = 0, held = { go: 0, brake: 0 }, pad = {}, done = false, lm = '';
  try { help = localStorage.getItem('cutaway-help') !== 'off'; muted = localStorage.getItem('cutaway-mute') === 'on'; } catch (e) {}
  page.className = 'drill';
  page.innerHTML = `<header class="top"><a class="round" href="#gears" aria-label="Back to the gear trainer">${BACK}</a><h1>${D.t}</h1><button type="button" class="round" id="mute" aria-label="Sound" aria-pressed="${!muted}">${muted ? MUT : SPK}</button></header>
    <div class="slot"></div>
    <div class="dash"><div class="lights" aria-hidden="true">${'<i></i>'.repeat(15)}</div><div class="zone" aria-hidden="true" hidden><i class="win"></i><i class="nd"></i><i class="mk"></i><span>late</span><span>click here</span><span>too soon</span></div><div class="nums"><p><b id="kmh">0</b><span>km/h</span></p><strong id="gear" aria-label="Gear">1</strong><p><b id="rpm">0</b><span>rpm</span></p></div></div>
    <p class="call" id="call"></p><p class="msg" id="msg"></p>
    <div class="pads"><div class="pedals"><button type="button" data-k="brake"><small>L2</small>Brake</button><button type="button" data-k="go"><small>R2</small>Go</button></div>
      <div class="shift"><button type="button" data-k="down">${SQ}Down</button><button type="button" data-k="up">${CR}Up</button></div></div>
    <div class="sheet"><div><h2></h2><p class="big2"></p><p class="txt"></p><div class="ctl2" role="group" aria-label="Help"><button type="button" data-h="1">Help on</button><button type="button" data-h="0">Help off</button></div><p class="hint"></p><button type="button" class="big" id="startB">Start</button>${school ? '<button type="button" class="line" id="demoB">Show me first</button>' : ''}<a href="#gears">All drills</a></div></div>`;
  $('.slot', page).replaceWith(holder);
  if (stage) { stage.show(drill === 'corners' ? roadScene(() => sim) : boxScene(() => sim), TONE); $('canvas', holder).setAttribute('aria-label', drill === 'corners' ? 'Your car on the road' : 'A gearbox with eight pairs of gears. The coloured pair is the one in use.'); $('canvas', holder).style.touchAction = 'none'; }
  const el = { l: [...page.querySelectorAll('.lights i')], k: $('#kmh', page), g: $('#gear', page), r: $('#rpm', page), c: $('#call', page), m: $('#msg', page), sheet: $('.sheet', page) }, B = Object.fromEntries([...page.querySelectorAll('[data-k]')].map(b => [b.dataset.k, b]));
  const put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const setHelp = v => { help = v; try { localStorage.setItem('cutaway-help', v ? 'on' : 'off'); } catch (e) {} page.querySelectorAll('[data-h]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.h === '1') === v))); put($('.hint', page), v ? 'Slower, and the right button lights up. Scores are not saved.' : 'Full speed, no prompts. Your best score is saved.'); };
  const sheet = (h, big, txt, btn) => { put($('.sheet h2', page), h); put($('.big2', page), big); put($('.txt', page), txt); put($('#startB', page), btn); el.sheet.hidden = false; };
  page.querySelectorAll('[data-h]').forEach(b => b.addEventListener('click', () => setHelp(b.dataset.h === '1'))); setHelp(help);
  const zone = $('.zone', page), X = r => clamp((r - 6500) / 6000 * 100, 0, 100);
  const levels = () => { const top = Math.min(6, (best(store, 'learn') || 0) + 1), box = $('.ctl2, .lv', page); box.className = 'lv'; box.setAttribute('aria-label', 'Level'); box.innerHTML = LEVELS.map((q, i) => `<button type="button" data-l="${i + 1}" aria-pressed="${i + 1 === level}" ${i + 1 > top ? 'disabled' : ''}>${i + 1}</button>`).join(''); box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { level = +b.dataset.l; intro(); })); };
  const intro = () => { const q = LEVELS[level - 1]; sheet(`Level ${level}: ${q.t}`, '', q.d, 'Start'); put($('.hint', page), `Pass it by getting ${q.need} in a row. ${level < 6 ? 'Miss, and it slows down a little to help.' : 'This one never slows down.'}`); levels(); };
  if (school) intro(); else sheet(D.t, '', D.d + (drill === 'corners' ? ' The board tells you the gear.' : ''), 'Start');
  const begin = demo => { if (!snd) snd = new Sound(); snd.wake(); snd.mute(muted); sim = make(); if (school) { help = level < 5; sim.demo = demo === true; } else sim.slow = help ? 0.55 : 1; page.classList.toggle('auto', school && level < 4); held = { go: 0, brake: 0 }; done = false; on = true; el.sheet.hidden = true; last = 0; };
  $('#startB', page).addEventListener('click', () => begin()); if (school) $('#demoB', page).addEventListener('click', () => begin(true));
  $('#mute', page).addEventListener('click', e => { muted = !muted; try { localStorage.setItem('cutaway-mute', muted ? 'on' : 'off'); } catch (x) {} const b = e.currentTarget; b.innerHTML = muted ? MUT : SPK; b.setAttribute('aria-pressed', String(!muted)); if (snd) { snd.wake(); snd.mute(muted); } });
  const act = (k, dn) => { if (!on || sim.demo) return; if (k === 'go' || k === 'brake') held[k] = dn ? 1 : 0; else if (dn) sim[k](); };
  // The two pedals share one thumb: slide between them without lifting.
  const ped = $('.pedals', page), owner = new Map(), over = e => { const r = B.brake.getBoundingClientRect(); return e.clientY < r.bottom + 4 ? 'brake' : 'go'; }, sync = () => { const s = new Set(owner.values()); act('go', s.has('go')); act('brake', s.has('brake')); };
  ped.addEventListener('pointerdown', e => { e.preventDefault(); if (snd) snd.wake(); owner.set(e.pointerId, over(e)); try { ped.setPointerCapture(e.pointerId); } catch (x) {} sync(); }); ped.addEventListener('pointermove', e => { if (owner.has(e.pointerId)) { owner.set(e.pointerId, over(e)); sync(); } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) ped.addEventListener(n, e => { if (owner.delete(e.pointerId)) sync(); });
  for (const k of ['up', 'down']) B[k].addEventListener('pointerdown', e => { e.preventDefault(); act(k, true); });
  const KEY = { ArrowUp: 'go', ArrowDown: 'brake', w: 'go', s: 'brake', x: 'up', z: 'down', ArrowRight: 'up', ArrowLeft: 'down' }, key = e => { const k = KEY[e.key]; if (!k || !on || e.repeat && k !== 'go' && k !== 'brake') return; e.preventDefault(); act(k, e.type === 'keydown'); };
  const stop = e => { if (e.cancelable && !e.target.closest('a,header,.sheet')) e.preventDefault(); }, hide = () => { if (document.hidden) { owner.clear(); held = { go: 0, brake: 0 }; if (snd) snd.set(4000, 0, 0, 0, 0, 0, true); } else last = 0; };
  addEventListener('keydown', key); addEventListener('keyup', key); page.addEventListener('touchmove', stop, { passive: false }); page.addEventListener('contextmenu', stop); document.addEventListener('visibilitychange', hide);
  const gamepad = () => { const p = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null; if (!p) return; const d = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.25)); for (const [i, k] of [[7, 'go'], [6, 'brake'], [0, 'up'], [2, 'down']]) { const n = d(i); if (n !== !!pad[k]) { pad[k] = n; if (!on && n && k === 'up') { begin(); return; } act(k, n); } } };
  const end = () => {
    on = false; done = true; if (snd) snd.set(4000, 0, 0, 0, 0, 0, true);
    if (sim.demo) { intro(); put($('.sheet h2', page), 'Your turn'); return; }
    if (school) { store.record('game:learn', level); const m = sim.misses, was = level; if (level < 6) { level++; intro(); put($('.sheet h2', page), `Level ${was} passed`); put($('.txt', page), `${m.soon + m.late ? `Misses on the way: ${m.soon} too soon, ${m.late} too late. ` : 'Not one miss. '}Next is ${LEVELS[level - 1].t.toLowerCase()}. ${LEVELS[level - 1].d}`); put($('#startB', page), `Start level ${level}`); } else { intro(); put($('.sheet h2', page), 'You have got it'); put($('.txt', page), 'Three clean stops in a row at full speed. Now try Corners with Help off, where you also choose when to brake.'); put($('#startB', page), 'Do it again'); } return; }
    const n = sim.score(), old = scores(); if (!help) store.record('game:' + drill, n); const x = drill === 'corners' ? `Right gear in ${sim.rightGear} of 8 corners. ${sim.good} of ${sim.total} changes clean${sim.wide ? `, and ${sim.wide} too fast` : ''}.` : `${sim.good} of ${sim.total} changes clean.`;
    const why = sim.log.filter(q => !q[0]).map(q => q[1].split(':')[0]), e = why.filter(w => w === 'Early').length, l = why.filter(w => w === 'Late').length;
    sheet(n >= 90 ? 'Superb' : n >= 70 ? 'Getting there' : 'Keep at it', n + '%', `${x} ${sim.refused > Math.max(e, l) ? 'You asked for some gears too soon. Let the speed fall first.' : e > l ? 'Most misses were early. Wait for the last lights.' : l ? 'Most misses were late. Click sooner.' : ''} ${help ? (n >= 80 ? 'Try it with Help off.' : '') : old === null || n > old ? 'New best score.' : `Your best is ${old}%.`}`, 'Go again');
    if (snd) snd.set(4000, 0, 0, 0, 0, 0, true);
  };
  const draw = () => {
    const s = sim, r = s.rpm, lit = r >= 12150 ? 15 : clamp(Math.ceil((r - LIGHT0) / (11900 - LIGHT0) * 15), 0, 15), fl = r > 12150 && Math.floor(performance.now() / 60) % 2; el.l.forEach((q, i) => { q.className = i < lit && !fl ? (i < 5 ? 'a' : i < 10 ? 'b' : 'c') : ''; });
    put(el.k, String(Math.round(s.v))); put(el.g, String(s.g)); put(el.r, (Math.round(r / 100) * 100).toLocaleString('en-GB')); const cue = help && on ? s.cue() : '', p = help && on ? s.pedal() : '';
    B.up.classList.toggle('now', cue === 'up'); B.down.classList.toggle('now', cue === 'down'); B.go.classList.toggle('now', p === 'go' && !held.go); B.brake.classList.toggle('now', p === 'brake' && !held.brake); B.go.classList.toggle('on', !!held.go); B.brake.classList.toggle('on', !!held.brake);
    if (s.drill === 'corners') { const br = on && s.inCorner <= 0 && s.pedal() === 'brake'; put(el.c, s.inCorner > 0 ? `${s.c.n}: hold on` : br ? `Brake! ${ord(s.c.g)} gear` : `${s.c.n}: ${ord(s.c.g)} gear, ${s.c.v} km/h, ${Math.max(0, Math.round(s.dist / 10) * 10)} m`); el.c.classList.toggle('hot', br); } else if (school) { put(el.c, s.demo ? 'Watch and listen' : `Level ${level}: ${s.streak} of ${s.L.need} in a row`); B.down.classList.toggle('on', !!s.demo && s.hitAt !== undefined && s.time - s.hitAt < 0.1); zone.hidden = level > 4 && !s.failed; if (!zone.hidden) { const [lo, hi] = s.pause > 0 && s.hit ? s.hit.w : s.window(), z = zone.style; z.setProperty('--a', X(lo) + '%'); z.setProperty('--b', X(hi) + '%'); z.setProperty('--n', X(s.failed ? s.hit.r : s.rpm) + '%'); z.setProperty('--m', s.hit ? X(s.hit.r) + '%' : '-9%'); zone.dataset.s = s.hit ? s.hit.ok ? 'ok' : 'no' : ''; } } else put(el.c, `Run ${Math.min(s.run + 1, D.runs)} of ${D.runs}`);
    if (lm !== s.msg[0] + s.msgAt) { lm = s.msg[0] + s.msgAt; el.m.textContent = s.msg[0]; el.m.className = 'msg ' + s.msg[1]; }
  };
  const tick = dt => { gamepad(); if (on) { sim.go = held.go; sim.brake = held.brake; let q = dt * sim.slow; while (q > 0) { sim.step(Math.min(q, 0.008)); q -= 0.008; } for (const e of sim.events.splice(0)) if (snd) snd.play(e); if (snd) snd.set(sim.rpm, sim.go && !sim.brake || sim.cruise > 0 && drill !== 'corners', sim.brake, sim.cut > 0, sim.limT > 0 && sim.rpm > LIMIT - 60, sim.v, document.hidden); if (sim.over) end(); } draw(); };
  const loop = now => { raf = requestAnimationFrame(loop); const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; tick(dt); }; raf = requestAnimationFrame(loop);
  window.__gears = { sim: () => sim, tick, act, freeze: () => cancelAnimationFrame(raf), playing: () => on, sound: () => snd };
  return () => { cancelAnimationFrame(raf); if (snd) snd.close(); removeEventListener('keydown', key); removeEventListener('keyup', key); page.removeEventListener('touchmove', stop); page.removeEventListener('contextmenu', stop); document.removeEventListener('visibilitychange', hide); delete window.__gears; };
}
