// The laws of chess, and nothing else. A square is rank * 16 + file, so (square & 0x88) means it fell off the board.
// Pieces: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king; white is positive, black negative.
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
export const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], LETTER = '.PNBRQK';
const DIAG = [15, 17, -15, -17], STRAIGHT = [1, -1, 16, -16], ALL = [...STRAIGHT, ...DIAG], JUMP = [31, 33, 14, 18, -31, -33, -14, -18];
export const RAYS = [[], [], JUMP, DIAG, STRAIGHT, ALL, ALL];
export const EP = 1, CASTLE = 2, DOUBLE = 3; // special kinds of move
// a move in one number: from, to, promotion, kind
export const pack = (from, to, promo = 0, kind = 0) => from | to << 7 | promo << 14 | kind << 17;
export const from = m => m & 127, to = m => m >> 7 & 127, promo = m => m >> 14 & 7, kind = m => m >> 17 & 3;
export const name = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1), square = n => (n.charCodeAt(1) - 49) * 16 + n.charCodeAt(0) - 97;
export const uci = m => name(from(m)) + name(to(m)) + (promo(m) ? LETTER[promo(m)].toLowerCase() : '');
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

let seed = 20261225; const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, seed | 1); seed ^= seed + Math.imul(seed ^ seed >>> 7, seed | 61); return (seed ^ seed >>> 14) | 0; };
const Z1 = Int32Array.from({ length: 13 * 128 }, rnd), Z2 = Int32Array.from({ length: 13 * 128 }, rnd), S1 = rnd(), S2 = rnd(), C1 = Int32Array.from({ length: 16 }, rnd), C2 = Int32Array.from({ length: 16 }, rnd), E1 = Int32Array.from({ length: 129 }, rnd), E2 = Int32Array.from({ length: 129 }, rnd);
const KEEP = new Uint8Array(128).fill(15); KEEP[0] = 13; KEEP[7] = 14; KEEP[4] = 12; KEEP[112] = 7; KEEP[119] = 11; KEEP[116] = 3; // castling rights left after touching a corner or a king: 1 K, 2 Q, 4 k, 8 q

