// The live 3D stage and one scene per lesson. Each scene returns { group, view, controls, read, update }.
import * as THREE from './three.module.min.js';
import { C, M, mat, mesh, box, rod, loft, wing, wheel, car, arrow, dashes, WHEELS } from './models.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const ease = (a, b, dt, k = 9) => a + (b - a) * (1 - Math.exp(-k * dt));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Stage {
  constructor(canvas, overlay) {
    this.canvas = canvas; this.overlay = overlay;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc6b2, 2.3));
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 2.5); sun.position.set(2.5, 6, -3.5); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 16 });
    this.scene.add(sun, sun.target);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2 }));
    this.ground.rotation.x = -Math.PI / 2; this.ground.receiveShadow = true; this.scene.add(this.ground);
    this.yaw = this.toYaw = -0.8; this.pitch = this.toPitch = 0.4; this.zoom = this.toZoom = 1; this.target = V(0, 0.4, 0);
    this.visible = true; this.touched = false; this.dirty = 3; this.t = 0; this.last = 0; this.pointers = new Map();
    this.bind();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    new IntersectionObserver(e => { this.visible = e[e.length - 1].isIntersecting; if (this.visible) this.wake(); }).observe(canvas);
    this.loop = this.loop.bind(this); this.manual = false; requestAnimationFrame(this.loop);
  }
  wake() { this.dirty = 3; }
  bind() {
    const c = this.canvas, P = this.pointers; let moved = 0, pinch = 0;
    const gap = () => { const [a, b] = [...P.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    c.addEventListener('pointerdown', e => {
      P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 1) moved = 0; else { moved = 99; pinch = gap(); }
      try { c.setPointerCapture(e.pointerId); } catch (_) {}
      this.touched = true;
    });
    c.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (P.size === 1) { this.toYaw += dx * 0.009; this.toPitch = clamp(this.toPitch + dy * 0.007, 0.06, 1.35); }
      else if (P.size === 2) { const g = gap(); if (pinch > 0 && g > 0) this.toZoom = clamp(this.toZoom * g / pinch, 0.75, 2.6); pinch = g; }
      this.wake();
    });
    const up = e => {
      if (!P.delete(e.pointerId)) return;
      if (e.type === 'pointerup' && moved < 9 && this.world && this.world.tap) {
        const r = c.getBoundingClientRect(), ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.camera);
        const hit = ray.intersectObject(this.world.group, true)[0]; let o = hit && hit.object;
        while (o && !o.userData.part) o = o.parent;
        this.world.tap(o ? o.userData.part : null); this.wake();
      }
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); this.toZoom = clamp(this.toZoom * Math.exp(-e.deltaY * 0.01), 0.75, 2.6); this.wake(); }, { passive: false });
    c.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key]; if (!k) return;
      e.preventDefault(); this.touched = true; this.toYaw += k[0]; this.toPitch = clamp(this.toPitch + k[1], 0.06, 1.35); this.wake();
    });
  }
  show(world, color) {
    if (this.world) { this.scene.remove(this.world.group); this.world.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); }); }
    this.overlay.textContent = ''; this.world = world; this.scene.background = new THREE.Color(color); this.scene.add(world.group);
    const v = world.view; this.yaw = this.toYaw = v.yaw; this.pitch = this.toPitch = v.pitch; this.zoom = this.toZoom = 1; this.target.set(...v.target); this.touched = false;
    this.ground.position.y = v.ground || 0; this.ground.visible = v.ground !== null;
    this.tags = (world.tags || []).map(t => { const d = document.createElement('span'); d.className = 'tag'; this.overlay.append(d); return Object.assign({ el: d }, t); });
    this.resize(); this.wake();
  }
  resize() {
    const b = this.canvas.parentElement; if (!b) return; const w = b.clientWidth, h = b.clientHeight; if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.w = w; this.h = h; this.wake();
  }
  loop(now) {
    requestAnimationFrame(this.loop); if (this.manual) return;
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016); this.last = now;
    if (!this.visible || document.hidden || !this.world || !this.w) return;
    this.step(dt);
  }
  step(dt) {
    this.t += dt; const W = this.world, v = W.view;
    if (v.sway && !this.touched && !calm()) { this.toYaw = v.yaw + Math.sin(this.t * 0.45) * v.sway; this.dirty = Math.max(this.dirty, 1); }
    const busy = W.update ? W.update(dt, this.t) : false;
    const d = Math.abs(this.toYaw - this.yaw) + Math.abs(this.toPitch - this.pitch) + Math.abs(this.toZoom - this.zoom);
    if (d > 0.0005) this.dirty = Math.max(this.dirty, 2);
    if (!busy && this.dirty <= 0) return;
    this.dirty--; this.draw(dt);
  }
  draw(dt = 1) {
    const v = this.world.view;
    this.yaw = ease(this.yaw, this.toYaw, dt, 14); this.pitch = ease(this.pitch, this.toPitch, dt, 14); this.zoom = ease(this.zoom, this.toZoom, dt, 14);
    const hv = this.camera.fov * Math.PI / 360, hh = Math.atan(Math.tan(hv) * this.camera.aspect);
    const dist = Math.max(v.tall / Math.tan(hv), v.wide / Math.tan(hh)) / this.zoom, cp = Math.cos(this.pitch);
    this.camera.position.set(this.target.x + dist * cp * Math.cos(this.yaw), this.target.y + dist * Math.sin(this.pitch), this.target.z + dist * cp * Math.sin(this.yaw));
    this.camera.lookAt(this.target); this.renderer.render(this.scene, this.camera);
    for (const t of this.tags) {
      const p = t.at().project(this.camera), text = t.text(); if (t.el.textContent !== text) t.el.textContent = text;
      t.el.hidden = !text; t.el.style.transform = `translate(${((p.x + 1) / 2 * this.w).toFixed(1)}px,${((1 - p.y) / 2 * this.h).toFixed(1)}px) translate(-50%,-50%)`;
    }
  }
}

