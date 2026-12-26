// 멀리 지나가는 작은 물고기 떼. 앞장선 물고기의 길을 뒤따르며 줄줄이 굽이치고, 가끔 한데 모여 빙글 돌다 떠난다.
import * as THREE from 'three';
import { wet } from './water.js';
import { dress, join } from './geom.js';
const { sin, cos, PI, min, max, hypot, atan2, exp, random } = Math, rnd = (a, b) => a + random() * (b - a), wrap = (x) => atan2(sin(x), cos(x)), V3 = THREE.Vector3;

/** 작은 물고기 (길이 1, 앞이 +z). tall 몸 높이, wide 몸 두께 */
function minnow(tall, wide, back, side, belly, tail) {
  const g = new THREE.SphereGeometry(1, 10, 7).rotateX(PI / 2), p = g.attributes.position, B = new THREE.Color(back), S = new THREE.Color(side), W = new THREE.Color(belly);
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), q = z < 0 ? 1 - 0.55 * z * z : 1 - 0.12 * z; p.setXYZ(i, p.getX(i) * wide * q, p.getY(i) * tall * q, z * (z > 0 ? 0.3 : 0.5) + 0.12); } g.computeVertexNormals();
  dress(g, (c, x, y) => { const h = y / tall; h > 0 ? c.copy(S).lerp(B, min(1, h * 1.7)) : c.copy(S).lerp(W, min(1, -h * 1.8)); });
  const f = (pts, col) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.computeVertexNormals(); return dress(q, col); };
  return join([g, f([[0, 0, -0.32], [0, tall * 1.25, -0.62], [0, 0, -0.5], [0, -tall * 1.25, -0.62]], tail), f([[0, tall * 0.8, 0.12], [0, tall * 1.45, -0.06], [0, tall * 0.85, -0.2], [0, tall * 0.6, -0.1]], tail)]);
}

/** n 마리 수, size 크기, v 빠르기, len 떼 길이, r 떼 굵기, y·z 지나는 높이와 깊이, beat 꼬리 치는 빠르기 */
const KIND = [
  { n: 120, size: 0.72, v: 2.6, len: 8.5, r: 1.35, y: [5.6, 8.6], z: [-13, -9], beat: 15, geo: [0.13, 0.075, '#0f3f86', '#6fc3ee', '#f4fbff', '#2f6fb4'], first: 0.42 },
  { n: 60, size: 0.6, v: 1.8, len: 6, r: 1.15, y: [3.8, 6.4], z: [-11.5, -8], beat: 13, geo: [0.19, 0.08, '#ff7a2e', '#ffab3d', '#ffe39a', '#ffd23f'], first: 0.62 },
  { n: 75, size: 0.52, v: 2.1, len: 6.5, r: 1.0, y: [7.6, 10.4], z: [-10, -7], beat: 17, geo: [0.17, 0.08, '#7a3ddc', '#ff5fae', '#ffc4e2', '#ffd84f'], first: 0.3 },
];

