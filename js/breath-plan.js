// 누가 숨 쉬러 올라갈까? 의 문제. 화면과 상관없는 규칙만 둔다.
// 1부: 누가 올라가는지 고른다. 2부: 숨 방울과 올라갈 칸 수를 보고 누가 먼저 가야 하는지 정한다.
const { random, floor } = Math, int = (a, b) => a + floor(random() * (b - a + 1)), mix = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** 물 위로 올라와 숨 쉬는 친구와, 아가미로 숨 쉬는 친구 */
export const LUNGS = ['dolphin', 'whale', 'turtle'], FISH = ['clown', 'tang', 'parrot', 'butterfly'];
export const breathes = (who) => LUNGS.includes(who);
/** 1부. n 은 몇 번째 문제인지. dark: 그림자만 보임, trace: 꼬리가 움직이는 쪽을 그림으로 알려 줌, check: 다 고른 뒤 확인 */
export function makeWatch(stage, n = 0) {
  const f = mix(FISH); let who;
  if (stage === 1) who = [n % 2 ? 'whale' : 'dolphin', f[0], f[1]];
  else if (stage === 2) who = n % 2 ? ['turtle', 'whale', f[0], f[1]] : ['dolphin', 'whale', f[0], f[1]];
  else if (stage === 3) who = n % 2 ? ['turtle', 'whale', 'whaleshark', f[0], f[1]] : ['dolphin', 'turtle', 'whaleshark', f[0], f[1]];
  else if (stage === 4) who = [...mix(LUNGS).slice(0, 2), 'whaleshark', f[0], f[1]];
  else { const up = int(2, 4), down = 6 - up; who = [...mix(['dolphin', 'whale', 'turtle', 'dolphin']).slice(0, up), 'whaleshark', ...f.slice(0, down - 1)]; }
  return { stage, who: mix(who), dark: stage >= 4, trace: stage <= 2, check: stage > 1 };
}
/** 2부의 셈. deep: 물 위까지 몇 칸, air: 남은 방울. 한 칸에 하나, 다른 친구가 올라가는 동안에도 하나씩 쓴다 */
export const begin = (p) => ({ air: [...p.air], up: p.air.map(() => false) });
export const waiting = (s) => s.up.map((u, i) => (u ? -1 : i)).filter((i) => i >= 0);
/** 친구 i 가 올라간 뒤의 모습 */
export const go = (s, i) => ({ air: s.air.map((a, k) => (k === i || s.up[k] ? a : a - 1)), up: s.up.map((u, k) => u || k === i) });
/** 이제 올라갈 숨이 모자란 친구들 */
export const short = (p, s) => waiting(s).filter((i) => s.air[i] < p.deep[i]);
/** 끝까지 갈 수 있는 순서 모두 */
export function orders(p, s = begin(p)) { if (short(p, s).length) return []; const w = waiting(s); return w.length ? w.flatMap((i) => orders(p, go(s, i)).map((o) => [i, ...o])) : [[]]; }
export function makeAir(stage, n = 0) {
  const k = [2, 3, 3, 3, 4][stage - 1], most = [2, 2, 3, 4, 5][stage - 1];
  for (let q = 0; q < 4000; q++) {
    const spare = mix(stage === 1 ? [0, int(2, 3)] : stage === 2 ? [0, 1, 3] : stage === 5 ? [0, 1, 2, int(3, 4)] : [0, 1, int(2, 3)]), deep = spare.map(() => (stage < 3 ? 2 : int(1, most))), air = spare.map((x, i) => x + deep[i]), first = spare.indexOf(0);
    if (Math.max(...air) > (stage === 5 ? 8 : 7)) continue; if (stage >= 3 && new Set(deep).size < 2) continue; if (stage === 5 && new Set(deep).size < 3) continue;
    // 방울이 적은 쪽이 먼저라고만 생각하면 틀리는 문제: 3단계의 둘째 문제와 4단계부터
    const few = Math.min(...air); if ((stage > 3 || (stage === 3 && n % 2)) && (air[first] === few || air.filter((a) => a < air[first]).length < stage - 3)) continue;
    const p = { stage, deep, air, most: Math.max(...deep), who: mix(['dolphin', 'turtle', 'whale', 'dolphin']).slice(0, k) }; if (k < 4 && new Set(p.who).size < k) continue; p.answers = orders(p); if (p.answers.length !== 1) continue; return p;
  }
}
