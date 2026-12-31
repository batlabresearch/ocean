// 누가 숨 쉬러 올라갈까? 1부는 헤엄치는 모습을 보고 올라갈 친구를 고르고, 2부는 남은 숨과 올라갈 칸을 견주어 차례를 정한다.
// 규칙은 breath-plan.js, 배우는 cast.js, 배경은 openwater.js. 틀리면 까닭이 몸짓과 그림으로 보인다.
import * as THREE from 'three';
import { clock, bubbles } from './water.js';
import { makeBubble } from './bubble.js';
import { makeThing, lean } from './things.js';
import { Actor, whaleshark } from './cast.js';
import { makeOpen, LINE } from './openwater.js';
import { breathes, makeWatch, makeAir, begin, waiting, go, short, orders } from './breath-plan.js';
import { sfx } from './sound.js';
import { say, quiet } from './voice.js';
import { guide } from './guide.js';
import { el, ui, HAND } from './ui.js';
import { tired } from './day.js';
import { TX as ALL } from './data.js';
const { sin, cos, PI, min, max, abs, hypot, exp, random, ceil } = Math, V3 = THREE.Vector3, TX = ALL.breath, P = new V3(), Q = new V3(), cl = (x, a, b) => min(b, max(a, x)), ease = (k) => k * k * (3 - 2 * k), damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
const S = (b, more = '') => `<svg viewBox="0 0 100 100" aria-hidden="true"${more}>${b}</svg>`, line = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ICON = {
  up: S(line('M50 80V24M26 46 50 22 74 46', 14, 'currentColor')),
  tail: S(line('M50 14V86M30 32 50 12 70 32M30 68 50 88 70 68', 12, '#0b78c4')), side: S(line('M14 50H86M32 30 12 50 32 70M68 30 88 50 68 70', 12, '#e4682a')),
  flap: S(line('M50 62Q30 60 16 34M50 62Q70 60 84 34', 12, '#1d8a4c') + line('M12 52 15 32 34 36M88 52 85 32 66 36', 10, '#1d8a4c')),
};
const MOVE = { dolphin: 'tail', whale: 'tail', turtle: 'flap' }, moves = (who) => MOVE[who] ?? 'side';
const LAND = { 3: [[-0.31, 0.42], [0, 0.66], [0.31, 0.4]], 4: [[-0.31, 0.76], [0.2, 0.82], [-0.13, 0.2], [0.25, 0.32]], 5: [[-0.35, 0.72], [0, 0.82], [0.35, 0.74], [-0.2, 0.22], [0.19, 0.24]], 6: [[-0.35, 0.78], [0, 0.82], [0.35, 0.78], [-0.34, 0.24], [-0.02, 0.24], [0.29, 0.32]] };
const TALL = { 3: [[-0.16, 0.82], [0.17, 0.5], [-0.14, 0.18]], 4: [[-0.2, 0.86], [0.2, 0.63], [-0.2, 0.38], [0.16, 0.14]], 5: [[-0.21, 0.88], [0.22, 0.72], [-0.2, 0.5], [0.2, 0.31], [-0.17, 0.12]], 6: [[-0.21, 0.9], [0.22, 0.8], [-0.21, 0.57], [0.22, 0.46], [-0.21, 0.24], [0.17, 0.13]] };

