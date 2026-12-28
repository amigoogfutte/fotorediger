'use strict';
const VERSION = '1.7.0';
Motor.opskrift = Object.fromEntries(Object.entries(EFFEKTER).map(([k, v]) => [k, v[1]]));
const $ = s => document.querySelector(s), el = (t, a = {}, ...b) => { const e = document.createElement(t); for (const k in a) k === 'class' ? e.className = a[k] : k.startsWith('on') ? e.addEventListener(k.slice(2), a[k]) : k === 'html' ? e.innerHTML = a[k] : a[k] === false || a[k] == null || e.setAttribute(k, a[k]); e.append(...b.filter(x => x != null)); return e; };
const kl = (x, a, b) => Math.min(b, Math.max(a, x)), kopi = o => JSON.parse(JSON.stringify(o));
const IK = {
  hjem: 'M14.5 5 8 12l6.5 7', fortryd: 'M8.5 5 4 9.5 8.5 14M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3', gentag: 'M15.5 5 20 9.5 15.5 14M19.5 9.5H10a5.5 5.5 0 0 0 0 11h3', mere: 'M5 12h.01M12 12h.01M19 12h.01',
  stem: 'M9 14.5a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM15 14.5a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z', juster: 'M4 7h9M18 7h2M4 17h2M11 17h9M15.5 4.5v5M8.5 14.5v5', himmel: 'M7 18.5h10a4 4 0 0 0 .7-7.9A5.8 5.8 0 0 0 6.6 9.800 4.4 4.400 0 0 0 7 18.500Z',
  folk: 'M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.500 20.500c.6-4.200 3.500-6.300 7.500-6.300s6.900 2.100 7.500 6.300', slor: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 3v.01M18.400 5.600v.01M21 12v.01M18.400 18.400v.01M12 21v.01M5.600 18.400v.01M3 12v.01M5.600 5.600v.01', visk: 'M8.500 19.500 3.800 14.800a1.500 1.500 0 0 1 0-2.100l8.600-8.600a1.500 1.500 0 0 1 2.100 0l5.200 5.200a1.500 1.500 0 0 1 0 2.100l-8.100 8.100ZM8.300 8.200l7.400 7.400M8.500 19.500H20', skaer: 'M7 3v14h14M3 7h14v14',
  luk: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14', ingen: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM6.500 17.500l11-11', drej: 'M19 12a7 7 0 1 1-2.300-5.200M19.500 3.500v4.300h-4.300', spejl: 'M12 4v16M8.500 7.500 3.500 17h5ZM15.500 7.500l5 9.500h-5Z', spejlv: 'M4 12h16M7.500 8.500 17 3.500v5ZM7.500 15.500l9.500 5v-5Z',
};
const ik = (n, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"${n === 'mere' || n === 'slor' ? ' stroke-width="2.600"' : ''}><path d="${IK[n]}"/></svg>`;

/* ---------- værktøjer ---------- */
const SK = { // navn, min, maks
  loft: ['Løft', 0, 100], eksp: ['Lysstyrke'], kontrast: ['Kontrast'], hoj: ['Lyse områder'], skyg: ['Skygger'], hvid: ['Hvidt'], sort: ['Sort'], temp: ['Varme'], tint: ['Grøn – magenta'], levende: ['Svage farver'], maet: ['Alle farver'],
  struk: ['Struktur'], klar: ['Dybde i toner'], fin: ['Fine detaljer'], skarp: ['Skarphed', 0, 100], stoj: ['Fjern støj', 0, 100],
  naer: ['Lys tæt på'], fjern: ['Lys langt væk'], graense: ['Grænsen mellem dem', 0, 100, 50], varmN: ['Varme tæt på'], varmF: ['Varme langt væk'], mLys: ['Lys på motivet'], bLys: ['Lys på baggrunden'],
  lov: ['Løv: efterår – frodigt'], gylden: ['Aftensol', 0, 100], dis: ['Dis: mere – mindre'], taage: ['Tåge i det fjerne', 0, 100], shR: ['Røde toner'], shG: ['Grønne toner'], shB: ['Blå toner'], vig: ['Kant: mørk – lys'], vigS: ['Kantens afstand', 0, 100, 50], korn: ['Korn', 0, 100], kornS: ['Kornstørrelse', 0, 100, 40],
  lysv: ['Varme lamper', 0, 100], glod: ['Glød om lyset', 0, 100], glodS: ['Glødens størrelse', 0, 100, 50], koldv: ['Kølige skygger', 0, 100], himD: ['Dyb himmel', 0, 100], effS: ['Styrke', 0, 100, 80],
  hH: ['Flyt op – ned'], hX: ['Flyt til siden'], hS: ['Størrelse'], hLys: ['Tilpas landskabets lys', 0, 100, 45], hDis: ['Dis ved horisonten', 0, 100, 25], hEv: ['Himlens lysstyrke'], hTemp: ['Himlens varme'], hSlor: ['Uskarp himmel', 0, 100], hStop: ['Stop himlen højere oppe', 0, 100],
  hud: ['Glat hud', 0, 100], glans: ['Fjern glans', 0, 100], ansLys: ['Lys i ansigtet'], slank: ['Ansigtsbredde: smallere', 0, 100], smil: ['Smil'], ojne: ['Klare øjne', 0, 100], poser: ['Mørke rande væk', 0, 100], ojenstr: ['Øjnenes størrelse'], taender: ['Hvidere tænder', 0, 100], laeber: ['Læbefarve', 0, 100],
  slor: ['Sløring', 0, 100], slorF: ['Skarpt ved: fjernt – tæt på', 0, 100, 80], slorD: ['Hvor meget er skarpt', 0, 100, 25], slorLys: ['Lyspletter', 0, 100, 40], stemS: ['Styrke', 0, 100, 80], sks: ['Styrke', 0, 100, 85], vinkel: ['Ret op', -45, 45], pv: ['Hælder lodret'], ph: ['Hælder vandret'],
};
const DELE = {
  juster: [['loft', 'Løft', ['loft']], ['skarpt', 'Gør skarpt', ['sks']], ['lys', 'Lys', ['eksp', 'kontrast', 'hoj', 'skyg', 'hvid', 'sort']], ['farve', 'Farver', ['temp', 'tint', 'levende', 'maet']], ['detalje', 'Detaljer', ['struk', 'klar', 'fin', 'skarp', 'stoj']], ['glod', 'Lys og glød', ['lysv', 'glod', 'glodS', 'koldv', 'himD']], ['dybde', 'Dybdelys', ['naer', 'fjern', 'graense', 'varmN', 'varmF', 'mLys', 'bLys']], ['land', 'Landskab', ['lov', 'gylden', 'dis', 'taage']], ['mix', 'Farvemix', ['mix']], ['kurve', 'Kurve', ['kurve']], ['sh', 'Sort-hvid', ['sh', 'shR', 'shG', 'shB']], ['kant', 'Kant og korn', ['vig', 'vigS', 'korn', 'kornS']]],
  folk: [['hud', 'Hud', ['hud', 'glans']], ['ansigt', 'Ansigt', ['ansLys', 'smil', 'slank']], ['ojne', 'Øjne', ['ojne', 'poser', 'ojenstr']], ['mund', 'Mund', ['taender', 'laeber']], ['form', 'Form', ['form']]],
};
const FANER = [['stem', 'Stemning'], ['juster', 'Justér'], ['himmel', 'Himmel'], ['folk', 'Folk'], ['slor', 'Slør'], ['visk', 'Visk ud'], ['skaer', 'Beskær']];
const HIMLE = [['sommer', 'Sommerdag'], ['slor', 'Slørskyer'], ['skydaekke', 'Skydække'], ['guld', 'Sen eftermiddag'], ['solnedgang', 'Solnedgang'], ['rosa', 'Rosa aften'], ['blaatime', 'Blå time'], ['uvejr', 'Uvejr'], ['stjerner', 'Stjerner'], ['nordlys', 'Nordlys']];
const MIXF = [['Rød', 0], ['Orange', 30], ['Gul', 60], ['Grøn', 120], ['Turkis', 180], ['Blå', 220], ['Lilla', 275], ['Pink', 320]];
const std = k => SK[k][3] || 0;

/* ---------- tilstand ---------- */
let P = kopi(Motor.NUL), hist = [], hi = -1, aktiv = 'juster', del = { juster: 'loft', folk: 'hud' }, base = null, navn = 'billede', fil = null, pid = null, exif = null, lapper = [], masker = { himmel: [], motiv: [] }, egen = {}, før = false, V = { z: 1, x: 0, y: 0 }, penselTil = null, penS = 34, penLæg = 1, stregM = null, formNr = 0, mixNr = 0, kurveK = 'm', stemG = -1, billedNr = 0, klipbord = null, startRot = 0, kildeId = null, nas = false, indForside = false;
// Åbnet inde i Fotografi: billedet kommer derfra, og Tilbage går dertil igen.
const IND = window.parent !== window && location.hash === '#fra-fotografi';
const tilFotografi = (t, o = {}) => parent.postMessage({ app: 'fotorediger', t, ...o }, location.origin);
const scene = $('#scene'), gl = $('#gl');

/* ---------- AI i baggrunden ---------- */
let W = null, wn = 0; const wv = {}, ai = {};
function arbejder() {
  if (W) return W; W = new Worker('ai.js');
  W.onmessage = e => { const m = e.data; if (m.type === 'hentning') return pille(m.navn === 'dybde' ? 'Henter dybde-hjælperen (kun første gang)' : 'Gør hjælperen klar', m.andel); if (m.type === 'visk') return pille('Fylder hullet ud', m.andel); const f = wv[m.id]; if (f) { delete wv[m.id]; m.fejl ? f[1](new Error(m.fejl)) : f[0](m); } };
  W.onerror = e => { for (const k in wv) { wv[k][1](new Error(e.message || 'AI-delen kunne ikke starte')); delete wv[k]; } W = null; for (const k in ai) delete ai[k]; };
  return W;
}
/* Viskeren har sin egen hjælper. Den lukkes igen, når man er færdig med at viske, så telefonen får hukommelsen tilbage. */
let VW = null, vLuk = 0, vSet = null; const vv = {};
function viskArbejder() {
  if (VW) return VW; const w = VW = new Worker('visker.js');
  w.onmessage = e => { const m = e.data; if (m.type === 'hentning') { if (m.navn === 'skarp' ? skarptI : m.navn === 'udfyld' ? fjern.i : fangNr) pille(m.navn === 'skarp' ? 'Henter hjælperen (kun første gang)' : m.navn === 'udfyld' ? 'Henter den nye visker (kun første gang)' : 'Gør markeringen klar', m.andel); return; } if (m.type === 'skarpt') return skarptI && pille('Gør billedet skarpt', m.andel); if (m.type === 'udfylder') return fjern.ur && fjern.ur(m.px); if (m.type === 'visk') return pille('Fylder hullet ud', m.andel); const f = vv[m.id]; if (f) { delete vv[m.id]; m.fejl ? f[1](new Error(m.fejl)) : f[0](m); } };
  w.onerror = e => { e.preventDefault?.(); if (VW === w) viskLuk('Viskeren kunne ikke starte'); }; return w;
}
function viskLuk(t) { clearTimeout(vLuk); if (!VW) return; VW.terminate(); VW = null; vSet = null; for (const k in vv) { vv[k][1](new Error(t || 'Afbrudt')); delete vv[k]; } }
const viskSpørg = (o, t) => new Promise((a, b) => { const id = ++wn; vv[id] = [a, b]; viskArbejder().postMessage({ ...o, id }, t || []); });
// billedets "aftryk" laves én gang og genbruges, så længe der ikke er visket noget ud tæt på den nye streg
function viskSe(bx) {
  const s = vSet; if (s && s.nr === billedNr && s.visk <= P.visk && !(bx && lapper.slice(s.visk, P.visk).some(l => { const h = l.hul || [l.x, l.y, l.x + l.efter.width, l.y + l.efter.height], m = 60; return h[0] - m < bx[2] && bx[0] < h[2] + m && h[1] - m < bx[3] && bx[1] < h[3] + m; }))) return s.p;
  const im = data(1024), n = vSet = { nr: billedNr, visk: P.visk, p: null }; n.p = viskSpørg({ op: 'se', im }, [im.data.buffer]).catch(e => { if (vSet === n) vSet = null; throw e; }); n.p.catch(() => {}); return n.p;
}
let fangNr = 0, fangP = Promise.resolve(); // antal streger, der er ved at blive til hele ting
function fangStreg(s, lag) {
  const m = lag.m.slice();
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (m[y * s.w + x] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) return;
  const k = base.width / s.w; fangNr++; const t = setTimeout(() => fangNr && !fjern.i && pille('Finder hele tingen'), 350);
  return fangP = fangP.catch(() => {}).then(async () => {
    try { await viskSe([x0 * k, y0 * k, x1 * k, y1 * k]); const { r } = await viskSpørg({ op: 'fang', streg: m, w: s.w, h: s.h }, [m.buffer]); if (!r || stregM !== s || !s.lag.includes(lag)) return; const R = lag.r = new Uint8Array(s.w * s.h);
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const u = kl((x + .5) * r.w / s.w - .5, 0, r.w - 1), v = kl((y + .5) * r.h / s.h - .5, 0, r.h - 1), i = u | 0, j = v | 0, i2 = Math.min(r.w - 1, i + 1), j2 = Math.min(r.h - 1, j + 1), f = u - i, g = v - j, q = (r.maske[j * r.w + i] * (1 - f) + r.maske[j * r.w + i2] * f) * (1 - g) + (r.maske[j2 * r.w + i] * (1 - f) + r.maske[j2 * r.w + i2] * f) * g, o = y * s.w + x; R[o] = q; }
      lagSaml(s);
    } catch (e) { if (e.message !== 'Afbrudt') console.warn(e); } finally { clearTimeout(t); fangNr--; if (!fangNr && !fjern.i) pille(''); }
  });
}
const spørg = (o, t) => new Promise((a, b) => { const id = ++wn; wv[id] = [a, b]; arbejder().postMessage({ ...o, id }, t || []); });
// lader hjælperen hvile, når den intet har at lave, så viskeren kan få dens hukommelse. Det, den har fundet, bliver i appen
function aiHvil() { if (W && !Object.keys(wv).length) { W.terminate(); W = null; delete ai.klar; } }
const data = m => { const s = Motor.skaleret(base, m), c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(s, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
const TXT = { himmel: 'Finder himlen', motiv: 'Finder motivet', dybde: 'Måler dybden', ansigter: 'Finder ansigter' };
function kræv(n, stille) { // stille: hjælper en effekt, så det gør ikke noget, hvis der ikke er fx himmel eller ansigter
  if (ai[n]) return ai[n]; const nr = billedNr;
  return ai[n] = (async () => {
    if (!ai.klar) ai.klar = (async () => { const l = data(768), s = data(1600); ai.w = l.width; ai.h = l.height; await spørg({ op: 'nyt', nr, lille: l, stor: s }); })();
    await ai.klar; pille(TXT[n], null, true); const r = await spørg({ op: n }); if (nr !== billedNr) return null;
    if (n === 'ansigter') { Motor.ansigter(r.ansigter); pille(r.ansigter.length || stille ? '' : 'Jeg kan ikke finde et ansigt på billedet', null, false, 2600); }
    else { if (n !== 'dybde') { masker[n][0] = r.maske; } if (n === 'himmel') Motor.spor(r.spor, ai.w, ai.h); Motor.maske(n, n === 'dybde' ? r.maske : masker[n][P.mv[n]] || r.maske, ai.w, ai.h); if (n === 'motiv') Motor.M.andel = r.andel; if (n === 'himmel') Motor.M.himAndel = r.andel; pille(stille ? '' : n === 'himmel' && r.andel < .004 ? 'Jeg kan ikke se nogen himmel på billedet. Er der en, så mal den ind med Ret masken' : n === 'motiv' && r.andel < .004 ? 'Jeg kan ikke finde et tydeligt motiv. Prøv Afstand' : '', null, false, 4200); }
    tegnSnart(); return r;
  })().catch(e => { delete ai[n]; delete ai.klar; if (nr === billedNr) pille('Det gik ikke: ' + e.message, null, false, 5000); return null; });
}
function behov(q = Motor.flet(P)) { // hvilke AI-lag skal bruges til de valgte indstillinger
  const b = []; if (q.himmel || q.himD) b.push('dybde', 'himmel'); if (q.naer || q.fjern || q.varmN || q.varmF || q.taage || q.dis || (q.slor && q.slorKilde === 'dybde')) b.push('dybde'); if (q.mLys || q.bLys || q.lysv || q.koldv || (q.slor && q.slorKilde === 'motiv')) b.push('dybde', 'motiv'); if (['hud', 'glans', 'ansLys', 'slank', 'smil', 'ojne', 'poser', 'ojenstr', 'taender', 'laeber'].some(k => q[k])) b.push('ansigter', 'dybde', 'motiv'); return [...new Set(b)];
}
const hentBehov = async () => { const egne = behov(P); for (const n of behov()) await kræv(n, !egne.includes(n)); if (P.himmel) await himmelInd(P.himmel); if (P.stem) Motor.lut(P.stem, STEMNINGER.id[P.stem].fn); };

let pt = 0; function pille(t, a, vent, tid) { const p = $('#pille'); clearTimeout(pt); if (!t) { pt = setTimeout(() => p.hidden = true, 150); return; } p.hidden = false; p.textContent = t; if (a != null) p.append(el('i', { style: `transform:scaleX(${a})` })); if (tid) pt = setTimeout(() => p.hidden = true, tid); }

/* ---------- tegning og visning ---------- */
let rq = 0; function tegnSnart() { if (!rq) rq = requestAnimationFrame(tegnNu); }
const RAM = { x: -.04, y: -.04, w: 1.08, h: 1.08 };
function mål() {
  const S = scene.getBoundingClientRect(), ram = aktiv === 'skaer' ? RAM : null, [a, b] = Motor.størrelse(P, ram), m = ram ? 8 : 0, k = Math.min((S.width - 2 * m) / a, (S.height - 2 * m) / b);
  return { S, ram, w: a * k, h: b * k, x: (S.width - a * k) / 2, y: (S.height - b * k) / 2, felt: ram || Motor.felt(P) };
}
function tegnNu() {
  rq = 0; if (!base || $('#red').hidden) return; skarptFør(); const m = mål(), d = Math.min(3, devicePixelRatio || 1), z = V.z, lang = Math.max(m.w, m.h) * d * Math.min(z, 3), g = Math.min(1, 2600 / lang), w = Math.max(1, Math.round(m.w * d * Math.min(z, 3) * g)), h = Math.max(1, Math.round(m.h * d * Math.min(z, 3) * g));
  if (z <= 1) { V.x = V.y = 0; } else { const ex = Math.max(0, (m.w * z - m.S.width) / 2 + 20), ey = Math.max(0, (m.h * z - m.S.height) / 2 + 20); V.x = kl(V.x, -ex, ex); V.y = kl(V.y, -ey, ey); }
  gl.style.width = m.w + 'px'; gl.style.height = m.h + 'px'; placer(m); gl.classList.toggle('uskygge', !!m.ram);
  const vis = penselTil === 'visk' ? 'streg' : penselTil; const rod = getComputedStyle(document.documentElement).getPropertyValue('--rod').trim(), c = [1, 3, 5].map(i => parseInt(rod.slice(i, i + 2), 16) / 255);
  try { Motor.tegn(P, { w, h, ram: m.ram, før, vis: før ? '' : vis, accent: c }); } catch (e) { console.error(e); pille('Tegningen fejlede: ' + e.message, null, false, 6000); }
  if (aktiv === 'skaer') beskVis(m); formVis(m);
}
function placer(m) { const cx = m.S.width / 2 + V.x, cy = m.S.height / 2 + V.y; gl.style.transform = `translate(${cx - m.w * V.z / 2}px,${cy - m.h * V.z / 2}px) scale(${V.z})`; }
function tilRam(px, py, m = mål()) { const u = (px - m.S.left - (m.S.width / 2 + V.x - m.w * V.z / 2)) / (m.w * V.z), v = (py - m.S.top - (m.S.height / 2 + V.y - m.h * V.z / 2)) / (m.h * V.z); return [m.felt.x + u * m.felt.w, m.felt.y + v * m.felt.h]; }
const tilKilde = (px, py, m) => Motor.tilKilde(P, ...tilRam(px, py, m));
// kilde → skærm (søges baglæns, så den følger drejning og perspektiv)
function tilSkærm(sx, sy, m) { let u = .5, v = .5; for (let i = 0; i < 24; i++) { const [a, b] = Motor.tilKilde(P, u, v), e = 1e-3, [a1, b1] = Motor.tilKilde(P, u + e, v), [a2, b2] = Motor.tilKilde(P, u, v + e), j11 = (a1 - a) / e, j21 = (b1 - b) / e, j12 = (a2 - a) / e, j22 = (b2 - b) / e, dt = j11 * j22 - j12 * j21, fx = sx - a, fy = sy - b; u += (j22 * fx - j12 * fy) / dt; v += (-j21 * fx + j11 * fy) / dt; } const U = (u - m.felt.x) / m.felt.w, Vv = (v - m.felt.y) / m.felt.h; return [m.S.width / 2 + V.x + (U - .5) * m.w * V.z, m.S.height / 2 + V.y + (Vv - .5) * m.h * V.z]; }

/* ---------- historik ---------- */
function gemTrin() { const s = JSON.stringify(P); if (hi >= 0 && hist[hi] === s) return; hist.length = hi + 1; hist.push(s); if (hist.length > 80) hist.shift(); hi = hist.length - 1; knapper(); gemSnart(); }
async function gåTil(n) { if (n < 0 || n >= hist.length) return; hi = n; const g = P; P = Object.assign(kopi(Motor.NUL), JSON.parse(hist[n])); if (g.visk !== P.visk) lapTil(g.visk, P.visk); else if (g.sks !== P.sks) skarptTegn(); maskInd(); knapper(); bygPanel(); await hentBehov(); tegnSnart(); gemSnart(); }
function maskInd() { for (const n of ['himmel', 'motiv']) { const a = masker[n][P.mv[n]]; if (a && Motor.M[n] !== a) Motor.maske(n, a, ai.w, ai.h); } }
function lapTil(fra, til) { if (fra === til) return; const x = base.getContext('2d'); while (fra < til) { const l = lapper[fra++]; if (l.art) skarptLæg(x, l); else x.drawImage(l.efter, l.x, l.y); } while (fra > til) { const l = lapper[--fra]; if (l.foer) x.drawImage(l.foer, l.x, l.y); else skarptLæg(x, lapper[fra - 1]); } Motor.ændret(); }
// "Gør skarpt" ligger som en lap over hele billedet. Den kan blandes med originalen, så længe der ikke er visket noget ud bagefter
function skarptLæg(x, l) { x.drawImage(l.bund, 0, 0); x.globalAlpha = P.sks / 100; x.drawImage(l.efter, 0, 0); x.globalAlpha = 1; }
let førLagt = false; function skarptFør() { if (før === førLagt) return; førLagt = før; const l = lapper[P.visk - 1]; if (!l || !l.art) return; const x = base.getContext('2d'); if (før) x.drawImage(l.bund, 0, 0); else skarptLæg(x, l); Motor.ændret(); }
let skarptQ = 0; function skarptTegn() { if (!skarptQ) skarptQ = requestAnimationFrame(() => { skarptQ = 0; const l = lapper[P.visk - 1]; if (!l || !l.art) return; skarptLæg(base.getContext('2d'), l); Motor.ændret(); tegnSnart(); }); }
function knapper() { $('#fort').disabled = hi <= 0 && !(aktiv === 'visk' && stregM && stregM.lag.length); $('#gent').disabled = hi >= hist.length - 1; }

/* ---------- skydere ---------- */
function skyder(k, o = {}) {
  const [t, a = -100, b = 100] = SK[k] || o.sk, d = o.std ?? (SK[k] ? std(k) : 0), hent = o.hent || (() => P[k]), sæt = o.saet || (v => { P[k] = v; });
  const ud = el('output'), fyld = el('i'), greb = el('b'), bane = el('div', {}, fyld, greb), r = el('div', { class: 'sk' + (o.bane ? ' farve' : ''), role: 'slider', tabindex: 0, 'aria-label': t, 'aria-valuemin': a, 'aria-valuemax': b, 'data-k': k }, el('span', {}, t), ud, bane);
  if (o.bane) r.style.setProperty('--bane', o.bane); const pc = v => (v - a) / (b - a) * 100; r.style.setProperty('--nul', pc(d) + '%');
  const vis = () => { const v = hent(), q = pc(v), z = pc(a < 0 ? 0 : a === 0 && !d ? 0 : d); ud.textContent = k === 'vinkel' ? v.toFixed(1).replace('.', ',') + '°' : (a < 0 && v > 0 ? '+' : '') + Math.round(v); greb.style.left = q + '%'; fyld.style.left = Math.min(q, z) + '%'; fyld.style.width = Math.abs(q - z) + '%'; r.classList.toggle('aendret', Math.abs(v - d) > .01); r.setAttribute('aria-valuenow', v); };
  const sætV = async (v, slut) => { v = kl(k === 'vinkel' ? Math.round(v * 10) / 10 : Math.round(v), a, b); if (v !== hent()) { sæt(v); vis(); if (o.ved) o.ved(); tegnSnart(); if (o.behov !== false && behov().some(n => !ai[n])) hentBehov().then(tegnSnart); } if (slut) { gemTrin(); mærk(); } };
  let g = null, sidst = 0;
  r.addEventListener('pointerdown', e => { if (e.button) return; const B = bane.getBoundingClientRect(); g = { x: e.clientX, y: e.clientY, v: hent(), w: B.width, l: B.left, i: false, id: e.pointerId, mus: e.pointerType === 'mouse' }; if (g.mus && e.clientY > B.top) { g.v = a + kl((e.clientX - B.left) / B.width, 0, 1) * (b - a); g.i = true; r.setPointerCapture(e.pointerId); sætV(g.v); } });
  r.addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.i) { if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) { g = null; return; } if (Math.abs(dx) < 4) return; g.i = true; g.x = e.clientX; try { r.setPointerCapture(e.pointerId); } catch { } return; } let v = g.v + (e.clientX - g.x) / g.w * (b - a); if (Math.abs(v - d) < (b - a) * .012) v = d; sætV(v); });
  const slip = e => { if (!g) return; if (g.i) sætV(hent(), true); else if (e.type === 'pointerup') { const n = Date.now(); if (n - sidst < 350) { sætV(d, true); sidst = 0; } else sidst = n; } g = null; };
  r.addEventListener('pointerup', slip); r.addEventListener('pointercancel', slip); r.addEventListener('dblclick', () => sætV(d, true));
  r.addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (s) { e.preventDefault(); sætV(hent() + s * (e.shiftKey ? 10 : 1) * (k === 'vinkel' ? .1 : 1), true); } }); r.vis = vis; vis(); return r;
}
const chip = (t, til, ved, ikon) => el('button', { class: 'chip' + (til ? ' til' : ''), onclick: ved, html: ikon ? ik(ikon, 20) + (t ? `<span>${t}</span>` : '') : '', 'aria-pressed': !!til }, ikon ? '' : t);
function brugt(ks) { return ks.some(k => k === 'mix' ? P.mix && P.mix.some(m => m.some(x => x)) : k === 'kurve' ? !!P.kurve : k === 'form' ? P.form.some(f => f.k) : k === 'sks' ? lapper.slice(0, P.visk).some(l => l.art) : k === 'graense' || k === 'vigS' || k === 'kornS' || k === 'glodS' ? false : P[k] !== Motor.NUL[k]); }
function mærk() { document.querySelectorAll('#under button[data-d]').forEach(b => { const d = DELE[aktiv].find(x => x[0] === b.dataset.d); b.classList.toggle('brugt', brugt(d[2])); }); }

