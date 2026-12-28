/* Viskeren: kører for sig selv, så dens hukommelse kan gives fri igen.
   "fang"   finder hele tingen ud fra en streg (MobileSAM)
   "udfyld" finder på, hvad der er bagved (LaMa), og syr det derefter sammen af ægte stykker af billedet (sy.wasm, kilde/sy.c),
            så fliser, brosten og blade bliver skarpe i stedet for slørede.
            Dér, hvor intet ægte stykke passer (en dør, en kant), tegnes modellens eget forslag skarpt op (Real-ESRGAN),
            og er en flade blevet for glat, væves fladens eget mønster ind i den (fuger, sten, græs), uden skygger og småting */
'use strict';
importScripts('ai.js');
const DELE = 3, UDSTR = 53389506; Object.assign(STR, { fang: 6368686, fangp: 4408754, skarp: 2444244 });
const V = {};
const klarV = (navn, lav) => V[navn] ||= (async () => { await startOrt(); return ort.InferenceSession.create(await lav(), { executionProviders: ['wasm'], graphOptimizationLevel: navn === 'udfyld' ? 'disabled' : 'all', enableCpuMemArena: false, enableMemPattern: false }); })().catch(e => { V[navn] = null; throw e; });
const fangModel = navn => klarV(navn, async () => pakUd(await hent('modeller/' + navn + '.w8', 'fang', STR[navn])));
// Skarphedsmodellen har sin egen lille regnemaskine (skarp.wasm, kilde/skarp.c), der er flere gange hurtigere end den almindelige.
// Den får tre farver efter hinanden (0-1) i højst 204×204 og svarer med fire gange så stort (0-255)
let skarpM = null; const skarpModel = () => skarpM ||= (async () => {
  const [b, e] = await Promise.all([hent('modeller/skarp.bin', 'skarp', STR.skarp), fetch('skarp.wasm').then(r => { if (!r.ok) throw new Error('skarp.wasm kunne ikke hentes'); return r.arrayBuffer(); }).then(a => WebAssembly.instantiate(a)).then(r => r.instance.exports)]);
  const M = () => e.memory.buffer, D = new DataView(b.buffer, b.byteOffset), lag = D.getUint32(0, true); let o = 4; e.start(); const pw = e.tag(64 * 64 * 36), pb = e.tag(256), pp = e.tag(256);
  for (let l = 0; l < lag; l++) { const ni = D.getUint32(o, true), no = D.getUint32(o + 4, true), F = p => { const a = new Float32Array(b.slice(p, p + no * 4).buffer); return a; }, s = F(o + 8), m = ni * 9, q = new Int16Array(b.slice(o + 8 + no * 12, o + 8 + no * 12 + no * m * 2).buffer), w = new Float32Array(M(), pw, no * m); for (let i = 0; i < no; i++) for (let j = 0; j < m; j++) w[i * m + j] = q[i * m + j] * s[i]; new Float32Array(M(), pb, no).set(F(o + 8 + no * 4)); new Float32Array(M(), pp, no).set(F(o + 8 + no * 8)); if (!e.laeg(l, ni, no, pw, pb, pp)) throw new Error('For lidt hukommelse'); o += 8 + no * 12 + no * m * 2; o += -o & 3; }
  const N = 204 * 204, pi = e.tag(N * 12), pu = e.tag(N * 48); if (!pi || !pu || !e.plads(204, 204)) throw new Error('For lidt hukommelse');
  return (T, h, w) => { new Float32Array(M(), pi, 3 * h * w).set(T); if (!e.koer(h, w, pi, pu)) throw new Error('Forkert størrelse'); return new Uint8Array(M(), pu, 48 * h * w); };
})().catch(e => { skarpM = null; throw e; });
const udfyldModel = () => klarV('udfyld', async () => { const b = new Uint8Array(UDSTR); let o = 0; for (let i = 1; i <= DELE; i++) { const d = await hent(`modeller/udfyld-${i}.w8`, 'udfyld', UDSTR, o); b.set(d, o); o += d.length; } if (o !== UDSTR) throw new Error('Viskeren blev ikke hentet helt'); return b; });

