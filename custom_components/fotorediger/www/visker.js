/* Viskeren: kører for sig selv, så dens hukommelse kan gives fri igen.
   "fang"   finder hele tingen ud fra en streg (MobileSAM)
   "udfyld" finder på, hvad der er bagved (LaMa), og lægger billedets egen skarphed og korn på */
'use strict';
importScripts('ai.js');
const DELE = 3, UDSTR = 53389506; Object.assign(STR, { fang: 10979027, fangp: 4408754 });
const V = {};
const klarV = (navn, lav) => V[navn] ||= (async () => { await startOrt(); return ort.InferenceSession.create(await lav(), { executionProviders: ['wasm'], graphOptimizationLevel: navn === 'udfyld' ? 'disabled' : 'all', enableCpuMemArena: false, enableMemPattern: false }); })().catch(e => { V[navn] = null; throw e; });
const fangModel = navn => klarV(navn, async () => pakUd(await hent('modeller/' + navn + '.w8', 'fang', STR[navn])));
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
  return { pt, ryg };
}
function øer(A, w, h, v) { // sammenhængende områder med værdien v
  const set_ = new Uint8Array(w * h), ud = []; for (let i = 0; i < A.length; i++) if (!set_[i] && (A[i] > .5) === v) { const k = [i]; set_[i] = 1; for (let n = 0; n < k.length; n++) { const j = k[n], x = j % w; for (const [q, ok] of [[j - 1, x > 0], [j + 1, x < w - 1], [j - w, j >= w], [j + w, j < w * (h - 1)]]) if (ok && !set_[q] && (A[q] > .5) === v) { set_[q] = 1; k.push(q); } } ud.push(k); } return ud;
}
async function fang(S0, w0, h0) {
  const f = Math.max(1, Math.max(w0, h0) / 768), w = Math.round(w0 / f), h = Math.round(h0 / f), P = new Uint8Array(w * h); let nP = 0;
  for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) if (S0[y * w0 + x] > 60) P[Math.min(h - 1, y / f | 0) * w + Math.min(w - 1, x / f | 0)] = 1; for (const v of P) nP += v;
  const { pt, ryg } = indre(P, w, h); if (!pt.length || !set) return null; const s = await fangModel('fangp'), k = 1024 / Math.max(w, h);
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
  for (let i = 0; i < P.length; i++) if (P[i]) A[i] = 1; const R = Math.max(2, Math.round(.006 * Math.max(w, h)));
  A = ekstrem(ekstrem(A, w, h, R, true), w, h, R, false); let nA = 0; for (const v of A) nA += v;
  for (const o of øer(A, w, h, true)) if (o.length < .004 * nA && !o.some(i => P[i])) for (const i of o) A[i] = 0;
  for (const o of øer(A, w, h, false)) if (o.length < .012 * nA) for (const i of o) A[i] = 1;
  const B = boks(A, w, h, R), ud = new Uint8Array(w * h); for (let i = 0; i < ud.length; i++) ud[i] = clamp((B[i] - .04) * 1200, 0, 255); return { maske: ud, w, h };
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
  // modellen arbejder i lav opløsning. Find for hvert sted et lignende sted i billedet, og lån kun dets fine korn og struktur
  const k = W / w, ky = H / h, nn = new Int32Array(n), co = new Float32Array(n).fill(1e9), PR = 3, fin = k > 1.08; for (let i = 0; i < n; i++) nn[i] = i;
  if (fin) {
    const D = ekstrem(L, w, h, PR + 1, true), gyld = new Uint8Array(n), kil = [], mål = []; for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const i = y * w + q; if (!D[i] && q >= PR && y >= PR && q < w - PR && y < h - PR) { gyld[i] = 1; kil.push(i); } if (L[i]) mål.push(i); }
    if (kil.length > 50) {
      let sd = 777; const rnd = m => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return (sd >> 8) % m; };
      const dist = (i, j, b) => { const X = i % w, Y = i / w | 0, dx = j % w - X, dy = (j / w | 0) - Y; let t = (dx * dx + dy * dy * 2) * .012; for (let e = -PR; e <= PR; e++) { const yy = Y + e; if (yy < 0 || yy >= h) continue; for (let f = -PR; f <= PR; f++) { const xx = X + f; if (xx < 0 || xx >= w) continue; const p = (yy * w + xx) * 3, q = (j + e * w + f) * 3, a = B[p] - Q[q], b1 = B[p + 1] - Q[q + 1], c = B[p + 2] - Q[q + 2]; t += a * a + b1 * b1 + c * c; } if (t > b) return t; } return t; };
      for (const i of mål) { nn[i] = kil[rnd(kil.length)]; co[i] = dist(i, nn[i], 1e18); }
      for (let it = 0; it < 5; it++) { const frem = !(it & 1), d = frem ? -1 : 1; for (let t = 0; t < mål.length; t++) { const i = mål[frem ? t : mål.length - 1 - t], X = i % w, Y = i / w | 0; let b = co[i], q = nn[i];
        const prøv = c => { if (c >= 0 && c < n && gyld[c] && c !== q) { const z = dist(i, c, b); if (z < b) { b = z; q = c; } } };
        if (X + d >= 0 && X + d < w && L[i + d]) prøv(nn[i + d] - d); if (Y + d >= 0 && Y + d < h && L[i + d * w]) prøv(nn[i + d * w] - d * w);
        for (let R = Math.max(w, h) >> 1; R >= 1; R >>= 1) prøv(clamp((q / w | 0) + rnd(2 * R + 1) - R, PR, h - PR - 1) * w + clamp(q % w + rnd(2 * R + 1) - R, PR, w - PR - 1)); co[i] = b; nn[i] = q; } }
    }
  }
  // blød kant om hullet
  const rb = Math.max(1, Math.round(k * .8)); let a = new Float32Array(W * H); for (let i = 0; i < a.length; i++) a[i] = maske[i] ? 1 : 0; a = boks(boks(a, W, H, rb), W, H, rb);
  const ud = new Uint8ClampedArray(W * H * 4), C = new Float32Array(3), E = new Float32Array(3), I = im.data; let hs = 1;
  for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) {
    const i = y * W + q; let al = Math.min(1, a[i] * 2); if (al < .004) continue; const u = (q + .5) / k - .5, v = (y + .5) / ky - .5; aflæs(B, w, h, u, v, C);
    if (fin) { hs = (Math.imul(hs, 1664525) + 1013904223) | 0; const p1 = (hs >>> 8 & 1023) / 1024, p2 = (hs >>> 19 & 1023) / 1024, cx = clamp(Math.floor(u + p1), 0, w - 1), cy = clamp(Math.floor(v + p2), 0, h - 1), j = cy * w + cx, m = nn[j], X = Math.round(q + (m % w - cx) * k), Y = Math.round(y + ((m / w | 0) - cy) * ky);
      if (X >= 0 && Y >= 0 && X < W && Y < H && !maske[Y * W + X]) { aflæs(Q, w, h, (X + .5) / k - .5, (Y + .5) / ky - .5, E); const g = L[j] ? Math.exp(-Math.max(0, co[j] / 147 - 60) / 500) : 1, o = (Y * W + X) * 4; for (let c = 0; c < 3; c++) C[c] += clamp(I[o + c] - E[c], -90, 90) * g; } }
    ud[i * 4] = C[0]; ud[i * 4 + 1] = C[1]; ud[i * 4 + 2] = C[2]; ud[i * 4 + 3] = al * 255 + .5;
  }
  return ud;
}

let kø = Promise.resolve();
self.onmessage = e => { const d = e.data; kø = kø.then(async () => {
  try {
    if (d.op === 'se') { set = null; await se(d.im); return post({ id: d.id, ok: 1 }); }
    if (d.op === 'fang') { const r = await fang(d.streg, d.w, d.h); return post({ id: d.id, ok: 1, r }, r ? [r.maske.buffer] : []); }
    if (d.op === 'hent') { await udfyldModel(); return post({ id: d.id, ok: 1 }); }
    if (d.op === 'udfyld') { const r = await udfyld(d.im, d.lille, d.maske); return post({ id: d.id, ok: 1, data: r }, [r.buffer]); }
    if (d.op === 'visk') { const r = visk(d.im, d.maske, a => post({ type: 'visk', andel: a })); return post({ id: d.id, ok: 1, data: r }, [r.buffer]); }
    throw new Error('Ukendt opgave');
  } catch (f) { post({ id: d.id, fejl: String(f && f.message || f) }); }
}); };
