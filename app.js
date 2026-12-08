(() => {
const C = window.COUNTRIES.sort((a, b) => a.n.localeCompare(b.n, 'uk')), KEY = 'been-pwa-v1';
const CONT = {Africa:'Африка',Asia:'Азія',Europe:'Європа','North America':'Північна Америка','South America':'Південна Америка',Oceania:'Океанія'};
const $ = s => document.querySelector(s);
let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
const save = () => { localStorage.setItem(KEY, JSON.stringify(st)); };
const get = id => st[id] || 0;
const set = (id, v) => { if (v) st[id] = v; else delete st[id]; save(); refresh(); };

// ---------- map ----------
const NS = 'http://www.w3.org/2000/svg', svg = $('#map'), world = $('#world'), paths = {};
for (const c of C) {
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', c.d); p.dataset.id = c.id;
  world.appendChild(p); paths[c.id] = p;
}
let vb = {x:0, y:0, w:1800, h:900};
const box = () => svg.getBoundingClientRect();
function fit() {
  const r = box(), a = r.width / r.height;
  vb.w = a > 2 ? 900 * a : 1800; vb.h = vb.w / a; vb.x = 900 - vb.w / 2; vb.y = 450 - vb.h / 2; apply();
}
function apply() {
  const r = box(); vb.h = vb.w * r.height / r.width;
  vb.x = Math.max(-vb.w * .3, Math.min(1800 - vb.w * .7, vb.x));
  vb.y = Math.max(-vb.h * .3, Math.min(900 - vb.h * .7, vb.y));
  svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
}
function zoomAt(cx, cy, k) { // cx,cy in client px
  const r = box(), nw = Math.max(120, Math.min(2400, vb.w / k)), f = nw / vb.w;
  const ux = vb.x + (cx - r.left) / r.width * vb.w, uy = vb.y + (cy - r.top) / r.height * vb.h;
  vb.x = ux - (ux - vb.x) * f; vb.y = uy - (uy - vb.y) * f; vb.w = nw; apply();
}
const ptrs = new Map(); let moved = 0, downT = null, lastD = 0;
svg.addEventListener('pointerdown', e => {
  ptrs.set(e.pointerId, {x:e.clientX, y:e.clientY}); if (ptrs.size === 1) { moved = 0; downT = e.target; }
  else moved = 99; lastD = pinchD();
});
svg.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 1) {
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 8) { const r = box(); vb.x -= dx / r.width * vb.w; vb.y -= dy / r.height * vb.h; apply(); }
  } else if (ptrs.size === 2) {
    const d = pinchD(), m = mid(); if (lastD) zoomAt(m.x, m.y, d / lastD); lastD = d;
  }
});
const up = e => {
  const was = ptrs.size; ptrs.delete(e.pointerId);
  if (was === 1 && moved <= 8 && e.type === 'pointerup' && downT && downT.dataset && downT.dataset.id) openSheet(downT.dataset.id);
  lastD = pinchD();
};
svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); }, {passive:false});
function pinchD() { const a = [...ptrs.values()]; return a.length === 2 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0; }
function mid() { const a = [...ptrs.values()]; return {x:(a[0].x + a[1].x) / 2, y:(a[0].y + a[1].y) / 2}; }
$('#reset').onclick = fit; addEventListener('resize', fit);

// ---------- sheet ----------
let cur = null;
function openSheet(id) {
  const c = C.find(x => x.id === id); cur = c;
  $('#shName').textContent = c.n; $('#shCont').textContent = (CONT[c.continent || c.c] || c.c) + (c.s ? '' : ' · територія');
  $('#sheet').hidden = false;
}
$('#sheet').addEventListener('click', e => {
  if (e.target.id === 'sheet') { $('#sheet').hidden = true; return; }
  const b = e.target.closest('button[data-s]'); if (b && cur) { set(cur.id, +b.dataset.s); $('#sheet').hidden = true; }
});