/* ---------- find hele tingen ---------- */
let set = null; // billedets "aftryk"
async function se(im) {
  const s = await fangModel('fang'), N = 1024, x = new Float32Array(3 * N * N), M = [123.675, 116.28, 103.53], D = [58.395, 57.12, 57.375], w = im.width, h = im.height;
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) for (let c = 0; c < 3; c++) x[c * N * N + y * N + q] = (im.data[(y * w + q) * 4 + c] - M[c]) / D[c];
  const r = await s.run({ ind: new ort.Tensor('float32', x, [1, 3, N, N]) }); set = new ort.Tensor('float32', new Float32Array(r.emb.data), r.emb.dims); await fangModel('fangp');
}
function indre(P, w, h) { // punkter langt inde i stregen og spredt ud over den
  const d = new Float32Array(w * h), g = Math.SQRT2; let mx = 0; const pt = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; d[i] = P[i] ? Math.min(x ? d[i - 1] + 1 : 1, y ? d[i - w] + 1 : 1, x && y ? d[i - w - 1] + g : 1, y && x < w - 1 ? d[i - w + 1] + g : 1) : 0; }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; d[i] = Math.min(d[i], x < w - 1 ? d[i + 1] + 1 : 1, y < h - 1 ? d[i + w] + 1 : 1, x < w - 1 && y < h - 1 ? d[i + w + 1] + g : 1, y < h - 1 && x ? d[i + w - 1] + g : 1); if (d[i] > mx) mx = d[i]; }
  const gr = Math.max(.5, mx * .35), ryg = []; for (let i = 0; i < d.length; i++) if (d[i] >= mx * .6) ryg.push(i); // ryggen: midten af stregen. Fingeren er tit bredere end tingen
  for (let n = 0; n < 8; n++) { let b = gr, j = -1; for (let i = 0; i < d.length; i++) if (d[i] > b) { b = d[i]; j = i; } if (j < 0) break; const x = j % w, y = j / w | 0, r = Math.max(3, b * 1.7); pt.push([x, y]);
    for (let Y = Math.max(0, Math.floor(y - r)); Y <= Math.min(h - 1, y + r); Y++) for (let X = Math.max(0, Math.floor(x - r)); X <= Math.min(w - 1, x + r); X++) if ((X - x) ** 2 + (Y - y) ** 2 < r * r) d[Y * w + X] = 0; }
  return { pt, ryg, bred: mx };
}
function øer(A, w, h, v) { // sammenhængende områder med værdien v
  const set_ = new Uint8Array(w * h), ud = []; for (let i = 0; i < A.length; i++) if (!set_[i] && (A[i] > .5) === v) { const k = [i]; set_[i] = 1; for (let n = 0; n < k.length; n++) { const j = k[n], x = j % w; for (const [q, ok] of [[j - 1, x > 0], [j + 1, x < w - 1], [j - w, j >= w], [j + w, j < w * (h - 1)]]) if (ok && !set_[q] && (A[q] > .5) === v) { set_[q] = 1; k.push(q); } } ud.push(k); } return ud;
}
async function fang(S0, w0, h0) {
  const f = Math.max(1, Math.max(w0, h0) / 768), w = Math.round(w0 / f), h = Math.round(h0 / f), P = new Uint8Array(w * h); let nP = 0;
  for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) if (S0[y * w0 + x] > 60) P[Math.min(h - 1, y / f | 0) * w + Math.min(w - 1, x / f | 0)] = 1; for (const v of P) nP += v;
  const { pt, ryg, bred } = indre(P, w, h); if (!pt.length || !set) return null; const s = await fangModel('fangp'), k = 1024 / Math.max(w, h);
  // modellen giver tre bud: lille, mellem, stor. Vælg det, der følger stregen bedst uden at være mange gange større end den
  const bud = async (pt, ryg, loft) => {
    const n = pt.length + 1, p = new Float32Array(n * 2), l = new Float32Array(n).fill(1); pt.forEach((q, i) => { p[i * 2] = q[0] * k; p[i * 2 + 1] = q[1] * k; }); l[n - 1] = -1;
    const r = await s.run({ emb: set, pt: new ort.Tensor('float32', p, [1, n, 2]), lab: new ort.Tensor('float32', l, [1, n]) }), m = r.maske.data; let bedst = null;
    for (let j = 0; j < 3; j++) {
      const A = new Float32Array(w * h); let nA = 0, nB = 0, nR = 0;
      for (let y = 0; y < h; y++) { const v = clamp((y + .5) * k / 4 - .5, 0, 255), y0 = Math.min(254, v | 0), b = v - y0; for (let x = 0; x < w; x++) { const u = clamp((x + .5) * k / 4 - .5, 0, 255), x0 = Math.min(254, u | 0), a = u - x0, o = j * 65536 + y0 * 256 + x0, z = (m[o] * (1 - a) + m[o + 1] * a) * (1 - b) + (m[o + 256] * (1 - a) + m[o + 257] * a) * b; if (z > 0) { const i = y * w + x; A[i] = 1; nA++; if (P[i]) nB++; } } }
      for (const i of ryg) nR += A[i]; const dk = nR / ryg.length, fy = nB / Math.max(1, nA), sc = Math.pow(dk, 1.5) * ss(.08, .5, fy) * r.god.data[j]; if (dk > .5 && fy > .12 && nA < loft && (!bedst || sc > bedst.sc)) bedst = { sc, A, nA };
    } return bedst;
  };
  const b1 = await bud(pt, ryg, 1e9); if (!b1) return null; let A = b1.A;
  // er en del af stregen ikke kommet med (fx håret), så spørg om den for sig
  const rest = ryg.filter(i => !A[i]); if (rest.length > .1 * ryg.length) { const q = []; for (const [x, y] of pt) if (!A[y * w + x]) q.push([x, y]); if (!q.length) { const i = rest[rest.length >> 1]; q.push([i % w, i / w | 0]); } const b2 = await bud(q, rest, Math.max(b1.nA, nP * 1.5)); if (b2) A = A.map((v, i) => Math.max(v, b2.A[i])); }
  // luk sprækker, fjern løse prikker, fyld små huller, og giv lidt kant, så hår og skygger kommer med
  // det røde følger tingens omrids, ikke fingeren: jo mindre der slettes af bord, trin og andre folk, jo mindre skal der gættes på.
  // Kun dér, hvor stregen gik uden for alt, modellen fandt (fx en skygge), gælder selve stregen
  const løs = ryg.filter(i => !A[i]); if (løs.length > .1 * ryg.length) for (const i of løs) { const x = i % w, y = i / w | 0, q = Math.ceil(bred); for (let Y = Math.max(0, y - q); Y <= Math.min(h - 1, y + q); Y++) for (let X = Math.max(0, x - q); X <= Math.min(w - 1, x + q); X++) if (P[Y * w + X] && (X - x) ** 2 + (Y - y) ** 2 <= bred * bred) A[Y * w + X] = 1; }
  const R = Math.max(2, Math.round(.008 * Math.max(w, h)));
  A = ekstrem(ekstrem(A, w, h, R, true), w, h, R, false); let nA = 0; for (const v of A) nA += v;
  for (const o of øer(A, w, h, true)) if (o.length < .004 * nA && !o.some(i => P[i])) for (const i of o) A[i] = 0;
  for (const o of øer(A, w, h, false)) if (o.length < .012 * nA) for (const i of o) A[i] = 1;
  const B = boks(A, w, h, R), ud = new Uint8Array(w * h); for (let i = 0; i < ud.length; i++) ud[i] = clamp((B[i] - .04) * 1200, 0, 255); return { maske: ud, w, h };
}

// Modellens forslag er lille og blødt: tegn et udsnit af det op i fire gange størrelsen med skarpe kanter
async function skarpt(B, w, h, brug) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let i = 0; i < brug.length; i++) if (brug[i]) { const x = i % w, y = i / w | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (x1 < 0) return null;
  const p = 14; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(w - 1, x1 + p); y1 = Math.min(h - 1, y1 + p); const b = x1 - x0 + 1, l = y1 - y0 + 1, n = b * l, T = new Float32Array(3 * n);
  for (let y = 0; y < l; y++) for (let x = 0; x < b; x++) for (let c = 0; c < 3; c++) T[c * n + y * b + x] = B[((y + y0) * w + x + x0) * 3 + c];
  const br = new Uint8Array(n); for (let y = 0; y < l; y++) for (let x = 0; x < b; x++) br[y * b + x] = brug[(y + y0) * w + x + x0]; const r = await firedobl(T, b, l, null, br), N = 16 * n, lav = new Float32Array(3 * n);
  for (let c = 0; c < 3; c++) for (let y = 0; y < l * 4; y++) for (let x = 0; x < b * 4; x++) { const i = c * N + y * b * 4 + x, v = r[i]; lav[((y >> 2) * b + (x >> 2)) * 3 + c] += v / 16; }
  // hold lys og farve i store træk som i forslaget
  const ret = new Float32Array(3 * n); for (let c = 0; c < 3; c++) { const d = new Float32Array(n); for (let y = 0; y < l; y++) for (let x = 0; x < b; x++) d[y * b + x] = B[((y + y0) * w + x + x0) * 3 + c] - lav[(y * b + x) * 3 + c]; const g = gaus(d, b, l, 3); for (let i = 0; i < n; i++) ret[i * 3 + c] = g[i]; }
  return { r, N, ret, x0, y0, b, l };
}
// gør et skarpt udsnit klar til at blive læst i billedets størrelse (k = billedpunkter pr. punkt i modellen)
function opløs(z, k) {
  const m = k >= 3 ? 1 : k >= 1.5 ? 2 : 4, f = 4 / m, b = z.b * f, l = z.l * f, A = new Float32Array(b * l * 3), W4 = z.b * 4; for (let c = 0; c < 3; c++) for (let y = 0; y < l * m; y++) for (let x = 0; x < b * m; x++) A[((y / m | 0) * b + (x / m | 0)) * 3 + c] += z.r[c * z.N + y * W4 + x] / (m * m); return { A, f, b, l };
}
// billedet uden de allerfineste detaljer (det røde tælles ikke med); forskellen er kornet
function lavpas(I, W, H, maske, s) {
  const r = Math.max(1, Math.round(s * 1.22 - .5)), n = W * H, A = new Uint8Array(n * 3), k = new Float32Array(Math.max(W, H)), v = new Float32Array(k.length), T = new Uint8Array(n); for (let i = 0; i < n; i++) T[i] = maske[i] ? 0 : 1;
  const kør = (len, start, trin, læs, skriv, t) => { let a = 0, g = 0; for (let i = 0; i < len; i++) { const j = start + i * trin; v[i] = t[j]; k[i] = v[i] ? læs(j) : 0; } for (let i = 0; i < Math.min(r, len); i++) { a += k[i]; g += v[i]; } for (let i = 0; i < len; i++) { if (i + r < len) { a += k[i + r]; g += v[i + r]; } if (i - r - 1 >= 0) { a -= k[i - r - 1]; g -= v[i - r - 1]; } if (g > .5) skriv(start + i * trin, a / g + .5); } };
  for (let c = 0; c < 3; c++) { for (let y = 0; y < H; y++) kør(W, y * W, 1, j => I[j * 4 + c], (j, x) => { A[j * 3 + c] = x; }, T); for (let g = 0; g < 2; g++) { for (let x = 0; x < W; x++) kør(H, x, W, j => A[j * 3 + c], (j, z) => { A[j * 3 + c] = z; }, T); if (!g) for (let y = 0; y < H; y++) kør(W, y * W, 1, j => A[j * 3 + c], (j, x) => { A[j * 3 + c] = x; }, T); } }
  return A;
}

