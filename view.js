// Screens and controls.
import { LESSONS, CHAPTERS, PARTS, PART_ORDER } from './lessons.js';
import { Stage, SCENES as S1, garage } from './scenes.js';
import { SCENES2 } from './scenes2.js';
import { gearsHome, gearsDrill, DRILLS, TONE } from './gears.js';
const SCENES = { ...S1, ...SCENES2 };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HOME = '#f2b51d';
let store, version, stage, holder, page, timer, leave = null;

const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BACK = icon('M15 5l-7 7 7 7'), NEXT = icon('M9 5l7 7-7 7');
const status = l => { const s = store.get(l.id); return !s ? '' : s.best < 0 ? 'Started' : s.best === 3 ? 'All 3 right' : `${s.best} of 3 right`; };

export function start(s, v) {
  store = s; version = v; page = $('#page');
  holder = document.createElement('div'); holder.className = 'stage';
  holder.innerHTML = '<canvas tabindex="0"></canvas><div class="tags" aria-hidden="true"></div>';
  try { stage = new Stage($('canvas', holder), $('.tags', holder)); }
  catch (e) { stage = null; holder.innerHTML = '<p class="no3d">This phone would not start the 3D view. Close other apps and open Cutaway again. The pictures and questions still work.</p>'; }
  addEventListener('hashchange', route); route(); window.__cutaway = { stage: () => stage };
}
function paint(color) { document.documentElement.style.setProperty('--tone', color); $('meta[name=theme-color]').content = color; }
function route() {
  clearInterval(timer); if (leave) { leave(); leave = null; } const h = location.hash.slice(1), l = LESSONS.find(x => x.id === h);
  const c = CHAPTERS.find(x => 'chapter-' + x.id === h);
  scrollTo(0, 0); if (l) lesson(l); else if (c) chapter(c); else if (h === 'about') about(); else if (h === 'gears') { paint(TONE); document.title = 'Gear trainer | Cutaway'; gearsHome(page, store); } else if (h.startsWith('gears-') && DRILLS[h.slice(6)]) { paint(TONE); document.title = DRILLS[h.slice(6)].t + ' | Cutaway'; leave = gearsDrill(page, store, stage, holder, h.slice(6)); } else home();
  const h1 = $('h1', page); if (h1 && h) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
}

const plain = pic => pic.replace(/role="img" aria-label="[^"]*"/, 'aria-hidden="true"');
const COVER = { behind: 2, weekend: 4 }, PIC = { car: 2, power: 2 };
const count = c => { const n = c.lessons.filter(l => (store.get(l.id) || {}).best === 3).length; return n ? `${n} of ${c.lessons.length} done` : `${c.lessons.length} lessons`; };
const row = l => `<a href="#${l.id}" style="--c:${l.color}"><span><b>${l.title}</b><small>${l.line}</small>${status(l) ? `<em>${esc(status(l))}</em>` : ''}</span>${plain(l.cards[0][2])}</a>`;

function chapter(c) {
  paint(c.color); document.title = c.title + ' | Cutaway'; page.className = 'chapter';
  page.innerHTML = `<header class="top"><a class="round" href="#garage" aria-label="Back to the garage">${BACK}</a><h1>${c.title}</h1></header><p class="intro">${c.line}. ${count(c)}.</p><nav class="list" aria-label="Lessons">${c.lessons.map(row).join('')}</nav>`;
}