/* ---------- Garage ---------- */
export function garage(onPick) {
  const g = car(), P = g.userData.parts; let apart = 0, to = 0, picked = null;
  const base = {}; for (const k in P) base[k] = P[k].position.clone();
  const glow = [];
  const pick = id => {
    if (id === 'tyreRear2') id = 'tyreRear';
    picked = id; while (glow.length) { const [o, m] = glow.pop(); [].concat(o.material).forEach(x => x.dispose()); o.material = m; }
    if (id) for (const k of id === 'podL' || id === 'podR' ? ['podL', 'podR'] : id === 'tyreRear' ? ['tyreRear', 'tyreRear2'] : [id]) P[k].traverse(o => {
      if (!o.isMesh) return; glow.push([o, o.material]);
      const f = x => { const y = x.clone(); y.color.lerp(new THREE.Color(C.air), 0.72); return y; };
      o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material);
    });
  };
  return {
    group: g, view: { yaw: -0.8, pitch: 0.42, target: [0.3, 0.38, 0], wide: 2.75, tall: 1.35, sway: 0.2 },
    tap: id => { if (id) { pick(id); onPick(picked); } },
    pick, setApart: v => { to = v; },
    update(dt) {
      const was = apart; apart = calm() ? to : ease(apart, to, dt, 8); if (Math.abs(apart - to) < 0.001) apart = to;
      if (was === apart) return false;
      for (const k in P) P[k].position.copy(base[k]).addScaledVector(P[k].userData.out, apart);
      this.view.wide = 2.75 + apart * 0.95; this.view.tall = 1.35 + apart * 0.75;
      return true;
    }
  };
}

