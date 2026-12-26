// 집 없이 바다를 지나다니는 손님들. 큰 고래는 1분에 한 번 먼바다를 가로지르고, 해마 셋은 해초에서 해초로 떠다닌다.
import * as THREE from 'three';
import { sculpt, ball, limb, rod, fin, orb, dress } from './geom.js';
import { Rig, skin, between } from './rig.js';
import { bubbles, near } from './water.js';
import { land, SOLID } from './seabed.js';
import { PERCH, perchAt } from './weeds.js';
const { sin, cos, abs, max, min, PI, hypot, exp, atan2, random } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, bump = (x, a, b) => ss(a, a + (b - a) * 0.35, x) * (1 - ss(a + (b - a) * 0.65, b, x));
const rnd = (a, b) => a + random() * (b - a), wrap = (x) => atan2(sin(x), cos(x)), R = (b, x = 0, y = 0, z = 0) => b.rotation.set(x, y, z), V3 = THREE.Vector3, U = new V3(), T = new V3();
/** 몸 표면 위의 점: 축 위의 c 에서 d 쪽으로 나아가다 살갗을 만난 자리 */
const skinAt = (g, c, d, out = 0) => { const f = g.userData.f; let s = 0; for (let i = 0; i < 200 && f(c[0] + d[0] * s, c[1] + d[1] * s, c[2] + d[2] * s) < 0; i++) s += 0.01; s += out; return [c[0] + d[0] * s, c[1] + d[1] * s, c[2] + d[2] * s]; };
/** 눈 깜빡임 0~1 */
const blink = (t, e) => { const q = (t + e * 3.7) % (4.6 + e); return q < 0.22 ? sin((q / 0.22) * PI) : 0; };

