/* AI-hjælper: kører i baggrunden (Web Worker), kun på telefonen/computeren selv.
   Finder motiv, dybde, himmel og ansigter. Alle masker leveres som Uint8 i samme størrelse som "guiden". */
'use strict';
let ortKlar = null;
const S = {};                       // indlæste modeller
const post = (m, t) => self.postMessage(m, t || []);

function startOrt() {
  if (!ortKlar) ortKlar = new Promise((ok, fejl) => {
    try {
      importScripts('ort/ort.wasm.min.js');
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = new URL('ort/', self.location.href).href;
      ok();
    } catch (e) { fejl(e); }
  });
  return ortKlar;
}

async function hent(url, navn, total, fra = 0) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Kunne ikke hente ' + url);
  if (!r.body || !r.body.getReader) return new Uint8Array(await r.arrayBuffer());
  const rd = r.body.getReader(), dele = []; let n = 0;
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    dele.push(value); n += value.length;
    if (total) post({ type: 'hentning', navn, andel: Math.min(1, (fra + n) / total) });
  }
  const ud = new Uint8Array(n); let o = 0; for (const d of dele) { ud.set(d, o); o += d.length; }
  return ud;
}

// Vægtene ligger som hele tal (8 bit, eller 16 med "b": 2) pr. kanal for at fylde mindre; her pakkes filen ud til en almindelig ONNX-model.
function pakUd(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), hl = dv.getUint32(0, true);
  const hdr = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + hl))), ud = new Uint8Array(hdr.n); let p = 4 + hl, o = 0;
  for (const [før, k, m] of hdr.t) {
    ud.set(b.subarray(p, p + før), o); p += før; o += før;
    const f = new Float32Array(k * m), B = hdr.b || 1, q = B === 2 ? new Int16Array(b.slice(p + k * 4, p + k * 4 + k * m * 2).buffer) : new Int8Array(b.buffer, b.byteOffset + p + k * 4, k * m);
    for (let i = 0, j = 0; i < k; i++) { const s = dv.getFloat32(p + i * 4, true); for (const e = j + m; j < e; j++) f[j] = q[j] * s; }
    ud.set(new Uint8Array(f.buffer), o); o += f.byteLength; p += k * 4 + k * m * B;
  }
  ud.set(b.subarray(p), o); return ud;
}

const STR = {motiv: 1230572, dybde: 17366685, ansigt: 667699, ansigtfind: 160674, himmel: 1188915};
function model(navn) {
  if (!S[navn]) S[navn] = (async () => {
    await startOrt();
    return ort.InferenceSession.create(pakUd(await hent('modeller/' + navn + '.w8', navn, STR[navn])), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  })().catch(e => { S[navn] = null; throw e; });
  return S[navn];
}

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/* ---------- billed-hjælpere ---------- */
// Udsnit (evt. roteret) af RGBA til N×N float. Punkt = c + R(vinkel)·(u-.5)*størrelse
function udsnit(im, cx, cy, sw, sh, rot, NW, NH) {
  const { data, width: W, height: H } = im, ud = new Float32Array(NW * NH * 3), c = Math.cos(rot), s = Math.sin(rot);
  const step = Math.max(1, Math.floor(Math.min(sw / NW, sh / NH)));      // enkel nedskalering uden flimmer
  const ns = Math.min(4, step);
  for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) {
    let r = 0, g = 0, b = 0;
    for (let a = 0; a < ns; a++) for (let e = 0; e < ns; e++) {
      const u = ((i + (a + .5) / ns) / NW - .5) * sw, v = ((j + (e + .5) / ns) / NH - .5) * sh;
      const x = cx + u * c - v * s - .5, y = cy + u * s + v * c - .5;
      const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
      const X0 = clamp(x0, 0, W - 1), X1 = clamp(x0 + 1, 0, W - 1), Y0 = clamp(y0, 0, H - 1) * W, Y1 = clamp(y0 + 1, 0, H - 1) * W;
      const A = (Y0 + X0) * 4, B = (Y0 + X1) * 4, C = (Y1 + X0) * 4, D = (Y1 + X1) * 4;
      const wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wc = (1 - fx) * fy, wd = fx * fy;
      r += data[A] * wa + data[B] * wb + data[C] * wc + data[D] * wd;
      g += data[A + 1] * wa + data[B + 1] * wb + data[C + 1] * wc + data[D + 1] * wd;
      b += data[A + 2] * wa + data[B + 2] * wb + data[C + 2] * wc + data[D + 2] * wd;
    }
    const k = (j * NW + i) * 3, q = 1 / (ns * ns * 255); ud[k] = r * q; ud[k + 1] = g * q; ud[k + 2] = b * q;
  }
  return ud;
}
const helt = (im, N) => udsnit(im, im.width / 2, im.height / 2, im.width, im.height, 0, N, N);
function chw(a, N, mean, std) {
  const n = N * N, o = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) o[c * n + i] = (a[i * 3 + c] - mean[c]) / std[c];
  return o;
}
const MEAN = [.485, .456, .406], STD = [.229, .224, .225];