/* ---------- 1 Grip ---------- */
const SURF = { Dry: 1, Wet: 0.68, Icy: 0.22 };
function grip() {
  const m = M(), g = new THREE.Group(), s = { brake: 0.3, turn: 0.4, surface: 'Dry' }; let lim = 1, spin = 0, shake = 0, wob = 0;
  // a square of road, lifted out like a slice of cake
  g.add(box(2.3, 0.05, 2.3, mat(0x4a5157, { roughness: 1 }), 0, -0.025, 0), box(2.3, 0.1, 2.3, m.cut, 0, -0.1, 0), box(2.3, 0.14, 2.3, mat(0xb9a57c, { roughness: 1 }), 0, -0.22, 0));
  const w = wheel(0.34, m, { slice: 1.2, start: 4.09 }), hold = new THREE.Group(); w.position.y = 0.356; hold.add(w); g.add(hold);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 10, 90), new THREE.MeshBasicMaterial({ color: C.white })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; g.add(ring);
  const A = arrow(C.yellow); A.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 5; } }); A.userData.mat.depthTest = false; A.userData.mat.emissive.setHex(0x3a2a08); A.userData.mat.transparent = true; A.scale.set(1.5, 1, 1.5); g.add(A);
  const film = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ color: 0xbfe2f2, transparent: true, opacity: 0 })); film.rotation.x = -Math.PI / 2; film.position.y = 0.006; g.add(film);
  const used = () => Math.hypot(s.brake, s.turn) / SURF[s.surface];
  return {
    group: g, state: s, view: { yaw: 2.8, pitch: 0.62, target: [0, 0.3, 0], wide: 1.7, tall: 1.12, ground: -0.29 },
    controls: [
      { type: 'range', id: 'brake', label: 'Brake', min: 0, max: 1, step: 0.01 }, { type: 'range', id: 'turn', label: 'Turn', min: 0, max: 1, step: 0.01 },
      { type: 'pick', id: 'surface', label: 'Road', options: ['Dry', 'Wet', 'Icy'] }],
    read() { const u = used(); return { big: u > 1 ? 'Sliding' : Math.round(u * 100) + '%', small: u > 1 ? 'You asked for more grip than this road gives.' : 'of the grip used. The white ring is the limit.', bad: u > 1 }; },
    tags: [{ at: () => V(0, 0.03, 0).add(V(0.1, 0, -0.99).multiplyScalar(lim)), text: () => 'limit' }],
    update(dt, t) {
      lim = ease(lim, SURF[s.surface], dt); ring.scale.setScalar(Math.max(0.05, lim)); film.material.opacity = ease(film.material.opacity, { Dry: 0, Wet: 0.28, Icy: 0.75 }[s.surface], dt);
      const slide = used() > 1, d = V(-s.brake, 0, s.turn), len = d.length();
      A.userData.set(V(0, 0.05, 0), len > 0.001 ? d : V(1, 0, 0), Math.min(len, 1.35)); A.userData.mat.color.setHex(slide ? C.cut : C.yellow);
      shake = ease(shake, slide ? 1 : 0, dt); wob = ease(wob, slide ? 0 : -s.turn * 0.32, dt, 6);
      hold.rotation.y = wob + (calm() ? 0 : Math.sin(t * 31) * 0.035 * shake); hold.position.z = -(calm() ? 0.12 : 0.12 + Math.sin(t * 3) * 0.05) * shake;
      if (!calm()) { spin -= dt * (slide && s.brake > s.turn ? 0 : 2.2 * (1 - s.brake * 0.6)); w.userData.spin.rotation.z = spin; }
      return true;
    }
  };
}