/* ---------- panelet ---------- */
function visFane(n) { aktiv = n; V = { z: 1, x: 0, y: 0 }; penselTil = n === 'visk' ? 'visk' : null; $('#pen').hidden = true; clearTimeout(vLuk); if (n === 'visk') { penLæg = 1; if (heleTing) viskSe().catch(() => {}); } else if (VW) vLuk = setTimeout(() => { if (aktiv !== 'visk' && !fjern.i && !skarptI) viskLuk(); }, 60000); bygPanel(); $('#besk').hidden = n !== 'skaer'; if (n === 'visk') nyStreg(); tegnSnart(); document.querySelectorAll('#faner button').forEach(b => { const t = b.dataset.f === n; b.classList.toggle('til', t); b.setAttribute('aria-current', t); }); }
function bygPanel() {
  const u = $('#under'), i = $('#ind'), ru = u.scrollLeft; u.replaceChildren(); i.replaceChildren(); i.scrollTop = 0; $('#form').hidden = true;
  if (DELE[aktiv]) {
    for (const [d, t] of DELE[aktiv]) u.append(el('button', { 'data-d': d, class: d === del[aktiv] ? 'til' : '', onclick: e => { del[aktiv] = d; bygPanel(); e.target.scrollIntoView({ inline: 'center', block: 'nearest' }); tegnSnart(); } }, t)); mærk(); u.scrollLeft = ru; $(`#under [data-d="${del[aktiv]}"]`)?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    const d = DELE[aktiv].find(x => x[0] === del[aktiv]);
    if (aktiv === 'folk' && d[0] !== 'form') kræv('ansigter');
    if (d[0] === 'skarpt') return skarptPanel(i); if (d[0] === 'mix') return mixPanel(i); if (d[0] === 'kurve') return kurvePanel(i); if (d[0] === 'form') return formPanel(i);
    if (d[0] === 'loft') i.append(el('p', { class: 'tekst' }, 'Appen ser på billedet og retter lys, kontrast og farver. Træk til det ser rigtigt ud.'));
    if (d[0] === 'sh') i.append(el('div', { class: 'ræk', style: 'padding:2px 16px 4px' }, chip('Farver', !P.sh, () => { P.sh = 0; gemTrin(); bygPanel(); tegnSnart(); }), chip('Sort-hvid', P.sh, () => { P.sh = 1; gemTrin(); bygPanel(); tegnSnart(); })));
    for (const k of d[2]) if (k !== 'sh') i.append(skyder(k, d[0] === 'sh' ? { ved: () => { P.sh = 1; } } : {}));
    if (d[0] === 'loft') i.append(el('div', { class: 'ræk', style: 'padding:8px 16px' }, el('button', { class: 'knap', onclick: () => { del.juster = 'lys'; bygPanel(); } }, 'Finjustér selv')));
    return;
  }
  ({ stem: stemPanel, himmel: himmelPanel, slor: slorPanel, visk: viskPanel, skaer: skaerPanel })[aktiv](u, i);
}
let skarptI = false; function skarptPanel(i) {
  const l = lapper[P.visk - 1], øverst = l && l.art ? l : null, under = !øverst && lapper.slice(0, P.visk).some(q => q.art), valg = (t, m) => chip(t, øverst && øverst.mere === m, () => gørSkarpt(m));
  if (under) return i.append(el('p', { class: 'tekst' }, 'Billedet er gjort skarpt, og der er visket noget ud bagefter. Fortryd det, der er visket ud, hvis du vil ændre skarpheden.'));
  if (!øverst) return i.append(el('p', { class: 'tekst' }, 'Til uskarpe billeder. Appen måler, hvor uskarpt billedet er, og tegner kanter og detaljer op igen. Er billedet rystet, hjælper det kun lidt.'), el('div', { class: 'ræk', style: 'padding:6px 16px 10px' }, el('button', { class: 'knap stor', id: 'goerskarpt', style: 'flex:1', disabled: skarptI || null, onclick: () => gørSkarpt(1) }, 'Gør billedet skarpt')));
  i.append(skyder('sks', { behov: false, ved: skarptTegn }), el('div', { class: 'ræk', style: 'padding:6px 16px 4px' }, valg('Mild', 1.6), valg('Passende', 1), valg('Kraftig', .6)), el('p', { class: 'tekst' }, 'Er billedet meget uskarpt, så prøv Kraftig. Ser det kunstigt ud, så prøv Mild, eller skru ned for styrken.'));
}
async function gørSkarpt(mere) {
  const top = lapper[P.visk - 1], gl_ = top && top.art ? top : null; if (skarptI || fjern.i || !base || gl_ && gl_.mere === mere) return; skarptI = true; const nr = billedNr, v0 = P.visk; bygPanel(); clearTimeout(vLuk);
  try {
    let efter = lapper.slice(0, v0).find(l => l.art && gl_ && l.bund === gl_.bund && l.mere === mere)?.efter, r = null; const bund = gl_ ? gl_.bund : (() => { const c = el('canvas', { width: base.width, height: base.height }); c.getContext('2d').drawImage(base, 0, 0); return c; })();
    if (!efter) {
      pille('Ser på billedet'); await kræv('ansigter', true); if (nr !== billedNr) return; aiHvil();
      const an = (Motor.M.ansigter || []).map(p => { let a = [1e9, 1e9, -1e9, -1e9]; for (let j = 0; j < p.length; j += 2) a = [Math.min(a[0], p[j]), Math.min(a[1], p[j + 1]), Math.max(a[2], p[j]), Math.max(a[3], p[j + 1])]; return a; });
      const k = Math.min(1, 2800 / Math.max(bund.width, bund.height)), W = Math.round(bund.width * k), H = Math.round(bund.height * k), s = el('canvas', { width: W, height: H }), x = s.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(bund, 0, 0, W, H); const im = x.getImageData(0, 0, W, H); s.width = s.height = 1;
      pille('Gør billedet skarpt', 0); r = await viskSpørg({ op: 'skaerp', im, mere, ansigter: an }, [im.data.buffer]); if (nr !== billedNr) return;
      const o = el('canvas', { width: r.w, height: r.h }); o.getContext('2d').putImageData(new ImageData(r.data, r.w, r.h), 0, 0); r.data = null; efter = el('canvas', { width: bund.width, height: bund.height }); const y = efter.getContext('2d'); y.drawImage(bund, 0, 0); y.imageSmoothingQuality = 'high'; y.drawImage(o, 0, 0, bund.width, bund.height); o.width = o.height = 1;
    }
    if (P.visk !== v0) return pille('Billedet blev ændret undervejs. Prøv igen', null, false, 4000);
    lapper.length = v0; lapper.push({ art: 'skarp', mere, x: 0, y: 0, bund, foer: gl_ ? null : bund, efter }); lapTil(v0, v0 + 1); P.visk = v0 + 1; gemTrin(); if (r && r.r > 1.62 && mere >= 1) pille('Billedet var ret skarpt i forvejen, så forskellen er lille', null, false, 4200); else pille('');
  } catch (e) { if (nr === billedNr) { console.warn(e); viskLuk(); pille(/fetch|hent|load/i.test(e.message) ? 'Hjælperen kunne ikke hentes. Prøv igen med net' : 'Det gik ikke: ' + e.message, null, false, 5000); } }
  finally { skarptI = false; if (nr === billedNr) { if (aktiv !== 'visk') vLuk = setTimeout(() => { if (aktiv !== 'visk' && !fjern.i && !skarptI) viskLuk(); }, 60000); bygPanel(); mærk(); knapper(); tegnSnart(); } }
}
function mixPanel(i) {
  const f = el('div', { class: 'rul farver', style: 'padding-top:4px;padding-bottom:4px' }); MIXF.forEach(([t, h], n) => f.append(el('button', { class: n === mixNr ? 'til' : '', style: `background:hsl(${h} 78% 52%)`, 'aria-label': t, onclick: () => { mixNr = n; bygPanel(); } }))); i.append(f);
  const m = (j, v) => { if (!P.mix) P.mix = MIXF.map(() => [0, 0, 0]); P.mix[mixNr][j] = v; }, h = MIXF[mixNr][1];
  [['Farvetone', `linear-gradient(90deg,hsl(${h - 32} 70% 52%),hsl(${h} 70% 52%),hsl(${h + 32} 70% 52%))`], ['Styrke', `linear-gradient(90deg,hsl(${h} 0% 55%),hsl(${h} 85% 52%))`], ['Lys', `linear-gradient(90deg,hsl(${h} 60% 18%),hsl(${h} 70% 50%),hsl(${h} 80% 84%))`]].forEach(([t, b], j) => i.append(skyder('mix' + j, { sk: [t, -100, 100], bane: b, hent: () => P.mix ? P.mix[mixNr][j] : 0, saet: v => m(j, v) })));
}
function kurvePanel(i) {
  const r = el('div', { class: 'ræk', style: 'padding:0 16px 6px' }); [['m', 'Lys'], ['r', 'Rød'], ['g', 'Grøn'], ['b', 'Blå']].forEach(([k, t]) => r.append(chip(t, k === kurveK, () => { kurveK = k; bygPanel(); }))); r.append(el('button', { class: 'chip', style: 'margin-left:auto', onclick: () => { P.kurve = null; gemTrin(); bygPanel(); tegnSnart(); } }, 'Nulstil'));
  const c = el('canvas', { id: 'kurve' }); i.append(r, c);
  const pk = () => (P.kurve && P.kurve[kurveK]) || [[0, 0], [1, 1]], d = Math.min(3, devicePixelRatio || 1), cs = getComputedStyle(document.documentElement), col = { m: cs.getPropertyValue('--ink'), r: '#e0402c', g: '#2f9a4a', b: '#3a72e0' }[kurveK];
  const hs = new Float32Array(64), D = data(200).data; for (let j = 0; j < D.length; j += 4) { const v = kurveK === 'm' ? .3 * D[j] + .59 * D[j + 1] + .11 * D[j + 2] : D[j + { r: 0, g: 1, b: 2 }[kurveK]]; hs[Math.min(63, v >> 2)]++; } const mx = Math.max(...hs.slice(1, 63), 1);
  const tegnK = () => { const B = c.getBoundingClientRect(); if (!B.width) return; c.width = B.width * d; c.height = B.height * d; const x = c.getContext('2d'); x.scale(d, d); const w = B.width, h = B.height, q = 10, X = v => q + v * (w - 2 * q), Y = v => h - q - v * (h - 2 * q); x.fillStyle = cs.getPropertyValue('--streg'); hs.forEach((v, j) => { const t = Math.min(1, v / mx) * (h - 2 * q); x.fillRect(X(j / 64), h - q - t, (w - 2 * q) / 64 + .6, t); }); x.strokeStyle = cs.getPropertyValue('--svag'); x.globalAlpha = .35; x.beginPath(); x.moveTo(X(0), Y(0)); x.lineTo(X(1), Y(1)); x.stroke(); x.globalAlpha = 1; const l = Motor.lin(pk()); x.strokeStyle = col; x.lineWidth = 2.2; x.beginPath(); for (let j = 0; j < 256; j++) x[j ? 'lineTo' : 'moveTo'](X(j / 255), Y(l[j])); x.stroke(); for (const p of pk()) { x.beginPath(); x.arc(X(p[0]), Y(p[1]), 6, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 2; x.strokeStyle = cs.getPropertyValue('--panel'); x.stroke(); } };
  let n = -1; const pos = e => { const B = c.getBoundingClientRect(); return [(e.clientX - B.left - 10) / (B.width - 20), 1 - (e.clientY - B.top - 10) / (B.height - 20), B]; };
  c.addEventListener('pointerdown', e => { const [x, y, B] = pos(e); if (!P.kurve) P.kurve = {}; if (!P.kurve[kurveK]) P.kurve[kurveK] = [[0, 0], [1, 1]]; const p = P.kurve[kurveK]; n = -1; let bd = 26; p.forEach((q, j) => { const dd = Math.hypot((q[0] - x) * B.width, (q[1] - y) * B.height); if (dd < bd) { bd = dd; n = j; } }); if (n < 0 && p.length < 10) { n = p.findIndex(q => q[0] > x); if (n < 0) n = p.length; p.splice(n, 0, [kl(x, 0, 1), kl(y, 0, 1)]); } c.setPointerCapture(e.pointerId); tegnK(); tegnSnart(); });
  c.addEventListener('pointermove', e => { if (n < 0) return; const [x, y] = pos(e), p = P.kurve[kurveK]; if (n > 0 && n < p.length - 1 && (y < -.22 || y > 1.22)) { p.splice(n, 1); n = -1; } else { const a = n ? p[n - 1][0] + .02 : 0, b = n < p.length - 1 ? p[n + 1][0] - .02 : 1; p[n] = [kl(x, a, b), kl(y, 0, 1)]; } tegnK(); tegnSnart(); });
  const slip = () => { n = -1; gemTrin(); mærk(); }; c.addEventListener('pointerup', slip); c.addEventListener('pointercancel', slip); requestAnimationFrame(tegnK);
}
function formPanel(i) {
  if (!P.form.length) { i.append(el('p', { class: 'tekst' }, 'Læg en cirkel over det, der skal være smallere eller bredere, fx en talje eller en arm.'), el('div', { style: 'padding:0 16px' }, el('button', { class: 'knap', onclick: () => { P.form.push({ x: .5, y: .5, r: .16, k: 0 }); formNr = 0; bygPanel(); tegnSnart(); } }, 'Tilføj cirkel'))); return; }
  formNr = Math.min(formNr, P.form.length - 1); const f = () => P.form[formNr];
  i.append(skyder('fk', { sk: ['Bredere – smallere', -100, 100], hent: () => f().k, saet: v => { f().k = v; } }), skyder('fr', { sk: ['Cirklens størrelse', 4, 50], std: 16, hent: () => f().r * 100, saet: v => { f().r = v / 100; } }));
  i.append(el('div', { class: 'ræk', style: 'padding:8px 16px' }, P.form.length < 8 ? el('button', { class: 'knap', onclick: () => { P.form.push({ x: .5, y: .5, r: .16, k: 0 }); formNr = P.form.length - 1; bygPanel(); tegnSnart(); } }, 'Ny cirkel') : null, P.form.length > 1 ? el('button', { class: 'knap', onclick: () => { formNr = (formNr + 1) % P.form.length; bygPanel(); tegnSnart(); } }, `Næste (${formNr + 1} af ${P.form.length})`) : null, el('button', { class: 'knap', onclick: () => { P.form.splice(formNr, 1); gemTrin(); bygPanel(); tegnSnart(); } }, 'Slet')));
}
function formVis(m) { const e = $('#form'), on = aktiv === 'folk' && del.folk === 'form' && P.form.length && !før; e.hidden = !on; if (!on) return; const f = P.form[Math.min(formNr, P.form.length - 1)], [x, y] = tilSkærm(f.x, f.y, m), [, y2] = tilSkærm(f.x, f.y + .01, m), [x2] = tilSkærm(f.x + .01, f.y, m); const H = Math.hypot(y2 - y, tilSkærm(f.x, f.y + .01, m)[0] - x) * 100, B = H * 1; e.style.left = x + 'px'; e.style.top = y + 'px'; const R = f.r * H; e.style.width = 2 * R + 'px'; e.style.height = 2.7 * R + 'px'; void x2; void B; }
{ const e = $('#form'); let g = null; e.addEventListener('pointerdown', q => { g = P.form[formNr]; e.setPointerCapture(q.pointerId); q.stopPropagation(); }); e.addEventListener('pointermove', q => { if (!g) return; const [x, y] = tilKilde(q.clientX, q.clientY); g.x = kl(x, 0, 1); g.y = kl(y, 0, 1); tegnSnart(); }); const s = () => { if (g) gemTrin(); g = null; }; e.addEventListener('pointerup', s); e.addEventListener('pointercancel', s); }

let brik = null; function stemPanel(u, i) {
  u.append(chip('Ét tryk', stemG < 0, () => { stemG = -1; bygPanel(); })); STEMNINGER.grupper.forEach((g, n) => u.append(chip(g.navn, n === stemG, () => { stemG = n; bygPanel(); })));
  if (stemG < 0) return effektPanel(i);
  if (!brik || brik.nr !== billedNr) { const c = document.createElement('canvas'); c.width = c.height = 148; const s = Math.min(base.width, base.height); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(Motor.skaleret(base, 600), 0, 0); const t = Motor.skaleret(base, 400), q = Math.min(t.width, t.height); x.drawImage(t, (t.width - q) / 2, (t.height - q) / 2, q, q, 0, 0, 148, 148); void s; brik = { nr: billedNr, d: x.getImageData(0, 0, 148, 148) }; }
  const r = el('div', { class: 'rul stribe', style: 'padding-top:4px;gap:8px' }), vælg = id => { P.stem = id; if (id) Motor.lut(id, STEMNINGER.id[id].fn); gemTrin(); bygPanel(); tegnSnart(); };
  r.append(el('button', { class: 'brik' + (P.stem ? '' : ' til'), onclick: () => vælg('') }, el('span', { class: 'tomt', html: ik('ingen', 26) }), 'Ingen'));
  for (const id of STEMNINGER.grupper[stemG].ids) { const c = el('canvas', { width: 148, height: 148 }), S = STEMNINGER.id[id], d = new ImageData(new Uint8ClampedArray(brik.d.data), 148, 148), a = d.data; for (let k = 0; k < a.length; k += 4) { const q = S.fn(a[k] / 255, a[k + 1] / 255, a[k + 2] / 255); a[k] = q[0] * 255; a[k + 1] = q[1] * 255; a[k + 2] = q[2] * 255; } c.getContext('2d').putImageData(d, 0, 0); r.append(el('button', { class: 'brik' + (P.stem === id ? ' til' : ''), onclick: () => vælg(id) }, c, S.navn)); }
  const gl_ = $('#ind .stribe')?.scrollLeft; i.append(r); if (P.stem) i.append(skyder('stemS')); r.querySelector('.til')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); void gl_;
}
// "Ét tryk": prøvebillederne laves af ens eget foto; med AI-lagene, så snart de er klar
let effNr = 0; function effektPanel(i) {
  const r = el('div', { class: 'rul stribe', style: 'padding-top:4px;gap:8px' }), nr = ++effNr, vælg = async id => { P.eff = id; gemTrin(); bygPanel(); tegnSnart(); if (id) { await hentBehov(); tegnSnart(); if (aktiv === 'stem' && stemG < 0) prøver(); } }, felter = [];
  r.append(el('button', { class: 'brik' + (P.eff ? '' : ' til'), onclick: () => vælg('') }, el('span', { class: 'tomt', html: ik('ingen', 26) }), 'Ingen'));
  for (const id in EFFEKTER) { const c = el('canvas', { width: 148, height: 148 }); felter.push([id, c]); r.append(el('button', { class: 'brik' + (P.eff === id ? ' til' : ''), 'data-e': id, onclick: () => vælg(id) }, c, EFFEKTER[id][0])); }
  const prøver = () => { let k = 0; const næste = () => { if (nr !== effNr || !base || $('#red').hidden || !felter[k]) return; const [id, c] = felter[k++]; try { c.getContext('2d').drawImage(Motor.mini({ ...P, eff: id, effS: 85 }, 148), 0, 0); } catch (e) { console.warn(e); return; } tegnNu(); setTimeout(næste, 12); }; næste(); };
  i.append(r); if (P.eff) i.append(skyder('effS')); r.querySelector('.til')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); setTimeout(prøver, 40);
}
async function himmelInd(id) {
  if (Motor.himmelId === id) return; const b = new Image(); b.src = egen[id] || `himmel/${id}.jpg`; try { await b.decode(); Motor.sætHimmel(id, b); tegnSnart(); } catch { pille('Himlen kunne ikke hentes', null, false, 3000); }
}
function himmelPanel(u, i) {
  if (penselTil === 'himmel') return maskPanel(u, i, 'himmel');
  u.append(el('span', { style: 'font-weight:600;line-height:36px' }, 'Vælg en ny himmel'));
  const r = el('div', { class: 'rul stribe', style: 'gap:8px;padding-bottom:6px' }), vælg = async id => { P.himmel = id; gemTrin(); bygPanel(); if (id) await hentBehov(); tegnSnart(); };
  r.append(el('button', { class: 'brik himmel' + (P.himmel ? '' : ' til'), onclick: () => vælg('') }, el('span', { class: 'tomt', html: ik('ingen', 26) }), 'Original'));
  for (const [id, t] of [...Object.keys(egen).map(k => [k, 'Din egen']), ...HIMLE]) r.append(el('button', { class: 'brik himmel' + (P.himmel === id ? ' til' : ''), onclick: () => vælg(id) }, el('img', { src: egen[id] || `himmel/${id}-s.jpg`, alt: '' }), t));
  r.append(el('button', { class: 'brik himmel', onclick: () => $('#himfil').click() }, el('span', { class: 'tomt', html: ik('plus', 26) }), 'Brug eget foto')); i.append(r);
  if (P.himmel) { i.append(el('div', { class: 'ræk', style: 'padding:2px 16px 4px' }, chip('Spejlvend', P.hSpejl, () => { P.hSpejl = P.hSpejl ? 0 : 1; gemTrin(); bygPanel(); tegnSnart(); }, 'spejl'), chip('Ret masken', false, async () => { await kræv('himmel'); penselTil = 'himmel'; bygPanel(); tegnSnart(); }, 'visk'))); for (const k of ['hLys', 'hStop', 'hH', 'hS', 'hX', 'hDis', 'hEv', 'hTemp', 'hSlor']) i.append(skyder(k)); }
  requestAnimationFrame(() => r.querySelector('.til')?.scrollIntoView({ inline: 'center', block: 'nearest' }));
}
function maskPanel(u, i, n) {
  u.append(chip('Mal til', penLæg, () => { penLæg = 1; bygPanel(); }), chip('Visk væk', !penLæg, () => { penLæg = 0; bygPanel(); }), el('button', { class: 'chip til', style: 'margin-left:auto;background:var(--rod);color:var(--paa)', onclick: () => { penselTil = null; bygPanel(); tegnSnart(); } }, 'Færdig'));
  i.append(skyder('pens', penStr()), el('p', { class: 'tekst' }, n === 'himmel' ? 'Det røde bliver til ny himmel, men grene bliver stående. Mal med én finger, og zoom med to.' : 'Det røde holdes skarpt. Mal med én finger, og zoom med to.'));
}
const penStr = () => ({ sk: ['Pensel', 8, 120], std: 34, hent: () => penS, saet: v => { penS = v; visPen(); }, behov: false });
function visPen() { const p = $('#pen'), S = scene.getBoundingClientRect(); p.hidden = false; p.style.cssText = `left:${S.width / 2}px;top:${S.height / 2}px;width:${penS}px;height:${penS}px`; clearTimeout(visPen.t); visPen.t = setTimeout(() => p.hidden = true, 700); }
function slorPanel(u, i) {
  if (penselTil === 'motiv') return maskPanel(u, i, 'motiv');
  const k = t => () => { P.slorKilde = t; if (!P.slor) P.slor = 45; gemTrin(); bygPanel(); hentBehov().then(tegnSnart); };
  u.append(chip('Bag motivet', P.slorKilde === 'motiv', k('motiv')), chip('Efter afstand', P.slorKilde === 'dybde', k('dybde')));
  if (P.slorKilde === 'motiv') u.append(chip('Ret masken', false, async () => { await kræv('dybde'); await kræv('motiv'); penselTil = 'motiv'; bygPanel(); tegnSnart(); }, 'visk'));
  i.append(skyder('slor')); if (P.slorKilde === 'dybde') { i.append(el('p', { class: 'tekst' }, 'Tryk på billedet dér, hvor det skal være skarpt.'), skyder('slorF'), skyder('slorD')); } i.append(skyder('slorLys'));
  const r = el('div', { class: 'ræk', style: 'padding:6px 16px' }, el('span', { style: 'font-weight:500;margin-right:auto' }, 'Pletternes form')); ['Runde', 'Sekskant', 'Femkant'].forEach((t, n) => r.append(chip(t, P.slorForm === n, () => { P.slorForm = n; gemTrin(); bygPanel(); tegnSnart(); }))); i.append(r);
}
function viskPanel(u, i) {
  const n = stregM && stregM.brugt; u.append(chip('Mal til', !!penLæg, () => { penLæg = 1; bygPanel(); }), chip('Visk af', !penLæg, () => { penLæg = 0; bygPanel(); }), chip('Hele tingen', heleTing, () => { heleTing = !heleTing; bygPanel(); }));
  i.append(skyder('pens', penStr()), el('div', { class: 'ræk', style: 'padding:10px 16px' }, el('button', { class: 'knap stor', id: 'fjern', style: 'flex:1', disabled: !n || fjern.i || null, onclick: fjern }, 'Fjern det røde'), el('button', { class: 'knap', style: 'min-height:50px', disabled: !n || null, onclick: () => { nyStreg(); bygPanel(); tegnSnart(); } }, 'Ryd')));
  i.append(el('p', { class: 'tekst' }, !penLæg ? 'Mal hen over det røde, der skal blive på billedet.' : heleTing ? 'Mal en streg hen over det, der skal væk, så finder jeg resten af tingen. Det bliver pænest, når du maler det hele, også skyggen, før du trykker på Fjern.' : 'Mal hen over alt det, der skal væk, også skyggen. Det bliver pænest, når det hele fjernes på én gang.'));
}
function skaerPanel(u, i) {
  const F = [['fri', 'Fri'], ['org', 'Original'], ['1:1', '1:1'], ['4:5', '4:5'], ['3:4', '3:4'], ['2:3', '2:3'], ['9:16', '9:16'], ['5:4', '5:4'], ['4:3', '4:3'], ['3:2', '3:2'], ['16:9', '16:9']];
  for (const [f, t] of F) u.append(chip(t, P.fmt === f, () => { P.fmt = f; if (f !== 'fri') { const a = asp(f), [w, h] = Motor.ramme(P), r = a * h / w; P.rect = r > 1 ? { x: 0, y: (1 - 1 / r) / 2, w: 1, h: 1 / r } : { x: (1 - r) / 2, y: 0, w: r, h: 1 }; } gemTrin(); bygPanel(); tegnSnart(); }));
  i.append(el('div', { class: 'ræk', style: 'padding:0 16px 4px' }, chip('Drej', false, drej90, 'drej'), chip('Spejl', P.fh, () => { P.fh ^= 1; P.vinkel = -P.vinkel; P.ph = -P.ph; if (P.rect) P.rect.x = 1 - P.rect.x - P.rect.w; gemTrin(); bygPanel(); tegnSnart(); }, 'spejl'), chip('Vend', P.fv, () => { P.fv ^= 1; P.vinkel = -P.vinkel; P.pv = -P.pv; if (P.rect) P.rect.y = 1 - P.rect.y - P.rect.h; gemTrin(); bygPanel(); tegnSnart(); }, 'spejlv'), el('button', { class: 'chip', style: 'margin-left:auto', onclick: () => { Object.assign(P, { rot: startRot, fh: 0, fv: 0, vinkel: 0, pv: 0, ph: 0, rect: null, fmt: 'fri' }); gemTrin(); bygPanel(); tegnSnart(); } }, 'Nulstil')));
  for (const k of ['vinkel', 'pv', 'ph']) i.append(skyder(k));
}
const asp = f => f === 'org' ? Motor.ramme(P)[0] / Motor.ramme(P)[1] : f.split(':').reduce((a, b) => a / b);
function drej90() { const r = P.rect; if (r) P.rect = { x: 1 - r.y - r.h, y: r.x, w: r.h, h: r.w }; P.rot = (P.rot + 1) % 4; [P.fh, P.fv] = [P.fv, P.fh]; [P.pv, P.ph] = [P.ph, -P.pv]; if (P.fmt.includes(':')) P.fmt = P.fmt.split(':').reverse().join(':'); gemTrin(); bygPanel(); tegnSnart(); }

