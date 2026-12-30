// 3D scenes for the rest of the course. Numbers marked "example" in the lessons are illustrations, not team data.
import * as THREE from './three.module.min.js';
import { C, M, mat, mesh, box, rod, tube, loft, wing, wheel, car, mini, arrow, dashes, WHEELS } from './models.js';
import { V, clamp, ease, calm, flow, rnd, garage } from './scenes.js';

const PI = Math.PI, G = () => new THREE.Group();
const range = (id, label, min, max, step, unit) => ({ type: 'range', id, label, min, max, step, unit });
const pick = (id, label, ...options) => ({ type: 'pick', id, label, options });
const glass = (c, o = 0.16) => mat(c, { transparent: true, opacity: o, depthWrite: false });
const slab = (w, d, c, y = 0) => { const b = box(w, 0.06, d, mat(c, { roughness: 1 }), 0, y - 0.03, 0); return b; };
const cyl = (r, h, m, x = 0, y = 0, z = 0, n = 36) => { const c = mesh(new THREE.CylinderGeometry(r, r, h, n), m); c.position.set(x, y, z); return c; };
const ball = (r, m, x = 0, y = 0, z = 0) => { const s = mesh(new THREE.SphereGeometry(r, 28, 18), m); s.position.set(x, y, z); return s; };
const pct = x => Math.round(x * 100) + '%';

// Rising columns with labels, for comparing amounts.
function columns(g, names, colors, { gap = 0.75, w = 0.46, x0 = null, z = 0 } = {}) {
  const X = x0 === null ? (names.length - 1) * gap / 2 : -x0; gap = -gap; // seen from the front, left to right
  const bars = names.map((_, i) => { const b = box(w, 1, w, mat(colors[i % colors.length]), 0, 0, X + i * gap); b.position.x = z; g.add(b); return b; });
  const now = names.map(() => 0.01), to = names.map(() => 0.01), val = names.map(() => '');
  return {
    bars, set(i, h, text) { to[i] = Math.max(0.01, h); val[i] = text || ''; },
    step(dt) { bars.forEach((b, i) => { now[i] = ease(now[i], to[i], calm() ? 9 : dt, 9); b.scale.y = now[i]; b.position.y = now[i] / 2; }); },
    tags: names.flatMap((n, i) => [{ at: () => V(z, now[i] + 0.16, X + i * gap), text: () => val[i] }, { at: () => V(z + w * 0.9, -0.02, X + i * gap), text: () => n }])
  };
}
const FRONT = { yaw: 0.42, pitch: 0.24 };

/* ---------- The basics ---------- */
function friction() {
  const g = G(), s = { press: 0.4, push: 0.3, on: 'Road' }; g.add(slab(3, 1.8, 0x4a5157)); const ice = box(3, 0.012, 1.8, glass(0xd8f0fb, 0.9), 0, 0.006, 0); g.add(ice);
  const b = box(0.8, 0.42, 0.55, mat(C.air), 0, 0.23, 0); g.add(b); const A = arrow(C.yellow), D = arrow(C.white), F = arrow(C.cut); g.add(A, D, F); let x = 0;
  const lim = () => (s.on === 'Road' ? 1 : 0.12) * (0.15 + s.press * 0.85);
  return { group: g, state: s, view: { yaw: 1.15, pitch: 0.3, target: [0, 0.42, 0], wide: 1.6, tall: 0.95, ground: -0.06 },
    controls: [range('press', 'Press down', 0, 1, 0.01), range('push', 'Push', 0, 1, 0.01), pick('on', 'Surface', 'Road', 'Ice')],
    read: () => s.push > lim() ? { big: 'Slides', small: 'The push beats the friction.', bad: true } : { big: 'Holds', small: `Friction can hold ${pct(lim())} of a full push here.` },
    tags: [{ at: () => V(x - 0.62 - s.push * 0.8, 0.24, 0), text: () => 'push' }, { at: () => V(x, 0.78 + s.press * 0.55, 0), text: () => 'press' }],
    update(dt) { const go = s.push > lim(); ice.visible = s.on === 'Ice'; x = go ? x + dt * (0.3 + (s.push - lim()) * 1.6) : ease(x, 0, dt, 3); if (x > 1.3) x = -1.1; b.position.x = x;
      A.userData.set(V(x - 0.42 - s.push * 0.8, 0.24, 0), V(1, 0, 0), s.push * 0.8); D.userData.set(V(x, 0.48 + 0.15 + s.press * 0.55, 0), V(0, -1, 0), 0.15 + s.press * 0.55); F.userData.set(V(x + 0.42 + Math.min(s.push, lim()) * 0.8, 0.06, 0.1), V(-1, 0, 0), Math.min(s.push, lim()) * 0.8); return true; } };
}

function mechgrip() {
  const g = G(), s = { springs: 'Just right' }, m = M(), w = wheel(0.28, m, { slice: 1.1, start: 3.6 }), body = box(0.9, 0.16, 0.5, m.paint, 0, 1.15, 0); g.add(w, body);
  const coil = tube(Array.from({ length: 60 }, (_, i) => [Math.cos(i * 0.63) * 0.09, i / 59, Math.sin(i * 0.63) * 0.09]), 0.018, m.yellow, 160); g.add(coil);
  const n = 70, road = new THREE.InstancedMesh(new THREE.BoxGeometry(0.052, 0.4, 0.9), mat(0x4a5157, { roughness: 1 }), n), o = new THREE.Object3D(); road.receiveShadow = true; road.frustumCulled = false; g.add(road);
  const K = { Floppy: [9e3, 150], 'Just right': [2e4, 1200], 'Rock hard': [2.5e5, 1500] }; let t = 0, yu = 0, vu = 0, yb = 0, vb = 0, on = 1;
  const h = x => 0.0092 * Math.sin(x * 5.2) + 0.0065 * Math.sin(x * 12.7 + 1);
  const sim = d => { const [k, c] = K[s.springs], N = Math.max(0, 260e3 * (h(t * 5.5) - yu) + 1800), F = k * (yu - yb) + c * (vu - vb); vu += d * ((N - F - 1800) / 26); vb += d * (F / 160); yu += d * vu; yb += d * vb; t += d; on += (d / 1.2) * ((N > 0 ? 1 : 0) - on); };
  return { group: g, state: s, live: true, on: () => on, sim, view: { yaw: 1.25, pitch: 0.2, target: [0, 0.62, 0], wide: 1.35, tall: 0.9, ground: null },
    controls: [pick('springs', 'Springs', 'Floppy', 'Just right', 'Rock hard')],
    read: () => ({ big: pct(on), small: 'of the time the tyre is touching this bumpy road.', bad: on < 0.85, good: on > 0.97 }), tags: [],
    update(dt) { const N = Math.round(Math.min(dt, 0.05) / 0.0002); for (let i = 0; i < N; i++) sim(0.0002);
      w.position.y = 0.356 + yu * 4; body.position.y = 1.15 + yb * 4; const a = w.position.y + 0.05, b = body.position.y - 0.08; coil.position.y = a; coil.scale.y = Math.max(0.1, b - a); if (!calm()) w.userData.spin.rotation.z = -t * 5;
      for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 3.4; o.position.set(x, h(t * 5.5 + x * 0.35) * 4 - 0.2, 0); o.updateMatrix(); road.setMatrixAt(i, o.matrix); } road.instanceMatrix.needsUpdate = true; return true; } };
}

export const lapTime = (wingSize, track) => { const [c, l] = track === 'Twisty' ? [58, 22] : [26, 54]; return [c / Math.sqrt(1 + 0.55 * wingSize), l * (1 + 0.02 * wingSize + 0.3 * wingSize * wingSize)]; };
function efficiency() {
  const g = G(), s = { wing: 0.5, track: 'Twisty' }, k = columns(g, ['corners', 'straights'], [C.yellow, C.air], { x0: 0.75, gap: 0.75 }), c = mini(); c.scale.setScalar(1.5); c.position.set(0, 0, 0.75); c.rotation.y = 0.5; g.add(c); const rw = c.children[5];
  const best = t => { let b = 0; for (let i = 0; i <= 100; i++) { const a = lapTime(i / 100, t), q = lapTime(b, t); if (a[0] + a[1] < q[0] + q[1]) b = i / 100; } return b; };
  return { group: g, state: s, view: { ...FRONT, target: [0, 0.62, -0.15], wide: 1.85, tall: 1.05 }, controls: [range('wing', 'Wing size', 0, 1, 0.01), pick('track', 'Track', 'Twisty', 'Long straights')],
    read() { const [a, b] = lapTime(s.wing, s.track), [x, y] = lapTime(best(s.track), s.track), d = a + b - x - y; return { big: (a + b).toFixed(1) + ' s', small: d < 0.06 ? 'That is the fastest wing for this track.' : `Example lap. The best wing here is ${d.toFixed(1)} s faster.`, good: d < 0.06 }; },
    tags: k.tags, update(dt) { const [a, b] = lapTime(s.wing, s.track); k.set(0, a / 50, a.toFixed(1) + ' s'); k.set(1, b / 50, b.toFixed(1) + ' s'); k.step(dt); rw.scale.set(1 + s.wing * 1.2, 1 + s.wing * 3.5, 1); rw.position.y = 0.26 + s.wing * 0.05; return true; } };
}

export const driveForce = v => { const u = v / 3.6; return { grip: 1.6 * (4700 + 1.5 * u * u), power: 740e3 / u }; };
function traction() {
  const g = G(), s = { throttle: 0.5, speed: 90 }, m = M(), w = wheel(0.375, m, { slice: 1, start: 4 }); g.add(slab(3.2, 1.6, 0x4a5157), w); w.position.y = 0.356; w.rotation.y = 0; const A = arrow(C.yellow); g.add(A);
  const puffs = Array.from({ length: 14 }, () => { const b = ball(0.12, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); b.castShadow = false; g.add(b); return b; }); let slip = 0, t = 0;
  const f = () => { const q = driveForce(s.speed), want = s.throttle * Math.min(q.power, q.grip * 2.2); return { want, ...q, spin: want > q.grip }; };
  return { group: g, state: s, view: { yaw: 1.1, pitch: 0.26, target: [-0.15, 0.4, 0], wide: 1.35, tall: 0.85, ground: -0.06 }, controls: [range('throttle', 'Throttle', 0, 1, 0.01), range('speed', 'Speed', 40, 320, 5, ' km/h')],
    read() { const q = f(); return q.spin ? { big: 'Wheelspin', small: 'More push than the tyre can hold. Ease off.', bad: true } : { big: 'Gripping', small: q.power > q.grip ? 'At this speed the tyres are the limit, not the engine.' : 'At this speed the engine is the limit. Full throttle is fine.' }; }, tags: [],
    update(dt) { const q = f(); slip = ease(slip, q.spin ? 1 : 0, dt, 6); t += dt; if (!calm()) w.userData.spin.rotation.z -= dt * (1.5 + s.speed / 40 + slip * 16); A.userData.set(V(0.42, 0.08, 0), V(1, 0, 0), Math.min(q.want, q.grip) / 22e3 * 1.1 * (1 - slip * 0.3));
      puffs.forEach((b, i) => { const a = (t * 1.4 + i / 14) % 1; b.position.set(-0.25 - a * 1.1, 0.1 + a * 0.45, (rnd(i, 1) - 0.5) * 0.4); b.scale.setScalar((0.4 + a) * slip + 0.001); b.material.opacity = 0.55 * (1 - a) * slip; }); return true; } };
}

// A quarter-turn corner seen from above. Origin at the corner's centre.
function bend(g, { ri = 1.55, ro = 2.45, lead = 1.5 } = {}) {
  const sh = new THREE.Shape(); sh.moveTo(ri, -lead); sh.lineTo(ro, -lead); sh.lineTo(ro, 0); sh.absarc(0, 0, ro, 0, PI / 2, false); sh.lineTo(-lead, ro); sh.lineTo(-lead, ri); sh.lineTo(0, ri); sh.absarc(0, 0, ri, PI / 2, 0, true); sh.lineTo(ri, -lead);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 40 }); geo.rotateX(PI / 2); g.add(mesh(geo, mat(0x4a5157, { roughness: 1 })));
  for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * PI / 2, k = box(0.09, 0.03, ri * PI / 28, mat(i % 2 ? C.cut : C.white), Math.cos(a) * (ri - 0.03), 0.01, Math.sin(a) * (ri - 0.03)); k.rotation.y = -a; g.add(k); }
}
const path = (g, pts, color, y = 0.02) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], y, p[1]))), n = Math.round(c.getLength() / 0.2); for (let i = 0; i < n; i += 2) { const a = c.getPointAt(i / n), b = c.getPointAt(Math.min(1, (i + 1) / n)); const d = box(a.distanceTo(b), 0.012, 0.035, new THREE.MeshBasicMaterial({ color }), (a.x + b.x) / 2, y, (a.z + b.z) / 2); d.castShadow = false; d.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); g.add(d); } return c; };
const arcPts = (r, lead = 1.4) => [[r, -lead], [r, -lead / 2], ...Array.from({ length: 9 }, (_, i) => [r * Math.cos(i / 8 * PI / 2), r * Math.sin(i / 8 * PI / 2)]), [-lead / 2, r], [-lead, r]];
const BENDV = { yaw: -2.2, pitch: 0.95, target: [1.12, 0, 1.12], wide: 1.95, tall: 1.6, ground: -0.06 };

