// 잡은 친구 기록. 이 기기의 브라우저에(웹 주소에서는 아이마다 따로) 저장되어 앱을 껐다 켜도 남는다. 저장이 막힌 곳에서는 켜 둔 동안만 기억한다.
import { SMALL } from './data.js';
import { KEY, me } from './hub.js';
const MAX = 3, num = (x) => (Number.isFinite(x) && x > 0 ? x : 0);
/** 한 마리: who 종류, v 색깔(같은 종류 가운데 몇째), n 먹은 횟수, ate 마지막으로 먹은 때, fresh 아직 수족관에 들어가는 모습을 못 봄 */
function read() {
  try { const j = JSON.parse(localStorage.getItem(KEY)), left = {}; return (Array.isArray(j?.pets) ? j.pets : []).filter((p) => p && SMALL.includes(p.who) && (left[p.who] = (left[p.who] ?? 0) + 1) <= MAX).map((p) => ({ who: p.who, v: Math.min(2, Math.floor(num(p.v))), n: Math.floor(num(p.n)), ate: num(p.ate), fresh: !!p.fresh })); } catch { return []; }
}
const raw = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } }, old = raw();
/** 꾸미개 하나: k 이름, x 수조 폭에 대한 자리(-0.5~0.5), z 앞뒤, c 색. 아직 꾸민 적이 없으면 null */
const deco = Array.isArray(old.deco) ? old.deco.filter((d) => d && typeof d.k === 'string' && Math.abs(d.x) <= 0.5 && Math.abs(d.z) < 3).slice(0, 30).map((d) => ({ k: d.k, x: d.x, z: d.z, c: Math.floor(num(d.c)) })) : null;
/** 마켓에서 정한 나이(1 = 세 살). 없으면 네 살 단계 */
const age = () => { try { const n = me && JSON.parse(localStorage.getItem('helper-kids')).list.find((q) => q?.app?.ocean === me.k)?.age; return n >= 1 && n <= 5 ? n : 2; } catch { return 2; } };
export const stageOf = (game) => { const n = store.stage[game]; return n >= 1 && n <= 5 ? n : age(); };
export const store = {
  /** limit 하루 사용 시간(분, 0 은 제한 없음), sound 바다 소리와 효과음, day 오늘 쓴 시간(day.js) */
  limit: [0, 10, 15, 20, 30].includes(old.limit) ? old.limit : 15, sound: old.sound !== false, day: old.day && typeof old.day.date === 'string' ? { ...old.day, used: num(old.day.used) } : null,
  deco, stage: old.stage && typeof old.stage === 'object' ? { ...old.stage } : {},
  pets: read(),
  /** 한 종류는 세 마리까지 */
  room: (who) => store.pets.filter((p) => p.who === who).length < MAX,
  add(who, v = 0) { store.pets.push({ who, v, n: 0, ate: 0, fresh: true }); store.save(); },
  fed(p) { p.n++; p.ate = Date.now(); store.save(); },
  save() { if (!KEY) return false; try { localStorage.setItem(KEY, JSON.stringify({ v: 1, limit: store.limit, sound: store.sound, day: store.day, pets: store.pets, ...(store.deco ? { deco: store.deco } : {}), ...(Object.keys(store.stage).length ? { stage: store.stage } : {}) })); return true; } catch { return false; } },
};
