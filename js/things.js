// 수족관 바닥에 놓는 것: 친구들의 집(말미잘, 산호, 바다풀, 파래밭, 바위굴)과 꾸미개. 바다의 산호와 해초를 그대로 쓴다.
import * as THREE from 'three';
import { many, seaFan, rockMat } from './seabed.js';
import { makeAnemone } from './homes.js';
import { sculpt, ball, noise, dress } from './geom.js';
import { matte } from './water.js';
const { sin, cos } = Math, G = (q) => q.geometry ?? q;
let kinds = null, holeMat = null;
/** 꾸미기에서 고를 수 있는 것, 놓이는 차례대로 */
export const DECO = ['anemone', 'cave', 'rock', 'weed', 'wakame', 'lettuce', 'coral', 'tube', 'plate', 'brain', 'fan'];
/** 처음 수족관에 놓여 있는 것. x 는 수조 폭에 대한 비율 */
export const FIRST = [['rock', 0.36, -2.0, 0], ['coral', 0.4, -1.5, 0], ['brain', 0.27, -1.6, 0], ['tube', -0.4, -1.7, 0], ['plate', -0.3, -1.9, 0], ['weed', -0.45, -2.2, 0], ['weed', -0.17, -2.4, 1], ['wakame', 0.45, -2.3, 0], ['wakame', 0.13, -2.5, 1], ['lettuce', -0.22, -1.5, 0], ['lettuce', 0.19, -1.7, 1], ['bush', -0.06, -2.1, 0], ['grape', 0.03, -1.5, 0]].map(([k, x, z, c]) => ({ k, x, z, c }));

