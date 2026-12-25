// The opponent. Looks ahead, minds its captures, and at the lower levels does not always play what it saw.
import { Game, P, N, B, R, Q, K, from, to, promo } from './rules.js';
export const LEVELS = [ // depth: how far it looks; ms: how long; slip: how much a move may be misjudged, in hundredths of a pawn
  { name: 'Farmer', depth: 1, ms: 200, slip: 260 }, { name: 'Ashigaru', depth: 2, ms: 400, slip: 110 }, { name: 'Ronin', depth: 3, ms: 900, slip: 35 }, { name: 'Samurai', depth: 5, ms: 1200, slip: 0 }, { name: 'Shogun', depth: 30, ms: 3000, slip: 0 },
];
export const WORTH = [0, 100, 320, 330, 500, 900, 20000];
// where each piece likes to stand, seen by white with the eighth rank on top
const T = s => s.trim().split(/\s+/).map(Number), PLACE = [, 
  T(`0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 26 26 10 5 5 0 0 4 24 24 0 0 0 5 -3 -8 2 2 -10 -3 5 5 10 10 -22 -22 10 10 5 0 0 0 0 0 0 0 0`),
  T(`-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 12 16 16 12 0 -30 -30 5 16 20 20 16 5 -30 -30 0 15 20 20 15 0 -30 -30 5 12 14 14 12 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -36 -30 -30 -30 -30 -36 -50`),
  T(`-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 2 12 10 10 12 2 -10 -10 10 10 8 8 10 10 -10 -10 8 0 3 3 0 8 -10 -20 -10 -14 -10 -10 -14 -10 -20`),
  T(`0 0 0 0 0 0 0 0 8 12 12 12 12 12 12 8 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 4 8 8 5 0 0`),
  T(`-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 -3 0 5 5 5 5 0 -5 -10 3 5 5 5 5 0 -10 -10 0 3 3 3 0 0 -10 -20 -10 -10 -2 -5 -10 -10 -20`),
  T(`-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -25 -25 -20 -20 -10 15 15 -5 -12 -12 -5 15 15 20 32 12 -4 0 8 34 20`)],
  LATE = T(`-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50`);