function skaler(a, w, h, W, H) {
  const o = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    const y = clamp((j + .5) * h / H - .5, 0, h - 1), y0 = y | 0, y1 = Math.min(h - 1, y0 + 1), fy = y - y0;
    for (let i = 0; i < W; i++) {
      const x = clamp((i + .5) * w / W - .5, 0, w - 1), x0 = x | 0, x1 = Math.min(w - 1, x0 + 1), fx = x - x0;
      o[j * W + i] = (a[y0 * w + x0] * (1 - fx) + a[y0 * w + x1] * fx) * (1 - fy) + (a[y1 * w + x0] * (1 - fx) + a[y1 * w + x1] * fx) * fy;
    }
  }
  return o;
}
// Kasse-middel med normaliseret kant
function boks(a, w, h, r) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let s = 0, n = 0; const R = y * w;
    for (let x = 0; x < Math.min(r, w); x++) { s += a[R + x]; n++; }
    for (let x = 0; x < w; x++) { if (x + r < w) { s += a[R + x + r]; n++; } if (x - r - 1 >= 0) { s -= a[R + x - r - 1]; n--; } t[R + x] = s / n; }
  }
  const s = new Float32Array(w); let n = 0;
  for (let y = 0; y < Math.min(r, h); y++) { for (let x = 0; x < w; x++) s[x] += t[y * w + x]; n++; }
  for (let y = 0; y < h; y++) {
    if (y + r < h) { for (let x = 0; x < w; x++) s[x] += t[(y + r) * w + x]; n++; }
    if (y - r - 1 >= 0) { for (let x = 0; x < w; x++) s[x] -= t[(y - r - 1) * w + x]; n--; }
    for (let x = 0; x < w; x++) o[y * w + x] = s[x] / n;
  }
  return o;
}
// Farve-styret filter: lægger en grov maske til billedets rigtige kanter
function guidet(G, p, w, h, r, eps) {
  const n = w * h, mul = (a, b) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i] * b[i]; return o; };
  const [R, Gg, B] = G, mR = boks(R, w, h, r), mG = boks(Gg, w, h, r), mB = boks(B, w, h, r), mp = boks(p, w, h, r);
  const Rp = boks(mul(R, p), w, h, r), Gp = boks(mul(Gg, p), w, h, r), Bp = boks(mul(B, p), w, h, r);
  const RR = boks(mul(R, R), w, h, r), RG = boks(mul(R, Gg), w, h, r), RB = boks(mul(R, B), w, h, r), GG = boks(mul(Gg, Gg), w, h, r), GB = boks(mul(Gg, B), w, h, r), BB = boks(mul(B, B), w, h, r);
  const a = new Float32Array(n), b = new Float32Array(n), c = new Float32Array(n), d = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const rr = RR[i] - mR[i] * mR[i] + eps, rg = RG[i] - mR[i] * mG[i], rb = RB[i] - mR[i] * mB[i], gg = GG[i] - mG[i] * mG[i] + eps, gb = GB[i] - mG[i] * mB[i], bb = BB[i] - mB[i] * mB[i] + eps;
    const i0 = gg * bb - gb * gb, i1 = gb * rb - rg * bb, i2 = rg * gb - gg * rb, det = 1 / (rr * i0 + rg * i1 + rb * i2);
    const i4 = rr * bb - rb * rb, i5 = rb * rg - rr * gb, i8 = rr * gg - rg * rg;
    const cr = Rp[i] - mR[i] * mp[i], cg = Gp[i] - mG[i] * mp[i], cb = Bp[i] - mB[i] * mp[i];
    a[i] = (i0 * cr + i1 * cg + i2 * cb) * det; b[i] = (i1 * cr + i4 * cg + i5 * cb) * det; c[i] = (i2 * cr + i5 * cg + i8 * cb) * det;
    d[i] = mp[i] - a[i] * mR[i] - b[i] * mG[i] - c[i] * mB[i];
  }
  const A = boks(a, w, h, r), Bb = boks(b, w, h, r), C = boks(c, w, h, r), D = boks(d, w, h, r), o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = clamp(A[i] * R[i] + Bb[i] * Gg[i] + C[i] * B[i] + D[i], 0, 1);
  return o;
}
function kanaler(im) {
  const n = im.width * im.height, d = im.data, o = [0, 1, 2].map(() => new Float32Array(n));
  for (let i = 0; i < n; i++) { o[0][i] = d[i * 4] / 255; o[1][i] = d[i * 4 + 1] / 255; o[2][i] = d[i * 4 + 2] / 255; }
  return o;
}
const u8 = a => { const o = new Uint8Array(a.length); for (let i = 0; i < o.length; i++) o[i] = clamp(a[i], 0, 1) * 255 + .5; return o; };

/* ---------- modellerne ---------- */
async function motiv(g, dyb) {
  const s = await model('motiv'), N = 320, a = helt(g, N); let mx = 1e-6; for (const x of a) if (x > mx) mx = x;
  for (let i = 0; i < a.length; i++) a[i] /= mx;
  const r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', chw(a, N, MEAN, STD), [1, 3, N, N]) });
  const d = r[s.outputNames[0]].data; let lo = 1, hi = 0; for (const x of d) { if (x < lo) lo = x; if (x > hi) hi = x; }
  const o = new Float32Array(N * N), k = 1 / Math.max(.05, hi - lo); for (let i = 0; i < o.length; i++) o[i] = (d[i] - lo) * k;
  const w = g.width, h = g.height, n = w * h, stor = skaler(o, N, N, w, h);
  const dd = []; for (let i = 0; i < n; i += 7) if (stor[i] > .75) dd.push(dyb[i]);
  if (dd.length > 60) {                              // samme afstand som motivet og lige op ad det → hører med
    dd.sort((a, b) => a - b); const lav = dd[(dd.length * .15) | 0], nær = boks(boks(stor, w, h, Math.round(w / 16)), w, h, Math.round(w / 16));
    for (let i = 0; i < n; i++) stor[i] = Math.max(stor[i], ss(lav - .10, lav - .01, dyb[i]) * ss(.12, .42, nær[i]));
  }
  const f = guidet(kanaler(g), stor, w, h, Math.max(4, Math.round(Math.max(w, h) / 110)), 8e-4);
  let sum = 0; for (let i = 0; i < f.length; i++) { f[i] = ss(.12, .88, f[i]); sum += f[i]; }
  return { maske: f, andel: sum / f.length, styrke: hi };
}

async function dybde(g) {
  const s = await model('dybde'), N = 256;
  const r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', chw(helt(g, N), N, MEAN, STD), [1, 3, N, N]) });
  const d = r[s.outputNames[0]].data, sorted = Float32Array.from(d).sort(), lo = sorted[(sorted.length * .01) | 0], hi = sorted[(sorted.length * .995) | 0];
  const o = new Float32Array(N * N); for (let i = 0; i < o.length; i++) o[i] = clamp((d[i] - lo) / Math.max(1e-3, hi - lo), 0, 1);
  const w = g.width, h = g.height;
  return guidet(kanaler(g), skaler(o, N, N, w, h), w, h, Math.max(4, Math.round(Math.max(w, h) / 90)), 1e-3);    // 1 = tæt på, 0 = langt væk
}