/* ---------- beskæring på billedet ---------- */
const HJ = [[0, 0], [1, 0], [0, 1], [1, 1], [.5, 0], [.5, 1], [0, .5], [1, .5]];
{ const b = $('#besk'); HJ.forEach(([x, y], n) => b.append(el('b', { 'data-n': n, class: n < 4 ? '' : n < 6 ? 'k' : 'k l', style: `left:${x * 100}%;top:${y * 100}%` }))); let g = null;
  b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); const m = mål(); g = { n: e.target.dataset.n, r: Motor.felt(P), x: e.clientX, y: e.clientY, sx: RAM.w / m.w, sy: RAM.h / m.h, sidste: null }; g.sidste = g.r; });
  b.addEventListener('pointermove', e => {
    if (!g) return; const dx = (e.clientX - g.x) * g.sx, dy = (e.clientY - g.y) * g.sy, prøv = (ax, ay) => {
      let { x, y, w, h } = g.r; if (g.n === undefined) { x += ax; y += ay; } else { const [hx, hy] = HJ[g.n]; let x2 = x + w, y2 = y + h; if (hx === 0) x = Math.min(x + ax, x2 - .06); if (hx === 1) x2 = Math.max(x2 + ax, x + .06); if (hy === 0) y = Math.min(y + ay, y2 - .06); if (hy === 1) y2 = Math.max(y2 + ay, y + .06); w = x2 - x; h = y2 - y;
        if (P.fmt !== 'fri') { const [W0, H0] = Motor.ramme(P), k = asp(P.fmt) * H0 / W0; if (hx === .5) { const nw = h * k; x += (w - nw) / 2; w = nw; } else if (hy === .5) { const nh = w / k; y += (h - nh) / 2; h = nh; } else { const nh = w / k; if (hy === 0) y = y + h - nh; h = nh; } } }
      const r = { x, y, w, h }; if (g.n === undefined) { r.x = P.vinkel || P.pv || P.ph ? r.x : kl(r.x, 0, 1 - w); r.y = P.vinkel || P.pv || P.ph ? r.y : kl(r.y, 0, 1 - h); } return Motor.indenfor(P, r) ? r : null; };
    let r = prøv(dx, dy); for (let k = .9; !r && k > 0; k -= .1) r = prøv(dx * k, dy * k); const l = r && (prøv(dx, dy) || prøv(dx, 0) || prøv(0, dy) || r); if (l) { P.rect = g.sidste = l; tegnSnart(); }
  });
  const s = () => { if (g) gemTrin(); g = null; }; b.addEventListener('pointerup', s); b.addEventListener('pointercancel', s); }