// ---------- list ----------
let filter = 'all'; const list = $('#list');
function renderList() {
  const q = $('#q').value.trim().toLowerCase(); list.innerHTML = '';
  for (const c of C) {
    const s = get(c.id);
    if (filter !== 'all' && s !== +filter) continue;
    if (q && !(c.n.toLowerCase().includes(q) || c.e.toLowerCase().includes(q))) continue;
    const li = document.createElement('li'); li.dataset.id = c.id;
    li.innerHTML = `<div class="nm">${c.n}<small>${CONT[c.c] || c.c}${c.s ? '' : ' · територія'}</small></div>
      <button class="pill ${s === 1 ? 'on1' : ''}" data-s="1">Був</button><button class="pill ${s === 2 ? 'on2' : ''}" data-s="2">Хочу</button>`;
    list.appendChild(li);
  }
}
list.addEventListener('click', e => {
  const b = e.target.closest('button[data-s]'); if (!b) return;
  const id = b.closest('li').dataset.id, v = +b.dataset.s;
  set(id, get(id) === v ? 0 : v);
});
$('#q').addEventListener('input', renderList);
$('#filter').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; filter = b.dataset.f;
  document.querySelectorAll('#filter button').forEach(x => x.classList.toggle('on', x === b)); renderList();
});

// ---------- stats ----------
const total = C.filter(c => c.s).length;
function stats() {
  const sov = C.filter(c => c.s), been = sov.filter(c => get(c.id) === 1), want = C.filter(c => get(c.id) === 2);
  const per = {}; for (const k in CONT) per[k] = {t: 0, b: 0};
  for (const c of sov) if (per[c.c]) { per[c.c].t++; if (get(c.id) === 1) per[c.c].b++; }
  const extra = C.filter(c => !c.s && get(c.id) === 1).length;
  return {been: been.length, want: want.length, pct: Math.round(been.length / total * 100),
    conts: Object.values(per).filter(x => x.b).length, per, extra};
}
function renderStats() {
  const s = stats();
  $('#sBeen').textContent = s.been; $('#sWant').textContent = s.want; $('#sCont').textContent = s.conts + ' із 6';
  $('#sPct').textContent = s.pct + '%'; $('#rfg').style.strokeDashoffset = 326.7 * (1 - s.pct / 100);
  $('#bars').innerHTML = Object.entries(s.per).map(([k, v]) =>
    `<div class="bar"><span>${CONT[k]}</span><div class="tr"><div class="fl" style="width:${v.t ? v.b / v.t * 100 : 0}%"></div></div><em>${v.b}/${v.t}</em></div>`).join('');
  $('#mapstat').innerHTML = `<b>${s.been}</b> із ${total} · ${s.pct}%`;
  $('#hint').textContent = `Враховано ${total} держав. Відмічених територій і залежних земель: ${s.extra}.`;
}
function refresh() {
  for (const c of C) paths[c.id].setAttribute('class', 's' + get(c.id));
  renderList(); renderStats();
}

// ---------- share / backup ----------
$('#share').onclick = async () => {
  const s = stats(), cv = document.createElement('canvas'); cv.width = 1800; cv.height = 1150;
  const x = cv.getContext('2d'); x.fillStyle = '#0b1d2e'; x.fillRect(0, 0, 1800, 1150);
  x.translate(0, 230);
  for (const c of C) { const v = get(c.id); x.fillStyle = v === 1 ? '#2ecc9a' : v === 2 ? '#f5b83d' : '#27485f'; x.strokeStyle = '#0b1d2e'; x.lineWidth = 1; const p = new Path2D(c.d); x.fill(p); x.stroke(p); }
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#e8f1f8'; x.font = '700 120px -apple-system,sans-serif'; x.fillText(`${s.been} країн`, 60, 140);
  x.fillStyle = '#8aa4bb'; x.font = '48px -apple-system,sans-serif'; x.fillText(`${s.pct}% світу · ${s.conts} із 6 континентів`, 64, 200);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')), file = new File([blob], 'my-countries.png', {type: 'image/png'});
  if (navigator.canShare && navigator.canShare({files: [file]})) { try { await navigator.share({files: [file]}); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-countries.png'; a.click();
};
$('#export').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(st)], {type: 'application/json'}));
  a.download = 'my-countries-backup.json'; a.click();
};
$('#import').onclick = () => $('#file').click();
$('#file').onchange = async e => {
  try { const d = JSON.parse(await e.target.files[0].text()); if (typeof d !== 'object' || Array.isArray(d)) throw 0; st = d; save(); refresh(); alert('Дані завантажено'); }
  catch (_) { alert('Не вдалося прочитати файл'); }
};

// ---------- tabs ----------
document.querySelector('nav').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + b.dataset.t));
  if (b.dataset.t === 'map') fit();
});

fit(); refresh();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();