/* ---------- gør et helt billede skarpt ----------
   Modellen er god, når den får billedet i en størrelse, hvor det lige netop ser skarpt ud. Den størrelse måles, billedet gøres
   så småt, og så tegnes det op i fire gange størrelsen. Dér, hvor originalen har flere ægte detaljer, bliver den stående. */
// én farve skaleret: ned som gennemsnit, op som bikubisk. trin/fra: spring mellem punkterne og første plads
function skalér(A, W, H, w, h, trin = 1, fra = 0) {
  const vægte = (N, n) => { const f = [], g = [], k = N / n; for (let i = 0; i < n; i++) { if (k > 1) { const a = i * k, b = a + k, s = Math.floor(a), e = Math.min(N, Math.ceil(b - 1e-6)), v = []; for (let j = s; j < e; j++) v.push((Math.min(b, j + 1) - Math.max(a, j)) / k); f.push(s); g.push(v); } else { const u = (i + .5) * k - .5, s = Math.floor(u), v = [0, 0, 0, 0]; kub(u - s, v); f.push(s - 1); g.push(v); } } return [f, g]; };
  const [fx, gx] = vægte(W, w), [fy, gy] = vægte(H, h), R = new Map(), ud = new Float32Array(w * h);
  const række = y => { let r = R.get(y); if (r) return r; r = new Float32Array(w); const o = y * W; for (let x = 0; x < w; x++) { const g = gx[x], s = fx[x]; let z = 0; for (let i = 0; i < g.length; i++) { const q = s + i; z += g[i] * A[(o + (q < 0 ? 0 : q >= W ? W - 1 : q)) * trin + fra]; } r[x] = z; } R.set(y, r); return r; };
  for (let y = 0; y < h; y++) { const g = gy[y], s = fy[y], o = y * w; for (const k of R.keys()) if (k < s) R.delete(k); for (let i = 0; i < g.length; i++) { const r = række(clamp(s + i, 0, H - 1)), v = g[i]; for (let x = 0; x < w; x++) ud[o + x] += r[x] * v; } } return ud;
}
const midtal = (a, p = .5) => a.length ? Float32Array.from(a).sort()[Math.min(a.length - 1, a.length * p | 0)] : 0;
// hvor bratte er kanterne? Sammenlign billedet med en lidt sløret udgave af sig selv, ned gennem størrelserne
function størrelseSkarp(Y, W, H) {
  const r = []; for (let j = 0; j < 8; j++) {
    const s = 2 ** (-j / 2), w = Math.round(W * s), h = Math.round(H * s); if (j && Math.max(w, h) < 130) break; const q = j ? skalér(Y, W, H, w, h) : Y, A = gaus(q, w, h, .8), B = gaus(A, w, h, 1.2);
    const gr = q => { const g = new Float32Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, a = q[i - w - 1], b = q[i - w], c = q[i - w + 1], d = q[i - 1], e = q[i + 1], f = q[i + w - 1], k = q[i + w], l = q[i + w + 1]; g[i] = Math.hypot(c + 2 * e + l - a - 2 * d - f, f + 2 * k + l - a - 2 * b - c) / 8; } return g; }, ga = gr(A), gb = gr(B), mx = ekstrem(ga, w, h, 1, true), la = [];
    for (let i = w + 1; i < w * h - w - 1; i += 11) la.push(Math.abs(q[i - 1] + q[i + 1] + q[i - w] + q[i + w] - 4 * q[i])); const støj = midtal(la) / .6745 / 4.47, n = Math.max(16, Math.floor(Math.max(w, h) / 24)), v = [];
    for (let y = 0; y + n <= h; y += n) for (let x = 0; x + n <= w; x += n) { let top = 0; for (let b = y; b < y + n; b++) for (let a = x; a < x + n; a++) top = Math.max(top, ga[b * w + a]); const t = Math.max(3, 2.5 * støj, top * .5), z = []; for (let b = y; b < y + n; b++) for (let a = x; a < x + n; a++) { const i = b * w + a; if (ga[i] > t && ga[i] >= mx[i]) z.push(ga[i] / Math.max(gb[i], 1e-3)); } if (z.length >= 4) v.push(midtal(z)); }
    if (v.length > 5) r.push([s, midtal(v, .6)]);
  }
  if (!r.length) return { s: .8, r: 0 }; const m = Math.min(1.65, Math.max(...r.map(z => z[1])) - .12); let s = r[r.length - 1][0];
  for (let j = 0; j < r.length; j++) if (r[j][1] >= m) { s = j ? r[j - 1][0] * (r[j][0] / r[j - 1][0]) ** ((m - r[j - 1][1]) / (r[j][1] - r[j - 1][1])) : r[0][0]; break; } return { s: s * .8, r: r[0][1] };
}
// kør modellen i små felter; X er tre farver efter hinanden (0-255), svaret er fire gange så stort
async function firedobl(X, w, h, frem, brug) { // brug: felter uden et eneste punkt her springes over
  const m = await skarpModel(), n = w * h, ud = new Uint8ClampedArray(48 * n), t = brug ? 128 : 176, p = 14, N = 16 * n; let nr = 0; const alt = Math.ceil(w / t) * Math.ceil(h / t);
  for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) {
    if (brug) { let ja = 0; for (let e = y; e < Math.min(h, y + t) && !ja; e++) for (let f = x; f < Math.min(w, x + t); f++) if (brug[e * w + f]) { ja = 1; break; } if (!ja) { for (let c = 0; c < 3; c++) for (let e = y * 4; e < Math.min(h, y + t) * 4; e++) for (let f = x * 4; f < Math.min(w, x + t) * 4; f++) ud[c * N + e * w * 4 + f] = X[c * n + (e >> 2) * w + (f >> 2)]; continue; } }
    const x0 = Math.max(0, x - p), y0 = Math.max(0, y - p), x1 = Math.min(w, x + t + p), y1 = Math.min(h, y + t + p), b = x1 - x0, l = y1 - y0, T = new Float32Array(3 * b * l); for (let c = 0; c < 3; c++) for (let e = 0; e < l; e++) for (let f = 0; f < b; f++) T[c * b * l + e * b + f] = X[c * n + (y0 + e) * w + x0 + f] / 255;
    const r = m(T, l, b), xe = Math.min(w, x + t) * 4, ye = Math.min(h, y + t) * 4;
    for (let c = 0; c < 3; c++) for (let e = y * 4; e < ye; e++) for (let f = x * 4; f < xe; f++) ud[c * N + e * w * 4 + f] = r[c * 16 * b * l + (e - y0 * 4) * b * 4 + f - x0 * 4]; if (frem) frem(++nr / alt);
  } return ud;
}
// et stykke af billedet gjort skarpt: D er RGBA i B×L, resultatet er tre farver i b×l med originalens lys og farve i store træk
async function skærpStykke(D, B, L, w, h, b, l, frem) {
  const n = w * h, X = new Float32Array(3 * n); for (let c = 0; c < 3; c++) X.set(skalér(D, B, L, w, h, 4, c), c * n); const S = await firedobl(X, w, h, frem), ud = new Uint8ClampedArray(3 * b * l);
  for (let c = 0; c < 3; c++) { const O = skalér(S.subarray(c * 16 * n, (c + 1) * 16 * n), w * 4, h * 4, b, l), q = skalér(O, b, l, w, h), d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = X[c * n + i] - q[i]; const g = skalér(gaus(d, w, h, 2.2), w, h, b, l); for (let i = 0; i < b * l; i++) ud[c * b * l + i] = O[i] + g[i]; } return { ud, X };
}
async function skærp(im, mere, ansigter) {
  const W = im.width, H = im.height, D = im.data, k0 = Math.min(1, 2048 / Math.max(W, H)); let Y = new Float32Array(W * H); for (let i = 0; i < Y.length; i++) Y[i] = D[i * 4] * .299 + D[i * 4 + 1] * .587 + D[i * 4 + 2] * .114;
  const w0 = Math.round(W * k0), h0 = Math.round(H * k0), må = størrelseSkarp(k0 < 1 ? skalér(Y, W, H, w0, h0) : Y, w0, h0), s = Math.min(clamp(må.s * k0 * mere, Math.min(1, 200 / Math.max(W, H)), 1), Math.sqrt(520000 / (W * H)));
  const w = Math.max(16, Math.round(W * s)), h = Math.max(16, Math.round(H * s)), n = w * h, f = Math.min(1, 4 * w / W, 2400 / Math.max(W, H)), b = Math.round(W * f), l = Math.round(H * f), N = b * l;
  // ansigter, der er små, skal have flere punkter at tegne efter, ellers bliver de lavet om
  const an = []; for (const a of ansigter || []) { const fx = (a[2] - a[0]) * W, fy = (a[3] - a[1]) * H, cx = (a[0] + a[2]) / 2 * W, cy = (a[1] + a[3]) / 2 * H, st = Math.max(fx, fy) * .95, z = clamp(130 / fy, s, 1); if (z < s * 1.12) continue; const x0 = Math.max(0, Math.round(cx - st)), y0 = Math.max(0, Math.round(cy - st)), x1 = Math.min(W, Math.round(cx + st)), y1 = Math.min(H, Math.round(cy + st)); if (x1 - x0 > 20 && y1 - y0 > 20) an.push({ cx, cy, rx: fx * .5, ry: fy * .5, x0, y0, B: x1 - x0, L: y1 - y0, z }); }
  const tot = n + an.reduce((q, a) => q + a.B * a.L * a.z * a.z, 0); let før = 0; const frem = px => a => post({ type: 'skarpt', andel: (før + a * px) / tot });
  const { ud: O, X } = await skærpStykke(D, W, H, w, h, b, l, frem(n)); før = n;
  for (const a of an) {
    const D2 = new Uint8ClampedArray(a.B * a.L * 4); for (let y = 0; y < a.L; y++) D2.set(D.subarray(((y + a.y0) * W + a.x0) * 4, ((y + a.y0) * W + a.x0 + a.B) * 4), y * a.B * 4);
    const X0 = Math.round(a.x0 * f), Y0 = Math.round(a.y0 * f), bb = Math.min(b - X0, Math.round(a.B * f)), ll = Math.min(l - Y0, Math.round(a.L * f)), wz = Math.max(16, Math.round(a.B * a.z)), hz = Math.max(16, Math.round(a.L * a.z)), { ud: F } = await skærpStykke(D2, a.B, a.L, wz, hz, bb, ll, frem(wz * hz)); før += wz * hz;
    for (let y = 0; y < ll; y++) for (let x = 0; x < bb; x++) { const e = Math.hypot(((x + X0) / f - a.cx) / a.rx, ((y + Y0) / f - a.cy) / a.ry), m = 1 - ss(1.1, 1.65, e); if (m > 0) for (let c = 0; c < 3; c++) { const i = c * N + (y + Y0) * b + x + X0; O[i] = O[i] * (1 - m) + F[c * bb * ll + y * bb + x] * m; } }
  }
  // hvor har originalen flere ægte detaljer, end den lille udgave kunne rumme? Dér skal den blive stående
  Y = f < 1 ? skalér(Y, W, H, b, l) : Y; const lx = new Float32Array(n); for (let i = 0; i < n; i++) lx[i] = X[i] * .299 + X[n + i] * .587 + X[2 * n + i] * .114; const U = skalér(lx, w, h, b, l), e = new Float32Array(N), t = new Float32Array(N);
  for (let i = 0; i < N; i++) { e[i] = Math.abs(Y[i] - U[i]); t[i] = Math.abs(O[i] * .299 + O[N + i] * .587 + O[2 * N + i] * .114 - U[i]); }
  const E = gaus(skalér(e, b, l, w, h), w, h, 1.8), T = gaus(skalér(t, b, l, w, h), w, h, 1.8), støj = midtal(E.filter((_, i) => !(i % 7)), .2) * 1.15, V = new Float32Array(n);
  for (let i = 0; i < n; i++) V[i] = 1 - ss(.4, .9, Math.max(0, E[i] - støj) / (T[i] + 1.2)); const v = skalér(V, w, h, b, l), ud = new Uint8ClampedArray(N * 4);
  for (let i = 0; i < N; i++) { ud[i * 4] = O[i]; ud[i * 4 + 1] = O[N + i]; ud[i * 4 + 2] = O[2 * N + i]; ud[i * 4 + 3] = v[i] * 255; }
  return { data: ud, w: b, h: l, r: må.r, s, ansigter: an.length };
}

