/* Skarphedsmodellen (Real-ESRGAN general-x4v3: 34 foldninger på 3×3 og PReLU) regnet med Winograd F(4,3).
   Det giver det samme som en almindelig foldning, men med en fjerdedel af gangestykkerne.
   Bygges med: clang --target=wasm32 -O3 -msimd128 -mbulk-memory -nostdlib -Wl,--no-entry -Wl,--export-memory -Wl,-z,stack-size=65536 -o skarp.wasm skarp.c */
typedef float v4 __attribute__((vector_size(16))); typedef int i4 __attribute__((vector_size(16)));
#define UD(n) __attribute__((export_name(n)))
#define LAG 34
#ifdef __wasm__
extern unsigned char __heap_base; static unsigned long top;
static void *tagp(unsigned long n) { unsigned long p = (top + 15) & ~15ul, e = p + n, h = __builtin_wasm_memory_size(0) << 16; if (e > h && __builtin_wasm_memory_grow(0, (e - h + 65535) >> 16) == (unsigned long)-1) return 0; top = e; return (void *)p; }
UD("start") void start(void) { top = (unsigned long)&__heap_base; }
#else
#include <stdlib.h>
static void *tagp(unsigned long n) { void *p; return posix_memalign(&p, 64, n) ? 0 : p; }
void start(void) {}
#endif
UD("tag") void *tag(unsigned n) { return tagp(n); }
#define S(x) ((v4){x, x, x, x})
static float *W[LAG], *BI[LAG], *PR[LAG]; static int NI[LAG], NO[LAG];
/* vægte ud×ind×3×3 → 36 tabeller, hver pakket i blokke på 8 udgange */
UD("laeg") int laeg(int l, int ni, int no, const float *w, const float *b, const float *p) {
  static const float G[6][3] = {{.25f, 0, 0}, {-1.f / 6, -1.f / 6, -1.f / 6}, {-1.f / 6, 1.f / 6, -1.f / 6}, {1.f / 24, 1.f / 12, 1.f / 6}, {1.f / 24, -1.f / 12, 1.f / 6}, {0, 0, 1}};
  int n4 = (ni + 3) & ~3; float *W_ = tagp(36ul * n4 * no * 4), *B_ = tagp(no * 4), *P_ = tagp(no * 4); if (!W_ || !B_ || !P_) return 0;
  for (int o = 0; o < no; o++) { B_[o] = b[o]; P_[o] = p ? p[o] : 1; for (int i = 0; i < n4; i++) { float t[6][3], u;
    for (int a = 0; a < 6; a++) for (int c = 0; c < 3; c++) { u = 0; if (i < ni) for (int k = 0; k < 3; k++) u += G[a][k] * w[(o * ni + i) * 9 + k * 3 + c]; t[a][c] = u; }
    for (int a = 0; a < 6; a++) for (int c = 0; c < 6; c++) { u = 0; for (int k = 0; k < 3; k++) u += t[a][k] * G[c][k]; W_[(((a * 6 + c) * (no / 8) + o / 8) * n4 + i) * 8 + o % 8] = u; } } }
  W[l] = W_; BI[l] = B_; PR[l] = P_; NI[l] = n4; NO[l] = no; return 1;
}
static inline void ind1(const v4 *restrict d, long s, v4 *restrict r, long q) { /* B^T på seks værdier */
  v4 a = d[0], b = d[s], c = d[2 * s], e = d[3 * s], f = d[4 * s], g = d[5 * s], x = f - S(4.f) * c, y = e - S(4.f) * b, z = f - c, w = S(2.f) * (e - b);
  r[0] = S(4.f) * a - S(5.f) * c + f; r[q] = x + y; r[2 * q] = x - y; r[3 * q] = z + w; r[4 * q] = z - w; r[5 * q] = S(4.f) * b - S(5.f) * e + g;
}
static inline void ud1(const v4 *restrict d, long s, v4 *restrict r, long q) { /* A^T: seks til fire */
  v4 a = d[0], b = d[s] + d[2 * s], c = d[s] - d[2 * s], e = d[3 * s] + d[4 * s], f = d[3 * s] - d[4 * s];
  r[0] = a + b + e; r[q] = c + S(2.f) * f; r[2 * q] = b + S(4.f) * e; r[3 * q] = c + S(8.f) * f + d[5 * s];
}
/* fire felter ad gangen: ud[4][8] += ind[4][k] * w[k][8] */
static void gang(const float *restrict a, long as, const v4 *restrict w, int ni, v4 *restrict r, long rs, int m) {
  v4 q[4][2] = {{{0}}}; 
  if (m == 4) { v4 a0 = {0}, a1 = {0}, b0 = {0}, b1 = {0}, c0 = {0}, c1 = {0}, d0 = {0}, d1 = {0}; const float *p1 = a + as, *p2 = p1 + as, *p3 = p2 + as;
    for (int k = 0; k < ni; k++, w += 2) { v4 x = w[0], y = w[1], s = S(a[k]); a0 += s * x; a1 += s * y; s = S(p1[k]); b0 += s * x; b1 += s * y; s = S(p2[k]); c0 += s * x; c1 += s * y; s = S(p3[k]); d0 += s * x; d1 += s * y; }
    r[0] = a0; r[1] = a1; r[rs] = b0; r[rs + 1] = b1; r[2 * rs] = c0; r[2 * rs + 1] = c1; r[3 * rs] = d0; r[3 * rs + 1] = d1; return; }
  for (int j = 0; j < m; j++) for (int k = 0; k < ni; k++) { v4 s = S(a[j * as + k]); q[j][0] += s * w[k * 2]; q[j][1] += s * w[k * 2 + 1]; }
  for (int j = 0; j < m; j++) { r[j * rs] = q[j][0]; r[j * rs + 1] = q[j][1]; }
}
static float *F[2], *VI, *VO; static int maksH, maksB;
UD("plads") int plads(int h, int b) { maksH = (h + 3) & ~3; maksB = (b + 3) & ~3; unsigned long n = (maksH + 6ul) * (maksB + 6ul) * 64 * 4; F[0] = tagp(n); F[1] = tagp(n); VI = tagp(36ul * (maksB / 4) * 64 * 4); VO = tagp(36ul * (maksB / 4) * 64 * 4); return F[0] && F[1] && VI && VO; }
/* ind: 3 farver h×b (0..1). ud: 3 farver 4h×4b (0..255) */
UD("koer") int koer(int h, int b, const float *ind, unsigned char *ud) {
  if (h > maksH || b > maksB) return 0; int th = (h + 3) / 4, tb = (b + 3) / 4; long rk = tb * 4 + 6; /* punkter pr. linje, med kant af nuller */
  float *A = F[0], *B = F[1]; __builtin_memset(A, 0, (th * 4 + 6ul) * rk * 4 * 4);
  for (int y = 0; y < h; y++) for (int x = 0; x < b; x++) for (int c = 0; c < 3; c++) A[((y + 1) * rk + x + 1) * 4 + c] = ind[(c * h + y) * b + x];
  for (int l = 0; l < LAG; l++) {
    int ni = NI[l], no = NO[l], vi = ni / 4, vo = no / 4; const v4 *P = (const v4 *)PR[l], *Bb = (const v4 *)BI[l]; __builtin_memset(B, 0, (th * 4 + 6ul) * rk * no * 4);
    for (int ty = 0; ty < th; ty++) {
      const v4 *a0 = (const v4 *)A + (ty * 4) * rk * vi; v4 t[36], u[36];
      for (int tx = 0; tx < tb; tx++) { const v4 *a = a0 + tx * 4 * vi; for (int c = 0; c < vi; c++) { for (int j = 0; j < 6; j++) ind1(a + j * vi + c, rk * vi, t + j, 6); for (int j = 0; j < 6; j++) ind1(t + j * 6, 1, u + j * 6, 1); for (int k = 0; k < 36; k++) ((v4 *)VI)[(k * tb + tx) * vi + c] = u[k]; } }
      for (int k = 0; k < 36; k++) for (int o = 0; o < no / 8; o++) { const v4 *w = (const v4 *)W[l] + ((long)k * (no / 8) + o) * ni * 2; for (int tx = 0; tx < tb; tx += 4) gang(VI + ((long)k * tb + tx) * ni, ni, w, ni, (v4 *)VO + ((long)k * tb + tx) * vo + o * 2, vo, tb - tx < 4 ? tb - tx : 4); }
      for (int tx = 0; tx < tb; tx++) for (int c = 0; c < vo; c++) {
        for (int k = 0; k < 36; k++) u[k] = ((v4 *)VO)[(k * tb + tx) * vo + c]; for (int j = 0; j < 6; j++) ud1(u + j, 6, t + j, 6); /* 4×6 */
        for (int j = 0; j < 4; j++) { int y = ty * 4 + j; if (y >= h) break; v4 r[4]; ud1(t + j * 6, 1, r, 1); v4 *d = (v4 *)B + ((y + 1) * rk + tx * 4 + 1) * vo + c; for (int i = 0; i < 4; i++) { if (tx * 4 + i >= b) break; v4 z = r[i] + Bb[c]; i4 m = z > S(0.f); d[i * vo] = (v4)(((i4)z & m) | ((i4)(z * P[c]) & ~m)); } }
      }
    }
    float *q = A; A = B; B = q;
  }
  for (int c = 0; c < 3; c++) for (int y = 0; y < h; y++) for (int x = 0; x < b; x++) { const float *d = A + ((y + 1) * rk + x + 1) * 48 + c * 16; float i = ind[(c * h + y) * b + x]; for (int e = 0; e < 4; e++) for (int f = 0; f < 4; f++) { float v = (d[e * 4 + f] + i) * 255.f + .5f; ud[((long)(c * h * 4 + y * 4 + e)) * b * 4 + x * 4 + f] = v < 0 ? 0 : v > 255 ? 255 : (unsigned char)v; } }
  return 1;
}