function corner(kind) {
  const g = G(), s = { f: kind === 'under' ? 0.6 : 0.9, r: kind === 'over' ? 0.6 : 0.9, help: 'Does nothing', bal: 0 }; bend(g); const line = path(g, arcPts(2), C.white), c = mini(kind === 'under' ? C.yellow : kind === 'over' ? C.cut : C.paint); c.scale.setScalar(0.72); g.add(c); let p = 0;
  const bias = () => kind === 'bal' ? s.bal : s.f - s.r;
  const controls = kind === 'under' ? [range('f', 'Front grip', 0.4, 0.9, 0.01)] : kind === 'over' ? [range('r', 'Rear grip', 0.4, 0.9, 0.01), pick('help', 'Driver', 'Does nothing', 'Steers into it')] : [range('bal', 'Balance', -0.5, 0.5, 0.01)];
  return { group: g, state: s, view: BENDV, controls, tags: kind === 'bal' ? [{ at: () => V(2.75, 0, 1.6), text: () => bias() > 0.08 ? 'rear steps out' : bias() < -0.08 ? 'runs wide' : 'follows the line' }] : [],
    read() { const b = bias(); if (b < -0.08) return { big: 'Understeer', small: 'The front gives up first, so the car runs wide.', bad: b < -0.25 }; if (b > 0.08) return s.help === 'Steers into it' ? { big: 'Caught it', small: 'Turning the wheel towards the slide straightens the car.', good: true } : { big: 'Oversteer', small: 'The rear gives up first, so the car turns too far.', bad: b > 0.25 }; return { big: 'Balanced', small: 'Both ends let go together. The car goes where it is pointed.', good: true }; },
    update(dt) { p = (p + dt * 0.33) % 1.15; const q = Math.min(1, p), a = line.getPointAt(q), n = line.getTangentAt(q), b = bias(), e = clamp((q - 0.3) / 0.7, 0, 1), wide = Math.max(0, -b) * 2.4 * e * e, saved = s.help === 'Steers into it';
      const yaw = b > 0.08 ? (saved ? Math.sin(e * PI) * b * 1.1 : e * e * b * 9) : 0, out = b > 0.08 && !saved ? e * e * b * 1.6 : wide; c.position.set(a.x + n.z * out, 0.02, a.z - n.x * out); c.rotation.y = -Math.atan2(n.z, n.x) - yaw + (b < 0 ? wide * 0.35 : 0);
      const st = clamp(-0.35 + (b < 0 ? b : saved ? b * 1.6 : 0), -0.7, 0.6) * Math.sin(Math.min(1, e * 1.4) * PI); c.userData.w[0].rotation.z = c.userData.w[1].rotation.z = st; return true; } };
}

function torque() {
  const g = G(), s = { len: 25, push: 100 }, m = M(); g.add(cyl(0.2, 0.2, m.metal, 0, 0.12, 0, 6)); const spin = G(); g.add(spin); const bar = box(1, 0.09, 0.13, m.cut), head = mesh(new THREE.TorusGeometry(0.25, 0.075, 10, 30), m.cut); head.rotation.x = PI / 2; spin.add(bar, head); spin.position.y = 0.16; const A = arrow(C.air); spin.add(A); g.add(slab(3.4, 2.4, 0x4a5157)); let L = 1, F = 0.4, t = 0;
  return { group: g, state: s, view: { yaw: 1.2, pitch: 0.75, target: [0.55, 0.1, 0.1], wide: 1.6, tall: 1.05, ground: -0.06 }, controls: [range('len', 'Spanner', 10, 50, 1, ' cm'), range('push', 'Push', 10, 300, 10, ' N')],
    read: () => ({ big: Math.round(s.len * s.push / 100) + ' Nm', small: `${s.push} newtons, ${s.len} cm from the middle.` }), tags: [{ at: () => { const v = V(L, 0.3, -0.12 - F); return spin.localToWorld(v); }, text: () => 'push' }],
    update(dt) { L = ease(L, 0.35 + s.len / 50 * 1.35, dt); F = ease(F, 0.2 + s.push / 300 * 0.65, dt); bar.scale.x = L - 0.2; bar.position.x = L / 2 + 0.1; A.userData.set(V(L - 0.05, 0, -0.1 - F), V(0, 0, 1), F); t += dt * s.len * s.push / 15000; spin.rotation.y = calm() ? 0 : -((t * 1.6) % 1) * 0.5; return true; } };
}

export const engineCurve = r => { const x = (r - 9000) / 7000, T = 350 * (1 - 0.9 * x * x); return [T, T * r * 2 * PI / 60 / 1000]; };
function power() {
  const g = G(), s = { revs: 7000 }, k = columns(g, ['torque', 'revs', 'power'], [C.yellow, C.metal, C.cut], { x0: -0.35 }), m = M(), cr = G(); cr.position.set(0.1, 0.62, 1.1); g.add(cr); const d = cyl(0.42, 0.12, m.ink); d.rotation.z = PI / 2; cr.add(d, box(0.14, 0.7, 0.1, m.yellow)); g.add(box(0.1, 0.6, 0.1, m.ink, 0, 0.3, 1.1));
  return { group: g, state: s, view: { ...FRONT, target: [0, 0.68, 0], wide: 1.85, tall: 1.05 }, controls: [range('revs', 'Revs', 4000, 13000, 100, ' rpm')],
    read() { const [T, P] = engineCurve(s.revs); return { big: Math.round(P) + ' kW', small: `${Math.round(T)} Nm of torque at ${s.revs.toLocaleString('en-GB')} rpm. Example engine.` }; }, tags: k.tags,
    update(dt) { const [T, P] = engineCurve(s.revs); k.set(0, T / 290, Math.round(T) + ' Nm'); k.set(1, s.revs / 10500, ''); k.set(2, P / 310, Math.round(P) + ' kW'); k.step(dt); if (!calm()) cr.rotation.x += dt * s.revs / 900; return true; } };
}

function follow(kind) {
  const g = G(), s = { gap: 20 }, a = mini(C.paint), b = mini(C.cut), dirty = kind === 'dirty'; a.scale.setScalar(1.1); b.scale.setScalar(1.1); g.add(slab(6.4, 1.6, 0x4a5157), a, b); let x = 1; const A = arrow(dirty ? C.air : C.yellow); g.add(A);
  const air = flow(110, C.white, i => ({ x: (rnd(i, 1) * 2 - 1) * 3.1, len: 3.1, y: 0.06 + rnd(i, 2) * 0.6, z: (rnd(i, 3) - 0.5) * 1.5, k: rnd(i, 4) }), (p, X, o) => { const u = 1.35 - X, w = u > 0 && Math.abs(p.z) < 0.55 ? Math.exp(-u / 2.6) * Math.min(1, u * 2) * 0.13 : 0; o.set(X, Math.max(0.05, p.y + w * Math.sin(X * 9 + p.k * 40)), p.z + w * Math.cos(X * 8 + p.k * 60)); }); g.add(air);
  const share = () => dirty ? 1 - 0.22 * Math.exp(-s.gap / 25) * (s.gap < 0 ? 0 : 1) : 0.4 * Math.exp(-s.gap / 25);
  return { group: g, state: s, view: { yaw: 1.25, pitch: 0.42, target: [0.1, 0.25, 0], wide: 2.75, tall: 1.2, ground: -0.06 }, controls: [range('gap', 'Gap', 5, 60, 1, ' m')],
    read: () => dirty ? { big: pct(share()), small: 'of its downforce left for the red car. Example, built on the FIA’s 90% target at 20 m.', bad: share() < 0.85 } : { big: '−' + pct(share()), small: 'drag for the red car. Example figures.', good: share() > 0.25 },
    tags: [{ at: () => V(x, 1.02, 0), text: () => dirty ? 'downforce' : 'less drag' }],
    update(dt) { x = ease(x, 1.4 - 0.9 - s.gap / 60 * 2.1, dt); a.position.set(1.5, 0, 0); b.position.set(x - 0.35, 0, 0); air.userData.step(dt, calm() ? 0 : 3.4); if (dirty) A.userData.set(V(x - 0.4, 0.95, 0), V(0, -1, 0), 0.1 + (share() - 0.7) * 1.8); else A.userData.set(V(x + 0.25, 0.42, 0), V(1, 0, 0), share() * 2.2); return true; } };
}

function pressure() {
  const g = G(), s = { psi: 23 }, m = M(), w = wheel(0.34, m, { slice: 1.6, start: 3.75 }); g.add(w); const road = box(2.6, 0.05, 1.9, glass(0x4a5157, 0.45), 0, -0.025, 0); g.add(road); const patch = box(1, 0.02, 1, mat(C.cut), 0, 0.012, 0); g.add(patch); let q = 23;
  return { group: g, state: s, view: { yaw: 0.95, pitch: 0.36, target: [0, 0.32, 0], wide: 1.05, tall: 0.72, ground: null }, controls: [range('psi', 'Pressure', 12, 34, 1, ' psi')],
    read: () => s.psi < 19 ? { big: 'Too soft', small: 'A big patch, but the sides flop about and overheat.', bad: true } : s.psi > 27 ? { big: 'Too hard', small: 'A small patch that skips over bumps.', bad: true } : { big: 'About right', small: 'Enough rubber on the road, sides still firm. Example range.', good: true },
    tags: [{ at: () => V(0.55, 0.03, 0.3), text: () => 'contact patch' }],
    update(dt) { q = ease(q, s.psi, dt); const k = 23 / q; w.position.y = 0.356 - 0.012 * k * k; w.scale.set(1, 1, 1 + (k - 1) * 0.1); patch.scale.set(0.2 * k, 1, 0.26 + 0.05 * k); return true; } };
}

export const tyreLife = (type, lap) => type === 'Soft' ? { left: 1 - lap * 0.027, lost: 0.055 * lap + 0.0032 * lap * lap } : { left: 1 - lap * 0.014, lost: 0.022 * lap + 0.0007 * lap * lap };
function wear() {
  const g = G(), s = { type: 'Soft', lap: 8 }, m = M(), k = columns(g, ['rubber left', 'time lost'], [C.ink, C.cut], { x0: 0.35, gap: 0.95 }), w = wheel(0.36, m); w.position.set(0, 0.6, 0.8); w.scale.setScalar(1.6); w.rotation.y = 2.2; g.add(w); const band = mesh(new THREE.TorusGeometry(0.295, 0.014, 8, 60), mat(C.cut)); band.position.z = -0.184; const b2 = band.clone(); b2.position.z = 0.184; w.userData.spin.add(band, b2);
  return { group: g, state: s, view: { ...FRONT, target: [0, 0.68, -0.1], wide: 1.9, tall: 1.05 }, controls: [pick('type', 'Tyre', 'Soft', 'Hard'), range('lap', 'Lap', 0, 30, 1)],
    read() { const q = tyreLife(s.type, s.lap); return { big: '+' + q.lost.toFixed(1) + ' s', small: `a lap slower than new, with ${pct(q.left)} of the rubber left. Example.`, bad: q.lost > 2 }; }, tags: k.tags,
    update(dt) { const q = tyreLife(s.type, s.lap); k.set(0, q.left * 1.25, pct(q.left)); k.set(1, q.lost / 3.2, q.lost.toFixed(1) + ' s'); k.step(dt); const c = s.type === 'Soft' ? C.cut : C.white; band.material.color.setHex(c); w.userData.parts.surface.scale.set(1 - (1 - q.left) * 0.03, 1, 1 - (1 - q.left) * 0.03); if (!calm()) w.userData.spin.rotation.z -= dt; return true; } };
}

