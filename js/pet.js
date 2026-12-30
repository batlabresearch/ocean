// 수족관에 사는 친구 한 마리. 몸짓은 바다 친구와 같은 자세 함수를 쓰고, 여기서는 어디로 어떻게 헤엄칠지만 정한다.
// 물고기는 언제나 바라보는 쪽으로 헤엄치고, 바닥 친구는 바라보는 쪽으로 걷는다. 미끄러지거나 서두르지 않는다.
import * as THREE from 'three';
import { swell } from './water.js';
import { twin } from './rig.js';
import { KIND, KEYS } from './life.js';
import { Horse } from './visitors.js';
import { POSE } from './animals.js';
const { sin, cos, PI, min, max, abs, hypot, atan2, asin, exp, random } = Math, V3 = THREE.Vector3, U = new V3(), D = new V3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
const rnd = (a, b) => a + random() * (b - a), cl = (x, a = 0, b = 1) => min(b, max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), wrap = (x) => atan2(sin(x), cos(x));
const HORSE = { go: 'none', v: 0.62, turn: 1.7, acc: 1.4, rad: 0.62, pitch: 0, drift: 0.06, mouth: [0, 0.72, 0.42] }, SMALL = 1.1;
/** 쉬는 동안의 몸짓 */
const REST = { clown: ['hover'], tropic: ['cruise', 'dance'], conch: ['look', 'twist'], lobster: ['snap', 'groom'] };

export class Pet {
  constructor(d, src, eyes, scene) {
    const kind = src.kind, K = kind === 'seahorse' ? HORSE : KIND[kind]; Object.assign(this, { d, who: d.who, kind, K, S: src.S1 * SMALL, fit: src.fit, rig: twin(src.rig), p: new V3(), T: new V3(), o: new V3(), v: new V3(), yaw: rnd(-1.4, 1.4), pitch: 0, roll: 0, u: 0, sp: 0, yr: 0, g: K.floor ? 1 : 0, w: Object.fromEntries(KEYS.map((k) => [k, 0])), k: 0, at: 0, ph: random() * 6, pf: random() * 6, seed: random() * 20, e: random() * 9, head: { x: 0, y: 0 }, look: { x: 0, y: 0 }, hx: 0, hy: 0, lx: 0, ly: 0, lookT: 0, lid: 0, blink: rnd(1, 4), joy: 0, glad: 0, gulp: 0, gulpT: rnd(2, 6), jab: 0, wave: 0, scare: 0, burst: 0, curl: kind === 'seahorse' ? 1 : 0, hopk: 0, crouch: 0, lean: 0, spin: 0, mode: 'go', act: 'rest', rest: rnd(0.5, 3), move: REST[kind]?.[0], no: 0, dark: true });
    this.rad = K.rad * this.S; this.floor = !!K.floor; const r = this.rig.root; r.scale.setScalar(this.S); r.rotation.order = 'YXZ'; r.visible = false; this.rig.eyes.forEach((q) => eyes.add(this.rig, this, q)); scene.add(r);
  }
  show(on) { this.dark = !on; this.rig.root.visible = on; }
  /** 발밑(바닥 친구), 몸 가운데가 내려올 수 있는 가장 낮은 높이(헤엄치는 친구) */
  low(box) { return box.bed(this.p.x, this.p.z) + (this.floor ? 0 : this.kind === 'seahorse' ? 0.98 * this.S : this.rad * 1.2); }
  /** 다음에 갈 자리. asked: 배고픈 친구와 그 생각 구름 앞은 비워 둔다 */
  spot(box, out, asked = null) { if (!asked && this.dens?.length && random() < 0.55) { const h = this.dens[(random() * this.dens.length) | 0]; out.set(cl(h.x + rnd(-0.6, 0.6), -box.w / 2 + 1.5, box.w / 2 - 1.5), 0, min(1.6, h.z + rnd(0.7, 1.1))); out.y = box.bed(out.x, out.z) + (this.floor ? 0 : rnd(1, 1.7)); if (out.distanceTo(this.p) > 0.8) return out; } const back = !!asked, wide = box.w > 12 ? 2.9 : 1.9; for (let i = 0; i < 24; i++) { out.x = rnd(-1, 1) * (box.w / 2 - 1.5); if (this.floor) out.z = rnd(-0.7, 1.7); else { out.z = back ? rnd(-1.1, -0.2) : rnd(-0.9, 1.3); } out.y = this.floor ? box.bed(out.x, out.z) : rnd(box.bed(out.x, out.z) + (asked?.floor ? 3.4 : 1.7), box.top - 1.5); if (out.distanceTo(this.p) > (this.floor ? 1 : 2.6) && !(asked && abs(out.x - asked.T.x - (asked.T.x > 0 ? -0.8 : 0.8)) < wide)) break; } return out; }
  mouth(out) { const m = this.K.mouth, c = cos(this.yaw), s = sin(this.yaw), z = m[2] * this.S; return out.set(this.p.x + s * z, this.p.y + m[1] * this.S, this.p.z + c * z); }
  go(act, T) { this.act = act; if (T) this.T.copy(T); }

