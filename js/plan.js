// 바다 집 설계하기의 규칙과 문제. 화면과 상관없는 계산만 있다(tools/t-plan.mjs 가 그대로 불러 검사한다).
// 바닥에 자리가 한 줄로 있다. 물살은 한쪽 끝에서 들어와 바위(굴도 바위)에 막힌다. 햇빛은 이웃한 몇 자리만 비춘다.
/** 친구마다 사는 집 */
export const HOME = { clown: 'anemone', tang: 'coral', parrot: 'coral', butterfly: 'coral', seahorse: 'weed', snail: 'lettuce', lobster: 'cave' };
/** 친구마다 바라는 것. home 제 집, calm 잔잔한 물, flow 센 물살, sun 햇빛, dark 어두운 곳, far 바닷가재와 떨어지기, pair 짝꿍 옆 */
export const NEED = { clown: ['home', 'sun'], tang: ['home', 'flow'], parrot: ['home', 'sun'], butterfly: ['home', 'pair'], seahorse: ['home', 'calm'], snail: ['home', 'far', 'calm'], lobster: ['home', 'dark'] };
const WALL = { cave: 1, rock: 1 }, rnd = Math.random, int = (a, b) => a + ((rnd() * (b - a + 1)) | 0), mix = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** 자리마다 무엇이 서 있는지. s = { at: [자리], sun, dir } */
export const ground = (p, s) => { const g = [...p.land]; if (p.carry) p.who.forEach((w, i) => { if (s.at[i] >= 0) g[s.at[i]] = w === 'rock' ? 'rock' : HOME[w]; }); return g; };
/** 자리마다 물살이 닿는지. 바위 자리와 그 뒤는 잔잔하다 */
export function flows(p, s) { const g = ground(p, s), f = g.map(() => false); if (!s.dir) return f; for (let k = 0, i = s.dir > 0 ? 0 : p.n - 1; k < p.n; k++, i += s.dir) { if (WALL[g[i]]) break; f[i] = true; } return f; }
export const lit = (p, s, i) => p.sun > 0 && i >= s.sun && i < s.sun + p.sun;
/** 친구 i 가 못마땅해하는 까닭들. 빈 목록이면 만족 */
export function wrongs(p, s, i, f = flows(p, s)) {
  const w = p.who[i], a = s.at[i]; if (w === 'rock' || a < 0) return []; const near = (q) => p.who.some((x, j) => j !== i && x === q && s.at[j] >= 0 && Math.abs(s.at[j] - a) === 1);
  return p.need[i].filter((n) => ({ home: ground(p, s)[a] !== HOME[w], calm: f[a], flow: !f[a], sun: !lit(p, s, a), dark: lit(p, s, a), far: near('lobster'), pair: !near('butterfly') })[n]);
}
export const solved = (p, s) => { const f = flows(p, s); return p.who.every((_, i) => s.at[i] >= 0 && !wrongs(p, s, i, f).length); };
/** 놓을 수 있는 자리인지 */
export const open = (p, a) => a >= 0 && a < p.n && (p.carry ? !p.land[a] : !!p.land[a] && p.land[a] !== 'rock');

/** 가능한 놓기를 모두 해 보고 맞는 것을 모은다 */
export function solve(p, { sun, dir, max = 1e9 } = {}) {
  const out = []; let all = 0; const suns = sun !== undefined ? [sun] : p.moveSun ? Array.from({ length: p.n - p.sun + 1 }, (_, i) => i) : [p.start.sun], dirs = dir !== undefined ? [dir] : p.flip ? [1, -1] : [p.start.dir];
  for (const u of suns) for (const d of dirs) { const s = { at: p.start.at.slice(), sun: u, dir: d }, used = new Set(s.at.filter((a) => a >= 0)), go = (i) => { if (out.length >= max) return; if (i === p.who.length) { all++; if (solved(p, s)) out.push({ at: [...s.at], sun: u, dir: d }); return; } if (p.fix[i]) return go(i + 1); for (let a = 0; a < p.n; a++) if (!used.has(a) && open(p, a)) { used.add(a); s.at[i] = a; go(i + 1); used.delete(a); s.at[i] = -1; } }; go(0); }
  out.all = all; return out;
}