export class Game {
  constructor(fen = START) { this.load(fen); }
  load(fen) {
    const [rows, side, rights, ep, half, full] = fen.trim().split(/\s+/); this.b = new Int8Array(128); this.king = [0, 0]; this.past = [];
    rows.split('/').forEach((row, i) => { let f = 0; for (const c of row) if (c > '0' && c < '9') f += +c; else { const s = (7 - i) * 16 + f++, n = LETTER.indexOf(c.toUpperCase()); this.b[s] = c < 'a' ? n : -n; if (n === K) this.king[c < 'a' ? 0 : 1] = s; } });
    this.side = side === 'b' ? -1 : 1; this.rights = 'KQkq'.split('').reduce((a, c, i) => a | (rights?.includes(c) ? 1 << i : 0), 0); this.ep = ep && ep !== '-' ? square(ep) : -1; this.half = +half || 0; this.full = +full || 1; this.hash(); return this;
  }
  hash() { let a = 0, b = 0; for (let s = 0; s < 120; s++) if (!(s & 0x88) && this.b[s]) { a ^= Z1[(this.b[s] + 6) * 128 + s]; b ^= Z2[(this.b[s] + 6) * 128 + s]; } if (this.side < 0) { a ^= S1; b ^= S2; } this.h1 = a ^ C1[this.rights] ^ E1[this.ep + 1]; this.h2 = b ^ C2[this.rights] ^ E2[this.ep + 1]; }
  fen() {
    const rows = []; for (let r = 7; r >= 0; r--) { let row = '', gap = 0; for (let f = 0; f < 8; f++) { const p = this.b[r * 16 + f]; if (!p) { gap++; continue; } if (gap) row += gap; gap = 0; const c = LETTER[Math.abs(p)]; row += p > 0 ? c : c.toLowerCase(); } rows.push(row + (gap || '')); }
    return [rows.join('/'), this.side > 0 ? 'w' : 'b', [...'KQkq'].filter((_, i) => this.rights >> i & 1).join('') || '-', this.ep < 0 ? '-' : name(this.ep), this.half, this.full].join(' ');
  }
  attacked(s, by) { // does side `by` look at square s?
    const b = this.b; for (const d of [15, 17]) { const q = s - d * by; if (!(q & 0x88) && b[q] === by) return true; }
    for (const d of JUMP) { const q = s + d; if (!(q & 0x88) && b[q] === N * by) return true; }
    for (let i = 0; i < 8; i++) { const d = ALL[i]; let q = s + d, n = 1; while (!(q & 0x88)) { const p = b[q] * by; if (p) { if (p === Q || (p === K && n === 1) || p === (i < 4 ? R : B)) return true; break; } q += d; n++; } }
    return false;
  }
  check(side = this.side) { return this.attacked(this.king[side > 0 ? 0 : 1], -side); }
  pseudo(hot = false) { // every move that looks right; hot: only captures and queens
    const b = this.b, us = this.side, out = [];
    for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const p = b[s] * us; if (p <= 0) continue;
      if (p === P) { const f = 16 * us, last = us > 0 ? 7 : 0, one = s + f, up = one >> 4 === last;
        const go = (t, k) => { if (up) { out.push(pack(s, t, Q)); if (!hot) out.push(pack(s, t, N), pack(s, t, R), pack(s, t, B)); } else out.push(pack(s, t, 0, k)); };
        if (!b[one] && (!hot || up)) { go(one, 0); if (!hot && s >> 4 === (us > 0 ? 1 : 6) && !b[one + f]) go(one + f, DOUBLE); }
        for (const d of [-1, 1]) { const t = one + d; if (t & 0x88) continue; if (b[t] * us < 0) go(t, 0); else if (t === this.ep) go(t, EP); }
      } else { const far = p > N && p < K; for (const d of RAYS[p]) { let t = s + d; while (!(t & 0x88)) { const q = b[t] * us; if (q > 0) break; if (q < 0) { out.push(pack(s, t)); break; } if (!hot) out.push(pack(s, t)); if (!far) break; t += d; } }
        if (p === K && !hot) { const r = us > 0 ? this.rights : this.rights >> 2; if (r & 3 && !this.attacked(s, -us)) { if (r & 1 && !b[s + 1] && !b[s + 2] && !this.attacked(s + 1, -us)) out.push(pack(s, s + 2, 0, CASTLE)); if (r & 2 && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.attacked(s - 1, -us)) out.push(pack(s, s - 2, 0, CASTLE)); } } }
    }
    return out;
  }
  put(s, p) { const o = this.b[s]; if (o) { this.h1 ^= Z1[(o + 6) * 128 + s]; this.h2 ^= Z2[(o + 6) * 128 + s]; } if (p) { this.h1 ^= Z1[(p + 6) * 128 + s]; this.h2 ^= Z2[(p + 6) * 128 + s]; } this.b[s] = p; }
  make(m) { // answers false, and takes it back, if it leaves one's own king in check
    const f = from(m), t = to(m), k = kind(m), us = this.side, p = this.b[f], hit = k === EP ? t - 16 * us : t, took = this.b[hit];
    this.past.push([m, took, this.rights, this.ep, this.half, this.h1, this.h2]);
    this.h1 ^= C1[this.rights] ^ E1[this.ep + 1]; this.h2 ^= C2[this.rights] ^ E2[this.ep + 1];
    if (took) this.put(hit, 0); this.put(f, 0); this.put(t, promo(m) ? promo(m) * us : p);
    if (p === K * us) { this.king[us > 0 ? 0 : 1] = t; if (k === CASTLE) { const a = t > f ? f + 3 : f - 4, z = (f + t) / 2; this.put(z, this.b[a]); this.put(a, 0); } }
    this.rights &= KEEP[f] & KEEP[t]; this.ep = -1;
    if (k === DOUBLE) for (const d of [-1, 1]) if (!(t + d & 0x88) && this.b[t + d] === -P * us) this.ep = (f + t) / 2; // only when somebody is there to take
    this.half = took || p === P * us ? 0 : this.half + 1; if (us < 0) this.full++; this.side = -us;
    this.h1 ^= C1[this.rights] ^ E1[this.ep + 1] ^ S1; this.h2 ^= C2[this.rights] ^ E2[this.ep + 1] ^ S2;
    if (this.attacked(this.king[us > 0 ? 0 : 1], -us)) { this.undo(); return false; } return true;
  }
  undo() {
    const [m, took, rights, ep, half, h1, h2] = this.past.pop(), f = from(m), t = to(m), k = kind(m), us = -this.side, b = this.b;
    b[f] = promo(m) ? P * us : b[t]; b[t] = 0; if (took) b[k === EP ? t - 16 * us : t] = took;
    if (b[f] === K * us) { this.king[us > 0 ? 0 : 1] = f; if (k === CASTLE) { const a = t > f ? f + 3 : f - 4, z = (f + t) / 2; b[a] = b[z]; b[z] = 0; } }
    this.side = us; this.rights = rights; this.ep = ep; this.half = half; if (us < 0) this.full--; this.h1 = h1; this.h2 = h2; return m;
  }
  moves() { return this.pseudo().filter(m => this.make(m) && (this.undo(), true)); }
  repeats() { let n = 1; for (let i = this.past.length - 2, k = this.half; i >= 0 && k >= 2; i -= 2, k -= 2) if (this.past[i][5] === this.h1 && this.past[i][6] === this.h2) n++; return n; }
  bare() { // nobody left who could give mate
    let minor = 0, knights = 0; const tint = new Set(); for (let s = 0; s < 120; s++) if (!(s & 0x88)) { const p = Math.abs(this.b[s]); if (!p || p === K) continue; if (p !== N && p !== B) return false; minor++; if (p === N) knights++; else tint.add((s ^ s >> 4) & 1); }
    return minor < 2 || (!knights && tint.size === 1);
  }
  verdict() { // '' while the game goes on
    if (!this.moves().length) return this.check() ? 'mate' : 'stalemate'; if (this.bare()) return 'material'; if (this.half >= 100) return 'fifty'; return this.repeats() >= 3 ? 'threefold' : '';
  }
  san(m) { // as written on a score sheet, before the move is made
    const f = from(m), t = to(m), p = Math.abs(this.b[f]), took = this.b[t] || kind(m) === EP; let s;
    if (kind(m) === CASTLE) s = t > f ? 'O-O' : 'O-O-O'; else if (p === P) s = (took ? name(f)[0] + 'x' : '') + name(t) + (promo(m) ? '=' + LETTER[promo(m)] : '');
    else { const twins = this.moves().filter(o => to(o) === t && from(o) !== f && Math.abs(this.b[from(o)]) === p).map(from), n = name(f); s = LETTER[p] + (!twins.length ? '' : twins.every(q => (q & 7) !== (f & 7)) ? n[0] : twins.every(q => q >> 4 !== f >> 4) ? n[1] : n) + (took ? 'x' : '') + name(t); }
    this.make(m); if (this.check()) s += this.moves().length ? '+' : '#'; this.undo(); return s;
  }
}
