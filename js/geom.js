// 조형 도구: 둥근 덩어리들을 매끈하게 이어 붙이는 sculpt, 지느러미 fin, 굵기가 변하는 막대 rod, 소라 껍데기 spiral.
// 모든 형상은 aF(지느러미 가로 위치, 뿌리→끝 0~1, 부위 번호)를 함께 가져서 재질이 무늬와 흔들림을 정한다.
import * as THREE from 'three';

export const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s)), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s = (s + 0x6d2b79f5) | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296));
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}

/** 타원 덩어리 */
export const ball = (c, r, col, fur = 1, sharp = 1) => ({ t: 0, c, r: Array.isArray(r) ? r : [r, r, r], col: new THREE.Color(col), fur, sharp });
/** 굵기가 변하는 막대 */
export const limb = (a, b, ra, rb, col, fur = 1) => ({ t: 1, a, b, ra, rb, col: new THREE.Color(col), fur, sharp: 1 });

/** 기울인 타원 덩어리 (rot: 라디안) */
export const egg = (c, r, rot, col) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).transpose().elements; return { t: 0, c, r, R: m, col: new THREE.Color(col), fur: 1, sharp: 1 }; };

function dist(o, x, y, z) {
  if (o.t === 0) {
    const [a, b, c] = o.r; let px = x - o.c[0], py = y - o.c[1], pz = z - o.c[2]; if (o.R) { const m = o.R, u = m[0] * px + m[4] * py + m[8] * pz, v = m[1] * px + m[5] * py + m[9] * pz; pz = m[2] * px + m[6] * py + m[10] * pz; px = u; py = v; }
    const k0 = Math.hypot(px / a, py / b, pz / c), k1 = Math.hypot(px / (a * a), py / (b * b), pz / (c * c));
    return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
  }
  const bx = o.b[0] - o.a[0], by = o.b[1] - o.a[1], bz = o.b[2] - o.a[2], px = x - o.a[0], py = y - o.a[1], pz = z - o.a[2];
  const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (o.ra + (o.rb - o.ra) * h);
}