// Glidende største/mindste værdi i et kvadrat (van Herk): bruges til at "lukke" tynde grene
function ekstrem(a, w, h, r, stor) {
  const D = 2 * r + 1, f = stor ? Math.max : Math.min, tom = stor ? -1 : 2;
  const linje = (src, off, st, n, ud) => {
    const m = n + 2 * r, g = new Float32Array(m), b = new Float32Array(m), v = i => (i < r || i >= n + r) ? tom : src[off + (i - r) * st];
    for (let i = 0; i < m; i++) g[i] = i % D === 0 ? v(i) : f(g[i - 1], v(i));
    for (let i = m - 1; i >= 0; i--) b[i] = (i % D === D - 1 || i === m - 1) ? v(i) : f(b[i + 1], v(i));
    for (let i = 0; i < n; i++) ud[off + i * st] = f(b[i], g[i + 2 * r]);
  };
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) linje(a, y * w, 1, w, t); for (let x = 0; x < w; x++) linje(t, x, w, h, o); return o;
}

/* Himmel-genkenderen (U²-Net p trænet på himmel) afgør, OM der er himmel, og cirka hvor. En hvid mur, et loft eller et bord ligner
   himmel i farve og ro, men ikke for den. De fine kanter og grenene klarer himmel() bagefter. */
async function himmelnet(g) {
  const s = await model('himmel'), N = 320, w = g.width, h = g.height;
  const d = (await s.run({ ind: new ort.Tensor('float32', chw(helt(g, N), N, MEAN, STD), [1, 3, N, N]) })).ud.data; let k = 0, k2 = 0, mx = 0; for (const x of d) { if (x > .5) k++; if (x > .998) k2++; if (x > mx) mx = x; }
  // er den helt sikker på det meste, tæller det halvsikre (fx en diset sø) ikke med; er alt halvsikkert (tåge mellem træer), gælder en blødere grænse
  const andel = k / d.length, sikker = k2 > .45 * k, net = skaler(d, N, N, w, h); for (let i = 0; i < net.length; i++) net[i] = sikker ? ss(.90, .99, net[i]) : ss(.15, .75, net[i]);
  return { net, sikker, findes: andel > .003 && mx > .8, andel, mx };
}

/* Himmel: langt væk + rolig flade + himmelfarve + hænger sammen med toppen.
   Hvor himlen er brudt af grene, "lukkes" grenene først, så himlen findes som én flade. Selve grenene skilles fra
   punkt for punkt i fuld opløsning på grafikchippen ud fra: E (gammel himmelfarve), F (hvor mørke grenene er) og gren (0..1). */
