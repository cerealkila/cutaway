// 3D building blocks. Units are roughly metres. +x is the front of the car, +y is up, +z is its right-hand side.
import * as THREE from './three.module.min.js';

export const C = {
  paint: 0xf5f3ec, ink: 0x1d2730, rubber: 0x24272b, cut: 0xe2332a, metal: 0x9aa4aa,
  carbon: 0x353d44, yellow: 0xf2b51d, air: 0x2c74b8, warm: 0xf08a24, white: 0xffffff
};
export const mat = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.62, metalness: 0.05 }, o));
export const M = () => ({
  paint: mat(C.paint, { side: THREE.DoubleSide, roughness: 0.45 }),
  carbon: mat(C.carbon, { side: THREE.DoubleSide, roughness: 0.55 }),
  rubber: mat(C.rubber, { side: THREE.DoubleSide, roughness: 0.9 }),
  cut: mat(C.cut, { side: THREE.DoubleSide, roughness: 0.7 }),
  metal: mat(C.metal, { metalness: 0.35, roughness: 0.4, side: THREE.DoubleSide }),
  yellow: mat(C.yellow), ink: mat(C.ink, { side: THREE.DoubleSide })
});
const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; return x; };
export { mesh };

export function box(w, h, d, m, x = 0, y = 0, z = 0) { const b = mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; }

export function rod(a, b, r, m) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const c = mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), m);
  c.position.copy(A).addScaledVector(d, 0.5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return c;
}

export function tube(points, r, m, seg = 40) {
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), seg, r, 10), m);
}

// A smooth body skinned over cross-sections. `open(x, angle)` leaves cells out, and every edge left behind is painted red.
export function loft(sections, matSkin, matCut, { rows = 44, seg = 40, open = null, z0 = 0, wall = 0.035, caps = true } = {}) {
  const at = t => {
    const f = t * (sections.length - 1), i = Math.min(sections.length - 2, Math.floor(f)), u = f - i;
    const g = k => {
      const p0 = sections[Math.max(0, i - 1)][k], p1 = sections[i][k], p2 = sections[i + 1][k], p3 = sections[Math.min(sections.length - 1, i + 2)][k];
      return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
    };
    return { x: g(0), y: g(1), w: Math.max(0.004, g(2)), h: Math.max(0.004, g(3)), n: g(4) };
  };
  const pos = [], idx = [], R = [], P = (s, a, k = 0) => {
    const c = Math.cos(a), n = Math.sin(a), e = 2 / s.n;
    const w = Math.max(0.002, s.w - k), h = Math.max(0.002, s.h - k);
    return [s.x, s.y + h * Math.sign(n) * Math.abs(n) ** e, z0 + w * Math.sign(c) * Math.abs(c) ** e];
  };
  for (let r = 0; r <= rows; r++) { const s = at(r / rows); R.push(s); for (let j = 0; j < seg; j++) pos.push(...P(s, j / seg * Math.PI * 2)); }
  const hole = (r, j) => {
    if (!open || r < 0 || r >= rows) return false;
    return open((R[r].x + R[r + 1].x) / 2, (((j % seg) + seg) % seg + 0.5) / seg * Math.PI * 2);
  };
  const cut = [];
  const lip = (r1, j1, r2, j2) => {
    const a = P(R[r1], j1 / seg * Math.PI * 2), b = P(R[r2], j2 / seg * Math.PI * 2);
    const c = P(R[r1], j1 / seg * Math.PI * 2, wall), d = P(R[r2], j2 / seg * Math.PI * 2, wall);
    cut.push(...a, ...b, ...d, ...a, ...d, ...c);
  };
  for (let r = 0; r < rows; r++) for (let j = 0; j < seg; j++) {
    if (hole(r, j)) continue;
    const a = r * seg + j, b = r * seg + (j + 1) % seg, c = a + seg, d = b + seg;
    idx.push(a, c, b, b, c, d);
    if (hole(r, j - 1)) lip(r, j, r + 1, j);
    if (hole(r, j + 1)) lip(r, j + 1, r + 1, j + 1);
    if (r > 0 && hole(r - 1, j)) lip(r, j, r, j + 1);
    if (r < rows - 1 && hole(r + 1, j)) lip(r + 1, j, r + 1, j + 1);
  }
  if (caps) for (const r of [0, rows]) {
    const k = pos.length / 3; pos.push(R[r].x, R[r].y, z0);
    for (let j = 0; j < seg; j++) { const a = r * seg + j, b = r * seg + (j + 1) % seg; r ? idx.push(a, k, b) : idx.push(a, b, k); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const out = new THREE.Group(); out.add(mesh(g, matSkin));
  if (cut.length) {
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(cut, 3)); q.computeVertexNormals();
    out.add(mesh(q, matCut));
  }
  return out;
}

// Wing section, upside down compared with an aeroplane's. Leading edge at +x.
export function wingShape(chord, tilt, thick = 0.13, camber = 0.1) {
  const top = [], bot = [];
  for (let i = 0; i <= 24; i++) {
    const t = (1 - Math.cos(i / 24 * Math.PI)) / 2;
    const th = 5 * thick * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4);
    const cam = -4 * camber * t * (1 - t);
    top.push([0.5 - t, cam + th]); bot.push([0.5 - t, cam - th]);
  }
  const c = Math.cos(tilt), s = Math.sin(tilt);
  const pts = top.concat(bot.reverse()).map(([x, y]) => new THREE.Vector2((x * c + y * s) * chord, (-x * s + y * c) * chord));
  return new THREE.Shape(pts);
}
export function wing(chord, span, tilt, m, mCut, opt = {}) {
  const g = new THREE.ExtrudeGeometry(wingShape(chord, tilt, opt.thick, opt.camber), { depth: span, bevelEnabled: false, steps: 1 });
  g.translate(0, 0, -span / 2);
  return mesh(g, [mCut, m]);
}

