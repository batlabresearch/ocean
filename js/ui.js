// 바다 위에 놓이는 화면 요소: 찾을 친구, 고르기, 당기기 표시, 이야기 두 줄.
import { tr } from './lang.js';
import * as THREE from 'three';
const $ = (s) => document.querySelector(s), layer = $('#layer'), v = new THREE.Vector3();
export const el = (h, fn) => { const t = document.createElement('template'); t.innerHTML = h.trim(); const e = t.content.firstChild; if (fn) e.addEventListener('click', fn); return e; };
export const pics = {};
export const HAND = '<svg viewBox="0 0 100 130" aria-hidden="true"><path d="M38 14a11 11 0 0 1 22 0v42l4-1a9 9 0 0 1 12 5 9 9 0 0 1 13 7c4 1 7 5 7 10 0 28-9 47-36 47-20 0-28-11-36-27L9 74c-4-9 6-16 14-9l15 14Z" fill="#fff" stroke="#0d3442" stroke-width="6" stroke-linejoin="round"/><path d="M60 56v16M76 60v14M89 68v10" stroke="#0d3442" stroke-width="5" stroke-linecap="round"/></svg>';
const SHELL = '<svg class="shell" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 90C20 86 6 62 10 42 14 20 34 10 50 10S86 20 90 42C94 62 80 86 50 90Z" fill="#ff9fb4"/><path d="M50 88 22 28M50 88 36 15M50 88V11M50 88 64 15M50 88 78 28" stroke="#e56d8c" stroke-width="5" stroke-linecap="round"/><path d="M36 84H64L60 95H40Z" fill="#e56d8c"/></svg>';
const CHECK = '<svg class="ok" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#1fa35c"/><path d="M26 52 43 69 75 33" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// 말로 들은 실마리를 눈으로도 볼 수 있게: 색은 물감 방울로, 생김새는 그림으로
const paint = (c) => `<path d="M53 10C66 32 84 46 84 64A34 34 0 0 1 16 64C16 46 38 32 53 10Z" fill="${c}"/><path d="M30 62A20 20 0 0 0 44 82" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="7" stroke-linecap="round"/>`;
const CLUE = {
  tang: paint('#1552ea'), parrot: paint('#1fae57'), butterfly: paint('#ffc400'),
  clown: '<rect x="8" y="22" width="84" height="56" rx="28" fill="#f2560e"/><path d="M34 22H48V78H34ZM62 22H76V78H62Z" fill="#fff"/><path d="M34 22V78M48 22V78M62 22V78M76 22V78" stroke="#1a1210" stroke-width="4"/>',
  seahorse: '<path d="M30 92V24M30 12 14 32M30 12 46 32" stroke="#0a7485" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M68 88V20" stroke="#ffa514" stroke-width="24" stroke-linecap="round"/>',
  snail: '<path d="M50 14 86 46H76V84H24V46H14Z" fill="#c8674a"/><path d="M50 74A13 13 0 1 1 63 60 9 9 0 1 1 52 53" fill="none" stroke="#fff2dc" stroke-width="7" stroke-linecap="round"/>',
  lobster: ['', 'translate(100 0) scale(-1 1)'].map((t) => `<g transform="${t}"><path d="M30 92V60" stroke="#c8374a" stroke-width="11" stroke-linecap="round"/><path d="M30 62C8 58 6 30 20 14 20 28 25 34 31 36 34 28 38 22 44 20 50 38 46 58 30 62Z" fill="#e2453a"/></g>`).join(''),
};
let cards = {}, box = null;
export const ui = {
  /** 바닷속 자리를 화면 자리로 */
  at(p, cam) { v.copy(p).project(cam); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight }; },
  want(list) { box?.remove(); box = null; cards = {}; if (!list) return; box = el('<div id="want"></div>'); for (const { id, how } of list) { const c = el(`<button type="button" class="card ${how}" aria-label="Clue">${how === 'clue' ? `<svg viewBox="0 0 100 100" aria-hidden="true">${CLUE[id]}</svg>` : `<img src="${pics[id]}" alt="">${SHELL}`}${CHECK}</button>`); c.onclick = () => { if (!c.classList.contains('shut')) return; c.classList.remove('shut'); setTimeout(() => cards[id] === c && !c.classList.contains('done') && c.classList.add('shut'), 1900); }; cards[id] = c; box.append(c); } layer.append(box); },
  shut() { for (const k in cards) cards[k].classList.add('shut'); },
  found(id) { const c = cards[id]; if (!c) return; c.classList.remove('shut'); c.classList.add('done'); if (c.classList.contains('clue')) c.querySelector('svg').outerHTML = `<img src="${pics[id]}" alt="">`; },
  shake() { box?.animate([{ transform: 'none' }, { transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 700 }); },
  choose(ids, right, no) { return new Promise((r) => { const p = el('<div id="pick"></div>'); for (const id of ids) { const b = el(`<button type="button"><img src="${pics[id]}" alt="${id}"></button>`); b.dataset.id = id; b.onclick = () => { if (id === right) { p.classList.add('done'); b.classList.add('yes'); setTimeout(() => p.remove(), 500); r(); } else if (!b.classList.contains('off')) { b.classList.add('off'); no(); } }; p.append(b); } layer.append(p); }); },
  /** 쓸어 올리는 손과 화살표. r 은 화면에서 본 방울 반지름 */
  pull(p, r) { const a = $('#pull'); if (!a.dataset.ok) { a.dataset.ok = 1; a.insertAdjacentHTML('beforeend', `<div>${HAND}</div>`); } a.classList.toggle('on', !!p); if (p) a.style.setProperty('--r', `${r.toFixed(0)}px`), a.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; },
  tap(on) { $('#tap').classList.toggle('on', on); }, tapAt(p) { $('#tap').style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; },
  facts(l) { const f = $('#facts'); f.classList.toggle('on', !!l); if (l) f.replaceChildren(...l.map((s) => { const p = document.createElement('p'); p.textContent = tr(s); return p; })); },
  now(i) { [...$('#facts').children].forEach((p, k) => p.classList.toggle('now', k === i)); },
  count(n) { $('#met').replaceChildren(...Array.from({ length: n }, () => document.createElement('i'))); },
  help(fn) { const b = $('#help'); b.hidden = false; b.onclick = fn; },
  /** 내 수족관 단추. 숫자는 함께 사는 친구 수 */
  home(fn, n) { const b = $('#jar'); b.hidden = false; b.onclick = fn; b.querySelector('b').textContent = n || ''; },
  jar() { const r = $('#jar').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; },
  jarred(n) { const b = $('#jar'); b.querySelector('b').textContent = n || ''; b.animate([{ transform: 'none' }, { transform: 'scale(1.28,.86)' }, { transform: 'scale(.94,1.12)' }, { transform: 'none' }], { duration: 620, easing: 'ease-out' }); },
};
