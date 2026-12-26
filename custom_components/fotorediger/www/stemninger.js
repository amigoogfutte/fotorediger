/* Egne stemninger (farvefiltre). Hver er en lille opskrift, der regnes om til en farvetabel. */
'use strict';
const STEMNINGER = (() => {
  // k kontrast, f falmet sort, h dæmpet hvid, s mætning, t varme, g grøn/magenta, sh/hi toning i skygger/højlys, y gamma, bw gråtonevægte, m [farvetone, bredde, drej, mætning, lys]
  const O = [
    ['Natur', [
      ['fjord', 'Fjord', { k: .18, s: -.10, t: -.10, sh: [-.03, .01, .05], hi: [.02, .01, -.02], m: [[110, 50, 12, -.25, -.05], [215, 40, -8, .12, -.06]] }],
      ['hede', 'Hede', { k: .10, f: .04, s: -.05, t: .08, sh: [.03, 0, .035], hi: [.03, .015, -.03], m: [[100, 55, -28, -.15, .02], [320, 45, 0, .25, .02]] }],
      ['klit', 'Klit', { k: -.05, f: .05, h: .03, s: -.16, t: .10, y: .92, hi: [.03, .02, -.02], sh: [.01, .01, .02], m: [[210, 40, -12, -.2, .05]] }],
      ['skovbund', 'Skovbund', { k: .20, s: .02, y: 1.08, sh: [-.02, .02, -.005], hi: [.03, .02, -.04], m: [[90, 50, 16, .10, -.06], [35, 25, 0, .2, 0]] }],
      ['rapsmark', 'Rapsmark', { k: .12, s: .18, t: .05, m: [[55, 25, -4, .25, .06], [215, 40, 0, .18, -.04]] }],
      ['novembertur', 'November', { k: .08, f: .05, s: -.30, t: -.05, sh: [0, .015, .03], hi: [.01, .01, 0], m: [[25, 25, 0, .35, 0]] }],
    ]],
    ['Mennesker', [
      ['morgenkaffe', 'Morgenkaffe', { k: .06, f: .03, t: .07, s: -.04, y: .94, hi: [.03, .015, -.02], sh: [.02, .005, -.005] }],
      ['sommerhus', 'Sommerhus', { k: .04, f: .06, t: .09, s: .04, y: .90, hi: [.03, .02, -.03], sh: [-.005, .015, .03], m: [[210, 40, -14, .05, .04]] }],
      ['hindbaer', 'Hindbær', { k: .08, f: .02, g: .05, s: .03, y: .95, sh: [.03, -.005, .025], hi: [.03, .005, .01] }],
      ['bomuld', 'Bomuld', { k: -.10, f: .05, h: .01, s: -.12, y: .84, hi: [.01, .01, .015], sh: [.015, .012, .02] }],
      ['kastanje', 'Kastanje', { k: .20, s: -.08, t: .06, y: 1.05, sh: [.03, .008, -.015], hi: [.03, .015, -.03] }],
    ]],
    ['By', [
      ['regnvejr', 'Regnvejr', { k: .16, f: .02, s: -.28, t: -.09, sh: [-.02, .01, .04], hi: [0, .01, .015] }],
      ['havnekaj', 'Havnekaj', { k: .24, s: -.02, sh: [-.05, .01, .06], hi: [.06, .02, -.05], m: [[210, 45, -16, .1, -.05]] }],
      ['neonlys', 'Aftenlys', { k: .20, s: .16, g: .04, sh: [.01, -.02, .08], hi: [.05, -.005, .03], m: [[180, 40, 14, .2, 0]] }],
      ['brosten', 'Brosten', { k: .14, f: .05, h: .03, s: -.40, t: .03, sh: [.01, .008, 0] }],
    ]],
    ['Gammelt album', [
      ['loftskasse', 'Loftskasse', { k: -.02, f: .10, h: .06, s: -.18, t: .10, hi: [.03, .02, -.05], sh: [.03, .01, .015] }],
      ['ferie77', "Ferie '77", { k: .06, f: .07, h: .05, s: .02, t: .13, g: .03, hi: [.05, .02, -.07], sh: [.02, 0, .03], m: [[215, 45, -22, -.15, .03], [110, 50, -18, -.1, 0]] }],
      ['lysbilled', 'Lysbilled', { k: .28, s: .20, t: .03, y: 1.04, sh: [-.01, 0, .02], hi: [.02, .01, -.01] }],
      ['dueblaa', 'Dueblå', { k: .02, f: .08, h: .05, s: -.22, t: -.06, sh: [0, .01, .05], hi: [.02, .02, -.01] }],
    ]],
    ['Sort-hvid', [
      ['avistryk', 'Avistryk', { bw: [.30, .60, .10], k: .34, f: .03, h: .03 }],
      ['grafit', 'Grafit', { bw: [.35, .50, .15], k: .06, f: .05, h: .02, sh: [.0, .004, .010] }],
      ['kulsort', 'Kulsort', { bw: [.62, .42, -.04], k: .46, y: 1.10 }],
      ['kobber', 'Kobber', { bw: [.40, .50, .10], k: .16, f: .04, h: .02, sh: [.045, .015, -.02], hi: [.03, .012, -.03] }],
      ['ishav', 'Ishav', { bw: [.15, .55, .30], k: .14, f: .04, sh: [-.015, .008, .04], hi: [-.005, .005, .015] }],
    ]],
  ];
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, lum = (r, g, b) => .299 * r + .587 * g + .114 * b;
  function lav(o) {
    return (r, g, b) => {
      if (o.t) { r *= 1 + o.t; b *= 1 - o.t; } if (o.g) g *= 1 - o.g;
      if (o.bw) { const v = cl(r * o.bw[0] + g * o.bw[1] + b * o.bw[2]); r = g = b = v; }
      else {
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
        if (o.m && d > .001) {
          let h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; let s = d / mx, v = mx, dh = 0;
          for (const [c, w, a, e, l] of o.m) { let q = Math.abs(((h - c + 540) % 360) - 180); q = cl(1 - q / w); q = q * q * (3 - 2 * q) * Math.min(1, s * 3); dh += a * q; s *= 1 + e * q; v *= 1 + l * q; }
          h = (h + dh + 360) % 360; s = cl(s); const c = v * s, x = h / 60, k = n => { const t = (x + n) % 6; return v - c + c * cl(Math.abs(t - 3) - 1); }; r = k(0); g = k(4); b = k(2);
        }
        const l = lum(r, g, b), q = 1 + (o.s || 0); r = l + (r - l) * q; g = l + (g - l) * q; b = l + (b - l) * q;
      }
      const K = o.k || 0, y = o.y || 1, f = o.f || 0, h = o.h || 0;
      const t = x => { x = Math.pow(cl(x), y); x = K >= 0 ? x + (x * x * (3 - 2 * x) - x) * K * 1.4 : .5 + (x - .5) * (1 + K); return f + x * (1 - f - h); };
      r = t(r); g = t(g); b = t(b); const L = lum(r, g, b), a = (1 - L) * (1 - L), c = L * L, S = o.sh, H = o.hi;
      if (S) { r += S[0] * a; g += S[1] * a; b += S[2] * a; } if (H) { r += H[0] * c; g += H[1] * c; b += H[2] * c; }
      return [cl(r), cl(g), cl(b)];
    };
  }
  const id = {}; O.forEach(g => g[1].forEach(s => id[s[0]] = { navn: s[1], fn: lav(s[2]) }));
  return { grupper: O.map(g => ({ navn: g[0], ids: g[1].map(s => s[0]) })), id };
})();