/* ---------- airflow helper ---------- */
export function flow(count, color, seedFn, path, speedFn) {
  const D = dashes(count, color), S = Array.from({ length: count }, (_, i) => seedFn(i)), o = new THREE.Object3D(), a = V(0, 0, 0), b = V(0, 0, 0);
  D.userData.step = (dt, rate) => {
    for (let i = 0; i < count; i++) {
      const s = S[i]; s.x -= dt * rate * (speedFn ? speedFn(s) : 1); if (s.x < -s.len) s.x += s.len * 2;
      path(s, s.x, a); path(s, s.x - 0.05, b); o.position.copy(a);
      o.rotation.set(0, 0, 0); o.quaternion.setFromUnitVectors(V(-1, 0, 0), b.sub(a).normalize());
      const f = clamp((s.len - Math.abs(s.x)) * 2.2, 0, 1); o.scale.set(f, f, f); o.updateMatrix(); D.setMatrixAt(i, o.matrix);
    }
    D.instanceMatrix.needsUpdate = true;
  };
  return D;
}
export const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- 2 Downforce ---------- */
function downforce() {
  const s = { speed: 150, look: 'Whole car' }, g = new THREE.Group(), full = new THREE.Group(), slice = new THREE.Group(); g.add(full, slice);
  const c = car(); full.add(c); let v = 150;
  const arrows = [[2.35, 0.36, 0.55], [-0.35, 1.25, 0.95], [-2.3, 1.05, 0.62]].map(([x, y, k]) => { const a = arrow(C.air); full.add(a); return { a, x, y, k }; });
  const over = flow(46, C.white, i => ({ x: (rnd(i, 1) * 2 - 1) * 3.4, len: 3.4, y: 0.25 + rnd(i, 2) * 1.2, z: (rnd(i, 3) * 2 - 1) * 1.15 }),
    (p, x, o) => { const h = 0.75 * Math.exp(-(((x + 0.3) / 1.7) ** 2)) * Math.exp(-((p.z / 0.55) ** 2)); o.set(x, Math.max(p.y, h + 0.12 + p.y * 0.35), p.z); });
  full.add(over);
  // one wing, sawn through
  const m = M(), w = wing(1.7, 1.5, 0.2, m.paint, m.cut, { thick: 0.15, camber: 0.11 }); w.position.y = 0.95; slice.add(w);
  const bend = x => 0.34 / (1 + Math.exp((x + 0.35) * 5));
  const mk = (n, col, sign) => flow(n, col, i => ({ x: (rnd(i, 4 + sign) * 2 - 1) * 1.75, len: 1.75, d: 0.05 + rnd(i, 7 + sign) * 0.5, z: (rnd(i, 9 + sign) - 0.5) * 1.45 }),
    (p, x, o) => { const q = clamp(1 - (x / 0.9) ** 2, 0, 1), body = sign > 0 ? 0.03 * q : -(0.3 * q); o.set(x, 0.95 + bend(x) - 0.12 + body + sign * p.d * (sign > 0 ? 1 : 1 - 0.35 * q) , p.z); },
    p => sign > 0 ? 0.8 : 1 + 0.75 * clamp(1 - (p.x / 0.9) ** 2, 0, 1));
  const hi = mk(34, C.warm, 1), lo = mk(44, C.air, -1); slice.add(hi, lo);
  const push = [-0.45, 0, 0.45].map(x => { const a = arrow(C.warm); slice.add(a); return { a, x }; });
  const view = { yaw: -0.95, pitch: 0.3, target: [0.25, 0.6, 0], wide: 2.85, tall: 1.4 };
  return {
    group: g, state: s, view,
    controls: [{ type: 'range', id: 'speed', label: 'Speed', min: 0, max: 300, step: 5, unit: ' km/h' }, { type: 'pick', id: 'look', label: 'Show', options: ['Whole car', 'Wing slice'] }],
    read() { const k = (s.speed / 100) ** 2; return { big: '×' + (k < 10 ? k.toFixed(1) : Math.round(k)), small: 'the downforce this car makes at 100 km/h.' }; },
    tags: [{ at: () => V(0.55, 1.93, 0), text: () => s.look === 'Wing slice' ? 'slower air pushes harder' : '' }, { at: () => V(0.35, 0.3, 0), text: () => s.look === 'Wing slice' ? 'faster air pushes less' : '' }],
    changed(id, stage) { if (id !== 'look') return; const sl = s.look === 'Wing slice'; Object.assign(view, sl ? { wide: 1.6, tall: 1.05, target: [0, 0.95, 0] } : { wide: 2.85, tall: 1.4, target: [0.25, 0.6, 0] }); stage.target.set(...view.target); stage.toYaw = sl ? -1.25 : -0.95; stage.toPitch = sl ? 0.16 : 0.3; stage.touched = true; },
    update(dt) {
      v = ease(v, s.speed, dt); const k = (v / 300) ** 2, sl = s.look === 'Wing slice'; full.visible = !sl; slice.visible = sl;
      const rate = calm() ? 0 : v / 300 * 6;
      if (!sl) {
        over.visible = v > 4; over.userData.step(dt, rate);
        c.position.y = -0.028 * k; for (const q in c.userData.wheels) { c.userData.wheels[q].position.y = 0.356 + 0.028 * k; if (!calm()) c.userData.wheels[q].userData.spin.rotation.z -= dt * v / 300 * 20; }
        for (const q of arrows) { const L = q.k * 1.5 * k; q.a.userData.set(V(q.x, q.y + L + 0.05, 0), V(0, -1, 0), L); }
      } else {
        hi.visible = lo.visible = v > 4; hi.userData.step(dt, rate * 0.6); lo.userData.step(dt, rate * 0.6);
        for (const q of push) { const L = 0.75 * k; q.a.userData.set(V(q.x, 1.12 + L - q.x * 0.2, 0), V(0, -1, 0), L); }
      }
      return true;
    }
  };
}