function beskVis(m) { const b = $('#besk'), r = Motor.felt(P), x = (m.S.width - m.w) / 2, y = (m.S.height - m.h) / 2; b.hidden = false; b.style.left = x + (r.x - RAM.x) / RAM.w * m.w + 'px'; b.style.top = y + (r.y - RAM.y) / RAM.h * m.h + 'px'; b.style.width = r.w / RAM.w * m.w + 'px'; b.style.height = r.h / RAM.h * m.h + 'px'; }

/* ---------- pensel ---------- */
function nyStreg() { const k = Math.min(1, 1536 / Math.max(base.width, base.height)); stregM = { w: Math.round(base.width * k), h: Math.round(base.height * k), brugt: false }; stregM.a = new Uint8Array(stregM.w * stregM.h); stregM.lag = []; Motor.overlæg(stregM.a, stregM.w, stregM.h); knapper(); }
// det røde er lag på lag: hver streg (og det, den fandt) kan fortrydes for sig
function lagSaml(s) { const a = s.a.fill(0); for (const l of s.lag) for (let i = 0; i < a.length; i++) { const v = l.r ? l.r[i] : l.m[i]; if (v) a[i] = l.til ? Math.max(a[i], v) : Math.min(a[i], 255 - v); } s.brugt = s.lag.some(l => l.til); Motor.overlæg(a, s.w, s.h); knapper(); tegnSnart(); }
function fortryd() { if (aktiv === 'visk' && stregM && stregM.lag.length && !fjern.i) { stregM.lag.pop(); lagSaml(stregM); return bygPanel(); } gåTil(hi - 1); }
let heleTing = true, malQ = 0; function mal(a, b, m) { // a,b i kildekoordinater
  const visk = penselTil === 'visk', w = visk ? stregM.w : ai.w, h = visk ? stregM.h : ai.h, A = visk ? stregM.a : masker[penselTil][P.mv[penselTil]], [FW] = Motor.ramme(P), sk = m.felt.w * FW / (m.w * V.z), R = Math.max(1, penS / 2 * sk * (w / base.width)), x0 = a[0] * w, y0 = a[1] * h, x1 = b[0] * w, y1 = b[1] * h, n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (R * .3))), blød = visk ? 1.2 : Math.max(1.5, R * .35), LM = visk && stregM.lag.length ? stregM.lag[stregM.lag.length - 1].m : null;
  for (let i = 0; i <= n; i++) { const cx = x0 + (x1 - x0) * i / n, cy = y0 + (y1 - y0) * i / n; for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(h - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(w - 1, cx + R); x++) { const d = Math.hypot(x + .5 - cx, y + .5 - cy); if (d > R) continue; const v = kl((R - d) / blød, 0, 1) * 255, j = y * w + x; A[j] = penLæg ? Math.max(A[j], v) : Math.min(A[j], 255 - v); if (LM) LM[j] = Math.max(LM[j], v); } }
  if (!malQ) malQ = requestAnimationFrame(() => { malQ = 0; if (visk) Motor.overlæg(stregM.a, stregM.w, stregM.h); else Motor.maske(penselTil, A, w, h); tegnSnart(); });
}
function pletter(s) { // sammenhængende røde pletter, hver med sin ramme; pletter tæt på hinanden slås sammen
  const g = 4, W = Math.ceil(s.w / g), H = Math.ceil(s.h / g), c = new Uint8Array(W * H), ud = []; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.a[y * s.w + x] > 60) c[(y / g | 0) * W + (x / g | 0)] = 1;
  for (let i = 0; i < c.length; i++) if (c[i] === 1) { const k = [i], b = [1e9, 1e9, -1, -1]; c[i] = 2; while (k.length) { const j = k.pop(), x = j % W, y = j / W | 0; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) { const X = x + f, Y = y + e; if (X >= 0 && Y >= 0 && X < W && Y < H && c[Y * W + X] === 1) { c[Y * W + X] = 2; k.push(Y * W + X); } } } ud.push([b[0] * g, b[1] * g, Math.min(s.w - 1, b[2] * g + g - 1), Math.min(s.h - 1, b[3] * g + g - 1)]); }
  for (let i = 0; i < ud.length; i++) for (let j = i + 1; j < ud.length; j++) { const a = ud[i], b = ud[j], m = 24; if (a[0] - m < b[2] && b[0] - m < a[2] && a[1] - m < b[3] && b[1] - m < a[3]) { ud[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; ud.splice(j, 1); i = -1; break; } } return ud;
}
// smalle rester mellem to røde steder (en arm, en sko) tages med: de er næsten altid en del af det, der skal væk
function lukHul(M, R) {
  const { w, h } = M, voks = (t, v) => { const o = new Uint8Array(t.length), kør = (A, U, n, m, skr, trin) => { for (let j = 0; j < m; j++) { let l = -1e9; for (let i = 0; i < n; i++) { const p = j * skr + i * trin; if (A[p] === v) l = i; if (i - l <= R) U[p] = 1; } l = 1e9; for (let i = n - 1; i >= 0; i--) { const p = j * skr + i * trin; if (A[p] === v) l = i; if (l - i <= R) U[p] = 1; } } }; const b = new Uint8Array(t.length); kør(t, b, w, h, w, 1); if (v === 0) { for (let i = 0; i < b.length; i++) b[i] ^= 1; } const c = new Uint8Array(t.length); kør(b, c, h, w, 1, w); if (v === 0) { for (let i = 0; i < c.length; i++) o[i] = c[i] ^ 1; return o; } return c; };
  const t = new Uint8Array(M.a.length); for (let i = 0; i < t.length; i++) t[i] = M.a[i] > 60 ? 1 : 0; const u = voks(t, 1), e = voks(u, 0); for (let i = 0; i < t.length; i++) if (e[i] && !t[i]) M.a[i] = 255;
}
// hvor langt er der højst fra kant til kant i hullet? Billedets egen kant tæller ikke: dér er der intet at gå ud fra
function tykkelse(M, x0, y0, x1, y1) {
  const g = Math.max(1, Math.floor(Math.max(x1 - x0, y1 - y0) / 200)), w = Math.floor((x1 - x0) / g) + 3, h = Math.floor((y1 - y0) / g) + 3, d = new Float32Array(w * h), q = Math.SQRT2; let mx = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x0 + (x - 1) * g, Y = y0 + (y - 1) * g; d[y * w + x] = X < 0 || Y < 0 || X >= M.w || Y >= M.h || M.a[Y * M.w + X] > 60 ? 1e6 : 0; }
  const n = (x, y, a) => x < 0 || y < 0 || x >= w || y >= h ? 1e6 : d[y * w + x] + a;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], n(x - 1, y, 1), n(x, y - 1, 1), n(x - 1, y - 1, q), n(x + 1, y - 1, q)); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], n(x + 1, y, 1), n(x, y + 1, 1), n(x + 1, y + 1, q), n(x - 1, y + 1, q)); if (d[i] < 1e5 && d[i] > mx) mx = d[i]; }
  return 2 * mx * g;
}
async function fjern() {
  const s = stregM; if (!s || !s.brugt || fjern.i || skarptI) return; fjern.i = true; $('#fjern').disabled = true; const nr = billedNr; let antal = 0, ur = 0;
  try {
    pille('Fylder hullet ud', 0); await fangP; if (nr !== billedNr || stregM !== s) return; lapper.length = P.visk; const k = base.width / s.w, klaret = [];
    // er der visket ud tæt på før, laves hele området forfra: ellers bygger det nye videre på det gamle gæt
    const nye = pletter(s), M = { w: s.w, h: s.h, a: s.a.slice() }, gl = new Set(), tæt = (r, z) => { const m = 36; return r[0] - m < z[2] && z[0] < r[2] + m && r[1] - m < z[3] && z[1] < r[3] + m; };
    for (let igen = true; igen;) { igen = false; for (const l of lapper) if (l.hm && !gl.has(l) && [...nye, ...[...gl].map(z => z.hm.r)].some(r => tæt(r, l.hm.r))) { gl.add(l); igen = true; } }
    for (const { hm } of gl) { const [a0, b0, a1, b1] = hm.r, W0 = a1 - a0 + 1; for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) if (hm.a[(y - b0) * W0 + x - a0]) M.a[y * s.w + x] = 255; }
    lukHul(M, Math.round(.008 * Math.max(s.w, s.h))); const pl = pletter(M);
    for (const [no, [x0, y0, x1, y1]] of pl.entries()) {
      let n = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (M.a[y * s.w + x] > 60) n++; if (!n || gl.size && !nye.some(r => r[0] <= x1 && x0 <= r[2] && r[1] <= y1 && y0 <= r[3]) && !nye.some(r => tæt(r, [x0, y0, x1, y1])) || klaret.some(q => q[0] <= x0 && q[1] <= y0 && q[2] >= x1 && q[3] >= y1)) continue;
      // udsnit: hullet og nok af omgivelserne til, at man kan se, hvad der hører til bagved
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1, st = Math.max(bw, bh), sd = Math.max(1.8 * st, st + 150), uw = Math.min(s.w, Math.max(sd, bw * 1.3)), uh = Math.min(s.h, Math.max(sd, bh * 1.3)), ux = kl((x0 + x1 + 1 - uw) / 2, 0, s.w - uw), uy = kl((y0 + y1 + 1 - uh) / 2, 0, s.h - uh);
      const X = Math.floor(ux * k), Y = Math.floor(uy * k), w = Math.min(base.width - X, Math.ceil(uw * k)), h = Math.min(base.height - Y, Math.ceil(uh * k)), g = Math.min(1, 2800 / Math.max(w, h)), w2 = Math.max(32, Math.round(w * g)), h2 = Math.max(32, Math.round(h * g));
      const lav = (b, c) => { const e = el('canvas', { width: b, height: c }), x = e.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(base, X, Y, w, h, 0, 0, b, c); return [e, x, x.getImageData(0, 0, b, c)]; }, [c, cx, im] = lav(w2, h2);
      const mk = new Uint8Array(w2 * h2), rr = Math.max(1, Math.round(1.6 * k * g)); let kant = 0;
      for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) if (M.a[Math.min(s.h - 1, ((y + .5) / g + Y) / k | 0) * s.w + Math.min(s.w - 1, ((x + .5) / g + X) / k | 0)] > 60) mk[y * w2 + x] = 1;
      { const t = new Uint8Array(mk.length); for (let y = 0; y < h2; y++) for (let x = 0, l = -1e9; x < w2; x++) { const i = y * w2 + x; if (mk[i]) l = x; if (x - l <= rr) t[i] = 1; } for (let y = 0; y < h2; y++) for (let x = w2 - 1, l = 1e9; x >= 0; x--) { const i = y * w2 + x; if (mk[i]) l = x; if (l - x <= rr) t[i] = 1; } for (let x = 0; x < w2; x++) { for (let y = 0, l = -1e9; y < h2; y++) { const i = y * w2 + x; if (t[i]) l = y; if (y - l <= rr) mk[i] = 1; } for (let y = h2 - 1, l = 1e9; y >= 0; y--) { const i = y * w2 + x; if (t[i]) l = y; if (l - y <= rr) mk[i] = 1; } } }
      let ud; aiHvil(); try {
        // er hullet meget stort, ser modellen bedre helheden (vinduer, brædder, karme) i det lille format; skarpheden kommer bagefter
        const LG = st < 110 || tykkelse(M, x0, y0, x1, y1) * 384 / Math.max(uw, uh) > 130 ? 256 : 384, q = LG / Math.max(w, h), [, , lille] = lav(Math.max(64, Math.round(w * q / 16) * 16), Math.max(64, Math.round(h * q / 16) * 16));
        // modellen kan ikke selv fortælle, hvor langt den er; linjen følger telefonens egen fart fra sidste gang
        fjern.ur = px => { let ms = 45; try { ms = +localStorage.viskFart || 45; } catch { } const t0 = Date.now(), tot = px / 1000 * ms; clearInterval(ur); const vis = () => pille(pl.length > 1 ? `Fylder ud (${no + 1} af ${pl.length})` : 'Fylder hullet ud', 1 - Math.exp(-1.9 * (Date.now() - t0) / tot)); vis(); ur = setInterval(vis, 200); fjern.slut = () => { clearInterval(ur); try { localStorage.viskFart = Math.round((Date.now() - t0) / px * 1000); } catch { } }; };
        ud = (await viskSpørg({ op: 'udfyld', im, lille, maske: mk })).data; fjern.slut?.();
      } catch (e) { // ingen net første gang, eller for lidt hukommelse: brug den gamle, enkle metode
        clearInterval(ur); if (nr !== billedNr) return; console.warn(e); viskLuk(); pille('Fylder hullet ud', 0); const z = Math.min(1, 1500 / Math.max(w2, h2), Math.sqrt(260000 / Math.max(1, mk.reduce((a, b) => a + b, 0)))), [zc, zx, zi] = lav(Math.max(16, Math.round(w2 * z)), Math.max(16, Math.round(h2 * z))), zm = new Uint8Array(zc.width * zc.height);
        for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) if (mk[y * w2 + x]) zm[Math.min(zc.height - 1, y * zc.height / h2 | 0) * zc.width + Math.min(zc.width - 1, x * zc.width / w2 | 0)] = 1;
        const sv = (await spørg({ op: 'visk', im: zi, maske: zm })).data; for (let i = 0; i < zm.length; i++) sv[i * 4 + 3] = zm[i] * 255; zx.putImageData(new ImageData(sv, zc.width, zc.height), 0, 0); cx.clearRect(0, 0, w2, h2); cx.imageSmoothingQuality = 'high'; cx.drawImage(zc, 0, 0, w2, h2); fjern.gammel = true;
      } finally { fjern.ur = null; }
      if (nr !== billedNr) return; if (ud) cx.putImageData(new ImageData(ud, w2, h2), 0, 0);
      const før_ = el('canvas', { width: w, height: h }), ef = el('canvas', { width: w, height: h }); før_.getContext('2d').drawImage(base, X, Y, w, h, 0, 0, w, h); const ex = ef.getContext('2d'); ex.drawImage(før_, 0, 0); ex.imageSmoothingQuality = 'high'; ex.drawImage(c, 0, 0, w, h);
      const ha = [Math.floor(ux), Math.floor(uy), Math.min(s.w - 1, Math.ceil(ux + uw)), Math.min(s.h - 1, Math.ceil(uy + uh))]; let hr = [1e9, 1e9, -1, -1]; for (let y = ha[1]; y <= ha[3]; y++) for (let x = ha[0]; x <= ha[2]; x++) if (M.a[y * s.w + x] > 60) hr = [Math.min(hr[0], x), Math.min(hr[1], y), Math.max(hr[2], x), Math.max(hr[3], y)];
      const hw = hr[2] - hr[0] + 1, hb = new Uint8Array(hw * (hr[3] - hr[1] + 1)); for (let y = hr[1]; y <= hr[3]; y++) for (let x = hr[0]; x <= hr[2]; x++) if (M.a[y * s.w + x] > 60) hb[(y - hr[1]) * hw + x - hr[0]] = 1;
      lapper.push({ x: X, y: Y, foer: før_, efter: ef, hul: hr.map(z => z * k), hm: { r: hr, a: hb } }); base.getContext('2d').drawImage(ef, X, Y); antal++; klaret.push([ux, uy, ux + uw, uy + uh]);
    }
    P.visk += antal; antal = 0; Motor.ændret(); nyStreg(); gemTrin(); if (fjern.gammel) pille('Den nye visker kunne ikke hentes, så jeg brugte den gamle. Prøv igen med net.', null, false, 5000); else pille('');
  } catch (e) { P.visk += antal; Motor.ændret(); pille('Det gik ikke: ' + e.message, null, false, 4000); } finally { clearInterval(ur); fjern.i = fjern.gammel = false; if (aktiv === 'visk') bygPanel(); tegnSnart(); }
}