/* ---------- fyld hullet ud ---------- */
const mat = {}; function matricer(b, h) {
  return mat[b + ',' + h] ||= (() => { const f = b / 2 + 1, cb = 1 / Math.sqrt(b), ch = 1 / Math.sqrt(h), T = 2 * Math.PI, vg = k => k === 0 || k === b / 2 ? 1 : 2, F = (r, k, g) => { const a = new Float32Array(r * k); for (let i = 0; i < r; i++) for (let j = 0; j < k; j++) a[i * k + j] = g(i, j); return new ort.Tensor('float32', a, [r, k]); };
    return { Cr: F(b, f, (i, j) => cb * Math.cos(T * i * j / b)), Ci: F(b, f, (i, j) => -cb * Math.sin(T * i * j / b)), Fr: F(h, h, (i, j) => ch * Math.cos(T * i * j / h)), Fi: F(h, h, (i, j) => -ch * Math.sin(T * i * j / h)), Ir: F(f, b, (i, j) => cb * vg(i) * Math.cos(T * i * j / b)), Ii: F(f, b, (i, j) => -cb * vg(i) * Math.sin(T * i * j / b)) }; })();
}
// blød (bikubisk) aflæsning af et lille billede; gensynet C bruges, så der ikke laves nyt affald for hver pixel
const kub = (t, k) => { const a = -.5; k[0] = a * (t * t * t - 2 * t * t + t); k[1] = (a + 2) * t * t * t - (a + 3) * t * t + 1; k[2] = -(a + 2) * t * t * t + (2 * a + 3) * t * t - a * t; k[3] = a * (t * t - t * t * t); }, KX = new Float32Array(4), KY = new Float32Array(4);
function aflæs(A, w, h, u, v, C) {
  const x = Math.floor(u), y = Math.floor(v); kub(u - x, KX); kub(v - y, KY); C[0] = C[1] = C[2] = 0;
  for (let e = 0; e < 4; e++) { const Y = clamp(y + e - 1, 0, h - 1) * w; for (let f = 0; f < 4; f++) { const g = KY[e] * KX[f], i = (Y + clamp(x + f - 1, 0, w - 1)) * 3; C[0] += A[i] * g; C[1] += A[i + 1] * g; C[2] += A[i + 2] * g; } }
}
// Er hullet stort, tegner modellen fladen for glat. Find ud af, hvor urolig en flade med den farve ellers er i billedet, skil mønstret
// fra lys og skygge, og væv det ind i hullet fra de rene steder (sy.wasm: vaev). Svarer med alt det, der skal til at lægge det på.
const kasse = (a, w, h, r) => { // sum i en firkant
  const b = new Float32Array(w * h), c = new Float32Array(w * h); for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = 0; x < Math.min(r, w); x++) s += a[o + x]; for (let x = 0; x < w; x++) { if (x + r < w) s += a[o + x + r]; if (x - r - 1 >= 0) s -= a[o + x - r - 1]; b[o + x] = s; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = 0; y < Math.min(r, h); y++) s += b[y * w + x]; for (let y = 0; y < h; y++) { if (y + r < h) s += b[(y + r) * w + x]; if (y - r - 1 >= 0) s -= b[(y - r - 1) * w + x]; c[y * w + x] = s; } } return c; };