// Closed tyre layer, from radius r0 to r1, as [radius, across] points.
function ringProfile(r0, r1, w, sidewall) {
  const h = w / 2;
  if (!sidewall) {
    const s = 0.06;
    return [[r0, -h * 0.9], [r1 - s * 0.35, -h * 0.94], [r1 - s * 0.08, -h * 0.84], [r1, -h * 0.66], [r1, h * 0.66], [r1 - s * 0.08, h * 0.84], [r1 - s * 0.35, h * 0.94], [r0, h * 0.9]];
  }
  const t = 0.022;
  return [[0.232, -h * 0.86], [0.27, -h * 0.98], [0.31, -h], [r1 - 0.004, -h * 0.9], [r1, -h * 0.8], [r1, h * 0.8], [r1 - 0.004, h * 0.9], [0.31, h], [0.27, h * 0.98], [0.232, h * 0.86],
    [0.232, h * 0.86 - t], [0.29, h - t * 1.2], [r0, h * 0.84 - t * 0.4], [r0, -h * 0.84 + t * 0.4], [0.29, -h + t * 1.2], [0.232, -h * 0.86 + t]];
}
function layer(profile, start, len, skin, face) {
  const g = new THREE.Group();
  const pts = profile.concat([profile[0]]).map(p => new THREE.Vector2(p[0], p[1]));
  const geo = new THREE.LatheGeometry(pts, 72, start, len);
  g.add(mesh(geo, skin));
  if (len < Math.PI * 2 - 0.01) for (const phi of [start, start + len]) {
    const cap = mesh(new THREE.ShapeGeometry(new THREE.Shape(profile.map(p => new THREE.Vector2(p[0], p[1])))), face);
    cap.rotation.y = phi - Math.PI / 2; g.add(cap);
  }
  return g;
}

// A wheel standing in the x-y plane. `slice` removes that many radians so the inside shows.
export function wheel(width, mats, { slice = 0, layers = null, start = 0.35, radii: q = [0.305, 0.322, 0.345, 0.356] } = {}) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const body = new THREE.Group(); body.rotation.x = Math.PI / 2; spin.add(body);
  const len = Math.PI * 2 - slice, L = layers || {};
  const parts = {
    carcass: layer(ringProfile(q[0], q[1], width, true), start, len, L.carcass || mats.rubber, L.carcass || mats.cut),
    bulk: layer(ringProfile(q[1], q[2], width, false), start, len, L.bulk || mats.rubber, L.bulk || mats.cut),
    surface: layer(ringProfile(q[2], q[3], width * 0.985, false), start, len, L.surface || mats.rubber, L.surface || mats.cut)
  };
  body.add(parts.carcass, parts.bulk, parts.surface);
  const h = width / 2;
  const rim = mesh(new THREE.LatheGeometry([[0.236, -h * 0.9], [0.222, -h * 0.82], [0.2, -h * 0.4], [0.2, h * 0.4], [0.222, h * 0.82], [0.236, h * 0.9]].map(p => new THREE.Vector2(...p)), 56), mats.metal);
  body.add(rim);
  for (const side of [-1, 1]) {
    const face = new THREE.Group(); face.position.y = side * h * 0.62; body.add(face);
    for (let i = 0; i < 9; i++) {
      const s = box(0.15, 0.018, 0.03, mats.ink, 0.112, 0, 0), k = new THREE.Group(); k.rotation.y = i / 9 * Math.PI * 2; k.add(s); face.add(k);
    }
    const hub = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), mats.metal); face.add(hub);
  }
  const disc = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 40), mats.carbon); body.add(disc);
  g.userData = { spin, parts, disc };
  return g;
}