function home() {
  const next = LESSONS.find(l => (store.get(l.id) || { best: -2 }).best < 3);
  paint(HOME); document.title = 'Cutaway';
  page.className = 'home';
  page.innerHTML = `<header class="top"><h1>Cutaway</h1><a class="quiet" href="#about">About</a></header>
    <div class="slot"></div>
    <section class="rig" aria-label="Car controls">
      <div class="ctl"><label for="apart">Pull apart</label><input id="apart" type="range" min="0" max="1" step="0.01" value="0"></div>
      <div class="part"><button type="button" class="round" data-go="-1" aria-label="Previous part">${BACK}</button>
        <div class="partText" aria-live="polite"><h2>Tap any part</h2><p>Drag to spin the car. Pinch to zoom.</p></div>
        <button type="button" class="round" data-go="1" aria-label="Next part">${NEXT}</button></div>
    </section>
    ${next ? `<a class="next go" href="#${next.id}"><span>${LESSONS.some(l => store.get(l.id)) ? 'Carry on with' : 'Start with'}</span><b>${next.title}</b>${NEXT}</a>` : ''}
    <a class="next train" href="#gears"><span>Practise manual gears, with sound</span><b>Gear trainer</b>${NEXT}</a>
    <div class="find"><label for="q">Find a lesson</label><input id="q" type="search" placeholder="Try brakes, flags or tyre" autocomplete="off"></div>
    <nav class="list" id="found" aria-label="Lessons found" hidden></nav>
    <nav class="list" id="chapters" aria-label="Chapters">${CHAPTERS.map(c => `<a href="#chapter-${c.id}" style="--c:${c.color}"><span><b>${c.title}</b><small>${c.line}</small><em>${count(c)}</em></span>${plain(c.lessons[COVER[c.id] || 0].cards[PIC[c.id] || 0][2])}</a>`).join('')}</nav>`;
  $('.slot', page).replaceWith(holder);
  let at = -1;
  const show = id => {
    const [n, d, go] = PARTS[id], l = LESSONS.find(x => x.id === go); at = PART_ORDER.indexOf(id === 'podR' ? 'podL' : id);
    $('.partText', page).innerHTML = `<h2>${n}</h2><p>${d}</p>${l ? `<a class="open" href="#${l.id}">Open ${l.title.toLowerCase()}</a>` : ''}`;
  };
  const g = stage && garage(show);
  if (stage) { stage.show(g, HOME); $('canvas', holder).setAttribute('aria-label', '3D racing car with its engine cover and one front tyre cut open. Use the arrow keys to spin it.'); $('canvas', holder).style.touchAction = 'pan-y'; }
  $('#apart', page).addEventListener('input', e => { if (g) { g.setApart(+e.target.value); stage.wake(); } });
  const q = $('#q', page), found = $('#found', page), chs = $('#chapters', page);
  q.addEventListener('input', () => {
    const w = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean); found.hidden = !w.length; chs.hidden = !!w.length; if (!w.length) return;
    const score = l => { const a = l.title.toLowerCase(), b = (l.line + ' ' + l.lead).toLowerCase(), d = l.cards.map(c => c[0] + ' ' + c[1]).join(' ').toLowerCase(); return w.every(x => (a + ' ' + b + ' ' + d).includes(x)) ? w.reduce((n, x) => n + (a.split(/[^a-z0-9]+/).includes(x) ? 30 : a.includes(x) ? 9 : 0) + (b.includes(x) ? 3 : 0) + 1, 0) : 0; };
    const hits = LESSONS.map(l => [score(l), l]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 12);
    found.innerHTML = hits.length ? hits.map(x => row(x[1])).join('') : '<p class="none">No lesson matches that. Try a shorter word, such as wing or rain.</p>';
  });
  $$('[data-go]', page).forEach(b => b.addEventListener('click', () => {
    at = at < 0 ? (b.dataset.go > 0 ? 0 : PART_ORDER.length - 1) : (at + +b.dataset.go + PART_ORDER.length) % PART_ORDER.length;
    show(PART_ORDER[at]); if (g) { g.pick(PART_ORDER[at]); stage.wake(); }
  }));
}

function control(c, st, i) {
  const id = 'c-' + c.id + (c.type === 'pick' ? i : '');
  if (c.type === 'btn') return `<button type="button" class="big" data-press>${c.label()}</button>`;
  if (c.type === 'range') return `<div class="ctl"><label for="${id}">${c.label}</label><input id="${id}" data-c="${c.id}" type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${st[c.id]}">${c.unit || c.step === 1 ? `<output for="${id}">${st[c.id]}${c.unit || ''}</output>` : ''}</div>`;
  if (c.type === 'pick') return `<div class="ctl"><span id="${id}">${c.label}</span><div class="picks" role="group" aria-labelledby="${id}">${c.options.map(o => `<button type="button" data-c="${c.id}" data-v="${o}" aria-pressed="${st[c.id] === o}">${o}</button>`).join('')}</div></div>`;
  return `<div class="padwrap"><div class="pad" tabindex="0" role="slider" aria-label="Driving pad. Arrow keys accelerate, brake and turn." aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="Steady"><i></i>${c.names.map((n, i) => `<span class="p${i}">${n}</span>`).join('')}</div></div>`;
}