function himmel(g, dyb, hn) {
  const w = g.width, h = g.height, n = w * h, C = kanaler(g), [R, G, B] = C, L = new Float32Array(n), U = Math.max(w, h);
  const ny = () => new Float32Array(n), tomt = () => ({ maske: ny(), andel: 0, spor: null });
  for (let i = 0; i < n; i++) L[i] = .3 * R[i] + .59 * G[i] + .11 * B[i];
  const spred = (a, r) => { const m = boks(a, w, h, r), q = ny(); for (let i = 0; i < n; i++) q[i] = a[i] * a[i]; const v = boks(q, w, h, r); for (let i = 0; i < n; i++) q[i] = Math.sqrt(Math.max(0, v[i] - m[i] * m[i])); return q; };
  // 1. lukning af tynde mørke ting, og hvor "grenet" der er
  const rg = Math.max(5, Math.round(U * .022)), K = C.map(c => boks(ekstrem(ekstrem(boks(c, w, h, 1), w, h, rg, true), w, h, rg, false), w, h, Math.max(1, rg >> 2)));
  const KL = ny(), uroL = spred(L, 1), e = ny(), mr = ny(); for (let i = 0; i < n; i++) { KL[i] = .3 * K[0][i] + .59 * K[1][i] + .11 * K[2][i]; e[i] = ss(.012, .045, uroL[i]); mr[i] = Math.max(0, KL[i] - L[i]); }
  const eT = boks(boks(e, w, h, rg), w, h, rg), mT = boks(mr, w, h, Math.round(rg * 1.5)), gren = ny();
  const bag = boks(ekstrem(dyb, w, h, rg, false), w, h, rg);           // afstanden bag grenene: kun det fjerne kan være himmel
  const fjernt = ny(); for (let y = 0; y < h; y++) { const q = clamp(y / (h * .38), 0, 1), t1 = .34 - .21 * q, t2 = .20 - .13 * q; for (let x = 0; x < w; x++) fjernt[y * w + x] = ss(t1, t2, bag[y * w + x]); } // øverst må dybden gerne være usikker
  const grenAlt = ny(); for (let i = 0; i < n; i++) { grenAlt[i] = ss(.22, .42, eT[i]) * ss(.015, .05, mT[i]) * ss(.30, .5, KL[i]); gren[i] = grenAlt[i] * fjernt[i]; }
  // "port": hvor genkenderen siger himmel (lidt bredere end dens egen kant), eller grene lige op ad den
  const { net, sikker } = hn; if (!hn.findes) return tomt();
  const port = ny(), nB = boks(ekstrem(net, w, h, Math.round(rg * .7), true), w, h, Math.max(2, rg >> 1)), nL = boks(boks(net, w, h, rg * 5), w, h, rg * 5);
  for (let i = 0; i < n; i++) { const m = ss(.01, .10, nB[i]); gren[i] *= m; grenAlt[i] *= .25 + .75 * m; }   // vinduer i en facade ligner grene, men der er ingen himmel lige ved
  const gB = boks(gren, w, h, rg);
  for (let i = 0; i < n; i++) port[i] = Math.max(ss(.12, .5, nB[i]), ss(.30, .55, gB[i]) * ss(.02, .12, nL[i]));
  // tykke mørke ting (stammer, tage) er ikke grene
  const mørk = ny(); for (let i = 0; i < n; i++) mørk[i] = L[i] < KL[i] * .62 ? 1 : 0; const mT2 = boks(mørk, w, h, Math.max(2, Math.round(rg * .4))), massiv = ny(); for (let i = 0; i < n; i++) massiv[i] = ss(.80, .97, mT2[i]);
  const Z = C.map((c, k) => { const o = ny(); for (let i = 0; i < n; i++) o[i] = c[i] + (K[k][i] - c[i]) * gren[i] * (1 - massiv[i]); return o; }), ZL = ny(); for (let i = 0; i < n; i++) ZL[i] = .3 * Z[0][i] + .59 * Z[1][i] + .11 * Z[2][i];
  const uro = spred(ZL, 2), [zR, zG, zB] = Z;
  // 2. himmel-sandsynlighed og frø øverst
  const p = ny(), kol = ny(), frø = ny(), top = h * .14; let nf = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, r = zR[i], gg = zG[i], b = zB[i];
    kol[i] = (1 - ss(.012, .055, gg - Math.max(r, b))) * (1 - .8 * ss(.05, .16, r - b) * ss(.55, .3, ZL[i]));
    p[i] = kol[i] * ss(.20, .035, dyb[i]) * (.45 + .55 * ss(.075, .02, uro[i])) * ss(.98, .55, y / h) * (1 - massiv[i] * gren[i]) * port[i];
    if (net[i] > .9) p[i] = Math.max(p[i], .8 * (sikker ? ss(.16, .08, gg - Math.max(r, b)) : ss(.45, .2, dyb[i]) * ss(.1, .5, kol[i])));
    if (p[i] > .62 && (y < top || sikker && net[i] > .95)) { frø[i] = 1; nf++; }
  }
  let nr = 0, vR = 0; for (let i = 0; i < n; i++) if (frø[i]) { vR += zR[i] - zB[i]; nr++; } vR /= Math.max(1, nr);
  if (nf < w * top * .03) {                           // dybden tog fejl (fx nattehimmel): prøv med rolige blålige flader øverst
    nf = 0; for (let i = 0; i < w * (top | 0); i++) if (uro[i] < .02 && zB[i] > zR[i] + .025 && zB[i] >= zG[i] && kol[i] > .8) { frø[i] = 1; nf++; }
    if (nf < w * top * .05) return tomt();
  }
  // 3. vokser ned fra toppen og følger himlens egen farve, som må ændre sig langsomt
  const set = new Uint8Array(n), kø = new Int32Array(n), aR = ny(), aG = ny(), aB = ny(); let a = 0, z = 0;
  for (let i = 0; i < n; i++) if (frø[i]) { set[i] = 1; kø[z++] = i; aR[i] = zR[i]; aG[i] = zG[i]; aB[i] = zB[i]; }
  while (a < z) {
    const i = kø[a++], x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= n || set[j] || port[j] < .25) continue;
      const D = Math.abs(aR[i] - zR[j]) + Math.abs(aG[i] - zG[j]) + Math.abs(aB[i] - zB[j]), df = Math.abs(zR[i] - zR[j]) + Math.abs(zG[i] - zG[j]) + Math.abs(zB[i] - zB[j]), gr = gren[j];
      if (sikker && net[j] > .9 && p[j] > .5) { set[j] = 1; kø[z++] = j; aR[j] = zR[j]; aG[j] = zG[j]; aB[j] = zB[j]; continue; }
      const tæt = D < .10 + .08 * gr && df < .06 + .04 * gr && kol[j] > .5 && dyb[j] < .85, sky = D < .30 && df < .10 && p[j] > .5 && dyb[j] < .07;
      if ((!tæt && !sky) || (gr > .4 && (massiv[j] > .5 || zR[j] - zB[j] > vR + .07))) {
        if (gr < .02 || dyb[j] > .85 || Math.abs(aR[i] - R[j]) + Math.abs(aG[i] - G[j]) + Math.abs(aB[i] - B[j]) > .13) continue;   // selve punktet ligner himmel helt ind til kanten
        set[j] = 1; kø[z++] = j; aR[j] = aR[i]; aG[j] = aG[i]; aB[j] = aB[i]; continue;
      }
      const k = tæt ? .02 : .09; set[j] = 1; kø[z++] = j; aR[j] = aR[i] + (zR[j] - aR[i]) * k; aG[j] = aG[i] + (zG[j] - aG[i]) * k; aB[j] = aB[i] + (zB[j] - aB[i]) * k;
    }
  }
  if (z < n * .004) return tomt();
  // små lyse, farveløse øer midt i himlen er skyer
  { const set2 = new Uint8Array(n); let sL = 0; for (let i = 0; i < n; i++) if (set[i]) sL += ZL[i]; sL /= z;
    for (let s0 = 0; s0 < n; s0++) if (!set[s0] && !set2[s0]) { const k = [s0]; set2[s0] = 1; let kant = false, l = 0, f = 0; for (let q = 0; q < k.length; q++) { const i = k[q], x = i % w; l += L[i]; f += Math.max(R[i], G[i], B[i]) - Math.min(R[i], G[i], B[i]); if (!x || x === w - 1 || i < w || i >= n - w) kant = true; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !set[j] && !set2[j]) { set2[j] = 1; k.push(j); } }
      if (!kant && k.length < n * .02 && k.length > 12 && l / k.length > sL + .03 && f / k.length < .45) for (const i of k) if (L[i] > sL - .02) set[i] = 1; } }
  // 4. kanter uden for grenene: lokal himmelfarve mod lokal forgrundsfarve
  const hård = ny(); for (let i = 0; i < n; i++) hård[i] = set[i];
  const rk = Math.max(3, Math.round(U / 110)), bred = boks(hård, w, h, rk), langt = boks(hård, w, h, rk * 4), ws = ny(), wf = ny();
  for (let i = 0; i < n; i++) { ws[i] = bred[i] > .93 ? 1 : 0; wf[i] = bred[i] < .07 && p[i] < .35 ? 1 : 0; }
  const rl = rk * 6, vægt = (c, q, r) => { const o = ny(); for (let i = 0; i < n; i++) o[i] = c[i] * q[i]; return boks(boks(o, w, h, r), w, h, r); }, en = ny().fill(1);
  const sw = vægt(en, ws, rl), fw = vægt(en, wf, rl), [sR, sG, sB] = Z.map(c => vægt(c, ws, rl)), [fR, fG, fB] = C.map(c => vægt(c, wf, rl)), ud = ny();
  const lig = ny(); for (let i = 0; i < n; i++) if (sw[i] > .004 && !hård[i]) lig[i] = ss(.30, .12, Math.abs(R[i] - sR[i] / sw[i]) + Math.abs(G[i] - sG[i] / sw[i]) + Math.abs(B[i] - sB[i] / sw[i]));
  const ligB = boks(lig, w, h, rk * 2), ligS = boks(L, w, h, rk * 2);
  for (let i = 0; i < n; i++) {
    if (bred[i] > .97 && hård[i]) { ud[i] = 1; continue; }
    const hul = ss(.62, .42, ligB[i]) * ss(.06, .16, L[i] - ligS[i] + .05) * ss(.004, .05, sw[i]);
    if (langt[i] < .02 && bred[i] < .01 && hul * lig[i] < .02) { ud[i] = 0; continue; }
    let al = hård[i];
    if (sw[i] > 1e-3 && fw[i] > 1e-3) {
      const a1 = sR[i] / sw[i], a2 = sG[i] / sw[i], a3 = sB[i] / sw[i], b1 = fR[i] / fw[i], b2 = fG[i] / fw[i], b3 = fB[i] / fw[i], d1 = a1 - b1, d2 = a2 - b2, d3 = a3 - b3, dd = d1 * d1 + d2 * d2 + d3 * d3;
      if (dd > .006) {
        const t = clamp(((R[i] - b1) * d1 + (G[i] - b2) * d2 + (B[i] - b3) * d3) / dd, 0, 1), afst = Math.abs(R[i] - a1) + Math.abs(G[i] - a2) + Math.abs(B[i] - a3);
        const k = ss(.28, .80, t) * ss(.60, .22, afst) * ss(.02, .35, langt[i]) * ss(.95, .5, dyb[i]);
        al = bred[i] > .5 ? Math.max(hård[i] * ss(.15, .6, t), k) : Math.max(k * ss(0, .25, bred[i] + langt[i] * .6), hul * ss(.28, .75, t) * ss(.60, .22, afst));
      }
    }
    ud[i] = al;
  }
  const f = guidet(C, ud, w, h, Math.max(2, rk >> 1), 1e-4); for (let i = 0; i < n; i++) f[i] = ss(.10, .90, f[i]) * (1 - ss(.25, .45, eT[i]) * (1 - fjernt[i]) * ss(.5, .15, bred[i]) * ss(h * .15, h * .3, (i / w) | 0)) * ss(.05, .3, port[i]);
  // 5. i grenene er masken selve fladen med blød nederste kant; grenene trækkes fra senere
  // fladen rækker lidt ind over stammer og figurer (de skilles fra på farven), men toner ud ned mod jorden
  const ok = ny(), hok = ny(); for (let i = 0; i < n; i++) { ok[i] = fjernt[i] * (1 - massiv[i]) * ss(.45, .7, L[i] / Math.max(.05, KL[i])) + 1e-4; hok[i] = ok[i] * hård[i]; }
  const o1 = boks(boks(ok, w, h, rk * 2), w, h, rk * 2), o2 = boks(boks(hok, w, h, rk * 2), w, h, rk * 2), ud2 = boks(ekstrem(hård, w, h, Math.round(rk * 1.3), true), w, h, 1), maske = ny(); let sum = 0;
  for (let i = 0; i < n; i++) { const m = ud2[i] * ss(.12, .72, o2[i] / o1[i]); maske[i] = f[i] + (m - f[i]) * gren[i]; sum += maske[i]; }
  // 6. gammel himmelfarve E og grenenes mørke F som bløde kort
  const lys = ny(), mk = ny(); for (let i = 0; i < n; i++) { const t = L[i] / Math.max(.05, KL[i]); lys[i] = hård[i] * ss(.90, .98, t) + 1e-6 * hård[i]; mk[i] = ss(.72, .45, t) * gren[i]; }
  const kort = (c, q, std) => { const o = ny(); let mangler = null; for (const r of [rg, rg * 3, rg * 9]) { const a_ = vægt(c, q, r), b_ = vægt(en, q, r); for (let i = 0; i < n; i++) { if (r === rg) mangler = mangler || new Float32Array(n).fill(1); const v = mangler[i] * ss(.002, .04, b_[i]); if (v > 0) { o[i] += v * a_[i] / b_[i]; mangler[i] -= v; } } } for (let i = 0; i < n; i++) if (mangler[i] > 0) o[i] += mangler[i] * std(i); return o; };
  let mR = 0, mG = 0, mB = 0, ms = 1e-6; for (let i = 0; i < n; i++) { mR += R[i] * lys[i]; mG += G[i] * lys[i]; mB += B[i] * lys[i]; ms += lys[i]; } mR /= ms; mG /= ms; mB /= ms;
  const E = [kort(R, lys, () => mR), kort(G, lys, () => mG), kort(B, lys, () => mB)], F = kort(L, mk, i => .2 * (.3 * mR + .59 * mG + .11 * mB));
  const s1 = new Uint8Array(n * 4), s2 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const el = .3 * E[0][i] + .59 * E[1][i] + .11 * E[2][i]; for (let k = 0; k < 3; k++) s1[i * 4 + k] = clamp(E[k][i], 0, 1) * 255 + .5; s1[i * 4 + 3] = 255; s2[i * 4] = clamp(F[i], .03, .55 * el) * 255 + .5; s2[i * 4 + 1] = gren[i] * 255 + .5; s2[i * 4 + 2] = grenAlt[i] * 255 + .5; s2[i * 4 + 3] = 255; }
  return { maske, andel: sum / n, spor: { E: s1, F: s2, farve: [mR, mG, mB] } };
}

