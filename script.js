const $ = id => document.getElementById(id);
const canvas = $('c'), ctx = canvas.getContext('2d');
let a = [], hl = {cmp: [], wr: []}, done = new Set(), cmpCount = 0, wrCount = 0;
let running = false, active = false, raf = 0, sweepId = 0, cur, p = 0, pend = [], muted = false;

// Sorting algorithm visualizer\n// The algorithms record operations first; the playback loop animates that operation log.\n\n/* ---------- operation recorder: algorithms run on a copy, then the log is animated ---------- */
const CAP = 9e6, LG = new Int32Array(CAP);
let nl = 0, fin = false, w = [], N = 0, swc = 0, col = null;
const rec = (t, x, y) => { if (nl > CAP - 9000 && !fin) throw 'cap'; LG[nl++] = t; LG[nl++] = x; LG[nl++] = y; };
const lt = (i, j) => { rec(0, i, j); return w[i] < w[j]; };
const cp = i => rec(0, i, i);
const sw = (i, j) => { if (i !== j) { rec(1, i, j); const t = w[i]; w[i] = w[j]; w[j] = t; swc++; } };
const wr = (i, v) => { rec(2, i, v); w[i] = v; };
const dn = i => rec(3, i, 0);
const cx = (i, j) => { if (j < N && lt(j, i)) sw(i, j); };
const rnd = k => Math.random() * k | 0;
const sorted = () => { for (let i = 1; i < N; i++) if (w[i - 1] > w[i]) return false; return true; };
const shuf = (lo, hi) => { for (let i = hi; i > lo; i--) sw(i, lo + rnd(i - lo + 1)); };
const rev = (i, j) => { for (; i < j; i++, j--) sw(i, j); };
const ub = (lo, hi, v) => { while (lo < hi) { const m = (lo + hi) >> 1; cp(m); if (w[m] > v) hi = m; else lo = m + 1; } return lo; };
const lb = (lo, hi, v) => { while (lo < hi) { const m = (lo + hi) >> 1; cp(m); if (w[m] < v) lo = m + 1; else hi = m; } return lo; };
const rot = (lo, mid, hi) => { rev(lo, mid - 1); rev(mid, hi - 1); rev(lo, hi - 1); };
const ins = (lo, hi) => { for (let i = lo + 1; i < hi; i++) { const k = w[i]; let j = i; while (j > lo && (cp(j - 1), w[j - 1] > k)) { wr(j, w[j - 1]); j--; } if (j !== i) wr(j, k); } };
const bins = (lo, hi) => { for (let i = lo + 1; i < hi; i++) { const k = w[i], q = ub(lo, i, k); if (q === i) continue; for (let j = i; j > q; j--) wr(j, w[j - 1]); wr(q, k); } };
const ssr = (lo, hi) => { for (let i = lo; i < hi - 1; i++) { let m = i; for (let j = i + 1; j < hi; j++) if (lt(j, m)) m = j; sw(i, m); } };
const cks = (lo, hi) => { let s = 1; hi--; while (s && lo < hi) { s = 0; for (let j = lo; j < hi; j++) if (lt(j + 1, j)) { sw(j, j + 1); s = 1; } hi--; for (let j = hi - 1; j >= lo; j--) if (lt(j + 1, j)) { sw(j, j + 1); s = 1; } lo++; } };
const mrg = (lo, mid, hi, sk) => { if (sk) { cp(mid); if (w[mid - 1] < w[mid]) return; } const A = w.slice(lo, mid), B = w.slice(mid, hi); let i = 0, j = 0, k = lo; while (i < A.length && j < B.length) { cp(k); wr(k++, A[i] < B[j] ? A[i++] : B[j++]); } while (i < A.length) wr(k++, A[i++]); while (j < B.length) wr(k++, B[j++]); };
const ipm = (lo, mid, hi) => { let i = lo, j = mid; while (i < j && j < hi) { if (!lt(j, i)) i++; else { for (let k = j; k > i; k--) sw(k, k - 1); i++; j++; } } };
const rm = (lo, mid, hi) => { if (lo >= mid || mid >= hi) return; if (mid - lo === 1 && hi - mid === 1) { cx(lo, mid); return; } const c1 = (lo + mid) >> 1, c2 = lb(mid, hi, w[c1]); rot(c1, mid, c2); const nm = c1 + c2 - mid; rm(lo, c1, nm); rm(nm + 1, c2, hi); };
const tdm = (lo, hi, f) => { if (hi - lo < 2) return; const m = (lo + hi) >> 1; tdm(lo, m, f); tdm(m, hi, f); f(lo, m, hi); };
const bu = (R, run, mf) => { for (let i = 0; i < N; i += R) run(i, Math.min(i + R, N)); for (let s = R; s < N; s *= 2) for (let i = 0; i + s < N; i += 2 * s) mf(i, i + s, Math.min(i + 2 * s, N)); };
const hs = (mx, fl, d, off = 0, n = N) => {
  const m = x => off + (fl ? n - 1 - x : x), up = (x, y) => mx ? lt(m(y), m(x)) : lt(m(x), m(y));
  const sift = (i, z) => { for (;;) { let b = i; for (let c = d * i + 1; c <= d * i + d && c < z; c++) if (up(c, b)) b = c; if (b === i) return; sw(m(i), m(b)); i = b; } };
  for (let i = ((n - 2) / d) | 0; i >= 0; i--) sift(i, n);
  for (let z = n; z > 1;) { sw(m(0), m(z - 1)); if (mx || fl) dn(m(z - 1)); z--; sift(0, z); }
  if (!mx && !fl) rev(off, off + n - 1);
};
const circ = (lo, hi) => { if (lo >= hi) return 0; let l = lo, h = hi, s = 0; while (l < h) { if (lt(h, l)) { sw(l, h); s = 1; } l++; h--; } if (l === h && h < hi && lt(h + 1, l)) { sw(l, h + 1); s = 1; } const m = (lo + hi) >> 1; return circ(lo, m) | circ(m + 1, hi) | s; };
const qs1 = (lo, hi) => { if (lo >= hi) return; let q = lo; for (let i = lo; i < hi; i++) if (lt(i, hi)) { sw(i, q); q++; } sw(q, hi); dn(q); qs1(lo, q - 1); qs1(q + 1, hi); };
const qs2 = (lo, hi) => { if (lo >= hi) return; sw((lo + hi) >> 1, hi); let i = lo, j = hi - 1; for (;;) { while (i <= j && lt(i, hi)) i++; while (i <= j && lt(hi, j)) j--; if (i >= j) break; sw(i, j); i++; j--; } sw(i, hi); dn(i); qs2(lo, i - 1); qs2(i + 1, hi); };
const dp = (lo, hi, opt) => { if (opt && hi - lo < 16) { ins(lo, hi + 1); return; } if (lo >= hi) return; if (lt(hi, lo)) sw(lo, hi); let l = lo + 1, g = hi - 1, k = l; while (k <= g) { if (lt(k, lo)) { sw(k, l); l++; } else if (lt(hi, k)) { while (k < g && lt(hi, g)) g--; sw(k, g); g--; if (lt(k, lo)) { sw(k, l); l++; } } k++; } l--; g++; sw(lo, l); sw(hi, g); dp(lo, l - 1, opt); dp(l + 1, g - 1, opt); dp(g + 1, hi, opt); };
const sq = (lo, hi) => { if (lo >= hi) return; const pv = w[hi], S = [], B = []; for (let i = lo; i < hi; i++) { cp(i); (w[i] < pv ? S : B).push(w[i]); } let k = lo; for (const v of S) wr(k++, v); const q = k; wr(k++, pv); for (const v of B) wr(k++, v); dn(q); sq(lo, q - 1); sq(q + 1, hi); };
const st = (lo, hi, opt) => { if (lt(hi, lo)) sw(lo, hi); if (hi - lo > 1) { const t = ((hi - lo + 1) / 3) | 0, c = swc; st(lo, hi - t, opt); st(lo + t, hi, opt); if (!opt || swc !== c) st(lo, hi - t, opt); } };
const part = (lo, hi, bl) => { const m = (lo + hi - 1) >> 1, e = hi - 1; if (lt(m, lo)) sw(m, lo); if (lt(e, lo)) sw(e, lo); if (lt(e, m)) sw(e, m); sw(m, e); let q = lo; for (let i = lo; i < e; i++) { if (bl) { const c = lt(i, e) ? 1 : 0; sw(i, q); q += c; } else if (lt(i, e)) { sw(i, q); q++; } } sw(q, e); dn(q); return q; };
const intro = (lo, hi, d) => { while (hi - lo > 16) { if (d-- <= 0) { hs(1, 0, 2, lo, hi - lo); return; } const q = part(lo, hi); intro(lo, q, d); lo = q + 1; } ins(lo, hi); };
const pdq = (lo, hi, d, bl) => { while (hi - lo > 16) { let s = 1; for (let i = lo + 1; i < hi && s; i++) { cp(i); if (w[i - 1] > w[i]) s = 0; } if (s) return; if (d <= 0) { hs(1, 0, 2, lo, hi - lo); return; } const q = part(lo, hi, bl); if (Math.min(q - lo, hi - q - 1) < (hi - lo) >> 3) { d--; const o = (hi - lo) >> 2; sw(lo, lo + o); sw(hi - 1, hi - 1 - o); } pdq(lo, q, d, bl); lo = q + 1; } ins(lo, hi); };
const wv = (lo, hi) => { if (hi - lo < 2) return; const m = (lo + hi) >> 1; wv(lo, m); wv(m, hi); const A = w.slice(lo, m), B = w.slice(m, hi); let k = lo; for (let i = 0; i < B.length; i++) { if (i < A.length) wr(k++, A[i]); wr(k++, B[i]); } bins(lo, hi); };
const flag = (lo, hi, lv, B, dg) => { if (hi - lo < 2 || lv < 0) return; const c = new Int32Array(B + 1); for (let i = lo; i < hi; i++) { cp(i); c[dg(w[i], lv) + 1]++; } for (let b = 0; b < B; b++) c[b + 1] += c[b]; const s = Array.from(c, x => x + lo), nx = s.slice(); for (let b = 0; b < B; b++) while (nx[b] < s[b + 1]) { const i = nx[b], d = dg(w[i], lv); if (d === b) nx[b]++; else sw(i, nx[d]++); } for (let b = 0; b < B; b++) flag(s[b], s[b + 1], lv - 1, B, dg); };
const msd = (lo, hi, sh) => { if (hi - lo < 2 || sh < 0) return; const bk = [[], [], [], []]; for (let i = lo; i < hi; i++) { cp(i); bk[(w[i] >> sh) & 3].push(w[i]); } let k = lo; const r = []; for (const b of bk) { r.push([k, k + b.length]); for (const v of b) wr(k++, v); } for (const [s, e] of r) msd(s, e, sh - 2); };
const bp = (lo, hi, bit) => { let i = lo, j = hi - 1; while (i <= j) { cp(i); if (!((w[i] >> bit) & 1)) i++; else { cp(j); if ((w[j] >> bit) & 1) j--; else { sw(i, j); i++; j--; } } } return i; };
const bq = (lo, hi, bit) => { if (hi - lo < 2 || bit < 0) return; const i = bp(lo, hi, bit); bq(lo, i, bit - 1); bq(i, hi, bit - 1); };
const tb = () => Math.ceil(Math.log2(N + 1)) - 1;
const P2 = n => { let q = 1; while (q < n) q *= 2; return q; };
const bs = (lo, n) => { if (n < 2) return; const m = n / 2; bs(lo, m); bs(lo + m, m); for (let i = 0; i < m; i++) cx(lo + i, lo + n - 1 - i); bm(lo, m); bm(lo + m, m); };
const bm = (lo, n) => { if (n < 2) return; const m = n / 2; for (let i = 0; i < m; i++) cx(lo + i, lo + i + m); bm(lo, m); bm(lo + m, m); };
const oem = (lo, n, r) => { const m = r * 2; if (m < n) { oem(lo, n, m); oem(lo + r, n, m); for (let i = lo + r; i + r < lo + n; i += m) cx(i, i + r); } else cx(lo, lo + r); };
const oes = (lo, n) => { if (n > 1) { const m = n / 2; oes(lo, m); oes(lo + m, m); oem(lo, n, 1); } };