/* ---------- 3 Drag ---------- */
const SHAPES = { Brick: { cd: 1.05, tail: 1.5, rough: 0.2 }, Ball: { cd: 0.47, tail: 0.8, rough: 0.1 }, Teardrop: { cd: 0.04, tail: 0, rough: 0 } };
function drag() {
  const m = M(), g = new THREE.Group(), s = { shape: 'Brick', speed: 150 }, Y = 0.85, r = 0.42; let v = 150, len = 0;
  const kinds = {
    Brick: box(0.74, 0.74, 0.74, m.paint), Ball: mesh(new THREE.SphereGeometry(r, 48, 32), m.paint),
    Teardrop: mesh(new THREE.LatheGeometry(Array.from({ length: 41 }, (_, i) => { const t = i / 40; return new THREE.Vector2(Math.max(0.0001, r * 2.598 * Math.sqrt(t) * (1 - t)), (0.333 - t) * 2.0); }), 56), m.paint)
  };
  kinds.Teardrop.rotation.z = -Math.PI / 2;
  for (const k in kinds) { kinds[k].position.y = Y; g.add(kinds[k]); }
  g.add(rod([0, 0, 0], [0, Y - 0.3, 0], 0.03, m.ink)); const foot = mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.05, 40), m.ink); foot.position.y = 0.025; g.add(foot);
  const wide = x => { // how far the air has been shoved aside at this point
    if (s.shape === 'Teardrop') { const t = 0.333 - x / 2; return t <= 0 || t >= 1 ? 0 : r * 2.598 * Math.sqrt(t) * (1 - t); }
    const S = SHAPES[s.shape], f = s.shape === 'Ball' ? r : 0.47;
    if (x > f) return f * 0.9 * Math.exp(-((x - f) / 0.28)); if (x > 0) return s.shape === 'Ball' ? Math.sqrt(Math.max(0, r * r - x * x)) * 0.35 + r * 0.65 : f; return f * Math.exp(-((x / S.tail) ** 2) * 0.35);
  };
  const air = flow(130, C.white, i => { const a = rnd(i, 1) * 6.283, q = 0.05 + Math.sqrt(rnd(i, 2)) * 0.85; return { x: (rnd(i, 3) * 2 - 1) * 2.2, len: 2.2, a, q, k: rnd(i, 4) }; },
    (p, x, o) => { const R = wide(x) * 1.06, q = Math.sqrt(p.q * p.q + R * R), S = SHAPES[s.shape], w = x < -0.1 ? S.rough * clamp(-x * 1.4, 0, 1) * Math.exp(-p.q * 1.6) : 0;
      o.set(x, Math.max(0.03, Y + q * Math.sin(p.a) + w * Math.sin(x * 9 + p.k * 40)), q * Math.cos(p.a) + w * Math.cos(x * 7 + p.k * 60)); });
  g.add(air);
  // the churned-up pocket behind
  const swirl = dashes(60, C.air, [0.11, 0.022, 0.022]), o3 = new THREE.Object3D(); g.add(swirl); let st = 0;
  const A = arrow(C.cut); g.add(A);
  const num = () => SHAPES[s.shape].cd * (s.speed / 100) ** 2;
  return {
    group: g, state: s, view: { yaw: -1.05, pitch: 0.24, target: [-0.3, 0.85, 0], wide: 1.85, tall: 1.12 },
    controls: [{ type: 'pick', id: 'shape', label: 'Shape', options: ['Brick', 'Ball', 'Teardrop'] }, { type: 'range', id: 'speed', label: 'Speed', min: 0, max: 300, step: 5, unit: ' km/h' }],
    read() { const n = num() / 0.04; return { big: '×' + (n < 10 ? n.toFixed(1) : Math.round(n)), small: 'the drag of the teardrop at 100 km/h. All three are equally wide.' }; },
    tags: [{ at: () => V(0.3, Y + 0.72, 0), text: () => 'drag' }, { at: () => V(-1.0 - (s.shape === 'Teardrop' ? 0.35 : 0), Y - 0.62, 0), text: () => s.shape === 'Teardrop' ? 'air closes up neatly' : 'churned-up air' }],
    update(dt) {
      v = ease(v, s.speed, dt); for (const k in kinds) kinds[k].visible = k === s.shape;
      const rate = calm() ? 0 : v / 300 * 5; air.visible = v > 4; air.userData.step(dt, rate); st += dt * rate * 1.1;
      const S = SHAPES[s.shape]; swirl.visible = S.tail > 0 && v > 20;
      if (swirl.visible) { for (let i = 0; i < 60; i++) { const life = (rnd(i, 1) + st * 0.3) % 1, a = rnd(i, 2) * 6.28 + st * (4 + rnd(i, 3) * 3) * (i % 2 ? 1 : -1), R = 0.08 + rnd(i, 4) * 0.27;
        o3.position.set(-0.45 - life * S.tail * 0.9, Y + Math.sin(a) * R, Math.cos(a) * R * 0.9); o3.rotation.set(a, a * 0.7, a + 1.57); o3.scale.setScalar(Math.sin(life * Math.PI)); o3.updateMatrix(); swirl.setMatrixAt(i, o3.matrix); } swirl.instanceMatrix.needsUpdate = true; }
      len = ease(len, clamp(Math.sqrt(S.cd * (v / 300) ** 2) * 1.5, 0, 1.5), dt); A.userData.set(V(-0.55, Y + 0.72, 0).setX(0.2), V(-1, 0, 0), len);
      return true;
    }
  };
}

