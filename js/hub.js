// 웹 주소에서는 공룡, 행성, 무지개 앱과 함께 첫 화면(Rabbit Market)을 쓴다. 누가 노는지는 거기서 한 번만 고르고, 기록은 아이마다 따로 남는다.
// claude.ai 안에는 그 화면이 없으므로 hub 가 false 이고, 기록은 이 기기에 하나만 남는다.
export const hub = /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname) && !!document.querySelector('link[rel=manifest]');
const MARKET = '../YENA/', read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
/** 마켓 화면이 이 앱을 그 안에서 열었는지 */
export const inside = hub && (() => { try { return parent !== window && parent.location.origin === location.origin; } catch { return false; } })();
/** The device that plays every sound. iPhone and iPad let only a touch start it, and the touch on a card of the market belongs to the market: so inside the market its device is used, which that touch has already started. */
export function speaker() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* only newer iPhones have it: heard even when the switch at the side is on silent */ }
  try { const c = inside && parent.helperSound?.(); if (c) return c; } catch { /* a market without one */ }
  return new (window.AudioContext || window.webkitAudioContext)();
}
/** A call or a locked screen stops the sound on an iPhone: every touch that finds it stopped starts it again. ctx(): the device, or nothing yet. */
export function keepSound(ctx, wake) { for (const t of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(t, () => { const c = ctx(); if (c && c.state !== 'running') wake(); }, { capture: true, passive: true }); }
const saved = hub ? read('ocean-helper-players') : null, list = (Array.isArray(saved?.list) ? saved.list : []).filter((p) => typeof p?.k === 'string');
/** 지금 노는 아이 { k, name, face } */
export const me = list.find((p) => p.k === saved.last) ?? list[0] ?? null;
/** 친구 기록을 저장하는 이름. 아이가 정해지지 않았으면 빈 글자 */
export const KEY = !hub ? 'ocean-helper-tank' : me ? 'ocean-helper-v1' + me.k : '';
export function toMarket() { if (inside) parent.postMessage('helper-market', location.origin); else location.replace(MARKET + '#ocean'); }
const TREE = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M43 78h14v14H43z" fill="#8a5a34"/><path d="M50 14 70 40H62L78 61H69L86 82H14L31 61H22L38 40H30Z" fill="#1f8a4c" stroke="#1f8a4c" stroke-width="5" stroke-linejoin="round"/><path d="m50 1 4.4 9 9.9 1.4-7.2 7 1.7 9.8L50 23.6 41.2 28.200 42.9 18.400 35.7 11.4 45.6 10Z" fill="#ffc62e"/><g fill="#ff5b37"><circle cx="42" cy="51" r="5"/><circle cx="66" cy="72" r="5.5"/></g><g fill="#ffc62e"><circle cx="58" cy="46" r="4.500"/><circle cx="33" cy="73" r="5.5"/></g><circle cx="50" cy="66" r="5" fill="#7ec8ff"/></svg>';
/** 마켓으로 돌아가는 트리 단추. 첫 화면과 수족관에서만 보인다. leave 는 먼저 말소리를 멈춘다 */
export function marketButton(leave) { if (!hub) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'market'; b.className = 'round'; b.setAttribute('aria-label', 'Rabbit Market'); b.innerHTML = TREE; b.onclick = () => { leave(); toMarket(); }; document.body.append(b); }
