// 바닥: 모래 물결무늬, 바위, 산호초. 집 다섯 채의 자리(SPOT)도 여기서 정한다.
import * as THREE from 'three';
import { sculpt, ball, limb, noise, rng, rod, fin, join, dress, move, V } from './geom.js';
import { matte, wet } from './water.js';
/** 팀마다의 자리 [x, z]. 앞뒤 지그재그 */
export const SPOT = { nemo: [-10.3, 1.7], turtle: [-5.5, -3.6], dolphin: [0.2, -6.6], conch: [4.9, 1.9], tropic: [10.6, -2.4] };
/** 동물이 피해 갈 것들 [x, z, 반지름, 높이] */
export const SOLID = [];
/** 키 작은 덤불 자리 [x, z, 반지름]. 바닥에 내려앉을 때 피함 */
export const SOFT = [];
const { sin, cos, PI, max, min, abs, hypot } = Math, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function land(x, z) {
  let h = 0.34 * sin(x * 0.3 + 1.1) * cos(z * 0.26 + 0.4) + 0.2 * sin(x * 0.13 - z * 0.34 + 2) + 0.07 * sin(x * 0.9 + z * 0.55);
  h += ss(-7, -32, z) * 4.2 + ss(12, 26, abs(x)) * 1.6 - ss(4, 14, z) * 0.5; for (const k in SPOT) h += 0.22 * Math.exp(-(hypot(x - SPOT[k][0], z - SPOT[k][1]) ** 2) / 9); return h;
}
export const slope = (x, z, out) => { const e = 0.25; return out.set(land(x - e, z) - land(x + e, z), 2 * e, land(x, z - e) - land(x, z + e)).normalize(); };

const D = new THREE.Object3D(), COL = new THREE.Color();
/** 같은 형상을 여러 곳에: list = [{ p:[x,y,z], r:[..]|각도, s, c }] */
export function many(scene, geo, mat, list, shadow = true) { const cut = shadow && scene.isScene; if (cut) list = list.slice().sort((a, b) => b.p[2] - a.p[2]); const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((o, i) => { D.position.set(...o.p); Array.isArray(o.r) ? D.rotation.set(...o.r) : D.rotation.set(0, o.r || 0, 0); Array.isArray(o.s) ? D.scale.set(...o.s) : D.scale.setScalar(o.s ?? 1); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, COL.set(o.c || '#fff')); }); m.castShadow = shadow; m.receiveShadow = true;
  // 물안개에 잠긴 뒤쪽은 그림자가 보이지 않으므로 앞쪽 것만 그림자를 만듦 (앞에서 뒤 차례로 늘어놓았음)
  if (cut) { const all = list.length, front = list.filter((o) => o.p[2] > -5).length; if (!front) m.castShadow = false; else if (front < all) { m.onBeforeShadow = () => { m.count = front; }; m.onAfterShadow = () => { m.count = all; }; } }
  m.computeBoundingSphere(); m.boundingSphere.radius += 2; scene.add(m); return m; }

export const rockMat = () => matte({ roughness: 0.92 }, { bump: 'vh(p*3.1)*.45+vn(p*8.)*.33+vn(p*21.)*.22', amount: 0.13, rim: 0.5, paint: 'float a=vn(p*1.7+3.),b=vn(p*5.);c=mix(c,vec3(.62,.24,.36),smoothstep(.58,.74,a)*.62);c=mix(c,vec3(.2,.34,.15),smoothstep(.55,.8,b*.6+a*.2+normalize(p).y*.16)*.65);' });
/** 산호 재질: 부위 번호(F.z)로 무늬를 고름. 2 뇌산호 고랑, 3 폴립 점무늬, 4 해면 세로 골 */
export const coralMat = (x = {}) => matte({ roughness: 0.68 }, { bump: '(vF.z>1.5&&vF.z<2.5)?smoothstep(.05,.7,abs(sin(vh(p*2.3)*17.))):(vF.z>3.5&&vF.z<4.5)?.5+.5*sin(atan(p.x,p.z)*13.+vn(p*4.)*2.):vn(p*11.)*.55+vn(p*27.)*.45', amount: 0.07, rim: 0.75, glow: 0.2, paint: 'if(F.z>2.5&&F.z<3.5){vec3 q=fract(p*7.)-.5;c=mix(c,c*1.5+.08,smoothstep(.34,.12,length(q)));}c*=.8+.4*vn(p*2.3);', ...x });