/* ---------- 4 Load transfer ---------- */
export const loads = (ax, ay) => { // g forces: ax > 0 accelerates, ay > 0 turns left. Share of the car's weight on each tyre.
  const L = ax * 0.3 / 3.4, T = ay * 0.3 / 1.6;
  return { fl: 0.25 - L / 2 - T / 2, fr: 0.25 - L / 2 + T / 2, rl: 0.25 + L / 2 - T / 2, rr: 0.25 + L / 2 + T / 2 };
};
function load() {
  const s = { pad: [0, 0], springs: 'Soft' }, g = new THREE.Group(), c = car({ sliced: false }), wh = c.userData.wheels, P = c.userData.parts; g.add(c); let ax = 0, ay = 0, soft = 1;
  const body = new THREE.Group(); body.position.y = 0.3; for (const k in P) if (!/^tyre/.test(k)) { P[k].position.y -= 0.3; body.add(P[k]); } c.add(body);
  const pads = {}; for (const k in WHEELS) { const d = mesh(new THREE.CylinderGeometry(1, 1, 0.05, 48), mat(C.yellow, { roughness: 0.7 })); d.castShadow = false; d.position.set(WHEELS[k][0], 0.03, WHEELS[k][2] * 1.25); g.add(d); pads[k] = d; }
  c.position.y = 0.055; let now = loads(0, 0);
  const ball = mesh(new THREE.SphereGeometry(0.1, 24, 16), M().cut); ball.position.y = 1.35;
  return {
    group: g, state: s, view: { yaw: -0.6, pitch: 0.72, target: [0.1, 0.3, 0], wide: 2.8, tall: 1.8 },
    controls: [{ type: 'pad', id: 'pad', label: 'Drive', names: ['Accelerate', 'Brake', 'Left', 'Right'] }, { type: 'pick', id: 'springs', label: 'Springs', options: ['Soft', 'Locked solid'] }],
    read() {
      const [x, y] = s.pad, q = loads(y * 2, -x * 2), n = { fl: 'front left', fr: 'front right', rl: 'rear left', rr: 'rear right' };
      const k = Object.keys(q).sort((a, b) => q[b] - q[a])[0]; const flat = Math.hypot(x, y) < 0.06;
      return { big: flat ? '25% each' : Math.round(q[k] * 100) + '%', small: flat ? 'Drag the dot to brake, turn or accelerate.' : (Math.abs(q[k] - Math.max(...Object.keys(q).filter(j => j !== k).map(j => q[j]))) < 0.012 ? 'of the car’s weight on each of the two busiest tyres.' : `of the car’s weight on the ${n[k]} tyre.`) };
    },
    tags: Object.keys(WHEELS).map(k => ({ at: () => V(WHEELS[k][0], 0.1, WHEELS[k][2] * 1.25 + Math.sign(WHEELS[k][2]) * 0.42), text: () => Math.round(now[k] * 100) + '%' })),
    update(dt) {
      ax = ease(ax, s.pad[1] * 2, dt, 7); ay = ease(ay, -s.pad[0] * 2, dt, 7); soft = ease(soft, s.springs === 'Soft' ? 1 : 0, dt, 7);
      now = loads(ax, ay); for (const k in pads) { const r = 0.62 * Math.sqrt(Math.max(0.004, now[k]) / 0.25); pads[k].scale.set(r, 1, r); pads[k].material.color.setHex(now[k] > 0.34 ? C.cut : C.yellow); }
      body.rotation.z = ax * 0.026 * soft; body.rotation.x = ay * 0.045 * soft; for (const k of ['fl', 'fr']) wh[k].rotation.y = ay * 0.11;
      return true;
    }
  };
}

