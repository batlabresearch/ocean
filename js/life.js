// 바다동물의 하루: 헤엄쳐 다니고, 집에 들르고, 종류마다 다섯 동작을 번갈아 한다. 시간의 절반쯤은 자기 집 곁에서 보낸다.
import * as THREE from 'three';
import { swell, bubbles, sand, focus } from './water.js';
import { land, slope, SOLID, SOFT } from './seabed.js';
import * as A from './animals.js';
import { Eyes } from './rig.js';
import { MOVES } from './config.js';
const { sin, cos, PI, min, max, abs, hypot, atan2, asin, exp, random } = Math, TAU = 2 * PI, V3 = THREE.Vector3;
const rnd = (a, b) => a + random() * (b - a), cl = (x, a = 0, b = 1) => min(b, max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), wrap = (x) => atan2(sin(x), cos(x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, env = (k, a = 0.18, b = 0.82) => ss(0, a, k) * (1 - ss(b, 1, k));
export const crew = [], hear = { f() {} };

/** go 평소 이동 동작, v 빠르기, turn 도는 한계, rad 몸 반지름, y 다니는 높이, clear 바닥에 닿을 때 몸 높이, drift 너울에 밀리는 정도 */
export const KIND = {
  clown: { go: 'swim', v: 1.2, turn: 2.6, acc: 2.4, rad: 0.5, y: [1.5, 7.2], drift: 0.17, pitch: 0.55, mouth: [0, -0.06, 0.48] },
  tropic: { go: 'cruise', v: 1.35, turn: 2.2, acc: 2, rad: 0.55, y: [1.7, 8.2], drift: 0.14, pitch: 0.5, mouth: [0, -0.06, 0.5] },
  dolphin: { go: 'swim', v: 2.5, turn: 1.05, acc: 1.1, rad: 1.1, y: [3.4, 9.4], drift: 0.06, pitch: 0.5, mouth: [0, -0.15, 1.95] },
  seaturtle: { go: 'flap', v: 1.1, turn: 0.85, acc: 1, rad: 1.05, y: [2.2, 7.6], clear: 0.17, drift: 0.1, pitch: 0.45, mouth: [0, 0, 1.36] },
  softshell: { go: 'paddle', v: 1, turn: 1.5, acc: 1.6, rad: 0.8, y: [1.8, 5.8], clear: 0.2, drift: 0.1, pitch: 0.5, mouth: [0, 0.09, 1.3] },
  conch: { go: 'crawl', v: 0.34, turn: 0.7, acc: 1.5, rad: 0.5, floor: 1, drift: 0, mouth: [0, 0.2, 0.66] },
  lobster: { go: 'walk', v: 0.62, turn: 1.2, acc: 3, rad: 0.8, floor: 1, drift: 0, mouth: [0, 0.18, 0.78] },
};
/** 동작마다: d 길이(초), at 하는 곳, down 바닥에서, all 식구가 함께, high 필요한 높이 */
const SPEC = {
  clown: { nestle: { d: [5, 7.5], at: 'nest' }, dart: { d: [4.3, 5.7] }, hover: { d: [4, 6.5] }, chase: { d: [6.5, 8.5], all: 1 } },
  tropic: { peck: { d: [4.5, 7], at: 'peck' }, school: { d: [8, 10], all: 1 }, flash: { d: [3.6, 4.6] }, dance: { d: [5, 6] } },
  dolphin: { spin: { d: [2.8, 3.2] }, loop: { d: [2.7, 3], high: [3.4, 6.6] }, ring: { d: [5, 5.8] }, stand: { d: [6, 7.5], high: [3.2, 6.5] } },
  seaturtle: { glide: { d: [6, 8], high: [4, 8] }, crawl: { d: [6, 8], down: 1 }, graze: { d: [6, 8], down: 1 }, scratch: { d: [4.5, 6], down: 1 } },
  softshell: { peek: { d: [6, 7.5], down: 1 }, bury: { d: [8, 9.5], down: 1 }, walk: { d: [6, 8], down: 1 }, tuck: { d: [4.5, 6], down: 1 } },
  conch: { look: { d: [5, 7] }, hide: { d: [4.5, 6] }, twist: { d: [4, 5] }, leap: { d: [4.2, 4.8] } },
  lobster: { snap: { d: [3.5, 5] }, flip: { d: [3.4, 3.8] }, groom: { d: [5, 7] }, dig: { d: [5, 6.5] } },
};
export const KEYS = [...new Set(Object.values(MOVES).flatMap((m) => m.list.map((q) => q[0])))].concat('rest');
const BOX = { x: 12.6, z0: -4.2, z1: 5 }, D = new V3(), Q = new V3(), U = new V3(), N = new V3(), Y = new V3(0, 1, 0), E = new THREE.Euler(0, 0, 0, 'YXZ'), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const blocked = (x, y, z, r) => SOLID.some((s) => y < s[3] + r * 0.5 && hypot(x - s[0], z - s[1]) < s[2] + r);
const bushy = (x, z, r) => SOFT.some((s) => hypot(x - s[0], z - s[1]) < s[2] + r);
const rings = [], eye = new V3();

class Critter {
  constructor(id, kind, rig, S, home, i) {
    Object.assign(this, { id, kind, rig, S, home, i, lead: i === 0, K: KIND[kind], seed: random() * 20, p: home.seats[i].clone(), T: new V3(), yaw: rnd(-0.6, 0.6), pitch: 0, roll: 0, u: 0, sp: 0, yr: 0, g: 0, f: new V3(), o: new V3(), fSet: 0, w: Object.fromEntries(KEYS.map((k) => [k, 0])), m: null, ready: true, at: 0, dur: 1, k: 1, bag: [], ph: random() * 6, pf: random() * 6, head: { x: 0, y: 0 }, hx: 0, hy: 0, look: { x: 0, y: 0 }, lx: 0, ly: 0, lookT: 0, lid: 0, blink: rnd(1, 4), joy: 0, gulp: 0, gulpT: rnd(2, 6), jab: 0, wave: 0, scare: 0, burst: 0, curl: 0, hopk: 0, crouch: 0, sink: 0, homeT: 0, allT: 0.01, air: rnd(1, 5), force: 0, seat: home.seats[i].clone() });
    this.rad = this.K.rad * S; this.clear = (this.K.clear || 0) * S; if (this.K.clear) this.seat.y += this.clear; if (this.K.floor) this.p.y = land(this.p.x, this.p.z); else this.p.y = max(this.p.y, 2); this.S0 = S; this.next(); this.at = rnd(0, 3);
  }
  get visible() { return true; }
  /** 다음 할 일: 이동 → 동작 → 이동 → 동작 … 동작 네 가지는 골고루 돌아가며 */
  next() {
    this.force = 0; this.grp = null; const go = this.K.go; if (this.m !== go) return this.begin(go);
    if (!this.bag.length) this.bag = Object.keys(SPEC[this.kind]).sort(() => random() - 0.5); let m = this.bag.pop(); const sp = SPEC[this.kind][m];
    if (sp.all) { const mates = crew.filter((a) => a.id === this.id && a !== this); if (!this.lead || mates.some((a) => a.force)) { if (!this.bag.length) this.bag = Object.keys(SPEC[this.kind]).filter((q) => q !== m); m = this.bag.pop(); } else return this.gather(m, mates); } this.begin(m);
  }
  gather(m, mates, force = 0) { const [a, b] = SPEC[this.kind][m].d, grp = { t: 0, c: this.home.home.c.clone().add(U.set(rnd(-0.6, 0.6), 1.1, 0.9)), dir: random() < 0.5 ? 1 : -1, dur: rnd(a, b) }; [this, ...mates].forEach((q) => { q.begin(m, force); q.grp = grp; q.dur = grp.dur; }); }
  begin(m, force = 0) {
    this.m = m; this.at = 0; this.ready = true; this.force = force; this.n = -1; this.wait = 0; const s = SPEC[this.kind][m], K = this.K; if (!s) { this.dur = force ? 7.5 : rnd(7, 11); this.dest(force); return; }
    this.dur = rnd(...s.d); this.k = 0; this.side = random() < 0.5 ? 1 : -1; this.from = this.p.clone();
    if (s.at === 'nest') { this.T.copy(this.home.nest).add(U.set([0, -0.75, 0.75][this.i], [0.05, 0.12, 0.1][this.i], [0.45, 0, -0.05][this.i])); this.ready = false; }
    else if (s.at === 'peck') { const l = this.home.peck; this.pk = l[(this.i * 2 + Math.floor(random() * 2)) % l.length]; this.T.copy(this.pk.p).addScaledVector(this.pk.n, 0.66 * this.S); this.ready = false; }
    else if (s.down) { this.spot(); this.ready = false; }
    else if (m === 'loop') { this.T.set(this.p.x + (abs(this.p.x) > 6 ? -Math.sign(this.p.x) : Math.sign(sin(this.yaw)) || 1) * 4, cl(this.p.y, 3.8, 6.2), cl(this.p.z, -1, 1.6)); this.ready = false; }
    else if (s.high && (this.p.y < s.high[0] || this.p.y > s.high[1])) { this.T.copy(this.p); this.T.y = cl(this.p.y, s.high[0] + 0.5, s.high[1] - 0.5); this.T.x = cl(this.p.x + sin(this.yaw) * 2.5, -9, 9); this.T.z = cl(this.p.z + cos(this.yaw) * 2, 0, 4); this.ready = false; }
  }
  dest(near) { const K = this.K, h = this.home.home, at = near || this.homeT / this.allT < 0.5 || random() < 0.15; for (let i = 0; i < 24; i++) {
      if (K.floor) { const r = at ? 2.8 : 6, a = random() * TAU, d = r * Math.sqrt(rnd(0.15, 1)); this.T.set(cl(h.c.x + cos(a) * d * 1.2, -12, 12), 0, cl(h.c.z + sin(a) * d * 0.7, -1, 5.2)); this.T.y = land(this.T.x, this.T.z); }
      else if (at) { const a = random() * TAU, d = h.r * Math.sqrt(random()); this.T.set(h.c.x + cos(a) * d, cl(h.c.y + rnd(-0.8, 2.2), ...K.y), cl(h.c.z + sin(a) * d * 0.6 + 0.4, BOX.z0, this.kind === 'dolphin' ? 2.2 : BOX.z1)); }
      else this.T.set(rnd(-BOX.x, BOX.x), rnd(...K.y), rnd(BOX.z0 + 2, this.kind === 'dolphin' ? 2.2 : BOX.z1)); this.T.x = cl(this.T.x, -BOX.x, BOX.x); if (!blocked(this.T.x, this.T.y, this.T.z, this.rad + 0.2) && !(K.floor && i < 16 && bushy(this.T.x, this.T.z, this.rad * 0.7)) && this.T.distanceTo(this.p) > (K.floor ? 0.8 : 2) + (this.kind === 'dolphin' ? 2.5 : 0)) return; } }
  /** 내려앉을 모래 자리 */
  spot() { const h = this.home.seats[this.i]; for (let i = 0; i < 40; i++) { const far = this.p.distanceTo(h) < 7 || this.force, c = far ? h : this.p, a = random() * TAU, d = rnd(0.3, 1.2 + i * 0.09), x = cl(c.x + cos(a) * d * 1.3, -12.4, 12.4), z = cl(c.z + sin(a) * d, 0, 5); if (blocked(x, land(x, z), z, this.rad + 0.1) || (i < 34 && bushy(x, z, this.rad)) || crew.some((q) => q !== this && hypot(q.p.x - x, q.p.z - z) < q.rad + this.rad + 0.3 && q.p.y < 2)) continue; this.T.set(x, land(x, z) + this.clear, z); return; } this.T.copy(this.seat); }
  /** 낚시가 끝나 다시 제 갈 길로 */
  free() { this.held = false; this.lure = null; this.m = null; this.force = 0; this.next(); }
  mouth(out) { return out.set(...this.K.mouth).multiplyScalar(this.S).applyQuaternion(this.rig.root.quaternion).add(this.rig.root.position); }

  /** 목표로 몸을 돌려 나아감. 바위와 산호는 옆이나 위로 비켜 감 */
  steer(T, v, dt, stop = true) {
    const K = this.K, fl = K.floor || this.walking; D.copy(T).sub(this.p); if (fl) D.y = 0; const d = D.length(); let want = stop ? v * min(1, d / (v * 0.8 + 0.15)) : v; if (d > 1e-3) D.divideScalar(d);
    for (const s of SOLID) { const dx = this.p.x - s[0], dz = this.p.z - s[1], R = s[2] + this.rad, e = hypot(dx, dz) || 1; if (e > R + 1.5 || this.p.y > s[3] + this.rad * 0.8 || (d < 2.6 && hypot(T.x - s[0], T.z - s[1]) < R + 0.9)) continue; if (D.x * dx + D.z * dz > 0 && e > R) continue; const k = cl(1 - (e - R) / 1.5), sd = D.x * dz - D.z * dx > 0 ? 1 : -1; D.x += k * ((dx / e) * 0.8 + sd * (dz / e) * 1.3); D.z += k * ((dz / e) * 0.8 - sd * (dx / e) * 1.3); if (!fl) D.y += k * 0.6; } D.normalize();
    const dy = wrap(atan2(D.x, D.z) - this.yaw); want *= 0.3 + 0.7 * max(0, cos(dy)); this.yr = damp(this.yr, cl(dy * 2.4, -K.turn, K.turn), 4, dt); this.yaw += this.yr * dt; this.pitch = damp(this.pitch, fl ? 0 : cl(asin(cl(D.y, -1, 1)), -K.pitch, K.pitch), 2, dt); this.u = damp(this.u, want, K.acc, dt); this.push(this.u * dt); return d;
  }
  push(s) { const c = cos(this.pitch); this.p.x += sin(this.yaw) * c * s; this.p.z += cos(this.yaw) * c * s; if (!this.K.floor) this.p.y += sin(this.pitch) * s; }
  /** 정해진 길을 따라감. face 를 주면 그쪽을 바라봄 */
  follow(T, rate, dt, face = null, turn = 5) { U.copy(T).sub(this.p).multiplyScalar(1 - exp(-rate * dt)); const top = this.K.v * 3.6 * dt; if (U.length() > top) U.setLength(top); this.vel ??= new V3(); this.vel.lerp(U.divideScalar(max(dt, 1e-3)), 1 - exp(-7 * dt)); U.copy(this.vel); this.p.addScaledVector(U, dt); const sp = U.length(); this.u = damp(this.u, sp, 6, dt); const want = face ?? (sp > 0.12 ? atan2(U.x, U.z) : this.yaw); this.yr = damp(this.yr, cl(wrap(want - this.yaw) * 4, -turn, turn), 8, dt); this.yaw += this.yr * dt; this.pitch = damp(this.pitch, face == null && sp > 0.12 ? cl(asin(cl(U.y / sp, -1, 1)), -0.6, 0.6) : 0, 3, dt); }
  /** 제자리: 바라보는 쪽만 천천히 바꿈 */
  still(dt, face = null, k = 1.2) { this.u = damp(this.u, 0, 2.6, dt); this.yr = damp(this.yr, face == null ? 0 : cl(wrap(face - this.yaw) * 1.8, -k, k), 4, dt); this.yaw += this.yr * dt; this.pitch = damp(this.pitch, 0, 2, dt); this.push(this.u * dt); }
  turn(x, y, z) { this.f.set(x, y, z); this.fSet = 2; }
  every(sec, fn) { const n = Math.floor(this.at / sec); if (n !== this.n) { this.n = n; fn(n); } }

  step(dt, t, S) {
    const K = this.K, st = S.status, mode = this.force ? 'act' : st === 'idle' ? 'rest' : st === 'error' ? 'sad' : st === 'need' && this.lead ? 'wave' : 'act', goal = {}; this.walking = false; this.fSet = max(0, this.fSet - 1);
    let wave = 0, scare = 0, joy = st === 'done' ? 0.75 : 0, lid = 0, curl = 0, burst = 0, hop = 0, cr = 0, jab = 0, shine = 0; this.allT += dt; if (hypot(this.p.x - this.home.home.c.x, this.p.z - this.home.home.c.z) < this.home.home.r + 1.2) this.homeT += dt; if (this.allT > 90) { this.allT *= 0.5; this.homeT *= 0.5; }
    if (this.held) { goal[{ conch: 'look', lobster: 'snap', clown: 'hover' }[this.kind] || K.go] = 0.7; this.m = K.go; this.g = 0; this.u = damp(this.u, 0.5, 3, dt); this.yr = 0; this.pitch = damp(this.pitch, 0, 3, dt); joy = 0.7; }
    else if (this.lure) { this.m = K.go; this.force = 1; this.grp = null; this.lure(this, dt, t, goal); }
    else if (mode !== 'act') {
      if (this.mode !== mode) { this.mode = mode; this.there = false; this.m = null; this.k = mode === 'sad' ? 0.3 : 1; this.wait = 0; } Q.copy(this.seat); if (mode === 'wave') Q.add(U.set(0.15, K.floor || K.clear ? 0 : 0.5, 0.9)); if (K.floor) Q.y = land(Q.x, Q.z); else if (K.clear) Q.y = land(Q.x, Q.z) + this.clear; const d = hypot(Q.x - this.p.x, Q.z - this.p.z) + (K.floor ? 0 : abs(Q.y - this.p.y)); this.wait += dt;
      if (!this.there && (d < 0.45 || this.wait > 22)) this.there = true; if (this.there && d > 1.4) { this.there = false; this.wait = 0; }
      if (!this.there) { goal[K.go] = 1; this.steer(Q, K.v * (mode === 'act' ? 1 : 1.15), dt); } else { this.follow(Q, 1.1, dt, mode === 'rest' ? [0.5, -0.55, 0.35][this.i] : 0, 1.2); if (mode === 'rest') { goal.rest = 1; lid = 0.93 + 0.05 * sin(t * 0.8 + this.seed); } else if (mode === 'wave') { wave = 1; goal[{ clown: 'hover', tropic: 'hover', dolphin: 'ring' }[this.kind] || 'none'] = this.kind === 'dolphin' ? 0 : 0.6; if (this.kind === 'dolphin') { goal.stand = 0.8; this.turn(-1.0 * ss(0, 1.2, this.wait), 0, 0); } if ((this.air -= dt) < 0) { this.air = 2.4; bubbles(this.mouth(U), 3, 0.07 * this.S, 0.05); hear.f('call', this, 1); } } else { lid = 0.36; this.hx = 0.3 * sin(t * 4.6); if (this.kind === 'conch') scare = 0.85; else if (this.kind === 'softshell') goal.tuck = 1; else goal.rest = 0.5; } }
    } else {
      if (this.mode && this.mode !== 'act') { this.mode = 'act'; if (!this.force) this.next(); } this.mode = 'act'; const sp = SPEC[this.kind][this.m], run = RUN[this.kind][this.m];
      if (!this.ready) { // 동작을 할 자리로 먼저 감
        goal[K.go] = 1; this.wait += dt; const d = this.steer(this.T, K.v * (this.force ? 2.5 : 1), dt), lo = sp.at === 'peck' ? 0.95 : sp.at === 'nest' ? 0.7 : sp.high ? 1.1 : 0.5; if (d < lo || this.wait > 11) { if (this.wait > 11 && d > 2.2) { this.m = 'x'; this.next(); } else { this.ready = true; this.from = this.p.clone(); } } }
      else if (!sp) { goal[this.m] = 1; this.at += dt; const d = this.steer(this.T, K.v * (this.force ? 1.1 : 1), dt, !this.force); if (this.force) { if (d < 1.2) this.dest(1); if (this.at > this.dur) this.next(); } else if (d < (this.kind === 'dolphin' ? 1.4 : 0.7) || this.at > (K.floor ? 14 : 13)) this.next(); }
      else { this.at += dt; this.k = min(1, this.at / this.dur); goal[this.m] = 1; if (this.grp && this.lead) this.grp.t += dt; const r = run(this, dt, t, this.k) || {}; ({ curl = 0, burst = 0, hop = 0, cr = 0, jab = 0, shine = 0, joy = joy } = { joy, ...r }); if (r.goal) Object.assign(goal, r.goal); if (this.k >= 1) this.next(); }
    }
    // 서로 부딪히지 않게 살짝 비켜 줌
    if (!this.grp && !this.held) for (const a of crew) if (a !== this && !a.held) { U.copy(this.p).sub(a.p); if (K.floor && a.K.floor) U.y = 0; const d = U.length() || 1, R = (this.rad + a.rad) * 0.95; if (d < R) { const k = ((R - d) / d) * min(1, 3.2 * dt) * (this.force ? 0.15 : a.force ? 1.5 : (a.rad / (a.rad + this.rad)) * 1.6); this.p.x += U.x * k; this.p.z += U.z * k; if (!K.floor && !this.walking) this.p.y += U.y * k; } }
    // 카메라가 다른 친구를 비추는 동안에는 그 사이를 가로막지 않게 옆으로 비켜 줌
    if (focus.shy && !this.held && !this.force && !K.floor) { const F = focus.value; Q.set(F.x, F.y, F.z); U.copy(eye).sub(Q); const L = U.length(); U.divideScalar(L); D.copy(this.p).sub(Q); const s = D.dot(U); if (s > (this.kind === 'dolphin' ? -5 : -F.w * 0.8) && s < L + 1.5) { D.addScaledVector(U, -s); const r = D.length() || 0.1, R = this.rad + F.w * 0.9 + (this.kind === 'dolphin' ? 1.4 : 0); if (r < R) { D.multiplyScalar(((R - r) / r) * min(1, 2.6 * dt)); this.p.x += D.x || 0.01; if (!this.walking) this.p.y += max(D.y, 0); } } }
    // 바닥·수면·바위
    const gy = land(this.p.x, this.p.z); if (!this.held) { this.p.x = cl(this.p.x, -13.4, 13.4); this.p.z = cl(this.p.z, -5.5, this.kind === 'dolphin' ? 3 : 5.8); if (this.m !== 'peck' && this.m !== 'nestle') for (const s of SOLID) { if (this.p.y > s[3] + this.rad * 0.4) continue; const dx = this.p.x - s[0], dz = this.p.z - s[1], d = hypot(dx, dz) || 1, R = s[2] + this.rad * 0.8; if (d < R) { const k = ((R - d) / d) * min(1, 3 * dt); this.p.x += dx * k; this.p.z += dz * k; } }
    if (K.floor) { this.p.y = gy; this.g = 1; } else { const lo = gy + (K.clear ? this.clear : this.rad * 0.75); if (this.walking) this.p.y = damp(this.p.y, lo, 3, dt); this.p.y = cl(this.p.y, lo, 11.4); this.g = K.clear ? 1 - ss(0.04, 0.55, this.p.y - lo) : 0; } }
    for (const k of KEYS) this.w[k] = damp(this.w[k], goal[k] || 0, 4.4, dt);
    this.wave = damp(this.wave, wave, 4, dt); this.scare = damp(this.scare, scare, 4, dt); this.joy = damp(this.joy, joy, 5, dt); this.curl = damp(this.curl, curl, 12, dt); this.burst = damp(this.burst, burst, 14, dt); this.jab = damp(this.jab, jab, 26, dt); this.hopk = hop; this.crouch = damp(this.crouch, cr, 16, dt); this.rig.mesh.material.userData.shine.value = damp(this.rig.mesh.material.userData.shine.value, shine, 12, dt);
    if (!this.fSet) { this.f.x = damp(wrap(this.f.x), 0, 4, dt); this.f.y = damp(wrap(this.f.y), 0, 4, dt); this.f.z = damp(wrap(this.f.z), 0, 4, dt); if (!this.oSet) this.o.multiplyScalar(exp(-5 * dt)); } this.oSet = false;
    // 눈 깜박임, 눈길, 숨쉬기
    if ((this.blink -= dt) < -0.14) this.blink = rnd(1.8, 5.5); if (this.blink < 0) lid = max(lid, sin((-this.blink / 0.14) * PI)); this.lid = damp(this.lid, lid, 24, dt); if ((this.lookT -= dt) < 0) { this.lookT = rnd(0.7, 2.8); this.lx = rnd(-0.32, 0.32); this.ly = rnd(-0.16, 0.2); if (mode !== 'sad') { this.hx = rnd(-0.28, 0.28); this.hy = rnd(-0.12, 0.12); } } this.look.x = damp(this.look.x, this.lx, 16, dt); this.look.y = damp(this.look.y, this.ly, 16, dt); this.head.x = damp(this.head.x, this.hx * (this.u < 0.8 ? 1 : 0.4), 3.4, dt); this.head.y = damp(this.head.y, this.hy, 3, dt);
    if ((this.gulpT -= dt) < -0.45) { this.gulpT = rnd(3, 9); if (random() < 0.6 && mode !== 'rest') bubbles(this.mouth(U), 1 + Math.floor(random() * 3), 0.05 * this.S, 0.03); } this.gulp = damp(this.gulp, this.gulpT < 0 || this.say > 0 ? 1 : 0, 14, dt); this.say = max(0, (this.say || 0) - dt);
    this.sp = abs(this.u) / this.S; this.roll = damp(this.roll, cl(-this.yr * 0.38, -0.6, 0.6) * (1 - this.g), 4, dt); A.POSE[this.kind](this, dt, t);
    const R = this.rig.root; swell(this.p, U).multiplyScalar(this.held ? 0 : K.drift * (1 - this.g)); R.position.copy(this.p).add(this.o).add(U); R.position.y -= this.sink * this.S; E.set(-this.pitch + this.f.x + 0.03 * sin(t * 0.9 + this.seed) * (1 - this.g), this.yaw + this.f.y, this.roll + this.f.z + 0.04 * sin(t * 0.7 + this.seed * 2) * (1 - this.g)); q1.setFromEuler(E); if (this.g > 0) { slope(this.p.x, this.p.z, N); q2.setFromUnitVectors(Y, N); q1.premultiply(U.set(0, 0, 0) && q2.slerp(new THREE.Quaternion(), 1 - this.g)); } R.quaternion.copy(q1); R.scale.setScalar(this.S);
  }
}

const puff = (a, x, z, n = 3, s = 0.28, push = 0.5) => { const c = cos(a.yaw), i = sin(a.yaw); Q.set(a.p.x + (c * x + i * z) * a.S, 0, a.p.z + (-i * x + c * z) * a.S); Q.y = land(Q.x, Q.z); sand(Q, n, s * a.S, push); };
const hopPath = (u, a, b) => { const x = cl((u - a) / (b - a)); return x > 0 && x < 1 ? 4 * x * (1 - x) : 0; };
/** 동작 하나하나가 몸을 어디로 어떻게 옮기는지. 몸짓(관절)은 animals.js 의 자세 함수가 맡는다 */
const RUN = {
  clown: {
    nestle(a, dt) { const s = a.i * 2.1; Q.set(a.T.x + 0.42 * sin(a.at * 1.25 + s), a.T.y + 0.1 * sin(a.at * 2.3 + s) - 0.12 * env(a.k), a.T.z + 0.26 * sin(a.at * 1.8 + s)); a.follow(Q, 2.6, dt, 0.9 * sin(a.at * 0.8 + s), 3.4); a.turn(0.12 * sin(a.at * 2.6), 0, 0.5 * sin(a.at * 2.9 + s) * env(a.k)); return { joy: 0.9 * env(a.k) }; },
    dart(a, dt) { const c = a.at % 1.42; a.every(1.42, () => { for (let i = 0; i < 14; i++) { Q.set(cl(a.p.x + rnd(-1, 1) * 4.6, -11.5, 11.5), cl(a.p.y + rnd(-1.2, 1.2), 1.8, 7), cl(a.p.z + rnd(-1, 1) * 2.6, -1, 4.6)); if (!blocked(Q.x, Q.y, Q.z, a.rad + 0.3) && Q.distanceTo(a.p) > 2.6) break; } a.T.copy(Q); a.side = sin(atan2(Q.x - a.p.x, Q.z - a.p.z) - a.yaw) > 0 ? 1 : -1; a.shot = false; });
      if (c < 0.42) { a.still(dt, atan2(a.T.x - a.p.x, a.T.z - a.p.z), 7); return { curl: 0.42 * a.side * ss(0, 0.3, c) }; } if (!a.shot) { a.shot = true; a.u = 7; bubbles(a.rig.root.position, 7, 0.06, 0.15); hear.f('swish', a, 0.8); } a.yaw += wrap(atan2(a.T.x - a.p.x, a.T.z - a.p.z) - a.yaw) * min(1, 6 * dt); a.pitch = damp(a.pitch, asin(cl((a.T.y - a.p.y) / max(0.6, a.T.distanceTo(a.p)), -0.6, 0.6)), 8, dt); a.u = damp(a.u, 0.3, 3.4, dt); a.push(a.u * dt); return { burst: exp(-(c - 0.42) * 5) }; },
    hover(a, dt) { a.still(dt, 0.45 * sin(a.at * 0.7 + a.seed), 1); a.o.set(0.1 * sin(a.at * 1.1), 0.16 * sin(a.at * 1.7), -0.1 * ss(0, 1, a.k)); a.oSet = true; },
    chase(a, dt) { const g = a.grp, th = g.dir * (g.t * 1.9 + a.i * -0.95), r = 1.75 + 0.25 * sin(g.t * 1.1); Q.set(g.c.x + cos(th) * r * 1.15, g.c.y + 0.55 * sin(th * 1.5 + 0.6), g.c.z + sin(th) * r * 0.8); a.follow(Q, 3.6, dt, null, 6); return { joy: 0.8 }; },
  },
  tropic: {
    peck(a, dt) { // 살펴보기(뒤로 물러나 한쪽 눈으로 봄) → 다가가 세 번 쪼기 → 옆자리로
      const n = a.pk.n, h = hypot(n.x, n.z) || 1, nx = n.x / h, nz = n.z / h, b = Math.floor(a.at / 2.5), c = a.at % 2.5, on = c > 0.7, q = (c - 0.7) / 0.6, j = on ? max(0, sin((q % 1) * PI * 1.25)) ** 2 : 0, side = b % 2 ? 1 : -1, off = 0.36 * sin(b * 2.4 + a.i), up = 0.22 * sin(b * 1.7 + 1), back = on ? 0.16 : 0.5;
      Q.set(a.T.x + nz * off + nx * back, a.T.y + up, a.T.z - nx * off + nz * back); a.follow(Q, on ? 4.5 : 3, dt, atan2(-nx, -nz) + (on ? 0 : 0.75 * side), 5);
      a.o.set(-nx, 0, -nz).multiplyScalar(0.34 * a.S * j); a.oSet = true; a.turn((on ? 0.2 : -0.08) + 0.16 * j, 0, (on ? 0.06 : 0.24) * side);
      if (on) { const k = b * 3 + Math.floor(q); if (q % 1 > 0.36 && a.pkn !== k) { a.pkn = k; hear.f('peck', a, 0.6); sand(a.mouth(Q), 2, 0.12, 0.25); } } return { jab: j }; },
    school(a, dt) { const g = a.grp, k = [[0, 0, 0], [-0.42, 0.62, 0.42], [-0.42, -0.62, -0.36]][a.i], th = g.dir * (g.t * 0.86 + k[0]), r = 2.7 + k[1]; Q.set(g.c.x - 0.4 + cos(th) * r * 1.2, g.c.y + 0.5 + k[2] + 0.6 * sin(g.t * 0.9 + k[0]), g.c.z + 0.2 + sin(th) * r * 0.72); a.follow(Q, 3, dt, null, 5); return { goal: { cruise: 0.8 } }; },
    flash(a, dt) { const c = (a.k * 3) % 1, e = env(c, 0.3, 0.7), sd = Math.floor(a.k * 3) % 2 ? 1 : -1; U.set(a.p.x + sin(a.yaw + 0.5 * a.side) * 3, a.from.y, a.p.z + cos(a.yaw + 0.5 * a.side) * 3); a.steer(new V3().copy(U), 0.75, dt, false); a.turn(0, 0, 1.3 * e * sd); return { shine: 1.1 * e }; },
    dance(a, dt) { const e = env(a.k, 0.16, 0.86); a.still(dt, 0, 1); a.turn(-1.12 * e, TAU * 2 * a.side * ss(0.14, 0.86, a.k), 0.16 * sin(a.at * 4)); a.o.set(0.32 * sin(a.at * 1.6) * e, 0.3 * sin(a.at * 3.2) * e, 0); a.oSet = true; return { joy: 0.9 * e }; },
  },
  dolphin: {
    spin(a, dt) { U.set(a.p.x + sin(a.yaw) * 4, cl(a.from.y, 4, 8), a.p.z * 0.6 + cos(a.yaw) * 1.5); if (abs(a.p.x) > 9) U.x = 0; a.steer(new V3().copy(U), 3.1, dt, false); const th = TAU * 2 * ss(0, 1, a.k) * a.side; a.turn(0, 0, th); a.o.set(0, 0.34 * (1 - cos(th)) * 0.5, 0.2 * sin(th)); a.oSet = true; a.every(0.12, () => { Q.set(0, 0, -1.7 * a.S).applyQuaternion(a.rig.root.quaternion).add(a.rig.root.position); bubbles(Q, 2, 0.07, 0.2); }); if (a.at < dt * 1.5) hear.f('whistle', a, 1); },
    loop(a, dt) { const R = 1.85, th = TAU * (a.k - sin(TAU * a.k) * 0.07); if (a.at < dt * 1.5) { a.from.copy(a.p); a.yaw0 = a.yaw; hear.f('whistle', a, 1); } const s = sin(a.yaw0), c = cos(a.yaw0), w = a.k * 1.6; a.p.set(a.from.x + s * (sin(th) * R + w), a.from.y + (1 - cos(th)) * R, a.from.z + c * (sin(th) * R + w)); a.pitch = 0; a.yr = 0; a.u = 3; a.turn(-th, 0, 0); a.every(0.1, () => bubbles(a.rig.root.position, 1, 0.08, 0.3)); },
    ring(a, dt) { const f = a.p.x > 0 ? -1.0 : 1.0; a.still(dt, f, 1.1); a.o.set(0, 0.18 * sin(a.at * 1.5), 0); a.oSet = true; a.turn(-0.22 * env(a.k, 0.15, 0.5), 0, 0); a.every(a.dur * 0.27, (n) => { if (n > 0 && n < 4) { a.say = 0.35; a.mouth(Q); rings.free(Q, U.set(sin(a.yaw), 0.42, cos(a.yaw))); hear.f('ring', a, 0.9); } }); },
    stand(a, dt) { const e = env(a.k, 0.14, 0.88); a.still(dt, 0.25 * sin(a.at * 0.8), 1.4); a.turn(-1.22 * e, 0, 0.1 * sin(a.at * 1.6) * e); a.o.set(0.35 * sin(a.at * 0.9) * e, 0.22 * sin(a.at * 2.6) * e, 0); a.oSet = true; a.every(1.7, () => { a.say = 0.5; hear.f('call', a, 0.9); }); return { joy: 0.85 * e }; },
  },
  seaturtle: {
    glide(a, dt) { const T = new V3(a.p.x + sin(a.yaw + 0.55 * a.side) * 3, max(2.6, a.from.y - 1.6 * a.k), a.p.z + cos(a.yaw + 0.55 * a.side) * 3); if (abs(a.p.x) > 11 || a.p.z > 4.6 || a.p.z < -3) T.set(a.home.home.c.x, T.y, 2); a.steer(T, 1.45, dt, false); a.turn(0, 0, -0.3 * a.side * env(a.k)); },
    crawl(a, dt) { a.walking = true; if (a.at < dt * 1.5) for (let i = 0; i < 20; i++) { a.T.set(cl(a.p.x + rnd(-1, 1) * 3.4, -12, 12), 0, cl(a.p.z + rnd(-0.6, 1) * 1.6, 0.2, 5)); if (a.T.distanceTo(U.set(a.p.x, 0, a.p.z)) > 1.6 && !blocked(a.T.x, a.p.y, a.T.z, a.rad) && !bushy(a.T.x, a.T.z, a.rad * 0.7)) break; } a.steer(a.T, 0.46, dt); a.every(0.95, (n) => { const s = n % 2 ? 1 : -1; puff(a, s * 1.0, 0.3, 4, 0.3, 0.5); hear.f('sand', a, 0.6); }); },
    graze(a, dt) { a.walking = true; a.still(dt, a.yaw + 0.25 * sin(a.at * 0.8), 0.4); a.every(1.366, (n) => { if (n) { hear.f('munch', a, 0.6); if (n % 2) puff(a, rnd(-0.2, 0.2), 1.25, 2, 0.2, 0.3); } }); },
    scratch(a, dt) { a.walking = true; a.still(dt); a.every(0.58, (n) => { puff(a, n % 2 ? 0.7 : -0.7, rnd(-0.3, 0.3), 4, 0.3, 0.6); hear.f('sand', a, 0.5); }); return { joy: 0.8 * env(a.k) }; },
  },
  softshell: {
    peek(a, dt) { a.walking = true; a.still(dt, 0.35 * a.side, 0.8); },
    bury(a, dt) { a.walking = true; a.still(dt); if (a.k < 0.3 || (a.k > 0.86 && a.k < 0.93)) a.every(0.16, (n) => { puff(a, rnd(-0.6, 0.6), rnd(-0.6, 0.5), 4, 0.42, 0.9); if (n % 3 === 0) hear.f('sand', a, 0.8); }); else a.every(1.6, () => bubbles(a.mouth(Q), 2, 0.05, 0.03)); },
    walk(a, dt) { a.walking = true; if (a.at < dt * 1.5) for (let i = 0; i < 20; i++) { a.T.set(cl(a.p.x + rnd(-1, 1) * 3.6, -12, 12), 0, cl(a.p.z + rnd(-0.6, 1) * 1.8, 0.2, 5)); if (a.T.distanceTo(U.set(a.p.x, 0, a.p.z)) > 1.8 && !blocked(a.T.x, a.p.y, a.T.z, a.rad) && !bushy(a.T.x, a.T.z, a.rad * 0.7)) break; } a.steer(a.T, 0.5, dt); a.every(0.55, (n) => puff(a, n % 2 ? 0.6 : -0.6, -0.3, 2, 0.2, 0.35)); },
    tuck(a, dt) { a.walking = true; a.still(dt); if (a.at < dt * 1.5) { puff(a, 0, 0.6, 5, 0.3, 0.7); hear.f('pop', a, 0.8); } const e = env(a.k, 0.08, 0.9); a.turn(0.05 * sin(a.at * 9) * e * exp(-a.at * 0.8), 0, 0.09 * sin(a.at * 7) * e * exp(-a.at * 0.6)); if (a.k > 0.45 && a.k < 0.6) a.every(0.4, () => bubbles(a.mouth(Q), 1, 0.05, 0.02)); },
  },
  conch: {
    look(a, dt) { a.still(dt, 0.2 * a.side, 0.6); },
    hide(a, dt) { a.still(dt); if (a.at < dt * 1.5) { hear.f('pop', a, 0.8); bubbles(a.mouth(Q), 5, 0.06, 0.08); puff(a, 0, 0.3, 3, 0.3, 0.4); } },
    twist(a, dt) { a.still(dt); a.every(1.25, (n) => n && hear.f('creak', a, 0.5)); return { joy: 0.8 * env(a.k) }; },
    leap(a, dt) { const P = a.dur / 3, u = (a.at % P) / P, h = hopPath(u, 0.32, 0.82), air = u > 0.32 && u < 0.82; if (a.at < dt * 1.5) { a.T.set(cl(a.p.x + rnd(-2, 2), -12, 12), 0, cl(a.p.z + rnd(-0.6, 1.2), 0.5, 5)); } a.every(P, (n) => { a.up = a.down = false; }); if (air && !a.up) { a.up = true; hear.f('hop', a, 0.7); puff(a, 0, 0, 5, 0.32, 0.6); } if (u >= 0.82 && !a.down) { a.down = true; puff(a, 0, 0, 7, 0.36, 0.9); hear.f('sand', a, 0.7); } const v = air ? 1.15 : 0; a.yaw += wrap(atan2(a.T.x - a.p.x, a.T.z - a.p.z) - a.yaw) * min(1, 2 * dt); a.u = damp(a.u, 0, 8, dt); a.p.x += sin(a.yaw) * v * dt; a.p.z += cos(a.yaw) * v * dt; if (blocked(a.p.x, a.p.y, a.p.z, a.rad * 0.8)) { a.p.x -= sin(a.yaw) * v * dt; a.p.z -= cos(a.yaw) * v * dt; } a.o.set(0, h * 0.95, 0); a.oSet = true; a.turn(air ? -0.36 * sin(((u - 0.32) / 0.5) * TAU) : 0, 0, 0); return { hop: h, cr: u < 0.32 ? ss(0, 0.26, u) : u > 0.82 ? 1 - ss(0.82, 1, u) : 0, joy: 0.7 }; },
  },
  lobster: {
    snap(a, dt) { a.still(dt, 0.35 * a.side, 1); a.every(0.9817, (n) => { if (a.k > 0.08 && a.k < 0.92) { hear.f('snap', a, 0.7); Q.set((n % 2 ? 0.45 : -0.45) * a.S, 1.05 * a.S, 1.0 * a.S).applyQuaternion(a.rig.root.quaternion).add(a.rig.root.position); bubbles(Q, 3, 0.045, 0.05); } }); },
    flip(a, dt) { const P = a.dur / 2, u = (a.at % P) / P, h = hopPath(u, 0.16, 0.66), air = u > 0.16 && u < 0.66; a.every(P, () => { a.up = a.down = false; }); if (air && !a.up) { a.up = true; puff(a, 0, -0.4, 10, 0.45, 1.4); bubbles(a.p, 6, 0.07, 0.3); hear.f('swish', a, 0.9); } if (u >= 0.66 && !a.down) { a.down = true; puff(a, 0, 0, 6, 0.4, 0.8); hear.f('sand', a, 0.7); } a.still(dt); const v = air ? 3.4 * (1 - 0.6 * ss(0.16, 0.66, u)) : 0, x = a.p.x - sin(a.yaw) * v * dt, z = a.p.z - cos(a.yaw) * v * dt; if (!blocked(x, a.p.y, z, a.rad * 0.7) && z > -0.8 && z < 5.4) { a.p.x = x; a.p.z = z; } else a.yaw += 2 * dt; a.o.set(0, h * 1.05, 0); a.oSet = true; a.turn(air ? 0.3 * sin(((u - 0.16) / 0.5) * PI) : 0, 0, 0); return { hop: ss(0, 0.5, h), curl: air ? 0.5 + 0.5 * cos(((u - 0.16) / 0.5) * TAU * 1.5) : u < 0.16 ? -0.15 : 0 }; },
    groom(a, dt) { a.still(dt, 0.4 * a.side, 0.8); },
    dig(a, dt) { a.still(dt); a.every(0.349, (n) => { if (a.k > 0.07 && a.k < 0.93) { puff(a, n % 2 ? 0.32 : -0.32, 1.2, 4, 0.34, 0.8); if (n % 2) hear.f('sand', a, 0.55); } }); },
  },
};

/** 돌고래가 부는 물방울 고리 */
function ringFx(scene) {
  const g = new THREE.TorusGeometry(0.5, 0.075, 12, 80), l = Array.from({ length: 6 }, () => { const u = { t: { value: 9 }, a: { value: 0 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'uniform float t;varying vec3 n,v;void main(){float a=atan(position.y,position.x);vec3 p=position;p.xy*=1.+.035*sin(a*4.+t*5.)+.02*sin(a*6.-t*7.);p.z+=.035*sin(a*3.+t*6.);n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(p,1.);v=-normalize(q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float a;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),v)),1.6);float h=pow(max(dot(normalize(n),normalize(vec3(-.3,.8,.5))),0.),14.);gl_FragColor=vec4(mix(vec3(.55,.9,1.),vec3(1.),h+f*.4),(.16+.75*f+h)*a);}' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 8; scene.add(m); return { m, u, d: new V3() }; }); let i = 0;
  rings.free = (p, d) => { const r = l[i++ % l.length]; r.m.position.copy(p); r.d.copy(d).normalize(); r.m.lookAt(U.copy(p).add(r.d)); r.u.t.value = 0; r.m.visible = true; };
  return (dt) => { for (const r of l) if (r.m.visible) { const t = (r.u.t.value += dt); r.m.position.addScaledVector(r.d, dt * (0.4 + 1.5 * exp(-t))); r.m.scale.setScalar(0.45 + 1.7 * (1 - exp(-t * 0.75))); r.u.a.value = min(1, t * 6) * (1 - ss(2.6, 4, t)); r.m.visible = t < 4; } };
}

/** 식구들을 바다에 풀어놓음 */
export function buildLife(scene, homes) {
  const eyes = new Eyes(), ring = ringFx(scene); scene.add(eyes.m); const add = (who, id, kind, rig, S, i, home = homes[id]) => { const a = new Critter(id, kind, rig, S, home, i); a.who = who; rig.eyes.forEach((e) => eyes.add(rig, a, e)); scene.add(rig.root); crew.push(a); };
  add('clown', 'nemo', 'clown', A.clown('#f2560e', '#ff9c3a'), 1.5, 0); add('clown', 'nemo', 'clown', A.clown('#d4141c', '#ff5a3c'), 1.38, 1); add('clown', 'nemo', 'clown', A.clown('#f0380c', '#ff8030'), 1.2, 2);
  add('turtle', 'turtle', 'seaturtle', A.seaturtle(), 1.14, 0); add('dolphin', 'dolphin', 'dolphin', A.dolphin(), 1.04, 0); add('snail', 'conch', 'conch', A.conch(), 1.42, 0);
  // 낚시터마다 다른 친구가 살도록 가재는 난파선으로, 파란 남양쥐돔은 바위 아치로 옮김. 자라는 민물에 살아서 뺌
  add('lobster', 'wreck', 'lobster', A.lobster(), 0.95, 1, homes.turtle); add('tang', 'arch', 'tropic', A.tang(), 1.42, 0, { ...homes.dolphin, peck: homes.tropic.peck });
  add('parrot', 'tropic', 'tropic', A.parrot(), 1.36, 0); add('butterfly', 'tropic', 'tropic', A.butterflyfish(), 1.32, 1);
  return { eyes, update(dt, t, state, cam) { eye.copy(cam.position); for (const a of crew) a.step(dt, t, state); ring(dt); }, look() { eyes.update(); },
    /** 고른 동작을 바로 보여 줌. 카메라가 따라갈 동물을 돌려줌 */
    perform(id, kind, key) { const l = crew.filter((a) => a.id === id && a.kind === kind), a = l[0]; if (SPEC[kind][key]?.all) a.gather(key, l.slice(1), 1); else a.begin(key, 1); a.mode = 'act'; return a; } };
}
