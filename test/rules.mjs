// Counts every possible game to a few moves deep and compares with the published numbers.
import assert from 'node:assert/strict'; import { Game, START, uci, square } from '../src/rules.js';
const perft = (g, d) => { if (!d) return 1; let n = 0; for (const m of g.pseudo()) if (g.make(m)) { n += perft(g, d - 1); g.undo(); } return n; };
for (const [fen, ...want] of [
  [START, 20, 400, 8902, 197281], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 48, 2039, 97862], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 14, 191, 2812, 43238, 674624],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 6, 264, 9467, 422333], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 44, 1486, 62379]]) {
  const g = new Game(fen); want.forEach((n, i) => assert.equal(perft(g, i + 1), n, `${fen} depth ${i + 1}`)); const a = [g.h1, g.h2]; g.hash(); assert.deepEqual([g.h1, g.h2], a); }
const play = (g, ...list) => { const out = []; for (const u of list) { const m = g.moves().find(m => uci(m) === u); assert(m, u); out.push(g.san(m)); g.make(m); const a = [g.h1, g.h2]; g.hash(); assert.deepEqual([g.h1, g.h2], a, 'running hash'); } return out; };
let g = new Game(); assert.deepEqual(play(g, 'f2f3', 'e7e5', 'g2g4', 'd8h4'), ['f3', 'e5', 'g4', 'Qh4#']); assert.equal(g.verdict(), 'mate');
g = new Game(); play(g, 'g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1'); assert.equal(g.verdict(), ''); play(g, 'f6g8'); assert.equal(g.verdict(), 'threefold');
g = new Game(); assert.deepEqual(play(g, 'e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6'), ['e4', 'a6', 'e5', 'd5', 'exd6']); assert.equal(g.b[square('d5')], 0);
assert.equal(new Game('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').verdict(), 'stalemate'); assert.equal(new Game('8/8/4k3/8/8/3BK3/8/8 w - - 0 1').verdict(), 'material'); assert.equal(new Game('8/8/4k3/8/8/3RK3/8/8 w - - 100 90').verdict(), 'fifty');
g = new Game('R6R/8/8/8/8/8/4k3/K6R w - - 0 1'); const sans = g.moves().map(m => g.san(m)); assert(sans.includes('Rae8+') && sans.includes('R8h4') && new Set(sans).size === sans.length);
for (const f of [START, 'r3k2r/8/8/8/8/8/8/R3K2R w Kq - 3 9']) assert.equal(new Game(f).fen(), f);
console.log('rules: ok');