export function useThings({ kit, reef }) {
  const K = reef.kinds, rm = rockMat();
  // 한 가지: 심는 것들 [형상, 재질, x, z, 크기, 돌림, 높이], 색들
  kinds = {
    rock: { set: () => [[reef.boulder, rm, 0, 0, 1.25, 0.6, -0.1]], hue: ['#f3e6ff', '#ffe9d6', '#dff1ff'], r: 1.2, h: 1.0 },
    coral: { set: (c) => [[K.stag[c % 2], reef.coral, 0, 0, 1.35, 1, 0.1], [K.stag[1 - (c % 2)], reef.coral, 0.55, 0.15, 0.85, 2, 0.05]], hue: ['#ff7f6b', '#f76fa3', '#ff9f4a', '#b78bff'], r: 1, h: 1.2 },
    brain: { set: () => [[K.brain[0], reef.coral, 0, 0, 0.5, 2, 0]], hue: ['#ffd25e', '#63d6c8', '#ff9f4a'], r: 0.6, h: 0.5 },
    tube: { set: () => [[K.tube[0], reef.coral, 0, 0, 1.15, 0, 0]], hue: ['#b78bff', '#ffd25e', '#ff6f8f'], r: 0.7, h: 1.3 },
    plate: { set: () => [[K.plate[0], reef.coral, 0, 0, 0.85, 1, 0.25]], hue: ['#63d6c8', '#8fb8ff', '#ff9f4a'], r: 0.9, h: 0.6 },
    fan: { set: () => [[(kinds.fan.g ??= seaFan(7)), (kinds.fan.m ??= matte({ roughness: 0.7 }, { rim: 0.8, glow: 0.3 })), 0, 0, 0.75, 0.1, 0]], hue: ['#ff6fc0', '#ffb03a', '#a97bff'], r: 0.9, h: 1.7 },
    weed: { set: (c) => [[G(kit.ribbon), kit.ribbon.material, 0, 0, c % 2 ? 0.95 : 1.15, c % 2 ? 3 : 1, 0]], hue: ['#ffffff', '#ffe9c4', '#f4ffd0'], r: 0.7, h: 2.2, sway: 1 },
    wakame: { set: (c) => [[G(kit.wakame), kit.wakame.material, 0, 0, c % 2 ? 1 : 1.2, c % 2 ? 4 : 2, 0]], hue: ['#ffffff'], r: 0.7, h: 2, sway: 1 },
    lettuce: { set: (c) => [[G(kit.lettuce), kit.lettuce.material, 0, 0, c % 2 ? 0.8 : 0.9, c * 2, 0]], hue: ['#ffffff', '#f3ffd4', '#dcffe4'], r: 0.7, h: 0.7, sway: 0.6 },
    bush: { set: () => [[G(kit.bush), kit.bush.material, 0, 0, 0.85, 1, 0]], hue: ['#ffffff'], r: 0.7, h: 0.8 },
    grape: { set: () => [[G(kit.grape), kit.grape.material, 0, 0, 1, 2, 0]], hue: ['#ffffff'], r: 0.5, h: 0.6 },
    // 놀이에서 쓰는 집은 한 자리를 가득 채우게 풍성하게 심는다
    bed: { set: () => [[0, 0, 1.1, 1], [-0.42, 0.12, 0.85, 3], [0.42, -0.1, 0.92, 5]].map(([x, z, s, r]) => [G(kit.ribbon), kit.ribbon.material, x, z, s, r, 0]), hue: ['#ffffff'], r: 0.9, h: 2.2, sway: 1 },
    patch: { set: () => [[0, 0, 1.15, 0], [-0.62, 0.1, 0.9, 2], [0.62, 0.05, 0.95, 4], [0.2, 0.55, 0.75, 1]].map(([x, z, s, r]) => [G(kit.lettuce), kit.lettuce.material, x, z, s, r, 0]), hue: ['#ffffff'], r: 1, h: 0.9, sway: 0.6 },
    reef: { set: (c) => [[K.stag[0], reef.coral, -0.1, 0, 1.45, 1, 0.1], [K.stag[1], reef.coral, 0.6, 0.1, 1.05, 2, 0.05], [K.brain[0], reef.coral, -0.72, 0.35, 0.38, 2, 0]], hue: ['#ff7f6b', '#f76fa3', '#ff9f4a'], r: 1.1, h: 1.4 },
    anemone: { make: (g) => { const q = new THREE.Group(); q.scale.setScalar(0.62); g.add(q); g.userData.open = makeAnemone(q, { value: 0.8 }); }, hue: ['#fff'], r: 1.05, h: 1.7 },
    cave: { make: (g) => { kinds.cave.g ??= dress(sculpt([ball([-0.85, 0.35, -0.1], [0.62, 0.95, 0.75], '#7b7690'), ball([0.88, 0.32, -0.1], [0.6, 0.9, 0.72], '#6d6984'), ball([0, 1.15, -0.15], [1.05, 0.5, 0.78], '#847d99'), ball([0, 0.5, -0.75], [1, 0.95, 0.4], '#605c76'), ball([-1.25, 0, 0.35], [0.4, 0.34, 0.36], '#777290'), ball([1.3, 0, 0.3], [0.36, 0.3, 0.36], '#777290')], { cell: 0.08, k: 0.3, cut: [ball([0, 0.2, 0.42], [0.68, 0.72, 0.95], '#000')], disp: (x, y, z) => (noise(x * 2.4 + 9, y * 2.4, z * 2.4) - 0.5) * 0.24 + (noise(x * 6, y * 6, z * 6) - 0.5) * 0.06 }));
      const m = new THREE.Mesh(kinds.cave.g, rm); m.castShadow = m.receiveShadow = true; g.add(m); holeMat ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float d=length((u-vec2(.5,.36))*vec2(1.,.9));gl_FragColor=vec4(.02,.04,.1,smoothstep(.5,.2,d)*.85);}' }); const h = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.6), holeMat); h.position.set(0, 0.62, -0.28); g.add(h); }, hue: ['#fff'], r: 1.3, h: 1.6 },
  };
}
export const size = (k) => kinds[k];
/** 모형 하나. c 는 색과 모양 번호 */
export function makeThing(k, c = 0) {
  const d = kinds[k], g = new THREE.Group(); g.userData.kind = k; if (d.make) d.make(g); else for (const [geo, mat, x, z, s, r, y] of d.set(c)) { many(g, geo, mat, [{ p: [x, y, z], r, s, c: d.hue[c % d.hue.length] }], true); g.children.at(-1).frustumCulled = false; } return g;
}
/** 물살과 물결에 눕는 정도. flow -1~1 */
export const lean = (g, flow, t, i = 0) => { const s = kinds[g.userData.kind].sway ?? 0; g.rotation.z = -flow * s * (0.34 + 0.07 * sin(t * 3.1 + i * 2) + 0.04 * cos(t * 5.3 + i)); };
/** 단추에 쓰는 그림의 보는 높이와 거리 */
export const LOOK = { anemone: [0.8, 6.9], cave: [0.65, 7.8], rock: [0.3, 7.4], weed: [1.2, 9], wakame: [1.0, 8], lettuce: [0.35, 4.6], coral: [0.6, 7], tube: [0.7, 6.4], plate: [0.25, 6], brain: [0.1, 4], fan: [0.95, 7.4], bed: [1.15, 7.8], patch: [0.35, 5.4], reef: [0.62, 6] };
