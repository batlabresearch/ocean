// 화면, 카메라, 장면 돌리기. 바다와 동물은 '바닷속 작업실' 그대로이고, 놀이는 fishing.js 에 있다.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clock, near, SUN, makeCaustics, buildWater, buildParticles, particles } from './water.js';
import { buildSeabed } from './seabed.js';
import { buildWeeds } from './weeds.js';
import { buildSchools } from './schools.js';
import { buildVisitors } from './visitors.js';
import { buildHomes, effects } from './homes.js';
import { crew, buildLife } from './life.js';
import { oceanSound, wake, sfx, stopSound } from './sound.js';
import { useLang } from './lang.js';
import { loadVoice, hush, quiet, say, talking } from './voice.js';
import { hub, inside, me, toMarket, marketButton } from './hub.js';
import { makeFishing } from './fishing.js';
import { drawPics, drawThings } from './pics.js';
import { makeTank } from './tank.js';
import { makeFood, FOODS } from './food.js';
import { FRIENDS, TX } from './data.js';
import { day, night, keepTime } from './day.js';
import { openParent, holdButton } from './parent.js';

const $ = (s) => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, bar = $('.load i');
const step = async (pct) => { bar.style.width = pct + '%'; await new Promise((r) => setTimeout(r, 20)); };
/** 집은 모두 반쯤 피어난 모습으로 둔다 */
const LIVELY = { status: 'working', progress: 0.72 };
marketButton(() => { wake(); sfx.tap?.(); hush(); }); if (hub && !me) toMarket(); useLang('ocean', me?.k ?? (hub ? undefined : ''));
try {
  const fonts = Promise.race([Promise.all([document.fonts.load('700 30px Quicksand'), document.fonts.load('400 30px Jua', FRIENDS.map((f) => f.ko).join('')), document.fonts.load('400 30px "ZCOOL KuaiLe"', FRIENDS.map((f) => f.zh).join(''))]).catch(() => {}), new Promise((r) => setTimeout(r, 9000))]);
  const voice = loadVoice(), cv = $('#c'), r = new THREE.WebGLRenderer({ canvas: cv, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.9;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.5, 320); await step(10);
  const ripple = makeCaustics(r); buildWater(scene); buildParticles(scene);
  const sun = new THREE.DirectionalLight('#ffeec4', 3.3); sun.position.copy(SUN).multiplyScalar(30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 14, bottom: -14, far: 80 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; sun.shadow.intensity = 0.72; scene.add(sun, new THREE.HemisphereLight('#a6e6f2', '#c88f50', 1.1)); const back = new THREE.DirectionalLight('#7fd0ff', 0.5); back.position.set(6, 5, -9); scene.add(back);
  await step(28); const reef = buildSeabed(scene), kit = buildWeeds(scene); await step(52); const homes = buildHomes(scene);
  await step(66); const life = buildLife(scene, homes), fx = effects(scene, homes), schools = buildSchools(scene), guests = buildVisitors(scene, life.eyes);

  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }), comp = new EffectComposer(r, rt); const pass = new RenderPass(scene, cam); comp.addPass(pass); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.15, 0.7, 0.95); { const f = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => f(w / 2, h / 2); } comp.addPass(bloom); comp.addPass(new OutputPass());
  comp.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.34);c=mix(c,c*c*(3.-2.*c),.3);c+=vec3(.012,.0,-.008)*smoothstep(.3,.9,l);vec2 q=u-.5;c*=1.-dot(q,q)*.5;gl_FragColor=vec4(c,1.);}' }));

  // ── 카메라: 바다 전체(home), 방울 가까이(close), 큰 친구 따라가기(follow)
  const HOME = new THREE.Vector3(0, 4.3, 0), DIR = new THREE.Vector3(0, 0.1, 1).normalize(), K = Math.tan((16 * Math.PI) / 180), tgt = HOME.clone(), pos = new THREE.Vector3(0, 7.5, 21), wt = new THREE.Vector3(), wp = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  let W = 1, H = 1, dist = 24, half = 13.6, dpr = Math.min(devicePixelRatio, 1.75, Math.sqrt(1.5e6 / (innerWidth * innerHeight))), at = null;
  /** lean: 친구가 다가오는 동안 그쪽으로 조금 다가감 */
  const view = { lean(p, d) { if (p) at = { t: p, d }; else if (at && !at.f && !view.eye) at = null; }, eye: null, home() { at = null; view.eye = null; }, close(p, rad, up = 0.3) { at = { t: p.clone().add(new THREE.Vector3(0, rad * up, 0)), d: rad / (K * 0.42) }; view.eye = { p, r: rad * 1.5 }; }, follow(f) { at = { f, d: f.kind === 'dolphin' ? 14 : 10 }; view.eye = { p: f.p, r: f.rad * 1.6 }; } };
  let tank = null; const size = () => { W = innerWidth; H = innerHeight; cam.aspect = W / H; cam.updateProjectionMatrix(); half = cam.aspect < 1 ? 5.4 : 13.6; dist = Math.max(7.2 / K, half / (K * cam.aspect)) + 1.2; r.setPixelRatio(dpr); r.setSize(W, H, false); comp.setPixelRatio(dpr); comp.setSize(W, H); tank?.fit(W, H); }; size(); addEventListener('resize', size);

  tank = makeTank({ kit, reef, source: () => game.small, big: () => ({ dolphin: crew.find((a) => a.who === 'dolphin').rig, turtle: crew.find((a) => a.who === 'turtle').rig, whale: guests.whale.a.rig }) }); const game = makeFishing({ scene, cam, life, crew, guests, view, tank }); game.B.r = 0; tank.fit(W, H);
  cv.addEventListener('pointerdown', (e) => { if (e.isPrimary) { try { cv.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } (tank.on ? tank : game).down(e); } }); cv.addEventListener('pointermove', (e) => e.isPrimary && !tank.on && game.move(e)); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, (e) => e.isPrimary && game.up(e));
  for (const k of ['contextmenu', 'gesturestart']) document.addEventListener(k, (e) => e.preventDefault());

  await step(74); for (let i = 0; i < 30; i++) { clock.value += 1 / 30; life.update(1 / 30, clock.value, LIVELY, cam); guests.update(1 / 30, clock.value, cam, crew); } drawPics(r, [...game.small, ...crew.filter((a) => !game.small.includes(a)), guests.whale.a], life.eyes); drawThings(r, Object.fromEntries(FOODS.map((k) => [k, makeFood(k)])), { seaweed: [0.05, 4.7], shrimp: [-0.1, 5], clam: [0.02, 4.6] }); tank.warm(); await step(80);
  r.setRenderTarget(comp.renderTarget1); const compiled = Promise.all([r.compileAsync(scene, cam), r.compileAsync(tank.scene, tank.cam)]); r.setRenderTarget(null); await compiled; await step(88); tank.shoot(r); await step(92);
  const sound = oceanSound(cam); let last = performance.now(), slow = 0.03, calmF = 0, frames = 0, fixed = false;
  /** 느린 기기용: 번짐 효과와 계단 줄임을 끄고, 그림자와 물결 무늬를 드물게 다시 그린다. 물체 수와 모양은 그대로다 */
  let light = false; const lighten = () => { light = true; bloom.enabled = false; for (const q of [comp.renderTarget1, comp.renderTarget2]) { q.samples = 0; q.dispose(); } };
  function frame(now, sim, draw) {
    const raw = sim ?? (now - last) / 1000, dt = $('#parent').open ? 0 : Math.min(Math.max(raw, 0), 0.05); /* 부모 화면이 열려 있는 동안 놀이는 기다린다 */ if (sim == null) last = now; const mt = calm ? dt * 0.35 : dt; clock.value += mt; const t = clock.value;
    if (!light || frames % 3 === 0) ripple(); if (tank.on) { near.value = 900; tank.update(dt, t); } else {
    life.update(mt, t, LIVELY, cam); schools.update(mt, t, crew); guests.update(mt, t, cam, crew); for (const id in homes) { homes[id].update(t, dt, LIVELY); fx[id].update(t, dt, LIVELY); } game.update(dt, t);
    const k = 1 - Math.exp(-(at ? 2.4 : 2) * dt); if (at) { wt.copy(at.f ? at.f.p : at.t); wp.copy(DIR).multiplyScalar(at.d * Math.max(1, 0.95 / cam.aspect)); } else { wt.copy(HOME); wt.x = cam.aspect < 1.5 ? THREE.MathUtils.clamp(game.B.p.x * 0.8, -12.5, 12.5) * Math.min(1, (1.5 - cam.aspect) / 0.5) : 0; wp.copy(DIR).multiplyScalar(dist); }
    wp.applyAxisAngle(Y, calm ? 0 : Math.sin(t * 0.13) * 0.035).add(wt); wp.y = Math.max(wp.y, 1.15); tgt.lerp(wt, k); pos.lerp(wp, k); cam.position.copy(pos); near.value = Math.max(3, pos.z - 2); cam.lookAt(tgt); cam.updateMatrixWorld(); }
    const T = tank.on ? tank : null; pass.scene = T ? T.scene : scene; pass.camera = T ? T.cam : cam; particles.flush((H * dpr) / (2 * K)); sound.update(dt); r.shadowMap.autoUpdate = false; if (++frames % (light ? 6 : 2) === 0 || frames < 10) r.shadowMap.needsUpdate = true; pass.scene.updateMatrixWorld(); T ? T.eyes.update() : life.look(); if (sim == null || draw) comp.render(); if (sim != null) return;
    // 느린 기기에서는 해상도를 낮춤
    if (!fixed && frames > 12 && raw < 0.4 && !document.hidden) { slow += (raw - slow) * 0.12; if (++calmF > 24 && slow > 0.036 && !light && dpr < 0.95) { lighten(); calmF = -30; } else if (calmF > 24 && slow > 0.036 && dpr > 0.62) { dpr = Math.max(0.62, dpr * Math.max(0.7, Math.sqrt(0.03 / slow))); calmF = 0; size(); comp.render(); } }
    if (!window.__hold) requestAnimationFrame(frame);
  }
  window.ocean = { game, tank, frame, cam, scene, r, life, crew, guests, comp, view, lighten, get light() { return light; }, get dpr() { return dpr; }, set dpr(v) { fixed = true; dpr = v; size(); } };
  frame(performance.now()); if (!(await voice)) $('#start p').textContent = '음성 파일을 받지 못했습니다. 인터넷 연결을 확인하고 새로 고쳐 주세요.'; await fonts; await step(100); $('#start').classList.add('ready');
  const play = () => { if (hub && !me) return toMarket(); wake(); sfx.tap(); $('#start').hidden = true; if (!inside) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); navigator.wakeLock?.request('screen').then((l) => { const q = setInterval(() => { if (night()) { clearInterval(q); setTimeout(() => l.release().catch(() => {}), 90000); } }, 5000); }).catch(() => {}); game.start(); };
  const reload = () => { hush(); stopSound(); location.reload(); }, tick = keepTime({ playing: () => $('#start').hidden && !$('#parent').open, calm: () => !talking && (tank.on ? ['ask', 'free'].includes(tank.state) : game.state === 'idle'), soon: () => say(TX.bed.soon), end: (late) => (tank.on ? tank : game).end(late), reload }); window.ocean.tick = tick;
  { const h = $('#hint'); let q = 0; holdButton($('#gear'), () => { h.classList.remove('on'); quiet(); openParent(() => { if (night() && !day().asleep) reload(); }); }, () => { h.classList.add('on'); clearTimeout(q); q = setTimeout(() => h.classList.remove('on'), 3000); }); }
  $('#play').onclick = play; if (inside && me) { addEventListener('pointerdown', () => wake(), { once: true, capture: true }); play(); }
} catch (e) { console.error(e); $('#start p').textContent = '3D 바다를 열지 못했습니다. 크롬이나 엣지를 최신 버전으로 바꾸고 다시 열어 주세요.'; }
