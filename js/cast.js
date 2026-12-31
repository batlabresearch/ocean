// 숨 쉬기 놀이의 배우들. 바다 친구의 뼈대와 자세를 그대로 쓰고, 고래상어만 여기서 새로 만든다.
// 언제나 바라보는 쪽으로 헤엄친다. 꼬리의 방향(위아래, 양옆)이 이 놀이의 실마리라서 꼬리를 멈추지 않는다.
import * as THREE from 'three';
import { sculpt, ball, limb, fin, dress } from './geom.js';
import { Rig, skin, between, twin } from './rig.js';
import { swell } from './water.js';
import { KEYS } from './life.js';
import { POSE } from './animals.js';
const { sin, cos, PI, min, max, abs, hypot, atan2, exp, random } = Math, V3 = THREE.Vector3, U = new V3(), W = new V3();
const cl = (x, a = 0, b = 1) => min(b, max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), wrap = (x) => atan2(sin(x), cos(x)), R = (b, x = 0, y = 0, z = 0) => b.rotation.set(x, y, z);
const skinAt = (g, c, d, out = 0) => { const f = g.userData.f; let s = 0; for (let i = 0; i < 200 && f(c[0] + d[0] * s, c[1] + d[1] * s, c[2] + d[2] * s) < 0; i++) s += 0.01; s += out; return [c[0] + d[0] * s, c[1] + d[1] * s, c[2] + d[2] * s]; };