  steer(T, v, dt) {
    const K = this.K; D.copy(T).sub(this.p); if (this.floor) D.y = 0; const d = D.length(); if (d > 1e-3) D.divideScalar(d);
    if (this.kind === 'seahorse') { U.copy(D).multiplyScalar(min(v, d * 0.9)); this.v.lerp(U, min(1, 1.8 * dt)); this.p.addScaledVector(this.v, dt); const h = hypot(this.v.x, this.v.z); if (h > 0.12 && d > 0.5) this.turnTo(atan2(this.v.x, this.v.z), dt, 1.7); else this.turnTo(this.yaw, dt); this.u = this.v.length(); return d; }
    const dy = wrap(atan2(D.x, D.z) - this.yaw), want = v * min(1, d / (v * 0.8 + 0.15)) * (0.25 + 0.75 * max(0, cos(dy))); this.yr = damp(this.yr, cl(dy * 2.4, -K.turn, K.turn), 4, dt); this.yaw += this.yr * dt; this.pitch = damp(this.pitch, this.floor ? 0 : cl(asin(cl(D.y, -1, 1)), -K.pitch, K.pitch), 2, dt); this.u = damp(this.u, want, K.acc, dt); this.push(dt); return d;
  }
  push(dt) { const s = this.u * dt, c = cos(this.pitch); this.p.x += sin(this.yaw) * c * s; this.p.z += cos(this.yaw) * c * s; if (!this.floor) this.p.y += sin(this.pitch) * s; }
  turnTo(face, dt, k = 1.4) { this.yr = damp(this.yr, cl(wrap(face - this.yaw) * 2.2, -k, k), 5, dt); this.yaw += this.yr * dt; }
  still(face, dt, k) { this.v.multiplyScalar(exp(-2 * dt)); this.p.addScaledVector(this.v, dt); this.u = damp(this.u, 0, 2.6, dt); this.pitch = damp(this.pitch, 0, 2, dt); this.turnTo(face, dt, k); if (this.kind !== 'seahorse') this.push(dt); }
  /** 먹이 앞까지의 짧은 거리를 부드럽게 다가감 */
  ease(T, face, dt) { U.copy(T).sub(this.p).multiplyScalar(2.4); if (U.length() > this.K.v) U.setLength(this.K.v); this.v.lerp(U, 1 - exp(-6 * dt)); this.p.addScaledVector(this.v, dt); this.u = damp(this.u, this.v.length(), 6, dt); this.pitch = damp(this.pitch, 0, 3, dt); this.turnTo(face, dt, 2.6); return T.distanceTo(this.p); }

