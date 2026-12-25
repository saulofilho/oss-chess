// Pixels the way a VGA artist left them: few colours, each a ladder of six; hard bands, a little checkered dither
// where two bands meet, black around everything. The board leans away, the figures stand straight up on it.
const L6 = s => s.split(' ').map(h => (255 << 24 | parseInt(h.slice(4), 16) << 16 | parseInt(h.slice(2, 4), 16) << 8 | parseInt(h.slice(0, 2), 16)) >>> 0);
export const INK = { // from shadow to light
  red: L6('2c0008 640810 981418 cc2c20 ec5838 fca078'), blue: L6('080c30 14205c 203890 3458c4 5c84e4 a8c4f8'), gold: L6('3c1c00 804c00 bc8408 ecbc1c ffec50 ffffc0'), steel: L6('10141c 38404c 68747f 9ca8b4 d4e0e8 ffffff'),
  white: L6('28283c 60647c 989cb0 c8ccd8 f0f0f8 ffffff'), skin: L6('401408 80401c b86c3c e49c64 fcc894 ffe8c8'), wood: L6('200c04 502410 843c18 b05c28 d88848 f4bc80'), hair: L6('201008 4c2810 7c4818 b07828 dcac48 f8e08c'),
  grey: L6('20202c 50505c 80808c acacb8 d8d8e0 ffffff'), dark: L6('08080c 181820 2c2c38 444454 686878 9c9cac'), green: L6('042008 0c4410 1c701c 38a030 70d048 c0f890'), lacq: L6('08080c 181822 2c2c3a 4c4c60 9090a8 f0f0ff'), ink: L6('08080c 10101c 1c1c2c 30304c 505c84 90a0c8'), straw: L6('4c3010 80581c b08434 d4ac58 ecd088 fff4c0'), stone: L6('2c2c30 4c4c50 70706c 989488 c0bca8 e4e0cc'),
  soot: L6('08060a 141018 241e28 382e3c 544858 7c7080'), rust: L6('2c1004 602808 98480c c06c1c dc9440 f0c080'), glow: L6('ffb020 ffd040 ffe860 fff8a0 ffffd8 ffffff'),
};
const names = Object.keys(INK), index = Object.fromEntries(names.map((n, i) => [n, i])), table = names.map(n => INK[n]);
export const BLACK = 0xff000000, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const SHINE = u => u < -.78 ? 1.6 : u < -.5 ? 3.6 : u < -.2 ? 5.6 : u < .08 ? 3.8 : u < .36 ? 2 : u < .64 ? 1.2 : u < .86 ? 2.9 : 1.2; // polished plate mirrors the room in stripes
const CLOTH = u => 3.55 - u * 1.35 - Math.max(0, u - .45) * 2.4 - Math.max(0, -u - .75) * 4;
// letters used by the drawings made by hand
const KEY = { K: ['dark', 0], W: ['white', 5], w: ['white', 3], v: ['white', 2], L: ['red', 3], F: ['green', 1], G: ['green', 2], H: ['green', 3], I: ['green', 4], J: ['green', 5] }; for (let i = 0; i < 6; i++) { KEY[i] = ['skin', i]; KEY['abcdef'[i]] = ['lacq', i]; KEY['ghijkl'[i]] = ['gold', i]; KEY['mnopqr'[i]] = ['team', i]; KEY['stuxyz'[i]] = ['ink', i]; if (i) KEY['.ABCDE'[i]] = ['red', i]; }