/* ---------- fingre på billedet ---------- */
{ const F = new Map(); let g = null, holdt = 0, sidst = 0, st = null;
  const midt = () => { const a = [...F.values()]; return a.length > 1 ? { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) } : { x: a[0].x, y: a[0].y, d: 0 }; };
  const zoomTil = (z, px, py) => { const S = scene.getBoundingClientRect(), cx = px - S.left - S.width / 2 - V.x, cy = py - S.top - S.height / 2 - V.y, k = z / V.z; V.x -= cx * (k - 1); V.y -= cy * (k - 1); V.z = z; };
  scene.addEventListener('pointerdown', e => {
    if (aktiv === 'skaer' || e.button) return; F.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { scene.setPointerCapture(e.pointerId); } catch { }
    clearTimeout(holdt); if (F.size === 2) { if (st) { st = null; if (penselTil === 'visk' && stregM.lag.length) { stregM.lag.pop(); lagSaml(stregM); } $('#pen').hidden = true; } if (før) { før = false; tegnSnart(); } g = { ...midt(), z: V.z, to: true }; return; } if (F.size > 2) return;
    g = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, flyt: false };
    if (penselTil) { const m = mål(); if (penselTil !== 'visk') { const a = masker[penselTil], v = a.length; a[v] = new Uint8Array(a[P.mv[penselTil]] || ai.w * ai.h); P.mv[penselTil] = v; } st = { m, p: tilKilde(e.clientX, e.clientY, m) }; if (penselTil === 'visk') { if (fjern.i) { st = null; return; } stregM.lag.push({ til: penLæg, m: new Uint8Array(stregM.w * stregM.h), r: null }); if (penLæg) stregM.brugt = true; } mal(st.p, st.p, m); knapper(); penVed(e); }
    else holdt = setTimeout(() => { if (g && !g.flyt && V.z === 1) { før = g.hold = true; tegnSnart(); } }, 260);
  });
  const penVed = e => { const p = $('#pen'), S = scene.getBoundingClientRect(); p.hidden = false; clearTimeout(visPen.t); p.style.cssText = `left:${e.clientX - S.left}px;top:${e.clientY - S.top}px;width:${penS}px;height:${penS}px`; };
  scene.addEventListener('pointermove', e => {
    if (penselTil && e.pointerType === 'mouse') penVed(e); if (!F.has(e.pointerId) || !g) return; F.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.to && F.size >= 2) { const m = midt(); V.x += m.x - g.x; V.y += m.y - g.y; g.x = m.x; g.y = m.y; if (g.d > 10) { zoomTil(kl(V.z * m.d / g.d, 1, 8), m.x, m.y); } g.d = m.d; tegnSnart(); return; }
    if (st) { for (const q of (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).slice(-6)) { const p = tilKilde(q.clientX, q.clientY, st.m); mal(st.p, p, st.m); st.p = p; } penVed(e); return; }
    if (g.to) return; if (!g.flyt && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 8) { g.flyt = true; clearTimeout(holdt); } if (g.flyt && V.z > 1) { V.x += e.clientX - g.x; V.y += e.clientY - g.y; tegnSnart(); } g.x = e.clientX; g.y = e.clientY;
  });
  const op = async e => {
    if (!F.delete(e.pointerId)) return; clearTimeout(holdt); if (e.pointerType !== 'mouse') $('#pen').hidden = true;
    if (st) { st = null; if (penselTil === 'visk') { bygPanel(); const l = stregM.lag[stregM.lag.length - 1]; if (l && l.til && heleTing) fangStreg(stregM, l); } else gemTrin(); g = null; return; } if (før && g && g.hold) { før = false; tegnSnart(); g = null; return; }
    if (F.size) { g = g && g.to ? { ...midt(), sx: 0, sy: 0, flyt: true } : g; if (g) g.to = false; return; }
    if (g && !g.flyt && !g.to && e.type === 'pointerup') { const n = Date.now(); if (n - sidst < 320) { sidst = 0; if (V.z > 1) V = { z: 1, x: 0, y: 0 }; else zoomTil(3, e.clientX, e.clientY); tegnSnart(); } else { sidst = n; if (aktiv === 'slor' && P.slorKilde === 'dybde') { await kræv('dybde'); const [x, y] = tilKilde(e.clientX, e.clientY), d = Motor.M.dybde; if (d && x >= 0 && y >= 0 && x < 1 && y < 1) { P.slorF = Math.round(d[(y * ai.h | 0) * ai.w + (x * ai.w | 0)] / 2.55); if (!P.slor) P.slor = 45; gemTrin(); bygPanel(); tegnSnart(); } } } }
    g = null;
  };
  scene.addEventListener('pointerup', op); scene.addEventListener('pointercancel', op); scene.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !st) $('#pen').hidden = true; });
  scene.addEventListener('wheel', e => { if (aktiv === 'skaer') return; e.preventDefault(); if (e.ctrlKey || !e.deltaX) zoomTil(kl(V.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), 1, 8), e.clientX, e.clientY); else { V.x -= e.deltaX; V.y -= e.deltaY; } tegnSnart(); }, { passive: false }); }