/** 고래상어 (모형 길이 6.4): 고래만큼 크지만 물고기. 꼬리지느러미가 서 있고 양옆으로 움직이며, 아가미 줄이 보인다 */
export function whaleshark() {
  const r = new Rig([['root', null, 0, 0, 0], ['head', 'root', 0, 0, 1.2], ['t1', 'root', 0, 0, -0.55], ['t2', 't1', 0, 0.02, -1.25], ['t3', 't2', 0, 0.05, -1.95], ['tail', 't3', 0, 0.08, -2.6], ['pL', 'root', 0.66, -0.3, 0.85], ['pL2', 'pL', 1.15, -0.5, 0.45], ['pR', 'root', -0.66, -0.3, 0.85], ['pR2', 'pR', -1.15, -0.5, 0.45]]), sp = r.spine(['head'], ['t1', 't2', 't3', 'tail']);
  const g = sculpt([ball([0, 0, 0.45], [0.84, 0.74, 1.75], '#fff'), limb([0, 0, 1.1], [0, -0.06, 2.05], 0.7, 0.44, '#fff'), ball([0, -0.05, 1.95], [0.8, 0.42, 0.62], '#fff'), limb([0, 0, -0.4], [0, 0.09, -2.75], 0.62, 0.12, '#fff')], { cell: 0.07, k: 0.3 }), eye = skinAt(g, [0, 0, 1.98], [1, 0, 0], -0.03); r.add(dress(g), sp);
  const mid = (a, b, o) => r.add(fin(a, b, { nv: 9, ...o }), sp); mid([[0, 0.17, -2.5], [0, 0.08, -2.76], [0, -0.03, -2.5]], [[0, 1.42, -3.72], [0, 1.2, -3.62], [0, 0.26, -3.12], [0, -0.56, -3.4], [0, -0.7, -3.42]], { thick: 0.07, nu: 26 }); mid([[0, 0.62, -0.1], [0, 0.57, -0.5], [0, 0.46, -0.95]], [[0, 1.3, -0.86], [0, 1.32, -1.0], [0, 0.98, -1.1]], { thick: 0.08, bow: [0, 0.04, 0.05] }); mid([[0, 0.34, -1.5], [0, 0.3, -1.66], [0, 0.26, -1.84]], [[0, 0.6, -1.84], [0, 0.6, -1.92], [0, 0.46, -1.94]], { thick: 0.05, nv: 6 });
  for (const s of [1, -1]) { const m = (l) => l.map(([x, y, z]) => [x * s, y, z]), n = s > 0 ? 'pL' : 'pR'; r.add(fin(m([[0.6, -0.26, 1.02], [0.64, -0.34, 0.78], [0.58, -0.38, 0.5]]), m([[1.6, -0.74, -0.05], [1.78, -0.8, -0.3], [1.46, -0.72, -0.3]]), { thick: 0.09, nv: 12, nu: 14, bow: [0.08, 0.04, 0.12] }), between(n, n + '2', (x) => (abs(x) - 0.9) / 0.5)); }
  r.build(skin(`float fi=step(.001,F.y),up=smoothstep(-.36,-.12,p.y+.05*(vn(p*3.)-.5));vec3 bk=mix(uA*1.25,uA*.7,smoothstep(-.1,.7,p.y));vec2 q=vec2(p.z*3.6,atan(p.y+.1,abs(p.x)+.02)*3.4);q.x+=.5*mod(floor(q.y),2.);vec2 h=fract(q)-.5;float dot1=smoothstep(.27,.17,length(h));float bar=smoothstep(.1,.03,abs(fract(p.z*1.8)-.5))*step(p.z,1.4)*.4;bk=mix(bk,uB,max(dot1*.95,bar)*(1.-fi));c=mix(vec3(.93,.97,1.),bk,max(up,fi));
    c=mix(c,mix(uA*.9,uB,smoothstep(.55,1.,F.y)*.6),fi);float gl=0.;for(int i=0;i<5;i++)gl=max(gl,smoothstep(.03,.012,abs(p.z-(.98+float(i)*.115)-.04*p.y)));c=mix(c,vec3(.03,.1,.16),gl*smoothstep(.34,.26,abs(p.y+.04))*step(.4,abs(p.x))*(1.-fi));
    float my=-.2+.03*cos(p.x*3.);c=mix(c,vec3(.05,.08,.14),smoothstep(.032,.014,abs(p.y-my))*smoothstep(2.12,2.2,p.z)*(1.-fi));c=mix(c,uA*.7,smoothstep(.24,.12,length(vec2(p.z-1.98,p.y)))*.5*step(.4,abs(p.x))*(1.-fi));c+=vec3(.3,.06,.08)*exp(-pow(length(vec2(p.z-2.14,p.y+.14))*8.,2.))*step(.3,abs(p.x));`, { A: '#1f6f92', B: '#d8f3f2', rough: 0.42, rays: 0, flap: 0.012, rim: 1.1 }));
  r.mesh.castShadow = false; r.eyes = [1, -1].map((s) => ({ p: [s * eye[0], eye[1], eye[2]], r: 0.12, dir: [s, 0.05, 0.5], iris: '#20414f', lid: '#3a88a6', big: 1.05 })); return r;
}
/** 큰 꼬리를 천천히. 물고기는 양옆(y 축), 고래는 위아래(x 축) */
function sharkPose(a, dt, t) {
  const b = a.rig.b, A = 0.2 + 0.03 * a.sp, c = cl(a.yr * 0.2, -0.3, 0.3); a.ph += dt * (1.9 + 0.5 * a.sp); const p = a.ph, L = (k) => sin(p - k) * A;
  R(b.root, 0, L(-0.5) * 0.32, 0); R(b.head, 0, -L(-0.2) * 0.5 + c + a.head.x * 0.5, 0); R(b.t1, 0, L(0.5) * 0.7 - c, 0); R(b.t2, 0, L(1.1) * 1.1 - c, 0); R(b.t3, 0, L(1.8) * 1.5 - c, 0); R(b.tail, 0, L(2.6) * 1.9, 0);
  for (const [n, k] of [['pL', 1], ['pR', -1]]) { R(b[n], 0.08 * sin(t * 0.8 + k), 0, k * (0.1 * sin(t * 0.9 + k) + 0.05 - 0.2 * c * k)); R(b[n + '2'], 0, 0, k * 0.12 * sin(t * 0.9 - 0.8)); }
}
function whalePose(a, dt, t) {
  const b = a.rig.b, A = 0.19 + 0.02 * a.sp, c = cl(a.yr * 0.2, -0.3, 0.3); a.ph += dt * (1.7 + 0.5 * a.sp); const p = a.ph, L = (k) => sin(p - k) * A;
  R(b.root, L(-0.9) * 0.2); b.root.position.y = -L(0.2) * 0.25; R(b.neck, -L(-0.3) * 0.3, c * 0.5 + a.head.x * 0.4, 0); R(b.head, -L(0) * 0.35, c * 0.5 + a.head.x * 0.4, 0); R(b.t1, L(0.6) * 0.55, -c * 0.6); R(b.t2, L(1.2) * 0.9, -c * 0.6); R(b.t3, L(1.9) * 1.25, -c * 0.5); R(b.fl, L(2.8) * 1.8);
  for (const [n, q] of [['pL', 1], ['pR', -1]]) { R(b[n], 0.12 * sin(t * 0.8 + q), q * (0.12 + 0.1 * sin(t * 0.63 + q)), q * (0.16 * sin(t * 0.8) + 0.08)); R(b[n + '2'], 0, q * 0.12 * sin(t * 0.63 + q - 0.8), q * 0.2 * sin(t * 0.8 - 0.9)); }
}
/** len 몸길이(모형), S 크기, mid 몸 가운데의 앞뒤 자리, tail 꼬리 끝, nose 숨구멍, off 물 위로 올라왔을 때 몸 가운데가 물에 잠기는 깊이, sp 꼬리 치는 세기, big 제자리에서 몸만 조금씩 돌림 */
export const FORM = {
  dolphin: { len: 4, S: 0.72, tail: [0, 0.06, -1.95], nose: [0, 0.42, 0.88], off: 0.2, sp: 1.7, high: 0.5, rad: 1.5, move: 'swim', blow: 1 },
  whale: { len: 6.2, S: 0.62, tail: [0, 0.1, -3.4], nose: [0, 0.78, 1.0], off: 0.42, sp: 1.2, high: 0.85, rad: 2.3, big: 1, blow: 1.9 },
  turtle: { len: 2.3, S: 0.92, tail: [0, 0, -0.9], nose: [0, 0.1, 1.34], off: 0.2, sp: 1.0, high: 0.45, rad: 1.0, move: 'flap', blow: 0.45 },
  whaleshark: { len: 6.2, S: 0.62, tail: [0, 0.3, -3.35], nose: [0, 0.4, 1.6], off: 0.4, sp: 1.2, high: 0.9, rad: 2.3, big: 1 },
  clown: { len: 1.2, S: 1.35, tail: [0, 0, -0.72], nose: [0, 0, 0.4], off: 0.3, sp: 1.5, high: 0.42, rad: 0.75, move: 'swim' },
  tang: { len: 1.2, S: 1.35, tail: [0, 0, -0.72], nose: [0, 0, 0.4], off: 0.3, sp: 1.5, high: 0.45, rad: 0.75, move: 'swim' },
  parrot: { len: 1.25, S: 1.35, tail: [0, 0, -0.74], nose: [0, 0, 0.4], off: 0.3, sp: 1.5, high: 0.42, rad: 0.75, move: 'swim' },
  butterfly: { len: 1.2, S: 1.3, tail: [0, 0, -0.68], nose: [0, 0, 0.45], off: 0.3, sp: 1.5, high: 0.6, rad: 0.75, move: 'swim' },
};
const ACT = { dolphin: POSE.dolphin, turtle: POSE.seaturtle, whale: whalePose, whaleshark: sharkPose, clown: POSE.clown, tang: POSE.tropic, parrot: POSE.tropic, butterfly: POSE.tropic };