const R = 0.356, FX = 1.7, RX = -1.7, FZ = 0.78, RZ = 0.74;
export const WHEELS = { fl: [FX, R, -FZ], fr: [FX, R, FZ], rl: [RX, R, -RZ], rr: [RX, R, RZ] };

// The whole car. Each named part is a group, so it can be tapped, tinted and pulled away.
export function car({ sliced = true } = {}) {
  const m = M(), root = new THREE.Group(), parts = {};
  const part = (id, out, ...kids) => { const g = new THREE.Group(); g.add(...kids); g.userData = { part: id, out: new THREE.Vector3(...out) }; parts[id] = g; root.add(g); return g; };

  // Nose and cell
  part('nose', [0.75, 0.05, 0], loft([[2.62, 0.2, 0.09, 0.035, 2.4], [2.3, 0.25, 0.12, 0.065, 2.6], [1.8, 0.35, 0.16, 0.11, 2.8], [1.32, 0.42, 0.21, 0.155, 3]], m.paint, m.cut));
  const cell = loft([[1.32, 0.42, 0.21, 0.155, 3], [0.95, 0.45, 0.27, 0.2, 3], [0.5, 0.46, 0.33, 0.25, 3.2], [0, 0.46, 0.36, 0.28, 3.4], [-0.42, 0.46, 0.34, 0.29, 3.2]], m.paint, m.ink,
    { open: (x, a) => x > -0.22 && x < 0.55 && Math.abs(a - Math.PI / 2) < 0.62 });
  const seat = box(0.72, 0.05, 0.42, m.ink, 0.14, 0.36, 0);
  const helmet = mesh(new THREE.SphereGeometry(0.135, 28, 20), m.yellow); helmet.position.set(-0.02, 0.74, 0); helmet.scale.set(1.12, 1, 0.95);
  const visor = mesh(new THREE.SphereGeometry(0.137, 28, 10, 0, Math.PI * 2, 1.25, 0.5), m.ink); visor.position.copy(helmet.position); visor.scale.set(1.13, 1, 0.96);
  const chest = mesh(new THREE.SphereGeometry(0.2, 20, 14), m.ink); chest.position.set(0.02, 0.5, 0); chest.scale.set(0.9, 0.7, 0.9);
  part('cell', [0, 0, 0], cell, seat, chest, helmet, visor);
  part('halo', [0, 0.62, 0],
    tube([[-0.3, 0.76, 0.27], [-0.05, 0.89, 0.275], [0.28, 0.915, 0.2], [0.44, 0.905, 0], [0.28, 0.915, -0.2], [-0.05, 0.89, -0.275], [-0.3, 0.76, -0.27]], 0.026, m.ink, 60),
    rod([0.44, 0.9, 0], [0.66, 0.66, 0], 0.024, m.ink));

  // Engine cover, with its left side cut open
  const cover = loft([[-0.3, 0.66, 0.17, 0.36, 2.5], [-0.62, 0.64, 0.24, 0.38, 2.4], [-1.05, 0.58, 0.235, 0.34, 2.3], [-1.55, 0.5, 0.17, 0.25, 2.2], [-2.0, 0.44, 0.1, 0.15, 2.2], [-2.25, 0.43, 0.06, 0.08, 2.2]], m.paint, m.cut,
    { caps: false, wall: 0.045, open: sliced ? (x, a) => x < -0.62 && x > -1.62 && a > 1.95 && a < 4.3 : null });
  const inlet = mesh(new THREE.SphereGeometry(1, 24, 16), m.ink); inlet.scale.set(0.03, 0.12, 0.12); inlet.position.set(-0.31, 0.88, 0);
  part('cover', [-0.15, 0.85, 0], cover, inlet);

  // Power unit and gearbox
  const pu = [box(0.62, 0.2, 0.26, m.metal, -1.0, 0.42, 0), box(0.5, 0.1, 0.34, m.ink, -0.72, 0.27, 0)];
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const c = mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.2, 18), m.yellow); c.position.set(-0.8 - i * 0.2, 0.57, s * 0.09); c.rotation.x = s * 0.7; pu.push(c);
    pu.push(tube([[-0.8 - i * 0.2, 0.5, s * 0.14], [-0.95 - i * 0.16, 0.44, s * 0.17], [-1.36, 0.5, s * 0.08]], 0.017, m.metal, 16));
  }
  const turbo = mesh(new THREE.TorusGeometry(0.07, 0.035, 12, 26), m.metal); turbo.position.set(-1.4, 0.56, 0); turbo.rotation.y = Math.PI / 2; pu.push(turbo);
  part('engine', [0, 0.42, 0], ...pu);
  part('gearbox', [-0.35, 0.12, 0], loft([[-1.38, 0.4, 0.12, 0.12, 4], [-1.7, 0.39, 0.1, 0.1, 4], [-2.12, 0.38, 0.06, 0.07, 3]], m.metal, m.cut, { rows: 12, seg: 28 }), rod([-1.7, 0.36, -0.6], [-1.7, 0.36, 0.6], 0.022, m.ink));

  // Sidepods
  const pod = s => {
    const g = new THREE.Group();
    g.add(loft([[0.32, 0.5, 0.17, 0.13, 4], [0.05, 0.47, 0.2, 0.17, 3.6], [-0.5, 0.42, 0.21, 0.19, 3], [-1.1, 0.34, 0.15, 0.13, 2.6], [-1.6, 0.26, 0.07, 0.06, 2.4]], m.paint, m.cut, { z0: s * 0.46 }));
    g.add(box(0.012, 0.19, 0.27, m.ink, 0.327, 0.5, s * 0.46));
    return g;
  };
  part('podL', [0, 0.05, -0.62], pod(-1)); part('podR', [0, 0.05, 0.62], pod(1));

  // Floor and diffuser
  const fs = new THREE.Shape([[1.0, 0.2], [0.72, 0.5], [0.45, 0.7], [-1.15, 0.7], [-1.35, 0.5], [-1.95, 0.46], [-1.95, -0.46], [-1.35, -0.5], [-1.15, -0.7], [0.45, -0.7], [0.72, -0.5], [1.0, -0.2]].map(p => new THREE.Vector2(...p)));
  const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.03, bevelEnabled: false }); fg.rotateX(Math.PI / 2);
  const floor = mesh(fg, m.carbon); floor.position.y = 0.13;
  const ramp = box(0.42, 0.02, 0.92, m.carbon, -2.1, 0.2, 0); ramp.rotation.z = -0.42;
  const fins = [-0.42, -0.21, 0, 0.21, 0.42].map(z => box(0.4, 0.13, 0.012, m.carbon, -2.1, 0.17, z));
  part('floor', [0, -0.34, 0], floor, ramp, ...fins);

  // Wings
  const fw = [];
  [[2.5, 0.12, 0.3, 0.08], [2.27, 0.18, 0.2, 0.3], [2.13, 0.255, 0.16, 0.52]].forEach(([x, y, c, t]) => { const w = wing(c, 1.84, t, m.ink, m.cut); w.position.set(x, y, 0); fw.push(w); });
  for (const s of [-1, 1]) fw.push(box(0.56, 0.22, 0.016, m.paint, 2.33, 0.19, s * 0.925), rod([2.45, 0.13, s * 0.09], [2.45, 0.22, s * 0.07], 0.014, m.ink));
  part('frontWing', [1.05, -0.08, 0], ...fw);
  const rw = [];
  [[-2.2, 0.8, 0.3, 0.16], [-2.42, 0.89, 0.18, 0.62]].forEach(([x, y, c, t]) => { const w = wing(c, 0.96, t, m.ink, m.cut); w.position.set(x, y, 0); rw.push(w); });
  for (const s of [-1, 1]) rw.push(box(0.5, 0.42, 0.016, m.paint, -2.28, 0.78, s * 0.488), rod([-2.14, 0.45, s * 0.05], [-2.2, 0.78, s * 0.05], 0.014, m.ink));
  part('rearWing', [-0.75, 0.32, 0], ...rw);

  // Suspension
  const arms = [];
  for (const s of [-1, 1]) {
    arms.push(rod([1.5, 0.5, s * 0.17], [FX, 0.45, s * (FZ - 0.1)], 0.014, m.ink), rod([1.92, 0.42, s * 0.14], [FX, 0.45, s * (FZ - 0.1)], 0.014, m.ink),
      rod([1.48, 0.33, s * 0.17], [FX, 0.25, s * (FZ - 0.1)], 0.014, m.ink), rod([1.94, 0.3, s * 0.13], [FX, 0.25, s * (FZ - 0.1)], 0.014, m.ink), rod([1.62, 0.5, s * 0.17], [FX, 0.24, s * (FZ - 0.12)], 0.016, m.ink),
      rod([-1.45, 0.48, s * 0.1], [RX, 0.46, s * (RZ - 0.15)], 0.014, m.ink), rod([-1.98, 0.46, s * 0.06], [RX, 0.46, s * (RZ - 0.15)], 0.014, m.ink),
      rod([-1.45, 0.3, s * 0.1], [RX, 0.24, s * (RZ - 0.15)], 0.014, m.ink), rod([-1.98, 0.3, s * 0.06], [RX, 0.24, s * (RZ - 0.15)], 0.014, m.ink));
  }
  part('suspension', [0, 0.1, 0], ...arms);

  const wheels = {};
  const addWheel = (k, w, o, out) => { const x = wheel(w, m, o); x.position.set(...WHEELS[k]); wheels[k] = x; return part({ fl: 'tyreCut', fr: 'tyreFront', rl: 'tyreRear', rr: 'tyreRear2' }[k], out, x); };
  addWheel('fl', 0.28, { slice: sliced ? 1.75 : 0, start: 3.75 }, [0.15, 0, -0.6]);
  addWheel('fr', 0.28, {}, [0.15, 0, 0.6]);
  addWheel('rl', 0.375, {}, [-0.15, 0, -0.6]);
  addWheel('rr', 0.375, {}, [-0.15, 0, 0.6]);

  root.userData = { parts, wheels, mats: m };
  return root;
}

