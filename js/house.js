// 바다 집 설계하기: 친구마다 바라는 것(집, 물살, 햇빛, 이웃)을 읽고 모두가 만족하는 자리를 찾는다. 규칙은 plan.js, 물살과 햇빛 모습은 flow.js.
// 1~2단계는 놓자마자, 3단계부터는 모두 놓고 큰 단추를 눌렀을 때 까닭이 눈에 보인다.
import * as THREE from 'three';
import { TOP, bubbles, sand } from './water.js';
import { Pet } from './pet.js';
import { makeBubble } from './bubble.js';
import { makeThing, lean } from './things.js';
import { makeFlow } from './flow.js';
import { HOME, makePlan, solve, solved, wrongs, flows, lit, open as canUse } from './plan.js';
import { sfx } from './sound.js';
import { say, quiet } from './voice.js';
import { guide } from './guide.js';
import { el, pics, ui } from './ui.js';
import { TX as ALL } from './data.js';
const { sin, cos, PI, min, max, abs, hypot, exp, random } = Math, V3 = THREE.Vector3, TX = ALL.house, cl = (x, a, b) => min(b, max(a, x)), P = new V3(), Q = new V3(), ease = (k) => k * k * (3 - 2 * k), damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
/** 규칙 이름 -> 모형 */
const FORM = { anemone: 'anemone', coral: 'reef', weed: 'bed', lettuce: 'patch', cave: 'cave', rock: 'rock' };
export const HOMES = Object.values(FORM);
/** 집에서 친구가 있을 자리: 옆, 높이, 앞 */
const SEAT = { anemone: [0.05, 1.72, 0.45], reef: [0.15, 1.62, 0.75], bed: [0.4, 1.15, 0.6], patch: [0, 1.1, 0.8], cave: [0, 1.15, 0.75], rock: [0, 1.5, 0.6] };
const S = (b, more = '') => `<svg viewBox="0 0 100 100" aria-hidden="true"${more}>${b}</svg>`, NO = '<circle cx="50" cy="50" r="43" fill="none" stroke="#e5322d" stroke-width="9"/><path d="M20 20 80 80" stroke="#e5322d" stroke-width="9"/>', WAVES = [26, 50, 74].map((y) => `<path d="M12 ${y}q11-13 22 0t22 0 18 0" fill="none" stroke="#1b87c9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="m70 ${y - 11} 17 9-14 13" fill="none" stroke="#1b87c9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const SUN = `<g stroke="#ff9d1c" stroke-width="8" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => { const a = (i * PI) / 4; return `<path d="M${(50 + cos(a) * 34).toFixed(1)} ${(50 + sin(a) * 34).toFixed(1)}L${(50 + cos(a) * 43).toFixed(1)} ${(50 + sin(a) * 43).toFixed(1)}"/>`; }).join('')}</g><circle cx="50" cy="50" r="25" fill="#ffc62e"/>`;
const ICON = { flow: S(WAVES), calm: S(WAVES + NO), sun: S(SUN), dark: S('<rect x="4" y="4" width="92" height="92" rx="24" fill="#233a78"/><path d="M62 20A32 32 0 1 0 80 66 26 26 0 0 1 62 20Z" fill="#ffe08a"/><circle cx="74" cy="30" r="4" fill="#fff"/><circle cx="84" cy="48" r="3" fill="#fff"/>') };
const icon = (n, who) => n === 'home' ? `<img src="${pics['h-' + FORM[HOME[who]]]}" alt="">` : n === 'far' ? `<img src="${pics.lobster}" alt="">${S(NO, ' class="no"')}` : n === 'pair' ? `<img class="two" src="${pics.butterfly}" alt=""><img class="two" src="${pics.butterfly}" alt="">` : ICON[n];
const line = (n, who) => n === 'home' ? TX.needs.home[HOME[who]] : n === 'sun' && who === 'clown' ? TX.needs.anemone : TX.needs[n];

export function makeHouse(T) {
  const { scene, root, box, cam, eyes, layer, wait, tween } = T, flow = makeFlow(root, box), stock = {}, used = [], pads = [], bub = makeBubble(root); bub.line = false; bub.r = 0; bub.update(0);
  let on = false, run = 0, state = 'off', p = null, s = null, crew = [], lands = [], tries = 0, answers = [], held = null, gap = 2, sc = 1, quit = null, tray = null, sunny = null, ok = null, turn = null, out = null, over = -1, lull = 0, gush = 0, nudged = 0, last = ''; const guided = {};
  const live = (my) => my === run && on, sx = (i) => (i - (p.n - 1) / 2) * gap;
  const take = (k) => { const l = (stock[k] ??= []), g = l.find((q) => !used.includes(q)) ?? (() => { const q = makeThing(k, l.length); l.push(q); root.add(q); return q; })(); used.push(g); g.visible = true; return g; }, giveBack = () => { for (const g of used.splice(0)) g.visible = false; };
  const pad = (i) => pads[i] ??= (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 14, 14).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: { a: { value: 0 }, hot: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a,hot;varying vec2 u;void main(){float d=length(u)*2.,r=smoothstep(.7,.8,d)*smoothstep(1.,.9,d);float n=.65+.35*step(.42,fract(atan(u.y,u.x)*2.546));vec3 c=mix(vec3(.98,1.,1.),vec3(1.,.72,.1),hot);float o=smoothstep(.6,.72,d)*smoothstep(1.,.96,d);gl_FragColor=vec4(mix(vec3(.05,.42,.52),c,max(r*n,hot*smoothstep(1.,.5,d))),a*max(o*.85,smoothstep(1.,.5,d)*(.2+.4*hot)));}' })); m.renderOrder = 4; m.userData = { a: 0, hot: 0, call: 0 }; root.add(m); return m; })();

  // ── 문제 하나를 차림
  const seat = (it, i, o) => { const k = p.carry ? FORM[HOME[it.who]] : FORM[p.land[i]], [x, y, z] = SEAT[k], X = sx(i) + x * sc; o.set(X, 0, z * sc); o.y = it.pet.floor ? box.bed(o.x, o.z) : box.bed(sx(i), 0) + y * sc; return o; };
  const put = (g, i) => { g.position.set(sx(i), box.bed(sx(i), 0) - 0.05 * sc, 0); g.scale.setScalar(sc * (g.userData.kind === 'rock' ? 0.95 : 1)); };
  function layout() { const w = box.w - (box.w > 12 ? 3.4 : 1.7); gap = min(3.1, w / p.n); sc = cl(gap / (box.w > 12 ? 2.75 : 2.3), 0.44, 1.05); flow.open({ n: p.n, gap, pump: p.flip ? 2 : p.start.dir ? 1 : 0, sun: p.sun > 0, dir: s.dir, eye: T.eye() }); p.land.forEach((k, i) => lands[i] && put(lands[i], i)); for (let i = 0; i < pads.length; i++) pads[i].visible = i < p.n; for (let i = 0; i < p.n; i++) { const q = pad(i); q.visible = true; const x = sx(i), z = 0.35 * sc, a = q.geometry.attributes.position; q.position.set(x, 0, z); q.scale.set(gap * 0.96, 1, min(3.2, gap * 0.9)); for (let j = 0; j < a.count; j++) a.setY(j, box.bed(x + a.getX(j) * q.scale.x, z + a.getZ(j) * q.scale.z) + 0.035); a.needsUpdate = true; q.frustumCulled = false; } for (const it of crew) { it.pet && it.size(sc); if (s.at[it.i] >= 0) settle(it, true); } refresh(true); }
  function deal(stage) {
    clear(); p = makePlan(stage, last); last = p.key; s = { at: [...p.start.at], sun: p.start.sun, dir: p.start.dir }; answers = solve(p); tries = 0;
    lands = p.land.map((k) => (k ? take(FORM[k]) : null)); const src = T.source(), seen = {};
    crew = p.who.map((who, i) => { const it = { who, i, fix: p.fix[i], pet: null, home: null, why: null, fx: null, told: false, off: new V3() }; if (who !== 'rock') { const l = src.filter((f) => f.who === who), n = (seen[who] = (seen[who] ?? -1) + 1), pet = it.pet = T.pets(who, n, l[n % l.length]); pet.show(false); pet.act = 'nest'; pet.glad = 0; pet.no = 0; const S0 = pet.S0 ??= pet.S; it.size = (k) => { pet.S = S0 * min(1, k * (pet.floor ? 0.92 : 1.08)); pet.rad = pet.K.rad * pet.S; pet.rig.root.scale.setScalar(pet.S); }; } else it.size = () => {}; if (p.carry) { it.home = take(FORM[who === 'rock' ? 'rock' : HOME[who]]); it.home.visible = false; } return it; });
    tray = el(`<div id="crew" class="n${crew.length}"></div>`); for (const it of crew) { const h = p.carry && it.pet ? `<img class="at" src="${pics['h-' + FORM[HOME[it.who]]]}" alt="">` : ''; it.card = el(`<button type="button" class="mate${it.fix ? ' fix' : ''}${it.pet ? '' : ' stone'}" aria-label="${it.who}"><span class="pic">${h}<img src="${pics[it.pet ? it.who : 'h-rock']}" alt="" draggable="false"></span><span class="needs">${p.need[it.i].map((n) => `<i data-n="${n}">${icon(n, it.who)}</i>`).join('')}</span></button>`); it.card.addEventListener('pointerdown', (e) => grab(e, it)); tray.append(it.card); } layer.append(tray);
    if (p.check) { ok = el(`<button type="button" id="ok" aria-label="Ready">${S('<path d="M22 53 42 72 79 30" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>')}</button>`, () => test()); layer.append(ok); }
    if (p.sun) { sunny = el(`<button type="button" id="sunny" class="${p.moveSun ? 'go' : ''}" aria-label="Sun">${S(SUN)}</button>`); sunny.addEventListener('pointerdown', sunDrag); layer.append(sunny); }
    if (p.flip) { turn = el(`<button type="button" id="turn" aria-label="Turn the water">${S('<path d="M20 38H74M60 20 78 38 60 56M80 66H28M42 50" fill="none" stroke="#0d3442" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 84 22 66 40 50" fill="none" stroke="#0d3442" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>')}</button>`, flip); layer.append(turn); }
    layout(); for (const it of crew) if (it.fix) { settle(it, true); it.card.classList.add('out'); } refresh(true);
  }
  function clear() { held?.end?.(); for (const it of crew) { it.pet?.show(false); it.why?.remove(); } crew = []; lands = []; giveBack(); for (const q of [tray, ok, sunny, turn]) q?.remove(); tray = ok = sunny = turn = null; for (const q of pads) q.visible = false; flow.close(); bub.r = 0; }

  /** 제자리에 놓인 모습으로. now 면 바로 */
  function settle(it, now) { const i = s.at[it.i]; if (it.home) { put(it.home, i); it.home.visible = true; } if (!it.pet) return; seat(it, i, it.pet.T); const q = it.pet; q.face0 = (it.i % 2 ? -1 : 1) * (q.floor ? 0.25 : gap > 2 ? 0.95 : 0.75); q.act = 'nest'; if (now || q.dark) { q.p.copy(q.T); q.v.set(0, 0, 0); q.yaw = q.face0; if (!q.floor && !now) q.p.y += 0.7 * sc; } q.show(true); }
  function refresh(now) {
    const f = flows(p, s); flow.set(f, s.dir, sx(s.sun) - gap * 0.47, sx(s.sun + max(1, p.sun) - 1) + gap * 0.47, now); for (const it of crew) { it.why?.remove(); it.why = null; it.card.classList.remove('bad'); it.card.classList.toggle('out', s.at[it.i] >= 0 && !it.fix); }
    ok?.classList.toggle('call', s.at.every((a) => a >= 0)); if (sunny) placeSun();
  }
  const free = (i) => !s.at.includes(i) && canUse(p, i);

  // ── 끌어서 놓기
  /** 손가락 아래의 자리 번호 */
  const slotAt = (x, y) => { let b = -1, bd = 1e9, w = 0; for (let i = 0; i < p.n; i++) { P.set(sx(i), box.floor + 1, 0.4); const a = ui.at(P, cam); if (i === 0) { P.x += gap; w = ui.at(P, cam).x - a.x; } if (abs(a.x - x) < bd) { bd = abs(a.x - x); b = i; } } const r = tray.getBoundingClientRect(); return bd < w * 0.7 && y < r.top + 8 ? b : -1; };
  function grab(e, it) {
    if (!['plan'].includes(state) || held) return; e.preventDefault?.(); lull = 0; if (it.fix) { sfx.soft(0.7); it.home && nod(it); say(`${TX.stay} ${it.pet ? p.need[it.i].map((n) => line(n, it.who)).join(' ') : TX.needs.rock}`); return; }
    const from = s.at[it.i], x0 = e.clientX, y0 = e.clientY, id = e.pointerId, g = el(`<div class="drag mate">${it.card.querySelector('.pic').outerHTML}</div>`); let moved = false; const at = (q) => { g.style.transform = `translate(${q.clientX}px,${q.clientY}px)`; };
    const lift = () => { moved = true; sfx.tap(0.8); layer.append(g); it.card.classList.add('up'); if (from >= 0) { s.at[it.i] = -1; it.pet?.show(false); if (it.home) it.home.visible = false; } refresh(); if (!it.told) tell(it); };
    const mv = (q) => { if (q.pointerId !== id) return; if (!moved && hypot(q.clientX - x0, q.clientY - y0) > 10) lift(); if (moved) { at(q); const i = slotAt(q.clientX, q.clientY); over = i >= 0 && canUse(p, i) && !crew.some((o) => o !== it && o.fix && s.at[o.i] === i) ? i : -1; } };
    const end = (q) => { if (q && q.pointerId !== id) return; for (const [k, fn] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) removeEventListener(k, fn); held = null; it.card.classList.remove('up'); const i = over; over = -1; if (!moved) { if (q?.type === 'pointerup') { sfx.tap(); tell(it); } return; } if (!q || q.type !== 'pointerup' || i < 0) { sfx.soft(0.6); refresh(); const r = it.card.getBoundingClientRect(); g.animate([{}, { transform: `translate(${r.x + r.width / 2}px,${r.y + r.height / 2}px) scale(.7)`, opacity: 0.2 }], { duration: 300, easing: 'ease-in-out' }).finished.catch(() => {}).then(() => g.remove()); return; } g.remove(); drop(it, i, from); };
    held = { it, end }; for (const [k, fn] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) addEventListener(k, fn);
  }
  /** 자리 i 에 놓음. 누가 있으면 서로 바꾼다 */
  function drop(it, i, from = -1) {
    const o = crew.find((q) => q !== it && s.at[q.i] === i); if (o) { s.at[o.i] = from; if (from >= 0) settle(o); else { o.pet?.show(false); if (o.home) o.home.visible = false; } } s.at[it.i] = i; settle(it); P.set(sx(i), box.bed(sx(i), 0) + 0.9 * sc, 0.4); bubbles(P, 10, 0.07, 0.4 * sc); if (it.home) { sfx.thud(); P.y = box.bed(sx(i), 0); sand(P, 8, 0.5, 0.7); tween(0.45, (k) => { const q = sc * (0.6 + 0.4 * (1 - (1 - k) ** 3) + 0.08 * sin(k * PI)); if (s.at[it.i] === i) it.home.scale.setScalar(q * (it.who === 'rock' ? 0.95 : 1)); }); } else sfx.plop(); refresh(); lull = 0; if (!p.check) look(it);
  }
  const nod = (it) => { const h = it.home; tween(0.5, (k) => { h.position.x = sx(s.at[it.i]) + 0.07 * sin(k * PI * 5) * (1 - k); }); };
  /** 바라는 것을 하나씩 읽어 주며 그림을 짚음 */
  async function tell(it) { it.told = true; const my = run, c = it.card; c.querySelectorAll('.now').forEach((q) => q.classList.remove('now')); if (!it.pet) return say(TX.needs.rock); let go = await say(ALL.name(it.who)); for (const n of p.need[it.i]) { if (!go || !live(my)) return; const q = c.querySelector(`[data-n=${n}]`); q.classList.add('now'); go = await say(line(n, it.who)); q.classList.remove('now'); } }
  function sunDrag(e) { if (state !== 'plan' || held) return; e.preventDefault(); lull = 0; if (!p.moveSun) { say(TX.sun); return; } sunny.classList.remove('hint'); const id = e.pointerId, mv = (q) => { if (q.pointerId !== id) return; let b = 0, bd = 1e9; for (let i = 0; i <= p.n - p.sun; i++) { const d = abs(sunX(i) - q.clientX); if (d < bd) { bd = d; b = i; } } if (b !== s.sun) { s.sun = b; sfx.glint(); lull = 0; refresh(); } }, end = (q) => { if (q && q.pointerId !== id) return; for (const [k, fn] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) removeEventListener(k, fn); held = null; sunny?.classList.remove('up'); }; sunny.classList.add('up'); held = { end }; for (const [k, fn] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) addEventListener(k, fn); }
  const sunX = (i) => { P.set(sx(i) + ((p.sun - 1) * gap) / 2, TOP - 0.3, 0); return ui.at(P, cam).x; }, placeSun = () => { P.set(0, TOP - 0.55, 0); sunny.style.transform = `translate(${sunX(s.sun).toFixed(1)}px,${max(ui.at(P, cam).y, innerWidth < innerHeight ? sunny.offsetHeight * 2.45 : 0).toFixed(1)}px)`; };
  function flip() { if (state !== 'plan' || held) return; lull = 0; turn.classList.remove('hint'); s.dir = -s.dir; sfx.gush(); refresh(); const u = flow.pumps.find((q) => q.userData.d === s.dir); bubbles(Q.set(u.position.x + s.dir * 0.5, u.position.y, 0.4), 16, 0.09, 0.3, [s.dir * 1.6, 0, 0]); }

  // ── 놓은 다음: 만족하는지, 아니면 왜 아닌지
  function why(it, n) { if (it.why?.dataset.n === n) return; it.why?.remove(); it.why = el(`<div class="why" data-n="${n}">${icon(n, it.who)}</div>`); layer.append(it.why); it.card.classList.add('bad'); follow(it); }
  const follow = (it) => { if (!it.why) return; const q = it.pet; P.copy(q.p); P.y += q.floor ? 1.05 * q.S : q.kind === 'seahorse' ? 1.05 * q.S : q.rad * 1.15; const a = ui.at(P, cam), z = it.why.offsetWidth || 70; it.why.style.transform = `translate(${cl(a.x + z * 0.35, z * 0.6, innerWidth - z * 0.6).toFixed(1)}px,${max(z * 0.6, a.y - z * 0.55).toFixed(1)}px)`; };
  /** 까닭이 몸짓으로 보임: 떠밀려 감, 눈부셔 물러남, 무서워 떪, 두리번거림 */
  async function react(it, n) {
    const my = run, q = it.pet; q.glad = 0; why(it, n); if (n === 'calm') { it.fx = { k: 'swept', t: 0, d: s.dir }; sfx.gush(); } else if (n === 'far') { it.fx = { k: 'shy', t: 0 }; const l = crew.find((o) => o.who === 'lobster'); if (l) { l.pet.move = 'snap'; sfx.snap(); } } else if (n === 'dark') { it.fx = { k: 'dazzled', t: 0 }; q.no = 1.9; sfx.swish(0.5); } else { q.no = 1.9; sfx.swish(0.6); }
    const go = await say(`${TX.wrong[n]} ${line(n, it.who)}`); return go && live(my);
  }
  /** 방울에 싸여 물 밖으로 돌아감 */
  async function back(it) { const my = run, q = it.pet; s.at[it.i] = -1; const r1 = (q.fit.r * 1.12 * q.S) / q.S0; sfx.wrap(); await tween(1.1, (k) => { const e = ease(cl(k * 2.2, 0, 1)); bub.r = r1 * e; if (k > 0.4) q.T.y += 0.09; bub.p.copy(q.p); bub.p.y += q.fit.y * q.S; if (q.floor) { q.lift = max(0, k - 0.4) * 5; bub.p.y += q.lift; } }); q.lift = 0; bub.r = 0; if (!live(my)) return; q.show(false); sfx.pop(0.7); bubbles(bub.p, 12, 0.08, 0.4); refresh(); }
  /** 1~2단계: 놓자마자 봄 */
  async function look(it) {
    const my = run, w = wrongs(p, s, it.i); if (!w.length) { it.pet.glad = 4; sfx.chime(0.45); it.card.classList.add('good'); if (solved(p, s)) return win(); say(TX.good); return; }
    state = 'busy'; it.card.classList.remove('good'); tries++; await wait(0.5); if (!live(my)) return; if (!(await react(it, w[0]))) { if (!live(my)) return; } await back(it); if (!live(my)) return; state = 'plan'; lull = 0; if (tries >= 3) hint();
  }
  /** 3단계부터: 모두 놓고 확인 */
  async function test() {
    if (state !== 'plan' || held) return; lull = 0; const my = run; sfx.tap(); if (s.at.some((a) => a < 0)) { say(TX.empty); for (const it of crew) if (s.at[it.i] < 0) it.card.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.06)' }, { transform: 'none' }], { duration: 520, iterations: 2, easing: 'ease-in-out' }); return; }
    state = 'busy'; quiet(); const f = flows(p, s), bad = crew.filter((it) => it.pet).map((it) => [it, wrongs(p, s, it.i, f)[0]]).filter((q) => q[1]); if (!bad.length) return win(); tries++; for (const [it, n] of bad) why(it, n); for (const it of crew) if (it.pet && !it.why) it.pet.glad = 3; await wait(0.4); if (!live(my)) return;
    for (const [it, n] of bad.slice(0, 2)) { await react(it, n); if (!live(my)) return; await wait(0.25); if (!live(my)) return; } state = 'plan'; lull = 0; const go = await say(TX.change); if (go && live(my) && tries >= 3 && state === 'plan' && !held) hint();
  }
  let winner = null;
  async function win() { const my = run; state = 'busy'; for (const it of crew) if (it.pet) { it.pet.glad = 7; it.pet.jab = 1; it.fx = { k: 'joy', t: 0 }; } sfx.chime(); for (const it of crew) { P.set(sx(s.at[it.i]), box.floor + 1.2, 0.8); bubbles(P, 8, 0.09, 0.5); } await say(TX.done); if (!live(my)) return; await wait(0.7); if (live(my)) winner?.('done'); }

  /** 도움: 지금 놓은 것과 가장 가까운 풀이를 찾아 바꿀 것 하나만 짚는다 */
  async function hint() {
    const my = run, best = answers.map((a) => [a.at.reduce((n, x, i) => n + (x === s.at[i]), 0) + (a.sun === s.sun) + (a.dir === s.dir), a]).sort((a, b) => b[0] - a[0])[0][1]; lull = 0;
    if (best.dir !== s.dir) { turn.classList.add('hint'); return say(TX.flip); } if (best.sun !== s.sun) { sunny.classList.add('hint'); return say(TX.move); } const it = crew.find((q) => s.at[q.i] !== best.at[q.i]); if (!it) return ok?.classList.add('call');
    const i = best.at[it.i], a = it.card, g = pad(i); g.userData.call = 6; const h = el(`<div class="drag mate ghost">${a.querySelector('.pic').outerHTML}</div>`); layer.append(h); say(TX.help); for (let n = 0; n < 2 && live(my) && !held; n++) { const r = a.getBoundingClientRect(); P.set(sx(i), box.floor + 1.2, 0.4); const b = ui.at(P, cam); await tween(1.7, (k) => { const e = ease(cl(k * 1.25, 0, 1)); h.style.opacity = k > 0.92 ? 0 : 0.85; h.style.transform = `translate(${r.x + r.width / 2 + (b.x - r.x - r.width / 2) * e}px,${r.y + r.height / 2 + (b.y - r.y - r.height / 2) * e}px)`; }); await wait(0.25); } h.remove();
  }

  /** 놀이 방법. 단계에 있는 것만 설명한다 */
  async function teach() {
    const my = run, W = innerWidth, H = innerHeight, slot = (i, y = 1) => { P.set(sx(i), box.floor + y, 0.4); return ui.at(P, cam); }, mid = (e, y = 0.5) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * y }; }, at = { x: 0, y: 0 }, first = crew.find((q) => !q.fix && q.pet) ?? crew.find((q) => !q.fix), steps = [{ say: TX.hi, at: () => ({ x: W / 2, y: H * 0.45 }) }, { say: TX.look, at: () => mid(first.card.querySelector('.needs')) }];
    if (p.start.dir) steps.push({ say: TX.water, at: () => at, run: (k) => { const e = ease(k), a = slot(s.dir > 0 ? 0 : p.n - 1, 1.4), b = slot(s.dir > 0 ? p.n - 1 : 0, 1.4); at.x = a.x + (b.x - a.x) * e; at.y = a.y; } }); if (p.sun) steps.push({ say: TX.sun, at: () => slot(s.sun, 1.3) }); if (p.moveSun) { const s0 = s.sun, to = s0 > 0 ? 0 : p.n - p.sun; steps.push({ say: TX.move, at: () => at, run: (k) => { const q = k < 0.5 ? ease(k * 2) : ease(2 - k * 2), i = s0 + (to - s0) * q; s.sun = Math.round(i); refresh(); if (k >= 1) { s.sun = s0; refresh(); } const r = mid(sunny); at.x = r.x; at.y = r.y; } }); }
    if (p.flip) steps.push({ say: TX.flip, at: () => mid(turn) }); { const h = el(`<div class="drag mate ghost" style="opacity:0">${first.card.querySelector('.pic').outerHTML}</div>`); layer.append(h); const to = [...Array(p.n).keys()].filter((i) => free(i) && i !== answers[0].at[first.i])[0] ?? 0; steps.push({ say: p.carry ? TX.carry : TX.drag, at: () => at, run: (k) => { const e = ease(cl((k - 0.12) / 0.7, 0, 1)), a = mid(first.card, 0.4), b = slot(to, 1.2); at.x = a.x + (b.x - a.x) * e; at.y = a.y + (b.y - a.y) * e; h.style.opacity = k > 0.97 ? 0 : 0.9; h.style.transform = `translate(${at.x}px,${at.y}px)`; } }); steps.ghost = h; }
    const f = crew.find((q) => q.fix); if (f) steps.push({ say: TX.stay, at: () => slot(s.at[f.i], 1.4), start: () => nod(f) }); if (p.check) steps.push({ say: TX.check, at: () => mid(ok) }); const s0 = s.sun; state = 'guide'; await guide(steps); steps.ghost.remove(); if (!live(my)) return; s.sun = s0; refresh(); state = 'plan'; lull = 0;
  }

  /** 문제 rounds 개. 끝내면 'done', 나가면 'quit' */
  async function play(stage, rounds) {
    const my = ++run; on = true; state = 'busy'; document.body.classList.add('build'); out = el(`<button type="button" id="out" class="round" aria-label="Back">${S('<path d="M60 22 32 50 60 78" fill="none" stroke="#0d3442" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>')}</button>`, () => { sfx.tap(); quit?.('quit'); }); layer.append(out); const gone = new Promise((r) => (quit = r));
    const game = (async () => { for (let i = 0; i < rounds; i++) { deal(stage); await wait(0.9); if (!live(my)) return; const w = new Promise((r) => (winner = r)); if (i) { state = 'plan'; say(TX.more); } else if (!guided[stage]) { guided[stage] = true; await teach(); if (!live(my)) return; } else { state = 'plan'; say(TX.hi); } await w; if (!live(my)) return; } return 'done'; })();
    const r = await Promise.race([game, gone]); if (r === 'quit') { run++; quiet(); document.querySelector('.shield .skip')?.click(); } state = 'off'; return r;
  }
  function close() { run++; clear(); for (const q of layer.querySelectorAll('.drag,.why')) q.remove(); out?.remove(); out = null; on = false; state = 'off'; document.body.classList.remove('build'); }
  function down(e) { // 놓인 친구나 집, 펌프를 바로 만짐
    if (state !== 'plan' || held) return; lull = 0; const i = slotAt(e.clientX, e.clientY); if (p.flip) for (const u of flow.pumps) { const a = ui.at(u.position, cam); if (hypot(a.x - e.clientX, a.y - e.clientY) < innerHeight * 0.075) return flip(); } P.set(0, box.floor + 2.9 * sc, 0.4); if (i < 0 || e.clientY < ui.at(P, cam).y) return; const it = crew.find((q) => s.at[q.i] === i); if (it) return grab(e, it); if (p.land[i] === 'rock') { sfx.tap(); say(TX.needs.rock); }
  }
  function remind() { lull = 0; const n = nudged++; if (s.at.some((a) => a < 0)) { const it = crew.find((q) => s.at[q.i] < 0); if (n % 2) tell(it); else { it.card.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.06)' }, { transform: 'none' }], { duration: 520, iterations: 2, easing: 'ease-in-out' }); say(p.carry ? TX.carry : TX.drag); } } else say(tries ? TX.change : TX.check); }

  const warm = (v) => { for (const q of [...root.children]) if (q === flow.lines || q === flow.shade || flow.pumps.includes(q)) q.visible = v; pad(0).visible = v; };
  return { play, close, down, warm, layout: () => on && p && layout(), help: () => state === 'plan' && !held && teach(), get on() { return on; }, get state() { return state; }, get plan() { return p; }, get now() { return s; }, get crew() { return crew; }, get answers() { return answers; }, pads, drop: (i, a) => { const it = crew[i], f = s.at[i]; s.at[i] = -1; drop(it, a, f); }, test, flip, sun(i) { s.sun = i; refresh(); }, stock, flow,
    update(dt, t) {
      if (!on || !p) return; flow.update(dt); bub.update(dt); const f = flows(p, s);
      if (f.some(Boolean) && (gush -= dt) < 0) { gush = 1.5; sfx.stream(); }
      lands.forEach((g, i) => g && lean(g, flow.at(i), t, i)); for (const it of crew) if (it.home && s.at[it.i] >= 0) lean(it.home, flow.at(s.at[it.i]), t, it.i);
      const op = (g, i) => { const o = g?.userData.open; if (o) o.value = damp(o.value, !p.sun || lit(p, s, i) ? 0.95 : 0.04, 1.8, dt); }; lands.forEach(op); for (const it of crew) if (s.at[it.i] >= 0) op(it.home, s.at[it.i]);
      for (const it of crew) { const q = it.pet; if (!q || q.dark) continue; q.step(dt, t, box, [q], null); const R = q.rig.root, x = it.fx; if (q.lift) R.position.y += q.lift; if (x) { x.t += dt; if (x.k === 'swept') { const k = x.t / 2.3, o = k < 1 ? sin(PI * k ** 0.7) : 0; R.position.x += x.d * o * min(2, gap * 1.1); R.position.y += 0.5 * o * sc; R.rotation.z += -x.d * o * 1.15 + 0.2 * sin(t * 8) * o; if (k >= 1) it.fx = null; } else if (x.k === 'shy') { const o = sin(PI * min(1, x.t / 2)); R.position.x += sin(t * 38) * 0.03 * o; R.position.y -= 0.05 * o; if (x.t > 2) it.fx = null; } else if (x.k === 'dazzled') { const o = sin(PI * min(1, x.t / 2.2)); R.position.z -= 0.35 * o; if (x.t > 2.2) it.fx = null; } else if (x.k === 'joy') { const o = sin(PI * min(1, x.t / 3)); if (!q.floor) R.position.y += 0.28 * sc * o * abs(sin(x.t * 4 + it.i)); if (x.t > 3) it.fx = null; } } follow(it); }
      for (let i = 0; i < p.n; i++) { const g = pads[i], u = g.userData, m = g.material.uniforms; u.call = max(0, u.call - dt); const hot = i === over || u.call > 0 ? 1 : 0; u.a = damp(u.a, p.land[i] === 'rock' ? 0 : hot ? 1 : held?.it ? 0.85 : free(i) ? 0.55 : 0, 8, dt); u.hot = damp(u.hot, hot * (u.call > 0 ? 0.75 + 0.25 * sin(t * 6) : 1), 9, dt); m.a.value = u.a; m.hot.value = u.hot; }
      if (turn) { const u = flow.pumps.find((q) => q.userData.d !== s.dir), a = ui.at(Q.copy(u.position).setY(u.position.y + 1.15 * max(0.8, u.scale.x)), cam); turn.style.transform = `translate(${cl(a.x, 40, innerWidth - 40).toFixed(1)}px,${a.y.toFixed(1)}px)`; } if (sunny) placeSun();
      if (state === 'plan' && !held) { lull += dt; if (lull > 16) remind(); }
    } };
}