/* ---------- åbn billede ---------- */
async function afkod(b) {
  const prøv = async q => { if (window.createImageBitmap) try { return await createImageBitmap(q, { imageOrientation: 'from-image' }); } catch { } const u = URL.createObjectURL(q), i = new Image(); i.src = u; try { await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); } };
  try { return await prøv(b); } catch { }
  const d = new Uint8Array(await b.arrayBuffer()), f = []; // RAW-filer har et færdigt JPEG-billede liggende indeni: find det største
  for (let i = 0; i < d.length - 3; i++) if (d[i] === 0xFF && d[i + 1] === 0xD8 && d[i + 2] === 0xFF) f.push(i);
  const ud = f.map((s, n) => ({ s, e: f[n + 1] || d.length })).sort((a, b) => (b.e - b.s) - (a.e - a.s)).slice(0, 6); let bedst = null;
  for (const { s } of ud) try { const i = await prøv(new Blob([d.subarray(s)], { type: 'image/jpeg' })); if (!bedst || i.width > bedst.width) bedst = i; } catch { } if (bedst && bedst.width >= 600) return bedst; throw new Error('Filen kan ikke læses som billede');
}
async function hentExif(b) { // dato, sted og kamera følger med, når billedet gemmes
  try {
    const d = new Uint8Array(await b.slice(0, 262144).arrayBuffer());
    if (d[0] === 0xFF && d[1] === 0xD8) { let i = 2; while (i < d.length - 4 && d[i] === 0xFF) { const l = d[i + 2] << 8 | d[i + 3]; if (d[i + 1] === 0xE1 && String.fromCharCode(...d.subarray(i + 4, i + 8)) === 'Exif') return retExif(d.slice(i + 10, i + 2 + l)); if (d[i + 1] === 0xDA) break; i += 2 + l; } return null; }
    if (String.fromCharCode(...d.subarray(4, 8)) !== 'ftyp') return null;
    const f = new Uint8Array(await b.arrayBuffer()); // HEIC: oplysningerne ligger et sted inde i filen
    for (let i = 0; i < f.length - 14; i++) if (f[i] === 0x45 && f[i + 1] === 0x78 && f[i + 2] === 0x69 && f[i + 3] === 0x66 && !f[i + 4] && !f[i + 5] && ((f[i + 6] === 0x4D && f[i + 7] === 0x4D && f[i + 9] === 42) || (f[i + 6] === 0x49 && f[i + 7] === 0x49 && f[i + 8] === 42))) return retExif(f.slice(i + 6, i + 6 + 65000));
  } catch { } return null;
}
function retExif(e) { // billedet er allerede vendt rigtigt, og den gamle miniature passer ikke længere
  const v = new DataView(e.buffer, e.byteOffset, e.byteLength), le = v.getUint16(0) === 0x4949, STR = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8]; let slut = 8;
  const gå = (o, først) => { if (!o || o + 2 > e.length) return; const n = v.getUint16(o, le); slut = Math.max(slut, o + 6 + n * 12); for (let k = 0; k < n; k++) { const q = o + 2 + k * 12, t = v.getUint16(q, le), l = (STR[v.getUint16(q + 2, le)] || 1) * v.getUint32(q + 4, le); if (l > 4) slut = Math.max(slut, v.getUint32(q + 8, le) + l); if (t === 0x0112 && først) v.setUint16(q + 8, 1, le); if (t === 0x8769 || t === 0x8825 || t === 0xA005) gå(v.getUint32(q + 8, le)); } if (først) v.setUint32(o + 2 + n * 12, 0, le); };
  gå(v.getUint32(4, le), true); if (slut > e.length || slut > 65500) return null;
  const ud = new Uint8Array(slut + 10); ud.set([0xFF, 0xE1, (slut + 8) >> 8, (slut + 8) & 255, 0x45, 0x78, 0x69, 0x66, 0, 0]); ud.set(e.subarray(0, slut), 10); return ud;
}
let glKlar = false; function startGl() { if (glKlar) return; Motor.init(gl); if ((navigator.deviceMemory || 8) <= 3) Motor.visStr = 1280; glKlar = true; gl.addEventListener('webglcontextlost', e => { e.preventDefault(); try { sessionStorage.fortsaet = pid || ''; } catch { } gemNu().finally(() => location.reload()); }); }
async function åbn(b, n, projekt, o = {}) {
  try {
    pilleStart('Åbner billedet'); const i = await afkod(b); startGl(); const k = Math.min(1, 4096 / Math.max(i.width, i.height), Math.sqrt(16.5e6 / (i.width * i.height))); base = el('canvas', { width: Math.round(i.width * k), height: Math.round(i.height * k) }); const x = base.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, base.width, base.height); x.drawImage(i, 0, 0, base.width, base.height); if (i.close) i.close();
    billedNr++; viskLuk(); for (const q in ai) delete ai[q]; fil = b; navn = (n || 'billede').replace(/\.[^.]+$/, ''); exif = await hentExif(b) || o.exif || projekt?.exif || null; startRot = projekt ? projekt.startRot || 0 : o.rot || 0; kildeId = projekt ? projekt.kildeId || null : o.kildeId || null; lapper = []; masker = { himmel: [], motiv: [] }; brik = null; P = kopi(Motor.NUL); P.rot = startRot; hist = []; hi = -1; før = false; V = { z: 1, x: 0, y: 0 }; Motor.sæt(base); pid = projekt ? projekt.id : o.pid || Date.now();
    if (projekt) { Object.assign(P, projekt.P); egen = projekt.egen || {}; for (const l of projekt.lapper || []) { const c = async q => { const m = await afkod(q), t = el('canvas', { width: m.width, height: m.height }); t.getContext('2d').drawImage(m, 0, 0); return t; }; const f = l.foer ? await c(l.foer) : null; lapper.push({ x: l.x, y: l.y, foer: f, efter: await c(l.efter), hul: l.hul, hm: l.hm, ...(l.art ? { art: l.art, mere: l.mere, bund: f || lapper[lapper.length - 1].bund } : {}) }); } const q = P.visk; P.visk = 0; lapTil(0, q); P.visk = q; } else egen = {};
    $('#start').hidden = true; $('#red').hidden = false; pilleStart(''); visFane('juster'); hist = [JSON.stringify(P)]; hi = 0; knapper();
    if (projekt) { const mv = projekt.masker || {}; for (const m of ['himmel', 'motiv']) if (P.mv[m]) { await kræv(m); masker[m] = mv[m] || masker[m]; } await hentBehov(); maskInd(); } tegnSnart(); return true;
  } catch (e) { console.error(e); if (IND && !indForside) return false; pilleStart('Billedet kunne ikke åbnes: ' + e.message, 5000); }
}
function pilleStart(t, tid) { const k = $('#vaelg'); if (!$('#start').hidden) { k.textContent = t || 'Vælg billede'; k.disabled = !!t && !tid; if (tid) setTimeout(() => { k.textContent = 'Vælg billede'; }, tid); } else pille(t, null, false, tid); if (!t) { k.textContent = 'Vælg billede'; k.disabled = false; } }