function blister() {
  const s = { t: 105 }, m = M(), g = G(), W = 1.5, R0 = 1.75, A = 1.15, nx = 120, nz = 130, pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array(pos.length), ix = [], geo = new THREE.BufferGeometry(); let now = 0, drawn = -1;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, c = a + nz + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(ix);
  const hold = G(); hold.position.y = -1; g.add(hold); hold.add(mesh(geo, mat(0xffffff, { vertexColors: true, side: 2, roughness: 0.95 })));
  const sh = new THREE.Shape(); sh.absarc(0, 0, R0 - 0.06, PI / 2 - A / 2, PI / 2 + A / 2, false); sh.absarc(0, 0, R0 - 0.34, PI / 2 + A / 2, PI / 2 - A / 2, true); const cg = new THREE.ExtrudeGeometry(sh, { depth: W - 0.02, bevelEnabled: false, curveSegments: 40 }); cg.translate(0, 0, -W / 2 + 0.01); const hot = mat(C.cut); hold.add(mesh(cg, hot));
  const pits = Array.from({ length: 26 }, (_, i) => ({ u: (rnd(i, 1) - 0.5) * A * 0.86, z: (rnd(i, 2) - 0.5) * W * 0.5 + (i % 2 ? 0.2 : -0.2), r: 0.045 + rnd(i, 3) * 0.055, at: rnd(i, 4) * 0.7 }));
  const draw = k => { let p = 0; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++, p += 3) { const u = (i / nx - 0.5) * A, z = (j / nz - 0.5) * W; let h = 0, l = 0.024; for (const q of pits) { const d = Math.hypot((u - q.u) * R0, z - q.z) / q.r, e = clamp((k - q.at) * 3.2, 0, 1); if (d < 1.4 && e > 0) { if (e < 0.55) h += Math.max(0, 1 - d * d) * e * 0.09; else { h += d < 1 ? -0.055 * (1 - d ** 4) * e : 0.012 * (1.4 - d) / 0.4; if (d < 0.9) l = 0.09; } } } const r = R0 + h; pos[p] = Math.sin(u) * r; pos[p + 1] = Math.cos(u) * r; pos[p + 2] = z; col[p] = l; col[p + 1] = l * 1.02; col[p + 2] = l * 1.06; } geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); };
  draw(0); geo.computeBoundingSphere(); geo.boundingSphere.radius += 0.2; const need = () => clamp((s.t - 112) / 34, 0, 1);
  return { group: g, state: s, view: { yaw: -0.95, pitch: 0.7, target: [0, 0.5, 0], wide: 1.36, tall: 0.9 }, controls: [range('t', 'Inside', 90, 150, 1, ' °C')],
    read() { const k = need(); return k > 0.55 ? { big: 'Craters', small: 'Chunks have torn out. They will not grow back.', bad: true } : k > 0.02 ? { big: 'Bubbling', small: 'Gas is swelling under the skin.' } : { big: 'Smooth', small: 'Cool enough inside. Example temperatures.', good: true }; }, tags: [],
    update(dt) { now = calm() ? need() : ease(now, need(), dt, 6); if (Math.abs(now - need()) < 0.003) now = need(); if (now === drawn) return false; drawn = now; draw(now); hot.color.setHex(C.cut).lerp(new THREE.Color(C.warm), now); return true; } };
}

/* ---------- The car ---------- */
function anatomy() { const w = garage(() => {}); w.tap = null; const s = { apart: 0.6 }; w.setApart(0.6); return Object.assign(w, { state: s, controls: [range('apart', 'Pull apart', 0, 1, 0.01)], read: () => s.apart > 0.05 ? { big: '16', small: 'main groups of parts. Slide back to see how tightly they fit.' } : { big: '1', small: 'car, with almost no wasted space.' }, changed: () => w.setApart(s.apart), tags: [] }); }

// One part in full colour, the rest see-through.
function part(ids, opt) {
  const { view, controls = [], state = {}, init, tags = [], solid = 0.13, sliced = false } = opt, step = opt.step && opt.step.bind(opt), read = opt.read.bind(opt);
  const c = car({ sliced }), P = c.userData.parts, g = G(); g.add(c); const ghost = glass(0xffffff, solid), base = {};
  for (const k in P) { base[k] = P[k].position.clone(); if (!ids.includes(k)) P[k].traverse(o => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(() => ghost) : ghost; o.castShadow = false; } }); }
  const x = init ? init(g, P, c) || {} : {}, v = Object.assign({ yaw: -0.8, pitch: 0.42, target: [0.2, 0.4, 0], wide: 2.6, tall: 1.3 }, view);
  return { group: g, state, view: v, controls, read, tags: typeof tags === 'function' ? tags(P, x) : tags, update: (dt, t) => { if (step) step(dt, t, P, x, c); return true; } };
}
const over = (n, x0, len, fn, color = C.white) => flow(n, color, i => ({ x: (rnd(i, 1) * 2 - 1) * len, len, a: rnd(i, 2), b: rnd(i, 3), k: rnd(i, 4) }), (p, x, o) => { fn(p, x, o); o.x += x0; });
const modeCtl = pick('mode', 'Mode', 'Corner mode', 'Straight mode');

const frontwing = () => part(['frontWing'], { state: { mode: 'Corner mode' }, controls: [modeCtl], view: { yaw: -0.62, pitch: 0.38, target: [2.15, 0.25, 0], wide: 1.45, tall: 0.85 },
  init(g, P) { const air = over(60, 2.2, 1.3, (p, x, o) => { const t = clamp((0.25 - x) * 1.4, 0, 1); o.set(x, 0.1 + p.a * 0.4 + t * t * air.lift, (p.b - 0.5) * 1.7); }); air.lift = 0.5; g.add(air); return { air, a: 0 }; },
  step(dt, t, P, x) { x.a = ease(x.a, P && this.state.mode === 'Straight mode' ? 1 : 0, dt, 6); const f = P.frontWing.children; f[1].rotation.z = x.a * 0.26; f[2].rotation.z = x.a * 0.46; x.air.lift = 0.5 - x.a * 0.4; x.air.userData.step(dt, calm() ? 0 : 1.8); },
  read() { return this.state.mode === 'Corner mode' ? { big: 'Flaps up', small: 'The air is thrown upwards, so the front is pressed down.' } : { big: 'Flaps flat', small: 'The air slips past. Less grip, but much less drag.' }; } });

const rearwing = () => part(['rearWing'], { state: { mode: 'Corner mode' }, controls: [modeCtl], view: { yaw: -2.25, pitch: 0.3, target: [-2.2, 0.8, 0], wide: 1.15, tall: 0.92 },
  init(g) { const air = over(60, -2.3, 1.1, (p, x, o) => { const t = clamp((0.15 - x) * 1.5, 0, 1); o.set(x, 0.68 + p.a * 0.42 + t * t * air.lift, (p.b - 0.5) * 0.9); }); air.lift = 0.55; g.add(air); const A = arrow(C.air); g.add(A); return { air, A, a: 0 }; },
  step(dt, t, P, x) { x.a = ease(x.a, this.state.mode === 'Straight mode' ? 1 : 0, dt, 6); const f = P.rearWing.children; f[1].rotation.z = x.a * 0.6; f[0].rotation.z = x.a * 0.1; x.air.lift = 0.55 - x.a * 0.5; x.air.userData.step(dt, calm() ? 0 : 1.8); const L = 0.42 - x.a * 0.3; x.A.userData.set(V(-2.2, 1.02 + L, 0), V(0, -1, 0), L); },
  read() { return this.state.mode === 'Corner mode' ? { big: 'Closed', small: 'Big push down for corners, with plenty of drag.' } : { big: 'Open', small: 'The flap lies flat on the straights, so the car goes faster.' }; } });

const nose = () => part(['nose', 'frontWing'], { state: { hit: 0 }, controls: [range('hit', 'Impact', 0, 1, 0.01)], view: { yaw: -1.15, pitch: 0.3, target: [2.1, 0.35, 0], wide: 1.5, tall: 0.85 },
  init(g) { const w = box(0.14, 0.9, 2, mat(C.air), 2.78, 0.45, 0); g.add(w); return { w, a: 0 }; },
  step(dt, t, P, x) { x.a = ease(x.a, this.state.hit, dt); const k = x.a * 0.55; P.nose.scale.x = 1 - k; P.nose.position.x = 1.32 * k; P.nose.scale.y = P.nose.scale.z = 1 + x.a * 0.06; P.nose.position.y = -0.4 * x.a * 0.06; P.frontWing.position.x = -(2.62 - 1.32) * k; x.w.position.x = 2.78 - (2.62 - 1.32) * k; },
  read() { return { big: pct(this.state.hit), small: this.state.hit > 0.05 ? 'crushed. Every bit that folds up takes energy out of the crash.' : 'crushed. Slide the wall into the nose.' }; } });

export const rideForce = h => Math.max(0.15, Math.exp(-(((h - 32) / 26) ** 2)) * (h < 32 ? 1 - ((32 - h) / 22) ** 2 * 0.6 : 1));
const floor = () => part(['floor'], { state: { h: 50 }, controls: [range('h', 'Gap to road', 10, 90, 1, ' mm')], view: { yaw: -1.15, pitch: 0.12, target: [-0.4, 0.32, 0], wide: 2.1, tall: 0.95 },
  init(g) { const air = over(90, -0.4, 2.2, (p, x, o) => { const t = clamp((-1.35 - x) * 1.2, 0, 1); o.set(x, 0.02 + p.a * 0.08 + t * 0.22 * p.a, (p.b - 0.5) * 1.3); }, C.air); g.add(air); const A = [0.3, -0.5, -1.3].map(x => { const a = arrow(C.air); g.add(a); return [a, x]; }); return { air, A, h: 50 }; },
  step(dt, t, P, x, c) { x.h = ease(x.h, this.state.h, dt); c.position.y = (x.h - 50) / 1000 * 2.4; const f = rideForce(x.h); x.air.userData.step(dt, calm() ? 0 : 1 + f * 2.4); for (const [a, X] of x.A) a.userData.set(V(X, 0.95 + f * 0.5, 0.0), V(0, -1, 0), f * 0.62); },
  read() { const h = this.state.h, f = rideForce(h); return { big: pct(f), small: h < 22 ? 'of the best. Too low and the air chokes.' : f > 0.95 ? 'of the best. Right in the sweet spot. Example.' : 'of the best. Get closer to the road.', good: f > 0.95, bad: h < 22 }; } });

const sidepods = () => part(['podL', 'podR'], { state: { open: 0.6 }, controls: [range('open', 'Opening', 0.2, 1, 0.01)], view: { yaw: -0.75, pitch: 0.42, target: [-0.3, 0.4, -0.2], wide: 1.6, tall: 0.95 }, solid: 0.1,
  init(g, P) { const sk = glass(0xffffff, 0.3), rad = []; for (const k of ['podL', 'podR']) P[k].traverse(o => { if (o.isMesh && o.geometry.type !== 'BoxGeometry') { o.material = sk; o.castShadow = false; } }); for (const z of [-0.46, 0.46]) { const r = box(0.5, 0.26, 0.05, mat(C.warm), -0.35, 0.44, z); r.rotation.y = z < 0 ? 0.6 : -0.6; g.add(r); rad.push(r); }
    const air = over(70, -0.2, 1.3, (p, x, o) => { const z = p.k < 0.5 ? -0.46 : 0.46; o.set(x, 0.44 + (p.a - 0.5) * 0.2, z + (p.b - 0.5) * 0.24); }, C.air); g.add(air); return { air, rad, a: 0.6 }; },
  step(dt, t, P, x) { x.a = ease(x.a, this.state.open, dt); for (const k of ['podL', 'podR']) { const b = P[k].children[0].children[1]; b.scale.set(1, x.a, 1); } x.air.userData.step(dt, calm() ? 0 : 0.4 + x.a * 1.6); const h = clamp(1.15 - x.a, 0, 1); x.rad.forEach(r => r.material.color.setHex(h < 0.5 ? 0x4aa3d8 : C.warm).lerp(new THREE.Color(h < 0.5 ? C.warm : 0xe2332a), (h * 2) % 1)); },
  read() { const o = this.state.open; return o < 0.42 ? { big: 'Too hot', small: 'Slippery car, but the engine is cooking.', bad: true } : o > 0.8 ? { big: 'Cold and slow', small: 'Plenty of cooling, but the big holes add drag.' } : { big: 'Just enough', small: 'The engine stays cool and the car stays slippery.', good: true }; } });

const cell = () => part(['cell'], { state: { pull: 0 }, controls: [range('pull', 'Lift out', 0, 1, 0.01)], view: { yaw: -0.8, pitch: 0.42, target: [0.4, 0.62, 0], wide: 1.9, tall: 1.05 }, init: () => ({ a: 0 }), step(dt, t, P, x) { x.a = ease(x.a, this.state.pull, dt); P.cell.position.y = x.a * 0.55; },
  read() { return { big: 'Core', small: 'Nose, engine and suspension all bolt onto this shell.' }; } });

const halo = () => part(['halo', 'cell'], { state: { load: 0 }, controls: [range('load', 'Load', 0, 12, 1, ' tonnes')], view: { yaw: -0.7, pitch: 0.3, target: [0.2, 1.05, 0], wide: 1.25, tall: 0.95 },
  init(g) { const b = Array.from({ length: 12 }, (_, i) => { const k = box(0.34, 0.1, 0.5, mat(i % 2 ? C.yellow : C.air), 0.1, 0.99 + i * 0.105, 0); g.add(k); return k; }); return { b }; }, step(dt, t, P, x) { x.b.forEach((k, i) => { k.visible = i < this.state.load; }); },
  read() { return { big: this.state.load + ' t', small: this.state.load < 12 ? 'on the hoop. Keep going to 12.' : 'and still standing. That is about the weight of a loaded bus.', good: this.state.load === 12 }; } });

