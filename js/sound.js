// 바닷속 소리: 모두 코드로 만든 부드럽고 작은 소리. 동물이 실제로 움직인 순간에 울리고, 화면 속 위치에 따라 좌우와 크기가 달라진다.
import * as THREE from 'three';
import { hear } from './life.js';
import { speaker, keepSound } from './hub.js';
import { store } from './store.js';
let ac = null, unlock = () => {}, duckTo = () => {}, hush = null, setOut = () => {};
/** 말소리가 쓰는 소리 장치 */
export const ctx = () => ac;
export const wake = () => unlock();
keepSound(ctx, wake);
/** 말하는 동안 바다 소리를 낮춤 */
export const duck = (on) => duckTo(on ? 0.35 : 1);
/** 부모 화면에서 소리를 켜고 끌 때 */
export const soundOn = () => setOut();
/** 화면을 새로 열기 전에: 소리 장치는 마켓의 것이라 저절로 멈추지 않는다 */
export const stopSound = () => hush?.disconnect();
/** 낚시에서 바로 부르는 소리: sfx.nib() 등 */
export const sfx = {};
/** 여기 숫자로 크기를 조절: sea 바탕 물소리, drops 멀리서 오르는 물방울, 나머지는 동물 소리 */
const LOUD = { sea: 0.05, drops: 0.1, bubble: 0.16, whistle: 0.075, call: 0.06, ring: 0.16, swish: 0.13, sand: 0.1, snap: 0.13, munch: 0.09, peck: 0.09, pop: 0.16, hop: 0.12, creak: 0.05, chime: 0.12, tap: 0.16, nib: 0.2, tug: 0.3, wrap: 0.24, reel: 0.12, burst: 0.26, soft: 0.12, shell: 0.12, plop: 0.2, bite: 0.2, thud: 0.3, gush: 0.24, stream: 0.075, glint: 0.09, blow: 0.26, spout: 0.3, inhale: 0.2, part: 0.16 };
/** 같은 소리가 다시 나기까지 쉬는 시간(초) */
const REST = { sand: 0.45, snap: 0.5, peck: 0.9, munch: 1.2, whistle: 5, call: 1.5, swish: 0.4, bubble: 0.2 };
const SR = 32000, rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2, make = (sec, f) => { const n = Math.floor(sec * SR), b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = f(i / SR, i / n); return b; };
const low = (b, hz) => { const a = 1 - Math.exp(-TAU * hz / SR); let y = 0, z = 0; for (let i = 0; i < b.length; i++) { y += a * (b[i] - y); z += a * (y - z); b[i] = z; } return b; };
const norm = (b, p = 0.8) => { let m = 1e-6; for (const v of b) m = Math.max(m, Math.abs(v)); for (let i = 0; i < b.length; i++) b[i] *= p / m; return b; };
/** 물방울 하나: 음이 살짝 올라가며 톡 사라짐 */
const drop = (f, up, len) => { let ph = 0; return make(len, (t, k) => { ph += (TAU * f * (1 + up * k)) / SR; return Math.sin(ph) * Math.min(1, t * 220) * Math.exp(-k * 5.5); }); };
const mixIn = (len, list) => { const b = new Float32Array(Math.floor(len * SR)); for (const [at, s, g] of list) { const o = Math.floor(at * SR); for (let i = 0; i < s.length && o + i < b.length; i++) b[o + i] += s[i] * g; } return b; };
const tone = (len, fs) => { let ph = 0; return make(len, (t, k) => { ph += (TAU * fs(k)) / SR; return (Math.sin(ph) + 0.12 * Math.sin(2 * ph)) * Math.sin(Math.PI * k) ** 0.8; }); };
const hiss = (len, hz, e) => low(make(len, (t, k) => (Math.random() * 2 - 1) * e(k)), hz);
const VOICE = {
  bubble: () => mixIn(0.5, Array.from({ length: 2 + (Math.random() * 3 | 0) }, (_, i) => [i * rnd(0.05, 0.1), drop(rnd(320, 640), rnd(0.5, 1.1), rnd(0.07, 0.13)), rnd(0.4, 1)])),
  ring: () => mixIn(0.7, [[0, drop(150, 0.7, 0.32), 1], [0.16, drop(300, 0.8, 0.14), 0.5], [0.27, drop(420, 0.7, 0.1), 0.35]]),
  whistle: () => { const a = rnd(720, 900), r = rnd(1.35, 1.6); return tone(rnd(0.55, 0.8), (k) => a * (1 + (r - 1) * Math.sin(k * Math.PI * 0.9)) * (1 + 0.012 * Math.sin(k * 40))); },
  call: () => { const a = rnd(640, 820); return mixIn(0.62, [[0, tone(0.16, (k) => a * (1 + 0.35 * k)), 0.8], [0.2, tone(0.2, (k) => a * (1.25 + 0.3 * Math.sin(k * 3))), 1]]); },
  swish: () => norm(hiss(0.5, 520, (k) => Math.sin(Math.PI * k ** 0.6) ** 2)), sand: () => norm(hiss(rnd(0.28, 0.42), 900, (k) => Math.sin(Math.PI * k ** 0.5) ** 2 * (0.6 + 0.4 * Math.random()))),
  snap: () => mixIn(0.16, [[0, norm(hiss(0.05, 1700, (k) => Math.exp(-k * 7))), 0.7], [0.004, drop(420, -0.3, 0.07), 0.6]]), peck: () => mixIn(0.12, [[0, drop(560, -0.35, 0.05), 0.8], [0, norm(hiss(0.03, 1500, (k) => 1 - k)), 0.25]]),
  munch: () => mixIn(0.3, [0, 0.07, 0.13].map((t) => [t, norm(hiss(0.06, 800, (k) => Math.sin(Math.PI * k))), rnd(0.5, 1)])), pop: () => drop(240, 1.2, 0.16), hop: () => drop(190, 0.9, 0.24), creak: () => tone(0.34, (k) => 260 + 60 * Math.sin(k * 9)),
  // 낚시: 톡 건드림, 쑥 내려감, 방울이 감쌈, 줄 감기, 방울 터짐, '이건 아니야'(버저가 아닌 낮은 소리), 조개 여닫기
  tap: () => drop(420, 0.4, 0.09),
  nib: () => mixIn(0.3, [[0, drop(rnd(330, 380), 0.5, 0.1), 1], [0.11, drop(rnd(400, 450), 0.5, 0.09), 0.7]]),
  tug: () => mixIn(0.9, [[0, drop(210, -0.55, 0.42), 1], [0, norm(hiss(0.5, 480, (k) => Math.sin(Math.PI * k ** 0.5) ** 2)), 0.5], ...[0.2, 0.29, 0.36, 0.45, 0.56].map((t) => [t, drop(rnd(260, 520), 0.8, 0.09), rnd(0.25, 0.5)])]),
  wrap: () => mixIn(0.8, [[0, tone(0.5, (k) => 170 + 210 * k * k), 0.7], [0.4, drop(430, 0.7, 0.2), 0.8]]),
  reel: () => mixIn(1.3, Array.from({ length: 15 }, (_, i) => [i * 0.075 + i * i * 0.0007, norm(hiss(0.022, 1500, (k) => (1 - k) ** 2)), 0.55 + 0.03 * i])),
  burst: () => mixIn(0.7, [[0, norm(hiss(0.05, 2200, (k) => (1 - k) ** 3)), 0.8], [0, drop(330, 1.4, 0.1), 0.9], ...Array.from({ length: 7 }, () => [rnd(0.05, 0.4), drop(rnd(380, 820), 0.7, rnd(0.05, 0.1)), rnd(0.2, 0.5)])]),
  // 수족관: 먹이가 물에 퐁당, 오물오물 한 입
  plop: () => mixIn(0.6, [[0, norm(hiss(0.07, 1300, (k) => (1 - k) ** 2)), 0.4], [0.02, drop(260, 0.9, 0.17), 1], [0.17, drop(430, 0.7, 0.09), 0.45], [0.27, drop(560, 0.6, 0.07), 0.25]]),
  bite: () => mixIn(0.34, [0, 0.09, 0.2].map((t, i) => [t, norm(hiss(0.075, 900, (k) => Math.sin(Math.PI * k ** 0.6) ** 2)), [1, 0.6, 0.45][i]]).concat([[0, drop(210, -0.25, 0.09), 0.5]])),
  // 바다 집: 모래에 쿵 내려앉음, 펌프가 물을 뿜음, 흐르는 물, 햇살이 옮겨 감
  thud: () => mixIn(0.6, [[0, drop(92, -0.3, 0.26), 1], [0.01, norm(hiss(0.34, 700, (k) => (1 - k) ** 2 * Math.min(1, k * 14))), 0.4], [0.16, drop(330, 0.6, 0.08), 0.18]]),
  gush: () => mixIn(1.6, [[0, norm(hiss(1.5, 760, (k) => Math.min(1, k * 7) * (1 - k) ** 1.3 * (0.8 + 0.2 * Math.sin(k * 46)))), 0.9], ...Array.from({ length: 11 }, () => [rnd(0.03, 1), drop(rnd(240, 620), 0.8, rnd(0.06, 0.12)), rnd(0.15, 0.4)])]),
  stream: () => mixIn(2.6, [[0, norm(hiss(2.6, 620, (k) => Math.sin(Math.PI * k) ** 1.5)), 0.8], ...Array.from({ length: 6 }, () => [rnd(0.3, 2), drop(rnd(280, 520), 0.6, 0.08), rnd(0.12, 0.3)])]),
  glint: () => mixIn(0.9, [880, 1175, 1480].map((f, i) => [i * 0.05, make(0.7, (t, k) => Math.sin(TAU * f * t) * Math.exp(-t * 7) * Math.min(1, t * 60)), 0.35])),
  // 숨 쉬기: 푸우 내쉬고 흐읍 들이마심, 고래의 큰 물보라, 천천히 들이마시기, 해초가 스르륵 갈라짐
  blow: () => mixIn(1.3, [[0, norm(hiss(0.5, 1700, (k) => Math.min(1, k * 16) * (1 - k) ** 1.7)), 0.9], [0, tone(0.22, (k) => 170 - 60 * k), 0.28], [0.66, norm(hiss(0.46, 1050, (k) => Math.sin(Math.PI * k ** 1.5))), 0.34], ...Array.from({ length: 6 }, () => [rnd(0.25, 0.85), drop(rnd(520, 980), 0.4, 0.05), rnd(0.06, 0.16)])]),
  spout: () => mixIn(2, [[0, norm(hiss(1.05, 1250, (k) => Math.min(1, k * 11) * (1 - k) ** 1.4)), 0.95], [0, tone(0.5, (k) => 105 - 35 * k), 0.4], [1.2, norm(hiss(0.6, 760, (k) => Math.sin(Math.PI * k ** 1.5))), 0.34], ...Array.from({ length: 14 }, () => [rnd(0.35, 1.5), drop(rnd(420, 900), 0.4, 0.05), rnd(0.07, 0.2)])]),
  inhale: () => norm(hiss(2.9, 900, (k) => Math.sin(Math.PI * Math.min(1, k * 0.94) ** 1.8) * (0.9 + 0.1 * Math.random()))),
  part: () => mixIn(0.9, [[0, norm(hiss(0.8, 1150, (k) => Math.sin(Math.PI * k ** 0.6) ** 2 * (0.55 + 0.45 * Math.sin(k * 60) ** 2))), 0.8], ...Array.from({ length: 5 }, () => [rnd(0.1, 0.6), drop(rnd(300, 560), 0.7, 0.08), rnd(0.15, 0.35)])]),
  soft: () => tone(0.3, (k) => 300 - 60 * k), shell: () => mixIn(0.2, [[0, drop(300, -0.2, 0.06), 0.8], [0.02, norm(hiss(0.05, 1100, (k) => 1 - k)), 0.35]]),
  chime: () => mixIn(1.8, [523, 659, 784, 1046].map((f, i) => [i * 0.12, make(1.3, (t, k) => (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * f * 2.01 * t)) * Math.exp(-t * 3.6) * Math.min(1, t * 90)), 0.4])),
};
/** 이어 붙여도 티 나지 않는 바탕 물소리: 낮은 웅웅거림이 너울처럼 커졌다 작아짐 */
const sea = () => { const L = 12, X = 2, n = L * SR, b = new Float32Array((L + X) * SR), a = low(make(L + X, () => Math.random() * 2 - 1), 260), c = low(make(L + X, () => Math.random() * 2 - 1), 90); norm(a); norm(c); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = c[i] * 0.7 + a[i] * (0.35 + 0.25 * Math.sin((TAU * t) / 6) + 0.12 * Math.sin((TAU * t) / 4 + 1)); } for (let i = 0; i < X * SR; i++) { const k = i / (X * SR); b[i] = b[i] * Math.sqrt(k) + b[n + i] * Math.sqrt(1 - k); } return b.slice(0, n); };