export function buildSchools(scene) {
  const O = new THREE.Object3D(), T = new V3(), N = new V3(), U = new V3(); O.rotation.order = 'YXZ';
  const list = KIND.map((K, s) => {
    const g = minnow(...K.geo), ph = new THREE.InstancedBufferAttribute(new Float32Array(K.n * 2), 2); g.setAttribute('aP', ph);
    const m = new THREE.InstancedMesh(g, wet(new THREE.MeshStandardMaterial({ roughness: 0.3, vertexColors: true, side: THREE.DoubleSide }), { rim: 0.7, glow: 0.22, vhead: 'attribute vec2 aP;', // 몸을 따라 뒤로 갈수록 커지는 꼬리 물결
      bend: `{float k=clamp(.35-transformed.z,0.,1.);transformed.x+=sin(uT*${K.beat.toFixed(1)}*aP.y+aP.x+transformed.z*5.)*k*k*.17;}`,
      last: 'outgoingLight+=vec3(.75,.9,1.)*pow(saturate(dot(normal,normalize(vec3(.1,.75,.65)))),10.)*.4;', head: '' }), K.n);
    m.frustumCulled = false; scene.add(m);
    const fish = Array.from({ length: K.n }, (_, i) => { const a = random() * 2 * PI, q = Math.sqrt(random()), lag = K.len * (i + random()) / K.n, th = sin(PI * (0.12 + 0.82 * lag / K.len)) ** 0.7; ph.setXY(i, random() * 6.28, rnd(0.85, 1.2)); return { lag, a: cos(a) * q * K.r * th, b: sin(a) * q * K.r * th * 0.72, s: K.size * rnd(0.82, 1.2), e: random() * 20, p: new V3(0, -50, 0), f: new V3(), yaw: 0, pitch: 0, roll: 0, on: false }; });
    const S = { K, m, fish, head: 0, wait: 0, path: null, len: 0 }; plan(S, s % 2 ? -1 : 1); S.head = S.len * K.first; return S;
  });

  /** 이번에 지나갈 길. 화면 밖에서 들어와 굽이굽이 가로지르고, 셋 중 하나는 가운데서 소용돌이치다 나감 */
  function plan(S, dir) {
    const K = S.K, y = rnd(...K.y), z = rnd(...K.z), pts = [], X = 31, swirl = random() < 0.36, cx = rnd(-7, 7), R = K.len / 4.4;
    pts.push(new V3(-dir * X, y + rnd(-1, 1), z - 2), new V3(-dir * 19, y + rnd(-0.8, 0.8), z + rnd(-1, 1)));
    if (swirl) { pts.push(new V3(cx - dir * (R + 3.4), y, z)); for (let i = 0; i <= 14; i++) { const a = (i / 14) * 2 * PI * 1.75; pts.push(new V3(cx - dir * R * cos(a) * 1.25, y + 0.5 * sin(a * 0.5) + i * 0.05, z - R * sin(a) * 0.8)); } pts.push(new V3(cx + dir * (R + 4.5), y + 0.8, z + 0.6)); } else for (let i = -1; i <= 1; i++) pts.push(new V3(dir * i * 9 + rnd(-1.5, 1.5), y + rnd(-1.1, 1.1), z + rnd(-1.4, 1.4)));
    pts.push(new V3(dir * 21, y + rnd(-1, 1), z), new V3(dir * X, y + rnd(-1, 1), z - 2));
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); S.path = c.getSpacedPoints(260); S.len = c.getLength(); S.dir = dir; S.head = 0;
  }
  const on = (S, d, p, t) => { const n = S.path.length - 1, u = min(n - 1e-3, max(0, (d / S.len) * n)), i = Math.floor(u); p.copy(S.path[i]).lerp(S.path[i + 1], u - i); t.copy(S.path[i + 1]).sub(S.path[i]).normalize(); if (d < 0) p.addScaledVector(t, d); };

  return { list, update(dt, t, crew) {
    for (const S of list) {
      const K = S.K; if (S.wait > 0) { S.m.visible = false; if ((S.wait -= dt) <= 0) plan(S, random() < 0.5 ? 1 : -1); continue; } S.m.visible = true; S.head += K.v * (1 + 0.28 * sin(t * 0.55 + K.n)) * dt; if (S.head - K.len > S.len) { S.wait = rnd(0.5, 5); continue; }
      const breathe = 1 + 0.22 * sin(t * 0.6 + K.n) + 0.12 * sin(t * 1.33);
      S.fish.forEach((f, i) => {
        const d = S.head - f.lag * (1 + 0.1 * sin(t * 0.45 + 1)); on(S, d, U, T); N.set(T.z, 0, -T.x).normalize(); const sw = 0.75 + 0.35 * sin(t * 0.9 - f.lag * 0.8), w = 0.12 * sin(t * 1.7 + f.e);
        U.addScaledVector(N, f.a * breathe * sw + w); U.y += f.b * breathe + 0.1 * sin(t * 1.3 + f.e * 2) + 0.16 * sin(t * 1.1 - f.lag * 0.9);
        // 큰 친구가 다가오면 그 둘레로 갈라졌다 다시 모임
        for (const a of crew) if (a.rad > 0.9 && a.p.z < -2.5) { const x = f.p.x - a.p.x, y = f.p.y - a.p.y, z = f.p.z - a.p.z, q = hypot(x, y, z) || 1, r = a.rad + 1.7; if (q < r) { const k = ((r - q) / q) * 6 * dt; f.f.x += x * k; f.f.y += y * k; f.f.z += z * k; } } f.f.multiplyScalar(exp(-1.3 * dt)); U.add(f.f);
        if (!f.on || f.p.distanceToSquared(U) > 9) { f.p.copy(U); f.yaw = atan2(T.x, T.z); f.on = true; } T.copy(U).sub(f.p).divideScalar(max(dt, 1e-3)); f.p.copy(U); const h = hypot(T.x, T.z), k = 1 - exp(-7 * dt), dy = h > 0.1 ? wrap(atan2(T.x, T.z) - f.yaw) : 0;
        f.yaw += dy * k; f.pitch += (max(-0.7, min(0.7, atan2(T.y, max(h, 0.3)))) - f.pitch) * k; f.roll += (max(-0.7, min(0.7, -dy * 1.5)) + 0.35 * sin(t * 1.5 - f.lag * 1.1) - f.roll) * k;
        O.position.copy(f.p); O.rotation.set(-f.pitch, f.yaw, f.roll); O.scale.setScalar(f.s); O.updateMatrix(); S.m.setMatrixAt(i, O.matrix);
      }); S.m.instanceMatrix.needsUpdate = true;
    }
  } };
}