function steering() {
  const g = G(), m = M(), s = { b: 'Gear paddles' }, w = G(); g.add(w); w.position.y = 0.85; w.rotation.z = -0.12;
  const sh = new THREE.Shape(); sh.moveTo(-0.62, 0.34); sh.quadraticCurveTo(0, 0.5, 0.62, 0.34); sh.lineTo(0.6, -0.34); sh.quadraticCurveTo(0, -0.46, -0.6, -0.34); sh.closePath(); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }); geo.rotateY(PI / 2); w.add(mesh(geo, m.carbon));
  for (const z of [-0.72, 0.72]) { const h = mesh(new THREE.CapsuleGeometry(0.095, 0.52, 6, 16), m.ink); h.position.set(0.05, 0, z); w.add(h); }
  const scr = box(0.02, 0.27, 0.46, new THREE.MeshBasicMaterial({ color: 0x9fe1cb }), 0.135, 0.14, 0); w.add(scr);
  const B = {}, btn = (n, y, z, c, r = 0.045) => { const k = cyl(r, 0.05, mat(c), 0.15, y, z); k.rotation.z = PI / 2; w.add(k); (B[n] = B[n] || []).push(k); };
  btn('Boost', 0.22, 0.42, 0x1d9e75); btn('Overtake', 0.22, -0.42, C.cut); btn('Radio', 0.05, 0.46, 0xffffff); btn('Pit limiter', 0.05, -0.46, C.yellow); btn('Dials', -0.2, 0.2, 0x8a959c, 0.085); btn('Dials', -0.2, -0.2, 0x8a959c, 0.085); btn('Dials', -0.24, 0, 0x8a959c, 0.06);
  B['Gear paddles'] = [-0.5, 0.5].map(z => { const p = box(0.03, 0.2, 0.3, mat(C.air), -0.1, 0.06, z); w.add(p); return p; }); B.Screen = [scr];
  const say = { 'Gear paddles': 'Behind the wheel. One side goes up a gear, the other goes down.', Boost: 'Asks for extra electric power right now, to attack or defend.', Overtake: 'Extra electric help when you start the lap close behind someone.', Radio: 'Hold to talk to the race engineer.', 'Pit limiter': 'Keeps the car at the pit lane speed limit.', Dials: 'Change brake balance, energy plans and more, corner by corner.' };
  return { group: g, state: s, view: { yaw: 0.28, pitch: 0.12, target: [0, 0.85, 0], wide: 1.05, tall: 0.75, ground: 0.2 }, controls: [pick('b', 'Find', 'Gear paddles', 'Boost', 'Overtake'), pick('b', 'or', 'Radio', 'Pit limiter', 'Dials')],
    read: () => ({ big: s.b, small: say[s.b] }), changed(id, stage) { if (s.b === 'Gear paddles') stage.toYaw = 2.7; else stage.toYaw = 0.28; stage.touched = true; }, tags: [],
    update(dt, t) { for (const k in B) for (const b of B[k]) { const on = k === s.b, z = on ? 1.25 + (calm() ? 0 : Math.sin(t * 5) * 0.12) : 1; b.scale.setScalar(z); } return true; } };
}

function suspension() {
  const s = { bump: 0.6, springs: 'Working' }, g = G(), c = car({ sliced: false }), P = c.userData.parts, wh = c.userData.wheels; g.add(slab(6.4, 3, 0x4a5157), c); const k = box(0.8, 0.3, 0.5, mat(C.cut), 1.7, 0, -0.78); g.add(k); let h = 0, f = 1; const body = G(); body.position.y = 0.36; for (const n in P) if (!/^tyre/.test(n)) { P[n].position.y -= 0.36; body.add(P[n]); } c.add(body);
  return { group: g, state: s, view: { yaw: -0.55, pitch: 0.24, target: [0.7, 0.45, -0.1], wide: 2.4, tall: 1.05, ground: -0.06 }, controls: [range('bump', 'Kerb height', 0, 1, 0.01), pick('springs', 'Springs', 'Working', 'Locked')],
    read: () => s.bump < 0.05 ? { big: 'Flat road', small: 'Raise the kerb under the front wheel.' } : s.springs === 'Working' ? { big: 'Car stays flat', small: 'Only the wheel moves. The other three keep their grip.', good: true } : { big: 'Car tips', small: 'The whole car is lifted and other tyres leave the road.', bad: true }, tags: [],
    update(dt) { h = ease(h, s.bump * 0.15, dt); f = ease(f, s.springs === 'Working' ? 0 : 1, dt); k.position.y = h - 0.15; wh.fl.position.y = 0.356 + h; body.position.y = 0.36 + h * (0.06 + f * 0.42); body.rotation.x = h * f * 0.62; body.rotation.z = h * f * 0.27; wh.fr.position.y = 0.356 + h * f * 0.05; wh.rl.position.y = 0.356 + h * f * 0.42; wh.rr.position.y = 0.356; return true; } };
}

function brakes() {
  const s = { brake: 0.5 }, g = G(), m = M(), w = wheel(0.3, m, { slice: 2.2, start: 3.9 }); g.add(w); w.scale.setScalar(2); w.position.y = 0.712; w.userData.disc.material = mat(0x2b2f33, { roughness: 0.6 }); w.userData.disc.scale.set(1.12, 1.4, 1.12); const cal = box(0.24, 0.34, 0.2, m.yellow, 0.2, 1.0, 0); g.add(cal); let T = 350, t = 0;
  return { group: g, state: s, live: true, view: { yaw: -0.8, pitch: 0.24, target: [0, 0.72, 0], wide: 1.05, tall: 0.92 }, controls: [range('brake', 'Brake', 0, 1, 0.01)],
    read: () => ({ big: Math.round(T / 10) * 10 + ' °C', small: T < 400 ? 'Too cool to bite properly.' : T > 1000 ? 'Glowing. Much more and the disc wears away fast.' : 'Hot enough to bite hard. Example disc.', bad: T > 1000 || T < 400, good: T >= 400 && T <= 1000 }), tags: [{ at: () => V(0.42, 1.32, -0.2), text: () => 'caliper squeezes the disc' }],
    update(dt) { T += dt * (s.brake * 520 - (T - 60) * 0.36); const d = w.userData.disc.material, k = clamp((T - 450) / 700, 0, 1); d.emissive.setHex(0xff3a10).lerp(new THREE.Color(0xffa030), k); d.emissiveIntensity = k * 1.5; if (!calm()) w.userData.spin.rotation.z = Math.sin((t += dt * (1.6 - s.brake))) * 0.25; cal.scale.z = 1 - s.brake * 0.12; return true; } };
}

const TYRES = { Soft: [C.cut, 'Quickest, but fades first.'], Medium: [C.yellow, 'The middle choice, often used to start races.'], Hard: [0xffffff, 'Slower at first, but lasts longest.'], Inter: [0x2f9e57, 'For a damp track with no deep puddles.'], Wet: [0x2c74b8, 'Deep grooves for heavy rain.'] };
function compounds() {
  const g = G(), m = M(), s = { t: 'Soft' }, W = Object.entries(TYRES).map(([k, [c]], i) => { const w = wheel(0.34, m); w.position.set(0, 0.356, (2 - i) * 0.62); w.rotation.y = PI / 2 - 1.15; const b = mesh(new THREE.TorusGeometry(0.292, 0.02, 10, 60), mat(c)); b.position.z = -0.176; const b2 = b.clone(); b2.position.z = 0.176; w.userData.spin.add(b, b2);
    if (i > 2) for (let j = 0; j < 22; j++) for (const z of [-0.09, 0, 0.09]) { const a = j / 22 * PI * 2, q = box(0.012, 0.075, i === 4 ? 0.05 : 0.026, m.metal, Math.cos(a) * 0.356, Math.sin(a) * 0.356, z); q.rotation.z = a + 0; w.userData.spin.add(q); } g.add(w); return { k, w }; });
  return { group: g, state: s, view: { yaw: 0.05, pitch: 0.3, target: [0, 0.4, 0], wide: 2.0, tall: 0.9 }, controls: [pick('t', 'Dry', 'Soft', 'Medium', 'Hard'), pick('t', 'Rain', 'Inter', 'Wet')], read: () => ({ big: s.t === 'Inter' ? 'Intermediate' : s.t, small: TYRES[s.t][1] }), tags: [],
    update(dt) { for (const { k, w } of W) { const on = k === s.t; w.position.x = ease(w.position.x, on ? 0.75 : 0, dt, 7); w.scale.setScalar(ease(w.scale.x, on ? 1.25 : 0.95, dt, 7)); w.position.y = 0.356 * w.scale.x; if (on && !calm()) w.userData.spin.rotation.z -= dt * 1.4; } return true; } };
}

export function gear(teeth, r, m, w = 0.16) { const sh = new THREE.Shape(), n = teeth * 4; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * PI * 2, q = r + (i % 4 < 2 ? 0.045 : -0.045); i ? sh.lineTo(Math.cos(a) * q, Math.sin(a) * q) : sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); } sh.closePath(); const h = new THREE.Path(); h.absarc(0, 0, 0.07, 0, PI * 2, true); sh.holes.push(h); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); return mesh(g, m); }
const GEARS = { 'Low gear': [12, 32], 'Middle gear': [22, 22], 'High gear': [30, 14] };
function gearbox() {
  const g = G(), m = M(), s = { g: 'Low gear' }, u = 0.0245, y = 0.86, sets = {}; for (const k in GEARS) { const [a, b] = GEARS[k], A = gear(a, a * u, m.yellow), B = gear(b, b * u, m.cut), q = G(); A.position.set(-0.54 + (a - 22) * u * 0, y, 0); const d = (a + b) * u, o = (a - b) * u / 2; A.position.x = o - d / 2; B.position.x = o + d / 2; B.position.y = y; q.add(A, B, rod([o - d / 2, y, -0.5], [o - d / 2, y, 0.3], 0.06, m.metal), rod([o + d / 2, y, -0.3], [o + d / 2, y, 0.5], 0.06, m.metal)); g.add(q); sets[k] = { q, A, B, r: a / b, a: o - d / 2, b: o + d / 2 }; } let t = 0;
  return { group: g, state: s, view: { yaw: 1.15, pitch: 0.2, target: [0, 0.76, 0], wide: 1.32, tall: 0.98 }, controls: [pick('g', 'Gear', 'Low gear', 'Middle gear', 'High gear')],
    read() { const r = sets[s.g].r; return { big: '×' + (1 / r).toFixed(1), small: r < 0.9 ? 'turning force at the wheels, but they turn slower.' : r > 1.1 ? 'turning force, but the wheels turn faster.' : 'Same force, same speed.' }; }, tags: [{ at: () => V(sets[s.g].a, -0.08, 0.2), text: () => 'from engine' }, { at: () => V(sets[s.g].b, -0.08, 0.2), text: () => 'to wheels' }],
    update(dt) { if (!calm()) t += dt * 1.5; for (const k in sets) { const q = sets[k]; q.q.visible = k === s.g; q.A.rotation.z = -t; q.B.rotation.z = t * q.r + PI / GEARS[k][1]; } return true; } };
}

function diff() {
  const g = G(), m = M(), s = { turn: 0.5, d: 'Working' }, a = wheel(0.375, m), b = wheel(0.375, m); a.position.set(0, 0.356, -0.95); b.position.set(0, 0.356, 0.95); g.add(slab(2.6, 3.2, 0x4a5157), a, b, rod([0, 0.356, -0.8], [0, 0.356, 0.8], 0.04, m.metal), ball(0.2, m.yellow, 0, 0.356, 0), rod([0, 0.356, 0], [0.9, 0.36, 0], 0.05, m.metal)); const A = arrow(C.air), B = arrow(C.air); g.add(A, B);
  for (const [w] of [[a], [b]]) { const d = box(0.05, 0.12, 0.39, mat(C.cut), 0, 0.3, 0); w.userData.spin.add(d); }
  const sp = () => { const k = s.turn * 1.9 / 2 / 12; return [1 + k, 1 - k]; };
  return { group: g, state: s, view: { yaw: 0.6, pitch: 0.42, target: [0.15, 0.32, 0], wide: 1.75, tall: 1.0, ground: -0.06 }, controls: [range('turn', 'Turn right', 0, 1, 0.01), pick('d', 'Diff', 'Working', 'Locked')],
    read() { const [l, r] = sp(), x = (l / r - 1) * 100; return s.d === 'Working' ? { big: '+' + x.toFixed(0) + '%', small: 'faster for the outside wheel, so neither one skids.' } : { big: x > 1 ? 'Skidding' : 'Straight on', small: x > 1 ? 'Both wheels are forced to match, so one has to slip.' : 'On a straight both wheels match anyway.', bad: x > 1 }; }, tags: [{ at: () => V(0.2, 0.95, -0.95), text: () => 'outside' }, { at: () => V(0.2, 0.95, 0.95), text: () => 'inside' }],
    update(dt) { const [l, r] = s.d === 'Working' ? sp() : [1, 1], k = calm() ? 0 : dt * 3; a.userData.spin.rotation.z -= k * (l + (l - 1) * 5); b.userData.spin.rotation.z -= k * (r + (r - 1) * 5); const q = sp(); A.userData.set(V(0.45, 0.04, -0.95), V(1, 0, 0), 0.6 + (q[0] - 1) * 4); B.userData.set(V(0.45, 0.04, 0.95), V(1, 0, 0), 0.6 + (q[1] - 1) * 4); return true; } };
}

