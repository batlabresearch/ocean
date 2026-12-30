// 하루 사용 시간. 다섯 초마다 세고, 다 쓰면 놀이와 놀이 사이에 친구들이 잠든다. 아이마다, 날마다 따로 센다. Ocean World 와 Forest Town 에 같은 파일이 있다.
import { store } from './store.js';
import { el } from './ui.js';
import { say } from './voice.js';
import { sfx } from './sound.js';
/** 분. 0 은 제한 없음 */
export const LIMITS = [[10, '10분'], [15, '15분'], [20, '20분'], [30, '30분'], [0, '제한 없음']];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/** 오늘 쓴 시간(초)과 잠들었는지. 날이 바뀌면 처음부터 */
export function day() { const t = today(); if (store.day?.date !== t) store.day = { date: t, used: 0, asleep: false }; return store.day; }
/** 남은 시간(초). 다 쓰고도 놀이를 마치는 중이면 0 보다 작다 */
export const left = () => (store.limit ? store.limit * 60 - day().used : Infinity);
/** 지금 잠들 때가 되었는지 */
export const tired = () => day().asleep || left() <= 0;
export function setLimit(n) { store.limit = n; if (left() > 0) day().asleep = false; }
/** 부모가 깨우면 다섯 분 더 논다 */
export function wakeUp() { const d = day(); d.asleep = false; if (left() <= 0) { d.used = Math.max(0, store.limit * 60 - 300); delete d.warned; } }

const ms = (n) => new Promise((r) => setTimeout(r, window.__fast ? n / 20 : n));
export const night = () => document.body.classList.contains('night');
/** 자장가를 듣는 동안 화면이 천천히 어두워진다. nap() 친구들이 눈을 감음, heads() 잠든 친구들의 머리 자리, say 하는 말 */
export async function bedtime({ nap, heads, text }) {
  if (night()) return; const d = day(), again = d.asleep, dusk = el(`<div class="dusk${again ? ' soon' : ''}"></div>`); d.asleep = true; store.save(); document.body.classList.add('night'); document.body.append(dusk);
  const down = () => { nap(); dusk.offsetWidth; dusk.classList.add('on'); setInterval(() => { const l = heads(), p = l[(Math.random() * l.length) | 0]; if (!p || document.hidden) return; const z = el(`<b class="zz" style="left:${p.x + 22}px;top:${p.y - 46}px">z</b>`); document.body.append(z); setTimeout(() => z.remove(), 3000); }, 1700); };
  if (again) { down(); await ms(700); await say(text.hush); return; }
  await ms(700); await say(text.night); down(); await ms(2400); sfx.sleep(); await ms(23000); await say(text.bye);
}
/** 다섯 초마다. calm: 말을 걸어도 되는 때, end(late) 놀이를 마칠 때가 되었으면 마침, soon() 곧 끝난다고 알림. 알렸으면 참 */
export function keepTime({ playing, calm, soon, end, reload }) {
  let telling = false; const tick = async () => {
    if (document.hidden || !playing()) return; const d = store.day?.date, now = day(); if (night()) { if (!now.asleep) reload(); return; } if (d !== now.date) store.save();
    now.used += 5; store.save(); const l = left(); if (l <= 0) return end(-l); if (l <= 180 && now.warned !== store.limit && !telling && calm()) { telling = true; if (await soon()) { day().warned = store.limit; store.save(); } telling = false; }
  };
  setInterval(tick, 5000); document.addEventListener('visibilitychange', tick); return tick;
}