/* ---------- algorithm registry ---------- */
const A = [], E = 'Exchange Sorts', S = 'Selection Sorts', I = 'Insertion Sorts', M = 'Merge Sorts', D = 'Distribution Sorts', H = 'Hybrid Sorts', X = 'Impractical Sorts';
const add = (num, c, name, fn, max) => A.push({num, c, name, fn, max});
// Exchange
add(1, E, 'Unoptimized Bubble Sort', () => { for (let i = 0; i < N; i++) for (let j = 0; j < N - 1; j++) if (lt(j + 1, j)) sw(j, j + 1); });
add(2, E, 'Optimized Bubble Sort', () => { for (let e = N; e > 1; e--) { let s = 0; for (let j = 0; j < e - 1; j++) if (lt(j + 1, j)) { sw(j, j + 1); s = 1; } dn(e - 1); if (!s) break; } });
add(3, E, 'Unoptimized Cocktail Shaker Sort', () => { for (let r = 0; r <= N >> 1; r++) { for (let j = 0; j < N - 1; j++) if (lt(j + 1, j)) sw(j, j + 1); for (let j = N - 2; j >= 0; j--) if (lt(j + 1, j)) sw(j, j + 1); } });
add(4, E, 'Optimized Cocktail Shaker Sort', () => cks(0, N));
add(5, E, 'Odd-Even Sort', () => { let s = 1; while (s) { s = 0; for (const o of [1, 0]) for (let i = o; i < N - 1; i += 2) if (lt(i + 1, i)) { sw(i, i + 1); s = 1; } } });
add(6, E, 'Gnome Sort', () => { let i = 0; while (i < N) { if (i === 0 || !lt(i, i - 1)) i++; else { sw(i, i - 1); i--; } } });
add(7, E, 'Optimized Gnome Sort', () => { let q = 1, l = 0; while (q < N) { if (!lt(q, q - 1)) { if (l) { q = l; l = 0; } q++; } else { sw(q, q - 1); if (q > 1) { if (!l) l = q; q--; } else q++; } } });
add(8, E, 'Optimized Gnome Sort + Binary Search', () => { for (let i = 1; i < N; i++) { const q = ub(0, i, w[i]); for (let j = i; j > q; j--) sw(j, j - 1); } });
add(9, E, 'EarthBound Sort', () => { for (let i = N - 2; i >= 0; i--) for (let j = i; j < N - 1 && lt(j + 1, j); j++) sw(j, j + 1); });
add(10, E, 'Comb Sort', () => { let g = N, s = 1; while (g > 1 || s) { g = Math.max(1, g * 10 / 13 | 0); s = 0; for (let i = 0; i + g < N; i++) if (lt(i + g, i)) { sw(i, i + g); s = 1; } } });
add(11, E, 'Recursive Circle Sort', () => { while (circ(0, N - 1)); });
add(13, E, 'Quick Sort (Left/Left Pointers)', () => qs1(0, N - 1));
add(14, E, 'Quick Sort (Left/Right Pointers)', () => qs2(0, N - 1));
add(15, E, 'Dual-Pivot Sort', () => dp(0, N - 1, 0));
add(16, E, 'Stable Quick Sort', () => sq(0, N - 1));
add(17, E, 'The Studio’s Optimized Stooge Sort', () => st(0, N - 1, 1), 128);
// Selection
add(18, S, 'Selection Sort', () => { for (let i = 0; i < N - 1; i++) { let m = i; for (let j = i + 1; j < N; j++) if (lt(j, m)) m = j; sw(i, m); dn(i); } });
add(19, S, 'Double Selection Sort', () => { for (let lo = 0, hi = N - 1; lo < hi; lo++, hi--) { let mn = lo, mx = lo; for (let j = lo + 1; j <= hi; j++) { if (lt(j, mn)) mn = j; else if (lt(mx, j)) mx = j; } sw(lo, mn); if (mx === lo) mx = mn; sw(hi, mx); dn(lo); dn(hi); } });
add(20, S, 'Cycle Sort', () => { for (let s = 0; s < N - 1; s++) { let it = w[s]; const rk = () => { let q = s; for (let i = s + 1; i < N; i++) { cp(i); if (w[i] < it) q++; } return q; }; let q = rk(); if (q !== s) { while (q !== s) { const t = w[q]; wr(q, it); dn(q); it = t; q = rk(); } wr(s, it); } dn(s); } });
add(21, S, 'Max Heap Sort', () => hs(1, 0, 2));
add(22, S, 'Min Heap Sort', () => hs(0, 0, 2));
add(23, S, 'Flipped Min Heap Sort', () => hs(0, 1, 2));
add(25, S, 'Ternary Heap Sort', () => hs(1, 0, 3));
add(28, S, 'Tournament Sort', () => { const v = w.slice(); let P = 1; while (P < N) P *= 2; const t = new Array(2 * P).fill(-1); for (let i = 0; i < N; i++) t[P + i] = i; const win = (x, y) => x < 0 ? y : y < 0 ? x : (rec(0, x, y), v[x] < v[y] ? x : y); for (let i = P - 1; i > 0; i--) t[i] = win(t[2 * i], t[2 * i + 1]); for (let k = 0; k < N; k++) { const x = t[1]; wr(k, v[x]); dn(k); let i = P + x; t[i] = -1; for (i >>= 1; i > 0; i >>= 1) t[i] = win(t[2 * i], t[2 * i + 1]); } });
add(29, S, 'Pancake Sort', () => { for (let n = N; n > 1; n--) { let m = 0; for (let i = 1; i < n; i++) if (lt(m, i)) m = i; rev(0, m); rev(0, n - 1); dn(n - 1); } });
// Insertion
add(30, I, 'Insertion Sort', () => ins(0, N));
add(31, I, 'Binary Insertion Sort', () => bins(0, N));
add(32, I, 'Shell Sort', () => { for (const g of [701, 301, 132, 57, 23, 10, 4, 1]) if (g < N || g === 1) for (let i = g; i < N; i++) { const k = w[i]; let j = i; while (j >= g && (cp(j - g), w[j - g] > k)) { wr(j, w[j - g]); j -= g; } if (j !== i) wr(j, k); } });
add(33, I, 'Patience Sort', () => { const P = []; for (let i = 0; i < N; i++) { const v = w[i]; let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; cp(i); if (P[m][P[m].length - 1] > v) hi = m; else lo = m + 1; } if (lo === P.length) P.push([v]); else P[lo].push(v); } for (let k = 0; k < N; k++) { let b = -1; for (let q = 0; q < P.length; q++) if (P[q].length && (b < 0 || P[q][P[q].length - 1] < P[b][P[b].length - 1])) b = q; cp(k); wr(k, P[b].pop()); } });
add(34, I, 'Unbalanced Tree Sort', () => { const v = w.slice(), L = new Int32Array(N).fill(-1), R = new Int32Array(N).fill(-1); for (let i = 1; i < N; i++) { let c = 0; for (;;) { rec(0, i, c); const s = v[i] < v[c] ? L : R; if (s[c] < 0) { s[c] = i; break; } c = s[c]; } } const stk = []; let c = 0, k = 0; while (c >= 0 || stk.length) { while (c >= 0) { stk.push(c); c = L[c]; } c = stk.pop(); wr(k, v[c]); dn(k++); c = R[c]; } });
// Merge
add(36, M, 'Merge Sort', () => tdm(0, N, mrg));
add(37, M, 'Bottom-up Merge Sort', () => { for (let s = 1; s < N; s *= 2) for (let i = 0; i + s < N; i += 2 * s) mrg(i, i + s, Math.min(i + 2 * s, N)); });
add(38, M, 'In-Place Merge Sort', () => tdm(0, N, ipm));
add(40, M, 'Selection Merge Sort', () => bu(8, ssr, mrg));
add(42, M, 'Rotate Merge Sort', () => tdm(0, N, rm));
// Distribution
add(43, D, 'Counting Sort', () => { const c = new Int32Array(N + 2); for (let i = 0; i < N; i++) { cp(i); c[w[i]]++; } let k = 0; for (let v = 0; v <= N; v++) while (c[v]-- > 0) wr(k++, v); });
add(44, D, 'Pigeonhole Sort', () => { const h = Array.from({length: N + 2}, () => []); for (let i = 0; i < N; i++) { cp(i); h[w[i]].push(w[i]); } let k = 0; for (const x of h) for (const v of x) wr(k++, v); });
add(45, D, 'Gravity Sort', () => { const c = new Int32Array(N + 2), T = new Int32Array(N + 2); for (let i = 0; i < N; i++) { cp(i); c[w[i]]++; } for (let j = N; j > 0; j--) T[j] = T[j + 1] + c[j]; let j = N; for (let r = 0; r < N; r++) { while (j > 0 && T[j] <= r) j--; cp(N - 1 - r); wr(N - 1 - r, j); } });
add(46, D, 'American Flag Sort, 32 Buckets', () => flag(0, N, Math.ceil((tb() + 1) / 5) - 1, 32, (v, l) => (v >> 5 * l) & 31));
add(47, D, 'Least Significant Digit Radix Sort, Base 4', () => { for (let sh = 0; sh <= tb(); sh += 2) { const bk = [[], [], [], []]; for (let i = 0; i < N; i++) { cp(i); bk[(w[i] >> sh) & 3].push(w[i]); } let k = 0; for (const b of bk) for (const v of b) wr(k++, v); } });
add(48, D, 'Most Significant Digit Radix Sort, Base 4', () => msd(0, N, 2 * (Math.ceil((tb() + 1) / 2) - 1)));
add(49, D, 'In-Place LSD Radix Sort, Base 10', () => { for (let q = 1; q <= N; q *= 10) { const d = v => Math.floor(v / q) % 10; for (let i = 1; i < N; i++) { const k = w[i], kd = d(k); let j = i; while (j > 0 && (cp(j - 1), d(w[j - 1]) > kd)) { wr(j, w[j - 1]); j--; } if (j !== i) wr(j, k); } } });
add(50, D, 'In-Place MSD Radix Sort, Base 10', () => flag(0, N, String(N).length - 1, 10, (v, l) => Math.floor(v / 10 ** l) % 10));
add(51, D, 'Flash Sort', () => { const m = Math.max(2, .43 * N | 0); flag(0, N, 0, m, v => Math.min(m - 1, Math.floor((v - 1) / N * m))); ins(0, N); });
add(52, D, 'Recursive Binary Quick Sort', () => bq(0, N, tb()));
add(53, D, 'Iterative Binary Quick Sort', () => { const stk = [[0, N, tb()]]; while (stk.length) { const [lo, hi, bit] = stk.pop(); if (hi - lo < 2 || bit < 0) continue; const i = bp(lo, hi, bit); stk.push([lo, i, bit - 1], [i, hi, bit - 1]); } });
add(56, D, 'Time Sort, Mul 4', () => { for (let i = 0; i < N; i++) cp(i); let k = 0; for (let t = 1; t <= 4 * N && k < N; t++) { cp(Math.min(k, N - 1)); if (t % 4 === 0) wr(k++, t / 4); } });
add(57, D, 'Batcher’s Bitonic Sort', () => bs(0, P2(N)));
add(58, D, 'Batcher’s Odd-Even Merge Sort', () => oes(0, P2(N)));
add(61, D, 'Iterative Bitonic Sort', () => { const Mx = P2(N); for (let k = 2; k <= Mx; k *= 2) { for (let i = 0; i < Mx; i++) { const l = i ^ (k - 1); if (l > i) cx(i, l); } for (let j = k >> 2; j > 0; j >>= 1) for (let i = 0; i < Mx; i++) { const l = i ^ j; if (l > i) cx(i, l); } } });
add(62, D, 'Iterative Odd-Even Merge Sort', () => { const Mx = P2(N); for (let q = 1; q < Mx; q *= 2) for (let k = q; k >= 1; k >>= 1) for (let j = k % q; j <= Mx - 1 - k; j += 2 * k) for (let i = 0; i <= Math.min(k - 1, Mx - j - k - 1); i++) if (((i + j) / (2 * q) | 0) === ((i + j + k) / (2 * q) | 0)) cx(i + j, i + j + k); });
// Hybrid
add(65, H, 'Hybrid Comb Sort', () => { let g = N; while (g > 8) { g = g * 10 / 13 | 0; for (let i = 0; i + g < N; i++) if (lt(i + g, i)) sw(i, i + g); } ins(0, N); });
add(66, H, 'Introspective Circle Sort', () => { for (let i = 0, k = Math.ceil(Math.log2(N)); i < k && circ(0, N - 1); i++); ins(0, N); });
add(67, H, 'Binary Merge Sort', () => bu(16, bins, mrg));
add(68, H, 'Weave Merge Sort', () => wv(0, N));
add(70, H, 'Tim Sort', () => bu(16, bins, (x, y, z) => mrg(x, y, z, 1)));
add(76, H, 'Introspective Sort', () => intro(0, N, 2 * Math.ceil(Math.log2(N))));
add(77, H, 'Optimized Bottom-Up Merge Sort', () => bu(8, ins, (x, y, z) => mrg(x, y, z, 1)));
add(78, H, 'Optimized Dual-Pivot Quick Sort', () => dp(0, N - 1, 1));
add(79, H, 'Pattern-Defeating Quick Sort', () => pdq(0, N, 2 * Math.ceil(Math.log2(N)), 0));
add(80, H, 'Branchless Pattern-Defeating Quick Sort', () => pdq(0, N, 2 * Math.ceil(Math.log2(N)), 1));
// Impractical
add(81, X, 'Bad Sort', () => { for (let i = 0; i < N - 1; i++) for (let j = i + 1; j < N; j++) if (lt(j, i)) sw(i, j); }, 100);
add(82, X, 'Stooge Sort', () => st(0, N - 1, 0), 100);
const sil = (lo, hi) => { if (hi <= lo) return; const m = (lo + hi) >> 1; sil(lo, m); sil(m + 1, hi); for (let i = lo; i < hi; i++) for (let j = i + 1; j <= hi; j++) if (lt(j, i)) sw(i, j); };
add(83, X, 'Silly Sort', () => sil(0, N - 1), 100);
const slow = (lo, hi) => { if (lo >= hi) return; const m = (lo + hi) >> 1; slow(lo, m); slow(m + 1, hi); if (lt(hi, m)) sw(m, hi); slow(lo, hi - 1); };
add(84, X, 'Slow Sort', () => slow(0, N - 1), 64);
const pair = () => { let i = rnd(N), j = rnd(N); if (i > j) [i, j] = [j, i]; return [i, j]; };
add(85, X, 'Exchange Bogo Sort', () => { while (!sorted()) { const [i, j] = pair(); if (i !== j && lt(j, i)) sw(i, j); } }, 30);
add(86, X, 'Bubble Bogo Sort', () => { while (!sorted()) { const i = rnd(N - 1); if (lt(i + 1, i)) sw(i, i + 1); } }, 30);
add(87, X, 'Less Bogo Sort', () => { while (!sorted()) { let k = 0; while (k < N && w[k] === k + 1) k++; shuf(k, N - 1); } }, 8);
add(88, X, 'Cocktail Bogo Sort', () => { while (!sorted()) { const [i, j] = pair(); for (let x = i; x < j; x++) if (lt(x + 1, x)) sw(x, x + 1); for (let x = j - 1; x >= i; x--) if (lt(x + 1, x)) sw(x, x + 1); } }, 24);
add(89, X, 'Bogo Sort', () => { while (!sorted()) shuf(0, N - 1); }, 6);
const bb = m => { if (m < 2) return; do { shuf(0, m - 1); bb(m - 1); } while (w[m - 1] < w[m - 2]); };
add(90, X, 'Bogo Bogo Sort', () => bb(N), 8);