const fuel = () => part(['cell'], { state: { lap: 0 }, controls: [range('lap', 'Race done', 0, 100, 1, '%')], view: { yaw: -1.2, pitch: 0.3, target: [-0.3, 0.55, 0], wide: 1.7, tall: 1.0 },
  init(g, P) { P.cell.traverse(o => { if (o.isMesh) { o.material = glass(0xffffff, 0.22); o.castShadow = false; } }); const T = G(); T.position.set(-0.36, 0.27, 0); g.add(T); T.add(box(0.42, 0.62, 0.56, glass(C.ink, 0.25), 0, 0.31, 0)); const f = box(0.38, 1, 0.52, mat(C.warm)); T.add(f); return { f, a: 1 }; },
  step(dt, t, P, x) { x.a = ease(x.a, 1 - this.state.lap / 100 * 0.97, dt); x.f.scale.y = x.a * 0.58; x.f.position.y = x.a * 0.29 + 0.02; },
  read() { return { big: Math.round(100 - this.state.lap * 0.97) + '%', small: this.state.lap < 15 ? 'fuel left. The car is at its heaviest.' : this.state.lap > 85 ? 'fuel left. Now the car is light, and quicker for it.' : 'fuel left. The car gets a little lighter every lap.' }; } });

/* ---------- Power ---------- */
function engine() {
  const g = G(), m = M(), s = { rate: 0.4 }, wallG = new THREE.LatheGeometry([[0.36, 0], [0.44, 0], [0.44, 1.0], [0.36, 1.0], [0.36, 0]].map(p => new THREE.Vector2(...p)), 48, 2.2, 4.3), w = mesh(wallG, m.metal); w.position.y = 1.05; g.add(w);
  for (const ph of [2.2, 6.5]) { const c = mesh(new THREE.PlaneGeometry(0.08, 1), m.cut); c.position.set(Math.sin(ph) * 0.4, 1.55, Math.cos(ph) * 0.4); c.rotation.y = ph - PI / 2; g.add(c); }
  const pis = cyl(0.35, 0.26, m.paint), fire = cyl(0.34, 1, new THREE.MeshBasicMaterial({ color: C.warm, transparent: true, opacity: 0.8 })); fire.castShadow = false; g.add(pis, fire, cyl(0.46, 0.08, m.metal, 0, 2.1, 0));
  const va = cyl(0.11, 0.03, m.yellow), vb = cyl(0.11, 0.03, m.ink), sa = cyl(0.025, 0.4, m.yellow), sb = cyl(0.025, 0.4, m.ink); g.add(va, vb, sa, sb); const cr = G(); cr.position.y = 0.45; g.add(cr); const web = cyl(0.36, 0.1, m.ink, 0, 0, 0); web.rotation.x = PI / 2; web.position.z = -0.12; cr.add(web); const pin = cyl(0.06, 0.3, m.yellow, 0, 0.25, 0); pin.rotation.x = PI / 2; cr.add(pin); let con = null, a = 0.4;
  const conM = m.cut, rodM = box(0.09, 1, 0.09, conM); g.add(rodM); const N = ['Suck', 'Squeeze', 'Bang', 'Blow'], T = ['Fresh air and fuel are drawn in.', 'The mix is squashed small.', 'It burns and shoves the piston down. This is the only stroke that makes power.', 'The burnt gas is pushed out.'];
  const st = () => Math.floor(((a % (4 * PI)) + 4 * PI) % (4 * PI) / PI);
  return { group: g, state: s, live: true, view: { yaw: 1.2, pitch: 0.14, target: [0, 1.3, 0], wide: 1.15, tall: 1.5 }, controls: [range('rate', 'Slow motion', 0, 1, 0.01)], read: () => ({ big: N[st()], small: T[st()] }), tags: [],
    update(dt) { a += dt * s.rate * 5; const x = Math.sin(a) * 0.25, y = 0.45 + Math.cos(a) * 0.25, py = y + Math.sqrt(0.8 * 0.8 - x * x), k = st(); cr.rotation.z = -a; pis.position.y = py + 0.1; rodM.position.set(x / 2, (y + py) / 2, 0); rodM.scale.y = 0.8; rodM.rotation.z = Math.atan2(x, py - y); const top = 2.04, h = top - (py + 0.23); fire.scale.y = Math.max(0.01, h); fire.position.y = top - h / 2; const f = (a % PI) / PI; fire.material.color.setHex([0x9ccbe6, 0x4aa3d8, 0xff7a1a, 0x8a959c][k]); fire.material.opacity = k === 2 ? 0.9 - f * 0.4 : 0.45;
      const o1 = k === 0 ? Math.sin(f * PI) * 0.12 : 0, o2 = k === 3 ? Math.sin(f * PI) * 0.12 : 0; va.position.set(-0.17, 2.04 - o1, 0); sa.position.set(-0.17, 2.24 - o1, 0); vb.position.set(0.17, 2.04 - o2, 0); sb.position.set(0.17, 2.24 - o2, 0); return true; } };
}

function turbo() {
  const g = G(), m = M(), s = { ex: 0.5 }, sh = G(); sh.position.y = 0.7; g.add(sh); const ax = cyl(0.05, 1.5, m.metal); ax.rotation.x = PI / 2; sh.add(ax); for (const [z, c] of [[-0.6, m.cut], [0.6, m.yellow]]) { const h = cyl(0.13, 0.22, c, 0, 0, z); h.rotation.x = PI / 2; sh.add(h); for (let i = 0; i < 11; i++) { const b = box(0.03, 0.34, 0.2, c, 0, 0.24, 0), k = G(); k.position.z = z; k.rotation.z = i / 11 * PI * 2; b.rotation.y = z < 0 ? 0.6 : -0.6; k.add(b); sh.add(k); } }
  for (const z of [-0.6, 0.6]) { const v = mesh(new THREE.TorusGeometry(0.52, 0.13, 14, 50, 4.4), glass(C.ink, 0.35)); v.position.set(0, 0.7, z); v.rotation.z = 0.9; g.add(v); } let w = 0.3;
  const spiral = (z, dir) => (p, x, o) => { const t = (x + 1) / 2, a = t * 5 * dir, r = dir > 0 ? 0.15 + t * 0.45 : 0.6 - t * 0.45; o.set(Math.cos(a + p.k * 6.28) * r, 0.7 + Math.sin(a + p.k * 6.28) * r, z + (p.a - 0.5) * 0.12); };
  const mk = (z, d, c) => flow(40, c, i => ({ x: rnd(i, 1) * 2 - 1, len: 1, a: rnd(i, 2), k: rnd(i, 3) }), spiral(z, d)); const hot = mk(-0.6, 1, C.warm), cold = mk(0.6, -1, C.air); g.add(hot, cold);
  return { group: g, state: s, live: true, view: { yaw: 0.75, pitch: 0.2, target: [0, 0.7, 0], wide: 1.25, tall: 0.9 }, controls: [range('ex', 'Exhaust gas', 0, 1, 0.01)], read: () => ({ big: pct(w), small: Math.abs(w - s.ex) > 0.08 ? (w < s.ex ? 'boost, still building. That wait is turbo lag.' : 'boost, dying away.') : 'boost. The turbo has caught up.' }), tags: [{ at: () => V(0, 0.02, -0.6), text: () => 'exhaust spins this' }, { at: () => V(0, 1.42, 0.6), text: () => 'this packs in air' }],
    update(dt) { w += (s.ex - w) * (1 - Math.exp(-dt * 0.9)); if (!calm()) sh.rotation.z += dt * w * 14; hot.userData.step(dt, calm() ? 0 : 0.2 + s.ex * 1.6); cold.userData.step(dt, calm() ? 0 : 0.2 + w * 1.6); return true; } };
}

function energyCar(g, P) { const b = box(0.62, 0.16, 0.46, mat(0x1d9e75), -0.3, 0.27, 0), k = cyl(0.13, 0.3, mat(C.air), -1.05, 0.42, 0); k.rotation.z = PI / 2; g.add(b, k); const dots = Array.from({ length: 12 }, () => { const d = ball(0.045, new THREE.MeshBasicMaterial({ color: C.yellow })); d.castShadow = false; g.add(d); return d; }); const c = new THREE.CatmullRomCurve3([V(-0.3, 0.4, 0), V(-0.7, 0.62, 0), V(-1.05, 0.44, 0), V(-1.45, 0.38, 0), V(-1.7, 0.36, -0.55)]); return { b, k, dots, c, t: 0 }; }
const moveDots = (x, dt, dir) => { x.t += calm() ? 0 : dt * dir * 0.45; x.dots.forEach((d, i) => { d.visible = dir !== 0; d.position.copy(x.c.getPointAt((((i / 12 + x.t) % 1) + 1) % 1)); }); x.k.rotation.x += calm() ? 0 : dt * dir * 8; };
const EV = { yaw: -1.25, pitch: 0.45, target: [-0.95, 0.4, 0], wide: 1.6, tall: 0.95 };
const mguk = () => part(['tyreRear', 'tyreRear2'], { state: { d: 'Speeding up' }, controls: [pick('d', 'Driver is', 'Speeding up', 'Braking')], view: EV, init: energyCar, step(dt, t, P, x) { const d = this.state.d === 'Braking' ? -1 : 1; moveDots(x, dt, d); P.tyreRear.children[0].userData.spin.rotation.z -= calm() ? 0 : dt * 4; x.dots.forEach(q => q.material.color.setHex(d > 0 ? C.yellow : 0x9fe1cb)); },
  tags: [{ at: () => V(-1.05, 0.72, 0), text: () => 'motor' }, { at: () => V(-0.2, 0.16, -0.3), text: () => 'battery' }], read() { return this.state.d === 'Braking' ? { big: 'Generator', small: 'The wheels turn it, it slows the car and charges the battery.' } : { big: 'Motor', small: 'The battery feeds it and it helps turn the rear wheels.' }; } });
const battery = () => Object.assign(part([], { state: { d: 'Save', mj: 4 }, controls: [pick('d', 'Driver', 'Uses it', 'Save', 'Recharge')], view: EV,
  init(g, P) { const x = energyCar(g, P); x.b.material = glass(C.ink, 0.35); x.f = box(1, 0.13, 0.42, mat(0x1d9e75), 0, 0.27, 0); g.add(x.f); return x; }, step(dt, t, P, x) { const s = this.state, d = s.d === 'Uses it' && s.mj > 0 ? 1 : s.d === 'Recharge' && s.mj < 4 ? -1 : 0; s.mj = clamp(s.mj - d * 0.35 * dt, 0, 4); moveDots(x, dt, d); const k = Math.max(0.01, s.mj / 4 * 0.58); x.f.scale.x = k; x.f.position.x = -0.59 + k / 2; x.f.material.color.setHex(s.mj < 1 ? C.cut : 0x1d9e75); },
  tags: [{ at: () => V(-0.2, 0.12, -0.35), text: () => 'battery' }], read() { const s = this.state; return { big: s.mj.toFixed(1) + ' MJ', small: s.mj <= 0 ? 'Empty. Now only the engine is pushing.' : `At full electric power that lasts ${(s.mj / 0.35).toFixed(0)} seconds.`, bad: s.mj < 1 }; } }), { live: true });

const LOOP = [[2, -1.2], [2.1, 0.4], [1.2, 1.25], [0.2, 0.7], [-0.6, 1.25], [-1.9, 1.1], [-2.2, 0], [-1.3, -0.55], [-0.4, -0.35], [0.5, -1.15]];
function loopTrack(g, colorAt) { const c = new THREE.CatmullRomCurve3(LOOP.map(p => V(p[0], 0, p[1])), true), n = 120; for (let i = 0; i < n; i++) { const a = c.getPointAt(i / n), b = c.getPointAt((i + 1) / n), q = box(a.distanceTo(b) * 1.6, 0.05, 0.34, mat(colorAt(i / n), { roughness: 1 }), (a.x + b.x) / 2, 0, (a.z + b.z) / 2); q.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); q.castShadow = false; g.add(q); } return c; }
const ride = (c, car, u) => { const p = c.getPointAt(((u % 1) + 1) % 1), n = c.getTangentAt(((u % 1) + 1) % 1); car.position.set(p.x, 0.03, p.z); car.rotation.y = -Math.atan2(n.z, n.x); };
const LAPV = { yaw: 1.1, pitch: 0.85, target: [0, 0.1, 0.05], wide: 2.6, tall: 1.75, ground: -0.03 };
const ZONE = u => u < 0.13 || (u > 0.44 && u < 0.56) || u > 0.9 ? 1 : (u > 0.13 && u < 0.2) || (u > 0.56 && u < 0.62) || (u > 0.72 && u < 0.76) ? -1 : 0;
function lap() {
  const g = G(), s = { plan: 'Balanced' }, c = loopTrack(g, u => ZONE(u) > 0 ? C.warm : ZONE(u) < 0 ? 0x1d9e75 : 0x4a5157), a = mini(); a.scale.setScalar(0.6); g.add(a); let u = 0, e = 0.6; const shell = box(0.34, 1.2, 0.34, glass(C.ink, 0.25), 0, 0.6, -2.15), f = box(0.28, 1, 0.28, mat(0x1d9e75), 0, 0, -2.15); shell.position.z = f.position.z = 0.1; shell.position.x = f.position.x = -0.9; g.add(shell, f);
  return { group: g, state: s, live: true, view: LAPV, controls: [pick('plan', 'Plan', 'Attack', 'Balanced', 'Save')], tags: [{ at: () => V(-0.9, 1.38, 0.1), text: () => 'battery' }],
    read() { const z = ZONE(u); return { big: pct(e), small: e < 0.04 ? 'Flat battery. The car feels slow on the straights.' : z > 0 ? 'Orange: using electric power on the straight.' : z < 0 ? 'Green: braking and charging up.' : 'Grey: cornering, ready for the next straight.', bad: e < 0.04 }; },
    update(dt) { u = (u + dt * 0.07 * (ZONE(u) > 0 ? 1.35 : ZONE(u) < 0 ? 0.8 : 0.9)) % 1; const z = ZONE(u), k = { Attack: 0.17, Balanced: 0.105, Save: 0.05 }[s.plan]; e = clamp(e + dt * (z > 0 ? -k : z < 0 ? 0.17 : 0.004), 0, 1); ride(c, a, u); f.scale.y = Math.max(0.01, e * 1.16); f.position.y = 0.02 + e * 0.58; return true; } };
}

