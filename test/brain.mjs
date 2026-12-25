// Finds the mates, does not hang its queen, and every level beats the one below it.
// Without a word it does everything; run.mjs asks for one part per process: mates, or a level and one letter of its games, such as 2a.
const part = process.argv[2];
import assert from 'node:assert/strict'; import { Game, START, uci } from '../src/rules.js'; import { think, LEVELS } from '../src/brain.js';
if (!part || part === 'mates') for (const [fen, best] of [['6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1a8'], ['r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1', 'h5f7'], ['kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1', 'a1a6'], ['6k1/5ppp/8/3q4/8/8/5PPP/3Q1RK1 w - - 0 1', 'd1d5']]) assert.equal(uci(think(fen, [], 4).move), best, fen);
let s = 7; const dice = () => (s = s * 16807 % 2147483647) / 2147483647;
if (!part || part === 'mates') { const g = new Game('8/8/8/4k3/8/8/8/R3K3 w - - 0 1'), past = [], fen = g.fen(); LEVELS[3].ms = 150; while (!g.verdict() && past.length < 120) { const { move } = think(fen, past, 3, dice); assert(g.make(move)); past.push(move); } assert.equal(g.verdict(), 'mate', 'king and rook'); console.log('rook mate in', past.length); }
LEVELS[3].ms = 120; LEVELS[4].ms = 300;
// Four games to a letter, colours in turn, each letter with its own dice. Four games prove little, so run.mjs adds the letters up and judges the sum.
const PARTS = [['a', 'b'], ['a', 'b'], ['a', 'b'], ['a', 'b', 'c', 'd']];
for (let lv = 0; lv < 4; lv++) { if (part && part[0] !== String(lv)) continue; let pts = 0, n = 0;
  for (const letter of part?.[1] ? [part[1]] : PARTS[lv]) { s = 7 + 4235 * (letter.charCodeAt(0) - 97);
    for (let i = 0; i < 4; i++, n++) { const g = new Game(), past = []; while (!g.verdict() && past.length < 200) { const strong = (g.side > 0) === (i % 2 === 0), { move } = think(START, past, strong ? lv + 1 : lv, dice); assert(g.make(move)); past.push(move); } const v = g.verdict(); pts += v === 'mate' ? ((g.side < 0) === (i % 2 === 0) ? 1 : 0) : .5; } }
  console.log(`${LEVELS[lv + 1].name} against ${LEVELS[lv].name}: ${pts} of ${n}`); if (!part?.[1]) assert(pts > n / 2); }
console.log('brain: ok', part ?? '');