  step(dt, t, box, all, asked) {
    const K = this.K, goal = {}, seat = this.act; let joy = this.glad > 0 ? 1 : 0.15; this.glad = max(0, this.glad - dt); this.at += dt; this.o.set(0, 0, 0);
    if (seat === 'ride') { goal[{ conch: 'look', lobster: 'snap', clown: 'hover' }[this.kind] || K.go] = 0.7; this.u = damp(this.u, 0.4, 3, dt); this.yaw += 0.25 * dt * sin(t * 0.6 + this.seed); joy = 0.7; }
    else if (seat === 'swim') { goal[K.go] = 1; if (this.steer(this.T, K.v * (this.floor ? 1 : 0.72), dt) < (this.floor ? 0.4 : 0.75) || this.at > 16) { this.act = 'rest'; this.at = 0; this.rest = rnd(1.5, this.floor ? 6 : 4); this.face = this.yaw * 0.4 + rnd(-0.5, 0.5); this.move = REST[this.kind]?.[(random() * 2) | 0] ?? REST[this.kind]?.[0]; } }
    else if (seat === 'rest') { this.k = cl(this.at / this.rest); goal[this.move ?? K.go] = 0.7; this.still(this.face ?? this.yaw, dt, 0.7); if (this.at > this.rest) { this.at = 0; this.act = 'swim'; this.spot(box, this.T, asked); } }
    else if (seat === 'come') { goal[K.go] = 1; if (this.floor || this.steer(this.T, K.v * 0.9, dt) < 0.6 || this.at > 14) { this.act = 'ask'; this.at = 0; } }
    else if (seat === 'ask') { this.k = 0.5; goal[this.kind === 'clown' ? 'hover' : this.floor ? REST[this.kind][0] : K.go] = 0.7; const wag = this.no > 0 ? sin(this.no * 9) : 0; this.still((this.kind === 'seahorse' ? 0.8 : this.floor ? 0.35 : 0.72) * (this.p.x > 0 ? -1 : 1) + 0.34 * wag * min(1, this.no), dt, this.no > 0 ? 4 : 1.2); this.no = max(0, this.no - dt); if (this.no <= 0 && !this.floor) this.jab = max(this.jab, 0.35 * max(0, sin(t * 2.4)) ** 6); }
    else if (seat === 'eat') {
      const f = this.food, m = K.mouth, side = f.side, face = (side * PI) / 2 * (this.floor ? 0 : 1) + (this.floor ? this.yaw : 0); goal[this.kind === 'clown' ? 'hover' : this.floor ? REST[this.kind][0] : K.go] = 0.7; joy = 0.7; this.k = 0.5;
      if (this.floor) { this.still(this.yaw, dt); const h = min(0.42, m[1] * this.S); f.goal ??= new V3(); f.goal.set(this.p.x + sin(this.yaw) * (m[2] * this.S + (this.kind === 'lobster' ? 0.5 : 0.22)), 0, this.p.z + cos(this.yaw) * (m[2] * this.S + (this.kind === 'lobster' ? 0.5 : 0.22))); f.goal.y = box.bed(f.goal.x, f.goal.z) + max(0.2, h * 0.7); this.near = f.p.distanceTo(f.goal) < 0.12; }
      else { this.T.set(f.p.x - side * (m[2] * this.S + 0.26), f.p.y - m[1] * this.S, f.p.z); if (this.T.distanceTo(this.p) > 1.5 && !this.close) { this.steer(this.T, K.v * 1.05, dt); this.near = false; } else { this.close = true; this.near = this.ease(this.T, face, dt) < 0.2 + this.at * 0.01 && abs(wrap(face - this.yaw)) < 0.5; } }
    } else if (seat === 'happy') { // 배부르고 신나서 한 바퀴
      if (this.floor) { this.still(0.2 * sin(t), dt); goal[REST[this.kind][0]] = 1; this.k = 0.5; } else { this.ang = (this.ang ?? 0) + dt * 1.15; this.T.set(this.c.x + cos(this.ang) * 1.6, this.c.y + 0.5 * sin(this.ang * 1.5), this.c.z + sin(this.ang) * 0.9); goal[K.go] = 1; this.steer(this.T, K.v, dt); } joy = 1; if (this.at > 5.5) { this.act = 'rest'; this.at = 0; this.rest = 1.5; this.face = 0.5; }
    }
    // 밤: 바닥 가까이 천천히 내려와 눈을 감고 쉰다
    if (seat === 'doze') { this.k = 0.5; joy = 0.1; goal[this.kind === 'clown' ? 'hover' : this.floor ? REST[this.kind][0] : K.go] = 0.3; this.still(this.face ?? this.yaw, dt, 0.5); if (!this.floor) this.p.y = damp(this.p.y, this.low(box) + 0.25 + 0.5 * ((this.seed * 7) % 1), 0.3, dt); }
    // 바다 집 놀이: 받은 집의 제자리(T)에 머문다
    if (seat === 'nest') { this.k = 0.5; goal[this.kind === 'clown' ? 'hover' : this.floor ? this.move ?? REST[this.kind][0] : K.go] = 0.7; const wag = this.no > 0 ? sin(this.no * 9) * min(1, this.no) : 0; this.no = max(0, this.no - dt); if (this.floor) { this.still(this.face0 + 0.3 * wag, dt, 2.4); this.p.x = damp(this.p.x, this.T.x, 5, dt); this.p.z = damp(this.p.z, this.T.z, 5, dt); } else this.ease(this.T, this.face0 + 0.36 * wag, dt); }
    if (seat !== 'ride') {
      if (seat !== 'eat') for (const a of all) if (a !== this && !a.dark && a.act !== 'ride') { U.copy(this.p).sub(a.p); if (this.floor && a.floor) U.y = 0; const d = U.length() || 1, R = (this.rad + a.rad) * 0.95; if (d < R) { const k = ((R - d) / d) * min(1, 2.2 * dt) * (seat === 'ask' ? 0.2 : 1); this.p.x += U.x * k; this.p.z += U.z * k * 0.6; if (!this.floor) this.p.y += U.y * k; } }
      const X = box.w / 2 - 0.7 - this.rad * 0.6; this.p.x = cl(this.p.x, -X, X); this.p.z = cl(this.p.z, -1.3, 2); const lo = this.low(box); this.p.y = this.floor ? lo : cl(this.p.y, lo, box.top - (this.kind === 'seahorse' ? 1.15 : 0.6) * this.S);
    }
    for (const k in this.w) this.w[k] = damp(this.w[k], goal[k] || 0, 4.4, dt); this.joy = damp(this.joy, joy, 5, dt); this.jab = max(0, this.jab - dt * 2.4); this.sp = abs(this.u) / this.S;
    if ((this.lookT -= dt) < 0) { this.lookT = rnd(0.7, 2.8); this.lx = rnd(-0.3, 0.3); this.ly = rnd(-0.15, 0.2); this.hx = rnd(-0.25, 0.25); } this.look.x = damp(this.look.x, this.lx, 14, dt); this.look.y = damp(this.look.y, this.ly, 14, dt); this.head.x = damp(this.head.x, this.no > 0 ? 0.5 * sin(this.no * 9) : this.hx * (this.u < 0.8 ? 1 : 0.4), this.no > 0 ? 12 : 3.4, dt);
    if ((this.gulpT -= dt) < -0.45) this.gulpT = rnd(3, 9); this.gulp = damp(this.gulp, this.gulpT < 0 || this.chew > 0 ? 1 : 0, 14, dt); this.chew = max(0, (this.chew ?? 0) - dt);
    const R = this.rig.root;
    if (this.kind === 'seahorse') { const glad = this.glad > 0; this.curl = damp(this.curl, 0.82 + 0.14 * sin(t * 1.4 + this.e), 3, dt); this.lean = damp(this.lean, seat === 'swim' || seat === 'come' ? 0.24 : 0.04, 3, dt); this.pf = this.jab; Horse.prototype.pose.call(this, t); if (this.sleep) this.lid = 1; this.joy = glad ? 1 : 0.35; if (this.no > 0) this.rig.b.head.rotation.y = 0.5 * sin(this.no * 9); if (seat !== 'ride') { swell(this.p, U).multiplyScalar(0.06); R.position.add(U); } return; }
    if (this.sleep) this.blink = dt - 0.07; if ((this.blink -= dt) < -0.14) this.blink = rnd(1.8, 5.5); this.lid = damp(this.lid, this.blink < 0 ? sin((-this.blink / 0.14) * PI) : 0, 24, dt); this.roll = damp(this.roll, this.floor ? 0 : cl(-this.yr * 0.3, -0.5, 0.5), 4, dt); this.rig.b && POSE[this.kind](this, dt, t);
    R.position.copy(this.p).add(this.o); if (seat !== 'ride' && !this.floor) { swell(this.p, U).multiplyScalar(0.1); R.position.add(U); } const f = this.floor ? 0 : 1; E.set(-this.pitch + 0.03 * sin(t * 0.9 + this.seed) * f, this.yaw, this.roll + 0.04 * sin(t * 0.7 + this.seed * 2) * f); R.rotation.copy(E);
  }
}
