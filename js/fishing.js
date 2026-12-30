// 방울 낚시: 방울을 친구 곁에 두고 → 톡톡 할 때는 기다렸다가 → 친구가 방울 안으로 쏙 들어가면 손으로 쓸어 올려 당긴다.
import * as THREE from 'three';
import { bubbles, sand, focus, focusLen } from './water.js';
import { land } from './seabed.js';
import { makeBubble } from './bubble.js';
import { sfx } from './sound.js';
import { say, quiet } from './voice.js';
import { guide } from './guide.js';
import { ui } from './ui.js';
import { store } from './store.js';
import { bedtime, tired } from './day.js';
import { BY, SMALL, TX, pick, shuffle } from './data.js';
const { sin, cos, PI, min, max, abs, exp, hypot, atan2, random } = Math, V3 = THREE.Vector3, cl = (x, a, b) => min(b, max(a, x)), rnd = (a, b) => a + random() * (b - a), wrap = (x) => atan2(sin(x), cos(x));
const ease = (k) => k * k * (3 - 2 * k), R0 = 0.95, P = new V3(), Q = new V3(), D = new V3(), EYE = new V3();
/** 방울에 담길 때: r 방울 크기, y 몸 가운데 높이(크기 1 기준), s 몸을 줄이는 정도, reach 방울을 알아채는 거리 */
const FIT = { clown: { r: 1.3, y: 0, s: 1, reach: 4.4 }, tropic: { r: 1.42, y: 0.06, s: 1, reach: 4.4 }, conch: { r: 1.35, y: 0.42, s: 0.95, reach: 3 }, lobster: { r: 1.55, y: 0.25, s: 0.9, reach: 3.2 }, seahorse: { r: 1.75, y: -0.02, s: 1, reach: 3.8 } };

