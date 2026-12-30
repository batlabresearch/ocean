// 부모 화면(한국어, 소리로 읽지 않음). 첫 화면의 톱니를 1.5초 누르면 열린다. 놀이의 단계와 언어를 정한다.
import { store, stageOf } from './store.js';
import { langRows, langTap } from './lang.js';
import { hub } from './hub.js';
const dlg = document.getElementById('parent'), AGES = ['3세', '4세', '5세', '6세', '7세'];
/** 단계가 있는 놀이 */
export const ABOUT = { house: ['바다 집 설계하기', ['집 넷과 친구 둘. 물살이 닿는 집과 닿지 않는 집을 가려냅니다.', '친구 셋. 물살과 햇빛을 함께 봅니다.', '해를 직접 옮깁니다. 바닷가재의 굴이 물살을 막고, 소라는 바닷가재를 피합니다. 모두 놓은 뒤 확인합니다.', '집째로 옮깁니다. 옮길 수 없는 집이 하나 있어 나머지를 거기에 맞춥니다.', '물살의 방향까지 바꿉니다. 옮길 수 없는 집이 둘이고, 짝꿍이나 바위가 끼기도 합니다.']] };
const seg = (id, list, val) => `<div class="seg" id="${id}" role="group">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === val}">${t}</button>`).join('')}</div>`;
export function openParent() {
  const draw = () => { const y = dlg.scrollTop; dlg.innerHTML = `<div class="sheet" lang="ko"><header><h2>부모 화면</h2><button type="button" id="p-close">닫기</button></header><section><h3>나이별 단계</h3>${Object.entries(ABOUT).map(([k, [name, list]]) => `<div class="game"><div class="row"><span>${name}</span>${seg('s-' + k, AGES.map((t, i) => [i + 1, t]), stageOf(k))}</div><p>${list[stageOf(k) - 1]}</p></div>`).join('')}<p>단계는 저절로 오르지 않습니다. 아이가 쉽게 풀면 한 단계 올려 주세요.${hub ? ' 처음에는 Rabbit Market에서 정한 나이를 따릅니다.' : ''}</p></section><section><h3>언어</h3>${langRows('친구 이름을')}</section></div>`; dlg.scrollTop = y; };
  draw(); dlg.showModal(); dlg.onclick = (e) => { if (e.target === dlg) return dlg.close(); const b = e.target.closest('button'); if (!b) return; if (b.id === 'p-close') return dlg.close(); if (langTap(b)) return draw(); const g = b.parentElement.id; if (g.startsWith('s-')) { store.stage[g.slice(2)] = +b.dataset.v; store.save(); draw(); } }; dlg.onclose = () => { dlg.innerHTML = ''; };
}
/** A button for parents: keep the finger on it for 1.5 seconds. The ring starts at once and fills fast, then slowly, so that even a short tap shows that one has to go on pressing.
 *  short(): the finger was lifted too early. The ring itself is drawn by common.css, from --fill. */
export function holdButton(b, fn, short) {
  const MS = 1500, full = t => .55 * (1 - Math.exp(-12 * t)) + .45 * t; let timer = 0, from = 0, now = 0, turn = 0;
  const show = v => { now = v; b.style.setProperty('--fill', `${(v * 100).toFixed(1)}%`); b.classList.toggle('gauge', v > 0); };
  const fill = () => { if (!timer) return; show(Math.min(1, full((performance.now() - from) / MS))); turn = requestAnimationFrame(fill); };
  const drain = () => { cancelAnimationFrame(turn); const t0 = performance.now(), v = now, down = () => { if (timer) return; const k = Math.min(1, (performance.now() - t0) / 420); show(v * (1 - k * k)); if (k < 1) turn = requestAnimationFrame(down); }; down(); };
  // The page that opens lies under the finger that is still down: the click that comes when it is lifted belongs to the button, not to the new page (a click beside a dialog closes it).
  const lifted = () => { const eat = e => { e.stopPropagation(); e.preventDefault(); }, up = () => setTimeout(() => removeEventListener('click', eat, true), 80); addEventListener('click', eat, { capture: true, once: true }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, up, { capture: true, once: true }); };
  const stop = () => { const early = !!timer; clearTimeout(timer); timer = 0; b.classList.remove('held'); return early; };
  b.onpointerdown = () => { stop(); cancelAnimationFrame(turn); b.classList.add('held'); from = performance.now(); timer = setTimeout(() => { stop(); cancelAnimationFrame(turn); show(0); lifted(); fn(); }, MS); show(.06); fill(); };
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (stop()) { drain(); short?.(); } };
  b.onkeydown = e => { if (e.key === 'Enter') fn(); };
}