// ── 혹등고래 (모형 길이 6.3)
function whale() {
  const r = new Rig([['root', null, 0, 0, 0], ['neck', 'root', 0, -0.02, 1.0], ['head', 'neck', 0, -0.05, 1.7], ['t1', 'root', 0, 0.02, -0.55], ['t2', 't1', 0, 0.05, -1.25], ['t3', 't2', 0, 0.08, -1.95], ['fl', 't3', 0, 0.1, -2.7], ['pL', 'root', 0.62, -0.36, 1.0], ['pL2', 'pL', 1.25, -0.64, 0.5], ['pR', 'root', -0.62, -0.36, 1.0], ['pR2', 'pR', -1.25, -0.64, 0.5]]), sp = r.spine(['neck', 'head'], ['t1', 't2', 't3', 'fl']);
  const g = sculpt([ball([0, 0, 0.65], [0.88, 0.84, 1.8], '#fff'), limb([0, 0.02, 1.3], [0, -0.08, 2.3], 0.72, 0.42, '#fff'), ball([0, -0.32, 1.4], [0.72, 0.6, 1.3], '#fff'), limb([0, 0.02, -0.4], [0, 0.1, -2.95], 0.68, 0.12, '#fff')], { cell: 0.066, k: 0.3 });
  for (let i = 0; i < 9; i++) for (const s of i % 3 === 1 ? [0] : [1, -1]) { const z = 1.55 + i * 0.105, a = s ? 0.5 + (i % 2) * 0.35 : PI / 2, p = skinAt(g, [0, -0.04, z], [cos(a) * (s || 1), sin(a), 0], -0.012), q = 0.042 - i * 0.0012; r.add(orb(p, [q, q * 0.8, q], '#fff', 3, 8), sp); } // 머리의 동글동글한 혹
  const eye = skinAt(g, [0, 0.03, 1.33], [1, 0, 0], -0.035); r.add(dress(g), sp);
  r.add(fin([[0, 0.6, -0.72], [0, 0.55, -0.98], [0, 0.42, -1.3]], [[0, 0.8, -1.12], [0, 0.82, -1.22], [0, 0.66, -1.3]], { thick: 0.07, nv: 6, bow: [0, 0.03, 0.03] }), sp);
  for (const s of [1, -1]) {
    const m = (l) => l.map(([x, y, z]) => [x * s, y, z]), n = s > 0 ? 'pL' : 'pR';
    r.add(fin(m([[0.6, -0.28, 1.28], [0.66, -0.37, 1.02], [0.6, -0.42, 0.74]]), m([[1.86, -0.92, 0.0], [2.08, -1.0, -0.26], [1.8, -0.94, -0.22]]), { thick: 0.09, nv: 14, nu: 16, bow: [0.1, 0.05, 0.16] }), between(n, n + '2', (x) => (abs(x) - 0.95) / 0.6));
    r.add(fin(m([[0.02, 0.1, -2.6], [0.05, 0.1, -2.85], [0, 0.1, -3.08]]), m([[0.98, 0.1, -3.3], [1.32, 0.12, -3.6], [0.72, 0.1, -3.46]]), { thick: 0.075, nv: 10, nu: 14, bow: [0.05, 0, 0.12] }), (x, y, z) => { const v = ss(-2.4, -2.75, z); return [['t3', 1 - v], ['fl', v]]; });
  }
  r.build(skin(`float n=vn(p*2.6),fi=step(.001,F.y),my=-.2-.08*sin(clamp((2.6-p.z)/1.3,0.,1.)*3.1416)+.15*smoothstep(1.62,1.3,p.z),ed=mix(-.24-.16*smoothstep(-.2,-2.,p.z),my-.01,smoothstep(1.1,1.4,p.z));
    c=mix(uA,uA*.6,smoothstep(.05,.8,p.y));c=mix(c,uB,smoothstep(ed+.42,ed+.02,p.y)*.75);c*=.9+.2*vn(p*5.);c=mix(c,uB*1.25,smoothstep(.72,.82,vn(p*10.))*.5*smoothstep(-.6,.9,p.z));
    float w=smoothstep(ed+.03,ed-.05,p.y+.07*(n-.5)*step(p.z,1.2))*(1.-fi);c=mix(c,vec3(.92,.96,1.),w);c=mix(c,vec3(.42,.6,.76),smoothstep(.17,.05,abs(fract(atan(p.x,-p.y-.02)*4.6)-.5))*w*smoothstep(-.75,-.2,p.z)*.85);
    if(F.z>2.5)c=mix(uB,vec3(.8,.92,1.),.35);c=mix(c,mix(mix(uA*.75,uB,smoothstep(.0,1.,F.y)*.7),vec3(.92,.96,1.),smoothstep(.09,.0,min(F.x,1.-F.x))*.55+smoothstep(.86,1.,F.y)*.5),fi);
    c=mix(c,vec3(.03,.06,.13),smoothstep(.026,.012,abs(p.y-my))*smoothstep(1.28,1.36,p.z)*(1.-fi)*step(F.z,2.5));float ey=length(vec2(p.z-1.33,p.y-.04));c=mix(c,uB*1.15,smoothstep(.3,.16,ey)*.7*step(.3,abs(p.x))*(1.-w));c+=vec3(.3,.05,.09)*exp(-pow(length(vec2(p.z-1.47,p.y+.09))*7.5,2.))*step(.3,abs(p.x));`, { A: '#2a63a4', B: '#7db4dc', rough: 0.4, rays: 0, flap: 0.012, rim: 1.3, scale: 'vn(p*7.)', amount: 0.03 }));
  r.mesh.castShadow = false; r.eyes = [1, -1].map((s) => ({ p: [s * eye[0], eye[1], eye[2]], r: 0.125, dir: [s, 0.02, 0.34], iris: '#2a4468', lid: '#4f88bd', big: 1.05 })); return r;
}
/** 1분에 한 번 가로지름. 지날 때마다 느긋이 활공, 몸을 기울여 인사, 크게 오르내리기 가운데 하나 */
function Whale(scene, eyes) {
  const S = 3.15, clear = { value: 30 }, rig = whale(), b = rig.b, a = { rig, lid: 0, joy: 0.25, look: { x: 0, y: 0 } }; rig.root.scale.setScalar(S); rig.root.rotation.order = 'YXZ'; rig.eyes.forEach((e) => eyes.add(rig, a, e)); scene.add(rig.root);
  const m = rig.mesh.material, old = m.onBeforeCompile; m.onBeforeCompile = (q) => { old(q); q.uniforms.uNear = clear; }; // 멀리 있어도 모습이 또렷하도록 물안개를 조금 늦게 입힘
  const s = { a, due: 9, on: false, n: -1, x: 0, X: 37, dir: -1, y: 9.4, ph: 0, breath: 3, yaw: 0, life: 0, go() { s.due = 0; } }, hide = () => { rig.root.position.set(0, -80, -140); }; hide();
  s.update = (dt, t, cam) => {
    s.life += dt; if ((s.due -= dt) <= 0 && !s.on) { s.due = 60; s.on = true; s.n++; s.dir = -s.dir; s.X = max(37, 47 * 0.287 * cam.aspect + 13); s.x = -s.X; s.y = rnd(9, 9.8); s.f = random() * 6; s.yaw = 0; }
    rig.mesh.visible = s.on || s.life < 1; if (!s.on) return; clear.value = near.value + 9;
    const u = (s.x / s.X + 1) / 2, k = s.n % 3, greet = k === 1 ? bump(u, 0.3, 0.72) : 0, swoop = k === 2 ? 1 : 0;
    // 꼬리를 한 번 내리칠 때마다 스르르 밀려 나가고, 몇 번 찬 뒤에는 미끄러짐
    const air = 0.3 + 0.7 * ss(-0.5, 0.4, sin(t * 0.33 + s.f)); s.ph += dt * (1.25 + 0.25 * air); const p = s.ph, A = 0.17 * air + 0.035, L = (q) => sin(p - q) * A; s.x += dt * (2.45 + 0.45 * air * max(0, sin(p - 0.4)) - 0.35 * greet);
    if (s.x > s.X) { s.on = false; hide(); return; }
    const at = (x, o) => o.set(x * s.dir, s.y + (0.5 + 0.9 * swoop) * sin(x * (0.1 + 0.05 * swoop) + s.f) + 0.12 * sin(t * 0.7), -18.5 - 6 * (x / s.X) ** 2); at(s.x, U); at(s.x + 0.6, T).sub(U);
    const yaw = atan2(T.x, T.z), pitch = atan2(T.y, hypot(T.x, T.z)); rig.root.position.copy(U); rig.root.rotation.set(-pitch + L(-0.6) * 0.18, yaw + 0.2 * greet * s.dir, -s.dir * (0.1 + 0.62 * greet) + 0.05 * sin(t * 0.41));
    R(b.root, L(-0.9) * 0.2); b.root.position.y = -L(0.2) * 0.25; R(b.neck, -L(-0.3) * 0.3, 0.05 * sin(t * 0.37), 0); R(b.head, -L(0) * 0.35 - 0.06 * greet, 0.07 * sin(t * 0.37 + 0.5) - 0.12 * greet * s.dir, 0); R(b.t1, L(0.6) * 0.55); R(b.t2, L(1.2) * 0.9); R(b.t3, L(1.9) * 1.25); R(b.fl, L(2.8) * 1.8);
    for (const [n, q] of [['pL', 1], ['pR', -1]]) { const near = q === -s.dir ? 1 : 0, wave = greet * near; R(b[n], 0.12 * sin(t * 0.8 + q), q * (0.12 + 0.1 * sin(t * 0.63 + q)), q * (0.16 * sin(t * 0.8) + 0.08 + wave * (0.55 + 0.34 * sin(t * 2.3)))); R(b[n + '2'], 0, q * 0.12 * sin(t * 0.63 + q - 0.8), q * (0.2 * sin(t * 0.8 - 0.9) + wave * (0.2 + 0.4 * sin(t * 2.3 - 0.8)))); }
    a.lid = max(blink(t * 0.6, 1.3), 0.1); a.joy = 0.2 + 0.7 * greet; a.look.x = 0.12 * sin(t * 0.5); a.look.y = -0.1 - 0.08 * sin(t * 0.33);
    if ((s.breath -= dt) < 0) { s.breath = rnd(3.5, 7); b.head.getWorldPosition(U); U.y += 2.2; bubbles(U, 10, 0.24, 0.4, [s.dir * 0.8, 0.5, 0]); }
  };
  return s;
}