/* ---------- ansigter ---------- */
let ANKRE = null;
function ankre() {
  if (ANKRE) return ANKRE; ANKRE = [];
  for (const [g, k] of [[16, 2], [8, 6]]) for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) for (let i = 0; i < k; i++) ANKRE.push([(x + .5) / g, (y + .5) / g]);
  return ANKRE;
}
async function findAnsigter(im) {
  const s = await model('ansigtfind'), A = ankre(), W = im.width, H = im.height, fund = [], store = Math.max(W, H);
  const felter = [[W / 2, H / 2, store]];
  for (const del of [.55, .3]) {                                           // små ansigter på gruppebilleder
    const st = store * del, nx = Math.max(1, Math.ceil(W / (st * .72))), ny = Math.max(1, Math.ceil(H / (st * .72)));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) felter.push([nx < 2 ? W / 2 : st / 2 + (W - st) * i / (nx - 1), ny < 2 ? H / 2 : st / 2 + (H - st) * j / (ny - 1), st]);
  }
  for (const [cx, cy, st] of felter) {
    const a = udsnit(im, cx, cy, st, st, 0, 128, 128); for (let i = 0; i < a.length; i++) a[i] = a[i] * 2 - 1;
    const r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', a, [1, 128, 128, 3]) });
    const reg = r.regressors.data, cls = r.classificators.data;
    for (let i = 0; i < 896; i++) {
      const p = 1 / (1 + Math.exp(-clamp(cls[i], -100, 100))); if (p < .62) continue;
      const k = i * 16, X = v => cx + (v - .5) * st, Y = v => cy + (v - .5) * st;
      const bx = reg[k] / 128 + A[i][0], by = reg[k + 1] / 128 + A[i][1], b = reg[k + 2] / 128 * st;
      if (b < 34) continue;
      fund.push({ p, x: X(bx), y: Y(by), b, v: [X(reg[k + 4] / 128 + A[i][0]), Y(reg[k + 5] / 128 + A[i][1])], h: [X(reg[k + 6] / 128 + A[i][0]), Y(reg[k + 7] / 128 + A[i][1])] });
    }
  }
  fund.sort((a, b) => b.p - a.p); const ud = [];
  for (const f of fund) { if (!ud.some(o => Math.hypot(o.x - f.x, o.y - f.y) < Math.max(o.b, f.b) * .5)) ud.push(f); if (ud.length >= 8) break; }
  return ud;
}
async function ansigter(im) {
  const fund = await findAnsigter(im), ud = []; if (!fund.length) return ud;
  const s = await model('ansigt');
  for (const f of fund) {
    let cx = f.x, cy = f.y, rot = Math.atan2(f.h[1] - f.v[1], f.h[0] - f.v[0]), st = f.b * 1.5, pts = null, tillid = 0;
    for (let g = 0; g < 2; g++) {
      const a = udsnit(im, cx, cy, st, st, rot, 192, 192);
      const r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', a, [1, 192, 192, 3]) });
      let P, c; for (const k of s.outputNames) { if (r[k].data.length >= 1404) P = r[k].data; else c = r[k].data; }
      tillid = c[0]; const co = Math.cos(rot), si = Math.sin(rot); pts = new Float32Array(936);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < 468; i++) {
        const u = (P[i * 3] / 192 - .5) * st, v = (P[i * 3 + 1] / 192 - .5) * st, x = cx + u * co - v * si, y = cy + u * si + v * co;
        pts[i * 2] = x; pts[i * 2 + 1] = y; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; st = Math.max(x1 - x0, y1 - y0) * 1.45; rot = Math.atan2(pts[263 * 2 + 1] - pts[33 * 2 + 1], pts[263 * 2] - pts[33 * 2]);
    }
    if (tillid < .5) continue;
    for (let i = 0; i < 468; i++) { pts[i * 2] /= im.width; pts[i * 2 + 1] /= im.height; }
    ud.push(Array.from(pts));
  }
  return ud;
}