export function makeBreath(T) {
  const { root, box, cam, eyes, layer, wait, tween, cast: ray } = T, sea = makeOpen(root, box, T.sand), pool = {}, used = new Set(), bub = makeBubble(root); bub.line = false; bub.r = 0; bub.update(0);
  let on = false, run = 0, state = 'off', part = '', set = [], plan = null, s = null, mats = [], ok = null, out = null, quit = null, winner = null, lull = 0, nudged = 0, tries = 0, dusk = 0, gap = 3, step = 1.2, shark = null; const guided = {};
  const live = (my) => my === run && on, wide = () => box.w > 12;
  const rigOf = (who) => who === 'whaleshark' ? (shark ??= whaleshark()) : T.big()[who] ?? T.source().find((f) => f.who === who).rig;
  const take = (who) => { const l = (pool[who] ??= []), a = l.find((q) => !used.has(q)) ?? (() => { const q = new Actor(who, rigOf(who), eyes, root); l.push(q); return q; })(); used.add(a); a.size(wide() ? 1.2 : 0.86); a.no = a.glad = 0; a.lift = undefined; a.puff = false; a.m = null; return a; };
  const shade = (v) => { dusk = v; for (const q of set) { rigOf(q.who).mesh.material.userData.shade.value = v; q.a.dark = v > 0.45; } };
  const drop = (q) => { used.delete(q.a); q.a.show(false); for (const e of [q.mark, q.trace, q.pill, ...(q.steps ?? [])]) e?.remove(); };

  // ── 숨을 뿜는 물안개
  const MIST = 260, mist = (() => { const g = new THREE.BufferGeometry(), b = (n) => new THREE.BufferAttribute(new Float32Array(MIST * n), n), at = { position: b(3), vel: b(3), inf: b(3) }; at.inf.array.fill(-99); for (const k in at) g.setAttribute(k, at[k]); const u = { uT: clock, px: { value: 900 } }, m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, vertexShader: 'uniform float uT,px;attribute vec3 vel,inf;varying float k;void main(){float a=uT-inf.x,l=clamp(a/inf.y,0.,1.);k=a<0.||a>inf.y?0.:min(1.,a*12.)*pow(1.-l,1.4);vec3 p=position+vel*(1.-exp(-a*2.6))/2.6;p.y-=a*a*.55;vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=k>0.?px*inf.z*(.5+1.8*sqrt(l))/-m.z:0.;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float k;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.||k<=0.)discard;gl_FragColor=vec4(vec3(2.4,2.7,3.),pow(1.-d,1.3)*.6*k);}' })); m.frustumCulled = false; m.renderOrder = 12; m.onBeforeRender = (r) => { u.px.value = (r.getRenderTarget()?.height ?? innerHeight) / (2 * Math.tan((16 * PI) / 180)); }; sea.g.add(m); let i = 0; return (p, h) => { for (let n = 0; n < 64; n++) { const a = random() * 2 * PI, q = random() * 0.42; at.position.setXYZ(i, p.x, p.y, p.z); at.vel.setXYZ(i, cos(a) * q * h * 1.5, h * (1.4 + random() * 3), sin(a) * q * h); at.inf.setXYZ(i, clock.value + random() * 0.34, 1 + random() * 0.9, 0.2 + 0.3 * h * (0.4 + 0.6 * random())); i = (i + 1) % MIST; } for (const k in at) at[k].needsUpdate = true; }; })();
  /** 물 위로 올라온 친구가 숨을 뿜고 들이마심 */
  async function blow(a) { a.puff = true; a.point(a.F.nose, P); P.y = max(P.y, LINE + 0.05); mist(P, a.F.blow * (0.6 + 0.4 * a.k)); a.who === 'whale' ? sfx.spout() : sfx.blow(a.who === 'turtle' ? 0.5 : 1); await wait(0.55); a.puff = false; await wait(0.55); }
  const crest = (a, x = a.p.x) => new V3(x, LINE - a.F.off * a.k, max(a.p.z, 0.8));
  /** 물 위로 올라가 숨 쉬고 제자리로 돌아옴 */
  async function visit(a, at = a.p.x + a.side * 1.4 * a.k) { const my = run, home = a.home.clone(), mode = a.mode, x = cl(at, -box.w / 2 + 2, box.w / 2 - 2), to = crest(a, x), d = to.distanceTo(a.p); if (abs(x - a.p.x) > 0.6) a.side = x > a.p.x ? 1 : -1; a.swim(to, max(2, d / 1.75), a.side * PI * 0.42); await wait(max(2, d / 1.75)); if (!live(my)) return; a.lift = a.who === 'whale' ? 0.1 : 0.3; sfx.plop(0.5); await wait(0.45); if (!live(my)) return; await blow(a); if (!live(my)) return; a.lift = undefined; a.glad = 3; const e = max(2, home.distanceTo(a.p) / 1.6); a.swim(home, e); await wait(e); if (live(my)) a.stay(home, mode === 'way' ? undefined : mode); }

  // ── 1부: 누가 올라갈까
  function homes() { const L = (wide() ? LAND : TALL)[set.length]; set.forEach((q, i) => { const [x, y] = L[i]; q.at = new V3(x * box.w, box.floor + 1.0 + y * (box.h - 3.9), q.a.F.big ? -0.5 : 0.5); }); }
  function put(p, swim) {
    plan = p; set = p.who.map((who, i) => ({ who, i, a: take(who), picked: false, found: false })); homes();
    for (const q of set) { const a = q.a; a.side = q.at.x > 0.2 ? -1 : q.at.x < -0.2 ? 1 : q.i % 2 ? 1 : -1; a.ang = -PI / 2; if (swim) { a.p.set(-a.side * (box.w / 2 + 3.5), q.at.y - 0.4, q.at.z); a.yaw = (a.side * PI) / 2; const d = a.p.distanceTo(q.at); a.swim(q.at, max(3, d / 2)); wait(max(3, d / 2)).then(() => a.m || a.mode === 'post' ? a.stay(q.at) : 0); } else { a.p.copy(q.at); a.yaw = (a.side * PI) / 2; a.stay(q.at); } a.show(true); if (p.check) { q.mark = el(`<button type="button" class="mark" aria-label="Goes up">${ICON.up}</button>`, () => choose(q)); layer.append(q.mark); } if (p.trace) trace(q); }
    if (p.check) { ok = el(`<button type="button" id="ok" aria-label="Ready">${S('<path d="M22 53 42 72 79 30" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>')}</button>`, () => check()); layer.append(ok); }
    shade(p.dark ? 0.93 : 0); follow();
  }
  /** 꼬리가 움직이는 쪽을 꼬리 곁에 그려 줌 */
  function trace(q) { if (q.trace) return; q.trace = el(`<div class="trace">${ICON[moves(q.who)]}</div>`); layer.append(q.trace); }
  function choose(q) {
    if (state !== 'watch' || q.found) return; lull = 0; q.a.jab = 1; if (!plan.check) return tap1(q);
    q.picked = !q.picked; q.mark.classList.toggle('on', q.picked); q.picked ? sfx.tap() : sfx.soft(0.6); ok.classList.toggle('call', set.some((o) => o.picked)); if (q.picked && !plan.dark) say(ALL.name(q.who));
  }
  const reason = (q) => breathes(q.who) ? `${q.who === 'turtle' ? TX.flip : TX.tail} ${TX.too}` : `${q.who === 'whaleshark' ? TX.big : TX.side} ${TX.gills}`;
  const point = (q) => { trace(q); q.trace.classList.add('now'); };
  /** 1단계: 누르자마자 그 친구가 보여 줌 */
  async function tap1(q) {
    const my = run; state = 'busy'; sfx.tap(); point(q); if (breathes(q.who)) { q.found = true; const go = visit(q.a); await say(`${ALL.name(q.who)} ${TX.tail} ${TX.yes}`); await go; if (!live(my)) return; q.trace.classList.remove('now'); if (set.every((o) => o.found || !breathes(o.who))) { sfx.chime(); await say(TX.good); if (live(my)) winner?.(0); return; } }
    else { tries++; q.a.no = 1.9; sfx.swish(0.6); await say(`${TX.side} ${TX.stay} ${TX.gills}`); if (!live(my)) return; q.trace.classList.remove('now'); } state = 'watch'; lull = 0;
  }
  async function check() {
    if (state !== 'watch') return; lull = 0; if (!set.some((q) => q.picked)) { sfx.soft(0.7); say(TX.pick); return; } const my = run; state = 'busy'; quiet(); sfx.tap(); ok.classList.remove('call'); ok.classList.add('gone');
    if (plan.dark) { sfx.glint(); await tween(0.9, (k) => shade(0.93 * (1 - ease(k)))); if (!live(my)) return; }
    const wrong = set.filter((q) => q.picked !== breathes(q.who)), up = set.filter((q) => breathes(q.who)).sort((a, b) => a.a.p.x - b.a.p.x), trips = up.map((q, i) => wait(i * 0.7).then(() => live(my) && visit(q.a, ((i + 0.5) / up.length - 0.5) * (box.w - 1))));
    for (const q of set) { q.mark.classList.add(q.picked === breathes(q.who) ? (q.picked ? 'yes' : 'off') : q.picked ? 'no' : 'miss'); if (q.picked && !breathes(q.who)) q.a.no = 1.9; } if (wrong.length) sfx.swish(0.5);
    if (!wrong.length) { const t = up.find((q) => q.who === 'turtle'); await say(TX.yes); if (!live(my)) return; if (t) { point(t); await say(reason(t)); if (!live(my)) return; } sfx.chime(); await say(TX.good); } else { await wait(0.8); for (const q of wrong.slice(0, 2)) { if (!live(my)) return; point(q); if (!breathes(q.who)) { q.a.no = 1.9; sfx.swish(0.5); } await say(`${ALL.name(q.who)} ${reason(q)}`); if (!live(my)) return; q.trace.classList.remove('now'); } }
    await Promise.all(trips); if (live(my)) winner?.(wrong.length);
  }
  /** 올라가지 않는 친구는 가까운 쪽으로 헤엄쳐 나감 */
  function leave(l) { for (const q of l) { const d = q.a.p.x > 0 ? 1 : -1, to = new V3(d * (box.w / 2 + 4), q.a.p.y, q.a.p.z), t = max(2.6, to.distanceTo(q.a.p) / 2.2); for (const e of [q.mark, q.trace]) e?.remove(); q.mark = q.trace = null; q.a.swim(to, t); wait(t).then(() => used.has(q.a) && q.a.mode !== 'loop' && q.left && drop(q)); q.left = true; } }

  // ── 2부: 누가 먼저 올라갈까
  const laneX = (i) => (i - (plan.deep.length - 1) / 2) * gap, deepY = (d) => LINE - 0.8 - d * step, ringY = (q, j) => deepY(plan.deep[q.i]) + j * step;
  function lanes() { const n = plan.deep.length; gap = min(4.8, (box.w - (wide() ? 1.6 : 0.5)) / n); step = min(1.5, (box.h - 3.55) / plan.most); for (const q of set) { const f = q.a.F; q.a.size(min(wide() ? 1.05 : 0.95, (gap * 0.84) / (f.len * f.S * 0.82))); q.at = new V3(laneX(q.i), deepY(plan.deep[q.i]), 0.2); } mats.forEach((m, i) => m.set(i)); }
  /** 물에 떠 있는 해초. 가운데가 양옆으로 갈라지며 길이 열린다 */
  function mat(i) { const g = new THREE.Group(), half = [-1, 1].map((d) => { const h = new THREE.Group(); h.userData.d = d; g.add(h); return h; }); let x = 0; root.add(g); const m = { g, o: 0, goal: 0, set(i) { x = laneX(i); g.position.set(x, LINE - 0.06, 0.9); const w = gap * 0.45, n = ceil(w / 0.6); for (const h of half) { h.clear(); for (let k = 0; k < n; k++) for (const z of [-0.5, 0.35]) { const q = makeThing('lettuce', (k + (z > 0 ? 1 : 0)) % 3); q.position.set(h.userData.d * ((k + 0.5) / n) * w, 0.06 + 0.07 * sin(k * 5 + i), z + 0.2 * sin(k * 3)); q.rotation.set(PI + 0.2 * sin(k * 7 + i), k * 2.1 + z + i, 0.25 * sin(k * 4 + i)); q.scale.set(0.74, 0.62 + 0.2 * sin(k * 9 + i * 4 + z), 0.74); h.add(q); } } }, step(dt, t) { m.o = damp(m.o, m.goal, 3.2, dt); g.position.y = LINE - 0.06 + 0.05 * sin(t * 1.3 + x); for (const h of half) { h.scale.x = 1 - 0.56 * m.o; h.position.x = h.userData.d * gap * 0.45 * 0.56 * m.o; h.rotation.z = -h.userData.d * 0.16 * m.o + 0.03 * sin(t * 1.1 + h.userData.d); } } }; m.set(i); return m; }
  const fillPill = (q) => { q.pill.querySelector('.in').replaceChildren(...Array.from({ length: s.air[q.i] }, () => document.createElement('i'))); };
  const popOne = (q) => { const l = q.pill.querySelectorAll('i:not(.pop)'); l[l.length - 1]?.classList.add('pop'); };
  function board() { s = begin(plan); for (const q of set) { q.pill?.remove(); q.steps?.forEach((e) => e.remove()); q.pill = el('<div class="air"><div class="in"></div></div>'); layer.append(q.pill); fillPill(q); q.steps = Array.from({ length: plan.deep[q.i] }, () => { const e = el('<div class="step"><i></i></div>'); layer.append(e); return e; }); q.climb = -1; q.pill.hidden = false; } follow(); }
  async function deal2(keep) {
    const my = run, p = plan, old = keep.slice(), next = []; p.who.forEach((who, i) => { const k = old.findIndex((q) => q.who === who); next.push(k >= 0 ? { ...old.splice(k, 1)[0], i } : { who, i, a: take(who), fresh: true }); }); leave(old); set = next.map((q) => ({ ...q, picked: false, left: false })); part = 'order'; lanes(); mats = p.deep.map((_, i) => mat(i));
    for (const m of mats) { m.g.scale.setScalar(0.01); } sfx.part(); tween(0.9, (k) => mats.forEach((m) => m.g.scale.setScalar(max(0.01, ease(k))))); let most = 0; for (const q of set) { const a = q.a; a.side = q.i % 2 ? -1 : 1; if (q.fresh) { const d = q.at.x > 0 ? 1 : -1; a.p.set(d * (box.w / 2 + 3), q.at.y, 0.2); a.yaw = (-d * PI) / 2; a.show(true); } const d = max(2.4, a.p.distanceTo(q.at) / 2); most = max(most, d); a.swim(q.at, d, a.side * 0.95); } shade(0); await wait(most + 0.2); if (!live(my)) return; for (const q of set) q.a.stay(q.at, 'post'); board();
  }
  async function send(i) {
    if (state !== 'order' || s.up[i]) return; const my = run, q = set[i], a = q.a, rest = waiting(s).filter((k) => k !== i); state = 'busy'; lull = 0; quiet(); unfill(); mats[i].goal = 1; sfx.part(); await wait(0.45); if (!live(my)) return; q.climb = 0; const T1 = plan.deep[i] * 0.85 + 1.2; a.swim(crest(a), T1, a.side * 0.95); await wait(T1 * 0.55); if (!live(my)) return;
    s = go(s, i); for (const k of rest) { popOne(set[k]); P.copy(set[k].a.p); bubbles(P.setY(P.y + 0.4), 3, 0.08, 0.1); } if (rest.length) sfx.pop(); await wait(T1 * 0.45); if (!live(my)) return; a.lift = a.who === 'whale' ? 0.1 : 0.3; sfx.plop(0.5); await wait(0.35); await blow(a); if (!live(my)) return; a.lift = undefined; a.glad = 5; q.pill.classList.add('full'); mats[i].goal = 0; a.swim(q.at, max(2.2, q.at.distanceTo(a.p) / 1.6), a.side * 0.95); for (const k of rest) fillPill(set[k]);
    const bad = short(plan, s); if (bad.length) return fail(set[bad[0]]); if (!waiting(s).length) { sfx.chime(); await say(TX.fresh); if (!live(my)) return; await wait(0.4); return winner?.(tries); } state = 'order'; if (rest.length === set.length - 1) say(TX.next);
  }
  /** 남은 방울을 올라갈 칸에 하나씩 채워 보임. 모자란 칸은 빨갛게 */
  async function fill(q) { const n = s.air[q.i]; q.steps.forEach((e, j) => { e.classList.toggle('has', j < n); e.classList.toggle('no', j >= n); e.style.setProperty('--d', `${j * 0.16}s`); }); q.pill.classList.add('spent'); }
  const unfill = () => { for (const q of set) { q.steps?.forEach((e) => e.classList.remove('has', 'no')); q.pill?.classList.remove('spent'); } };
  /** 숨이 모자란 친구: 까닭을 보여 준 뒤 방울이 물 위로 데려다주고, 처음부터 다시 */
  async function fail(q) {
    const my = run, a = q.a; tries++; a.no = 1.9; sfx.swish(0.6); fill(q); await say(`${ALL.name(q.who)} ${TX.short}`); if (!live(my)) return; await wait(0.7); if (!live(my)) return; unfill(); mats[q.i].goal = 1; sfx.wrap(); const r = a.rad * 0.92, y0 = a.p.y, y1 = LINE - a.F.off * a.k; a.mode = 'held'; a.face = a.side * 0.95; await tween(0.7, (k) => { bub.r = r * ease(k); bub.p.copy(a.p); }); await tween(2.6, (k) => { a.p.y = y0 + (y1 - y0) * ease(k); bub.p.copy(a.p); }); if (!live(my)) return; bub.r = 0; sfx.pop(); await blow(a); if (!live(my)) return; a.glad = 2; mats[q.i].goal = 0;
    let d = 2; for (const o of set) { const e = max(2, o.at.distanceTo(o.a.p) / 1.7); if (o.at.distanceTo(o.a.p) > 0.3) { d = max(d, e); o.a.swim(o.at, e, o.a.side * 0.95); } } board(); await say(TX.again); if (!live(my)) return; await wait(0.2); if (!live(my)) return; state = 'order'; lull = 0; tries >= 2 ? hint() : say(TX.first);
  }
  async function hint() { const my = run, o = orders(plan, s)[0]; if (!o) return; const q = set[o[0]]; fill(q); q.a.jab = 1; if (tries >= 3) { const h = el(`<div class="hand on">${HAND}</div>`); layer.append(h); P.set(laneX(q.i), LINE - 0.1, 0.9); const c = ui.at(P, cam); h.style.transform = `translate(${c.x}px,${c.y}px)`; h.animate([{ scale: 1 }, { scale: 0.86 }, { scale: 1 }], { duration: 700, iterations: 5 }).finished.catch(() => {}).then(() => h.remove()); } await say(TX.help); if (live(my)) wait(3).then(() => live(my) && state === 'order' && unfill()); }

  // ── 설명
  const spot = (q, y = 0) => { P.copy(q.a.p); P.y += y; return ui.at(P, cam); }, mid = (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.55 }; };
  async function teach() {
    const my = run, was = part, at = { x: innerWidth / 2, y: innerHeight * 0.45 }; let steps;
    if (part === 'watch') { const u = set.find((q) => MOVE[q.who] === 'tail'), f = set.find((q) => moves(q.who) === 'side' && !q.a.F.big), g = plan.stage, tail = (q) => { q.a.point(q.a.F.tail, P); return ui.at(P, cam); }; steps = [{ say: TX.hi, at: () => at }];
      if (g <= 3 && u) steps.push({ say: TX.look[u.who], at: () => tail(u) }); if (g <= 3) steps.push({ say: TX.look.fish, at: () => tail(f) }); if (g >= 4) steps.push({ say: TX.dark, at: () => tail(set[0]) }); steps.push({ say: TX.who, at: () => spot(u ?? set[0]) }); if (plan.check) steps.push({ say: TX.check, at: () => mid(ok) }); }
    else steps = [{ say: TX.air[0], at: () => spot(set[0]) }, { say: TX.air[1], at: () => mid(set[0].pill) }, { say: TX.air[2], at: () => at, run: (k) => { const q = set[0]; P.set(q.at.x, q.at.y + (LINE - 0.4 - q.at.y) * ease(k), 0.4); Object.assign(at, ui.at(P, cam)); } }, { say: TX.air[3], at: () => mid(set[1].pill) }, { say: TX.air[4], at: () => at, run: (k) => { P.set(laneX(0) + (laneX(set.length - 1) - laneX(0)) * ease(k), LINE - 0.1, 0.9); Object.assign(at, ui.at(P, cam)); } }];
    state = 'guide'; await guide(steps); if (!live(my) || part !== was) return; state = part; lull = 0;
  }
  /** 마지막: 친구들과 함께 숨을 들이마시고 내쉼 */
  async function together() { const my = run; state = 'busy'; await say(TX.you[0]); if (!live(my)) return; const b = el('<div class="lung"><i></i></div>'); layer.append(b); sfx.inhale(); const talk = say(TX.you[1]); await tween(3, (k) => b.style.setProperty('--k', ease(k).toFixed(3))); if (!live(my)) return b.remove(); await wait(0.4); sfx.blow(0.8); await tween(3, (k) => b.style.setProperty('--k', (1 - ease(k)).toFixed(3))); await talk; b.remove(); }

  function clear() { quietMats(); for (const q of [...set]) drop(q); for (const l of Object.values(pool)) for (const a of l) { a.show(false); used.delete(a); } shadeAll(0); set = []; ok?.remove(); ok = null; bub.r = 0; bub.update(0); }
  const quietMats = () => { for (const m of mats) { root.remove(m.g); } mats = []; }, shadeAll = (v) => { for (const w in pool) rigOf(w).mesh.material.userData.shade.value = v; };
  /** 문제 두 벌. 끝내면 'done', 나가면 'quit' */
  async function play(stage, rounds = 2) {
    const my = ++run; on = true; state = 'busy'; sea.show(true); T.room(false); document.body.classList.add('dive'); out = el(`<button type="button" id="out" class="round" aria-label="Back">${S('<path d="M60 22 32 50 60 78" fill="none" stroke="#0d3442" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>')}</button>`, () => { sfx.tap(); quit?.('quit'); }); layer.append(out); const gone = new Promise((r) => (quit = r));
    const game = (async () => { for (let i = 0; i < rounds; i++) {
      for (let again = 0; again < 2; again++) { part = 'watch'; tries = 0; nudged = 0; const p = makeWatch(stage, i); if (again) p.trace = true; const first = !i && !again, w = new Promise((r) => (winner = r)); if (!first) { quietMats(); } put(p, !first); await wait(first ? 0.9 : 2.2); if (!live(my)) return; const k = `a${stage > 3 ? 4 : 1}`; if (first && !guided[k]) { guided[k] = true; await teach(); if (!live(my)) return; } else { state = 'watch'; say(again ? `${TX.retry} ${TX.who}` : `${first ? TX.hi : ALL.house.more} ${TX.who}`); } const bad = await w; if (!live(my)) return; ok?.remove(); ok = null; if (!bad || stage === 1) break; if (!again) { leave(set); await wait(0.6); if (!live(my)) return; } }
      plan = makeAir(stage, i); tries = 0; nudged = 0; const w = new Promise((r) => (winner = r)), keep = set.filter((q) => breathes(q.who)); leave(set.filter((q) => !breathes(q.who))); for (const q of keep) { q.mark?.remove(); q.trace?.remove(); q.mark = q.trace = null; } await deal2(keep); if (!live(my)) return; if (!guided.b) { guided.b = true; await teach(); if (!live(my)) return; } state = 'order'; say(TX.first); await w; if (!live(my)) return; if (tired()) break; if (i + 1 < rounds) { for (const q of set) { q.pill?.remove(); q.steps?.forEach((e) => e.remove()); } leave(set); quietMats(); await wait(0.8); if (!live(my)) return; }
    } for (const q of set) { q.pill?.remove(); q.steps?.forEach((e) => e.remove()); } await together(); return live(my) ? 'done' : undefined; })();
    const r = await Promise.race([game, gone]); if (r === 'quit') { run++; quiet(); document.querySelector('.shield .skip')?.click(); } state = 'off'; return r;
  }
  function close() { run++; clear(); for (const q of layer.querySelectorAll('.hand,.lung,.mark,.trace,.air,.step')) if (!q.closest('.shield')) q.remove(); out?.remove(); out = null; on = false; part = ''; state = 'off'; sea.show(false); T.room(true); document.body.classList.remove('dive'); }
  function down(e) {
    if (state === 'watch') { const r = ray(e.clientX, e.clientY); let b = null, bd = 1; for (const q of set) { const d = r.distanceToPoint(q.a.p) / max(0.95, q.a.rad * 0.8); if (d < bd) { bd = d; b = q; } } if (b) choose(b); else sfx.nib(0.6); return; }
    if (state !== 'order') return; let b = -1, bd = 1e9; for (const q of set) { P.set(laneX(q.i), LINE, 0.5); const d = abs(ui.at(P, cam).x - e.clientX); if (d < bd) { bd = d; b = q.i; } } P.set(laneX(0) + gap, LINE, 0.5); const w = P.clone(); P.set(laneX(0), LINE, 0.5); if (bd > (ui.at(w, cam).x - ui.at(P, cam).x) * 0.55) return; if (s.up[b]) { set[b].a.glad = 2; sfx.nib(0.6); return; } send(b);
  }
  function remind() { lull = 0; const n = nudged++; if (part === 'watch') { if (n) for (const q of set) trace(q); say(plan.check && set.some((q) => q.picked) ? TX.check : TX.who); } else n ? hint() : say(TX.first); }
  /** 화면에 놓인 표시가 친구를 따라다님 */
  function follow() {
    const at = (e, x, y) => { const z = e.offsetWidth / 2 + 4; e.style.translate = `${cl(x, z, innerWidth - z).toFixed(1)}px ${y.toFixed(1)}px`; };
    for (const q of set) { const a = q.a; if (q.mark) { q.mark.classList.toggle('away', a.lift !== undefined); P.copy(a.p); P.y += (a.F.high + 0.42) * a.k; const c = ui.at(P, cam); at(q.mark, c.x, c.y); } if (q.trace) { a.point(a.F.tail, P); const c = ui.at(P, cam); at(q.trace, c.x, c.y + (q.trace.offsetHeight || 40) * 0.95); }
      if (q.pill) { P.copy(a.p); P.y -= (a.F.high + 0.1) * a.k; const c = ui.at(P, cam); at(q.pill, c.x, c.y + q.pill.offsetHeight / 2); q.steps.forEach((e, j) => { P.set(laneX(q.i), ringY(q, j + 1), 0.5); const d = ui.at(P, cam); e.style.transform = `translate(${d.x.toFixed(1)}px,${d.y.toFixed(1)}px)`; }); } }
  }
  function layout() { sea.fit(); if (!set.length) return; if (part === 'watch') { homes(); for (const q of set) { q.a.home.copy(q.at); if (q.a.mode !== 'loop' && q.a.mode !== 'hang') q.a.stay(q.at); } } else if (part === 'order') { lanes(); for (const q of set) if (state === 'order' || state === 'guide') { q.a.p.copy(q.at); q.a.stay(q.at, 'post'); } } }
  const warm = (v) => { if (v) { take('whaleshark').show(true); sea.show(true); } else { clear(); sea.show(false); } };
  return { play, close, down, warm, layout, help: () => ['watch', 'order'].includes(state) && teach(), get on() { return on; }, get state() { return state; }, get part() { return part; }, get plan() { return plan; }, get set() { return set; }, get now() { return s; }, get tries() { return tries; }, choose, check, send, orders: () => orders(plan, s), shade, pool,
    update(dt, t) {
      if (!on) return; sea.lean(t); bub.update(dt); for (const a of used) if (a.rig.root.visible) { a.step(dt, t); if ((a.air = (a.air ?? random() * 5) - dt) < 0) { a.air = 3.5 + random() * 3; if (breathes(a.who) && part === 'watch') { a.point(a.F.nose, P); if (P.y < LINE - 0.5) bubbles(P, 5, 0.1, 0.08); } } } for (const m of mats) m.step(dt, t);
      for (const q of set) if (q.climb >= 0 && q.climb < plan.deep?.[q.i] && q.a.p.y > ringY(q, q.climb + 1) - 0.12) { q.steps[q.climb++].classList.add('done'); popOne(q); sfx.pop(0.8); bubbles(q.a.p, 3, 0.08, 0.15); }
      follow(); if (state === 'watch' || state === 'order') { lull += dt; if (lull > 16) remind(); }
    } };
}