/** 덩어리 목록 → 지오메트리 (position, normal, color, fur) */
export function sculpt(parts, { cell = 0.03, k = 0.08, cut = [], disp = null, paint = null } = {}) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const o of parts) for (let a = 0; a < 3; a++) {
    const m = o.t ? Math.min(o.a[a] - o.ra, o.b[a] - o.rb) : o.c[a] - (o.R ? Math.max(...o.r) : o.r[a]), M = o.t ? Math.max(o.a[a] + o.ra, o.b[a] + o.rb) : o.c[a] + (o.R ? Math.max(...o.r) : o.r[a]);
    lo[a] = Math.min(lo[a], m - cell * 3 - k * 0.5); hi[a] = Math.max(hi[a], M + cell * 3 + k * 0.5);
  }
  const f = (x, y, z) => {
    let d = 1e9;
    for (const o of parts) { const e = dist(o, x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; }
    if (disp && Math.abs(d) < 0.5) d += disp(x, y, z);
    for (const o of cut) { const e = -dist(o, x, y, z), h = Math.max(0.12 - Math.abs(d - e), 0) / 0.12; d = Math.max(d, e) + h * h * 0.03; }
    return d;
  };
  const n = lo.map((v, a) => Math.ceil((hi[a] - v) / cell) + 1), [nx, ny, nz] = n, S = [1, nx, nx * ny];
  const g = new Float32Array(nx * ny * nz);
  // 4칸 덩어리의 가운데 거리를 먼저 재서, 표면에서 먼 덩어리는 건너뜀
  const far = cell * 5.4 + (disp ? 0.12 : 0) + k * 0.1;
  for (let c = 0; c < nz; c += 4) for (let b = 0; b < ny; b += 4) for (let a = 0; a < nx; a += 4) {
    const d = f(lo[0] + (a + 1.5) * cell, lo[1] + (b + 1.5) * cell, lo[2] + (c + 1.5) * cell), skip = Math.abs(d) > far;
    for (let z = c; z < Math.min(c + 4, nz); z++) for (let y = b; y < Math.min(b + 4, ny); y++) for (let x = a; x < Math.min(a + 4, nx); x++) g[x + y * S[1] + z * S[2]] = skip ? d : f(lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell);
  }
  const id = new Int32Array(g.length).fill(-1), P = [], I = [];
  const corner = [0, 1, S[1], S[1] + 1, S[2], S[2] + 1, S[2] + S[1], S[2] + S[1] + 1];
  const edges = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) edges.push([a, a | b]);
  for (let c = 0; c < nz - 1; c++) for (let b = 0; b < ny - 1; b++) for (let a = 0; a < nx - 1; a++) {
    const q = a + b * S[1] + c * S[2]; let m = 0;
    for (let e = 0; e < 8; e++) if (g[q + corner[e]] < 0) m |= 1 << e;
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, w = 0;
    for (const [u, v] of edges) {
      const du = g[q + corner[u]], dv = g[q + corner[v]]; if (du < 0 === dv < 0) continue;
      const t = du / (du - dv); x += (u & 1) + ((v & 1) - (u & 1)) * t; y += ((u >> 1) & 1) + (((v >> 1) & 1) - ((u >> 1) & 1)) * t; z += (u >> 2) + ((v >> 2) - (u >> 2)) * t; w++;
    }
    id[q] = P.length / 3; P.push(lo[0] + (a + x / w) * cell, lo[1] + (b + y / w) * cell, lo[2] + (c + z / w) * cell);
  }
  for (let c = 1; c < nz - 1; c++) for (let b = 1; b < ny - 1; b++) for (let a = 1; a < nx - 1; a++) {
    const q = a + b * S[1] + c * S[2], d0 = g[q];
    for (let ax = 0; ax < 3; ax++) {
      if (d0 < 0 === g[q + S[ax]] < 0) continue;
      const B = S[(ax + 1) % 3], C = S[(ax + 2) % 3], v = [id[q], id[q - B], id[q - B - C], id[q - C]];
      if (v.includes(-1)) continue;
      if (d0 < 0) I.push(v[0], v[1], v[2], v[0], v[2], v[3]); else I.push(v[0], v[2], v[1], v[0], v[3], v[2]);
    }
  }
  const N = new Float32Array(P.length), Co = new Float32Array(P.length), F = new Float32Array(P.length / 3), h = cell * 0.5, col = new THREE.Color();
  for (let i = 0; i < P.length; i += 3) {
    let x = P[i], y = P[i + 1], z = P[i + 2];
    let gx = f(x + h, y, z) - f(x - h, y, z), gy = f(x, y + h, z) - f(x, y - h, z), gz = f(x, y, z + h) - f(x, y, z - h); const L = Math.hypot(gx, gy, gz) || 1;
    gx /= L; gy /= L; gz /= L; N.set([gx, gy, gz], i);
    let W = 0, r = 0, gg = 0, b = 0, fu = 0;
    for (const o of parts) { const w = Math.exp(-Math.max(-0.2, dist(o, x, y, z)) * (26 / Math.max(k * 8, 0.3)) * o.sharp); W += w; r += o.col.r * w; gg += o.col.g * w; b += o.col.b * w; fu += o.fur * w; }
    col.setRGB(r / W, gg / W, b / W); F[i / 3] = fu / W;
    if (paint) paint(col, x, y, z, gx, gy, gz);
    Co.set([col.r, col.g, col.b], i);
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  G.setAttribute('color', new THREE.BufferAttribute(Co, 3)); G.setAttribute('fur', new THREE.BufferAttribute(F, 1)); G.setIndex(I); G.userData.f = f; // 표면까지의 거리 함수: 나무를 오르는 동물이 발 디딜 곳을 찾는 데 씀
  return G;
}

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (c) => (c?.isColor ? c : new THREE.Color(c));