const base = (o) => ({ sun: 0, moveSun: false, flip: false, carry: false, check: false, ...o, need: o.need ?? o.who.map((w) => (NEED[w] ?? []).filter((q) => o.rules.includes(q) && !(o.carry && q === 'home'))), fix: o.fix ?? o.who.map(() => false) });
/** 나이별 문제 틀. 1 = 세 살 … 5 = 일곱 살 */
const MAKE = [null,
  // 세 살: 집은 서 있다. 같은 집이 둘이라 물살까지 보아야 한다
  () => { const who = mix(['seahorse', 'tang']); return base({ n: 5, who, rules: ['home', 'calm', 'flow'], land: mix(['weed', 'weed', 'coral', 'coral', 'rock']), start: { at: [-1, -1], sun: 0, dir: rnd() < 0.5 ? 1 : -1 } }); },
  // 네 살: 물살과 햇빛을 함께
  () => { const third = mix(['seahorse', 'tang']).slice(0, 1), who = mix(['clown', 'parrot', ...third]); return base({ n: 6, sun: 2 + int(0, 1), who, rules: ['home', 'calm', 'flow', 'sun'], land: mix(['anemone', 'anemone', 'coral', 'coral', third[0] === 'seahorse' ? 'weed' : 'coral', 'rock'].map((h, i) => (i === 3 && third[0] === 'seahorse' ? 'weed' : h))), start: { at: [-1, -1, -1], sun: int(0, 3), dir: rnd() < 0.5 ? 1 : -1 } }); },
  // 다섯 살: 해를 옮긴다. 바닷가재의 굴이 물살을 막고, 소라는 바닷가재를 피한다
  () => { const who = mix(['lobster', 'snail', ...mix(['clown', 'seahorse', 'parrot', 'tang']).slice(0, 1)]), x = who.find((w) => !['lobster', 'snail'].includes(w)); return base({ n: 6, sun: 2, moveSun: true, check: true, who, rules: ['home', 'calm', 'flow', 'sun', 'dark', 'far'], land: mix(['cave', 'cave', 'lettuce', 'lettuce', HOME[x], HOME[x]]), start: { at: [-1, -1, -1], sun: int(0, 4), dir: rnd() < 0.5 ? 1 : -1 } }); },
  // 여섯 살: 집째로 옮긴다. 하나는 붙박이라 햇빛을 그쪽으로 보내야 한다
  () => { const fixed = mix(['clown', 'parrot'])[0], who = [fixed, ...mix(['lobster', 'seahorse', ...mix(['snail', 'tang']).slice(0, 1)])], a = int(0, 4); return base({ n: 5, sun: 2, moveSun: true, carry: true, check: true, who, rules: ['calm', 'flow', 'sun', 'dark', 'far'], land: Array(5).fill(null), fix: who.map((_, i) => !i), start: { at: [a, -1, -1, -1], sun: int(0, 3), dir: rnd() < 0.5 ? 1 : -1 } }); },
  // 일곱 살: 물살의 방향까지 바꾼다. 나비고기 짝꿍이나 덤 바위가 끼기도 한다
  () => { const fixed = mix(['clown', 'parrot'])[0], who = [fixed, ...mix(mix([['lobster', 'seahorse', 'snail', 'tang'], ['butterfly', 'butterfly', 'lobster', 'seahorse'], ['butterfly', 'butterfly', 'rock', 'tang'], ['lobster', 'snail', 'rock', 'tang'], ['lobster', 'seahorse', 'tang', 'snail']])[0])], a = int(0, 5), land = Array(6).fill(null), at = who.map(() => -1); at[0] = a; const j = who.findIndex((w, i) => i && ['tang', 'seahorse', 'lobster'].includes(w)); let b = int(0, 5); while (b === a) b = int(0, 5); at[j] = b; return base({ n: 6, sun: 2, moveSun: true, flip: true, carry: true, check: true, who, rules: ['calm', 'flow', 'sun', 'dark', 'far', 'pair'], land, fix: who.map((_, i) => i === 0 || i === j), start: { at, sun: int(0, 4), dir: rnd() < 0.5 ? 1 : -1 } }); },
];
/** 풀이가 있고, 너무 쉽지 않고, 해와 물살을 옮겨야만 풀리는 문제 하나. not: 바로 앞 문제와 친구 모임이 다르게 */
export function makePlan(stage, not = '') {
  const top = [0, 0.13, 0.05, 0.05, 0.04, 0.02][stage]; let last = null;
  for (let t = 0; t < 4000; t++) {
    const p = MAKE[stage](); p.stage = stage; p.key = [...p.who].sort().join(); if (p.sun) p.start.sun = Math.min(p.start.sun, p.n - p.sun); const all = solve(p); if (!all.length || all.length / all.all > top) continue;
    if (stage < 3) { if (!flows(p, p.start).some((x, i) => x && open(p, i)) || !flows(p, p.start).some((x, i) => !x && open(p, i))) continue; }        // 물살이 닿는 집과 닿지 않는 집이 모두 있음
    if (p.moveSun && solve(p, { sun: p.start.sun, max: 1 }).length) continue; if (p.flip && solve(p, { dir: p.start.dir, max: 1 }).length) continue; p.answer = all[(rnd() * all.length) | 0]; p.count = all.length; p.all = all.all; last = p; if (p.key !== not || t > 600) return p;
  }
  return last;
}