// ── 해마 (모형 키 2.1, 꼬리는 곧게 만들어 두고 자세에서 말아 올림)
const TAIL = [-0.22, -0.4, -0.57, -0.73, -0.88, -1.02, -1.15], CURL = [0.12, 0.3, 0.62, 0.98, 1.2, 1.3, 1.3];
function seahorse(A, B, C) {
  const r = new Rig([['root', null, 0, 0, 0], ['chest', 'root', 0, 0.24, 0.01], ['neck', 'chest', 0, 0.46, 0], ['head', 'neck', 0, 0.66, 0.02], ...TAIL.map((y, i) => ['t' + (i + 1), i ? 't' + i : 'root', 0, y, 0]), ['d', 'root', 0, -0.02, -0.15], ['eL', 'head', 0.12, 0.68, -0.03], ['eR', 'head', -0.12, 0.68, -0.03]]);
  const K = [['head', 0.76], ['neck', 0.52], ['chest', 0.3], ['root', 0.02], ...TAIL.map((y, i) => ['t' + (i + 1), y - 0.075])], sp = (x, y, z) => { y += max(0, z - 0.13) * 1.6 * ss(0.5, 0.62, y); if (y >= K[0][1]) return [['head', 1]]; for (let i = 1; i < K.length; i++) if (y >= K[i][1]) { const t = ss(K[i][1], K[i - 1][1], y); return [[K[i][0], 1 - t], [K[i - 1][0], t]]; } return [['t7', 1]]; };
  const g = sculpt([ball([0, 0, 0.05], [0.185, 0.3, 0.205], '#fff'), ball([0, 0.27, 0.03], [0.14, 0.2, 0.15], '#fff'), limb([0, 0.38, 0], [0, 0.66, 0], 0.105, 0.105, '#fff'), ball([0, 0.82, 0.06], [0.19, 0.18, 0.2], '#fff'), ball([0, 0.745, 0.17], [0.135, 0.1, 0.1], '#fff'), limb([0, 0.74, 0.24], [0, 0.725, 0.37], 0.066, 0.052, '#fff'), ball([0, 0.722, 0.39], [0.066, 0.058, 0.036], '#fff'), limb([0, -0.2, 0], [0, -1.3, 0], 0.135, 0.022, '#fff')], { cell: 0.03, k: 0.07 });
  const eye = skinAt(g, [0, 0.845, 0.13], [1, 0, 0], -0.038);
  for (let i = 0; i < 12; i++) { const y = 0.5 - i * 0.125, p = skinAt(g, [0, y, 0], [0, 0, -1], -0.012), l = 0.062 * (1 - i * 0.055); if (y < 0.2 && y > -0.22) continue; r.add(rod(p, [0, p[1] + l * 0.35, p[2] - l], 0.02 * (1 - i * 0.05), 0.007, '#fff', 6, 3), sp); } // 등의 작은 돌기
  for (const [x, z, l] of [[0, 0.06, 0.15], [0.055, 0.02, 0.125], [-0.055, 0.02, 0.125], [0.03, -0.05, 0.1], [-0.03, -0.05, 0.1]]) r.add(rod([x * 0.6, 0.97, z * 0.7], [x * 1.9, 0.97 + l, z * 1.3 - 0.02], 0.03, 0.026, '#fff', 7, 3), 'head'); // 왕관
  r.add(dress(g), sp); r.add(fin([[0, 0.17, -0.12], [0, -0.02, -0.14], [0, -0.2, -0.11]], [[0, 0.22, -0.34], [0, 0.03, -0.43], [0, -0.17, -0.38]], { nu: 16, nv: 6 }), 'd');
  for (const s of [1, -1]) r.add(fin([[0.14 * s, 0.77, -0.04], [0.12 * s, 0.63, -0.03]], [[0.29 * s, 0.85, -0.14], [0.33 * s, 0.72, -0.17], [0.25 * s, 0.58, -0.13]], { nu: 9, nv: 5 }), s > 0 ? 'eL' : 'eR');
  r.build(skin(`float fi=step(.001,F.y),rg=abs(fract(p.y*12.5)-.5),hd=smoothstep(.58,.68,p.y);c=mix(uA,uB,smoothstep(.05,.2,p.z)*(1.-hd)*.9);c=mix(c,uB,hd*smoothstep(.79,.69,p.y)*.75);c*=mix(.86+.18*smoothstep(.04,.26,rg),1.,hd);c=mix(c,vec3(1.,.97,.88),smoothstep(.035,.02,length(vec2(fract(p.y*12.5)-.5,(fract(atan(p.x,-p.z)*1.6)-.5)*1.4)*.12))*(1.-hd)*smoothstep(.06,-.04,p.z)*.75);
    if(F.z>2.5&&F.z<3.5)c=uC;c=mix(c,mix(uC,vec3(1.,.97,.86),smoothstep(.55,1.,F.y)*.6),fi);c+=vec3(.36,.03,.08)*exp(-pow(length(vec2(p.z-.215,p.y-.735))*17.,2.))*step(.07,abs(p.x))*(1.-fi);c=mix(c,vec3(.35,.1,.08),smoothstep(.008,.003,abs(p.y-.7-5.*(.415-p.z)*(.415-p.z)))*step(.31,p.z)*(1.-fi));c=mix(c,uC,smoothstep(.99,1.03,p.y)*(1.-fi));`, { A, B, rough: 0.42, rays: 7, flap: 0.02, rim: 0.9, scale: '.5+.5*cos(p.y*78.54)*smoothstep(.68,.58,p.y)', amount: 0.014, uni: { uC: { value: new THREE.Color(C) } } }));
  r.eyes = [1, -1].map((s) => ({ p: [s * eye[0], eye[1], eye[2]], r: 0.1, dir: [s, 0.08, 0.5], iris: '#4a2a18', lid: A, big: 1.12 })); return r;
}
export class Horse {
  constructor(scene, eyes, i, S, cols) { this.rig = seahorse(...cols); this.who = 'seahorse'; this.kind = 'seahorse'; this.rad = 0.6 * S; this.i = i; this.S = S; this.lid = 0; this.joy = 0.3; this.look = { x: 0, y: 0 }; this.p = new V3(); this.v = new V3(); this.off = new V3(); this.to = new V3(); this.from = new V3(); this.e = 1 + i * 1.7; this.yaw = this.face = 0; this.curl = 1; this.lean = 0; this.mode = 'hold'; this.at = 0; this.dur = rnd(5, 9); this.jab = 0; this.last = null; this.spin = 0; this.turns = 0; const r = this.rig.root; r.scale.setScalar(S); r.rotation.order = 'YXZ'; this.rig.eyes.forEach((q) => eyes.add(this.rig, this, q)); scene.add(r); }
  /** 다음에 붙잡을 해초. 어른은 멀리, 아기는 어른 가까이 */
  choose(all) { const used = all.filter((h) => h !== this).map((h) => h.perch), free = PERCH.filter((q) => q !== this.perch && !used.includes(q)), k = this.i === 2 ? all[0].perch : null, d = (q, o) => hypot(q.x - o.x, q.z - o.z); const near = k ? free.sort((a, b) => d(a, k) - d(b, k)).slice(0, 2) : free.filter((q) => d(q, this.p) > 5 && d(q, this.p) < 15); this.perch = (near.length ? near : free)[(random() * (near.length || free.length)) | 0]; }
  /** 꼬리가 줄기를 감는 자리에서 몸의 자리 구하기 */
  hang(t, o) { perchAt(this.perch, t, o); const c = 0.1 * this.S; o.x -= sin(this.face) * c; o.z -= cos(this.face) * c - 0.06; o.y += 0.72 * this.S; return o; }
  /** 자리 o 로 부드럽게. 아무리 멀어도 느긋한 속도를 넘지 않음 */
  ease(o, k, dt) { T.copy(o).sub(this.p).multiplyScalar(min(1, k * dt)); this.p.add(T.clampLength(0, 1.5 * dt)); }
  step(dt, t, all, crew) {
    this.all = all; this.at += dt; const S = this.S, m = this.held ? 'held' : this.lure ? 'lure' : this.mode, k = cl(this.at / this.dur); let curl = 1, lean = 0;
    if (m === 'held') curl = 0.85 + 0.15 * sin(t * 1.3); else if (m === 'lure') { this.lure(this, dt, t, {}); curl = 0.8; lean = 0.12; } else
    if (m === 'hold') { this.ease(this.hang(t, U), 5, dt); this.v.set(0, 0, 0); if (random() < dt * 0.35 && this.jab <= 0) this.jab = 1; lean = 0.1 * sin(t * 0.9 + this.e); if (this.at > this.dur) this.set(random() < 0.35 ? 'bob' : random() < 0.5 ? 'twirl' : 'go', all); }
    else if (m === 'bob') { U.copy(this.from); U.y += 0.5 * S * (1 - cos(k * 6 * PI)) * 0.5 + 0.35 * k; this.ease(U, 5, dt); curl = 0.68 + 0.4 * cos(k * 6 * PI); if (k >= 1) this.set('go', all); }
    else if (m === 'twirl') { const q = ss(0, 1, k); this.spin = q * this.turns * 2 * PI; U.copy(this.from); U.x += 0.28 * S * sin(this.spin); U.z += 0.28 * S * (1 - cos(this.spin)); U.y += 1.3 * q; this.ease(U, 6, dt); curl = 0.9 - 0.3 * sin(k * PI); if (k >= 1) { this.yaw += this.spin; this.spin = 0; this.set('go', all); } }
    else {
      // 떠가기: 살짝 솟았다가 내려앉는 활 모양 길. 등지느러미로 밀고 숨 쉬듯 오르내림
      this.hang(t, this.to); T.copy(this.to).sub(this.p); const d = hypot(T.x, T.z), far = hypot(this.to.x - this.from.x, this.to.z - this.from.z) || 1, q = cl(1 - d / far), y = this.from.y + (this.to.y - this.from.y) * ss(0, 1, q) + sin(q * PI) * min(1.9, far * 0.17) + 0.16 * sin(t * 1.5 + this.e); T.y = (y - this.p.y) * 1.2; const sp = min(0.95, 0.22 + d * 0.5) * (0.85 + 0.25 * sin(t * 1.5 + this.e)); if (d > 0.01) { T.x *= sp / d; T.z *= sp / d; }
      for (const o of SOLID) { if (this.p.y > o[3] + 0.9) continue; const x = this.p.x - o[0], z = this.p.z - o[1], h = hypot(x, z) || 1, r = o[2] + 0.75; if (h < r) { const f = ((r - h) / h) * 1.6; T.x += x * f - z * f * 0.5; T.z += z * f + x * f * 0.5; T.y += 0.7; } }
      this.v.lerp(T, min(1, 1.8 * dt)); this.p.addScaledVector(this.v, dt); curl = 0.8 + 0.16 * sin(t * 1.5 + this.e); lean = 0.3 * cl(hypot(this.v.x, this.v.z) / 0.9); if (hypot(this.v.x, this.v.z) > 0.12 && d > 0.6) this.face += wrap(atan2(this.v.x, this.v.z) - this.face) * min(1, 2 * dt); if ((d < 0.25 && abs(this.to.y - this.p.y) < 0.35) || this.at > 45) this.set('hold', all);
    }
    // 큰 친구가 지나가면 살랑 비켜 줌
    U.set(0, 0, 0); if (!this.held && !this.lure) for (const a of crew) { const x = this.p.x - a.p.x, y = this.p.y - a.p.y, z = this.p.z - a.p.z, h = hypot(x, y, z) || 1, r = a.rad + 0.75 * S; if (h < r) { const f = ((r - h) / h) * 2.6; U.x += x * f; U.y += y * f; U.z += z * f; } } if (!this.held && !this.lure) for (const o of all) if (o !== this && !o.held) { const x = this.p.x - o.p.x, z = this.p.z - o.p.z, h = hypot(x, z) || 1, r = 0.62 * (S + o.S); if (h < r && abs(this.p.y - o.p.y) < 1.6) { const f = ((r - h) / h) * 1.8; U.x += x * f; U.z += z * f; } } this.off.lerp(U.clampLength(0, 1.5), min(1, 4 * dt)); this.p.addScaledVector(this.off, dt); if (!this.held) this.p.y = max(this.p.y, land(this.p.x, this.p.z) + 0.95 * S);
    this.yaw += wrap(this.face - this.yaw) * min(1, 2.6 * dt); const e = 1 - exp(-3 * dt); this.curl += (curl - this.curl) * e; this.lean += (lean - this.lean) * e; this.jab = max(0, this.jab - dt * 1.6); this.pose(t);
  }
  /** 낚시가 끝나 다시 해초를 찾아감 */
  free() { this.held = false; this.lure = null; this.off.set(0, 0, 0); this.v.set(0, 0, 0); this.set('go', this.all); }
  set(m, all) { this.mode = m; this.at = 0; this.from.copy(this.p); if (m === 'hold') { this.dur = rnd(9, 17); if (abs(sin(this.face)) < 0.75) this.face = (sin(this.face) < 0 ? -1 : 1) * rnd(0.9, 1.35); } if (m === 'bob') this.dur = rnd(5, 7); if (m === 'twirl') { this.dur = rnd(4.5, 6); this.turns = random() < 0.5 ? 1 : -1; } if (m === 'go') this.choose(all); }
  pose(t) {
    const b = this.rig.b, r = this.rig.root, e = this.e, hold = this.mode === 'hold', j = sin(cl(this.jab) * PI), sw = sin(t * 1.5 + e); r.position.copy(this.p); r.rotation.set(this.lean, this.yaw + this.spin, 0.07 * sin(t * 0.8 + e));
    R(b.root, 0.04 * sw); R(b.chest, -0.2 + 0.05 * sin(t * 1.5 + e - 0.5), 0, 0.05 * sin(t * 0.9 + e)); R(b.neck, 0.27 - 0.22 * j, 0.22 * sin(t * 0.53 + e) * (hold ? 1 : 0.4), 0); R(b.head, 0.24 - this.lean * 0.6 + 0.42 * j + 0.06 * sin(t * 1.1 + e), 0.3 * sin(t * 0.53 + e - 0.6) * (hold ? 1 : 0.4), 0.08 * sin(t * 0.7 + e));
    CURL.forEach((c, i) => R(b['t' + (i + 1)], -c * this.curl + 0.07 * sin(t * 1.5 + e - i * 0.5) * (1.2 - this.curl), 0, 0.05 * sin(t * 1.1 + e - i * 0.6) * (1.2 - this.curl)));
    b.d.rotation.y = 0.34 * sin(t * 19 + e); b.eL.rotation.y = 0.35 * sin(t * 15 + e); b.eR.rotation.y = -0.35 * sin(t * 15 + e + 0.4); this.lid = blink(t, e); this.joy = this.mode === 'twirl' ? 0.8 : 0.3; this.look.x = 0.25 * sin(t * 0.53 + e - 0.2); this.look.y = 0.12 * sin(t * 0.71 + e);
  }
}

export function buildVisitors(scene, eyes) {
  const whale = Whale(scene, eyes), horses = [[1.36, ['#ffa514', '#ffe88a', '#ff5f38']], [1.2, ['#ff4f86', '#ffc3d3', '#ffb42e']], [0.86, ['#22b8a0', '#c4f7dc', '#ff7fb0']]].map(([S, c], i) => new Horse(scene, eyes, i, S, c));
  const first = [...PERCH].sort((a, b) => b.z - a.z), start = [first.find((q) => q.x > -4 && q.x < 4) || first[0]]; start.push(first.find((q) => q.x > 6 && !start.includes(q)) || first[1]); start.push([...PERCH].filter((q) => !start.includes(q)).sort((a, b) => hypot(a.x - start[0].x, a.z - start[0].z) - hypot(b.x - start[0].x, b.z - start[0].z))[0]);
  horses.forEach((h, i) => { h.perch = start[i]; h.face = h.yaw = (i % 2 ? -1 : 1) * 1.1; h.hang(0, h.p); });
  return { whale, horses, update(dt, t, cam, crew) { whale.update(dt, t, cam); for (const h of horses) h.step(dt, t, horses, crew); } };
}