/* ---------- viskelæder: fylder et område ud med billedets egne strukturer (PatchMatch) ---------- */
function visk(im, maske, melding) {
  const W = im.width, H = im.height;
  // pyramide
  const niv = []; let cw = W, ch = H;
  let A = new Float32Array(W * H * 3), M = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) { A[i * 3] = im.data[i * 4]; A[i * 3 + 1] = im.data[i * 4 + 1]; A[i * 3 + 2] = im.data[i * 4 + 2]; M[i] = maske[i] > 0 ? 1 : 0; }
  niv.push({ w: cw, h: ch, a: A, m: M });
  while (Math.min(cw, ch) > 36) {
    const nw = cw >> 1, nh = ch >> 1, b = new Float32Array(nw * nh * 3), mm = new Uint8Array(nw * nh), p = niv[niv.length - 1];
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      let r = 0, g = 0, bl = 0, n = 0, hul = 0;
      for (let e = 0; e < 2; e++) for (let f = 0; f < 2; f++) { const k = (y * 2 + e) * cw + x * 2 + f; if (p.m[k]) { hul++; continue; } r += p.a[k * 3]; g += p.a[k * 3 + 1]; bl += p.a[k * 3 + 2]; n++; }
      const k = y * nw + x; if (n) { b[k * 3] = r / n; b[k * 3 + 1] = g / n; b[k * 3 + 2] = bl / n; } mm[k] = hul > 1 ? 1 : 0;
    }
    niv.push({ w: nw, h: nh, a: b, m: mm }); cw = nw; ch = nh;
    let huller = 0; for (const q of mm) huller += q; if (huller < 40) break;
  }
  let sd = 12345; const rnd = n => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return (sd >> 8) % n; };
  const PR = 3; let forrige = null;
  for (let l = niv.length - 1; l >= 0; l--) {
    const { w, h, a, m } = niv[l], n = w * h;
    // gyldige kilder: hele lappen uden for hullet
    const gyld = new Uint8Array(n), kilder = [];
    const I = new Int32Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += m[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
    const sum = (x0, y0, x1, y1) => I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
    const mål = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const inde = x >= PR && y >= PR && x < w - PR && y < h - PR;
      if (inde && !sum(x - PR, y - PR, x + PR + 1, y + PR + 1)) { gyld[y * w + x] = 1; kilder.push(y * w + x); }
      else if (sum(Math.max(0, x - PR), Math.max(0, y - PR), Math.min(w, x + PR + 1), Math.min(h, y + PR + 1))) mål.push(y * w + x);
    }
    if (!kilder.length) continue;
    const huller = []; for (let i = 0; i < n; i++) if (m[i]) huller.push(i);
    const nn = new Int32Array(n).fill(-1), co = new Float32Array(n).fill(1e18);
    if (!forrige) { // groveste niveau: fyld udefra og ind
      const kendt = new Uint8Array(n); for (let i = 0; i < n; i++) kendt[i] = m[i] ? 0 : 1;
      let rest = huller.slice();
      while (rest.length) {
        const nyt = [], sen = [];
        for (const i of rest) { const x = i % w, y = (i / w) | 0; let r = 0, g = 0, b = 0, c = 0;
          for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) { const X = x + f, Y = y + e; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (kendt[k]) { r += a[k * 3]; g += a[k * 3 + 1]; b += a[k * 3 + 2]; c++; } }
          if (c) { a[i * 3] = r / c; a[i * 3 + 1] = g / c; a[i * 3 + 2] = b / c; nyt.push(i); } else sen.push(i); }
        if (!nyt.length) break; for (const i of nyt) kendt[i] = 1; rest = sen;
      }
    } else {
      const f = forrige;
      for (const i of mål) { const x = i % w, y = (i / w) | 0, k = Math.min(f.h - 1, y >> 1) * f.w + Math.min(f.w - 1, x >> 1), q = f.nn[k]; if (q >= 0) { const X = clamp((q % f.w) * 2 + (x & 1), PR, w - PR - 1), Y = clamp(((q / f.w) | 0) * 2 + (y & 1), PR, h - PR - 1), j = Y * w + X; if (gyld[j]) nn[i] = j; } }
      for (const i of huller) { const q = nn[i]; if (q >= 0) { a[i * 3] = a[q * 3]; a[i * 3 + 1] = a[q * 3 + 1]; a[i * 3 + 2] = a[q * 3 + 2]; } }
    }
    const dist = (i, j, bedst) => { const x = i % w, y = (i / w) | 0, oy = (((j / w) | 0) - y) / h, ox = (j % w - x) / w; let s = 60000 * oy * oy + 12000 * ox * ox; if (s > bedst) return s;
      for (let e = -PR; e <= PR; e++) { const Y = y + e; if (Y < 0 || Y >= h) continue; for (let f = -PR; f <= PR; f++) { const X = x + f; if (X < 0 || X >= w) continue;
        const p = (Y * w + X) * 3, q = (j + e * w + f) * 3, d0 = a[p] - a[q], d1 = a[p + 1] - a[q + 1], d2 = a[p + 2] - a[q + 2]; s += (d0 * d0 + d1 * d1 + d2 * d2) * (m[Y * w + X] ? 1 : 2.2); } if (s > bedst) return s; }
      return s; };
    // afstand til hullets kant: kanten vejer mest, når farverne stemmer
    const em = l === 0 ? 2 : l === 1 ? 3 : 6, sweeps = l === 0 ? 1 : 3;
    for (let it = 0; it < em; it++) {
      for (const i of mål) { if (nn[i] < 0) nn[i] = kilder[rnd(kilder.length)]; co[i] = dist(i, nn[i], 1e18); }
      for (let sw = 0; sw < sweeps; sw++) {
        const frem = (sw & 1) === 0, d = frem ? -1 : 1;
        for (let t = 0; t < mål.length; t++) {
          const i = mål[frem ? t : mål.length - 1 - t], x = i % w, y = (i / w) | 0; let b = co[i], q = nn[i];
          const X = x + d, Y = y + d;
          if (X >= 0 && X < w) { const nb = nn[y * w + X]; if (nb >= 0) { const c = nb - d; if (c >= 0 && c < n && gyld[c]) { const s = dist(i, c, b); if (s < b) { b = s; q = c; } } } }
          if (Y >= 0 && Y < h) { const nb = nn[Y * w + x]; if (nb >= 0) { const c = nb - d * w; if (c >= 0 && c < n && gyld[c]) { const s = dist(i, c, b); if (s < b) { b = s; q = c; } } } }
          for (let r = l === 0 ? 6 : Math.max(w, h); r >= 1; r >>= 1) { const qx = q % w, qy = (q / w) | 0, cx = clamp(qx + rnd(2 * r + 1) - r, PR, w - PR - 1), cy = clamp(qy + rnd(2 * r + 1) - r, PR, h - PR - 1), c = cy * w + cx; if (gyld[c]) { const s = dist(i, c, b); if (s < b) { b = s; q = c; } } }
          co[i] = b; nn[i] = q;
        }
      }
      // afstemning mellem overlappende lapper
      const sidste = l === 0 && it === em - 1, ny = new Float32Array(huller.length * 3), sig = [];
      for (let t = 0; t < huller.length; t += Math.max(1, (huller.length / 200) | 0)) sig.push(co[huller[t]]);
      sig.sort((p, q) => p - q); const s2 = Math.max(60, sig[(sig.length * .6) | 0] || 60) * (sidste ? .25 : .7), VR = sidste ? 1 : PR;
      huller.forEach((i, t) => { const x = i % w, y = (i / w) | 0; let r = 0, g = 0, b = 0, W_ = 0;
        for (let e = -VR; e <= VR; e++) for (let f = -VR; f <= VR; f++) { const X = x + f, Y = y + e; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X, q = nn[k]; if (q < 0) continue;
          const j = (q - e * w - f) * 3, v = Math.exp(-co[k] / s2) * (sidste ? (e || f ? .25 : 1) : 1) + 1e-9; r += a[j] * v; g += a[j + 1] * v; b += a[j + 2] * v; W_ += v; }
        if (W_ > 0) { ny[t * 3] = r / W_; ny[t * 3 + 1] = g / W_; ny[t * 3 + 2] = b / W_; } else { ny[t * 3] = a[i * 3]; ny[t * 3 + 1] = a[i * 3 + 1]; ny[t * 3 + 2] = a[i * 3 + 2]; } });
      huller.forEach((i, t) => { a[i * 3] = ny[t * 3]; a[i * 3 + 1] = ny[t * 3 + 1]; a[i * 3 + 2] = ny[t * 3 + 2]; });
    }
    forrige = { w, h, nn }; melding && melding(.9 * (1 - l / niv.length));
    if (l === 0) glat(a, m, nn, w, h, huller);
  }
  const ud = new Uint8ClampedArray(im.data); for (let i = 0; i < W * H; i++) if (M[i]) { ud[i * 4] = A[i * 3]; ud[i * 4 + 1] = A[i * 3 + 1]; ud[i * 4 + 2] = A[i * 3 + 2]; ud[i * 4 + 3] = 255; }
  return ud;
}

