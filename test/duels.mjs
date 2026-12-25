// Every pairing has its own story and plays to the end without a wrong number; the victim is gone, the winner on his feet.
import assert from 'node:assert/strict'; import { duel, sample, special } from '../src/duels.js'; import { REST } from '../src/cast.js'; let n = 0; const faults = []; const ok = (c, m) => { if (!c) faults.push(m); };
const hush = new Proxy({}, { get: () => () => {} }), g = { hand: () => [0, 0, 0], front() {}, way: 1 };
for (let a = 1; a < 7; a++) for (let v = 1; v < 6; v++) { const id = `${a}x${v}`; ok(special(a, v), id + ' has no story'); const d = duel(a, v);
  for (const k of [d.A, d.V]) { k.forEach(([t], i) => ok(!i || t > k[i - 1][0], `${id} keys out of order at ${t}`)); ok(k.at(-1)[0] <= d.len, id + ' cut short'); }
  for (let t = 0; t <= d.len; t += .05) { for (const k of [d.A, d.V]) for (const [q, x] of Object.entries(sample(k, t))) { ok(q in REST, `${id} ${q}?`); ok(Number.isFinite(x), `${id} ${q} at ${t}`); } d.draw?.(t, hush, g); d.dress?.(t); }
  const A = sample(d.A, d.len), V = sample(d.V, d.len); ok(V.gone >= 1, id + ' victim left behind'); for (const q of ['pitch', 'h', 'gone', 'roll', 'z', 'crouch', 'lean', 'side']) ok(Math.abs(A[q]) < .01, `${id} winner ends with ${q} ${A[q]}`); ok(A.tool === 1 && A.hat === 1 && A.sy === 1, id + ' winner left something'); ok(d.ev.every(([t], i) => t < d.len && (!i || t >= d.ev[i - 1][0])), id + ' cues out of order'); d.ev.forEach(e => e[1](hush)); n++; }
assert.deepEqual([...new Set(faults)], []); console.log('duels: ok,', n);