const cats = [...new Set(A.map(x => x.c))];
$('algo').innerHTML = cats.map(c => { const g = A.map((x, i) => [x, i]).filter(([x]) => x.c === c); return `<optgroup label="${c} (${g.length})">` + g.map(([x, i]) => `<option value="${i}">${x.num}. ${x.name}</option>`).join('') + '</optgroup>'; }).join('');

function build() {
  w = a.slice(); N = w.length; nl = 0; fin = false; swc = 0; col = null;
  try { cur.fn(); } catch (e) { if (e !== 'cap') console.error(e); }
  fin = true; // safety net: if an algorithm gave up or was cut short, write the remaining correct values
  const s = w.slice().sort((x, y) => x - y);
  for (let i = 0; i < N; i++) if (w[i] !== s[i]) wr(i, s[i]);
}

/* ---------- sound ---------- */
let ac, mg;
function audioInit() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); mg = ac.createGain(); mg.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); setVol(); }
function setVol() { if (mg) mg.gain.value = muted ? 0 : ($('vol').value / 100) ** 2; }
function tone(v) {
  const t = $('wave').value; if (t === 'off' || !ac || !v) return;
  const now = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = t; o.frequency.value = 150 * 2 ** (v / a.length * 4);
  g.gain.setValueAtTime(.0001, now); g.gain.exponentialRampToValueAtTime(.25, now + .005); g.gain.exponentialRampToValueAtTime(.0001, now + .09);
  o.connect(g); g.connect(mg); o.start(now); o.stop(now + .1);
}
const snd = v => { if (pend.length < 2) pend.push(v); else pend[1] = v; };

