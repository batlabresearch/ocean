// 내 수족관: 잡은 친구들이 사는 곳. 바다와는 다른 장면이고, 열려 있는 동안 바다는 멈춰 기다린다.
// 배고픈 친구의 생각 구름을 보고 → 알맞은 먹이를 물에 넣어 주면 → 다가와 오물오물 먹는다.
import * as THREE from 'three';
import { TOP, clock, near, focus, bubbles, sand, particles } from './water.js';
import { dress } from './geom.js';
import { Eyes } from './rig.js';
import { Pet } from './pet.js';
import { makeBubble } from './bubble.js';
import { makeFood, FOODS } from './food.js';
import { sfx } from './sound.js';
import { say, quiet } from './voice.js';
import { guide } from './guide.js';
import { el, pics, ui } from './ui.js';
import { store, stageOf } from './store.js';
import { drawThings } from './pics.js';
import { useThings, makeThing, DECO, LOOK } from './things.js';
import { makeHouse, HOMES } from './house.js';
import { makeDecor } from './deco.js';
import { makeBreath } from './breath.js';
import { EATS, TX, shuffle } from './data.js';
import { bedtime, tired } from './day.js';
const { sin, cos, PI, min, max, abs, hypot, random } = Math, V3 = THREE.Vector3, cl = (x, a, b) => min(b, max(a, x)), rnd = (a, b) => a + random() * (b - a), ease = (k) => k * k * (3 - 2 * k), $ = (s) => document.querySelector(s);
const TAN = Math.tan((16 * PI) / 180), DEEP = 6, P = new V3(), Q = new V3(), HUNGRY = 5 * 60e3, PER_VISIT = 4;
const HEART = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 88C20 66 8 50 8 33A22 22 0 0 1 50 26 22 22 0 0 1 92 33C92 50 80 66 50 88Z" fill="#ff5b7f"/><path d="M24 34A12 12 0 0 1 34 22" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="6" stroke-linecap="round"/></svg>';
const SHELL = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 90C20 86 6 62 10 42 14 20 34 10 50 10S86 20 90 42C94 62 80 86 50 90Z" fill="#ff9fb4"/><path d="M50 88 22 28M50 88 36 15M50 88V11M50 88 64 15M50 88 78 28" stroke="#e56d8c" stroke-width="5" stroke-linecap="round"/><path d="M36 84H64L60 95H40Z" fill="#e56d8c"/></svg>';