// Udjævner sømmene: bevarer kildernes struktur (gradienter), men lader farven glide jævnt ind fra kanten (Poisson)
function glat(a, m, nn, w, h, huller) {
  const n = huller.length, src = Float32Array.from(a), nr = new Int32Array(w * h).fill(-1); huller.forEach((i, t) => { nr[i] = t; });
  const D = [-1, 1, -w, w], div = new Float32Array(n * 3), ant = new Uint8Array(n);
  // kildens farve for en nabo set fra p: samme forskydning som p bruger
  for (let t = 0; t < n; t++) {
    const i = huller[t], x = i % w, y = (i / w) | 0, q = nn[i]; if (q < 0) continue;
    for (let k = 0; k < 4; k++) {
      if ((k === 0 && !x) || (k === 1 && x === w - 1) || (k === 2 && !y) || (k === 3 && y === h - 1)) continue; const j = i + D[k], qj = q + D[k]; ant[t]++;
      const p = nn[j], pi = p >= 0 ? p - D[k] : -1, ok = pi >= 0 && pi < w * h && !m[pi];
      for (let c = 0; c < 3; c++) { const g1 = src[q * 3 + c] - src[qj * 3 + c], g2 = ok ? src[pi * 3 + c] - src[p * 3 + c] : g1; div[t * 3 + c] += Math.abs(g1) < Math.abs(g2) ? g1 * .6 + g2 * .4 : g1 * .4 + g2 * .6; }
    }
  }
  // startgæt: forskellen langs kanten spredes ind (grov først), derefter finløsning
  const kor = new Float32Array(w * h * 3), vg = new Float32Array(w * h);
  for (const i of huller) for (const d of D) { const j = i + d; if (j < 0 || j >= w * h || m[j] || vg[j]) continue; const p = nn[j]; if (p < 0) continue; vg[j] = 1; for (let c = 0; c < 3; c++) kor[j * 3 + c] = src[j * 3 + c] - src[p * 3 + c]; }
  const lag = [{ w, h, k: kor, v: vg }]; while (lag[lag.length - 1].w > 2 && lag[lag.length - 1].h > 2) { const L = lag[lag.length - 1], W = (L.w + 1) >> 1, H = (L.h + 1) >> 1, K = new Float32Array(W * H * 3), V = new Float32Array(W * H); for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const v = L.v[y * L.w + x]; if (!v) continue; const o = (y >> 1) * W + (x >> 1), i = (y * L.w + x) * 3; V[o] += v; for (let c = 0; c < 3; c++) K[o * 3 + c] += L.k[i + c] * v; } for (let o = 0; o < W * H; o++) if (V[o]) { for (let c = 0; c < 3; c++) K[o * 3 + c] /= V[o]; V[o] = Math.min(1, V[o]); } lag.push({ w: W, h: H, k: K, v: V }); }
  for (let l = lag.length - 2; l >= 0; l--) { const L = lag[l], G = lag[l + 1]; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const i = y * L.w + x, v = L.v[i]; if (v >= 1) continue; const fx = clamp((x + .5) / 2 - .5, 0, G.w - 1), fy = clamp((y + .5) / 2 - .5, 0, G.h - 1), x0 = fx | 0, y0 = fy | 0, x1 = Math.min(G.w - 1, x0 + 1), y1 = Math.min(G.h - 1, y0 + 1), a1 = fx - x0, b1 = fy - y0; for (let c = 0; c < 3; c++) { const g = (G.k[(y0 * G.w + x0) * 3 + c] * (1 - a1) + G.k[(y0 * G.w + x1) * 3 + c] * a1) * (1 - b1) + (G.k[(y1 * G.w + x0) * 3 + c] * (1 - a1) + G.k[(y1 * G.w + x1) * 3 + c] * a1) * b1; L.k[i * 3 + c] = L.k[i * 3 + c] * v + g * (1 - v); } L.v[i] = 1; } }
  for (const i of huller) for (let c = 0; c < 3; c++) a[i * 3 + c] += clamp(kor[i * 3 + c], -45, 45);
  const it = Math.min(260, Math.max(60, (4e7 / n) | 0)), om = 1.86;
  for (let g = 0; g < it; g++) for (let t = 0; t < n; t++) { if (!ant[t] || nn[huller[t]] < 0) continue; const i = huller[t], x = i % w; for (let c = 0; c < 3; c++) { let s = div[t * 3 + c]; if (x) s += a[(i - 1) * 3 + c]; if (x < w - 1) s += a[(i + 1) * 3 + c]; if (i >= w) s += a[(i - w) * 3 + c]; if (i < w * (h - 1)) s += a[(i + w) * 3 + c]; const o = i * 3 + c; a[o] += om * (s / ant[t] - a[o]); } }
  for (const i of huller) for (let c = 0; c < 3; c++) a[i * 3 + c] = clamp(a[i * 3 + c], 0, 255);
}