function lesson(l) {
  paint(l.color); document.title = l.title + ' | Cutaway'; page.className = 'lesson';
  const W = stage ? SCENES[l.id]() : null, i = LESSONS.indexOf(l), next = LESSONS[(i + 1) % LESSONS.length], ch = CHAPTERS.find(c => c.id === l.chapter);
  if (!store.get(l.id)) store.record(l.id, -1);
  page.innerHTML = `<header class="top"><a class="round" href="#chapter-${ch.id}" aria-label="Back to ${ch.title.toLowerCase()}">${BACK}</a><h1>${l.title}</h1></header>
    <div class="slot"></div>
    ${W ? `<section class="rig" aria-label="Try it"><p class="read"><b></b><span></span></p>${W.controls.map((c, k) => control(c, W.state, k)).join('')}</section>` : ''}
    <div class="paper"><p class="lead">${l.lead}</p>
      ${l.cards.map(([h, d, pic]) => `<article>${pic}<h2>${h}</h2><p>${d}</p></article>`).join('')}
      <section class="check"><h2>Quick check</h2><div class="qs"></div></section></div>
    ${l.id === 'gearbox' ? `<a class="next train" href="#gears"><span>Try it yourself</span><b>Gear trainer</b>${NEXT}</a>` : ''}
    <a class="next" href="#${next.id}" style="--c:${next.color}"><span>Next lesson</span><b>${next.title}</b>${NEXT}</a>`;
  $('.slot', page).replaceWith(holder);
  if (W) {
    stage.show(W, l.color); const cv = $('canvas', holder); cv.style.touchAction = 'pan-y'; cv.setAttribute('aria-label', `3D model for ${l.title.toLowerCase()}. Use the arrow keys to turn it.`);
    const btn = $('[data-press]', page), R = $('.read', page), big = $('b', R), small = $('span', R);
    const read = () => { const x = W.read(); if (big.textContent !== x.big) big.textContent = x.big; if (small.textContent !== x.small) small.textContent = x.small; R.dataset.s = x.bad ? 'bad' : x.good ? 'good' : ''; if (btn) { const t = W.controls[0].label(); if (btn.textContent !== t) btn.textContent = t; } };
    const set = (id, v) => { W.state[id] = v; if (W.changed) W.changed(id, stage); stage.wake(); read(); };
    $$('input[data-c]', page).forEach(e => e.addEventListener('input', () => { set(e.dataset.c, +e.value); const o = e.nextElementSibling; if (o) o.textContent = e.value + (W.controls.find(c => c.id === e.dataset.c).unit || ''); }));
    $$('button[data-c]', page).forEach(b => b.addEventListener('click', () => { $$(`button[data-c="${b.dataset.c}"]`, page).forEach(x => x.setAttribute('aria-pressed', x === b)); set(b.dataset.c, b.dataset.v); }));
    if ($('.pad', page)) pad($('.pad', page), v => set('pad', v));
    if (btn) btn.addEventListener('pointerdown', () => { W.press(); stage.wake(); read(); }), btn.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); W.press(); read(); } });
    read(); if (W.temps || W.live) timer = setInterval(read, btn ? 40 : 200);
  }
  quiz(l, $('.qs', page));
}

function pad(el, on) {
  const dot = $('i', el); let v = [0, 0];
  const put = (x, y) => {
    const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } if (Math.hypot(x, y) < 0.06) x = y = 0; v = [x, y];
    dot.style.transform = `translate(-50%,-50%) translate(${x * el.clientWidth * 0.36}px,${-y * el.clientHeight * 0.36}px)`;
    const w = [y > 0.1 ? 'accelerating' : y < -0.1 ? 'braking' : '', x > 0.1 ? 'turning right' : x < -0.1 ? 'turning left' : ''].filter(Boolean).join(' and ');
    el.setAttribute('aria-valuenow', Math.round(Math.hypot(x, y) * 100)); el.setAttribute('aria-valuetext', w || 'Steady'); on([x, y]);
  };
  const at = e => { const r = el.getBoundingClientRect(); put((e.clientX - r.left - r.width / 2) / (r.width * 0.36), -(e.clientY - r.top - r.height / 2) / (r.height * 0.36)); };
  let down = false;
  el.addEventListener('pointerdown', e => { down = true; try { el.setPointerCapture(e.pointerId); } catch (_) {} at(e); });
  el.addEventListener('pointermove', e => { if (down) at(e); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { down = false; });
  el.addEventListener('keydown', e => { const k = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, 0.25], ArrowDown: [0, -0.25], Home: 'reset' }[e.key]; if (!k) return; e.preventDefault(); k === 'reset' ? put(0, 0) : put(v[0] + k[0], v[1] + k[1]); });
}