const PASSED = [0, 5, 10, 22, 42, 75, 120, 0], lo = new Int8Array(10), hi = new Int8Array(10), blo = new Int8Array(10), bhi = new Int8Array(10);
export function weigh(g) { // in hundredths of a pawn, for the side to move
  const b = g.b; let sum = 0, wood = 0, wb = 0, bb = 0; lo.fill(9); hi.fill(-1); blo.fill(9); bhi.fill(-1);
  for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p) continue; const n = p < 0 ? -p : p, f = (s & 7) + 1, r = s >> 4; if (n === P) { if (p > 0) { if (r < lo[f]) lo[f] = r; if (r > hi[f]) hi[f] = r; } else { if (r < blo[f]) blo[f] = r; if (r > bhi[f]) bhi[f] = r; } } else if (n < K) wood += WORTH[n]; }
  for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p) continue; const f = s & 7, r = s >> 4, F = f + 1;
    if (p > 0) { const i = (7 - r) * 8 + f; sum += p === K ? 0 : WORTH[p] + PLACE[p][i]; if (p === P) { if (bhi[F - 1] <= r && bhi[F] <= r && bhi[F + 1] <= r) sum += PASSED[r]; if (lo[F] < r) sum -= 12; if (hi[F - 1] < 0 && hi[F + 1] < 0) sum -= 12; } else if (p === R) sum += hi[F] < 0 ? bhi[F] < 0 ? 22 : 10 : 0; else if (p === B) wb++; else if (p === K) { const k = Math.min(1, wood / 5200); sum += PLACE[K][i] * k + LATE[i] * (1 - k); if (k > .4 && r < 2) for (let j = Math.max(1, F - 1); j <= Math.min(8, F + 1); j++) if (lo[j] > r + 2) sum -= 14; } }
    else { const n = -p, i = r * 8 + f; sum -= n === K ? 0 : WORTH[n] + PLACE[n][i]; if (n === P) { if (lo[F - 1] >= r && lo[F] >= r && lo[F + 1] >= r) sum -= PASSED[7 - r]; if (bhi[F] > r) sum += 12; if (bhi[F - 1] < 0 && bhi[F + 1] < 0) sum += 12; } else if (n === R) sum -= bhi[F] < 0 ? hi[F] < 0 ? 22 : 10 : 0; else if (n === B) bb++; else if (n === K) { const k = Math.min(1, wood / 5200); sum -= PLACE[K][i] * k + LATE[i] * (1 - k); if (k > .4 && r > 5) for (let j = Math.max(1, F - 1); j <= Math.min(8, F + 1); j++) if (bhi[j] < r - 2) sum += 14; } }
  }
  if (wb > 1) sum += 30; if (bb > 1) sum -= 30;
  if (wood < 1600 && Math.abs(sum) > 300) { const lose = sum > 0 ? 1 : 0, k = g.king[lose], o = g.king[1 - lose], edge = Math.max(Math.abs((k & 7) - 3.5), Math.abs((k >> 4) - 3.5)), gap = Math.abs((k & 7) - (o & 7)) + Math.abs((k >> 4) - (o >> 4)); sum += (sum > 0 ? 1 : -1) * (edge * 18 + (14 - gap) * 7); } // drive the lone king to the wall
  return (sum | 0) * g.side + 8;
}
const SIZE = 1 << 18, tKey = new Int32Array(SIZE), tMove = new Int32Array(SIZE), tScore = new Int16Array(SIZE), tInfo = new Uint8Array(SIZE), killers = new Int32Array(256), history = new Int32Array(13 * 128), MATE = 30000; let g, nodes, until, stop, last = -1;
const order = (list, first, ply) => { const b = g.b, v = list.map(m => { if (m === first) return 1e9; const t = Math.abs(b[to(m)]); if (t) return 1e6 + t * 100 - Math.abs(b[from(m)]); if (promo(m)) return 9e5 + promo(m); if (m === killers[ply * 2] || m === killers[ply * 2 + 1]) return 8e5; return history[(b[from(m)] + 6) * 128 + to(m)]; }); return list.map((m, i) => i).sort((a, c) => v[c] - v[a]).map(i => list[i]); };
function quiet(a, z) { if ((++nodes & 1023) === 0 && performance.now() > until) stop = true; const s = weigh(g); if (s >= z || stop) return s; if (s > a) a = s; for (const m of order(g.pseudo(true), 0, 0)) { if (s + WORTH[Math.abs(g.b[to(m)])] + (promo(m) ? 800 : 0) + 180 < a) continue; if (!g.make(m)) continue; const v = -quiet(-z, -a); g.undo(); if (stop) return a; if (v >= z) return v; if (v > a) a = v; } return a; }
function search(depth, a, z, ply, nul = true) {
  if (ply && (g.half >= 100 || g.repeats() > 1 || g.bare())) return 0; const chk = g.check(); if (chk) depth++; if (depth <= 0 || ply > 60) return quiet(a, z); if ((++nodes & 1023) === 0 && performance.now() > until) stop = true; if (stop) return 0;
  const i = g.h1 & SIZE - 1, known = tKey[i] === g.h2 && tInfo[i], first = known ? tMove[i] : 0, open = z - a > 1;
  if (known && ply && tInfo[i] >> 2 >= depth) { let s = tScore[i]; if (s > 29000) s -= ply; else if (s < -29000) s += ply; const f = tInfo[i] & 3; if (f === 3 || (f === 1 && s >= z) || (f === 2 && s <= a)) return s; }
  if (nul && !chk && !open && depth > 2 && weigh(g) >= z) { let big = false; for (let s = 0; s < 120 && !big; s++) if (!(s & 0x88)) { const p = g.b[s] * g.side; big = p > P && p < K; } if (big) { const ep = g.ep, h1 = g.h1, h2 = g.h2; g.ep = -1; g.side = -g.side; g.hash(); const v = -search(depth - 3, -z, -z + 1, ply + 1, false); g.side = -g.side; g.ep = ep; g.h1 = h1; g.h2 = h2; if (stop) return 0; if (v >= z) return v > 29000 ? z : v; } }
  let best = -MATE, pick = 0, n = 0, low = a;
  for (const m of order(g.pseudo(), first, ply)) { const loud = g.b[to(m)] || promo(m), key = (g.b[from(m)] + 6) * 128 + to(m); if (!g.make(m)) continue; n++; let v;
    if (n === 1) v = -search(depth - 1, -z, -a, ply + 1); else { const cut = depth > 2 && n > 4 && !loud && !chk ? 1 + (n > 14 && depth > 4) : 0; v = -search(depth - 1 - cut, -a - 1, -a, ply + 1); if (v > a && (cut || v < z)) v = -search(depth - 1, -z, -a, ply + 1); }
    g.undo(); if (stop) return 0; if (v > best) { best = v; pick = m; } if (v > a) a = v; if (a >= z) { if (!loud) { if (killers[ply * 2] !== m) { killers[ply * 2 + 1] = killers[ply * 2]; killers[ply * 2] = m; } history[key] += depth * depth; } break; } }
  if (!n) return chk ? ply - MATE : 0; tKey[i] = g.h2; tMove[i] = pick; tScore[i] = best > 29000 ? best + ply : best < -29000 ? best - ply : best; tInfo[i] = Math.min(63, depth) << 2 | (best >= z ? 1 : best <= low ? 2 : 3); return best;
}
// past: the moves so far, so that repetitions are seen
export function think(fen, past = [], level = 3, dice = Math.random) {
  if (level !== last) { tInfo.fill(0); last = level; } // one level must not read what another worked out
  g = new Game(fen); for (const m of past) g.make(m); const L = LEVELS[level], root = g.moves(); if (root.length < 2) return { move: root[0] ?? 0, score: 0, depth: 0 }; nodes = 0; stop = false; until = performance.now() + L.ms; history.fill(0); killers.fill(0);
  if (L.slip) { let best = -1e9, move = 0; until = performance.now() + 5000; for (const m of root) { g.make(m); let v = -search(L.depth - 1, -MATE, MATE, 1); g.undo(); if (stop) break; if (v < 29000) v += (dice() + dice() - 1) * L.slip; if (v > best) { best = v; move = m; } } return { move, score: best | 0, depth: L.depth, nodes }; }
  const early = g.full < 7 ? 14 : 0; let list = root.map(m => [m, early ? dice() * early : 0]).sort((a, b) => b[1] - a[1]).map(x => x[0]), move = list[0], score = 0, depth = 0; // a little variety in the opening
  for (let d = 1; d <= L.depth; d++) { let a = -MATE, pick = 0; for (const m of list) { g.make(m); let v; if (a === -MATE) v = -search(d - 1, -MATE, MATE, 1); else { v = -search(d - 1, -a - 1, -a, 1); if (v > a && !stop) v = -search(d - 1, -MATE, -a, 1); } g.undo(); if (stop) break; if (v > a) { a = v; pick = m; } } if (pick) { move = pick; score = a; list = [pick, ...list.filter(m => m !== pick)]; } if (stop) break; depth = d; if (Math.abs(a) > 29000 || performance.now() > until - L.ms * .45) break; }
  return { move, score, depth, nodes };
}