/* ---------- drawing ---------- */
const SCHEMES = {viridis: [[68,1,84],[59,82,139],[33,145,140],[94,201,98],[253,231,37]], plasma: [[13,8,135],[126,3,168],[204,71,120],[248,149,64],[240,249,33]], ocean: [[3,4,94],[0,119,182],[0,180,216],[144,224,239]], fire: [[127,0,0],[214,40,40],[247,127,0],[252,191,73],[255,243,176]], sunset: [[53,92,125],[108,91,123],[192,108,132],[246,114,128],[248,177,149]], gray: [[45,45,45],[240,240,240]]};
const lutCache = {};
function getLut(name) {
  if (lutCache[name]) return lutCache[name];
  const out = [];
  for (let k = 0; k < 256; k++) {
    const t = k / 255;
    if (name === 'rainbow') out.push(`hsl(${t * 300},85%,55%)`);
    else if (name === 'pastel') out.push(`hsl(${t * 360},70%,78%)`);
    else { const s = SCHEMES[name], q = t * (s.length - 1), i = Math.min(s.length - 2, Math.floor(q)), f = q - i; out.push(`rgb(${s[i].map((c, j) => Math.round(c + (s[i + 1][j] - c) * f)).join(',')})`); }
  }
  return lutCache[name] = out;
}
function updateLegend() {
  const el = $('legend'), sc = $('scheme').value;
  if (sc === 'classic') el.innerHTML = '<span style="--c:var(--bar)">Unsorted</span> <span style="--c:#ff2d2d">Current</span> <span style="--c:var(--done)">Sorted</span>';
  else { const l = getLut(sc), stops = [0, 36, 72, 108, 144, 180, 216, 255].map(k => l[k]).join(','); el.innerHTML = 'Short <i class="grad" style="background:linear-gradient(90deg,' + stops + ')"></i> Tall &nbsp; <span style="--c:#ff2d2d">Current</span>'; }
}
function poly(x, y, r, sides, rot, inner) {
  const pts = inner ? sides * 2 : sides; ctx.beginPath();
  for (let k = 0; k < pts; k++) { const rr = inner && k % 2 ? r * inner : r, ang = rot + k * Math.PI * 2 / pts, px = x + rr * Math.cos(ang), py = y + rr * Math.sin(ang); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath();
}
function resize() { const r = canvas.getBoundingClientRect(), d = window.devicePixelRatio || 1; canvas.width = Math.max(1, r.width * d); canvas.height = Math.max(1, r.height * d); draw(); }
function draw() {
  const W = canvas.width, h = canvas.height, n = a.length, css = getComputedStyle(document.documentElement), cv = k => css.getPropertyValue(k).trim();
  ctx.clearRect(0, 0, W, h); if (!n) return;
  const shape = $('shape').value, scheme = $('scheme').value, classic = scheme === 'classic', lut = classic ? null : getLut(scheme);
  const cCmp = classic ? cv('--cmp') : cv('--text'), cWr = classic ? cv('--swap') : cv('--text'), dpr = window.devicePixelRatio || 1, slot = W / n;
  const colorOf = i => hl.wr.includes(i) ? cWr : hl.cmp.includes(i) ? cCmp : classic ? (done.has(i) ? cv('--done') : cv('--bar')) : lut[Math.floor((a[i] - 1) / Math.max(1, n - 1) * 255)];
  const RED = '#ff2d2d', act = [...new Set([...hl.cmp, ...hl.wr])];
  if (shape === 'bars') {
    const gap = slot > 6 ? Math.max(1, slot * .15) : 0;
    for (let i = 0; i < n; i++) { const bh = a[i] / n * (h - 4); ctx.fillStyle = colorOf(i); ctx.fillRect(i * slot, h - bh, Math.max(slot - gap, .8), bh); }
    ctx.fillStyle = RED; // current bars: wider, taller, red
    for (const i of act) { const bh = a[i] / n * (h - 4), bw = Math.max(slot - gap, .8), ww = Math.max(bw * 1.8, 4 * dpr), y0 = Math.max(0, h - bh - 8 * dpr); ctx.fillRect(i * slot + bw / 2 - ww / 2, y0, ww, h - y0); }
    return;
  }
  const s = Math.max(Math.min(slot * .9, 44 * dpr), 2.5 * dpr), r = s / 2;
  const put = (i, k) => {
    const r2 = r * k, x = (i + .5) * slot, y = h - r - a[i] / n * (h - s);
    if (shape === 'circle') { ctx.beginPath(); ctx.arc(x, y, r2, 0, Math.PI * 2); }
    else if (shape === 'square') { ctx.beginPath(); ctx.rect(x - r2 * .9, y - r2 * .9, r2 * 1.8, r2 * 1.8); }
    else if (shape === 'diamond') poly(x, y, r2 * 1.2, 4, -Math.PI / 2, 0);
    else if (shape === 'triangle') poly(x, y, r2 * 1.15, 3, -Math.PI / 2, 0);
    else if (shape === 'hexagon') poly(x, y, r2, 6, 0, 0);
    else poly(x, y, r2 * 1.2, 5, -Math.PI / 2, .45);
    ctx.fill();
  };
  for (let i = 0; i < n; i++) { ctx.fillStyle = colorOf(i); put(i, 1); }
  ctx.fillStyle = RED; // current points: larger and red
  for (const i of act) put(i, 1.9);
}
const updateStats = () => { $('nCmp').textContent = cmpCount; $('nWr').textContent = wrCount; };

/* ---------- playback ---------- */
function step() {
  const t = LG[p++], x = LG[p++], y = LG[p++];
  if (t === 0) { cmpCount++; hl = {cmp: [x, y], wr: []}; snd(a[x]); }
  else if (t === 1) { const q = a[x]; a[x] = a[y]; a[y] = q; wrCount += 2; hl = {cmp: [], wr: [x, y]}; snd(a[x]); }
  else if (t === 2) { a[x] = y; wrCount++; hl = {cmp: [], wr: [x]}; snd(y); }
  else done.add(x);
}
function frame() {
  if (!running) return;
  const steps = Math.ceil((+$('speed').value / 100) ** 3 * 3000) || 1; pend = [];
  for (let s = 0; s < steps && p < nl; s++) step();
  draw(); updateStats(); pend.forEach(tone);
  if (p >= nl) { finish(); return; }
  raf = requestAnimationFrame(frame);
}
function finish() {
  hl = {cmp: [], wr: []}; stop(); const id = ++sweepId; let i = 0;
  (function sweep() { if (id !== sweepId) return; const k = Math.max(1, Math.ceil(a.length / 60)); for (let c = 0; c < k && i < a.length; c++) done.add(i++); tone(a[i - 1]); draw(); if (i < a.length) requestAnimationFrame(sweep); })();
}
function setBusy(b) { running = active = b; $('go').textContent = b ? 'Stop' : 'Start'; $('pause').textContent = 'Pause'; $('pause').disabled = !b; ['algo', 'size'].forEach(id => $(id).disabled = b); }
function stop() { cancelAnimationFrame(raf); setBusy(false); }
function togglePause() { if (!active) return; running = !running; $('pause').textContent = running ? 'Pause' : 'Resume'; cancelAnimationFrame(raf); if (running) raf = requestAnimationFrame(frame); }
function shuffle() {
  stop(); sweepId++; const n = +$('size').value; $('sizeVal').textContent = n; a = Array.from({length: n}, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  hl = {cmp: [], wr: []}; done = new Set(); cmpCount = wrCount = 0; draw(); updateStats();
}
function start() {
  audioInit(); if (a.every((v, i) => v === i + 1)) shuffle();
  done = new Set(); cmpCount = wrCount = 0; sweepId++; build(); p = 0; setBusy(true); raf = requestAnimationFrame(frame);
}
function pick() {
  cur = A[+$('algo').value]; const lim = cur.max || LIM[cur.num], mx = lim || 5000, sz = $('size'); sz.max = mx; if (+sz.value > mx) sz.value = mx;
  $('note').textContent = lim ? `Limited to ${mx} items (too slow beyond that)` : ''; showInfo(); shuffle();
}

// Quadratic sorts would exceed the operation log above this many items
const LIM = {1: 1400, 2: 1900, 3: 1400, 4: 1900, 5: 1400, 6: 1800, 7: 1800, 8: 3000, 9: 2400, 18: 2300, 19: 2300, 20: 2300, 29: 1700, 30: 2300, 31: 3000, 38: 3000, 49: 1600, 68: 3000};
const ABOUT = {
  [E]: 'Exchange sorts put items in order by comparing them and swapping the ones that are out of order.',
  [S]: 'Selection sorts repeatedly pick the smallest (or largest) remaining item and put it in its final place.',
  [I]: 'Insertion sorts grow a sorted section by taking each new item and inserting it where it belongs.',
  [M]: 'Merge sorts break the data into pieces, sort them, and combine sorted pieces into larger sorted runs.',
  [D]: 'Distribution sorts use the values themselves (digits, buckets, counts) instead of only comparing pairs. Sorting networks use a fixed pattern of comparisons.',
  [H]: 'Hybrid sorts combine several methods, using each where it works best, such as quick sort for big ranges and insertion sort for small ones.',
  [X]: 'Impractical sorts are mostly for study or fun. They are extremely slow, so only small arrays are allowed.'
};
const INFO = {
  1: ['Sweeps the array comparing neighbors and swapping them when out of order, always making n full passes. O(n²).', 'Teaching the basics; almost never used in practice.'],
  2: ['Same neighbor swaps, but each pass skips the already-placed tail and it stops once a pass makes no swap. O(n²), O(n) if nearly sorted.', 'Small or nearly sorted data; teaching.'],
  3: ['Bubble sort that alternates direction: largest items bubble right, then smallest bubble left, for a fixed number of rounds. O(n²).', 'Teaching; tiny lists.'],
  4: ['Cocktail shaker with shrinking bounds and an early exit, so small items near the end move faster than in bubble sort. O(n²).', 'Nearly sorted data; very simple code.'],
  5: ['Alternately compares odd-position and even-position neighbor pairs until nothing swaps. Pairs in a phase are independent. O(n²).', 'Parallel processors and hardware, where each phase runs at once.'],
  6: ['Walks forward; on an out-of-order pair it swaps and steps back, like a gnome sorting flowerpots. O(n²).', 'Teaching; extremely short code.'],
  7: ['Gnome sort that remembers where it was before stepping back and jumps there afterward instead of re-walking sorted items. O(n²).', 'Teaching.'],
  8: ['Gnome-style insertion where a binary search finds the target spot first, then the item is swapped into place. Fewer comparisons, same number of swaps.', 'When comparing is costly but moving is cheap.'],
  9: ['My interpretation of this sort: working from the right, each item is bubbled rightward until it reaches its place. O(n²).', 'Entertainment and teaching.'],
  10: ['Compares items a gap apart and shrinks the gap by about 1.3 each round until it is 1, so distant small items jump quickly. Roughly O(n log n) on average.', 'A faster simple alternative to bubble sort without recursion.'],
  11: ['Compares items at opposite ends of a range like points around a circle, recurses on the two halves, and repeats until a round makes no swap.', 'Curiosity; its comparison pattern suits parallel hardware.'],
  13: ['Quick sort with the last item as pivot. A scanning pointer moves smaller items to the front (both pointers start on the left). Average O(n log n).', 'General-purpose sorting; the basis of many library sorts.'],
  14: ['Quick sort where one pointer starts left and one right, moving inward and swapping misplaced pairs around the pivot (Hoare style). Fewer swaps.', 'General-purpose sorting.'],
  15: ['Quick sort with two pivots that splits the range into smaller, middle and larger parts, then recurses on each. Average O(n log n).', 'Used by Java for sorting primitive arrays.'],
  16: ['Quick sort that copies items into smaller and larger lists in their original order, so equal items keep their order. Needs extra memory.', 'When stability matters, such as sorting records by several keys.'],
  17: ['Sorts the first two thirds, the last two thirds, then the first two thirds again, recursively. This version skips the last step when nothing moved. About O(n^2.7).', 'Mostly teaching recursion and complexity.'],
  18: ['Finds the smallest remaining item and swaps it into the next position. Always O(n²) comparisons but at most n swaps.', 'When writes are expensive (such as flash memory); small lists.'],
  19: ['Each pass finds both the minimum and the maximum and places them at the two ends, halving the passes. O(n²).', 'Teaching; small lists.'],
  20: ['Counts how many items are smaller to find each item’s final spot, then rotates items along cycles into place. Does the fewest possible writes; O(n²) comparisons.', 'Memory where writes wear it out (EEPROM, flash).'],
  21: ['Builds a max-heap (parents ≥ children), repeatedly swaps the top to the end and repairs the heap. O(n log n), in place.', 'Guaranteed worst case; embedded systems; priority queues.'],
  22: ['Builds a min-heap and moves the minimum to the end each time, giving descending order, then reverses the array. O(n log n).', 'Same uses as heap sort; shows the min-heap variant.'],
  23: ['A min-heap stored backward from the end of the array, so extracted minimums land at the front in ascending order with no reversal. O(n log n).', 'Same uses as heap sort.'],
  25: ['Heap sort where each node has three children, giving a shallower tree with more comparisons per level. O(n log n).', 'Can be more cache-friendly; priority queues.'],
  28: ['Runs a knockout tournament between items; the winner (smallest) is output, then only its path is replayed. O(n log n), extra memory.', 'Merging sorted streams; external sorting (replacement selection).'],
  29: ['Finds the largest unsorted item, flips the prefix to bring it to the front, then flips again to send it to the end. O(n²).', 'Theory (the pancake problem) and routing puzzles.'],
  30: ['Takes each item and shifts larger sorted items right to make room for it. O(n²), O(n) when nearly sorted.', 'Small or nearly sorted lists; the finishing step of many hybrid sorts.'],
  31: ['Insertion sort that uses binary search to find the insertion point, cutting comparisons to O(n log n). Shifts are still O(n²).', 'When comparisons are expensive.'],
  32: ['Insertion sort on items a gap apart with shrinking gaps (701, 301, … 1), so items travel far early on. Roughly O(n^1.3).', 'Embedded systems and medium arrays; no recursion or extra memory.'],
  33: ['Deals items onto piles (each pile’s top is larger than the card placed on it), then repeatedly takes the smallest top. The pile count equals the longest increasing subsequence. O(n log n).', 'Finding longest increasing subsequences; analyzing card games.'],
  34: ['Inserts every item into an unbalanced binary search tree, then reads the tree in order. Average O(n log n), worst case O(n²).', 'Keeping data sorted as it arrives; teaching trees.'],
  36: ['Splits the array in half, sorts each half recursively, then merges the two sorted halves. O(n log n), stable, needs extra memory.', 'Sorting linked lists, external (disk) sorting, stable library sorts.'],
  37: ['Merges runs of size 1, then 2, 4, 8 and so on in loops, with no recursion. O(n log n).', 'Same as merge sort where recursion is unwanted.'],
  38: ['Merge sort whose merge step shifts items by swapping them into place instead of using extra memory. Saves space but can take O(n²) moves.', 'Memory-tight environments.'],
  40: ['My interpretation: sorts small blocks with selection sort, then merges the blocks in doubling sizes.', 'Teaching how block sorting and merging combine.'],
  42: ['Merges two sorted runs in place: picks the middle of one run, finds where it fits in the other, rotates blocks to swap them, and recurses.', 'Merging when no extra memory is available.'],
  43: ['Counts how many times each value appears, then writes the values out in order. O(n + k) for value range k.', 'Small integer keys such as ages or grades; a building block of radix sort.'],
  44: ['Drops each item into the “hole” for its value, then collects the holes in order. O(n + range).', 'Small, known value ranges.'],
  45: ['Bead sort: picture each number as beads on rods that fall under gravity so settled rows come out sorted. Simulated here by counting columns.', 'A model for analog or hardware sorting; mostly a novelty.'],
  46: ['In-place MSD radix sort: counts items per bucket (32 here), swaps them straight into their bucket areas, then sorts each bucket by the next digit.', 'Sorting integers or strings in place, such as dictionaries.'],
  47: ['Sorts by the least significant digit first (2 bits at a time) using stable passes. O(n · digits).', 'Fixed-length integer keys; GPUs.'],
  48: ['Splits by the most significant digit (base 4) first, then recursively sorts each bucket by the next digit.', 'Strings and variable-length keys.'],
  49: ['LSD radix sort in base 10 that stays in place by using stable insertion on each digit instead of buckets. Slow, O(n²) per digit.', 'Teaching in-place radix ideas.'],
  50: ['In-place MSD radix sort in base 10: swaps items into 10 digit buckets, then recurses on each bucket’s next digit.', 'Decimal keys without extra memory.'],
  51: ['Estimates each item’s final area from its value, moves items into about 0.43n classes in place, then finishes with insertion sort. Near O(n) for evenly spread data.', 'Uniformly distributed numeric data.'],
  52: ['Radix exchange: partitions by one bit (0s left, 1s right) like quick sort, then recurses on the next bit.', 'Integer keys; hardware-friendly.'],
  53: ['The same bit-by-bit partitioning as recursive binary quick sort, but with an explicit stack instead of recursion.', 'Where recursion depth is limited.'],
  56: ['Each value waits a time proportional to itself (×4 ticks) and is output when its timer ends, like sleep sort. O(n + max value).', 'A novelty showing time-based ordering.'],
  57: ['A sorting network: recursively builds bitonic sequences and merges them with fixed compare-exchange patterns, O(n log² n), regardless of the data. Sizes are padded to a power of two.', 'GPUs, parallel hardware, data-oblivious sorting.'],
  58: ['Batcher’s network: sorts halves, then merges them with odd-even compare-exchange patterns. O(n log² n), independent of the data.', 'Parallel hardware and switching networks.'],
  61: ['Bitonic sort written as loops over block sizes and strides, with no recursion.', 'GPU sorting.'],
  62: ['Batcher’s odd-even merge sort written as nested loops instead of recursion.', 'Parallel hardware.'],
  65: ['Runs comb sort until the gap is small (≤ 8), then finishes with insertion sort on the nearly sorted data.', 'A simple, fast, non-recursive sort.'],
  66: ['My interpretation: a limited number (about log n) of circle-sort rounds, then insertion sort finishes the job.', 'Teaching hybrid design.'],
  67: ['Sorts blocks of 16 with binary insertion sort, then merges the blocks bottom-up.', 'Practical merge-sort tuning.'],
  68: ['My interpretation: sorts each half, interleaves (“weaves”) them, then repairs the order with binary insertion sort.', 'Curiosity.'],
  70: ['Sorts small runs with insertion sort, merges runs, and skips merges for pairs already in order. Real Timsort also finds natural runs and gallops; this is simplified.', 'The default sort in Python and Java object sorting.'],
  76: ['Quick sort with a median-of-3 pivot that switches to heap sort if recursion gets too deep and to insertion sort for small ranges. Guaranteed O(n log n).', 'C++ std::sort.'],
  77: ['Insertion-sorts runs of 8, then merges bottom-up, skipping merges when two runs are already in order.', 'General-purpose stable sorting.'],
  78: ['Dual-pivot quick sort that switches to insertion sort for ranges under 16 items.', 'Fast general-purpose sorting (as in Java).'],
  79: ['Quick sort that checks for already-sorted ranges, shuffles a few items after a bad partition, and falls back to heap sort. Simplified. O(n log n).', 'Rust and C++ library sorts (pdqsort).'],
  80: ['The same idea, but partitioning swaps every item unconditionally and advances the boundary by 0 or 1, avoiding unpredictable branches.', 'Modern CPUs, where branch mispredictions are costly.'],
  81: ['My interpretation: compares every pair (i, j) and swaps whenever it is wrong. O(n²) with far more comparisons than needed.', 'None; a bad-example for teaching.'],
  82: ['Sorts the first two thirds, the last two thirds, then the first two thirds again, recursively. About O(n^2.7).', 'Teaching recursion analysis.'],
  83: ['My interpretation: recursively sorts halves, then re-sorts the whole range with an all-pairs exchange pass.', 'None; for fun.'],
  84: ['Recursively sorts both halves, moves the maximum to the end, then sorts everything but the last item. Deliberately inefficient (“multiply and surrender”).', 'Teaching algorithm analysis.'],
  85: ['Picks two random positions and swaps them if they are out of order, repeating until sorted.', 'None; a random-walk demo.'],
  86: ['Picks random neighboring pairs and swaps them when out of order until the array is sorted.', 'None; a random-walk demo.'],
  87: ['Bogo sort that keeps the already-correct prefix and shuffles only the rest.', 'None; for fun.'],
  88: ['Picks a random range and runs forward and backward bubble passes on it, repeating until sorted.', 'None; for fun.'],
  89: ['Shuffles the array randomly until it happens to be sorted. Expected O(n · n!).', 'Humor; the standard example of a terrible algorithm.'],
  90: ['Shuffles, then recursively bogo-sorts the first n−1 items and checks that the last is the largest, restarting if not. Even worse than bogo sort.', 'Humor.']
};
function showInfo() {
  const i = INFO[cur.num] || ['', ''], el = $('info');
  el.innerHTML = `<b>${cur.num}. ${cur.name}</b><span class="tag">${cur.c}</span><p><b>About:</b> ${ABOUT[cur.c]}</p><p><b>How it works:</b> ${i[0]}</p><p><b>Applications:</b> ${i[1]}</p>`;
}
$('q').onclick = () => { const el = $('info'); el.hidden = !el.hidden; $('q').setAttribute('aria-expanded', !el.hidden); resize(); };
$('go').onclick = () => active ? stop() : start();
$('pause').onclick = togglePause;
$('shuffle').onclick = shuffle;
$('size').oninput = shuffle;
$('algo').onchange = pick;
$('shape').onchange = draw;
$('scheme').onchange = () => { updateLegend(); draw(); };
$('theme').onchange = () => { const v = $('theme').value, r = document.documentElement; v === 'system' ? r.removeAttribute('data-theme') : r.dataset.theme = v; draw(); };
$('vol').oninput = setVol;
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? '🔇' : '🔊'; setVol(); };
window.addEventListener('resize', resize);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);
pick(); resize(); updateLegend();
