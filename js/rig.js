// 뼈대: 관절 목록으로 뼈를 세우고, 형상마다 어느 뼈를 따를지 정해 하나의 피부로 합친다. 눈은 모두 한 번에 그린다.
import * as THREE from 'three';
import { join, dress } from './geom.js';
import { wet, matte } from './water.js';
const ss = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export class Rig {
  /** spec: [이름, 부모, x, y, z] (모형 좌표) */
  constructor(spec) { this.b = {}; this.list = []; this.geos = []; for (const [n, up, ...p] of spec) { const o = new THREE.Bone(); o.name = n; o.userData.w = p; const P = up && this.b[up]; if (P) { const q = P.userData.w; o.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); P.add(o); } else o.position.set(...p); o.userData.p = o.position.clone(); this.b[n] = o; this.list.push(o); } }
  /** z 축을 따라 이어지는 뼈들의 부드러운 가중치. front: 몸통→머리, back: 몸통→꼬리 */
  spine(front, back, root = 'root') { const z = (n) => this.b[n].userData.w[2], K = [[z(root), root]]; for (const l of [front, back]) l.forEach((n, i) => { const a = z(n), b = i < l.length - 1 ? z(l[i + 1]) : a + (a - (i ? z(l[i - 1]) : z(root))) * 0.6; K.push([(a + b) / 2, n]); }); K.sort((a, b) => a[0] - b[0]); return (x, y, q) => { if (q <= K[0][0]) return [[K[0][1], 1]]; for (let i = 1; i < K.length; i++) if (q <= K[i][0]) { const t = ss((q - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return [[K[i - 1][1], 1 - t], [K[i][1], t]]; } return [[K[K.length - 1][1], 1]]; }; }
  add(g, w) { dress(g); const n = g.attributes.position.count, p = g.attributes.position, I = new Uint16Array(n * 4), W = new Float32Array(n * 4), id = Object.fromEntries(this.list.map((b, i) => [b.name, i])); for (let i = 0; i < n; i++) { const l = typeof w === 'string' ? [[w, 1]] : w(p.getX(i), p.getY(i), p.getZ(i), g.attributes.aF.getY(i)); let s = 0; l.slice(0, 4).forEach(([b, v]) => (s += v)); l.slice(0, 4).forEach(([b, v], j) => { I[i * 4 + j] = id[b]; W[i * 4 + j] = v / s; }); } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); this.geos.push(g); return this; }
  build(mat) { const m = new THREE.SkinnedMesh(join(this.geos), mat); this.geos = null; m.add(this.list[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(this.list)); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.mesh = m; this.root = new THREE.Group(); this.root.add(m); return this; }
}
/** 형상과 살갗은 함께 쓰고 뼈대만 새로 세운 또 한 마리 (수족관에 사는 친구) */
export function twin(src) {
  const r = Object.create(Rig.prototype), of = new Map(); r.b = {}; r.list = src.list.map((b) => { const o = new THREE.Bone(); o.name = b.name; o.userData = b.userData; o.position.copy(b.userData.p); of.set(b, o); r.b[b.name] = o; return o; }); src.list.forEach((b) => of.get(b.parent)?.add(of.get(b)));
  const m = new THREE.SkinnedMesh(src.mesh.geometry, src.mesh.material); m.add(r.list[0]); m.bind(new THREE.Skeleton(r.list, src.mesh.skeleton.boneInverses.map((q) => q.clone())), src.mesh.bindMatrix); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; r.mesh = m; r.root = new THREE.Group(); r.root.add(m); r.eyes = src.eyes; return r;
}
/** a, b 사이를 부드럽게 넘기는 가중치 도우미: at(값) 0→1 */
export const between = (a, b, f) => (x, y, z, v) => { const t = Math.min(1, Math.max(0, f(x, y, z, v))); return [[a, 1 - t], [b, t]]; };

/** 살갗 재질. A·B: 몸 색, rays: 지느러미 줄기 수, flap: 지느러미 끝의 잔떨림 */
export function skin(paint, { A = '#fff', B = '#fff', rays = 9, flap = 0.03, rough = 0.42, scale = '', amount = 0.02, rim = 0.8, rimColor = '#c8f6ff', head = '', uni = {}, last = '' } = {}) {
  const shine = { value: 0 }, shade = { value: 0 }, m = matte({ roughness: rough, side: THREE.DoubleSide }, { rim, rimColor, bump: scale, amount, head, uni: { uA: { value: new THREE.Color(A) }, uB: { value: new THREE.Color(B) }, uShine: shine, uShade: shade, ...uni },
    bend: `{float v=aF.y;transformed+=objectNormal*v*v*(sin(uT*6.3+position.z*9.+position.y*7.+position.x*6.)+.5*sin(uT*10.1-position.z*13.))*${flap.toFixed(3)};}`,
    paint: `${paint}{float fn=smoothstep(0.,.25,F.y);c*=1.-.3*fn*smoothstep(.3,.02,abs(fract(F.x*${rays.toFixed(1)})-.5));}`,
    last: `outgoingLight+=diffuseColor.rgb*(.1+.34*smoothstep(0.,.3,vF.y));outgoingLight+=uShine*(diffuseColor.rgb*1.6+.25)*pow(saturate(dot(normal,normalize(vec3(.2,.5,1.)))),6.);${last}outgoingLight=mix(outgoingLight,vec3(.004,.03,.07),uShade);` }); m.userData.shine = shine; m.userData.shade = shade; return m;
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), B = new THREE.Matrix4();
/** 눈: 눈꺼풀(lid 0~1), 눈길(look), 웃는 눈(joy)을 동물마다 따로 조절 */
export class Eyes {
  constructor(n = 32) {
    const g = dress(new THREE.SphereGeometry(1, 28, 20)); this.e = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.i = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.s = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('aE', this.e); g.setAttribute('aI', this.i); g.setAttribute('aS', this.s);
    const m = wet(new THREE.MeshStandardMaterial({ roughness: 0.16, vertexColors: true }), { rim: 0.15, vhead: 'attribute vec4 aE,aI;attribute vec3 aS;varying vec4 vE,vI;varying vec3 vS;', head: 'varying vec4 vE,vI;varying vec3 vS;float gL;', bend: 'vE=aE;vI=aI;vS=aS;',
      paint: `vec3 d=normalize(p),g=normalize(vec3(vE.y,vE.z,1.));float a=acos(clamp(dot(d,g),-1.,1.)),ir=vI.w,pu=ir*ir*.58;vec3 I=vI.rgb*(.5+1.1*smoothstep(.45,-.75,d.y-g.y))*(1.+.12*sin(atan(d.y-g.y,d.x-g.x)*22.));I=mix(I,vI.rgb*.16,smoothstep(ir-.2,ir-.02,a));
        c=mix(vec3(.93,.95,.97),I,1.-smoothstep(ir-.03,ir+.01,a));c=mix(c,vec3(.006,.006,.012),1.-smoothstep(pu-.03,pu+.02,a));float up=mix(1.2,-.2,vE.x)+.16*d.x*d.x*(1.-2.*vE.x),lo=mix(-1.2,-.24,max(vE.x,vE.w*.72))-.16*d.x*d.x*(1.-2.*vE.w);gL=max(smoothstep(up-.02,up+.02,d.y),smoothstep(lo+.02,lo-.02,d.y));
        c=mix(c,vS,gL);c=mix(c,vS*.22,smoothstep(.07,.02,abs(d.y-up))*step(.02,vE.x)+smoothstep(.05,.015,abs(d.y-up))*.6);c=mix(vS*.5,c,smoothstep(-.02,.16,d.z));gL=max(gL,1.-smoothstep(.0,.2,d.z));`,
      last: 'float hl=smoothstep(.2,.14,length(normal.xy-vec2(-.26,.4)))+.75*smoothstep(.1,.06,length(normal.xy-vec2(.3,-.18)));outgoingLight=mix(outgoingLight*(1.-.25*(1.-gL)),vec3(1.25),clamp(hl,0.,1.)*(1.-gL));' });
    this.m = new THREE.InstancedMesh(g, m, n); this.m.frustumCulled = false; this.list = []; this.m.count = 0;
  }
  add(rig, who, { bone = 'head', p, r = 0.08, dir = [1, 0.1, 0.6], iris = '#3a2a1c', lid = '#ff8a3c', big = 0.88 }) { const i = this.list.length, b = rig.b[bone], w = b.userData.w, o = new THREE.Object3D(); o.position.set(p[0] - w[0], p[1] - w[1], p[2] - w[2]); o.up.set(0, 1, 0); o.lookAt(o.position.clone().add(new THREE.Vector3(...dir))); o.scale.setScalar(r); o.updateMatrix(); const c = new THREE.Color(iris), s = new THREE.Color(lid); this.i.setXYZW(i, c.r, c.g, c.b, big); this.s.setXYZ(i, s.r, s.g, s.b); this.list.push({ b, who, m: o.matrix.clone(), side: Math.sign(dir[0]) || 1, fix: Math.abs(dir[0]) }); this.m.count = i + 1; this.i.needsUpdate = this.s.needsUpdate = true; }
  update() { this.list.forEach((e, i) => { this.m.setMatrixAt(i, e.who.dark ? M.makeScale(0, 0, 0) : M.multiplyMatrices(e.b.matrixWorld, e.m)); const w = e.who; this.e.setXYZW(i, w.lid, (w.look?.x || 0) - e.side * 0.28 * e.fix, w.look?.y || 0, w.joy || 0); }); this.m.instanceMatrix.needsUpdate = this.e.needsUpdate = true; }
}