export class Actor {
  constructor(who, rig, eyes, root) {
    Object.assign(this, { who, kind: { dolphin: 'dolphin', turtle: 'seaturtle' }[who] ?? 'clown', F: FORM[who], rig: twin(rig), p: new V3(), home: new V3(), c: new V3(), S: FORM[who].S, k: 1, yaw: 1.3, pitch: 0, roll: 0, yr: 0, g: 0, w: Object.fromEntries(KEYS.map((k) => [k, 0])), sp: 1, ph: random() * 6, pf: random() * 6, seed: random() * 20, at: 0, head: { x: 0, y: 0 }, look: { x: 0, y: 0 }, lid: 0, blink: 1 + random() * 3, joy: 0.2, glad: 0, gulp: 0, jab: 0, wave: 0, curl: 0, burst: 0, no: 0, dark: true, mode: 'hang', side: 1, ang: random() * 6, m: null, rise: 0 });
    const r = this.rig.root; r.rotation.order = 'YXZ'; r.visible = false; this.rig.eyes.forEach((e) => eyes.add(this.rig, this, e)); root.add(r);
  }
  show(on) { this.dark = !on; this.rig.root.visible = on; }
  size(k) { this.k = k; this.S = this.F.S * k; this.rig.root.scale.setScalar(this.S); }
  get rad() { return this.F.rad * this.S / this.F.S; }
  /** 몸의 한 점을 바다 자리로 */
  point(q, o) { return this.rig.root.localToWorld(o.set(...q)); }
  /** 천천히 도는 동그라미 길. 작은 친구와 돌고래, 거북은 여기서 돌고 큰 친구는 몸만 조금씩 돌린다 */
  stay(home, mode = this.F.big ? 'hang' : 'loop') { this.home.copy(home); this.mode = mode; this.m = null; }
  /** 자리 to 까지 헤엄쳐 감. dur 초 */
  swim(to, dur, face = null) { this.m = { a: this.p.clone(), b: to.clone(), t: 0, dur, face, y0: this.yaw }; this.mode = 'way'; }
  step(dt, t) {
    const F = this.F, P = this.p; this.at += dt; let face = this.yaw, pitch = 0, k = 1.6, sp = F.sp;
    if (this.mode === 'loop') { const a = 1.25 * this.k * (F.len > 2 ? 1.15 : 0.95), b = 0.62 * a, v = (F.len > 2 ? 0.95 : 0.7) * this.k, s = sin(this.ang), c = cos(this.ang), d = this.side; this.ang += (dt * v) / hypot(a * s, b * c); U.set(this.home.x + d * a * cos(this.ang), this.home.y + 0.14 * sin(this.ang * 2), this.home.z + b * sin(this.ang)); face = atan2(-d * a * s, b * c); P.lerp(U, 1 - exp(-2.4 * dt)); k = 3.2; }
    else if (this.mode === 'hang') { face = this.side * (PI / 2 - 0.42 + 0.52 * sin(t * 0.33 + this.seed)); U.copy(this.home); U.x += this.side * 0.32 * this.k * sin(t * 0.41 + this.seed * 2); U.y += 0.12 * sin(t * 0.7 + this.seed); W.copy(U).sub(P).multiplyScalar(1.6).clampLength(0, 1.1); P.addScaledVector(W, dt); k = 1.1; }
    else if (this.mode === 'post') { face = this.side * 0.95; U.copy(this.home); U.y += 0.06 * sin(t * 0.9 + this.seed); W.copy(U).sub(P).multiplyScalar(1.6).clampLength(0, 1.1); P.addScaledVector(W, dt); k = 1.6; }
    else if (this.mode === 'way') { const m = this.m; m.t += dt; const q = cl(m.t / m.dur), e = q * q * (3 - 2 * q), e2 = cl((m.t + 0.05) / m.dur), f = e2 * e2 * (3 - 2 * e2); W.lerpVectors(m.a, m.b, f); U.lerpVectors(m.a, m.b, e); P.copy(U); W.sub(U); const h = hypot(W.x, W.z), v = W.length() / 0.05; if (h > 0.004) face = atan2(W.x, W.z); if (m.face !== null && (q > 0.72 || h < 0.004)) face = m.face; pitch = cl(atan2(W.y, h + 0.012), -1.05, 1.05) * cl(v * 1.4); sp = F.sp * (0.9 + cl(v * 0.35, 0, 0.8)); k = 2.6; if (q >= 1) { this.m = null; this.mode = 'post'; this.home.copy(m.b); } }
    else if (this.mode === 'held') { face = this.face ?? this.yaw; }
    if (this.no > 0) { this.no = max(0, this.no - dt); face += 0.34 * sin(this.no * 9) * min(1, this.no); k = 4; }
    const y0 = this.yaw; this.yaw += cl(wrap(face - this.yaw) * k, -2.4, 2.4) * dt; this.yr = damp(this.yr, dt ? wrap(this.yaw - y0) / dt : 0, 5, dt); this.pitch = damp(this.pitch, this.lift ?? pitch, 2.6, dt); this.roll = damp(this.roll, cl(-this.yr * 0.16, -0.35, 0.35), 3, dt); this.sp = damp(this.sp, sp, 3, dt);
    const go = F.move; for (const q in this.w) this.w[q] = damp(this.w[q], q === go ? 1 : 0, 4, dt); this.glad = max(0, this.glad - dt); this.joy = damp(this.joy, this.glad > 0 ? 1 : 0.2, 4, dt); this.jab = max(0, this.jab - dt * 2.4); this.gulp = damp(this.gulp, this.puff ? 1 : 0, 9, dt); this.head.x = damp(this.head.x, this.no > 0 ? 0.4 * sin(this.no * 9) : 0.12 * sin(t * 0.6 + this.seed), 5, dt); this.look.x = 0.15 * sin(t * 0.5 + this.seed); this.look.y = 0.05; if ((this.blink -= dt) < -0.14) this.blink = 1.8 + random() * 3.6; this.lid = damp(this.lid, this.blink < 0 ? sin((-this.blink / 0.14) * PI) : 0, 24, dt);
    ACT[this.who](this, dt, t); const r = this.rig.root; r.position.copy(P); swell(P, U).multiplyScalar(0.05 * (this.mode === 'way' ? 0 : 1)); r.position.add(U); r.rotation.set(-this.pitch, this.yaw, this.roll);
  }
}
