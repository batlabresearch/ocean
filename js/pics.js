// 고르기 단추와 찾을 친구 카드에 쓰는 그림. 실제 모형을 한 마리씩 찍는다.
import * as THREE from 'three';
import { near } from './water.js';
import { pics } from './ui.js';
export function drawPics(r, friends, eyes) {
  const N = 320, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4, type: THREE.UnsignedByteType }), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 100), px = new Uint8Array(N * N * 4), sun = new THREE.DirectionalLight('#fff4dc', 3.4), up = eyes.m.parent, was = near.value; sun.position.set(-3, 6, 7); s.add(sun, new THREE.HemisphereLight('#d9f6ff', '#d9b48a', 2)); s.add(eyes.m); near.value = 900;
  const old = r.getRenderTarget(), col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), O = new THREE.Vector3(0, 0, 0); r.setClearColor('#000', 0);
  for (const f of friends) {
    if (pics[f.who]) continue; const g = f.rig.root, home = g.parent, p = g.position.clone(), q = g.quaternion.clone(), S = g.scale.x, floor = f.K?.floor, y = f.who === 'seahorse' ? 0.03 : floor ? 0.5 : f.who === 'butterfly' ? 0.12 : 0, d = { seahorse: 7.6, conch: 6.6, lobster: 7.3 }[f.kind] ?? 5.3;
    g.position.copy(O); g.scale.setScalar(1); g.rotation.set(0, floor ? 0.5 : f.who === 'seahorse' ? 0.95 : 1.2, 0); s.add(g); friends.forEach((q) => (q.dark = q !== f)); cam.position.set(0, y + (floor ? 1.6 : 0.3), d); cam.lookAt(0, y, 0); s.updateMatrixWorld(true); eyes.update(); r.setRenderTarget(rt); r.clear(); r.render(s, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, px); home.add(g); g.position.copy(p); g.quaternion.copy(q); g.scale.setScalar(S);
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), D = im.data; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = ((N - 1 - j) * N + i) * 4, b = (j * N + i) * 4, al = px[a + 3] / 255; for (let k = 0; k < 3; k++) { const v = al ? px[a + k] / 255 / al : 0; D[b + k] = 255 * Math.min(1, 1.055 * Math.min(1, v * 1.05) ** (1 / 2.4) - 0.055); } D[b + 3] = px[a + 3]; } x.putImageData(im, 0, 0); pics[f.who] = c.toDataURL('image/png');
  }
  friends.forEach((q) => (q.dark = false)); r.setRenderTarget(old); r.setClearColor(col, al); up.add(eyes.m); near.value = was; rt.dispose();
}
/** 먹이와 집 그림: { 이름: 모형 } 을 한 가지씩 찍어 pics 에 넣는다. stage 를 주면 그 장면의 빛으로 찍는다: 이미 만든 셰이더를 그대로 써서 시작이 빨라진다 */
export function drawThings(r, list, look = {}, stage = null) {
  const N = 280, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4, type: THREE.UnsignedByteType }), s = stage ?? new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 100), px = new Uint8Array(N * N * 4), was = near.value, hidden = []; near.value = 900;
  if (stage) { for (const c of s.children) if (!c.isLight && c.visible) { c.visible = false; hidden.push(c); } } else { const sun = new THREE.DirectionalLight('#fff4dc', 3.4); sun.position.set(-3, 6, 7); s.add(sun, new THREE.HemisphereLight('#d9f6ff', '#d9b48a', 2)); }
  const old = r.getRenderTarget(), col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(); r.setClearColor('#000', 0);
  for (const k in list) { const o = list[k], [y, d] = look[k] ?? [0, 5]; s.add(o); cam.position.set(0, y + d * 0.2, d); cam.lookAt(0, y, 0); s.updateMatrixWorld(true); r.setRenderTarget(rt); r.clear(); r.render(s, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, px); s.remove(o);
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), D = im.data; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = ((N - 1 - j) * N + i) * 4, b = (j * N + i) * 4, q = px[a + 3] / 255; for (let e = 0; e < 3; e++) { const v = q ? px[a + e] / 255 / q : 0; D[b + e] = 255 * Math.min(1, 1.055 * Math.min(1, v * 1.05) ** (1 / 2.4) - 0.055); } D[b + 3] = px[a + 3]; } x.putImageData(im, 0, 0); pics[k] = c.toDataURL('image/png'); }
  for (const c of hidden) c.visible = true; r.setRenderTarget(old); r.setClearColor(col, al); near.value = was; rt.dispose();
}
