// 잡은 친구 기록. 이 기기의 브라우저에(웹 주소에서는 아이마다 따로) 저장되어 앱을 껐다 켜도 남는다. 저장이 막힌 곳에서는 켜 둔 동안만 기억한다.
import { SMALL } from './data.js';
import { KEY } from './hub.js';
const MAX = 3, num = (x) => (Number.isFinite(x) && x > 0 ? x : 0);
/** 한 마리: who 종류, v 색깔(같은 종류 가운데 몇째), n 먹은 횟수, ate 마지막으로 먹은 때, fresh 아직 수족관에 들어가는 모습을 못 봄 */
function read() {
  try { const j = JSON.parse(localStorage.getItem(KEY)), left = {}; return (Array.isArray(j?.pets) ? j.pets : []).filter((p) => p && SMALL.includes(p.who) && (left[p.who] = (left[p.who] ?? 0) + 1) <= MAX).map((p) => ({ who: p.who, v: Math.min(2, Math.floor(num(p.v))), n: Math.floor(num(p.n)), ate: num(p.ate), fresh: !!p.fresh })); } catch { return []; }
}
export const store = {
  pets: read(),
  /** 한 종류는 세 마리까지 */
  room: (who) => store.pets.filter((p) => p.who === who).length < MAX,
  add(who, v = 0) { store.pets.push({ who, v, n: 0, ate: 0, fresh: true }); store.save(); },
  fed(p) { p.n++; p.ate = Date.now(); store.save(); },
  save() { if (!KEY) return false; try { localStorage.setItem(KEY, JSON.stringify({ v: 1, pets: store.pets })); return true; } catch { return false; } },
};