export function oceanSound(cam) {
  const v = new THREE.Vector3(), bank = {}, last = {}; let ctx = null, out, on = false, dropT = 2, live = 0;
  const buf = (d) => { const b = new AudioBuffer({ length: d.length, numberOfChannels: 1, sampleRate: SR }); b.copyToChannel(d, 0); return b; };
  function play(k, p, g = 1, vol = LOUD[k]) {
    if (!store.sound) return; window.__fx?.push(k); if (!on || !out || live > 18) return; const now = ctx.currentTime; if (p && now - (last[k] ?? -9) < (REST[k] || 0.15)) return; last[k] = now; const l = (bank[k] ??= []); if (l.length < 4) l.push(buf(VOICE[k]())); let a = vol * g, pan = rnd(-0.7, 0.7);
    if (p) { const d = p.distanceTo(cam.position); v.copy(p).project(cam); a *= Math.min(1.1, (12 / d) ** 1.2) / (1 + Math.max(0, Math.abs(v.x) - 1) * 2); pan = THREE.MathUtils.clamp(v.x * 0.7, -0.8, 0.8); } if (a < 0.003) return;
    const s = new AudioBufferSourceNode(ctx, { buffer: l[Math.floor(Math.random() * l.length)], playbackRate: rnd(0.92, 1.08) }), n = new GainNode(ctx, { gain: a }), q = new StereoPannerNode(ctx, { pan }); s.connect(n).connect(q).connect(out); live++; s.onended = () => { live--; q.disconnect(); }; s.start();
  }
  hear.f = (kind, a, g = 1) => { if (VOICE[kind]) play(kind, a.p, g); };
  // 화면을 처음 누를 때 켠다. 말소리(voice.js)도 같은 장치를 쓰되, 물속 소리와 달리 높은 소리를 깎지 않는다
  unlock = () => {
    if (!ac) { ac = ctx = speaker(); out = new GainNode(ctx, { gain: 0 }); hush = new GainNode(ctx, { gain: 1 });
      out.connect(hush).connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3000, Q: 0.4 })).connect(new DynamicsCompressorNode(ctx, { threshold: -16, ratio: 3 })).connect(ctx.destination); const s = new AudioBufferSourceNode(ctx, { buffer: buf(sea()), loop: true }); s.connect(new GainNode(ctx, { gain: LOUD.sea })).connect(out); s.start(); setOut(); }
    on = true; if (ctx.state !== 'running') ctx.resume().catch(() => {});
  };
  setOut = () => out && out.gain.setTargetAtTime(store.sound ? 1.6 : 0, ctx.currentTime, store.sound ? 0.6 : 0.08);
  duckTo = (g) => hush && hush.gain.setTargetAtTime(g, ctx.currentTime, g < 1 ? 0.05 : 0.3);
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  for (const k in VOICE) sfx[k] = (g = 1) => play(k, null, g);
  /** 자장가: 작은 별, 오르골 소리로 */
  sfx.sleep = () => {
    if (!store.sound) return; window.__fx?.push('sleep'); if (!on || !out) return; const C = [523.25, 587.33, 659.26, 698.46, 783.99, 880], n = [0, 0, 4, 4, 5, 5, 4, -1, 3, 3, 2, 2, 1, 1, 0, -1, 4, 4, 3, 3, 2, 2, 1, -1, 4, 4, 3, 3, 2, 2, 1, -1, 0, 0, 4, 4, 5, 5, 4, -1, 3, 3, 2, 2, 1, 1, 0], t0 = ctx.currentTime + 0.05;
    n.forEach((k, i) => { if (k >= 0) for (const [m, len, v] of [[1, 1.5, 0.06], [2, 0.8, 0.013], [6.27, 0.16, 0.012]]) { const t = t0 + i * 0.46, w = new OscillatorNode(ctx, { frequency: C[k] * m }), g = new GainNode(ctx, { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0002, t + len); w.connect(g).connect(out); w.start(t); w.stop(t + len + 0.02); } });
  };
  return { update(dt) { if (on && (dropT -= dt) < 0) { dropT = rnd(4, 9); play('bubble', null, rnd(0.5, 1), LOUD.drops); } } };
}