/* ---------- 5 Tyre temperature ---------- */
export const HEAT = { 'Push hard': [14.56, 1.74], Cruise: [9.92, 1.53], 'Safety car': [2.5, 0.3] };
export const heatStep = (T, mode, dt) => { const [h, f] = HEAT[mode]; const a = T.skin, b = T.core; T.skin += dt * (h - 0.35 * (a - b) - 0.12 * (a - 30)); T.core += dt * (f + 0.12 * (a - b) - 0.03 * (b - 30)); };
export const inWindow = t => t >= 90 && t <= 110;
const RAMP = [[40, 0x2a5fa8], [75, 0x4aa3d8], [92, 0x4fae6a], [108, 0x4fae6a], [118, 0xf08a24], [130, 0xc81e1e]];
const heat = (t, c) => { if (t <= RAMP[0][0]) return c.setHex(RAMP[0][1]); for (let i = 1; i < RAMP.length; i++) if (t <= RAMP[i][0]) return c.setHex(RAMP[i - 1][1]).lerp(new THREE.Color(RAMP[i][1]), (t - RAMP[i - 1][0]) / (RAMP[i][0] - RAMP[i - 1][0])); return c.setHex(RAMP[5][1]); };
function temperature() {
  const s = { mode: 'Cruise', held: 0, best: 0 }, T = { skin: 70, core: 70 }, m = M(), g = new THREE.Group(); let spin = 0;
  const L = { carcass: mat(0x24272b, { side: 2 }), bulk: mat(0x555555, { side: 2 }), surface: mat(0x555555, { side: 2 }) };
  const w = wheel(0.4, m, { slice: 1.8, start: 3.05, layers: L, radii: [0.286, 0.302, 0.337, 0.357] }); w.scale.setScalar(2); w.position.y = 0.712; g.add(w);
  return {
    group: g, state: s, temps: T, view: { yaw: -0.62, pitch: 0.34, target: [0, 0.7, 0], wide: 1.02, tall: 0.95 },
    controls: [{ type: 'pick', id: 'mode', label: 'Pace', options: ['Push hard', 'Cruise', 'Safety car'] }],
    read() {
      const a = T.skin, b = T.core, ok = inWindow(a) && inWindow(b); let small;
      if (ok) small = `Both in the window for ${Math.floor(s.held)} s. ${s.best >= 10 ? 'You did it.' : 'Hold it for 10.'}`;
      else if (b < 90 && a > 110) small = 'Hot skin, cold middle.'; else if (b < 90) small = 'Still too cold inside. Aim for 90 to 110 °C.'; else if (a > 110 || b > 110) small = 'Too hot. Back off a little.'; else small = 'The skin has cooled off.';
      return { big: `${Math.round(a)}° / ${Math.round(b)}°`, small, bad: a > 110 || b > 110, good: ok, cap: 'skin / middle' };
    },
    tags: [[0.347, 'skin', 0.12], [0.319, 'middle', -0.14]].map(([r, n, z]) => ({ at: () => w.userData.spin.localToWorld(V(Math.sin(3.05) * r, -Math.cos(3.05) * r, z)), text: () => n })),
    update(dt) {
      heatStep(T, s.mode, dt * 0.8); if (inWindow(T.skin) && inWindow(T.core)) { s.held += dt; s.best = Math.max(s.best, s.held); } else s.held = 0;
      heat(T.skin, L.surface.color); heat(T.core, L.bulk.color);
      if (!calm()) { spin = Math.sin((this._t = (this._t || 0) + dt * { 'Push hard': 2.6, Cruise: 1.6, 'Safety car': 0.7 }[s.mode])) * 0.16; w.userData.spin.rotation.z = spin; }
      return true;
    }
  };
}

