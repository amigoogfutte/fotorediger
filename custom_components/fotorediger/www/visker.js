/* Viskeren: kører for sig selv, så dens hukommelse kan gives fri igen.
   "fang"   finder hele tingen ud fra en streg (MobileSAM)
   "udfyld" finder på, hvad der er bagved (LaMa), og syr det derefter sammen af ægte stykker af billedet (sy.wasm, kilde/sy.c),
            så fliser, brosten og blade bliver skarpe i stedet for slørede.
            Dér, hvor intet ægte stykke passer (en dør, en kant), tegnes modellens eget forslag skarpt op (Real-ESRGAN) */
'use strict';
importScripts('ai.js');
const DELE = 3, UDSTR = 53389506; Object.assign(STR, { fang: 10979027, fangp: 4408754, skarp: 2449693 });
const V = {};
const klarV = (navn, lav) => V[navn] ||= (async () => { await startOrt(); return ort.InferenceSession.create(await lav(), { executionProviders: ['wasm'], graphOptimizationLevel: navn === 'udfyld' ? 'disabled' : 'all', enableCpuMemArena: false, enableMemPattern: false }); })().catch(e => { V[navn] = null; throw e; });
const fangModel = navn => klarV(navn, async () => pakUd(await hent('modeller/' + navn + '.w8', 'fang', STR[navn])));
const skarpModel = () => klarV('skarp', async () => pakUd(await hent('modeller/skarp.w8', 'skarp', STR.skarp)));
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
  const s = await skarpModel(), p = 14; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(w - 1, x1 + p); y1 = Math.min(h - 1, y1 + p); const b = x1 - x0 + 1, l = y1 - y0 + 1, n = b * l, T = new Float32Array(3 * n);
  for (let y = 0; y < l; y++) for (let x = 0; x < b; x++) for (let c = 0; c < 3; c++) T[c * n + y * b + x] = B[((y + y0) * w + x + x0) * 3 + c] / 255;
  const r = (await s.run({ ind: new ort.Tensor('float32', T, [1, 3, l, b]) })).ud.data, N = 16 * n, lav = new Float32Array(3 * n);
  for (let c = 0; c < 3; c++) for (let y = 0; y < l * 4; y++) for (let x = 0; x < b * 4; x++) { const i = c * N + y * b * 4 + x, v = r[i] = clamp(r[i] * 255, 0, 255); lav[((y >> 2) * b + (x >> 2)) * 3 + c] += v / 16; }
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
  // blød kant om hullet, regnet i modellens størrelse for at spare hukommelse
  const kant = gaus(L0, w, h, .7), ud = new Uint8ClampedArray(W * H * 4), C = new Float32Array(3), E = new Float32Array(3), U = new Float32Array(3), I = im.data;
  for (let y = 0; y < H; y++) { const v = (y + .5) / ky - .5, y0 = Math.floor(v), b = v - y0, ya = clamp(y0, 0, h - 1) * w, yb = clamp(y0 + 1, 0, h - 1) * w; for (let q = 0; q < W; q++) {
    const u = (q + .5) / k - .5, x0 = Math.floor(u), a = u - x0, xa = clamp(x0, 0, w - 1), xb = clamp(x0 + 1, 0, w - 1), i = y * W + q, N = [ya + xa, ya + xb, yb + xa, yb + xb]; if (!L[N[0]] && !L[N[1]] && !L[N[2]] && !L[N[3]]) continue;
    const g0 = (1 - a) * (1 - b), g1 = a * (1 - b), g2 = (1 - a) * b, g3 = a * b, al = maske[i] ? 1 : Math.min(1, 1.9 * (kant[N[0]] * g0 + kant[N[1]] * g1 + kant[N[2]] * g2 + kant[N[3]] * g3)); if (al < .004) continue;
    const t = oy ? tryg[N[0]] * g0 + tryg[N[1]] * g1 + tryg[N[2]] * g2 + tryg[N[3]] * g3 : 0; C[0] = C[1] = C[2] = 0; U[0] = U[1] = U[2] = 0;
    if (oy) for (let p = 0; p < 4; p++) { const g = p === 0 ? g0 : p === 1 ? g1 : p === 2 ? g2 : g3, j = N[p]; if (!g) continue; const o = (clamp(Math.round(y + oy[j] * ky), 0, H - 1) * W + clamp(Math.round(q + ox[j] * k), 0, W - 1)) * 4; U[0] += I[o] * g; U[1] += I[o + 1] * g; U[2] += I[o + 2] * g; }
    if (t > .004) { aflæs(R, w, h, u, v, E); for (let c = 0; c < 3; c++) C[c] += (U[c] + E[c]) * t; }
    if (t < .996) { const su = sk ? u - sk.x0 : -1, sv = sk ? v - sk.y0 : -1; if (sk && su > -.5 && sv > -.5 && su < sk.b - .5 && sv < sk.l - .5) {
        aflæs(sa.A, sa.b, sa.l, (su + .5) * sa.f - .5, (sv + .5) * sa.f - .5, E); for (let c = 0; c < 3; c++) C[c] += clamp(E[c], 0, 255) * (1 - t); aflæs(sk.ret, sk.b, sk.l, su, sv, E); for (let c = 0; c < 3; c++) C[c] += E[c] * (1 - t);
        if (oy) { const z = (ro[N[0]] * g0 + ro[N[1]] * g1 + ro[N[2]] * g2 + ro[N[3]] * g3) * (1 - t); E[0] = E[1] = E[2] = 0; for (let p = 0; p < 4; p++) { const g = p === 0 ? g0 : p === 1 ? g1 : p === 2 ? g2 : g3, j = N[p]; if (!g) continue; const o = (clamp(Math.round(y + oy[j] * ky), 0, H - 1) * W + clamp(Math.round(q + ox[j] * k), 0, W - 1)) * 3; E[0] += lp[o] * g; E[1] += lp[o + 1] * g; E[2] += lp[o + 2] * g; } for (let c = 0; c < 3; c++) C[c] += clamp(U[c] - E[c], -14, 14) * z; }
      } else { aflæs(B, w, h, u, v, E); for (let c = 0; c < 3; c++) C[c] += E[c] * (1 - t); if (oy) { const z = (ro[N[0]] * g0 + ro[N[1]] * g1 + ro[N[2]] * g2 + ro[N[3]] * g3) * (1 - t); aflæs(kopi, w, h, u, v, E); for (let c = 0; c < 3; c++) C[c] += clamp(U[c] - E[c], -22, 22) * z; } } }
    ud[i * 4] = C[0]; ud[i * 4 + 1] = C[1]; ud[i * 4 + 2] = C[2]; ud[i * 4 + 3] = al * 255 + .5;
  } }
  return ud;
}
let syM = null; const syModul = () => syM ||= fetch('sy.wasm').then(r => { if (!r.ok) throw new Error('sy.wasm mangler'); return r.arrayBuffer(); }).then(b => WebAssembly.instantiate(b)).then(r => r.instance).catch(e => { syM = null; throw e; });
function gaus(a, w, h, s) { // rigtig gaussisk sløring af én kanal
  const r = Math.max(1, Math.ceil(s * 2.6)), g = []; let t = 0; for (let i = -r; i <= r; i++) { g.push(Math.exp(-i * i / (2 * s * s))); t += g[i + r]; } for (let i = 0; i < g.length; i++) g[i] /= t; const b = new Float32Array(w * h), c = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let z = 0; for (let i = -r; i <= r; i++) z += a[y * w + clamp(x + i, 0, w - 1)] * g[i + r]; b[y * w + x] = z; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let z = 0; for (let i = -r; i <= r; i++) z += b[clamp(y + i, 0, h - 1) * w + x] * g[i + r]; c[y * w + x] = z; } return c;
}

let kø = Promise.resolve();
self.onmessage = e => { const d = e.data; kø = kø.then(async () => {
  try {
    if (d.op === 'se') { set = null; await se(d.im); return post({ id: d.id, ok: 1 }); }
    if (d.op === 'fang') { const r = await fang(d.streg, d.w, d.h); return post({ id: d.id, ok: 1, r }, r ? [r.maske.buffer] : []); }
    if (d.op === 'hent') { await udfyldModel(); await skarpModel().catch(() => {}); return post({ id: d.id, ok: 1 }); }
    if (d.op === 'udfyld') { const r = await udfyld(d.im, d.lille, d.maske); return post({ id: d.id, ok: 1, data: r }, [r.buffer]); }
    if (d.op === 'visk') { const r = visk(d.im, d.maske, a => post({ type: 'visk', andel: a })); return post({ id: d.id, ok: 1, data: r }, [r.buffer]); }
    throw new Error('Ukendt opgave');
  } catch (f) { post({ id: d.id, fejl: String(f && f.message || f) }); }
}); };
