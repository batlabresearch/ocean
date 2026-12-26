// 놀이 시범: 영어로 설명하는 동안 손이 진짜 방울을 움직여 보인다. SKIP 으로 건너뛸 수 있다.
import { say, quiet } from './voice.js';
import { sfx } from './sound.js';
import { el, HAND } from './ui.js';
/** steps: { say, at() 손의 자리, run(k) 시간에 따라, beat() 0.9초마다, start(), up 끝에 손을 들어 올림 } */
export async function guide(steps) {
  let skip = false, step = null, t0 = 0, n = -1, stop = false; const s = el(`<div class="shield"><div class="hand">${HAND}</div><button type="button" class="skip">SKIP</button></div>`), hand = s.querySelector('.hand'); s.querySelector('.skip').onclick = () => { skip = true; sfx.tap(); quiet(); }; document.querySelector('#layer').append(s);
  const tick = () => { if (stop) return; if (step) { const t = (performance.now() - t0) / 1000, p = step.at(); step.run?.(Math.min(1, t / 2.6)); const b = Math.floor(t / 0.9); if (step.beat && b !== n && b > 0 && b < 5) step.beat(); n = b; const push = step.run ? 0.9 : 1 + 0.08 * Math.sin(t * 5); hand.style.transform = `translate(${p.x}px,${p.y}px) scale(${push})`; hand.classList.add('on'); } requestAnimationFrame(tick); }; tick();
  for (const st of steps) { if (skip) break; step = st; t0 = performance.now(); n = -1; st.start?.(); await Promise.all([say(st.say), st.run ? new Promise((r) => { const q = setInterval(() => { if (skip || performance.now() - t0 > 2700) { clearInterval(q); r(); } }, 60); }) : 0]); if (!skip) await new Promise((r) => setTimeout(r, 250)); }
  stop = true; s.remove();
}
