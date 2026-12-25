// The board on paper: tatami and dark cedar in a lacquer frame, a pale sun and the mountain behind it. u runs right 0..8, v away 0..8.
import { BAYER } from './paint.js';
export const W = 480, H = 360, CX = 240, YB = 354, WIDE = 58, DEEP = 40, LEAN = .0262;
export const spot = (u, v) => { const s = 1 / (1 + LEAN * v); return [CX + (u - 4) * WIDE * s, YB - DEEP * v * s, s]; };
export const under = (x, y) => { const q = (YB - y) / DEEP, v = q / (1 - LEAN * q), s = 1 / (1 + LEAN * v); return [(x - CX) / (WIDE * s) + 4, v]; };
const h2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const soft = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), m = h2(a, b) + (h2(a + 1, b) - h2(a, b)) * s, n = h2(a, b + 1) + (h2(a + 1, b + 1) - h2(a, b + 1)) * s; return m + (n - m) * t; };
const cloud = (x, y) => soft(x, y) * .5 + soft(x * 2.1 + 7, y * 2.1) * .27 + soft(x * 4.3, y * 4.3 + 3) * .15 + soft(x * 9, y * 9) * .08, hex = s => s.split(' ').map(c => (255 << 24 | parseInt(c.slice(4), 16) << 16 | parseInt(c.slice(2, 4), 16) << 8 | parseInt(c.slice(0, 2), 16)) >>> 0);
export const PAPER = 0xffccecf4; const [SUN, SUN2, FAR, SNOW, HAZE] = hex('f0a070 f4c498 a8b8c0 fcfcf0 e4dcc0'), MAT = hex('6c7030 98984c b4b068 c8c480 dcd898'), WOOD = hex('200c08 38180c 542810 703c18 90541f'), FRAME = hex('08080c 20202c 484858 b88818 f0d060');
export function lay(flip) { // paints the bare board once; flip: Blue sits at the bottom
  const out = new Uint32Array(W * H), cell = new Uint8Array(W * H).fill(255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, b0 = BAYER[(y & 3) << 2 | x & 3], [u, v] = under(x + .5, y + .5), [l] = spot(0, v), [r] = spot(8, v), dl = x + .5 - l, dr = r - x - .5; out[i] = PAPER;
    if (v < 0 || v > 8.2 || dl < -6 || dr < -6) { // the view: a sun, the mountain, mist
      const top = spot(4, 8.2)[1], q = Math.hypot(x - 356, y - 52); if (q < 34) out[i] = y > 58 && b0 < (y - 58) / 34 ? PAPER : q > 31 && b0 < .5 ? SUN2 : SUN; const m = Math.abs(x - 170), ridge = 14 + Math.max(0, m - 13) ** .86 * .92 + soft(x * .3, 3) * 3; if (y < top + 10 && y > ridge) { const snow = y < 33 + Math.abs((x * .16 % 2 + 2) % 2 - 1) * 9 + soft(x * .4, 9) * 5, deep = Math.max((y - ridge) / 70, (y - top + 34) / 38, (m - 95) / 55); out[i] = b0 < deep * 1.1 ? PAPER : snow ? (x > 172 + (y - 14) * .2 && b0 < .5 ? HAZE : SNOW) : x > 175 + (y - 14) * .3 && b0 < .4 ? HAZE : FAR; if (y - ridge < 1.2) out[i] = FAR; } continue; }
    if (dl < 0 || dr < 0 || v > 8) { const e = Math.max(-dl, -dr); out[i] = e > 5 || v > 8.17 ? FRAME[0] : (e > 3.6 && e < 4.7) || (v > 8.08 && v < 8.12) ? FRAME[3] : e > 2 && dl < 0 ? FRAME[2] : FRAME[1]; continue; }
    const a = Math.min(7, u | 0), b = Math.min(7, v | 0); cell[i] = flip ? (7 - b) * 16 + 7 - a : b * 16 + a; const nx = spot(Math.round(u), v)[0], ny = spot(4, Math.round(v))[1]; if (Math.abs(x + .5 - nx) < .75 || Math.abs(y + .5 - ny) < .5) { out[i] = FRAME[0]; continue; }
    const g = (a + b) & 1, fu = u - a, fv = v - b; if (g) { const t = (a >> 1) + b & 1, edge = t ? Math.min(fu, 1 - fu) : Math.min(fv, 1 - fv) * .8; if (edge < .07) { const z = t ? fv * 9 : fu * 11; out[i] = (Math.floor(z) & 1) && edge > .02 && edge < .055 ? FRAME[3] : MAT[0]; continue; } const w = t ? Math.floor(fv * 20) : Math.floor(fu * 26), n = 2.6 + (w & 1 ? .5 : -.35) + (soft(u * 3 + 9, v * 3) - .5) * 1.6 + (h2(x, y) - .5) * .5; out[i] = MAT[Math.max(1, Math.min(4, Math.floor(n + (b0 - .5) * .5)))]; }
    else { const p = Math.floor(fv * 3), seam = fv * 3 - p < .07, grain = cloud(u * 1.6 + b * 7 + p * 3.7, (v * 3 + p) * 5), ring = Math.abs(Math.sin(grain * 26)), n = 1.2 + grain * 2 - (ring < .16 ? 1.1 : 0); out[i] = WOOD[seam ? 0 : Math.max(0, Math.min(4, Math.floor(n + (b0 - .5) * .6)))]; } }
  return { out, cell };
}