// ── 산호 형상 (색은 흰빛 바탕 + 인스턴스 색)
const pale = (lo, hi, y0, y1) => (c, x, y) => c.set(lo).lerp(new THREE.Color(hi), ss(y0, y1, y));
/** 사슴뿔산호 */
export function staghorn(seed, tall = 1.5) { const R = rng(seed), L = []; const grow = (p, d, len, r, k) => { const q = p.clone().addScaledVector(d, len); L.push(rod(p.toArray(), q.toArray(), r, r * 0.74, k > 2 ? pale('#e9e2dc', '#ffffff', p.y, q.y) : '#dcd3cd', 6, 0, 2)); if (k > 2) return; const n = k < 1 ? 3 : 2 + (R() < 0.35 ? 1 : 0); for (let i = 0; i < n; i++) { const a = R() * 6.28, t = 0.42 + R() * 0.35, e = V(cos(a) * t, 0.62 + R() * 0.3, sin(a) * t).addScaledVector(d, 0.75).normalize(); grow(q, e, len * (0.72 + R() * 0.16), r * 0.76, k + 1); } }; for (let i = 0; i < 3; i++) { const a = i * 2.1 + R(); grow(V(cos(a) * 0.1, -0.05, sin(a) * 0.1), V(cos(a) * 0.55, 1, sin(a) * 0.55).normalize(), tall * 0.24, 0.085, 0); } return join(L); }
/** 접시산호: 얇고 물결치는 원반 */
export function plate(seed, r = 1) { const R = rng(seed), a0 = R() * 6, P = [], I = [], N = 44, M = 9; for (const s of [1, -1]) { const b = P.length / 3; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const t = (i / N) * 2 * PI, q = j / M, k = r * q * (1 + 0.1 * sin(t * 3 + a0) + 0.06 * sin(t * 7 + a0 * 2)); P.push(cos(t) * k, 0.24 * r * q * q + 0.045 * q * sin(t * 9 + a0) + s * 0.045 * (1 - q * q * 0.75) - (s < 0 ? 0.32 * r * (1 - q) ** 2 : 0), sin(t) * k); if (i < N && j < M) { const c = b + j * (N + 1) + i, d = c + N + 1; s > 0 ? I.push(c, c + 1, d, c + 1, d + 1, d) : I.push(c, d, c + 1, c + 1, d, d + 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return dress(g, (c, x, y, z) => c.set('#cfc4bd').lerp(new THREE.Color('#ffffff'), ss(0.55, 1, hypot(x, z) / r)), 3); }
export const brain = () => dress(new THREE.SphereGeometry(1, 32, 18).scale(1, 0.72, 0.94), (c, x, y) => c.set('#c9bfb4').lerp(new THREE.Color('#fff'), ss(-0.3, 0.6, y)), 2);
/** 관해면: 속이 빈 굴뚝 여러 개 */
export function tubes(seed, n = 6) { const R = rng(seed), L = []; for (let i = 0; i < n; i++) { const h = 0.7 + R() * 0.95, r = 0.13 + R() * 0.06, a = i * 2.4, k = i ? 0.2 + R() * 0.16 : 0, pr = [[r * 0.62, 0], [r * 0.85, h * 0.3], [r, h * 0.8], [r * 1.12, h * 0.97], [r * 1.02, h], [r * 0.78, h * 0.97], [r * 0.6, h * 0.55], [0.001, h * 0.5]].map((p) => new THREE.Vector2(...p)); L.push(move(dress(new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(11), 12), (c, x, y, z) => c.set('#cbbfc9').lerp(new THREE.Color('#fff'), ss(0, h, y)).multiplyScalar(hypot(x, z) < r * 0.76 && y > h * 0.5 ? 0.42 : 1), 4), [cos(a) * k, -0.08, sin(a) * k], [sin(a) * k * 0.8, 0, -cos(a) * k * 0.8])); } return join(L); }
/** 부채산호: 한 평면에서 촘촘히 갈라지는 가지 */
export function seaFan(seed) { const R = rng(seed), L = []; const grow = (x, y, a, len, r, k) => { const x1 = x + sin(a) * len, y1 = y + cos(a) * len, z = (k % 2 ? 1 : -1) * 0.012; L.push(rod([x, y, 0], [x1, y1, z], r, r * 0.8, k > 4 ? '#ffffff' : '#ddd0d8', 4, 5, 1)); if (k > 6) return; const s = 0.3 + R() * 0.2; grow(x1, y1, a * 0.93 + s, len * 0.86, r * 0.74, k + 1); grow(x1, y1, a * 0.93 - s * (0.7 + R() * 0.5), len * 0.88, r * 0.74, k + 1); }; grow(0, -0.1, 0, 0.42, 0.055, 0); return join(L); }
/** 버섯산호(가죽산호): 주름진 갓 */
export function leather(seed) { const g = plate(seed, 0.7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = hypot(x, z) / 0.7, t = Math.atan2(z, x); p.setY(i, p.getY(i) + 0.62 + 0.13 * q * q * sin(t * 6 + seed) - 0.12 * q ** 4); } g.computeVertexNormals(); return join([g, dress(new THREE.CylinderGeometry(0.16, 0.24, 0.75, 14, 4).translate(0, 0.27, 0), '#d8cbbd', 0)]); }
export const boulder = (seed) => { const R = rng(seed), P = [ball([0, 0.1, 0], [0.8, 0.62, 0.72], '#6f6a7c')]; for (let i = 0; i < 6; i++) { const a = R() * 6.28, r = 0.45 + R() * 0.35; P.push(ball([cos(a) * r, R() * 0.4 - 0.1, sin(a) * r], [0.28 + R() * 0.25, 0.25 + R() * 0.25, 0.28 + R() * 0.22], ['#77728a', '#68667c', '#857a86'][i % 3])); } return dress(sculpt(P, { cell: 0.12, k: 0.24, disp: (x, y, z) => (noise(x * 2.6 + seed, y * 2.6, z * 2.6) - 0.5) * 0.22 + (noise(x * 7, y * 7, z * 7) - 0.5) * 0.06 })); };

export function buildSeabed(scene) {
  // 모래: 물살이 만든 굽은 물결무늬. 골은 그늘지고 마루는 밝다
  const g = new THREE.PlaneGeometry(130, 74, 160, 104).rotateX(-PI / 2).translate(0, 0, -21), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, land(p.getX(i), p.getZ(i))); g.computeVertexNormals(); dress(g, '#ffffff');
  const RIP = 'vec4 rip(vec2 w){vec2 q=w+.42*sin(w.yx*vec2(.83,.61)+vec2(1.,2.6))+.13*sin(w.yx*2.3+w.xy*1.1);vec2 d=normalize(vec2(.42,1.));float a=dot(q,d)*6.4,b=dot(q,normalize(vec2(-.5,1.)))*11.;float m=.35+.65*smoothstep(-.5,.7,sin(w.x*.35+1.3)*cos(w.y*.41)+.3*sin(w.x*.9-w.y*.7));float h=sin(a)+.28*sin(a*2.+.8)+.14*sin(b);return vec4(-(cos(a)+.56*cos(a*2.+.8))*d*m,h*m,m);}';
  const s = new THREE.Mesh(g, wet(new THREE.MeshStandardMaterial({ color: '#efd9a6', roughness: 0.95, vertexColors: true }), { rim: 0, solid: true, head: RIP, paint: 'vec4 r=rip(vUW.xz);c*=.9+.12*r.z;float n=h31(floor(vUW.xzx*46.)),l=vn(vUW*.7);c*=.93+.13*n;c=mix(c,vec3(.93,.72,.5),l*.28);c+=vec3(.5,.45,.35)*step(.9965,n);', last: '' })); const old = s.material.onBeforeCompile; s.material.onBeforeCompile = (q) => { old(q); q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec4 r=rip(vUW.xz);float k=.34/(1.+.02*dot(vViewPosition,vViewPosition)*.06);normal=normalize(normal+(viewMatrix*vec4(r.x*k,0.,r.y*k,0.)).xyz);}'); }; s.receiveShadow = true; scene.add(s);

  const R = rng(77), rm = rockMat(), cm = coralMat(), at = (x, z, dy = 0) => [x, land(x, z) + dy, z], free = (x, z, r) => Object.values(SPOT).every(([a, b]) => hypot(x - a, z - b) > r), pick = (l) => l[Math.floor(R() * l.length)];
  const B = [boulder(3), boulder(11), boulder(29)], lists = B.map(() => []);
  // 뒤편 암초 벽 → 물색에 잠겨 겹겹이 보임
  for (let i = 0; i < 26; i++) { const x = -33 + i * 2.7 + R() * 1.6, z = -14 - R() * 14, k = 1.5 + R() * 2.6; lists[i % 3].push({ p: at(x, z, -0.4), r: R() * 6, s: [k, k * (0.8 + R() * 0.9), k], c: pick(['#ffffff', '#e6defa', '#dff1ff']) }); }
  for (let i = 0; i < 30; i++) { const x = -16 + R() * 32, z = -9 + R() * 14; if (!free(x, z, 3.1)) continue; const k = 0.28 + R() * 0.42; lists[i % 3].push({ p: at(x, z, -0.12 * k), r: R() * 6, s: k, c: pick(['#ffffff', '#f3e6ff', '#e6f4ff']) }); }
  // 양 끝과 앞쪽 모서리의 바위 틀
  for (const [x, z, k] of [[-15.2, -2.2, 1.8], [-14.4, 4.6, 1.1], [15.6, 1.4, 1.7], [14.2, 5, 1.0], [-1.6, 5.4, 0.55], [8.8, 5.6, 0.6], [-6.6, 5, 0.5]]) lists[Math.floor(R() * 3)].push({ p: at(x, z, -0.1), r: R() * 6, s: k });
  B.forEach((b, i) => many(scene, b, rm, lists[i])); for (const l of lists) for (const o of l) if (abs(o.p[0]) < 17 && o.p[2] > -10) { const k = Array.isArray(o.s) ? o.s[0] : o.s; SOLID.push([o.p[0], o.p[2], k * 0.95, o.p[1] + k * 0.8]); }

  // 산호 꽃밭: 바위 둘레와 뒤편에 종류별로 모아 심음
  const hue = ['#ff7f6b', '#ff9f4a', '#f76fa3', '#b78bff', '#ffd25e', '#63d6c8', '#ff6f8f', '#8fb8ff', '#d4f06a'];
  const kinds = { stag: [staghorn(5), staghorn(17)], plate: [plate(3), plate(8)], brain: [brain()], tube: [tubes(4), tubes(9, 5)], leather: [leather(2)] }, put = {}; for (const k in kinds) put[k] = kinds[k].map(() => []);
  const plant = (k, x, z, s, c, dy = 0, r = R() * 6.28) => { const l = put[k]; l[Math.floor(R() * l.length)].push({ p: at(x, z, dy), r: [(R() - 0.5) * 0.24, r, (R() - 0.5) * 0.24], s, c }); if (abs(x) < 17 && z > -10) SOLID.push([x, z, s * 0.55, land(x, z) + s * 1.3]); };
  for (const [cx, cz, n, w] of [[-13.6, -1.6, 9, 1.9], [-8.2, -7.6, 8, 2.3], [-3.6, -9.2, 7, 2], [4.4, -8.8, 9, 2.4], [8, -7.4, 8, 2], [14.2, 1.2, 9, 1.9], [13.8, -6.4, 7, 2], [0.6, 1.4, 4, 0.8], [-14.6, 4.4, 5, 0.9], [13.6, 4.9, 5, 0.9], [-1.9, 5.2, 4, 0.8], [8.6, 5.4, 4, 0.8], [-6.5, 4.8, 3, 0.6]]) for (let i = 0; i < n; i++) { const a = i * 2.4, r = w * Math.sqrt((i + 0.4) / n), x = cx + cos(a) * r, z = cz + sin(a) * r * 0.8; if (!free(x, z, 2.5)) continue; const k = pick(['stag', 'stag', 'plate', 'brain', 'tube', 'leather']), s = (0.65 + R() * 0.65) * (w > 1.2 ? 1.25 : 0.62); plant(k, x, z, k === 'brain' ? s * 0.62 : s, pick(hue), k === 'plate' ? 0.32 * s : k === 'brain' ? 0.1 * s : 0); }
  for (let i = 0; i < 46; i++) { const x = -27 + R() * 54, z = -11 - R() * 12; const k = pick(['stag', 'stag', 'plate', 'brain', 'tube', 'leather']); plant(k, x, z, (1.1 + R() * 1.5) * (k === 'brain' ? 0.6 : 1), pick(hue), 0.3 + R() * 0.7); }
  for (const k in kinds) kinds[k].forEach((q, i) => put[k][i].length && many(scene, q, cm, put[k][i]));

  // 조약돌·조개 껍데기
  const sh = join([0, 1, 2, 3, 4, 5, 6].map((i) => rod([0, 0, 0], [sin((i - 3) * 0.3) * 0.2, 0.035, cos((i - 3) * 0.3) * 0.2], 0.012, 0.034, i % 2 ? '#fff' : '#f0d9cc', 6))), sl = [], st = dress(new THREE.IcosahedronGeometry(0.09, 1).scale(1.2, 0.6, 1)), tl = []; for (let i = 0; i < 90; i++) { const x = -15 + R() * 30, z = -5 + R() * 12; if (free(x, z, 1.6)) (i % 3 ? tl : sl).push({ p: at(x, z, 0.015), r: [(R() - 0.5) * 0.5, R() * 6, (R() - 0.5) * 0.4], s: 0.6 + R() * 0.9, c: i % 3 ? pick(['#d8c9ae', '#a89c96', '#f2ead8', '#8f93a2']) : pick(['#ffd8c8', '#fff1dc', '#ffc2cf', '#e8d6ff']) }); } const pm = matte({ roughness: 0.6 }); many(scene, sh, pm, sl, false); many(scene, st, pm, tl, false);
  return { coral: cm, rock: rm, sand: s.material, kinds, boulder: B[0] };
}