// 2026 rule: electric power fades with speed, and fades later in Overtake Mode.
export const electric = (v, mode) => mode === 'Overtake' ? (v < 337 ? 350 : Math.max(0, 7100 - 20 * v)) : v < 290 ? 350 : v < 340 ? 1800 - 5 * v : Math.max(0, 6900 - 20 * v);
function overtake() {
  const g = G(), s = { v: 320, mode: 'Normal' }, k = columns(g, ['engine', 'electric'], [C.metal, C.yellow], { x0: 0.55 }), a = mini(C.cut), b = mini(); a.scale.setScalar(1.15); b.scale.setScalar(1.15); a.rotation.y = b.rotation.y = 0; g.add(a, b); let x = 0;
  return { group: g, state: s, view: { yaw: 0.62, pitch: 0.34, target: [0, 0.6, 0], wide: 2.0, tall: 1.1 }, controls: [range('v', 'Speed', 200, 360, 1, ' km/h'), pick('mode', 'Mode', 'Normal', 'Overtake')], tags: k.tags,
    read() { const p = Math.min(350, electric(s.v, s.mode)); return { big: Math.round(p) + ' kW', small: 'of electric power allowed at ' + s.v + ' km/h.', good: s.mode === 'Overtake' && p > electric(s.v, 'Normal') }; },
    update(dt) { const p = Math.min(350, electric(s.v, s.mode)); k.set(0, 400 / 330, 'about 400'); k.set(1, p / 330, Math.round(p) + ' kW'); k.step(dt); x = ease(x, s.mode === 'Overtake' ? 0.75 : -0.55, dt, 2); a.position.set(x, 0, 0.4); b.position.set(0.15, 0, 1.0); return true; } };
}

/* ---------- Driving ---------- */
export const LINE_R = { 'Hug the inside': 1.72, 'Out, in, out': (2.3 - 1.7 * Math.SQRT1_2) / (1 - Math.SQRT1_2) };
function line() {
  const g = G(), s = { l: 'Hug the inside' }; bend(g); const R = LINE_R['Out, in, out'], o = -(R - 1.7) * Math.SQRT1_2, wide = Array.from({ length: 15 }, (_, i) => { const a = i / 14 * PI / 2; return [o + R * Math.cos(a), o + R * Math.sin(a)]; }), A = path(g, arcPts(1.72), C.cut), B = path(g, wide, C.yellow, 0.024), c = mini(); c.scale.setScalar(0.66); g.add(c); let p = 0;
  const v = k => Math.sqrt(2.6 * 9.81 * LINE_R[k] * 12) * 3.6;
  return { group: g, state: s, view: BENDV, controls: [pick('l', 'Line', 'Hug the inside', 'Out, in, out')], read: () => ({ big: Math.round(v(s.l)) + ' km/h', small: s.l === 'Hug the inside' ? 'A tight curve, so the car must go slowly.' : 'A gentler curve, so the same grip allows more speed.', good: s.l !== 'Hug the inside' }), tags: [],
    update(dt) { p = (p + dt * v(s.l) / 380) % 1; const q = s.l === 'Hug the inside' ? A : B, a = q.getPointAt(p), n = q.getTangentAt(p); c.position.set(a.x, 0.03, a.z); c.rotation.y = -Math.atan2(n.z, n.x); return true; } };
}

export const trail = (p, style) => { if (style === 'Blend it') { const t = clamp((p - 0.25) / 0.35, 0, 1), th = t * PI / 2; return p < 0.62 ? [Math.cos(th), Math.sin(th)] : [0, 1 - clamp((p - 0.7) / 0.3, 0, 1)]; } return p < 0.3 ? [1, 0] : p < 0.42 ? [0, 0] : [0, clamp((p - 0.42) / 0.12, 0, 1) * (1 - clamp((p - 0.7) / 0.3, 0, 1))]; };
function braking() {
  const g = G(), s = { at: 0.4, style: 'Blend it' }; bend(g); const L = path(g, arcPts(2), C.white), c = mini(C.yellow); c.scale.setScalar(0.72); g.add(c); const k = columns(g, ['brake', 'steer'], [C.air, C.cut], { x0: -0.35, gap: 0.6, w: 0.36, z: -0.35 }); let p = 0.4;
  return { group: g, state: s, view: { ...BENDV, pitch: 0.7, target: [0.7, 0.25, 0.7], wide: 2.05 }, controls: [range('at', 'Position', 0, 1, 0.01), pick('style', 'Style', 'Blend it', 'One, then other')], tags: k.tags,
    read() { const [a, b] = trail(s.at, s.style), u = Math.hypot(a, b); return { big: pct(u), small: u > 0.97 ? 'of the grip in use. Nothing wasted.' : u < 0.1 ? 'of the grip in use. Time is slipping away.' : 'of the grip in use.', good: u > 0.97, bad: u < 0.1 && s.at < 0.7 }; },
    update(dt) { p = ease(p, s.at, dt); const a = L.getPointAt(clamp(p, 0, 1)), n = L.getTangentAt(clamp(p, 0, 1)); c.position.set(a.x, 0.03, a.z); c.rotation.y = -Math.atan2(n.z, n.x); const q = trail(s.at, s.style); k.set(0, q[0] * 1.1, pct(q[0])); k.set(1, q[1] * 1.1, pct(q[1])); k.step(dt); c.userData.w[0].rotation.z = c.userData.w[1].rotation.z = -q[1] * 0.4; return true; } };
}

export const wetGrip = (tyre, mm) => ({ Slick: Math.max(0.12, 1 - mm * 0.62), Inter: Math.max(0.15, 0.78 - Math.abs(mm - 0.9) * 0.12 - (mm > 2 ? (mm - 2) * 0.16 : 0)), Wet: Math.max(0.2, 0.62 - Math.abs(mm - 2.8) * 0.035) }[tyre]);
function rain() {
  const g = G(), s = { mm: 0.5, tyre: 'Slick' }, m = M(), W = {}; for (const [k, c] of [['Slick', C.yellow], ['Inter', 0x2f9e57], ['Wet', 0x2c74b8]]) { const w = wheel(0.34, m); const b = mesh(new THREE.TorusGeometry(0.292, 0.02, 10, 60), mat(c)); b.position.z = -0.176; const b2 = b.clone(); b2.position.z = 0.176; w.userData.spin.add(b, b2); if (k !== 'Slick') for (let j = 0; j < 22; j++) for (const z of [-0.09, 0, 0.09]) { const a = j / 22 * PI * 2, q = box(0.012, 0.075, k === 'Wet' ? 0.05 : 0.026, m.metal, Math.cos(a) * 0.356, Math.sin(a) * 0.356, z); q.rotation.z = a; w.userData.spin.add(q); } g.add(w); W[k] = w; }
  g.add(slab(3, 1.8, 0x4a5157)); const water = box(3, 1, 1.8, glass(0x4aa3d8, 0.5)); g.add(water); const drops = dashes(90, C.white, [0.09, 0.02, 0.02]), o = new THREE.Object3D(); g.add(drops); let t = 0, h = 0.5;
  return { group: g, state: s, view: { yaw: 1.05, pitch: 0.24, target: [-0.1, 0.42, 0], wide: 1.4, tall: 0.88, ground: -0.06 }, controls: [range('mm', 'Water', 0, 5, 0.1, ' mm'), pick('tyre', 'Tyre', 'Slick', 'Inter', 'Wet')],
    read() { const q = wetGrip(s.tyre, s.mm), best = ['Slick', 'Inter', 'Wet'].sort((a, b) => wetGrip(b, s.mm) - wetGrip(a, s.mm))[0]; return { big: pct(q), small: best === s.tyre ? 'of dry grip. Best tyre for this much water. Example.' : q < 0.25 ? 'of dry grip. The tyre is floating.' : `of dry grip. The ${best === 'Inter' ? 'intermediate' : best.toLowerCase()} would be better.`, good: best === s.tyre, bad: q < 0.25 }; }, tags: [],
    update(dt) { t += calm() ? 0 : dt; h = ease(h, s.mm, dt); water.scale.y = 0.002 + h * 0.018; water.position.y = h * 0.009; water.visible = h > 0.05; const lift = Math.max(0, 0.3 - wetGrip(s.tyre, s.mm)) * 0.25; for (const k in W) { W[k].visible = k === s.tyre; W[k].position.y = 0.356 + lift; W[k].userData.spin.rotation.z = -t * 5; }
      const flowK = { Slick: 0.25, Inter: 0.7, Wet: 1 }[s.tyre] * Math.min(1, h / 1.5); drops.visible = h > 0.1; for (let i = 0; i < 90; i++) { const a = (t * 1.5 + rnd(i, 1)) % 1; o.position.set(-0.3 - a * 1.1, 0.05 + Math.sin(a * 2.6) * 0.75 * rnd(i, 2), (rnd(i, 3) - 0.5) * (0.4 + a)); o.rotation.z = 0.6 - a * 1.6; o.scale.setScalar(flowK * (1 - a * 0.6) + 0.001); o.updateMatrix(); drops.setMatrixAt(i, o.matrix); } drops.instanceMatrix.needsUpdate = true; return true; } };
}

function gforce() {
  const g = G(), s = { g: 3, way: 'Cornering' }, m = M(), neck = G(); g.add(neck); neck.position.y = 0.35; const h = ball(0.42, m.yellow, 0, 0.62, 0); h.scale.set(1.1, 1, 0.95); const v = mesh(new THREE.SphereGeometry(0.427, 32, 10, 0, PI * 2, 1.25, 0.5), m.ink); v.position.y = 0.62; v.scale.set(1.11, 1, 0.96); neck.add(h, v, cyl(0.15, 0.36, m.ink, 0, 0.12, 0)); const b = ball(0.62, m.cut, 0, 0, 0); b.scale.set(0.7, 0.62, 1.1); g.add(b); const A = arrow(C.air); g.add(A); let k = 0;
  return { group: g, state: s, view: { yaw: 0.35, pitch: 0.1, target: [0, 0.68, 0], wide: 1.5, tall: 0.95 }, controls: [range('g', 'Force', 1, 6, 0.1, ' g'), pick('way', 'When', 'Cornering', 'Braking')], tags: [],
    read: () => ({ big: Math.round(6.5 * s.g) + ' kg', small: 'is how heavy a 6.5 kg head and helmet feels.', bad: s.g > 5 }),
    update(dt) { k = ease(k, (s.g - 1) / 5, dt); const c = s.way === 'Cornering'; neck.rotation.x = ease(neck.rotation.x, c ? k * 0.38 : 0, dt); neck.rotation.z = ease(neck.rotation.z, c ? 0 : -k * 0.38, dt); const L = 0.15 + k * 0.7; A.userData.set(c ? V(0, 1.0, 0.5) : V(0.5, 1.0, 0), c ? V(0, 0, 1) : V(1, 0, 0), L); return true; } };
}