export class Paint {
  constructor(w = 480, h = 360) { this.c = document.createElement('canvas'); this.g = this.c.getContext('2d'); this.c.width = w; this.c.height = h; const n = w * h; Object.assign(this, { w, h, im: this.g.createImageData(w, h), t: new Uint8Array(n), r: new Uint8Array(n), z: new Float32Array(n), id: new Uint16Array(n) }); this.out = new Uint32Array(this.im.data.buffer); }
  begin() { this.t.fill(255); this.z.fill(-1e9); this.id.fill(0); }
  // one figure: where its feet are on the paper, how big, how near, turned how far (0 looks at us, 90 degrees looks right)
  who(n, { x, y, k, near, psi, team, ghost = 0, tint = null, floor = true, flat = 1, foot = y }) { Object.assign(this, { base: n * 64, ox: x, oy: y, k, near, psi, team, ghost, tint, floor, flat, foot, S: Math.sin(psi), C: Math.cos(psi) }); }
  at([f, y, s]) { const d = f * this.C + s * this.S; return [this.ox + (f * this.S - s * this.C) * this.k, this.oy - (y - d * .2) * this.k, d]; }
  put(x, y, z, l, ink, part) {
    if (this.flat !== 1) y = Math.round(this.foot - (this.foot - y) * this.flat); // squashed to the floor
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; z += this.near; if (z <= this.z[i]) return; const b = BAYER[(y & 3) << 2 | x & 3]; if (this.ghost && b < this.ghost) return; if (this.floor && y > this.oy + 6 * this.k) return;
    const n = Math.floor(l), f = l - n; l = f > .74 ? n + ((x + y) & 1) : n; this.z[i] = z; this.id[i] = this.base + part; this.t[i] = l < 0 ? 0 : l > 5 ? 5 : l; ink = this.tint ?? ink; this.r[i] = index[ink === 'team' ? this.team : ink];
  }
  // a turned shape from a up to b. shape: [[t, half width], ...]. paint(t, angle round the body from its front, u across) may answer an ink, a number (lighter, darker), or both in a list; null leaves a hole
  limb(a, b, shape, ink, part, { paint, bulge = .6, metal = ink === 'steel' || ink === 'gold' || ink === 'lacq', round = 0, deep = 1 } = {}) {
    const [ax, ay, ad] = this.at(a), [bx, by, bd] = this.at(b), k = this.k, dx = bx - ax, dy = by - ay, LL = Math.hypot(dx, dy) || .01, ux = dx / LL, uy = dy / LL; if (typeof shape === 'number') shape = [[0, shape], [1, shape]]; let M = 0; for (const p of shape) M = Math.max(M, p[1]); const slim = deep === 1 ? 1 : Math.hypot(this.C, deep * this.S); M = M * k + 1; const e = round * k, sag = -uy * .2;
    for (let y = Math.floor(Math.min(ay, by) - M); y <= Math.max(ay, by) + M; y++) for (let x = Math.floor(Math.min(ax, bx) - M); x <= Math.max(ax, bx) + M; x++) {
      const px = x + .5 - ax, py = y + .5 - ay, across = py * ux - px * uy; let m = px * ux + py * uy, r, t, u; if (m < -e - M * .3 || m > LL + e + M * .3) continue;
      for (let j = 0; j < 2; j++) { t = Math.max(0, Math.min(1, m / LL)); let i = 1; while (i < shape.length - 1 && shape[i][0] < t) i++; const p = shape[i - 1], q = shape[i], v = Math.max(0, Math.min(1, (t - p[0]) / (q[0] - p[0] || 1))); r = Math.max(.5, (p[1] + (q[1] - p[1]) * v) * k * slim); u = across / r; if (!j) m += Math.sqrt(Math.max(0, 1 - u * u)) * r * sag; } // hems and belts curve towards us
      if (m < -e || m > LL + e) continue; const over = m < 0 ? -m : m > LL ? m - LL : 0; if (over) u /= Math.sqrt(Math.max(.001, 1 - over * over / (e * e))); if (u > 1 || u < -1) continue; const n = Math.sqrt(1 - u * u); let col = ink, l; const c = paint ? paint(t, this.psi - Math.asin(u), u) : 0; if (c === null) continue; let add = 0; if (typeof c === 'number') add = c; else if (typeof c === 'string') col = c; else { col = c[0]; add = c[1]; }
      l = (metal && col === ink ? SHINE(u) : CLOTH(u)) + add; this.put(x, y, ad + (bd - ad) * t + n * r / k * bulge, l, col, part);
    }
  }
  ball(p, rx, ry, ink, part, paint) { // an egg seen straight on
    const [X, Y, d] = this.at(p), k = this.k, A = rx * k, B = ry * k; for (let y = Math.floor(Y - B); y <= Y + B; y++) for (let x = Math.floor(X - A); x <= X + A; x++) { const u = (x + .5 - X) / A, v = (y + .5 - Y) / B, q = u * u + v * v; if (q > 1) continue; const n = Math.sqrt(1 - q); let col = ink, add = 0; const c = paint ? paint(v, this.psi - Math.asin(Math.max(-1, Math.min(1, u))), u) : 0; if (c === null) continue; if (typeof c === 'number') add = c; else if (typeof c === 'string') col = c; else [col, add] = c; this.put(x, y, d + n * Math.min(rx, ry) * .6, (ink === 'steel' || ink === 'gold' || ink === 'lacq' ? 5.4 - (u * .8 + v + .9) * 2.3 - (q > .8 ? 1 : 0) : 3.9 - u * 1.2 - v * 1.7) + add, col, part); }
  }
  // a drawing made by hand, dot by dot, turned about its middle; way -1 mirrors it
  dots(map, p, part, { way = 1, rot = 0, lift = 1, cx, cy } = {}) {
    const [X, Y, d] = this.at(p), k = this.k, H = map.length, W = map[0].length, c = Math.cos(rot), s = Math.sin(rot), R = Math.ceil(Math.hypot(W, H) * k), mx = cx ?? W / 2, my = cy ?? H / 2, X0 = Math.round(X), Y0 = Math.round(Y);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const a = (x + .5) / k, b = (y + .5) / k, u = (a * c + b * s) * way + mx, v = b * c - a * s + my; if (u < 0 || v < 0 || u >= W || v >= H) continue; const q = KEY[map[v | 0][u | 0]]; if (q) this.put(X0 + x, Y0 + y, d + lift, q[1], q[0], part); }
  }
  quad(P, ink, part, paint) { // a flat four-cornered piece: corners in order; paint(u, v)
    const q = P.map(p => this.at(p)), ux = q[1][0] - q[0][0], uy = q[1][1] - q[0][1], vx = q[3][0] - q[0][0], vy = q[3][1] - q[0][1], D = ux * vy - uy * vx; if (Math.abs(D) < 1) return; const xs = q.map(p => p[0]), ys = q.map(p => p[1]), wx = q[2][0] - q[1][0] - vx, wy = q[2][1] - q[1][1] - vy;
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) { const px = x + .5 - q[0][0], py = y + .5 - q[0][1]; let u = .5, v = .5; for (let i = 0; i < 4; i++) { const ax = ux + v * wx, ay = uy + v * wy, e = ax * vy - ay * vx; u = (px * vy - py * vx) / e; const bx = vx + u * wx, by = vy + u * wy; v = (ux * py - uy * px) / (ux * by - uy * bx); } if (u < 0 || v < 0 || u > 1 || v > 1) continue; const c = paint ? paint(u, v) : 3; if (c === null) continue; const [col, l] = typeof c === 'number' ? [ink, c] : c; this.put(x, y, q[0][2] + (q[1][2] - q[0][2]) * u + (q[3][2] - q[0][2]) * v, l, col, part); }
  }
  bit(x, y, near, size, ink, l) { if (this.flat !== 1) y = this.foot - (this.foot - y) * this.flat; const a = Math.round(x - size / 2), b = Math.round(y - size / 2); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const u = a + i, v = b + j; if (u < 0 || v < 0 || u >= this.w || v >= this.h) continue; const n = v * this.w + u; if (near <= this.z[n]) continue; this.z[n] = near; this.id[n] = 63; this.t[n] = l; this.r[n] = index[ink]; } }
  bake(back) { // back: the empty board, already painted
    const { w, h, t, z, id, out, r } = this;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, me = id[i], who = me >> 6, d = z[i]; let edge = 0; // 2: another figure stands in front, 1: another part of the same one
      if (x > 0) { const j = i - 1; if (id[j] !== me && z[j] > d) edge = id[j] >> 6 !== who && id[j] > 63 ? 2 : Math.max(edge, z[j] > d + .7 ? 1 : 0); } if (x < w - 1) { const j = i + 1; if (id[j] !== me && z[j] > d) edge = id[j] >> 6 !== who && id[j] > 63 ? 2 : Math.max(edge, z[j] > d + .7 ? 1 : 0); }
      if (y > 0) { const j = i - w; if (id[j] !== me && z[j] > d) edge = id[j] >> 6 !== who && id[j] > 63 ? 2 : Math.max(edge, z[j] > d + .7 ? 1 : 0); } if (y < h - 1) { const j = i + w; if (id[j] !== me && z[j] > d) edge = id[j] >> 6 !== who && id[j] > 63 ? 2 : Math.max(edge, z[j] > d + .7 ? 1 : 0); }
      out[i] = edge === 2 ? BLACK : t[i] === 255 ? back[i] : table[r[i]][edge && who ? Math.max(0, t[i] - 3) : t[i]]; }
    this.g.putImageData(this.im, 0, 0);
  }
}