/* ---------- 6 Graining ---------- */
export const grain = (style, lap) => {
  const up = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
  if (style === 'Ease in') return 0.14 * up(lap / 3) * (1 - up((lap - 4) / 4)); const g = up(lap / 5);
  return style === 'Push, then calm' ? g * (1 - 0.9 * up((lap - 5) / 6)) : g;
};
function graining() {
  const s = { lap: 5, style: 'Push' }, m = M(), g = new THREE.Group(); let now = 0, drawn = -1;
  const W = 1.5, R0 = 1.75, A = 1.15, nx = 110, nz = 150, geo = new THREE.BufferGeometry(), pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array(pos.length), ix = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + 1, c = a + nz + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(ix);
  const skin = mesh(geo, mat(0xffffff, { vertexColors: true, side: 2, roughness: 0.95 })), hold = new THREE.Group(); hold.position.y = -1.0; g.add(hold); hold.add(skin);
  // the block of tyre underneath, cut faces in red
  const sh = new THREE.Shape(); sh.absarc(0, 0, R0 - 0.012, Math.PI / 2 - A / 2, Math.PI / 2 + A / 2, false); sh.absarc(0, 0, R0 - 0.34, Math.PI / 2 + A / 2, Math.PI / 2 - A / 2, true);
  const core = new THREE.ExtrudeGeometry(sh, { depth: W - 0.02, bevelEnabled: false, curveSegments: 40 }); core.translate(0, 0, -W / 2 + 0.01); hold.add(mesh(core, [m.cut, m.cut]));
  const ridge = (u, z) => { // u runs around the tyre, z across it. Rolled-up crumbs form wavy ridges.
    const w = z * 30 + Math.sin(u * 9 + z * 2.1) * 1.5 + Math.sin(u * 23 + z * 5) * 0.55, r = Math.max(0, Math.sin(w)) ** 1.6;
    return r * (0.55 + 0.45 * Math.sin(u * 31 + Math.floor(w / 6.283) * 2.4)) * clamp((W / 2 - Math.abs(z)) * 7, 0, 1);
  };
  const shape = k => {
    let p = 0; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++, p += 3) {
      const u = (i / nx - 0.5) * A, z = (j / nz - 0.5) * W, h = ridge(u * 1.6, z) * k, r = R0 + h * 0.075, l = 0.022 + h * 0.13;
      pos[p] = Math.sin(u) * r; pos[p + 1] = Math.cos(u) * r; pos[p + 2] = z; col[p] = l; col[p + 1] = l * 1.05; col[p + 2] = l * 1.12;
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  };
  shape(0); geo.computeBoundingSphere(); geo.boundingSphere.radius += 0.2;
  return {
    group: g, state: s, view: { yaw: -0.95, pitch: 0.6, target: [0, 0.5, 0], wide: 1.36, tall: 0.86 },
    controls: [{ type: 'pick', id: 'style', label: 'Driving', options: ['Push', 'Push, then calm', 'Ease in'] }, { type: 'range', id: 'lap', label: 'Lap', min: 0, max: 12, step: 1 }],
    read() { const k = grain(s.style, s.lap); return { big: k > 0.6 ? 'Heavy' : k > 0.25 ? 'Some' : k > 0.03 ? 'Light' : 'Clean', small: k > 0.6 ? 'The ridges hold the rest of the rubber off the road.' : k > 0.25 ? 'Ridges on the tread are costing some grip.' : k > 0.03 ? 'A few crumbs, little harm done.' : 'Smooth rubber, full contact.', bad: k > 0.6 }; },
    tags: [],
    update(dt) { const to = grain(s.style, s.lap); now = calm() ? to : ease(now, to, dt, 7); if (Math.abs(now - to) < 0.002) now = to; if (now === drawn) return false; drawn = now; shape(now); return true; }
  };
}

export const SCENES = { grip, downforce, drag, load, temperature, graining };