/* ---------- gemte kladder på enheden ---------- */
const DB = () => new Promise((a, b) => { const r = indexedDB.open('fotorediger', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); });
const lager = async (m, f) => { const d = await DB(); return new Promise((a, b) => { const t = d.transaction('p', m), r = f(t.objectStore('p')); t.oncomplete = () => { a(r && r.result); d.close(); }; t.onerror = () => { b(t.error); d.close(); }; }); };
const tilBlob = (c, t = 'image/jpeg', q = .92) => new Promise(a => c.toBlob(a, t, q));
let gt = 0; function gemSnart() { clearTimeout(gt); gt = setTimeout(gemNu, 1400); }
async function gemNu() {
  clearTimeout(gt); if (!base || !fil || hist.length < 2) return; try {
    const m = mål(), k = 320 / Math.max(m.w, m.h), t = el('canvas', { width: Math.max(1, Math.round(m.w * k)), height: Math.max(1, Math.round(m.h * k)) }); Motor.tegn(P, { w: t.width, h: t.height }); t.getContext('2d').drawImage(gl, 0, 0); tegnNu();
    const id = pid, L = []; for (const l of lapper.slice(0, P.visk)) L.push({ x: l.x, y: l.y, hul: l.hul, hm: l.hm, art: l.art, mere: l.mere, foer: l.foer && (l.fb ||= await tilBlob(l.foer, 'image/jpeg', .95)), efter: l.eb ||= await tilBlob(l.efter, 'image/jpeg', .95) });
    const mk = {}; for (const n of ['himmel', 'motiv']) if (P.mv[n]) { mk[n] = []; mk[n][0] = masker[n][0]; mk[n][P.mv[n]] = masker[n][P.mv[n]]; }
    await lager('readwrite', s => s.put({ id, tid: Date.now(), navn, fil, P: kopi(P), lapper: L, masker: mk, egen, startRot, kildeId, exif, tn: t.toDataURL('image/jpeg', .8) })); const a = await lager('readonly', s => s.getAll()); a.sort((x, y) => y.tid - x.tid); for (const g of a.slice(12)) await lager('readwrite', s => s.delete(g.id));
  } catch (e) { console.warn('kladde', e); }
}
const kladder = async () => { try { return (await lager('readonly', s => s.getAll())).sort((x, y) => y.tid - x.tid); } catch { return []; } };
async function visSeneste() { try { const a = await kladder(); $('#seneste').hidden = !a.length; $('#sliste').replaceChildren(...a.map(p => el('div', {}, el('img', { src: p.tn, alt: '' }), el('button', { class: 'aabn', 'aria-label': 'Åbn ' + p.navn, onclick: () => åbn(p.fil, p.navn, p) }), el('button', { class: 'slet', 'aria-label': 'Slet kladden', html: ik('luk', 18), onclick: () => ark('Slet kladden?', el('p', { style: 'margin:0' }, 'Redigeringen forsvinder. Dit originale foto bliver, hvor det er.'), el('button', { class: 'knap stor', onclick: async () => { await lager('readwrite', s => s.delete(p.id)); lukArk(); visSeneste(); } }, 'Slet kladden')) })))); return a; } catch { return []; } }