export function makeFishing({ scene, cam, life, crew, guests, view, tank }) {
  const B = makeBubble(scene), small = [...crew.filter((a) => !BY[a.who].big), ...guests.horses], large = crew.filter((a) => BY[a.who].big), whale = guests.whale.a;
  whale.who = 'whale'; whale.p = whale.rig.root.position; whale.rad = 4.2; for (const f of small) { f.fit = FIT[f.kind]; f.S1 = f.S; f.cool = 0; }
  const goal = B.p.clone(), aim = new V3(0, 5.2, 2.5), anchor = new V3(), mid = (f, o) => (o.copy(f.p), o.y += (f.fit?.y ?? 0) * f.S, o);
  let state = 'off', now = 0, task = { kind: 'free', want: [] }, met = new Set(), hit = null, still = 0, lull = 0, hints = 0, misses = 0, finger = null, resolve = null, tapped = null, speed = 0, trip = 0, chat = null, moved = false;
  const timers = [], wait = (s) => new Promise((r) => timers.push({ end: now + s, r })), tween = (s, fn) => new Promise((r) => timers.push({ at: now, end: now + s, fn, r }));

  // ── 손가락
  const ray = new THREE.Raycaster(), m = new THREE.Vector2(), cast = (e) => { m.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); ray.setFromCamera(m, cam); return ray.ray; };
  /** 손끝이 가리키는 바닷속 자리. 가까운 친구가 있으면 그 친구의 깊이에 맞춘다 */
  function place(e) {
    moved = true; const r = cast(e); let best = 1.7, z = 2.5; for (const f of [...small, ...large]) { if (f.held) continue; const d = Math.sqrt(r.distanceSqToPoint(mid(f, P))) - (f.K?.floor ? 0.4 : 0); if (d < best) { best = d; z = cl(P.z, -3.6, 4.8); } }
    const k = (z - r.origin.z) / r.direction.z; aim.copy(r.origin).addScaledVector(r.direction, k); aim.x = cl(aim.x, -12.8, 12.8); aim.z = z; aim.y = cl(aim.y, land(aim.x, z) + R0 + 0.12, 10.6);
  }
  const over = (e, f) => cast(e).intersectSphere(new THREE.Sphere(mid(f, new V3()), f.rad * 1.15), P);
  /** 얼마나 쓸어 올려야 당긴 것으로 보는지(화면 점) */
  const SWIPE = () => max(56, innerHeight * 0.09), biteOn = () => state === 'nib' || state === 'in' || state === 'tug';
  function down(e) {
    finger = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: now, far: 0, big: null };
    if (biteOn()) return; if (state === 'bye') return tapped?.(); if (chat && now - chat.t > 3) { chat.stop = true; return quiet(); }
    if (state === 'idle' || state === 'come') { finger.big = state === 'idle' && !small.some((f) => !f.held && cast(e).distanceToPoint(mid(f, P)) < 1.1) ? [...large, whale].find((f) => (f !== whale || guests.whale.on) && over(e, f) && B.p.distanceTo(f.p) > 2) : null; if (!finger.big) { sfx.tap(0.7); place(e); lull = 0; } }
  }
  function move(e) {
    if (!finger) return; finger.x = e.clientX; finger.y = e.clientY; const dx = e.clientX - finger.x0, dy = e.clientY - finger.y0; finger.far = max(finger.far, hypot(dx, dy));
    if (biteOn()) { if (dy > 0) finger.y0 = e.clientY; const far = -dy > SWIPE(); if (state === 'tug') { if (far) pulled(); } else if (state === 'in') { if (far) hit.pre = true; } else if (far || hypot(dx, dy) > 110) early(); return; }
    if ((state === 'idle' || state === 'come') && (!finger.big || finger.far > 14)) { finger.big = null; place(e); lull = 0; }
  }
  function up() { const f = finger; finger = null; if (f && state === 'tug' && now - hit.t > 1.2) remind(); if (f?.big && f.far < 14 && state === 'idle') greet(f.big); }
  const refresh = () => { if (finger) { finger.x0 = finger.x; finger.y0 = finger.y; } };

  // ── 다가오기 → 톡톡 → 쑥
  const poke = (h) => { const k = (now - h.jab) / 0.42; return k > 0 && k < 1 ? sin(k * PI) : 0; };
  function lure(a, dt, t, g) {
    const h = hit, F = a.fit, jab = poke(h), K = a.K, away = h.shy > now ? 1.1 : 0; if (!h || h.f !== a) return; let d;
    if (K?.floor) { // 바닥 친구는 제자리에서 돌아보고, 방울이 그 앞으로 내려간다
      const face = h.side > 0 ? PI / 2 : -PI / 2, reach = K.mouth[2] * a.S * (a.kind === 'lobster' ? 1.35 : 1) + R0 * 0.8 + away * 0.6; a.still(dt, face, 1.6); if (a.kind === 'lobster' && state !== 'come') g.snap = 0.8; if (a.kind === 'conch') g.look = 0.7;
      const x = cl(a.p.x + h.side * reach, -12.9, 12.9); goal.set(x, max(land(x, a.p.z) + R0 + 0.2, a.p.y + K.mouth[1] * a.S + 0.3), a.p.z); h.near = B.p.distanceTo(goal) < 0.4 && abs(wrap(face - a.yaw)) < 0.6; a.o.set(h.side * 0.2 * jab, 0, 0); a.oSet = true;
    } else {
      goal.copy(anchor); const horse = a.kind === 'seahorse', reach = horse ? R0 + 0.42 * a.S : R0 * 0.82 + K.mouth[2] * a.S, face = h.side > 0 ? PI / 2 : -PI / 2; Q.set(anchor.x - h.side * (reach + away), anchor.y - (horse ? 0.72 * a.S : K.mouth[1] * a.S), anchor.z); d = Q.distanceTo(a.p);
      if (horse) { a.ease(Q.clone(), 2.4, dt); a.face = face; a.p.x += h.side * jab * 0.5 * dt; if (jab > 0.1) a.jab = max(a.jab, 0.5); }
      else { const go = K.go; if (d > 1.5 && !h.close) { g[go] = 1; a.steer(Q.clone(), K.v * 1.45, dt); } else { h.close = true; g[a.kind === 'clown' ? 'hover' : go] = 0.7; a.follow(Q.clone(), 2.8, dt, face, 3.4); a.o.set(h.side * 0.24 * jab, 0, 0); a.oSet = true; } }
      const slack = max(0, now - h.t - 5); h.near = d < 0.42 + slack * 0.12 && abs(wrap(face - a.yaw)) < 0.7 + slack * 0.12;
    }
    a.joy = max(a.joy, 0.5);
  }
  function notice(f) { hit = { f, side: f.K?.floor ? (sin(f.yaw) >= 0 ? 1 : -1) : f.p.x < B.p.x ? 1 : -1, t: now, near: false, jab: -9, shy: 0, left: 0, end: 0, late: false }; if (f.K?.floor && abs(f.p.x + hit.side * 2) > 12.6) hit.side *= -1; anchor.copy(B.p); if (!f.K?.floor) anchor.y = max(anchor.y, land(anchor.x, anchor.z) + 1); goal.copy(anchor); if (!finger) aim.copy(anchor); f.lure = lure; state = 'come'; lull = 0; refresh(); if (now - (notice.said ?? -99) > 30) { notice.said = now; say(TX.come); } }
  function leave(cool = 2) { const f = hit?.f; hit = null; B.slack = 1; B.u.glow.value = 0; ui.pull(null); if (f) { f.cool = now + cool; f.free(); } if (state !== 'off') state = 'idle'; aim.copy(B.p); still = 0; lull = 0; }
  function early() { if (hit.shy > now) return; hit.shy = now + 1.5; hit.next = now + 2.6; hit.left = max(1, hit.left); sfx.soft(); say(TX.early); refresh(); }
  function pulled() { const f = hit.f; hit = null; state = 'busy'; ui.pull(null); misses = 0; quiet(); f.lure = null; f.held = true; resolve?.(f); }
  const inside = () => state === 'in' || state === 'tug';
  const remind = () => { if (now - (remind.at ?? -99) < 3.5) return; remind.at = now; say(TX.swipe); };
  /** 친구가 방울 안으로 들어감. 헤엄치는 친구는 스스로 헤엄쳐 들어가고, 바닥 친구는 방울이 위에서 감싼다 */
  async function enter(f, side) {
    f.lure = null; f.held = true; f.dir = side; const floor = f.K?.floor, r = f.fit.r, s0 = f.S, s1 = f.S1 * f.fit.s, a = B.p.clone(), m0 = mid(f, new V3()), q = new V3(), c = a.clone(); if (floor) c.set(f.p.x, f.p.y + f.fit.y * s1, f.p.z); else c.y = max(c.y, land(c.x, c.z) + r * 0.96); goal.copy(c); sfx.wrap(); B.u.wob.value = 1.1;
    await tween(floor ? 0.8 : 1.05, (k) => { const e = ease(k); size(f, s0 + (s1 - s0) * e); B.p.lerpVectors(a, c, e); B.r = R0 + (r - R0) * ease(min(1, k * 1.3)); B.u.sq.value = -0.16 * sin(k * PI); if (!floor) { f.p.copy(q.lerpVectors(m0, B.p, e)); f.p.y -= f.fit.y * f.S; f.u = 1.7 * (1 - e * 0.7); } }); bubbles(B.p, 6, 0.06, 0.5); held = f;
  }
  /** 기다리다 도로 나감. 헤엄치는 친구는 가던 쪽으로 빠져나가고, 바닥 친구에게서는 방울이 위로 벗겨진다 */
  async function slip(f) {
    held = null; const floor = f.K?.floor, r = B.r, s0 = f.S, a = B.p.clone(), m0 = mid(f, new V3()), out = r + 0.9; B.u.glow.value = 0; sfx.swish(); bubbles(f.p, 8, 0.07, 0.3); goal.copy(a); if (floor) goal.y += 1.9;
    await tween(0.9, (k) => { const e = ease(k); B.r = r + (R0 - r) * e; B.p.lerpVectors(a, goal, e); size(f, s0 + (f.S1 - s0) * e); if (floor) f.p.y += (land(f.p.x, f.p.z) - f.p.y) * 0.1; else { f.p.set(m0.x + f.dir * out * e, m0.y - f.fit.y * f.S, m0.z); f.u = 2; } }); B.r = R0; f.free(); if (!floor) { f.burst = 1; f.u = 2.2; }
  }
  /** 한 마리가 방울에 들어올 때까지 */
  const bite = () => new Promise((r) => { resolve = r; aim.copy(goal); still = 0; lull = 0; hints = 0; moved = false; state = 'idle'; });

  function idle(dt) {
    still = speed < 1.1 ? still + dt : 0; lull += dt; if (moved && still > 0.45) { let best = null, bd = 1e9; for (const f of small) { if (f.cool > now || f.held) continue; const d = mid(f, P).distanceTo(B.p); if (d > f.fit.reach) continue; const s = d * (task.want.includes(f.who) ? 0.55 : task.kind === 'free' && met.has(f.who) ? 1.8 : 1); if (s < bd) { bd = s; best = f; } } if (best) return notice(best); const big = large.find((f) => (f.cool ?? 0) < now && f.p.distanceTo(B.p) < f.rad + 1.1); if (big && still > 0.9 && task.kind === 'free') return greet(big); }
    if (lull > (hints ? 22 : 11)) { lull = 0; hints++; say(task.say ?? TX.idle); if (task.say) ui.shake(); }
  }
  function biting(dt) {
    const h = hit; if (state === 'come') { if (!h.f.K?.floor && aim.distanceTo(anchor) > 1.5 || h.f.K?.floor && finger && finger.far > 130) return leave(0.8); if (h.near) { state = 'nib'; h.left = 2 + ((random() * 3) | 0); h.next = now + 0.7; refresh(); } else if (now - h.t > 16) { window.__why = `${h.f.who} at ${h.f.p.toArray().map((v) => v.toFixed(1))} bubble ${goal.toArray().map((v) => v.toFixed(1))}`; leave(4); }; return; }
    if (state === 'nib') {
      if (now < h.next || h.shy > now) return; if (h.left-- > 0) { h.jab = now; h.next = now + rnd(1.15, 1.9); B.u.wob.value = 0.8; sfx.nib(); bubbles(B.p, 3, 0.05, 0.4); if (h.left === 1 && now - (biting.said ?? -99) > 40) { biting.said = now; say(TX.wait); } return; }
      state = 'in'; refresh(); enter(h.f, h.side).then(() => { if (hit !== h) return; state = 'tug'; h.t = now; h.end = now + (misses > 1 ? 90 : 6 + misses * 2); B.slack = 0; B.u.wob.value = 1.2; sfx.tug(); say(TX.pull); refresh(); }); return;
    }
    if (state !== 'tug') return; if (h.pre && now - h.t > 0.35) return pulled(); if (now - h.t > 7 && now - (remind.at ?? -99) > 8) remind();
    if (now > h.end && !finger) { misses++; state = 'busy'; hit = null; B.slack = 1; ui.pull(null); h.f.cool = now + 6; (async () => { await slip(h.f); await say(misses === 2 ? TX.help : TX.late); if (misses === 2) life.perform('dolphin', 'dolphin', 'ring'); if (state === 'busy') { state = 'idle'; aim.copy(B.p); } })(); }
  }

  // ── 방울에 담아 올리기, 이름과 이야기, 놓아주기
  const hold = (f, t) => { f.p.copy(B.p); f.p.y -= f.fit.y * f.S; const w = f.dark ? f.dir * (f.kind === 'seahorse' ? 1.2 : 1.4) + 0.12 * sin(now * 0.7) : f.kind === 'seahorse' || f.K.floor ? 0.75 * sin(now * 0.55) : f.dir * (1.0 + 0.4 * sin(now * 0.6)); if (f.kind === 'seahorse') f.face = w; else f.yaw += wrap(w - f.yaw) * 0.06; }; let held = null;
  const size = (f, s) => { f.S = s; if (f.kind === 'seahorse') f.rig.root.scale.setScalar(s); };
  async function lift(f) {
    B.u.glow.value = 0; const r = f.fit.r; B.u.wob.value = 1.2;
    held = f; const c = B.p.clone(), top = stage(f.K?.floor ? f.p.x : cl(f.p.x * 0.75, -8, 8)); view.close(top, r); sfx.reel(); setTimeout(() => { if (held === f) sfx.reel(0.8); }, 1000); await tween(1.7, (k) => { k = ease(k); B.p.lerpVectors(c, top, k); B.u.sq.value = 0.1 * sin(k * PI); });
  }
  const stage = (x) => new V3(x, 5.7, 3.4);
  async function release(f, quick = false) {
    const live = !quick && store.room(f.who); await say(quick ? TX.gone : live ? TX.take : TX.many); if (!quick) { state = 'bye'; ui.tap(true); await Promise.race([new Promise((r) => (tapped = r)), wait(9)]); ui.tap(false); tapped = null; } if (live) return home(f);
    state = 'busy'; sfx.burst(); bubbles(B.p, 34, 0.12, B.r * 0.8); held = null; B.r = 0; ui.facts(null); if (!quick) say(TX.gone); f.cool = now + 26; const s0 = f.S; tween(0.8, (k) => size(f, s0 + (f.S1 - s0) * k));
    if (f.K?.floor) { let v = 0; const y0 = f.p.y, gy = land(f.p.x, f.p.z), T = (y0 - gy) / 1.9; tween(T, (k) => { f.p.y = y0 + (gy - y0) * k; f.yaw += 0.004; }).then(() => { sand(f.p, 9, 0.4, 0.8); sfx.sand(); f.free(); }); void v; } else { f.free(); f.burst = 1; f.u = 2.4; }
    await wait(1.3); view.home(); await wait(0.9); drop(f.p.x);
  }
  /** 방울째 내 수족관으로 떠감. 바다에는 같은 친구가 화면 밖에서 다시 나타난다 */
  async function home(f) {
    state = 'busy'; quiet(); ui.facts(null); B.line = false; sfx.swish(); bubbles(B.p, 10, 0.08, B.r * 0.7); const a = B.p.clone(), r = B.r, s0 = f.S, to = new V3(), first = !store.pets.length; { const q = ui.jar(), k = cast({ clientX: q.x, clientY: q.y }); to.copy(k.origin).addScaledVector(k.direction, a.distanceTo(k.origin) * 0.85); }
    await tween(1.7, (k) => { const e = ease(k), z = 1 - 0.88 * ease(cl((k - 0.25) / 0.75, 0, 1)); B.p.lerpVectors(a, to, e); B.p.y += 0.9 * sin(k * PI); B.r = r * z; size(f, s0 * z); B.u.sq.value = 0.12 * sin(k * 9); });
    held = null; B.r = 0; store.add(f.who, small.filter((q) => q.who === f.who).indexOf(f)); sfx.pop(); ui.jarred(store.pets.length); f.cool = now + 26; size(f, f.S1); const x = a.x > 0 ? -1 : 1; if (f.kind === 'seahorse') { f.p.set(x * 11, 4, -3); f.face = f.yaw = -x; } else { f.p.set(x * 12.2, 0, f.K.floor ? 2 : -3); f.p.y = f.K.floor ? land(f.p.x, f.p.z) : 4.5; f.yaw = -x * 1.4; } f.free();
    await wait(0.6); view.home(); if (first) { await tank.visit(); await wait(0.5); } else await wait(0.9); drop(0);
  }
  /** 바다에서 수족관 단추를 눌렀을 때 */
  async function goHome() { if (state !== 'idle') return; state = 'busy'; finger = null; await tank.visit(); aim.copy(B.p); goal.copy(aim); still = 0; lull = 0; moved = false; state = 'idle'; }
  /** 새 방울이 줄을 타고 내려옴 */
  function drop(x = 0) { x = cl(x * 0.5, -6, 6); B.p.set(x, 12.5, 2.5); aim.set(x, 5.6, 2.5); goal.copy(aim); B.r = R0; B.u.milk.value = 0; B.line = true; sfx.reel(0.6); }
  async function meet(f, ok) {
    if (ok === false) { await say(TX.name(f.who)); sfx.soft(); await say(TX.no); return release(f, true); }
    await say(ok ? `${TX.name(f.who)} ${TX.yes}` : `${TX.look} ${TX.name(f.who)}`); if (ok) sfx.chime(); await facts(f.who); met.add(f.who); ui.count(met.size);
  }
  async function facts(who, c) { ui.facts(BY[who].facts); for (const [i, s] of BY[who].facts.entries()) { if (c?.stop) break; ui.now(i); await say(s, true); await wait(0.25); } ui.now(-1); }
  /** 방울에 담기에는 큰 친구들. 이름을 말하고 제 동작을 보여 준다 */
  async function greet(f) {
    state = 'busy'; f.cool = now + 40; const w = f === whale; if (!w) { life.perform(f.id, f.kind, f.kind === 'dolphin' ? 'stand' : 'glide'); view.follow(f); } const c = (chat = { t: now, stop: false }); await say(`${TX.hello} ${TX.name(f.who)}`); if (!c.stop) await facts(f.who, c); if (!c.stop) await say(TX.big); chat = null; ui.facts(null); view.home(); await wait(0.6); aim.copy(B.p); lull = 0; still = 0; state = 'idle';
  }

  // ── 한 번의 낚시 여행: 마음대로 두 번 → 알쏭달쏭 한 번 → 그림자 한 번 → 두 친구 기억하기
  const fresh = (l) => { const n = l.filter((i) => !met.has(i)); return n.length ? n : l; };
  async function free(first) { task = { kind: 'free', want: [] }; ui.want(null); say(first ? TX.start : TX.next); const f = await bite(); await lift(f); await meet(f, null); await release(f); }
  async function clue() { const id = pick(fresh(SMALL.filter((i) => trip > 1 || !['lobster', 'snail'].includes(i)))); task = { kind: 'clue', want: [id], say: BY[id].clue }; ui.want([{ id, how: 'clue' }]); say(task.say); for (;;) { const f = await bite(), ok = f.who === id; await lift(f); await meet(f, ok); if (ok) ui.found(id); await (ok ? release(f) : 0); if (ok) return ui.want(null); say(task.say); } }
  async function two() {
    const ids = shuffle(fresh(SMALL)).slice(0, 2); while (ids.length < 2) ids.push(pick(SMALL.filter((i) => !ids.includes(i)))); task = { kind: 'two', want: [...ids], say: TX.peek }; ui.want(ids.map((id) => ({ id, how: 'photo' }))); state = 'busy'; await say(TX.two); await wait(2.4); ui.shut(); sfx.shell();
    while (task.want.length) { say(TX.peek); const f = await bite(), ok = task.want.includes(f.who); await lift(f); await meet(f, ok); if (!ok) continue; task.want = task.want.filter((i) => i !== f.who); ui.found(f.who); await release(f); if (task.want.length) { state = 'busy'; await say(TX.other); } } await say(TX.both); ui.want(null);
  }
  async function shadow() {
    task = { kind: 'shadow', want: [] }; state = 'busy'; ui.want(null); const list = shuffle(small.filter((f) => !f.held && (f.kind !== 'clown' || f.i === 0))), id = pick(fresh(list.map((f) => f.who))), f = list.find((q) => q.who === id), top = stage(0), r = f.fit.r, y = B.p.y, x = B.p.x; sfx.reel(); view.close(top, r, -0.45); await tween(1.1, (k) => { B.p.y = y + (15 - y) * ease(k); });
    f.lure = null; f.held = true; f.dir = random() < 0.5 ? 1 : -1; f.dark = true; const sh = f.rig.mesh.material.userData.shade; sh.value = 1; size(f, f.S1 * f.fit.s); held = f; B.r = r; B.u.milk.value = 0.96; f.yaw = f.dir; await wait(0.5); sfx.reel(); await tween(1.7, (k) => { k = ease(k); B.p.set(x + (top.x - x) * k, 15 + (top.y - 15) * k, top.z); });
    const like = ['clown', 'tang', 'parrot'], wrong = shuffle(SMALL.filter((i) => i !== id)).filter((i, n, l) => !like.includes(i) || (!like.includes(id) && !l.slice(0, n).some((q) => like.includes(q)))).slice(0, 2); // 윤곽이 비슷한 세 친구는 함께 내지 않는다
    const p = ui.choose(shuffle([id, ...wrong]), id, () => { sfx.soft(); B.u.wob.value = 0.8; say(TX.again); }); say(TX.shadow); await p; view.close(top, r); sfx.wrap(); quiet(); tween(0.9, (k) => { sh.value = 1 - k; B.u.milk.value = 0.96 * (1 - k); if (k > 0.45) f.dark = false; }); await say(TX.right); sfx.chime(); await say(TX.name(f.who)); await facts(f.who); met.add(f.who); ui.count(met.size); await release(f);
  }
  async function finish() {
    state = 'busy'; ui.want(null); view.home(); const y = B.p.y; tween(1.2, (k) => (B.p.y = y + (15 - y) * k)).then(() => (B.r = 0)); sfx.chime(); life.perform('dolphin', 'dolphin', 'loop'); life.perform('nemo', 'clown', 'chase'); life.perform('tropic', 'tropic', 'dance'); guests.whale.go(); await say(TX.end); await wait(3); await say(`${TX.whale} ${TX.name('whale')}`); await facts('whale'); ui.facts(null); await wait(0.4); await say(TX.home); await tank.visit(); await wait(0.5);
  }
  /** 여는 시범: 손이 진짜 방울을 끌고 다니며 보여 준다 */
  async function show() {
    let y = 0, swept = false; const back = state; state = 'guide'; const f = small.filter((q) => q.kind === 'clown').sort((a, b) => abs(a.p.x) - abs(b.p.x))[0], at = () => ui.at(B.p, cam); if (B.r < 0.1) drop(0);
    await guide([{ say: TX.guide[0], at }, { say: TX.guide[1], at, run: (k) => { k = ease(min(1, k * 1.2)); mid(f, P); P.x += (P.x > 0 ? -1.6 : 1.6); goal.set(0, 5.6, 2.5).lerp(P, k); } }, { say: TX.guide[2], at, start: () => { const side = f.p.x < B.p.x ? 1 : -1; hit = { f, side, t: now, jab: -9, shy: 0 }; anchor.copy(goal); f.lure = lure; }, beat: () => { if (hit) hit.jab = now; B.u.wob.value = 1; sfx.nib(); } }, { say: TX.guide[3], at: () => ui.at(D.copy(B.p).add(P.set(B.r * 0.6, -B.r * 0.55, 0)), cam), start: () => { const h = hit; hit = null; y = goal.y; if (mid(f, P).distanceTo(B.p) < 3) enter(f, h.side).then(() => (y = goal.y)); else f.free(); }, run: (k) => { if (k > 0.5) { goal.y = y + 2 * ease(min(1, (k - 0.5) * 2.6)); if (!swept) { swept = true; sfx.reel(0.8); } } }, up: true }]);
    hit = null; f.lure = null; f.cool = now + 4; state = 'busy'; if (f.held) { await wait(held ? 0.3 : 1.1); await slip(f); } else f.free(); B.u.glow.value = 0; aim.copy(B.p); goal.copy(aim); lull = 0; still = 0; state = back;
  }
  /** 하루 놀이가 끝나면 수족관으로 돌아가 친구들과 함께 잠든다. 데려온 친구가 없으면 바다에서 */
  async function bed() { state = 'busy'; finger = null; quiet(); ui.want(null); ui.facts(null); ui.shut(); if (store.pets.length) await tank.visit(); else await bedtime({ text: TX.bed, nap: () => {}, heads: () => [] }); await new Promise(() => {}); }
  const rest = () => tired() && bed();
  async function start() { ui.help(() => { if (state === 'idle') show(); }); ui.home(goHome, store.pets.length); if (store.pets.length) { await tank.visit(); await wait(0.4); } await rest(); drop(0); await show(); for (;;) { trip++; met = new Set(); ui.count(0); if (B.r < 0.1) drop(0); await free(true); await rest(); await free(); await rest(); await clue(); await rest(); await shadow(); await rest(); await two(); await rest(); await finish(); await rest(); } }

  return { end: (late) => { if (state === 'idle' && late >= 30) bed(); }, B, small, down, move, up, start, bye: () => tapped?.(), get state() { return state; }, get task() { return task; }, get hit() { return hit; }, get met() { return met; }, get trip() { return trip; }, free, clue, two, shadow, finish, drop,
    update(dt, t, W, H) {
      now += dt; for (let i = timers.length - 1; i >= 0; i--) { const q = timers[i]; q.fn?.(min(1, (now - q.at) / max(1e-3, q.end - q.at))); if (now >= q.end) { timers.splice(i, 1); q.r(); } }
      if (state === 'idle') idle(dt); else if (hit && state !== 'guide') biting(dt);
      if (state === 'idle') { goal.copy(aim); goal.x += 0.1 * sin(t * 0.9); goal.y += 0.12 * sin(t * 1.3); }
      if (['idle', 'come', 'nib', 'tug', 'guide'].includes(state) || (state === 'busy' && !held && B.r === R0 && !timers.some((q) => q.fn))) { P.copy(goal); if (state === 'tug') { const up = finger ? cl((finger.y0 - finger.y) / SWIPE(), 0, 1) : 0; P.y = max(P.y - (hit.f.K?.floor ? 0 : 0.55), land(P.x, P.z) + B.r * 0.94) + up * 1.1; P.x += 0.07 * sin(now * 23); B.u.glow.value = 0.6 + 0.4 * sin(now * 7); B.u.wob.value = max(min(B.u.wob.value, 0.5), 0.2); B.u.sq.value += (0.07 + 0.05 * sin(now * 6) - B.u.sq.value) * min(1, 8 * dt); } else B.u.sq.value *= exp(-6 * dt); D.copy(B.p); B.p.lerp(P, 1 - exp(-(state === 'tug' ? 9 : finger ? 9 : 4) * dt)); speed = D.distanceTo(B.p) / max(dt, 1e-3); }
      const near2 = inside() || (state === 'guide' && held); if (biteOn() || state === 'come' || (state === 'guide' && (hit || held))) { EYE.copy(hit?.f.p ?? B.p).lerp(goal, 0.55); EYE.y = max(EYE.y, near2 ? 2.6 : 3.1); view.lean(EYE, near2 ? 12.5 : 15.5); } else if (state === 'idle') view.lean(null);
      if (held) hold(held, t); B.update(dt); if (state === 'tug') { const q = ui.at(B.p, cam); D.copy(B.p).y += B.r; ui.pull(q, q.y - ui.at(D, cam).y); } if (state === 'bye') ui.tapAt(ui.at(B.p, cam));
      // 방울 앞을 가리는 해초를 걷어 냄
      focus.shy = !!held || !!chat || task.kind === 'shadow'; const near = hit && state !== 'idle' ? { p: Q.copy(B.p).lerp(hit.f.p, 0.45), r: 2.3 } : null, fw = view.eye ?? near ?? (B.r > 0.1 ? { p: B.p, r: B.r * 1.25 } : null); focus.value.w += ((fw ? fw.r : 0) - focus.value.w) * (1 - exp(-4 * dt)); if (focus.value.w < 0.05) focus.value.w = 0; if (fw) { focusLen.value = fw.r + 0.4; focus.value.set(fw.p.x, fw.p.y, fw.p.z, focus.value.w); }
    } };
}