/** 색과 aF 를 채워 넣어 어떤 형상이든 합칠 수 있게 함. col: 색 또는 (색, x, y, z, nx, ny, nz) => void */
export function dress(g, col = null, part = 0) {
  const n = g.attributes.position.count, p = g.attributes.position, m = g.attributes.normal;
  if (col || !g.attributes.color) { const a = new Float32Array(n * 3), c = new THREE.Color('#fff'), f = typeof col === 'function'; if (!f && col) c.copy(C(col)); for (let i = 0; i < n; i++) { if (f) col(c, p.getX(i), p.getY(i), p.getZ(i), m.getX(i), m.getY(i), m.getZ(i)); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
  if (!g.attributes.aF) { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a[i * 3 + 2] = part; g.setAttribute('aF', new THREE.BufferAttribute(a, 3)); }
  for (const k in g.attributes) if (!['position', 'normal', 'color', 'aF', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k);
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i)); return g;
}
/** 여러 형상을 하나로 */
export function join(list) {
  const G = new THREE.BufferGeometry(), I = []; let base = 0;
  for (const g of list) { dress(g); for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + base); base += g.attributes.position.count; }
  for (const k of Object.keys(list[0].attributes)) { const s = list[0].attributes[k].itemSize, T = list[0].attributes[k].array.constructor, a = new T(base * s); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } G.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  G.setIndex(I); return G;
}
export const move = (g, p = [0, 0, 0], r = [0, 0, 0], s = 1) => g.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? V(...s) : V(s, s, s)));
const UP = V(0, 1, 0);
/** 양 끝이 둥글고 굵기가 변하는 막대 */
export function rod(a, b, ra, rb, col, seg = 9, part = 0, cap = 3) {
  const A = V(...a), B = V(...b), L = A.distanceTo(B), pts = [];
  for (let i = 0; i <= cap; i++) { const t = (i / cap) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, Math.sin(t) * ra), -Math.cos(t) * ra)); }
  for (let i = 0; i <= cap; i++) { const t = (i / cap) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(t) * rb), L + Math.sin(t) * rb)); }
  const g = new THREE.LatheGeometry(pts, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize())); g.translate(...a); return dress(g, col, part);
}
/** 점들을 지나는 굵기 변하는 관 */
export function vine(pts, r0, r1, col, n = 16, seg = 7, part = 0) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => (Array.isArray(p) ? V(...p) : p))), g = new THREE.TubeGeometry(cv, n, 1, seg), p = g.attributes.position, c = V(0, 0, 0);
  for (let i = 0; i <= n; i++) { cv.getPointAt(i / n, c); const r = r0 + (r1 - r0) * (i / n); for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r); } } return dress(g, col, part);
}
/** 지느러미: 뿌리 곡선과 끝 곡선 사이를 채움. thick 를 주면 도톰한 물갈퀴, bow 는 가운데가 휘는 정도 */
export function fin(root, tip, { nu = 14, nv = 6, cols = ['#fff', '#fff'], thick = 0, bow = [0, 0, 0], part = 0 } = {}) {
  const R = new THREE.CatmullRomCurve3(root.map((p) => V(...p))), T = new THREE.CatmullRomCurve3(tip.map((p) => V(...p))), cs = cols.map(C), c = new THREE.Color(), out = [];
  const nrm = T.getPoint(0.5).sub(R.getPoint(0.5)).cross(R.getPoint(1).sub(R.getPoint(0))).normalize(), a = V(0, 0, 0), b = V(0, 0, 0);
  for (const s of thick ? [1, -1] : [0]) {
    const P = [], K = [], F = [], I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv; R.getPoint(u, a); T.getPoint(u, b); a.lerp(b, v); const w = Math.sin(Math.PI * v); a.x += bow[0] * w; a.y += bow[1] * w; a.z += bow[2] * w; if (s) a.addScaledVector(nrm, s * thick * Math.sin(Math.PI * u) ** 0.6 * (1 - v ** 2) ** 0.7);
      P.push(a.x, a.y, a.z); const h = v * (cs.length - 1), q = Math.min(cs.length - 2, Math.floor(h)); c.copy(cs[q]).lerp(cs[q + 1], h - q); K.push(c.r, c.g, c.b); F.push(u, v, part);
      if (i < nu && j < nv) { const q0 = j * (nu + 1) + i, q1 = q0 + nu + 1; s < 0 ? I.push(q0, q0 + 1, q1, q0 + 1, q1 + 1, q1) : I.push(q0, q1, q0 + 1, q0 + 1, q1, q1 + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 3)); out.push(g);
  }
  return out.length > 1 ? join(out) : out[0];
}
/** 나선 껍데기. 꼭대기가 위(+y), 입구가 아래. 한 바퀴마다 grow 배 커짐 */
export function spiral({ turns = 5, grow = 1.8, c = 0.36, a = 0.4, b = 0.44, h = 1.5, nt = 150, nf = 22, knob = 0.16, knobs = 9, col = () => {}, part = 1 } = {}) {
  const P = [], I = [], F = []; const T = turns * Math.PI * 2;
  for (let i = 0; i <= nt; i++) { const th = (i / nt) * T, g = grow ** (i / nt * turns - turns); for (let j = 0; j <= nf; j++) { const f = (j / nf) * Math.PI * 2, sh = Math.max(0, Math.cos(f - 0.75)) ** 6, k = 1 + knob * sh * (0.35 + 0.65 * Math.max(0, Math.cos(th * knobs)) ** 2), r = Math.max(0.0005, g * (c + a * Math.cos(f) * k)); P.push(Math.cos(th) * r, g * (-h + b * Math.sin(f) * k) + h * 0.9, Math.sin(th) * r); F.push(i / nt, 0, part); if (i < nt && j < nf) { const q = i * (nf + 1) + j, w = q + nf + 1; I.push(q, q + 1, w, q + 1, w + 1, w); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 3)); g.userData.end = [Math.cos(T) * c, -h + h * 0.9, Math.sin(T) * c]; return dress(g, col, part);
}
export const orb = (c, r, col, part = 0, seg = 18) => dress(move(new THREE.SphereGeometry(1, seg, Math.ceil(seg * 0.7)), c, [0, 0, 0], r), col, part);