/* ---------- beskeder ---------- */
const gemt = {};     // resultater for det aktuelle billede
self.onmessage = async e => {
  const { id, op, nr } = e.data;
  try {
    if (op === 'nyt') { for (const k in gemt) delete gemt[k]; gemt.nr = nr; gemt.lille = e.data.lille; gemt.stor = e.data.stor; return post({ id, ok: 1 }); }
    if (op === 'visk') { const ud = visk(e.data.im, e.data.maske, a => post({ type: 'visk', andel: a })); return post({ id, ok: 1, data: ud }, [ud.buffer]); }
    if (op === 'motiv') { if (!gemt.dyb) gemt.dyb = await dybde(gemt.lille); const r = await motiv(gemt.lille, gemt.dyb), m = u8(r.maske); return post({ id, ok: 1, maske: m, andel: r.andel, styrke: r.styrke }, [m.buffer]); }
    if (op === 'dybde' || op === 'himmel') {
      if (!gemt.dyb) gemt.dyb = await dybde(gemt.lille);
      if (op === 'dybde') { const m = u8(gemt.dyb); return post({ id, ok: 1, maske: m }, [m.buffer]); }
      const hn = await himmelnet(gemt.lille), r = himmel(gemt.lille, gemt.dyb, hn), m = u8(r.maske); return post({ id, ok: 1, maske: m, andel: r.andel, net: [hn.andel, hn.mx], spor: r.spor }, r.spor ? [m.buffer, r.spor.E.buffer, r.spor.F.buffer] : [m.buffer]);
    }
    if (op === 'ansigter') return post({ id, ok: 1, ansigter: await ansigter(gemt.stor) });
    throw new Error('Ukendt opgave');
  } catch (f) { post({ id, fejl: String(f && f.message || f) }); }
};