/* ---------- gem ---------- */
function ark(t, ...b) { lukArk(); const a = el('div', { class: 'ark', role: 'dialog', 'aria-label': t }, el('header', {}, el('h2', {}, t), el('button', { style: 'width:44px;height:44px;display:grid;place-items:center', 'aria-label': 'Luk', html: ik('luk'), onclick: lukArk })), ...b); $('#arkplads').append(el('div', { class: 'arkbag', onclick: e => { if (e.target.classList.contains('arkbag')) lukArk(); } }, a)); return a; }
function lukArk() { $('#arkplads').replaceChildren(); }
// Gem på NAS'en går gennem Fotografi, som lægger en ny fil ved siden af originalen
const nasSvar = {}; let nasNr = 0; const gemPaaNas = blob => new Promise(ok => { const nr = ++nasNr; nasSvar[nr] = ok; tilFotografi('gemnas', { nr, blob, id: kildeId.replace('fotografi:', '') }); });
let gemStr = 4096, gemUrl = null; async function gemArk() {
  const plads = el('div', { style: 'min-height:180px;display:grid;place-items:center' }, el('span', {}, 'Gør billedet klar …')), info = el('p', { style: 'margin:0;color:var(--svag)' }), paaNas = IND && nas && (kildeId || '').startsWith('fotografi:'), nk = el('button', { class: 'knap stor', disabled: true, hidden: !paaNas || null }, 'Gem på NAS\'en'), fk = el('button', { class: paaNas ? 'knap' : 'knap stor', disabled: true }, 'Gem i Fotos'), hk = el('button', { class: 'knap', disabled: true }, 'Hent som fil'), str = el('div', { class: 'ræk' }); let blob = null, nr = 0; const fnavn = navn + '-redigeret.jpg';
  const kanDele = f => { try { return !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch { return false; } };
  const lav = async () => { const n = ++nr; nk.className = 'knap stor'; nk.textContent = 'Gem på NAS\'en'; nk.disabled = fk.disabled = hk.disabled = true; str.replaceChildren(...[[4096, 'Fuld størrelse'], [2560, 'Mellem'], [1600, 'Lille']].map(([v, t]) => chip(t, gemStr === v, () => { gemStr = v; lav(); }))); await new Promise(r => setTimeout(r, 60)); try { await hentBehov(); const c = Motor.eksporter(P, gemStr); let b = await tilBlob(c, 'image/jpeg', .93); if (exif) b = new Blob([new Uint8Array([0xFF, 0xD8]), exif, b.slice(2)], { type: 'image/jpeg' }); if (n !== nr) return; blob = new File([b], fnavn, { type: 'image/jpeg' }); if (gemUrl) URL.revokeObjectURL(gemUrl); gemUrl = URL.createObjectURL(blob); plads.replaceChildren(el('img', { src: gemUrl, alt: 'Det færdige billede' })); info.textContent = `${c.width} × ${c.height} punkter, ${(b.size / 1048576).toFixed(1).replace('.', ',')} MB`; const d = kanDele(blob); fk.hidden = !d; nk.disabled = fk.disabled = hk.disabled = false; if (!d && !paaNas) hk.className = 'knap stor'; } catch (e) { console.error(e); plads.replaceChildren(el('span', {}, 'Det lykkedes ikke: ' + e.message)); } tegnSnart(); };
  nk.onclick = async () => { const n = nr; nk.disabled = true; nk.textContent = 'Gemmer på NAS\'en …'; const s = await gemPaaNas(blob); if (n !== nr) return; nk.textContent = s.ok ? 'Gemt på NAS\'en' : 'Prøv igen'; nk.disabled = !!s.ok; nk.className = s.ok ? 'knap gemt' : 'knap stor'; info.textContent = s.ok ? `${s.navn} ligger nu ved siden af originalen.` : s.fejl; };
  fk.onclick = async () => { try { await navigator.share({ files: [blob] }); } catch (e) { if (e.name !== 'AbortError') info.textContent = 'Deling blev afvist. Hold fingeren på billedet, og vælg Arkivér i Fotos.'; } }; hk.onclick = () => { const a = el('a', { href: gemUrl, download: fnavn }); document.body.append(a); a.click(); a.remove(); };
  ark('Gem billedet', plads, str, nk, fk, hk, info, el('p', { style: 'margin:0;color:var(--svag)' }, (paaNas ? 'På NAS\'en bliver det en ny fil. ' : '') + 'På iPhone: Tryk Gem i Fotos og vælg Arkivér billede, eller hold fingeren på billedet. Originalen bliver ikke rørt.')); lav();
}
function mereArk() {
  const k = (t, f, d) => el('button', { onclick: () => { lukArk(); f(); }, disabled: d || null }, t), G = ['rot', 'fh', 'fv', 'vinkel', 'pv', 'ph', 'rect', 'fmt', 'visk', 'sks', 'mv', 'form'];
  ark('Mere', el('div', { class: 'liste' }, k('Kopiér indstillinger', () => { klipbord = kopi(P); try { localStorage.klip = JSON.stringify(klipbord); } catch { } pille('Kopieret. Åbn et andet billede, og vælg Indsæt', null, false, 3000); }), k('Indsæt indstillinger', async () => { const q = kopi(klipbord); for (const g of G) delete q[g]; if (q.himmel && q.himmel.startsWith('egen')) q.himmel = ''; Object.assign(P, q); gemTrin(); bygPanel(); await hentBehov(); tegnSnart(); }, !klipbord), k('Nulstil alt', () => { lapTil(P.visk, 0); P = kopi(Motor.NUL); P.rot = startRot; gemTrin(); maskInd(); bygPanel(); tegnSnart(); }), IND && !indForside ? '' : k('Åbn et andet billede', () => $('#fil').click())), el('p', { style: 'margin:0;color:var(--svag)' }, `Foto Rediger ${VERSION}. Billeder og AI bliver på din egen enhed.`));
}

/* ---------- opstart ---------- */
$('#top').append(el('button', { 'aria-label': 'Tilbage', html: ik('hjem'), onclick: async () => { await gemNu(); if (IND && !indForside) return tilFotografi('luk'); $('#red').hidden = true; $('#start').hidden = false; base = null; visSeneste(); } }), el('div', { class: 'mid' }, el('button', { id: 'fort', 'aria-label': 'Fortryd', html: ik('fortryd'), onclick: fortryd }), el('button', { id: 'gent', 'aria-label': 'Gentag', html: ik('gentag'), onclick: () => gåTil(hi + 1) }), el('button', { id: 'foer' }, 'Før')), el('button', { 'aria-label': 'Mere', html: ik('mere'), onclick: mereArk }), el('button', { id: 'gem', onclick: gemArk }, 'Gem'));
{ const f = $('#foer'), s = v => { før = v; f.classList.toggle('til', v); tegnSnart(); }; f.addEventListener('pointerdown', () => s(true)); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) f.addEventListener(e, () => før && s(false)); f.addEventListener('contextmenu', e => e.preventDefault()); }
FANER.forEach(([f, t]) => $('#faner').append(el('button', { 'data-f': f, onclick: () => visFane(f), html: ik(f) + `<span>${t}</span>` })));
$('#tilbage').onclick = () => tilFotografi('luk'); $('#vaelg').onclick = () => $('#fil').click(); $('#tag').onclick = () => $('#kamera').click(); $('#eks').onclick = async () => { const b = await (await fetch('eksempel.jpg')).blob(); åbn(b, 'eksempel.jpg'); };
for (const i of ['#fil', '#kamera']) $(i).onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { if (base) await gemNu(); åbn(f, f.name); } };
$('#himfil').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const i = await afkod(f), k = Math.min(1, 2048 / Math.max(i.width, i.height)), c = el('canvas', { width: Math.round(i.width * k), height: Math.round(i.height * k) }); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const id = 'egen' + Date.now(); egen[id] = c.toDataURL('image/jpeg', .88); P.himmel = id; gemTrin(); bygPanel(); await hentBehov(); tegnSnart(); } catch { pille('Billedet kunne ikke læses', null, false, 3000); } };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) åbn(f, f.name); });
addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(q => q.type.startsWith('image/')); if (f) åbn(f, 'indsat.jpg'); });
addEventListener('keydown', e => { if (!base) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); gåTil(hi + (e.shiftKey ? 1 : -1)); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); gåTil(hi + 1); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); gemArk(); } else if (e.key === 'Escape') lukArk(); });
new ResizeObserver(() => tegnSnart()).observe(scene); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tegnSnart); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (document.hidden) gemNu(); else tegnSnart(); });
try { klipbord = JSON.parse(localStorage.klip || 'null'); } catch { }
if (IND) {
  document.documentElement.dataset.t = 'dark'; $('#start').hidden = true; let førsteExif = null;
  addEventListener('message', async e => {
    const m = e.data; if (e.source !== parent || e.origin !== location.origin || !m || m.app !== 'fotografi') return;
    if (m.t === 'gem') { await gemNu(); return tilFotografi('gemt'); } if (m.t === 'nasgemt') { const f = nasSvar[m.nr]; delete nasSvar[m.nr]; return f && f(m); } if (m.t !== 'billede' && m.t !== 'start') return; nas = !!m.nas;
    document.documentElement.style.setProperty('--st', (m.top || 0) + 'px'); document.documentElement.style.setProperty('--sb', (m.bund || 0) + 'px');
    if (m.t === 'start') { indForside = true; $('#start').hidden = false; $('#tilbage').hidden = false; await visSeneste(); return tilFotografi('aaben'); }
    const id = 'fotografi:' + m.id, o = { rot: m.kopi ? 0 : (m.rot || 0) / 90, kildeId: id, exif: førsteExif }, gl_ = m.ny ? null : (await kladder()).find(p => p.kildeId === id);
    if (!m.kopi) o.exif = førsteExif = await hentExif(m.blob);
    $('#red').hidden = true; if (!(gl_ && await åbn(gl_.fil, gl_.navn, gl_)) && !await åbn(m.blob, m.navn, null, o)) return tilFotografi('ulaeselig');
    tilFotografi('aaben');
    if (gl_ && kildeId === id && hist.length === 1 && pid === gl_.id) ark('Fortsæt redigeringen?', el('p', { style: 'margin:0' }, 'Du har arbejdet på billedet før.'), el('button', { class: 'knap stor', onclick: lukArk }, 'Fortsæt'), el('button', { class: 'knap', onclick: () => { lukArk(); åbn(m.blob, m.navn, null, { ...o, pid: gl_.id }); } }, 'Start forfra'));
    else if (m.kopi) pille('Originalen kan ikke læses i denne browser. Du redigerer en udgave på højst 2048 punkter', null, false, 5000);
  });
  tilFotografi('klar');
} else visSeneste().then(a => { let f = null; try { f = sessionStorage.fortsaet; delete sessionStorage.fortsaet; } catch { } const p = f && a.find(q => String(q.id) === f); if (p) åbn(p.fil, p.navn, p); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