function quiz(l, box) {
  const done = []; 
  box.innerHTML = l.quiz.map(([q, os], i) => `<fieldset data-q="${i}"><legend>${q}</legend>${os.map((o, j) => `<button type="button" data-o="${j}">${o}</button>`).join('')}<p class="why" aria-live="polite"></p></fieldset>`).join('') + '<p class="score" aria-live="polite"></p>';
  $$('fieldset', box).forEach((f, i) => $$('button', f).forEach((b, j) => b.addEventListener('click', () => {
    if (done[i] !== undefined) return; const ok = l.quiz[i][2]; done[i] = j === ok;
    $$('button', f).forEach((x, k) => { x.setAttribute('aria-disabled', 'true'); if (k === ok) x.classList.add('right'); else if (k === j) x.classList.add('wrong'); });
    $('.why', f).textContent = (j === ok ? 'Right. ' : 'Not this one. ') + l.quiz[i][3];
    if (done.filter(x => x !== undefined).length === l.quiz.length) {
      const n = done.filter(Boolean).length; store.record(l.id, n);
      $('.score', box).innerHTML = `<b>${n} of 3 right</b> <button type="button" class="again">Try again</button>`;
      $('.again', box).addEventListener('click', () => { quiz(l, box); $('button', box).focus(); });
    }
  })));
}

function about() {
  paint('#e9ece8'); document.title = 'About | Cutaway'; page.className = 'about';
  const n = LESSONS.filter(l => (store.get(l.id) || {}).best === 3).length;
  page.innerHTML = `<header class="top"><a class="round" href="#garage" aria-label="Back to the garage">${BACK}</a><h1>About</h1></header>
    <div class="paper"><p class="lead">Cutaway explains how a Formula 1 car works by cutting things open. Anything painted red is where we made the cut.</p>
    <h2>Your progress</h2><p>${n} of ${LESSONS.length} lessons with every question right. ${store.saving ? 'It is saved on this phone only.' : 'This phone is not letting the app save, so progress will be lost when you close it.'}</p>
    <div class="acts"><button type="button" id="bk">Back up</button><label class="btn">Restore<input type="file" id="rs" accept="application/json,.json"></label><button type="button" id="del">Delete progress</button></div>
    <p class="note" aria-live="polite"></p>
    <h2>How true is it?</h2><p>The models are simplified so you can see one idea at a time. The speed rules for downforce and drag are the real ones, and the drag figures for the brick, ball and teardrop are common textbook values. Rules, sizes, weights, points and session times are from the 2026 season. Where a screen says example, the numbers are made up to behave the right way, because teams keep the real ones secret. Rules change from year to year, so check before you win an argument.</p>
    <h2>Credits</h2><p>The idea to learn F1 one topic at a time came from <a href="https://x.com/techndly" target="_blank" rel="noopener">techndly’s #F1forDummies threads</a>. The words, drawings and models here are our own. Facts were checked against the <a href="https://www.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_b_sporting_-_iss_04_-_2025-12-10_0.pdf" target="_blank" rel="noopener">FIA 2026 sporting rules</a>, <a href="https://www.formula1.com/en/latest/article/the-beginners-guide-to-the-2026-regulations.6j0tS0hrHG2T01tpmK6XYz" target="_blank" rel="noopener">Formula1.com</a>, <a href="https://www.pirelli.com/tyres/en-ww/motorsport/f1/sustainability" target="_blank" rel="noopener">Pirelli</a> and motorsport news reports. 3D by three.js, lettering in Archivo. <a href="LICENSES.txt" target="_blank" rel="noopener">Licences</a></p>
    <p>A fan-made learning app. It has no link with Formula 1, the FIA or any team.</p>
    <p class="ver">Version ${esc(version)}. <span id="off">Getting ready for offline use…</span></p></div>`;
  const note = t => { $('.note', page).textContent = t; };
  $('#bk', page).addEventListener('click', async () => {
    const f = new File([store.backup()], 'cutaway-backup.json', { type: 'application/json' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); note('Backup shared.'); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); note('Backup saved.');
    } catch (e) { note(e.name === 'AbortError' ? 'Backup cancelled.' : 'The backup could not be made. Try again.'); }
  });
  $('#rs', page).addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { if (f.size > 1e6) throw new Error('That file is not a backup.'); const k = await store.restore(await f.text()); about(); $('.note', page).textContent = k ? `Restored ${k} ${k === 1 ? 'result' : 'results'}.` : 'Nothing new in that backup.'; }
    catch (x) { note(x.message); }
  });
  let sure = false;
  $('#del', page).addEventListener('click', async e => {
    if (!sure) { sure = true; e.target.textContent = 'Tap again to delete'; e.target.classList.add('warn'); setTimeout(() => { sure = false; if (e.target.isConnected) { e.target.textContent = 'Delete progress'; e.target.classList.remove('warn'); } }, 4000); return; }
    await store.clear(); about(); $('.note', page).textContent = 'Progress deleted.';
  });
  const off = () => { const o = $('#off', page); if (o) o.textContent = 'Ready for offline use.'; };
  if (!('serviceWorker' in navigator)) $('#off', page).textContent = 'Offline use is not available here.'; else navigator.serviceWorker.ready.then(off);
}