async function mønster(I, W, H, maske, B, bw, bh, oy0, ox0) {
  const m = W >= H ? W : H, S = Math.min(384, m), w = Math.max(24, Math.round(W * S / m)), h = Math.max(24, Math.round(H * S / m)), n = w * h, kx = W / w, ky = H / h, Q = [0, 1, 2].map(() => new Float32Array(n)), v = new Float32Array(n), L = new Uint8Array(n);
  for (let y = 0; y < H; y++) { const Y = Math.min(h - 1, (y + .5) / ky | 0) * w; for (let x = 0; x < W; x++) { const o = Y + Math.min(w - 1, (x + .5) / kx | 0), i = y * W + x; if (maske[i]) { L[o] = 1; continue; } v[o]++; for (let c = 0; c < 3; c++) Q[c][o] += I[i * 4 + c]; } }
  let nh = 0; for (let i = 0; i < n; i++) { if (L[i]) nh++; if (v[i]) for (let c = 0; c < 3; c++) Q[c][i] /= v[i]; } if (nh < 260) return null;
  const F = f => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i); return a; }, G = (a, s) => gaus(a, w, h, s), ly = A => F(i => A[0][i] * .299 + A[1][i] * .587 + A[2][i] * .114), BB = [0, 1, 2].map(c => { const b = skalér(B, bw, bh, w, h, 3, c); return F(i => L[i] ? b[i] : Q[c][i]); });
  const ok = ekstrem(F(i => L[i] ? 0 : 1), w, h, 1, false), en = F(() => 1), nG = (a, o, s) => { const t = G(a.map((x, i) => x * o[i]), s), u = o === en ? null : G(o, s); return u ? t.map((x, i) => x / Math.max(u[i], 1e-3)) : t; }, energi = (Y, o) => { const l = nG(Y, o, 2.5); return nG(F(i => Math.abs(Y[i] - l[i])), o, 3).map(x => x * 1.25); };
  const QL = Q.map(a => nG(a, ok, 3)), BL = BB.map(a => G(a, 3)), EQ = energi(ly(Q), ok), EB = energi(ly(BB), en), lq = ly(QL).map(x => Math.max(x, 12)), lb = ly(BL);
  // rene kilder: ingen kanter i store træk, altså ikke skygger, ben og potter
  let g = new Float32Array(n); for (let c = 0; c < 3; c++) { const s = nG(Q[c], ok, 2.2); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, a = s[i - w - 1], b = s[i - w], d = s[i - w + 1], e = s[i - 1], f = s[i + 1], j = s[i + w - 1], q = s[i + w], l = s[i + w + 1]; g[i] += ((d + 2 * f + l - a - 2 * e - j) ** 2 + (j + 2 * q + l - a - 2 * b - d) ** 2) / 192; } }
  g = ekstrem(F(i => ok[i] ? Math.sqrt(g[i]) : 0), w, h, 2, true); const gs = midtal(g.filter((_, i) => ok[i] && !(i % 3)), .7);
  // slå op, hvor urolig fladen plejer at være: et groft net over sted og lysstyrke
  const Z = 12, c0 = Math.max(w, h) / 12, nz = (256 / Z | 0) + 4, ny = (h / c0 | 0) + 4, nx = (w / c0 | 0) + 4, P = (i, l) => ((Math.round(l / Z) + 1) * ny + Math.round((i / w | 0) / c0) + 1) * nx + Math.round(i % w / c0) + 1; let s0 = new Float32Array(nz * ny * nx), v0 = new Float32Array(s0.length); for (let i = 0; i < n; i++) if (ok[i] && g[i] < gs) { const p = P(i, lq[i]); s0[p] += Math.min(EQ[i], 60); v0[p]++; }
  const bl = A => { for (const [t, N] of [[1, nx], [nx, ny], [nx * ny, nz]]) { const R = new Float32Array(A.length); for (let i = 0; i < A.length; i++) { const q = (i / t | 0) % N; R[i] = (2 * A[i] + (q ? A[i - t] : 0) + (q < N - 1 ? A[i + t] : 0)) / 4; } A = R; } return A; }; let s2, v2; for (let q = 1; q <= 10; q++) { s0 = bl(s0); v0 = bl(v0); if (q === 2) { s2 = s0; v2 = v0; } }
  const TF = G(F(i => { const p = P(i, lb[i]); return (s2[p] + .03 * s0[p]) / Math.max(v2[p] + .03 * v0[p], 1e-4); }), 2.5), th = midtal(TF.filter((_, i) => L[i]), .8) * 1.25; let K = F(i => ok[i] ? 1 - clamp((g[i] / (.7 + .28 * Math.min(EQ[i], th)) - 1) / .7, 0, 1) : 0); { const b = kasse(K, w, h, 1); K = F(i => Math.min(K[i], b[i] / 9)); }
  // skil mønster fra lys, skygge og kanter (guidet filter)
  let tm = 0; for (const x of TF) if (x > tm) tm = x; const no = kasse(ok, w, h, 6).map(x => Math.max(x, 1e-3)), ms = [], va = new Float32Array(n); for (let c = 0; c < 3; c++) { const a = kasse(F(i => Q[c][i] * ok[i]), w, h, 6), b = kasse(F(i => Q[c][i] ** 2 * ok[i]), w, h, 6); ms.push(F(i => a[i] / no[i])); for (let i = 0; i < n; i++) va[i] += Math.max(0, b[i] / no[i] - ms[c][i] ** 2) / 3; }
  const a1 = F(i => va[i] / (va[i] + Math.max(1.8 * Math.min(EQ[i], tm), 5) ** 2)), a2 = kasse(F(i => a1[i] * ok[i]), w, h, 6).map((x, i) => x / no[i]), b2 = ms.map(z => kasse(F(i => z[i] * (1 - a1[i]) * ok[i]), w, h, 6).map((x, i) => x / no[i])), D = new Float32Array(3 * n), CQ = new Float32Array(3 * n), CB = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { D[i * 3 + c] = ok[i] ? ((1 - a2[i]) * Q[c][i] - b2[c][i]) * 100 / lq[i] : 0; CQ[i * 3 + c] = QL[c][i]; CB[i * 3 + c] = BL[c][i]; }
  // tynde ting på fladen (stoleben, snore, grene) stikker langt mere ud, end fuger og sten gør
  { const yq = ly(Q), yg = nG(yq, ok, 3), pe = ekstrem(F(i => { if (!ok[i]) return 0; const p = P(i, lq[i]), t = (s2[p] + .03 * s0[p]) / Math.max(v2[p] + .03 * v0[p], 1e-4) * 100 / lq[i]; return clamp((Math.abs(yq[i] - yg[i]) * 100 / lq[i] / (3.4 * t + 5) - 1) / .35, 0, 1); }), w, h, 2, true), b = kasse(pe, w, h, 1); for (let i = 0; i < n; i++) K[i] *= 1 - Math.min(1, Math.max(pe[i], b[i] / 9)); }
  const e = (await syModul()).exports, M = () => e.memory.buffer; e.nulstil(); const ind = [D, K, CQ, CB, EQ, TF].map(a => { const p = e.tag(a.length * 4); new Float32Array(M(), p, a.length).set(a); return p; }), pL = e.tag(n), pY = e.tag(n * 4), pX = e.tag(n * 4); new Uint8Array(M(), pL, n).set(L); if (e.vaev(w, h, ...ind, pL, pY, pX, 30, 40, 3, 2) < 2) return null; const oy = new Int32Array(M(), pY, n).slice(), ox = new Int32Array(M(), pX, n).slice();
  // hvor meget mønster mangler der, og passer det, der blev fundet, til fladen?
  const til = new Float32Array(n); for (let i = 0; i < n; i++) if (L[i]) { const j = clamp((i / w | 0) + oy[i], 0, h - 1) * w + clamp(i % w + ox[i], 0, w - 1), f = Math.max(lb[i], 8) / lq[j]; let c = 0; for (let q = 0; q < 3; q++) c += Math.abs(QL[q][j] * f - BL[q][i]); til[i] = oy[i] || ox[i] ? clamp(1.6 - c / 28, 0, 1) * K[j] * clamp((TF[i] - 1.2) / 1.5, 0, 1) * clamp((2 - EQ[j] / Math.max(TF[i], 1.5)) / .5, 0, 1) * clamp((.85 - Math.abs(Math.log(f))) / .3, 0, 1) : 0; }
  let ws = F(i => clamp((.95 - EB[i] / Math.max(TF[i], 1)) / .45, 0, 1) * til[i]); { const b = G(ws, 1.5); ws = F(i => L[i] ? Math.min(ws[i], b[i]) : 0); }
  let wc = new Float32Array(n); if (oy0) { const kp = [0, 1, 2].map(c => F(i => { if (!L[i]) return Q[c][i]; const y = i / w | 0, x = i % w, j = Math.min(bh - 1, (y + .5) * bh / h | 0) * bw + Math.min(bw - 1, (x + .5) * bw / w | 0); return Q[c][clamp(Math.round(y + oy0[j] * h / bh), 0, h - 1) * w + clamp(Math.round(x + ox0[j] * w / bw), 0, w - 1)]; })), EC = energi(ly(kp), en); wc = G(F(i => clamp((.8 - EC[i] / Math.max(TF[i], 1)) / .45, 0, 1) * til[i]), 1.5); }
  const A = new Float32Array(5 * n); for (let i = 0; i < n; i++) { A[i * 5] = 1 - a2[i]; for (let c = 0; c < 3; c++) A[i * 5 + 1 + c] = b2[c][i]; A[i * 5 + 4] = 100 / lq[i]; }
  const N = new Int32Array(4), gv = new Float32Array(4), nab = (q, y) => { const u = (q + .5) / kx - .5, v = (y + .5) / ky - .5, x0 = Math.floor(u), y0 = Math.floor(v), a = u - x0, b = v - y0, xa = clamp(x0, 0, w - 1), xb = clamp(x0 + 1, 0, w - 1), ya = clamp(y0, 0, h - 1) * w, yb = clamp(y0 + 1, 0, h - 1) * w; N[0] = ya + xa; N[1] = ya + xb; N[2] = yb + xa; N[3] = yb + xb; gv[0] = (1 - a) * (1 - b); gv[1] = a * (1 - b); gv[2] = (1 - a) * b; gv[3] = a * b; }, mk = [0, 0, 0, 0], gm = [0, 0, 0, 0], lo = TF.map(x => clamp(3.2 * x + 5, 6, 70));
  // mønstret i ét punkt af billedet: ud[0..2] detaljen, ud[3] vægten i det gættede, ud[4] vægten i det kopierede
  return (q, y, ud) => {
    nab(q, y); let s = 0, c = 0, l = 0, t = 0; for (let p = 0; p < 4; p++) { const j = N[p], g = gv[p]; mk[p] = j; gm[p] = g; s += ws[j] * g; c += wc[j] * g; l += lb[j] * g; t += lo[j] * g; } ud[3] = s; ud[4] = c; ud[0] = ud[1] = ud[2] = 0; if (s < .01 && c < .01) return; const ens = oy[mk[0]] === oy[mk[1]] && oy[mk[0]] === oy[mk[2]] && oy[mk[0]] === oy[mk[3]] && ox[mk[0]] === ox[mk[1]] && ox[mk[0]] === ox[mk[2]] && ox[mk[0]] === ox[mk[3]];
    for (let p = 0; p < (ens ? 1 : 4); p++) { const g = ens ? 1 : gm[p]; if (!g) continue; const sy = clamp(Math.round(y + oy[mk[p]] * ky), 0, H - 1), sx = clamp(Math.round(q + ox[mk[p]] * kx), 0, W - 1), o = (sy * W + sx) * 4; nab(sx, sy); let a = 0, b0 = 0, b1 = 0, b3 = 0, f = 0; for (let r = 0; r < 4; r++) { const j = N[r] * 5, z = gv[r]; a += A[j] * z; b0 += A[j + 1] * z; b1 += A[j + 2] * z; b3 += A[j + 3] * z; f += A[j + 4] * z; } ud[0] += (a * I[o] - b0) * f * g; ud[1] += (a * I[o + 1] - b1) * f * g; ud[2] += (a * I[o + 2] - b3) * f * g; }
    l = Math.max(l, 8) / 100; for (let r = 0; r < 3; r++) ud[r] = clamp(ud[r] * l, -t, t);
  };
}
async function udfyld(im, lille, maske) { // im: fuld størrelse, lille: samme udsnit i modellens størrelse, maske: 1 = væk
  const s = await udfyldModel(), W = im.width, H = im.height, w = lille.width, h = lille.height, n = w * h, L0 = new Float32Array(n); post({ type: 'udfylder', px: n });
  for (let y = 0; y < H; y++) { const Y = Math.min(h - 1, (y + .5) * h / H | 0) * w; for (let x = 0; x < W; x++) if (maske[y * W + x]) L0[Y + Math.min(w - 1, (x + .5) * w / W | 0)] = 1; }
  // formindsk selv, og spring det røde over: ellers smitter tingens farver af på kanten, og så tror modellen, at den stadig er der
  const L = ekstrem(L0, w, h, 1, true), x = new Float32Array(4 * n), Q = new Float32Array(3 * n), B = new Float32Array(3 * n), ned = W > w * 1.15;
  if (ned) { const v = new Float32Array(n); for (let y = 0; y < H; y++) { const Y = Math.min(h - 1, (y + .5) * h / H | 0) * w; for (let q = 0; q < W; q++) { const i = y * W + q; if (maske[i]) continue; const o = Y + Math.min(w - 1, (q + .5) * w / W | 0); v[o]++; for (let c = 0; c < 3; c++) Q[o * 3 + c] += im.data[i * 4 + c]; } } for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) Q[i * 3 + c] = v[i] ? Q[i * 3 + c] / v[i] : lille.data[i * 4 + c]; }
  else for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) Q[i * 3 + c] = lille.data[i * 4 + c];
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) x[c * n + i] = L[i] ? 0 : Q[i * 3 + c] / 255; x[3 * n + i] = L[i] ? 1 : 0; }
  const r = (await s.run({ ind: new ort.Tensor('float32', x, [1, 4, h, w]), ...matricer(w / 8, h / 8) })).ud.data;
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) B[i * 3 + c] = L[i] ? clamp(r[c * n + i] * 255, 0, 255) : Q[i * 3 + c];
  // modellen laver af og til små regnbuefarvede prikker: glat farven (ikke lyset) mellem steder, der er lige lyse
  for (let g = 0; g < 2; g++) { const N0 = B.slice(), ly = i => N0[i * 3] * .3 + N0[i * 3 + 1] * .59 + N0[i * 3 + 2] * .11; for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const i = y * w + q; if (!L[i]) continue; const l = ly(i); let s0 = 0, r0 = 0, b0 = 0; for (let e = -4; e <= 4; e += 2) for (let f = -4; f <= 4; f += 2) { const Y = clamp(y + e, 0, h - 1), X = clamp(q + f, 0, w - 1), j = Y * w + X, z = ly(j), t = 1 / (1 + ((z - l) / 14) ** 2); s0 += t; r0 += (N0[j * 3] - z) * t; b0 += (N0[j * 3 + 2] - z) * t; } const R = l + r0 / s0, U = l + b0 / s0; B[i * 3] = clamp(R, 0, 255); B[i * 3 + 2] = clamp(U, 0, 255); B[i * 3 + 1] = clamp((l - R * .3 - U * .11) / .59, 0, 255); } }
  // sy hullet sammen af ægte stykker: hvert punkt får en forskydning til et sted i billedet, der ligner modellens forslag
  const k = W / w, ky = H / h; let oy = null, ox = null; if (k > .9) try { const m = await syModul(), e = m.exports; e.nulstil(); const pQ = e.tag(n * 12), pB = e.tag(n * 12), pL = e.tag(n), pY = e.tag(n * 4), pX = e.tag(n * 4), M = () => e.memory.buffer; new Float32Array(M(), pQ, n * 3).set(Q); new Float32Array(M(), pB, n * 3).set(B); const l = new Uint8Array(M(), pL, n); for (let i = 0; i < n; i++) l[i] = L[i] ? 1 : 0; if (e.sy(w, h, pQ, pB, pL, pY, pX, 45, 35, 1, .7, 14, 2) > 1) { oy = new Int32Array(M(), pY, n).slice(); ox = new Int32Array(M(), pX, n).slice(); } } catch (f) { console.warn('sy', f); }
  const kopi = new Float32Array(3 * n), R = new Float32Array(3 * n), tryg = new Float32Array(n), ro = new Float32Array(n);
  if (oy) {
    for (let i = 0; i < n; i++) { const j = clamp((i / w | 0) + oy[i], 0, h - 1) * w + clamp(i % w + ox[i], 0, w - 1); for (let c = 0; c < 3; c++) kopi[i * 3 + c] = Q[j * 3 + c]; }
    const kanal = (A, c) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = A[i * 3 + c]; return a; }, lb = new Float32Array(n), lk = new Float32Array(n), e2 = new Float32Array(n);
    for (let c = 0; c < 3; c++) { // lys og farve i store træk fra modellen, alt det fine fra de ægte stykker
      const b = kanal(B, c), q = kanal(kopi, c), d = b.map((x, i) => x - q[i]), g = gaus(d, w, h, 6), s = gaus(d.map((x, i) => g[i] - x), w, h, 2); for (let i = 0; i < n; i++) { R[i * 3 + c] = g[i]; lb[i] += b[i] / 3; lk[i] += (q[i] + g[i]) / 3; e2[i] += Math.abs(s[i]) / 3; } }
    // hvor passer stykkerne? En revne på en rolig flade tæller meget, uro i blade gør ikke; kanter og ting overlades til modellen
    const f0 = gaus(lk.map((x, i) => x - lb[i]), w, h, .8).map(Math.abs), bl = gaus(lb, w, h, 3), uro = gaus(lb.map((x, i) => (x - bl[i]) ** 2), w, h, 5), d1 = ekstrem(f0, w, h, 1, true), f1 = gaus(d1.map((x, i) => x / (4.5 + 1.5 * Math.sqrt(Math.max(0, uro[i])))), w, h, 2.2), f2 = gaus(ekstrem(e2, w, h, 1, true), w, h, 2.2);
    const F = f1.map((x, i) => Math.max(x / .62, f2[i] / 7)), pen = new Float32Array(n), set_ = new Uint8Array(n);
    // et stykke, der er forkert ét sted, er tit forkert det hele, og små løse stumper er sjældent rigtige: døm stykke for stykke
    for (let i = 0; i < n; i++) if (L[i] && !set_[i]) { const q = [i]; set_[i] = 1; let sum = 0; for (let a = 0; a < q.length; a++) { const j = q[a], x = j % w; sum += F[j]; for (const [z, ok] of [[j - 1, x > 0], [j + 1, x < w - 1], [j - w, j >= w], [j + w, j < n - w]]) if (ok && L[z] && !set_[z] && oy[z] === oy[i] && ox[z] === ox[i]) { set_[z] = 1; q.push(z); } } const p = sum / q.length * 1.15 + clamp((90 - q.length) / 90, 0, 1) * .35; for (const j of q) pen[j] = p; }
    const pb = gaus(pen, w, h, 1.5); for (let i = 0; i < n; i++) { const f = Math.max(F[i], pb[i]); tryg[i] = 1 - ss(.8, 1.35, f); ro[i] = clamp(1.5 - .55 * f, .2, .9); }
  }
  // resten: modellens forslag tegnet skarpt op, med korn fra de ægte stykker. Uden skarphedsmodellen bruges det bløde forslag
  let sk = null, sa = null, lp = null; try { const bl = ekstrem(L, w, h, 1, true), z = await skarpt(B, w, h, bl.map((v, i) => v && tryg[i] < .998 ? 1 : 0)); if (z) { sk = z; sa = opløs(z, k); if (oy) lp = lavpas(im.data, W, H, maske, Math.max(1, k * .5)); } } catch (f) { console.warn('skarp', f); }
  let mø = null; try { mø = await mønster(im.data, W, H, maske, B, w, h, oy, ox); } catch (f) { console.warn('mønster', f); }
  const Mø = new Float32Array(5);
  // blød kant om hullet, regnet i modellens størrelse for at spare hukommelse
  const kant = gaus(L0, w, h, .7), ud = new Uint8ClampedArray(W * H * 4), C = new Float32Array(3), E = new Float32Array(3), U = new Float32Array(3), I = im.data;
  for (let y = 0; y < H; y++) { const v = (y + .5) / ky - .5, y0 = Math.floor(v), b = v - y0, ya = clamp(y0, 0, h - 1) * w, yb = clamp(y0 + 1, 0, h - 1) * w; for (let q = 0; q < W; q++) {
    const u = (q + .5) / k - .5, x0 = Math.floor(u), a = u - x0, xa = clamp(x0, 0, w - 1), xb = clamp(x0 + 1, 0, w - 1), i = y * W + q, N = [ya + xa, ya + xb, yb + xa, yb + xb]; if (!L[N[0]] && !L[N[1]] && !L[N[2]] && !L[N[3]]) continue;
    const g0 = (1 - a) * (1 - b), g1 = a * (1 - b), g2 = (1 - a) * b, g3 = a * b, al = maske[i] ? 1 : Math.min(1, 1.9 * (kant[N[0]] * g0 + kant[N[1]] * g1 + kant[N[2]] * g2 + kant[N[3]] * g3)); if (al < .004) continue;
    const t = oy ? tryg[N[0]] * g0 + tryg[N[1]] * g1 + tryg[N[2]] * g2 + tryg[N[3]] * g3 : 0; C[0] = C[1] = C[2] = 0; U[0] = U[1] = U[2] = 0; let fk = 1; if (mø) { mø(q, y, Mø); fk = 1 - Mø[3]; const z = Mø[3] * (1 - t) + Mø[4] * t; for (let c = 0; c < 3; c++) C[c] = Mø[c] * z; }
    if (oy) for (let p = 0; p < 4; p++) { const g = p === 0 ? g0 : p === 1 ? g1 : p === 2 ? g2 : g3, j = N[p]; if (!g) continue; const o = (clamp(Math.round(y + oy[j] * ky), 0, H - 1) * W + clamp(Math.round(q + ox[j] * k), 0, W - 1)) * 4; U[0] += I[o] * g; U[1] += I[o + 1] * g; U[2] += I[o + 2] * g; }
    if (t > .004) { aflæs(R, w, h, u, v, E); for (let c = 0; c < 3; c++) C[c] += (U[c] + E[c]) * t; }
    if (t < .996) { const su = sk ? u - sk.x0 : -1, sv = sk ? v - sk.y0 : -1; if (sk && su > -.5 && sv > -.5 && su < sk.b - .5 && sv < sk.l - .5) {
        aflæs(sa.A, sa.b, sa.l, (su + .5) * sa.f - .5, (sv + .5) * sa.f - .5, E); for (let c = 0; c < 3; c++) C[c] += clamp(E[c], 0, 255) * (1 - t); aflæs(sk.ret, sk.b, sk.l, su, sv, E); for (let c = 0; c < 3; c++) C[c] += E[c] * (1 - t);
        if (oy) { const z = (ro[N[0]] * g0 + ro[N[1]] * g1 + ro[N[2]] * g2 + ro[N[3]] * g3) * (1 - t); E[0] = E[1] = E[2] = 0; for (let p = 0; p < 4; p++) { const g = p === 0 ? g0 : p === 1 ? g1 : p === 2 ? g2 : g3, j = N[p]; if (!g) continue; const o = (clamp(Math.round(y + oy[j] * ky), 0, H - 1) * W + clamp(Math.round(q + ox[j] * k), 0, W - 1)) * 3; E[0] += lp[o] * g; E[1] += lp[o + 1] * g; E[2] += lp[o + 2] * g; } for (let c = 0; c < 3; c++) C[c] += clamp(U[c] - E[c], -14, 14) * z * fk; }
      } else { aflæs(B, w, h, u, v, E); for (let c = 0; c < 3; c++) C[c] += E[c] * (1 - t); if (oy) { const z = (ro[N[0]] * g0 + ro[N[1]] * g1 + ro[N[2]] * g2 + ro[N[3]] * g3) * (1 - t); aflæs(kopi, w, h, u, v, E); for (let c = 0; c < 3; c++) C[c] += clamp(U[c] - E[c], -22, 22) * z * fk; } } }
    ud[i * 4] = C[0]; ud[i * 4 + 1] = C[1]; ud[i * 4 + 2] = C[2]; ud[i * 4 + 3] = al * 255 + .5;
  } }
  return ud;
}
let syM = null; const syModul = () => syM ||= fetch('sy.wasm').then(r => { if (!r.ok) throw new Error('sy.wasm mangler'); return r.arrayBuffer(); }).then(b => WebAssembly.instantiate(b)).then(r => r.instance).catch(e => { syM = null; throw e; });
function gaus(a, w, h, s) { // rigtig gaussisk sløring af én kanal
  const r = Math.max(1, Math.ceil(s * 2.6)), g = []; let t = 0; for (let i = -r; i <= r; i++) { g.push(Math.exp(-i * i / (2 * s * s))); t += g[i + r]; } for (let i = 0; i < g.length; i++) g[i] /= t; const b = new Float32Array(w * h), c = new Float32Array(w * h);
  const l = new Float32Array(w + 2 * r); for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w + 2 * r; x++) l[x] = a[o + clamp(x - r, 0, w - 1)]; for (let x = 0; x < w; x++) { let z = 0; for (let i = 0; i <= 2 * r; i++) z += l[x + i] * g[i]; b[o + x] = z; } }
  for (let y = 0; y < h; y++) { const o = y * w; for (let i = -r; i <= r; i++) { const q = clamp(y + i, 0, h - 1) * w, f = g[i + r]; for (let x = 0; x < w; x++) c[o + x] += b[q + x] * f; } } return c;
}

let kø = Promise.resolve();
self.onmessage = e => { const d = e.data; kø = kø.then(async () => {
  try {
    if (d.op === 'se') { set = null; await se(d.im); return post({ id: d.id, ok: 1 }); }
    if (d.op === 'fang') { const r = await fang(d.streg, d.w, d.h); return post({ id: d.id, ok: 1, r }, r ? [r.maske.buffer] : []); }
    if (d.op === 'hent') { await udfyldModel(); await skarpModel().catch(() => {}); return post({ id: d.id, ok: 1 }); }
    if (d.op === 'udfyld') { const r = await udfyld(d.im, d.lille, d.maske); return post({ id: d.id, ok: 1, data: r }, [r.buffer]); }
    if (d.op === 'skaerp') { const r = await skærp(d.im, d.mere, d.ansigter); return post({ id: d.id, ok: 1, ...r }, [r.data.buffer]); }
    if (d.op === 'visk') { const r = visk(d.im, d.maske, a => post({ type: 'visk', andel: a })); return post({ id: d.id, ok: 1, data: r }, [r.buffer]); }
    throw new Error('Ukendt opgave');
  } catch (f) { post({ id: d.id, fejl: String(f && f.message || f) }); }
}); };
