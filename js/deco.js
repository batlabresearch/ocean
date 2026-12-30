// 수족관 꾸미기: 바닥에 놓인 것을 끌어 옮기고, 새것을 끌어다 놓고, 물 밖으로 끌어내면 치운다. 바꿀 때마다 저장한다.
import * as THREE from 'three';
import { bubbles, sand } from './water.js';
import { makeThing, size, DECO, FIRST, lean } from './things.js';
import { HOME } from './plan.js';
import { sfx } from './sound.js';
import { say, quiet } from './voice.js';
import { guide } from './guide.js';
import { el, pics, ui } from './ui.js';
import { store } from './store.js';
import { TX as ALL } from './data.js';
const { min, max, abs, hypot, PI, sin } = Math, TX = ALL.house.deco, V3 = THREE.Vector3, P = new V3(), cl = (x, a, b) => min(b, max(a, x)), ease = (k) => k * k * (3 - 2 * k), MAX = 26, HEAVY = { anemone: 2 };
/** 꾸미기 이름 -> 그 집에 사는 친구 */
const FOR = { weed: 'weed', wakame: 'weed', coral: 'coral', lettuce: 'lettuce', cave: 'cave', anemone: 'anemone' };

export function makeDecor(T) {
  const { root, box, cam, layer, wait, tween } = T, items = []; let on = false, state = 'off', held = null, bar = null, ok = null, done = null, taught = false, lull = 0;
  const place = (q) => { q.g.position.set(q.x * box.w, box.bed(q.x * box.w, q.z) - 0.04, q.z); };
  const add = (k, x, z, c) => { const g = makeThing(k, c), q = { k, x, z, c, g, up: 0 }; root.add(g); items.push(q); place(q); return q; }, drop = (q) => { root.remove(q.g); const i = items.indexOf(q); if (i >= 0) items.splice(i, 1); };
  for (const d of store.deco ?? FIRST) if (size(d.k)) add(d.k, d.x, d.z, d.c);
  const keep = () => { store.deco = items.map(({ k, x, z, c }) => ({ k, x: +x.toFixed(3), z: +z.toFixed(2), c })); store.save(); };
  /** 손가락 아래의 바닥. 물 밖이면 null. 바닥보다 위를 짚으면 뒤쪽에 놓인다 */
  function ground(x, y) { const r = T.cast(x, y), o = r.origin, d = r.direction, back = (-2.4 - o.z) / d.z, h = box.floor + 0.55; P.copy(o).addScaledVector(d, back); const bottom = ui.at(new V3(0, box.floor + 0.2, 2.9), cam).y; if (abs(P.x) > box.w / 2 + 0.6 || P.y > box.top + 0.4 || y > bottom + 26) return null; if (P.y < h && d.y < 0) { P.copy(o).addScaledVector(d, (h - o.y) / d.y); } return { x: cl(P.x, -box.w / 2 + 0.9, box.w / 2 - 0.9) / box.w, z: cl(P.z, -2.4, 1.5) }; }
  function hold(e, q, k, c, fresh) {
    if (state !== 'on' || held) return; e.preventDefault?.(); lull = 0; const id = e.pointerId, img = el(`<img class="drag" src="${pics['d-' + k]}" alt="">`), x0 = e.clientX, y0 = e.clientY; let moved = !fresh ? false : true; layer.append(img); if (fresh) sfx.tap(0.8);
    const at = (m) => { const f = ground(m.clientX, m.clientY); img.style.transform = `translate(${m.clientX}px,${m.clientY}px)`; img.style.opacity = f ? 0 : 1; if (f) { q ??= add(k, f.x, f.z, c); q.x = f.x; q.z = f.z; q.g.visible = true; q.up = 1; place(q); } else if (q) q.g.visible = false; return f; };
    const mv = (m) => { if (m.pointerId !== id) return; if (!moved && hypot(m.clientX - x0, m.clientY - y0) > 9) { moved = true; sfx.tap(0.8); } if (moved) at(m); }, end = (m) => {
      if (m && m.pointerId !== id) return; for (const [n, fn] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) removeEventListener(n, fn); held = null; if (!moved) { img.remove(); if (q) { q.up = 0; q.wob = 1; sfx.nib(0.6); } return; }
      const f = m && m.type === 'pointerup' ? at(m) : q && q.g.visible; img.remove(); if (f && q) { q.up = 0; q.land = 1; P.copy(q.g.position); sand(P, 7, 0.4, 0.6); P.y += 0.4; bubbles(P, 7, 0.07, 0.4); sfx.thud(0.8); } else if (q) { drop(q); sfx.soft(0.7); } else sfx.soft(0.5); keep(); };
    held = { end }; if (fresh) at(e); else img.style.opacity = 0; for (const [n, fn] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) addEventListener(n, fn);
  }
  function take(e, k) { if (state !== 'on' || held) return; if (items.length >= MAX || items.filter((q) => q.k === k).length >= (HEAVY[k] ?? 5)) { sfx.soft(0.7); say(ALL.house.full); return; } hold(e, null, k, items.filter((q) => q.k === k).length % 4, true); }
  function down(e) { if (state !== 'on' || held) return; const r = T.cast(e.clientX, e.clientY); let b = null, bd = 1e9; for (const q of items) { const d = size(q.k); P.copy(q.g.position); P.y += d.h * 0.45; const far = r.ray.distanceToPoint(P), z = r.ray.origin.distanceTo(P); if (far < max(d.r * 0.8, d.h * 0.48) && z + far * 2 < bd) { bd = z + far * 2; b = q; } } if (b) hold(e, b, b.k, b.c, false); }
  async function teach() {
    const W = innerWidth, H = innerHeight, b = bar.querySelector('[data-k=coral]'), g = el(`<img class="drag" src="${pics['d-coral']}" alt="" style="opacity:0">`), at = { x: W / 2, y: H / 2 }; layer.append(g); state = 'guide';
    await guide([{ say: TX[0], at: () => ({ x: W / 2, y: H * 0.45 }) }, { say: TX[1], at: () => at, run: (k) => { const r = b.getBoundingClientRect(), e = ease(cl((k - 0.15) / 0.65, 0, 1)), q = ui.at(P.set(0.8, box.floor + 0.7, 0.6), cam); at.x = r.x + r.width / 2 + (q.x - r.x - r.width / 2) * e; at.y = r.y + r.height / 2 + (q.y - r.y - r.height / 2) * e; g.style.opacity = k > 0.97 ? 0 : 1; g.style.transform = `translate(${at.x}px,${at.y}px)`; } }, { say: TX[2], at: () => at, run: (k) => { const e = ease(cl((k - 0.15) / 0.65, 0, 1)), q = ui.at(P.set(0.8, box.floor + 0.7, 0.6), cam); at.x = q.x; at.y = q.y + (H * 0.93 - q.y) * e; g.style.opacity = k < 0.06 || k > 0.92 ? 0 : 1; g.style.transform = `translate(${at.x}px,${at.y}px)`; } }, { say: TX[3], at: () => { const r = ok.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; } }]); g.remove(); if (state === 'guide') state = 'on'; lull = 0;
  }
  return { items, down, get on() { return on; }, get state() { return state; }, take, ground, keep, help: () => state === 'on' && !held && teach(),
    fit() { for (const q of items) place(q); }, show(v) { for (const q of items) q.g.visible = v; },
    /** 이 친구가 좋아하는 집의 자리들 */
    dens: (who) => items.filter((q) => FOR[q.k] === HOME[who]).map((q) => q.g.position),
    async play() {
      on = true; state = 'on'; document.body.classList.add('decor'); bar = el(`<div id="shop">${DECO.map((k) => `<button type="button" data-k="${k}" aria-label="${k}"><img src="${pics['d-' + k]}" alt="" draggable="false"></button>`).join('')}</div>`); for (const b of bar.children) b.addEventListener('pointerdown', (e) => take(e, b.dataset.k)); ok = el('<button type="button" id="ok" class="call" aria-label="Ready"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M22 53 42 72 79 30" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg></button>', () => { if (held) return; sfx.tap(); done?.(); }); layer.append(bar, ok);
      const end = new Promise((r) => (done = r)); if (!taught) { taught = true; teach(); } else say(TX[0]); await end; state = 'busy'; document.querySelector('.shield .skip')?.click(); quiet(); keep(); bar.remove(); ok.remove(); document.body.classList.remove('decor'); on = false; state = 'off';
    },
    stop() { held?.end?.(); done?.(); },
    update(dt, t) { items.forEach((q, i) => { if (!q.g.visible) return; q.land = max(0, (q.land ?? 0) - dt * 2.2); q.wob = max(0, (q.wob ?? 0) - dt * 1.6); lean(q.g, 0, t, i); const y = box.bed(q.x * box.w, q.z) - 0.04; q.h = (q.h ?? 0) + ((q.up ? 0.5 : 0) - (q.h ?? 0)) * min(1, 9 * dt); q.g.position.y = y + q.h; q.g.scale.setScalar(1 + 0.1 * sin(q.land * PI)); q.g.rotation.z += 0.09 * sin(q.wob * 14) * q.wob; }); if (state === 'on' && !held) { lull += dt; if (lull > 25) { lull = 0; say(TX[3]); } } },
  };
}