function start() {
  const g = G(), s = { st: 'idle', t: 0, off: 0, r: 0, best: 0 }, on = mat(0x3a1512), L = []; g.add(slab(6.2, 2.2, 0x4a5157), box(0.12, 0.12, 2.5, mat(C.ink), 1.9, 1.62, 0), box(0.1, 1.6, 0.1, mat(C.ink), 1.9, 0.8, -1.2), box(0.1, 1.6, 0.1, mat(C.ink), 1.9, 0.8, 1.2)); for (let i = 0; i < 5; i++) { const b = box(0.12, 0.34, 0.34, mat(C.ink), 1.85, 1.4, (i - 2) * 0.42), l = ball(0.12, mat(0x3a1512), 1.76, 1.4, (i - 2) * 0.42); g.add(b, l); L.push(l); }
  const cars = Array.from({ length: 8 }, (_, i) => { const c = mini([C.cut, C.paint, C.yellow, C.air][i % 4]); c.position.set(1.0 - i * 0.62, 0, i % 2 ? 0.45 : -0.45); g.add(c); return c; }), base = cars.map(c => c.position.x);
  return { group: g, state: s, live: true, view: { yaw: 2.75, pitch: 0.26, target: [0.4, 0.62, 0], wide: 1.75, tall: 1.15, ground: -0.06 }, controls: [{ type: 'btn', id: 'go', label: () => s.st === 'idle' || s.st === 'done' ? 'Start the lights' : 'GO!' }], tags: [],
    press() { if (s.st === 'idle' || s.st === 'done') { s.st = 'on'; s.t = 0; s.off = 5 + 0.4 + Math.random() * 2.4; } else if (s.st === 'on') { s.st = 'done'; s.r = -1; } else if (s.st === 'out') { s.r = (performance.now() - s.at) / 1000; s.best = s.best ? Math.min(s.best, s.r) : s.r; s.st = 'done'; s.t = 0; } },
    read: () => s.st === 'idle' ? { big: 'Ready?', small: 'When all five lights go out, tap GO.' } : s.st === 'on' ? { big: 'Wait…', small: 'Five lights come on, one a second.' } : s.st === 'out' ? { big: 'GO!', small: 'Tap now.', good: true } : s.r < 0 ? { big: 'Jump start', small: 'Too early. That earns a penalty.', bad: true } : { big: s.r.toFixed(3) + ' s', small: `${s.r < 0.3 ? 'Quick! ' : ''}Drivers usually manage about 0.2 s. Your best: ${s.best.toFixed(3)} s.`, good: s.r < 0.3 },
    update(dt) { s.t += dt; if (s.st === 'on' && s.t >= s.off) { s.st = 'out'; s.at = performance.now(); } const n = s.st === 'on' ? Math.min(5, Math.floor(s.t)) : 0; L.forEach((l, i) => { l.material.color.setHex(i < n ? 0xff2a1a : 0x3a1512); l.material.emissive.setHex(i < n ? 0xc01208 : 0); }); const go = s.st === 'done' && s.r > 0 && !calm() ? Math.min(3.4, s.t * s.t * 1.1) : 0; cars.forEach((c, i) => { c.position.x = base[i] + go * (1 + (i ? -0.02 * i : 0.02)); }); return true; } };
}

/* ---------- Strategy ---------- */
function pit() {
  const g = G(), s = { t: 0 }, c = car({ sliced: false }), P = c.userData.parts, wh = c.userData.wheels, m = M(); g.add(slab(6.6, 4.6, 0x7b858b), c); const fresh = {}; for (const k in wh) { const n = wheel(k[0] === 'f' ? 0.28 : 0.375, m), b = mesh(new THREE.TorusGeometry(0.292, 0.018, 10, 50), mat(C.yellow)); b.position.z = (k[1] === 'l' ? -1 : 1) * (k[0] === 'f' ? 0.145 : 0.193); n.userData.spin.add(b); g.add(n); fresh[k] = n; }
  const crew = []; for (const k in WHEELS) for (const d of [-0.42, 0, 0.42]) { const p = G(); p.add(cyl(0.1, 0.5, mat(C.air), 0, 0.3, 0, 14), ball(0.1, m.yellow, 0, 0.66, 0)); p.position.set(WHEELS[k][0] + d, 0, WHEELS[k][2] * 1 + Math.sign(WHEELS[k][2]) * (d ? 0.95 : 0.62)); g.add(p); crew.push(p); } const jf = box(0.5, 0.07, 0.3, m.cut, 2.95, 0.1, 0), jr = box(0.5, 0.07, 0.3, m.cut, -2.75, 0.1, 0); g.add(jf, jr); let q = 0;
  const step = () => s.t < 0.25 ? 'Car stops, jacks go up' : s.t < 0.9 ? 'Nuts off, old wheels away' : s.t < 1.6 ? 'New wheels on' : s.t < 2 ? 'Nuts tight' : 'Jacks down, go!';
  return { group: g, state: s, view: { yaw: -0.75, pitch: 0.62, target: [0.1, 0.25, 0], wide: 3.1, tall: 2.0, ground: -0.06 }, controls: [range('t', 'Time', 0, 2.2, 0.05, ' s')], read: () => ({ big: s.t.toFixed(2) + ' s', small: step() + '.', good: s.t >= 2 }), tags: [],
    update(dt) { q = ease(q, s.t, dt, 12); const up = clamp(q / 0.25, 0, 1) * (1 - clamp((q - 2) / 0.2, 0, 1)) * 0.13; c.position.y = up; jf.position.y = jr.position.y = 0.05 + up; const o = clamp((q - 0.35) / 0.55, 0, 1), i = clamp((q - 0.9) / 0.65, 0, 1); for (const k in wh) { const [x, y, z] = WHEELS[k], d = Math.sign(z); wh[k].position.set(x + o * 0.42, y - (o > 0 ? up : 0) * o, z + d * o * 1.15); fresh[k].position.set(x - (1 - i) * 0.42, y + up * i, z + d * (1 - i) * 1.15); } return true; } };
}

export const undercut = (first, tyres, lap) => { // gap in seconds, + means you are ahead. You start 1.5 s behind.
  const gain = tyres === 'Quick at once' ? 2.1 : -2; let you = 0, rival = -1.5; const Y = first === 'You' ? 1 : 2, Rr = first === 'You' ? 2 : 1; for (let l = 1; l <= lap; l++) { you += (l === Y ? 21 : 0) - (l > Y ? gain : 0); rival += (l === Rr ? 21 : 0) - (l > Rr ? gain : 0); } return rival - you; };
function under() {
  const g = G(), s = { first: 'You', tyres: 'Quick at once', lap: 0 }, a = mini(C.cut), b = mini(); g.add(slab(6.6, 1.7, 0x4a5157), a, b); a.scale.setScalar(1.05); b.scale.setScalar(1.05); let x = 0;
  return { group: g, state: s, view: { yaw: 1.3, pitch: 0.5, target: [0, 0.2, 0], wide: 2.8, tall: 1.2, ground: -0.06 }, controls: [pick('first', 'Pits first', 'You', 'Rival'), pick('tyres', 'New tyres', 'Quick at once', 'Slow to warm'), range('lap', 'Lap', 0, 3, 1)],
    read() { const d = undercut(s.first, s.tyres, s.lap); return { big: (d > 0 ? '+' : '−') + Math.abs(d).toFixed(1) + ' s', small: s.lap === 0 ? 'You are the red car, just behind. Move the laps on.' : s.lap === 1 ? 'One car has stopped, the other has not yet.' : d > 0 ? `You are ahead. ${s.first === 'You' ? 'The undercut worked.' : 'The overcut worked.'}` : 'You are still behind.', good: s.lap > 1 && d > 0 }; }, tags: [{ at: () => a.position.clone().setY(0.62), text: () => 'you' }, { at: () => b.position.clone().setY(0.62), text: () => 'rival' }],
    update(dt) { const d = undercut(s.first, s.tyres, s.lap), t = clamp(Math.sign(d) * Math.sqrt(Math.abs(d)) * 1.05, -2.5, 2.5); x = ease(x, t, dt, 4); a.position.set(x / 2 + 0.05, 0, 0.36); b.position.set(-x / 2 + 0.05, 0, -0.36); return true; } };
}

export const stintTime = (stops, w) => { const n = 60 / (stops + 1); return stops * 22 + (stops + 1) * w * n * (n - 1) / 2; };
function stints() {
  const g = G(), s = { w: 0.05 }, k = columns(g, ['1 stop', '2 stops', '3 stops'], [C.air, C.yellow, C.cut]); const best = () => [1, 2, 3].sort((a, b) => stintTime(a, s.w) - stintTime(b, s.w))[0];
  return { group: g, state: s, view: { ...FRONT, target: [0, 0.62, 0], wide: 1.5, tall: 1.05 }, controls: [range('w', 'Tyre wear', 0.01, 0.2, 0.005)], read: () => ({ big: best() + (best() === 1 ? ' stop' : ' stops'), small: 'is quickest over 60 laps at this wear. Example race.' }), tags: k.tags,
    update(dt) { [1, 2, 3].forEach((n, i) => { const t = stintTime(n, s.w); k.set(i, t / 130, '+' + Math.round(t) + ' s'); k.bars[i].material.color.setHex(n === best() ? 0x2f9e57 : [C.air, C.yellow, C.cut][i]); }); k.step(dt); return true; } };
}
const SC = { 'Full speed': [22, 'Everyone else is flying past while you sit still.'], Virtual: [14, 'Everyone is slowed, so you lose less.'], 'Safety car': [11, 'The pack crawls round, so stopping is cheap.'] };
function safetycar() {
  const g = G(), s = { r: 'Full speed' }, c = loopTrack(g, () => 0x4a5157), sc = mini(0x2f9e57), cs = Array.from({ length: 7 }, (_, i) => mini([C.cut, C.paint, C.yellow, C.air][i % 4])); [sc, ...cs].forEach(q => { q.scale.setScalar(0.52); g.add(q); }); const l = box(0.1, 0.06, 0.3, new THREE.MeshBasicMaterial({ color: C.warm }), -0.05, 0.31, 0); sc.add(l); let u = 0, sp = 0.1, v = 0.12;
  return { group: g, state: s, view: LAPV, controls: [pick('r', 'Race is', 'Full speed', 'Virtual', 'Safety car')], read: () => ({ big: SC[s.r][0] + ' s', small: 'lost by a pit stop. ' + SC[s.r][1] + ' Example.', good: s.r === 'Safety car' }), tags: [],
    update(dt) { const k = s.r === 'Safety car'; v = ease(v, s.r === 'Full speed' ? 0.12 : 0.05, dt, 2); sp = ease(sp, k ? 0.042 : 0.105, dt, 1.2); u += calm() ? 0 : dt * v; sc.visible = k; ride(c, sc, u + 0.055); cs.forEach((q, i) => ride(c, q, u - i * sp)); return true; } };
}