/* "Ét tryk": hele udtryk, der først retter lyset og så lægger stemning på. Egne opskrifter; tallene er de samme som skydernes. */
const EFFEKTER = {
  julelys: ['Julelys', { loft: 84, eksp: -17, hoj: -28, lysv: 80, glod: 40, glodS: 45, koldv: 40, himD: 66, varmN: 16, mLys: 6, hud: 22, levende: 14, vig: -22 }],
  vinteraften: ['Vinteraften', { loft: 78, eksp: -18, hoj: -25, koldv: 74, himD: 72, lysv: 46, glod: 22, glodS: 40, kontrast: 8, mLys: 6, vig: -28 }],
  bylys: ['Byens lys', { loft: 80, eksp: -22, hoj: -30, kontrast: 18, lysv: 92, glod: 40, glodS: 60, koldv: 56, himD: 84, varmN: 12, klar: 14, mLys: 8, vig: -26 }],
  solstrejf: ['Solstrejf', { loft: 62, eksp: -6, hoj: -16, gylden: 64, glod: 26, glodS: 75, temp: 9, levende: 14, mLys: 6, skyg: 8 }],
  portraet: ['Flot portræt', { loft: 66, mLys: 15, bLys: -13, hud: 38, glans: 28, ojne: 22, poser: 28, temp: 4, slor: 34, levende: 10 }],
  klarluft: ['Klar luft', { loft: 90, hoj: -10, dis: 34, struk: 20, klar: 18, levende: 26, himD: 26 }],
  friskfarver: ['Friske farver', { loft: 88, levende: 42, maet: 8, klar: 12, mLys: 4, himD: 18 }],
  nysne: ['Nysne', { loft: 75, eksp: 5, hoj: -10, koldv: 34, hvid: 18, levende: 14, struk: 14, glod: 10, glodS: 60 }],
  bloeddroem: ['Blød drøm', { loft: 74, eksp: -4, hoj: -14, glod: 58, glodS: 85, struk: -26, sort: 18, temp: 5, hud: 24, maet: -4 }],
  uvejrsluft: ['Uvejrsluft', { loft: 74, eksp: -14, struk: 50, klar: 30, himD: 60, koldv: 30, maet: -18, vig: -34 }],
};