export function arrow(color) {
  const m = mat(color, { roughness: 0.5 }), g = new THREE.Group();
  const s = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 14), m), h = mesh(new THREE.ConeGeometry(0.095, 0.2, 20), m);
  g.add(s, h);
  g.userData.set = (from, dir, len) => {
    g.visible = len > 0.04; if (!g.visible) return;
    const L = Math.max(0.01, len - 0.18); s.scale.y = L; s.position.y = L / 2; h.position.y = L + 0.1 * Math.min(1, len / 0.18);
    h.scale.setScalar(Math.min(1, 0.4 + len));
    g.position.copy(from); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  };
  g.userData.mat = m;
  return g;
}

// Short dashes that ride the airflow.
export function dashes(count, color, size = [0.17, 0.014, 0.014]) {
  const x = new THREE.InstancedMesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color }), count);
  x.frustumCulled = false; return x;
}

// A small, simple car for track scenes. About 1 unit long, nose at +x.
export function mini(color = C.paint) {
  const g = new THREE.Group(), p = mat(color), k = mat(C.ink), t = mat(C.rubber);
  const nose = mesh(new THREE.ConeGeometry(0.075, 0.5, 4), p); nose.rotation.set(0, 0, -Math.PI / 2); nose.position.set(0.24, 0.1, 0); nose.scale.set(1, 1, 1.1);
  g.add(nose, box(0.5, 0.12, 0.2, p, -0.12, 0.12, 0), box(0.34, 0.09, 0.4, p, -0.12, 0.09, 0), box(0.3, 0.12, 0.08, p, -0.26, 0.22, 0),
    box(0.1, 0.02, 0.42, k, 0.46, 0.05, 0), box(0.1, 0.03, 0.34, k, -0.47, 0.27, 0), box(0.05, 0.16, 0.03, k, -0.45, 0.19, 0));
  const h = mesh(new THREE.SphereGeometry(0.055, 14, 10), mat(C.cut)); h.position.set(-0.04, 0.22, 0); g.add(h);
  g.userData.w = [[0.3, 0.19], [0.3, -0.19], [-0.33, 0.19], [-0.33, -0.19]].map(([x, z]) => { const w = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 18), t); w.rotation.x = Math.PI / 2; w.position.set(x, 0.085, z); g.add(w); return w; });
  g.userData.paint = p; return g;
}