export function makeTank({ kit, reef, source, big }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.5, 200), eyes = new Eyes(80), root = new THREE.Group(); scene.add(eyes.m, root);
  const sun = new THREE.DirectionalLight('#ffeec4', 3.3), back = new THREE.DirectionalLight('#7fd0ff', 0.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; sun.shadow.intensity = 0.6; scene.add(sun, sun.target, new THREE.HemisphereLight('#c9f1f7', '#d8a468', 1.35), back); back.position.set(6, 5, -9);
  const box = { w: 16, h: 8.6, floor: 6.9, top: TOP - 0.55, bed: (x, z) => box.floor + 0.42 + 0.13 * sin(x * 0.7 + 1) * cos(z * 0.8) + 0.07 * sin(x * 1.7 - z) + max(0, -z - 0.6) * 0.2 };

  // ── 방과 선반, 유리 수조
  const flat = (frag, o = {}) => new THREE.ShaderMaterial({ uniforms: { uT: clock, wh: { value: new THREE.Vector2(16, 8.6) }, ...o.uni }, vertexShader: 'varying vec3 p,n;varying vec2 u;void main(){u=uv;p=position;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uT;uniform vec2 wh;varying vec3 p,n;varying vec2 u;void main(){${frag}}`, ...o.mat });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), flat('vec2 q=p.xy;float d=length(q*vec2(.8,1.));vec3 c=mix(vec3(1.05,.72,.42),vec3(.5,.24,.16),smoothstep(4.,34.,d));vec2 g=fract(q/3.4+vec2(floor(q.y/3.4)*.5,0.))-.5;c*=1.+.06*smoothstep(.1,.08,length(g));gl_FragColor=vec4(c,1.);')); scene.add(wall);
  const wood = flat('float g=sin(p.x*.6+sin(p.x*.23+p.y*3.)*1.4+p.z*5.+p.y*7.)*.5+.5;vec3 c=mix(vec3(.42,.17,.07),vec3(.62,.3,.13),g);c*=.62+.5*max(0.,dot(n,normalize(vec3(-.2,1.,.5))));gl_FragColor=vec4(c,1.);'), shelf = new THREE.Mesh(new THREE.BoxGeometry(120, 9, 11), wood); scene.add(shelf);
  const water = flat(`vec2 q=vec2(p.x*wh.x,p.y*wh.y);float y=u.y;vec3 c=mix(vec3(.02,.2,.42),vec3(.16,.72,.86),smoothstep(0.,1.05,y));float s=0.;for(int i=0;i<4;i++){float f=float(i);float x=q.x+(1.-y)*wh.y*.42-(f-1.5)*wh.x*.23+.5*sin(uT*.21+f*2.);s+=smoothstep(1.1+.3*f,0.,abs(x))*(.55+.45*sin(uT*.5+f*1.9));}c+=vec3(.3,.5,.45)*s*y*y*.55;gl_FragColor=vec4(c,1.);`), pane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), water), sides = [1, -1].map((s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat('float y=u.y;vec3 c=mix(vec3(.02,.22,.44),vec3(.18,.76,.88),y);gl_FragColor=vec4(c*1.12,1.);')); m.rotation.y = -s * PI / 2; m.userData.s = s; root.add(m); return m; }); root.add(pane);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 90, 12).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: { uT: clock }, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'uniform float uT;varying float h;void main(){vec4 w=modelMatrix*vec4(position,1.);h=sin(w.x*1.3+uT*1.6)*.5+sin(w.x*2.3-uT*1.2+w.z*1.8)*.3+sin(w.z*2.6+uT*1.9)*.2;w.y+=h*.09;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying float h;void main(){gl_FragColor=vec4(mix(vec3(.35,.86,.95),vec3(1.,1.05,1.05),smoothstep(-.3,.9,h)),.62);}' })); root.add(top);
  const frameMat = flat('float l=.6+.55*max(0.,dot(n,normalize(vec3(-.35,.8,.55))))+.25*pow(max(0.,dot(n,normalize(vec3(-.3,.5,.9)))),18.);gl_FragColor=vec4(vec3(1.5,1.27,.98)*l,1.);'), ring = new THREE.Mesh(new THREE.BufferGeometry(), frameMat); root.add(ring);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat('float d=p.x*wh.x+p.y*wh.y*.75;float a=smoothstep(.55,.45,abs(d+wh.x*.36))+.6*smoothstep(.22,.14,abs(d+wh.x*.36-1.05));a*=smoothstep(-.5,.45,p.y);gl_FragColor=vec4(vec3(1.),a*.1);', { mat: { transparent: true, depthWrite: false } })); glass.renderOrder = 20; root.add(glass);
  const ground = new THREE.Mesh(new THREE.BufferGeometry(), reef.sand); ground.receiveShadow = true; root.add(ground);
  const round = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, PI * 1.5); return s; };
  let W = 1, H = 1, on = false, run = 0, now = 0, state = 'off', asked = null, tries = 0, lull = 0, fedDone = null, leave = null, guided = false, met = false, drag = null, plate = null, cloud = null, moving = 0;
  const look = new V3(), base = new V3(), pets = [];
  /** false 면 방과 수조를 치우고 넓은 바다가 보이게 한다 (숨 쉬기 놀이) */
  let indoor = true; const room = (v) => { indoor = v; for (const q of [wall, shelf, pane, ...sides, ring, glass, ground, top]) q.visible = v; fit(innerWidth, innerHeight); };
  function fit(w, h) {
    W = w; H = h; const a = W / H; if (a >= 1.15) { box.h = 8.6; box.w = cl((box.h + 3.7) * a - 1.6, 11, 21); } else { box.w = 9.4; box.h = cl((box.w + 1.1) / a - 4.6, 8.6, 13.5); } // 넓은 바다: 화면을 물로 채우되, 물 위로 올라온 친구가 이름표에 가리지 않을 만큼 하늘을 남긴다
    const see = max(box.h + 2.5, box.w / a), u = cl(min(W, H) * 0.094, 54, 84), sky = a < 1 ? cl(((u + 110 + 0.05 * W) * see) / H, 2.8, 5.2) : 2.8; if (!indoor) box.h = see - sky + 0.3; box.floor = TOP - box.h; const mid = (TOP + box.floor) / 2, all = box.h + 3.7;
    cam.aspect = a; cam.updateProjectionMatrix(); const d = max(all / 2 / TAN, (box.w + 1.1) / 2 / (TAN * a)) + DEEP / 2; cam.position.set(0, mid + 0.9, d); look.set(0, mid - 1.0, 0); if (!indoor) { cam.position.set(0, TOP - 1.9, see / 2 / TAN + 0.6); look.set(0, TOP + sky - see / 2, 0); } base.copy(cam.position);
    wall.position.set(0, mid + 1, -9); shelf.position.set(0, box.floor - 0.42 - 4.5, 0.5); pane.position.set(0, mid, -DEEP / 2); pane.scale.set(box.w, box.h, 1); water.uniforms.wh.value.set(box.w, box.h); glass.material.uniforms.wh.value.set(box.w, box.h); glass.position.set(0, mid, DEEP / 2); glass.scale.set(box.w, box.h, 1);
    for (const s of sides) { s.position.set((s.userData.s * box.w) / 2, mid, 0); s.scale.set(DEEP, box.h, 1); } top.position.set(0, TOP - 0.45, 0); top.scale.set(box.w, 1, DEEP);
    const o = round(box.w + 0.7, box.h + 0.9, 1), i = round(box.w - 0.25, box.h - 0.1, 0.75); o.holes.push(new THREE.Path(i.getPoints(14))); ring.geometry.dispose(); ring.geometry = new THREE.ExtrudeGeometry(o, { depth: 0.42, bevelEnabled: true, bevelSize: 0.13, bevelThickness: 0.13, bevelSegments: 5, curveSegments: 14 }); ring.position.set(0, mid, DEEP / 2);
    const g = new THREE.PlaneGeometry(box.w, DEEP, 70, 30).rotateX(-PI / 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, box.bed(p.getX(k), p.getZ(k))); g.computeVertexNormals(); for (let k = p.count - 71; k < p.count; k++) { p.setY(k, box.floor - 0.8); p.setZ(k, DEEP / 2 - 0.12); } ground.geometry.dispose(); ground.geometry = dress(g, '#ffffff');
    decor.fit(); house.layout(); breath.layout();
    Object.assign(sun.shadow.camera, { left: -box.w / 2 - 1, right: box.w / 2 + 1, top: 9, bottom: -9, far: 40 }); sun.shadow.camera.updateProjectionMatrix(); sun.position.set(-6, mid + 15, 7); sun.target.position.set(0, mid, 0);
    for (const q of pets) if (q.act === 'swim') q.spot(box, q.T);
  }

  // ── 게임 안의 시간. 나가면 기다리던 것을 모두 놓아준다
  const timers = [], wait = (s) => new Promise((r) => timers.push({ end: now + s, r })), tween = (s, fn) => new Promise((r) => timers.push({ at: now, end: now + s, fn, r }));
  const free = () => { for (const q of timers.splice(0)) q.r(); };

  const layer = $('#layer'), sea = $('#sea'), hut = $('#hut'), spout = $('#spout');
  // ── 바다 집 놀이와 꾸미기
  const guests = {}, kitT = { scene, root, box, cam, eyes, layer, wait, tween, source, big, sand: reef.sand, room: (v) => room(v), eye: () => cam.position.z, cast: (x, y) => cast(x, y), pets: (who, n, src) => (guests[who + n] ??= new Pet({ who, v: store.pets.filter((p) => p.who === who)[n]?.v ?? n }, src, eyes, scene)) };
  useThings({ kit, reef }); const decor = makeDecor(kitT), house = makeHouse(kitT), breath = makeBreath(kitT);
  // ── 화면에 놓이는 것: 먹이 쟁반, 생각 구름, 바다로 가는 방울
  function tray() { plate = el('<div id="foods"></div>'); for (const k of FOODS) { const b = el(`<button type="button" aria-label="${k}"><img src="${pics[k]}" alt="" draggable="false"></button>`); b.dataset.food = k; b.addEventListener('pointerdown', (e) => pick(e, k, b)); plate.append(b); } layer.append(plate); }
  /** 생각 구름. how: open 그림이 보임, shut 조개로 덮임, heart 하트 */
  function think(p, how) { if (!p) { cloud?.remove(); cloud = null; return; } if (!cloud || cloud.pet !== p) { cloud?.remove(); cloud = el(`<button type="button" id="think" aria-label="Peek"><span class="pic"><img src="${pics[EATS[p.who]]}" alt=""></span><span class="shell">${SHELL}</span><span class="heart">${HEART}</span><i></i><i></i></button>`); cloud.pet = p; cloud.onclick = () => peek(p); layer.append(cloud); follow(); } cloud.className = how; }
  function follow() { if (!cloud) return; const p = cloud.pet; P.copy(p.p); P.y += p.floor ? 0.95 * p.S : p.kind === 'seahorse' ? 1.05 * p.S : p.rad * 1.05; const a = ui.at(P, cam), s = cloud.offsetWidth || 120, left = a.x > W * 0.6 ? -1 : 1, x = cl(a.x + left * s * 0.62, s * 0.6, W - s * 0.6), y = max(a.y - s * 0.8, s * 0.62); cloud.classList.toggle('left', left < 0); cloud.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  function peek(p) { if (state !== 'ask' || p !== asked) return; lull = 0; sfx.shell(); think(p, 'open'); say(TX.eats[EATS[p.who]]); const c = cloud; if (p.d.n >= 2) wait(3.5).then(() => cloud === c && state === 'ask' && think(p, 'shut')); }

  // ── 먹이 집어서 물에 넣기
  const foods = [], ray = new THREE.Raycaster(), m2 = new THREE.Vector2(), cast = (x, y) => { m2.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2); ray.setFromCamera(m2, cam); return ray.ray; };
  const inWater = (x, y, z = 1.3) => { const r = cast(x, y), k = (z - r.origin.z) / r.direction.z; P.copy(r.origin).addScaledVector(r.direction, k); return abs(P.x) < box.w / 2 - 0.1 && P.y > box.floor + 0.1 && P.y < TOP + 0.4 ? P : null; };
  function pick(e, k, b) {
    if (!on || drag) return; e.preventDefault(); lull = 0; sfx.tap(0.8); const g = el(`<img class="drag" src="${pics[k]}" alt="">`); layer.append(g); drag = { k, b, g, x0: e.clientX, y0: e.clientY, id: e.pointerId }; b.classList.add('up'); const at = (q) => { g.style.transform = `translate(${q.clientX}px,${q.clientY}px)`; }; at(e); try { b.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ }
    const mv = (q) => q.pointerId === drag?.id && at(q), end = (q) => { if (q.pointerId !== drag?.id) return; b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', end); b.removeEventListener('pointercancel', end); drag = null; b.classList.remove('up'); const tap = hypot(q.clientX - e.clientX, q.clientY - e.clientY) < 14, w = q.type === 'pointerup' && (tap ? over() : inWater(q.clientX, q.clientY)); if (w && give(k, w)) g.remove(); else { sfx.soft(0.6); const o = b.getBoundingClientRect(); g.animate([{}, { transform: `translate(${o.x + o.width / 2}px,${o.y + o.height / 2}px) scale(.8)`, opacity: 0.2 }], { duration: 320, easing: 'ease-in-out' }).finished.catch(() => {}).then(() => g.remove()); } };
    b.addEventListener('pointermove', mv); b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
  }
  /** 끌지 않고 누르기만 하면 배고픈 친구 위에서 떨어짐 */
  const over = () => P.set(asked ? cl(asked.p.x + (asked.p.x > 0 ? -1.9 : 1.9), -box.w / 2 + 1.5, box.w / 2 - 1.5) : rnd(-0.25, 0.25) * box.w, box.top - 0.6, 1.3);
  function give(kind, at) {
    if (!on || !['ask', 'free'].includes(state) || foods.length > 3) return false; const m = makeFood(kind), f = { kind, m, p: new V3(cl(at.x, -box.w / 2 + 1.7, box.w / 2 - 1.7), cl(at.y, box.floor + 2.1, box.top - 0.5), 1.3), s: 0, size: 0.52, side: 1, spin: rnd(0, 6), t: 0, by: null, goal: null, gone: false }; m.scale.setScalar(0.001); root.add(m); foods.push(f); sfx.plop(); bubbles(f.p, 9, 0.07, 0.25); lull = 0;
    if (state === 'ask') { if (EATS[asked.who] === kind) right(asked, f); else wrong(asked, f); } else { const q = eater(kind, f); if (q) eat(q, f).then((ok) => { if (ok && on) { q.glad = 2; say('Yum, yum!'); store.fed(q.d); } }); }
    return true;
  }
  const eater = (kind, f, not) => pets.filter((q) => q !== not && !q.dark && EATS[q.who] === kind && !['eat', 'ride'].includes(q.act) && (!q.floor || true)).sort((a, b) => a.p.distanceTo(f.p) - b.p.distanceTo(f.p))[0];
  const drop = (f) => { f.gone = true; root.remove(f.m); const i = foods.indexOf(f); if (i >= 0) foods.splice(i, 1); };
  /** 다가와 세 입에 나누어 먹음 */
  async function eat(p, f) {
    const my = run; f.by = p; f.side = p.p.x < f.p.x ? 1 : -1; if (!p.floor) { const need = p.K.mouth[2] * p.S + 0.9; if (f.p.x - f.side * need < -box.w / 2 + 1 || f.p.x - f.side * need > box.w / 2 - 1) f.side *= -1; } p.food = f; p.near = p.close = false; p.at = 0; p.act = 'eat'; let n = 0; while (!p.near && n++ < 160) { await wait(0.1); if (my !== run) return false; }
    for (const s of [0.74, 0.46, 0]) { p.jab = 1; p.chew = 0.3; await wait(0.16); if (my !== run) return false; sfx.bite(); sand(f.p, 5, 0.22, 0.35, [0, 0, 0]); bubbles(f.p, 2, 0.05, 0.12); f.want = s; await wait(s ? 0.62 : 0.3); if (my !== run) return false; } drop(f); p.food = null; p.at = 0; if (asked && p !== asked) { p.spot(box, p.T, asked); p.act = 'swim'; } else { p.act = 'rest'; p.rest = 1.2; p.face = p.yaw * 0.5; } return true;
  }
  async function right(p, f) {
    const my = run; state = 'busy'; quiet(); think(p, 'open'); plate.querySelectorAll('.hint').forEach((b) => b.classList.remove('hint')); if (!(await eat(p, f))) return; store.fed(p.d); think(p, 'heart'); sfx.chime(0.8); p.c = p.p.clone(); p.c.x = cl(p.c.x, -box.w / 2 + 3.2, box.w / 2 - 3.2); p.c.z = 0.2; p.ang = 0; p.glad = 6; p.act = 'happy'; p.at = 0; await say(`${TX.yum} ${TX.eats[f.kind]}`); if (my !== run) return; await wait(0.5); if (my !== run) return; think(null); fedDone?.();
  }
  async function wrong(p, f) {
    const my = run; state = 'busy'; tries++; quiet(); await wait(0.9); if (my !== run) return; p.no = 1.9; sfx.swish(0.6); think(p, 'open'); f.away = p.p.x > 0 ? -1 : 1; const q = eater(f.kind, f, p); if (q) eat(q, f); else f.fade = true; await say(`${TX.nofood} ${TX.eats[EATS[p.who]]}`); if (my !== run) return; state = 'ask'; lull = 0; if (tries > 1) hint();
  }
  const hint = () => plate?.querySelector(`[data-food=${EATS[asked.who]}]`).classList.add('hint');

  // ── 수족관에서의 하루
  const bubs = [0, 1, 2].map(() => { const b = makeBubble(root); b.line = false; b.r = 0; b.update(0); return b; });
  /** 새 친구가 방울을 타고 물 위에서 내려와 퐁 하고 나옴 */
  async function arrive(p, i, n) {
    const my = run; p.act = 'ride'; await wait(i * 1.1); let b; while (my === run && !(b = bubs.find((q) => !q.busy))) await wait(0.2); if (my !== run) return; b.busy = true; const r = p.fit.r * 1.12, x = n > 1 ? (((i * 0.382) % 1) - 0.5) * (box.w - 5) : -0.8, z = 1, y1 = p.floor ? box.bed(x, z) + r * 0.95 : box.floor + box.h * (0.42 + 0.1 * (i % 3)); p.show(true); let wet = false;
    await tween(2.5, (k) => { const e = 1 - (1 - k) ** 2; b.r = r; b.p.set(x + 0.25 * sin(k * 5), TOP + 2.6 + (y1 - TOP - 2.6) * e, z); p.p.copy(b.p); p.p.y -= p.fit.y * p.S; if (!wet && b.p.y < TOP) { wet = true; sfx.plop(); bubbles(b.p, 16, 0.09, r * 0.8); b.u.wob.value = 1.2; } }); await wait(0.5); b.r = 0; b.busy = false; if (my !== run) return; sfx.burst(); bubbles(b.p, 24, 0.1, r * 0.8); if (p.floor) { const y0 = p.p.y, y = box.bed(x, z); await tween(0.5, (k) => { p.p.y = y0 + (y - y0) * k; }); sand(p.p, 6, 0.35, 0.6); } p.act = 'rest'; p.at = 0; p.rest = 1; p.glad = 2.5; p.d.fresh = false; store.save();
  }
  function sync() { store.pets.forEach((d) => { let p = pets.find((q) => q.d === d); if (!p) { const l = source().filter((f) => f.who === d.who); p = new Pet(d, l[d.v % l.length] ?? l[0], eyes, scene); pets.push(p); } if (!d.fresh) { p.show(true); if (p.act === 'ride' || p.p.lengthSq() < 0.01) { p.spot(box, p.p); p.p.x = ((((pets.indexOf(p) * 0.618 + 0.13) % 1) - 0.5) * (box.w - 3.6)); p.act = 'rest'; p.at = 0; } } else { p.show(false); p.act = 'ride'; } if (['ask', 'eat', 'come', 'happy'].includes(p.act)) { p.act = 'rest'; p.at = 0; } p.food = null; p.no = 0; }); }
  /** 배고픈 친구가 앞으로 나오면 나머지는 천천히 비켜 줌 */
  const front = (p) => { p.at = 0; if (p.floor) p.T.copy(p.p); else p.T.set((p.p.x > 0 ? 1 : -1) * min(2.4, box.w * 0.2), box.floor + box.h * 0.46, 1.4); p.act = 'come'; for (const q of pets) if (q !== p && !q.dark && ['swim', 'rest', 'happy'].includes(q.act)) { q.spot(box, q.T, p); q.act = 'swim'; q.at = 0; } };
  async function ask(p, my) {
    asked = p; tries = 0; state = 'ask'; lull = 0; front(p); think(p, 'open'); const done = new Promise((r) => (fedDone = r)), old = p.d.n >= 2; const c = cloud; (async () => { const ok = await say(`${TX.name(p.who)} ${TX.hungry} ${TX.ask}`); if (my !== run || !ok || state !== 'ask') return; if (old && cloud === c) { think(p, 'shut'); sfx.shell(); say(TX.peek); } })(); await done; fedDone = null; asked = null;
  }
  /** 하루 놀이가 끝나면: 먹이와 단추를 치우고 모두 바닥 가까이에서 잠든다. 깨어나는 것은 부모 화면에서 */
  function night() {
    if (state === 'night') return; run++; quiet(); state = 'night'; $('.shield .skip')?.click(); free(); think(null); asked = null; layer.querySelectorAll('.drag').forEach((q) => q.remove()); drag = null; for (const f of [...foods]) drop(f); for (const b of bubs) { b.r = 0; b.busy = false; }
    const up = pets.filter((p) => !p.dark); for (const p of up) { p.food = null; p.no = 0; p.glad = 0; p.face = p.yaw * 0.5; p.act = 'doze'; p.at = 0; }
    return bedtime({ text: TX.bed, nap: () => up.forEach((p, i) => setTimeout(() => { p.sleep = true; }, i * 380)), heads: () => up.filter((p) => p.sleep).map((p) => ui.at(P.copy(p.p).setY(p.p.y + p.rad * 0.7), cam)) });
  }
  async function story(my) {
    const live = () => my === run; state = 'busy'; if (!store.pets.length) { state = 'free'; sea.classList.add('call'); await say(TX.empty); if (live()) await invite(); return; }
    const fresh = pets.filter((p) => p.d.fresh), old = pets.length > fresh.length; if (old && !met && !tired()) { met = true; await say(TX.back); if (!live()) return; } met = true;
    if (fresh.length) { say(TX.arrive); await Promise.all(fresh.map((p, i) => arrive(p, i, fresh.length))); if (!live()) return; await wait(0.5); if (!live()) return; } if (tired()) return night();
    const t = Date.now(), first = new Set(fresh), list = shuffle(pets.filter((p) => t - p.d.ate > HUNGRY || p.d.ate > t)).sort((a, b) => first.has(b) - first.has(a) || a.d.ate - b.d.ate).slice(0, PER_VISIT);
    if (list.length && !guided) { guided = true; await show(list[0]); if (!live()) return; }
    for (const p of list) { await ask(p, my); if (!live()) return; if (tired()) return night(); }
    state = 'busy'; sfx.chime(); for (const p of pets) { p.glad = 5; if (!p.floor && p.act !== 'eat') { p.c = p.p.clone(); p.c.x = cl(p.c.x, -box.w / 2 + 3.2, box.w / 2 - 3.2); p.c.y = cl(p.c.y, box.floor + 2.6, box.top - 1.6); p.c.z = cl(p.c.z, -0.4, 0.8); p.ang = random() * 6; p.at = 0; p.act = 'happy'; } } await say(TX.full); if (!live()) return; state = 'free'; lull = 0; sea.classList.add('call'); await invite(); if (!live() || state !== 'free') return; await say(TX.fish);
  }
  /** 먹이 주는 법: 손이 먹이를 집어 물에 넣는 모습을 보여 준다 */
  async function show(p) {
    const was = state; state = 'guide'; front(p); think(p, 'open'); const b = plate.querySelector(`[data-food=${EATS[p.who]}]`), g = el(`<img class="drag" src="${pics[EATS[p.who]]}" alt="" style="opacity:0">`); layer.append(g); const at = { x: W / 2, y: H / 2 };
    await guide([{ say: TX.feed[0], at: () => ({ x: W / 2, y: H * 0.45 }) }, { say: TX.feed[1], at: () => { const r = cloud.getBoundingClientRect(); return { x: r.x + r.width * 0.55, y: r.y + r.height * 0.6 }; } }, { say: TX.feed[2], at: () => at, run: (k) => { const r = b.getBoundingClientRect(), q = ui.at(p.p, cam), e = ease(cl((k - 0.18) / 0.6, 0, 1)), x1 = q.x + (q.x > W / 2 ? -1 : 1) * W * 0.12, y0 = r.y + r.height / 2; at.x = r.x + r.width / 2 + (x1 - r.x - r.width / 2) * e; at.y = y0 + (q.y - y0) * e; g.style.opacity = k > 0.97 ? 0 : 1; g.style.transform = `translate(${at.x}px,${at.y}px)`; } }]); g.remove(); if (state === 'guide') state = was; lull = 0;
  }
  /** 수족관에서 여는 놀이: 바다 집 설계하기(끝내면 꾸미기)와 숨 쉬기 놀이. 그동안 수족관 친구들과 꾸민 것은 자리를 비킨다 */
  const played = {}, build = () => enter('house'), dive = () => enter('breath');
  async function enter(name) {
    const G = name === 'house' ? house : breath, stage = stageOf(name); if (moving || !['ask', 'free'].includes(state)) return; moving = 1; quiet(); sfx.wrap(); const back = ++run; free(); state = 'build'; hut.classList.remove('call'); spout.classList.remove('call'); const a = await sweep('0%', '80%'); think(null); drag?.g.remove(); drag = null; for (const f of [...foods]) drop(f); for (const p of pets) p.show(false); decor.show(false); asked = null; document.body.classList.add('busy'); const game = G.play(stage, name === 'house' && stage > 3 ? 1 : 2); await wait(0.2); const b = await sweep('80%', '0%'); veil.hidden = true; a.cancel(); b.cancel(); moving = 0;
    const r = await game; moving = 1; const c = await sweep('0%', '80%'); G.close(); played[name] = true; if (!on || back !== run) { moving = 0; return; } sync(); for (const p of pets) if (!p.d.fresh) p.show(true); decor.show(true); await wait(0.1); const d = await sweep('80%', '0%'); veil.hidden = true; c.cancel(); d.cancel(); moving = 0;
    if (r === 'done' && name === 'house') { await decor.play(); if (back !== run) return; sfx.chime(0.8); await say(TX.house.pretty); if (back !== run) return; }
    document.body.classList.remove('busy'); const like = pets.filter((p) => { p.dens = decor.dens(p.who); return p.dens.length; }); if (r === 'done' && name === 'house' && like.length) { for (const p of like) { p.act = 'swim'; p.at = 0; p.glad = 5; for (let i = 0; i < 9 && !p.dens.some((q) => abs(q.x - p.T.x) < 1.3); i++) p.spot(box, p.T); } await say(TX.house.live); if (back !== run) return; }
    story(++run);
  }
  /** 아직 해 보지 않은 놀이를 차례로 권한다 */
  const invite = async () => { const n = !played.house ? 'house' : !played.breath ? 'breath' : null; if (n) { (n === 'house' ? hut : spout).classList.add('call'); await say(TX[n].call); } };
  // ── 문 여닫기: 방울이 화면을 덮었다가 걷힘
  const veil = $('#veil'), sweep = async (from, to) => { veil.hidden = false; const a = veil.animate([{ clipPath: `circle(${from} at 50% 55%)` }, { clipPath: `circle(${to} at 50% 55%)` }], { duration: 520, easing: 'ease-in-out', fill: 'forwards' }); await Promise.race([a.finished.catch(() => {}), new Promise((r) => setTimeout(r, 800))]); return a; };
  async function visit() {
    if (moving || on) return; moving = 1; quiet(); sfx.wrap(); const a = await sweep('0%', '80%'), my = ++run, help = $('#help'), was = help.onclick; on = true; near.value = 900; focus.value.w = 0; particles.to(scene); document.body.classList.add('home'); fit(innerWidth, innerHeight); sync(); if (store.pets.length) tray(); sea.hidden = hut.hidden = spout.hidden = false; for (const b of [sea, hut, spout]) b.classList.remove('call'); hut.onclick = build; spout.onclick = dive; for (const p of pets) p.dens = decor.dens(p.who); const gone = new Promise((r) => (leave = r)); sea.onclick = () => { if (moving) return; sfx.tap(); leave(); }; help.onclick = () => { if (house.on) return house.help(); if (breath.on) return breath.help(); if (decor.on) return decor.help(); if (state === 'ask') show(asked).then(() => { if (state === 'busy') state = 'ask'; }); }; await wait(0.15); const b = await sweep('80%', '0%'); veil.hidden = true; a.cancel(); b.cancel(); moving = 0;
    story(my); await gone; moving = 1; run++; quiet(); sfx.wrap(); const c = await sweep('0%', '80%'); $('.shield .skip')?.click(); free(); think(null); plate?.remove(); plate = null; drag?.g.remove(); drag = null; layer.querySelectorAll('.drag').forEach((q) => q.remove()); for (const f of [...foods]) drop(f); for (const q of bubs) { q.r = 0; q.busy = false; } for (const p of pets) if (p.d.fresh && !p.dark) p.d.fresh = false; store.save(); asked = null; state = 'off'; sea.hidden = hut.hidden = spout.hidden = true; help.onclick = was; document.body.classList.remove('home'); on = false; const d = await sweep('80%', '0%'); veil.hidden = true; c.cancel(); d.cancel(); moving = 0;
  }
  function down(e) {
    if (house.on) return house.down(e); if (breath.on) return breath.down(e); if (decor.on) return decor.down(e);
    if (!['ask', 'free', 'night'].includes(state)) return; const r = cast(e.clientX, e.clientY); let best = null, bd = 1e9; for (const p of pets) { if (p.dark || p.act === 'ride') continue; Q.copy(p.p); if (p.floor) Q.y += 0.4 * p.S; const d = ray.ray.distanceToPoint(Q); if (d < p.rad * 1.25 && r.origin.distanceTo(Q) < bd) { bd = r.origin.distanceTo(Q); best = p; } }
    if (state === 'night') { if (best?.sleep) { best.sleep = false; sfx.soft(0.6); setTimeout(() => { best.sleep = true; }, 1500); } return; } lull = 0; if (!best) { const q = inWater(e.clientX, e.clientY); if (q) { sfx.nib(0.7); bubbles(q, 4, 0.06, 0.15); } return; } if (best === asked) return peek(best); sfx.tap(); best.glad = 2.5; best.jab = 1; say(TX.name(best.who));
  }
  function remind() { lull = 0; if (state === 'ask') { think(asked, 'open'); say(TX.ask); if (remind.n++ > 0 || tries) hint(); } }

  /** 처음 열 때 한 번: 놀이에 쓰는 모형을 장면에 모두 넣어 셰이더를 미리 만들고(warm), 그 셰이더로 단추 그림을 찍은 뒤(shoot) 치운다 */
  let models = null; const warm = () => { models = new THREE.Group(); for (const [a, l] of [['d-', DECO], ['h-', HOMES]]) for (const k of l) { const g = makeThing(k); g.name = a + k; models.add(g); } scene.add(models); house.warm(true); breath.warm(true); };
  const shoot = (r) => { const l = [...models.children]; scene.remove(models); house.warm(false); breath.warm(false); drawThings(r, Object.fromEntries(l.map((g) => [g.name, g])), Object.fromEntries(l.map((g) => [g.name, LOOK[g.name.slice(2)]])), scene); models = null; };

  /** 시간이 다 되었을 때. late: 넘긴 시간(초). 집 짓기와 숨 쉬기 놀이는 다섯 분, 꾸미기와 먹이 주기는 일 분까지 기다려 준다 */
  function end(late) { if (moving || !on) return; if (state === 'free' || (state === 'ask' && late >= 60)) night(); else if ((house.on || breath.on) && late >= 300) $('#out')?.click(); else if (decor.on && late >= 60) $('#ok')?.click(); }

  return { night, end, scene, cam, eyes, pets, box, foods, house, decor, breath, build, dive, warm, shoot, fit, visit, down, give, peek, get on() { return on; }, get state() { return state; }, get asked() { return asked; }, get moving() { return moving; }, go: () => leave?.(),
    update(dt, t) {
      now += dt; for (let i = timers.length - 1; i >= 0; i--) { const q = timers[i]; if (!q) continue; q.fn?.(min(1, (now - q.at) / max(1e-3, q.end - q.at))); if (now >= q.end) { timers.splice(i, 1); q.r(); } }
      for (const p of pets) if (!p.dark) p.step(dt, t, box, pets, asked); house.update(dt, t); decor.update(dt, t); breath.update(dt, t);
      for (const f of [...foods]) { f.t += dt; if (f.away && !(f.by && f.by.near)) { f.gone0 ??= f.p.x; if (abs(f.p.x - f.gone0) < 3.4 && abs(f.p.x) < box.w / 2 - 1.8) f.p.x += f.away * 1.2 * dt; } // 먹지 않는 먹이는 물살에 밀려감
        f.want ??= 1; f.s += (f.want - f.s) * min(1, 7 * dt); const held = f.by && (f.by.near || f.want < 1); if (f.by?.floor && f.goal) { P.copy(f.goal).sub(f.p); const d = P.length(), v = min(1.5, d * 1.6); if (d > 0.02) f.p.addScaledVector(P, (v * dt) / d); } else if (!held) { const lo = box.bed(f.p.x, f.p.z) + 0.35; f.p.y = max(lo, f.p.y - (f.by ? 0.12 : 0.55) * dt * min(1, f.t)); if (f.p.y <= lo && !f.by) f.fade = true; } if (f.fade) { f.want = 0; if (f.s < 0.03) { bubbles(f.p, 6, 0.06, 0.2); drop(f); continue; } } f.m.position.copy(f.p); f.m.position.y += 0.04 * sin(t * 1.7 + f.spin); f.m.rotation.set(0.12 * sin(t * 1.1 + f.spin), 0.35 * sin(t * 0.7 + f.spin), 0.14 * sin(t * 1.3 + f.spin)); f.m.scale.setScalar(max(0.001, f.size * f.s)); }
      for (const b of bubs) b.update(dt); if (state === 'ask' && !drag) { lull += dt; if (lull > 11) remind(); } else if (state !== 'ask') remind.n = 0;
      cam.position.set(base.x + 0.5 * sin(t * 0.17), base.y + 0.12 * sin(t * 0.23), base.z); cam.lookAt(look); cam.updateMatrixWorld(); follow();
    } };
}