/* ---------- The weekend ---------- */
const DAYS = { Standard: [['Practice 1', 'Practice 2'], ['Practice 3', 'Qualifying'], ['Race']], Sprint: [['Practice 1', 'Sprint quali'], ['Sprint', 'Qualifying'], ['Race']] };
const kindOf = n => /Practice/.test(n) ? C.metal : /quali|Quali/.test(n) ? C.yellow : n === 'Race' ? C.cut : C.air;
function weekend() {
  const g = G(), s = { k: 'Standard' }, B = [0, 1, 2].flatMap(d => (d < 2 ? [0, 1] : [0]).map(i => { const b = box(0.62, d < 2 ? 0.34 : 0.8, 0.82, mat(C.metal), 0, (d < 2 ? 0.17 + i * 0.42 : 0.4), (1 - d) * 1.05); g.add(b); return { b, d, i }; })); ['Fri', 'Sat', 'Sun'].forEach(() => {});
  return { group: g, state: s, view: { yaw: 0.35, pitch: 0.18, target: [0, 0.45, 0], wide: 1.75, tall: 0.9 }, controls: [pick('k', 'Weekend', 'Standard', 'Sprint')], read: () => s.k === 'Standard' ? { big: '3 practices', small: 'then qualifying on Saturday and the race on Sunday.' } : { big: '1 practice', small: 'then straight into sessions that count.' },
    tags: B.map(({ b, d, i }) => ({ at: () => V(0.33, b.position.y, (1 - d) * 1.05), text: () => DAYS[s.k][d][i] })).concat(['Friday', 'Saturday', 'Sunday'].map((n, d) => ({ at: () => V(0.5, -0.06, (1 - d) * 1.05), text: () => n }))), update() { B.forEach(({ b, d, i }) => b.material.color.setHex(kindOf(DAYS[s.k][d][i]))); return true; } };
}
function quali() {
  const g = G(), s = { q: 'Q1' }; g.add(slab(6.4, 3.2, 0x4a5157)); const cs = Array.from({ length: 22 }, (_, i) => { const c = mini(C.paint); c.scale.setScalar(0.6); c.position.set(2.5 - Math.floor(i / 4) * 0.98, 0, (i % 4 - 1.5) * 0.72); g.add(c); return c; });
  const left = { Q1: 22, Q2: 16, Q3: 10 }, say = { Q1: '18 minutes. The slowest 6 are out and start 17th to 22nd.', Q2: '15 minutes. Another 6 go, and start 11th to 16th.', Q3: '13 minutes. The top 10 fight for pole position.' };
  return { group: g, state: s, view: { yaw: 0.9, pitch: 0.75, target: [0, 0.05, 0], wide: 3.0, tall: 1.95, ground: -0.06 }, controls: [pick('q', 'Session', 'Q1', 'Q2', 'Q3')], read: () => ({ big: left[s.q] + ' cars', small: say[s.q] }), tags: [],
    update(dt) { cs.forEach((c, i) => { const inn = i < left[s.q], out = i >= left[s.q] - 6 && inn && s.q !== 'Q3'; c.userData.paint.color.setHex(!inn ? 0x6d777d : out ? C.cut : s.q === 'Q3' && i === 0 ? C.yellow : C.paint); c.position.y = ease(c.position.y, inn ? 0 : -0.24, dt, 6); }); return true; } };
}
const PTS = { 'Grand Prix': [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], Sprint: [8, 7, 6, 5, 4, 3, 2, 1, 0, 0] };
function points() {
  const g = G(), s = { k: 'Grand Prix' }, k = columns(g, Array.from({ length: 10 }, (_, i) => String(i + 1)), [C.yellow, 0xb9c0c2, 0xc98a4b, C.air], { gap: 0.33, w: 0.27 }); k.bars.forEach((b, i) => { if (i > 2) b.material.color.setHex(C.air); });
  return { group: g, state: s, view: { yaw: 0.22, pitch: 0.16, target: [0, 0.68, 0], wide: 1.85, tall: 1.05 }, controls: [pick('k', 'Event', 'Grand Prix', 'Sprint')], read: () => s.k === 'Sprint' ? { big: '8 points', small: 'for winning a Sprint. The top 8 score.' } : { big: '25 points', small: 'for a win. The top 10 score.' }, tags: k.tags, update(dt) { PTS[s.k].forEach((p, i) => k.set(i, p / 19, p ? String(p) : '')); k.step(dt); return true; } };
}
function sprint() {
  const g = G(), s = { k: 'Distance' }, k = columns(g, ['Sprint', 'Grand Prix'], [C.air, C.cut], { gap: 0.95 }), D = { Distance: [100, 305, ' km', 260, 'The Sprint is about a third as long.'], 'Points to win': [8, 25, ' pts', 21, 'So Sunday still matters most.'] };
  return { group: g, state: s, view: { ...FRONT, target: [0, 0.62, 0], wide: 1.35, tall: 1.05 }, controls: [pick('k', 'Compare', 'Distance', 'Points to win')], read() { const d = D[s.k]; return { big: d[0] + d[2], small: `against ${d[1]}${d[2]} for the Grand Prix. ${d[4]}` }; }, tags: k.tags, update(dt) { const d = D[s.k]; k.set(0, d[0] / d[3], d[0] + d[2]); k.set(1, d[1] / d[3], d[1] + d[2]); k.step(dt); return true; } };
}
const FL = { Yellow: ['Danger ahead', 'Slow down and do not overtake.'], Green: ['All clear', 'Racing speed again.'], Blue: ['Let them by', 'A faster car is about to lap you.'], Red: ['Session stopped', 'Too dangerous. Drive slowly back to the pits.'], 'Black and white': ['Final warning', 'Shown once for bad driving. Next time it is a penalty.'], Chequered: ['Finished', 'The session is over.'] };
function flags() {
  const g = G(), s = { f: 'Yellow' }, geo = new THREE.PlaneGeometry(1.5, 1, 36, 24); geo.rotateY(PI / 2); geo.scale(1, 1, 1); const n = geo.attributes.position.count, b = geo.attributes.position.array.slice(), col = new Float32Array(n * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); const f = mesh(geo, mat(0xffffff, { vertexColors: true, side: 2 })); f.position.set(0, 1.25, 0.8); f.scale.z = -1; g.add(f, cyl(0.03, 1.8, mat(C.ink), 0, 0.9, 1.56)); let last = ''; const c = new THREE.Color(), H = { Yellow: C.yellow, Green: 0x2f9e57, Blue: C.air, Red: C.cut };
  return { group: g, state: s, view: { yaw: 0.35, pitch: 0.12, target: [0, 1.0, 0.7], wide: 1.25, tall: 0.95 }, controls: [pick('f', 'Flag', 'Yellow', 'Green', 'Blue'), pick('f', 'or', 'Red', 'Black and white', 'Chequered')], read: () => ({ big: FL[s.f][0], small: FL[s.f][1] }), tags: [],
    update(dt, t) { const p = geo.attributes.position.array; if (last !== s.f) { last = s.f; for (let i = 0; i < n; i++) { const z = b[i * 3 + 2] + 0.75, y = b[i * 3 + 1] + 0.5; if (H[s.f] !== undefined) c.setHex(H[s.f]); else if (s.f === 'Chequered') c.setHex((Math.min(5, Math.floor(z * 4)) + Math.min(3, Math.floor(y * 4))) % 2 ? 0x15181b : 0xffffff); else c.setHex(z / 1.5 > y ? 0xffffff : 0x15181b); col.set([c.r, c.g, c.b], i * 3); } geo.attributes.color.needsUpdate = true; } const k = calm() ? 1 : t; for (let i = 0; i < n; i++) { const z = b[i * 3 + 2] + 0.75; p[i * 3] = Math.sin(z * 4.5 - k * 5) * 0.09 * z; p[i * 3 + 1] = b[i * 3 + 1] - z * z * 0.04; } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); return true; } };
}
const PEN = { '5 seconds': [5, 'Wait 5 s at the next stop before the crew can touch the car.'], '10 seconds': [10, 'The same, but twice as long.'], 'Drive-through': [20, 'Drive the pit lane at the speed limit without stopping.'], 'Stop and go': [30, 'Drive in, stand still for 10 s, drive out.'] };
function penalties() {
  const g = G(), s = { p: '5 seconds' }, K = Object.keys(PEN), k = columns(g, ['5 s', '10 s', 'drive', 'stop'], [C.yellow, C.warm, C.cut, 0x8c1c14], { gap: 0.62, w: 0.42 });
  return { group: g, state: s, view: { ...FRONT, target: [0, 0.6, 0], wide: 1.6, tall: 1.05 }, controls: [pick('p', 'Penalty', '5 seconds', '10 seconds'), pick('p', 'or', 'Drive-through', 'Stop and go')], read: () => ({ big: 'About ' + PEN[s.p][0] + ' s', small: PEN[s.p][1] }), tags: k.tags, update(dt) { K.forEach((n, i) => { k.set(i, PEN[n][0] / 26, n === s.p ? PEN[n][0] + ' s' : ''); k.bars[i].scale.x = k.bars[i].scale.z = n === s.p ? 1.12 : 0.85; }); k.step(dt); return true; } };
}
function weighing() {
  const g = G(), s = { kg: 772 }, c = car({ sliced: false }), pl = box(6.2, 0.12, 2.6, mat(C.air), 0, -0.06, 0); g.add(pl, c); let y = 0; const ok = () => s.kg >= 768;
  return { group: g, state: s, view: { yaw: -0.8, pitch: 0.36, target: [0.2, 0.35, 0], wide: 2.9, tall: 1.35, ground: -0.2 }, controls: [range('kg', 'Weight', 755, 785, 1, ' kg')], read: () => ok() ? { big: 'Legal', small: s.kg === 768 ? 'Exactly 768 kg. Perfect: not a gram wasted.' : `${s.kg - 768} kg over the 768 kg minimum. Safe, but a little slow.`, good: true } : { big: 'Too light', small: `${768 - s.kg} kg under. The result would be thrown out.`, bad: true }, tags: [], update(dt) { y = ease(y, -(s.kg - 755) / 30 * 0.12, dt); g.position.y = y; pl.material.color.setHex(ok() ? 0x2f9e57 : C.cut); return true; } };
}

/* ---------- Safety and development ---------- */
const WALL = { Concrete: [0.6, 0x9aa4aa], Tyres: [1.3, 0x24272b], 'Foam blocks': [2.0, C.air] };
export const crashG = (kmh, d) => (kmh / 3.6) ** 2 / (2 * d) / 9.81;
function crash() {
  const g = G(), s = { v: 100, w: 'Concrete' }, c = mini(C.cut); c.scale.setScalar(1.6); g.add(slab(6, 2.4, 0x4a5157), c); const B = Array.from({ length: 5 }, (_, i) => { const b = box(1, 0.8, 0.42, mat(0x9aa4aa), 2, 0.4, (i - 2) * 0.44); g.add(b); return b; }); let t = 0; const S = () => crashG(s.v, WALL[s.w][0]);
  return { group: g, state: s, view: { yaw: 1.15, pitch: 0.42, target: [0.7, 0.35, 0], wide: 2.2, tall: 1.1, ground: -0.06 }, controls: [range('v', 'Speed', 30, 250, 5, ' km/h'), pick('w', 'Barrier', 'Concrete', 'Tyres', 'Foam blocks')], read: () => ({ big: Math.round(S()) + ' g', small: `average over a ${WALL[s.w][0]} m stop. More distance, gentler hit. Example.`, bad: S() > 60, good: S() < 30 }), tags: [],
    update(dt) { t = (t + (calm() ? 0 : dt * (0.35 + s.v / 300))) % 2.4; const d = WALL[s.w][0] * 0.42 * Math.min(1, s.v / 150), k = clamp((t - 0.9) / 0.35, 0, 1), sq = d * (1 - (1 - k) ** 2), face = 1.5; c.position.x = t < 0.9 ? -1.6 + (face - 0.8 + 1.6) * (t / 0.9) : face - 0.8 + sq; const w = 0.9; B.forEach((b, i) => { const e = sq * Math.exp(-((i - 2) ** 2) * 0.35); b.scale.x = Math.max(0.12, w - e); b.position.x = face + w / 2 + e / 2; b.material.color.setHex(WALL[s.w][1]); }); return true; } };
}
function tunnel() {
  const g = G(), s = { how: 'Wind tunnel', v: 120 }, c = car({ sliced: false }); g.add(c); c.scale.setScalar(0.9); const wire = new THREE.MeshBasicMaterial({ color: C.air, wireframe: true, transparent: true, opacity: 0.35 }), old = []; c.traverse(o => { if (o.isMesh) old.push([o, o.material]); });
  const tube1 = box(7, 2.1, 2.9, glass(0xffffff, 0.12), 0, 1.0, 0); tube1.castShadow = false; g.add(tube1); const air = over(120, 0, 3.4, (p, x, o) => { const h = 0.78 * Math.exp(-(((x + 0.3) / 1.6) ** 2)) * Math.exp(-(((p.b - 0.5) * 2.2 / 0.6) ** 2)); o.set(x, Math.max(0.1 + p.a * 1.5, h + 0.1 + p.a * 0.9), (p.b - 0.5) * 2.2); }); g.add(air); let m = '';
  return { group: g, state: s, view: { yaw: -0.95, pitch: 0.3, target: [0.1, 0.75, 0], wide: 3.2, tall: 1.45, ground: -0.06 }, controls: [pick('how', 'Test with', 'Wind tunnel', 'Computer'), range('v', 'Air speed', 0, 180, 5, ' km/h')], read: () => s.how === 'Computer' ? { big: 'Virtual', small: 'The car is split into millions of tiny cells and the air is calculated.' } : { big: s.v + ' km/h', small: s.v >= 180 ? 'That is the most the rules allow.' : 'of real air over a scale model.' }, tags: [],
    update(dt) { if (m !== s.how) { m = s.how; old.forEach(([o, q]) => { o.material = m === 'Computer' ? (Array.isArray(q) ? q.map(() => wire) : wire) : q; o.castShadow = m !== 'Computer'; }); tube1.visible = m !== 'Computer'; air.material.color.setHex(m === 'Computer' ? C.warm : C.white); } air.visible = s.v > 0; air.userData.step(dt, calm() ? 0 : s.v / 180 * 3.4); return true; } };
}
export const speedAt = (u, b) => { const z = [[0, 300], [0.1, 318], [0.17, b ? 118 : 110], [0.27, 205], [0.36, b ? 168 : 180], [0.52, 305], [0.6, b ? 92 : 84], [0.7, 190], [0.78, b ? 140 : 150], [0.9, 285], [1, 300]]; let i = 0; while (i < z.length - 2 && u > z[i + 1][0]) i++; const t = clamp((u - z[i][0]) / (z[i + 1][0] - z[i][0]), 0, 1), e = t * t * (3 - 2 * t); return z[i][1] + (z[i + 1][1] - z[i][1]) * e; };
function data() {
  const g = G(), s = { at: 0.17 }, mk = (b, c, z) => { const sh = new THREE.Shape(); sh.moveTo(-1.7, 0); for (let i = 0; i <= 120; i++) sh.lineTo(-1.7 + i / 120 * 3.4, speedAt(i / 120, b) / 260); sh.lineTo(1.7, 0); const q = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }); const x = mesh(q, mat(c)); x.position.z = z; g.add(x); }; mk(false, C.cut, 0.12); mk(true, C.yellow, -0.3); const p = box(0.03, 1.45, 0.85, glass(C.ink, 0.6), 0, 0.72, 0); g.add(p); let x = 0.17;
  return { group: g, state: s, view: { yaw: 1.2, pitch: 0.26, target: [0, 0.6, 0], wide: 1.95, tall: 1.0 }, controls: [range('at', 'Place on lap', 0, 1, 0.01)], read() { const a = Math.round(speedAt(s.at, false)), b = Math.round(speedAt(s.at, true)), d = a - b; return { big: `${a} / ${b}`, small: Math.abs(d) < 2 ? 'km/h. Nothing in it here.' : d > 0 ? `km/h. The red driver is ${d} faster here.` : `km/h. The yellow driver is ${-d} faster here.` }; }, tags: [], update(dt) { x = ease(x, s.at, dt, 14); p.position.x = -1.7 + x * 3.4; return true; } };
}

export const SCENES2 = { friction, mechgrip, efficiency, traction, understeer: () => corner('under'), oversteer: () => corner('over'), balance: () => corner('bal'), torque, power, dirtyair: () => follow('dirty'), slipstream: () => follow('slip'), pressure, wear, blistering: blister,
  anatomy, frontwing, nose, floor, sidepods, rearwing, cell, halo, steering, suspension, brakes, compounds, gearbox, diff, fuel, engine, turbo, mguk, battery, lap, overtake, line, braking, rain, gforce, start, pit, undercut: under, stints, safetycar, weekend, quali, sprint, points, flags, penalties, weighing, crash, tunnel, data };
