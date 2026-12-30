// 바다 집 놀이에서 보이는 물살과 햇빛. 물살은 흐르는 자리에서만 하얀 줄기로 보이고, 햇빛은 비추는 자리만 밝힌다.
import * as THREE from 'three';
import { clock } from './water.js';
import { dress, join, orb } from './geom.js';
import { matte } from './water.js';
const { min, max, exp, PI, abs, sin } = Math, damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), MAX = 6;

export function makeFlow(root, box) {
  // 물줄기: 납작한 띠가 물살을 따라 달린다. 자리마다 세기가 따로다
  const N = 84, seed = new Float32Array(N * 4); for (let i = 0; i < N; i++) seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  const u = { uT: clock, W: { value: 10 }, D: { value: 1 }, Y: { value: 0 }, n: { value: 5 }, gap: { value: 2 }, f: { value: new Array(MAX).fill(0) } }, geo = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1, 14, 1); geo.index = base.index; geo.attributes.position = base.attributes.position; geo.setAttribute('s', new THREE.InstancedBufferAttribute(seed, 4)); geo.instanceCount = N;
  const lines = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float uT,W,D,Y,n,gap;uniform float f[${MAX}];attribute vec4 s;varying float a;varying vec2 q;
      float at(float x){float i=clamp(x/gap+(n-1.)*.5,0.,n-1.);float r=0.;for(int k=0;k<${MAX};k++){r+=f[k]*max(0.,1.-abs(float(k)-i));}return r;}
      void main(){float v=(.2+.1*s.z)*uT+s.x;float p=fract(v);float x=(p-.5)*W*D;float len=.75+.6*s.w;q=vec2(position.x+.5,position.y);
        float X=x+position.x*len;vec3 w=vec3(X,Y+.2+s.y*s.y*2.6+.13*sin(X*1.5+s.z*20.+uT*1.3)+.05*sin(X*4.+s.w*9.),-1.1+2.7*s.w);w.y+=position.y*.07*(.7+s.z);
        a=at(X)*smoothstep(0.,.05,p)*smoothstep(1.,.95,p);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: 'varying float a;varying vec2 q;void main(){float e=smoothstep(0.,.35,q.x)*smoothstep(1.,.65,q.x)*smoothstep(.5,.1,abs(q.y));gl_FragColor=vec4(.93,1.,1.,e*a*.72);}' }));
  lines.frustumCulled = false; lines.renderOrder = 6; root.add(lines);
  // 물을 뿜는 펌프: 양쪽 벽에 하나씩
  const mat = matte({ roughness: 0.4 }, { rim: 0.6, glow: 0.15 }), shell = dress(new THREE.LatheGeometry([[0.3, -0.5], [0.42, -0.48], [0.46, -0.2], [0.4, 0.05], [0.55, 0.36], [0.6, 0.44], [0.55, 0.5], [0.48, 0.44], [0.32, 0.1], [0.3, -0.3]].map((p) => new THREE.Vector2(...p)), 36), (c, x, y) => c.set(y > 0.3 ? '#fff3d6' : y > 0.02 ? '#ff8a3c' : '#ffb545')), blade = join([0, 1, 2].map((i) => { const g = orb([0, 0, 0], [0.17, 0.035, 0.09], '#1f9fc4'); g.rotateX(0.5).translate(0.2, 0, 0).rotateY((i * 2 * PI) / 3); return g; }).concat([orb([0, 0.03, 0], [0.09, 0.09, 0.09], '#ffd95c')]));
  const pumps = [1, -1].map((d) => { const g = new THREE.Group(), fan = new THREE.Mesh(blade, mat), m = new THREE.Mesh(shell, mat), foot = new THREE.Mesh(orb([0, -0.75, -0.05], [0.4, 0.3, 0.42], '#7a7590'), mat); m.castShadow = true; const h = new THREE.Group(); fan.position.y = 0.26; h.add(m, fan); h.rotation.z = -d * PI / 2; g.add(h, foot); g.userData = { d, fan, h, v: 0 }; root.add(g); return g; });
  // 그늘과 햇살: 수조 앞면에 한 장
  const s = { uT: clock, x0: { value: 0 }, x1: { value: 1 }, wh: { value: new THREE.Vector2(1, 1) }, on: { value: 0 } }, shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: s, transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uT,x0,x1,on;uniform vec2 wh;varying vec2 u;void main(){float x=(u.x-.5)*wh.x,y=u.y,k=(1.-y);float e=.28+.35*k;float L=smoothstep(x0-e,x0+e,x)*smoothstep(x1+e,x1-e,x);float r=.5+.5*sin(x*2.1+uT*.35)*sin(x*1.13-uT*.22+1.);float r2=.5+.5*sin(x*5.3-uT*.5);
      float sun=L*(.15+.2*r+.06*r2)*(.1+.9*smoothstep(.12,.75,y))+L*.1*smoothstep(.16,.02,y);float dark=(1.-L)*.52;gl_FragColor=mix(vec4(.015,.05,.2,dark*on),vec4(1.,.93,.62,sun*on),L);}` })); shade.renderOrder = 15; root.add(shade);
  const all = [lines, shade, ...pumps]; for (const q of all) q.visible = false; let P = null, want = new Array(MAX).fill(0), sx = [0, 1], par = 1;
  return { pumps, u, lines, shade,
    /** n 자리의 틀. pump 0 없음 1 하나 2 양쪽 */
    open({ n, gap, pump, sun, dir, eye }) { P = { n, gap, pump, dir }; u.W.value = box.w - 0.5; u.n.value = n; u.gap.value = gap; u.Y.value = box.floor + 0.55; lines.visible = pump > 0; shade.visible = sun; s.on.value = 0; s.wh.value.set(box.w, box.h); shade.scale.set(box.w - 0.1, box.h, 1); shade.position.set(0, box.floor + box.h / 2, 2.9); par = (eye - 2.9) / eye; for (const p of pumps) { p.visible = pump === 2 || (pump === 1 && p.userData.d === dir); const k = box.w > 12 ? 1 : 0.55, x = -p.userData.d * (box.w / 2 - 0.62 * k - 0.02); p.scale.setScalar(k); p.position.set(x, box.bed(x, 0.2) + 0.92 * k, 0.2); } u.f.value.fill(0); },
    set(flow, dir, x0, x1, now) { want = flow; P.dir = dir; u.D.value = dir || 1; sx = [x0 * par, x1 * par]; if (now) { s.x0.value = sx[0]; s.x1.value = sx[1]; } },
    close() { for (const q of all) q.visible = false; P = null; },
    /** 자리 i 의 물살. 식물이 눕는 데 쓴다 */
    at: (i) => (P ? u.f.value[i] * P.dir : 0),
    update(dt) { if (!P) return; for (let i = 0; i < MAX; i++) u.f.value[i] = damp(u.f.value[i], want[i] ? 1 : 0, 3, dt); s.on.value = damp(s.on.value, 1, 3, dt); s.x0.value = damp(s.x0.value, sx[0], 5, dt); s.x1.value = damp(s.x1.value, sx[1], 5, dt); for (const p of pumps) { const q = p.userData, on = P.dir === q.d; q.v = damp(q.v, on ? 9 : 0, 2.5, dt); q.fan.rotation.y += q.v * dt; q.h.scale.setScalar(damp(q.h.scale.x, on ? 1 + 0.02 * sin(clock.value * 9) : 0.86, 5, dt)); } } };
}
