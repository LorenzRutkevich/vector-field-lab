/* =============================================================================
 * optics.js: the math behind the Optics labs (VF.Optics)
 * -----------------------------------------------------------------------------
 * Pure functions, no DOM. Conventions follow R. Gross, Physik III (WMI/TUM):
 *   time dependence  e^{-iωt}, plane waves e^{i(k·r - ωt)}
 *   Fresnel (E-field amplitudes, n = n₂/n₁):
 *     r_⊥ = (cos θe − n cos θt)/(cos θe + n cos θt)  = −sin(θe−θt)/sin(θe+θt)
 *     r_∥ = −(n cos θe − cos θt)/(n cos θe + cos θt) = −tan(θe−θt)/tan(θe+θt)
 *     t_⊥ = 2cos θe/(cos θe + n cos θt),  t_∥ = 2cos θe/(n cos θe + cos θt)
 *   so r_⊥ = r_∥ at normal incidence and r_∥ changes sign at the Brewster angle.
 * Complex numbers are plain {re, im} objects.
 * ES5 only.
 * ========================================================================== */
(function (VF) {
  'use strict';

  /* ---- complex helpers ---------------------------------------------------- */
  function C(re, im) { return { re: re, im: im || 0 }; }
  function cadd(a, b) { return C(a.re + b.re, a.im + b.im); }
  function csub(a, b) { return C(a.re - b.re, a.im - b.im); }
  function cmul(a, b) { return C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); }
  function cdiv(a, b) { var d = b.re * b.re + b.im * b.im || 1e-300; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); }
  function cabs2(a) { return a.re * a.re + a.im * a.im; }
  function cabs(a) { return Math.sqrt(cabs2(a)); }
  function carg(a) { return Math.atan2(a.im, a.re); }
  function csqrt(a) {                                  /* principal branch */
    var m = cabs(a), re = Math.sqrt(Math.max(0, (m + a.re) / 2)), im = Math.sqrt(Math.max(0, (m - a.re) / 2));
    return C(re, a.im < 0 ? -im : im);
  }
  function cexpi(phi) { return C(Math.cos(phi), Math.sin(phi)); }
  function cscale(a, s) { return C(a.re * s, a.im * s); }
  function cconj(a) { return C(a.re, -a.im); }

  var DEG = Math.PI / 180;

  /* ---- interfaces: Snell + Fresnel ---------------------------------------- */
  /* refraction angle (real media); NaN beyond the critical angle */
  function snell(n1, n2, th1) {
    var s = n1 * Math.sin(th1) / n2;
    return Math.abs(s) > 1 ? NaN : Math.asin(s);
  }
  function brewster(n1, n2) { return Math.atan2(n2, n1); }
  function critical(n1, n2) { return n2 < n1 ? Math.asin(n2 / n1) : NaN; }

  /* Full Fresnel analysis at a plane interface for incidence angle th (rad)
     from a real medium n1 into a possibly complex medium n2 = {re, im}
     (im > 0 = absorbing). Returns complex amplitude coefficients in the
     script's convention, energy fractions, the normal wave-number components
     (in units of k₀) and TIR / evanescent information. */
  function fresnel(n1, n2c, th) {
    if (typeof n2c === 'number') n2c = C(n2c, 0);
    var ci = Math.cos(th), si = Math.sin(th);
    var kx = n1 * si;                                  /* tangential k / k₀, conserved */
    var k1y = n1 * ci;                                 /* normal component in medium 1 */
    var k2y = csqrt(csub(cmul(n2c, n2c), C(kx * kx, 0)));   /* normal component in medium 2 */
    if (k2y.im < 0 || (Math.abs(k2y.im) < 1e-15 && k2y.re < 0)) k2y = cscale(k2y, -1);   /* decaying / outgoing */
    /* n cos θt = k2y / n1 (n = n2/n1), cos θt = k2y / n2 */
    var nct = cscale(k2y, 1 / n1);                     /* n·cosθt */
    var n = cscale(n2c, 1 / n1);
    var ct = cdiv(k2y, n2c);                           /* cosθt (complex in general) */
    var CI = C(ci, 0);
    var rs = cdiv(csub(CI, nct), cadd(CI, nct));
    var ts = cdiv(C(2 * ci, 0), cadd(CI, nct));
    var nci = cscale(n, ci);
    var rp = cscale(cdiv(csub(nci, ct), cadd(nci, ct)), -1);
    var tp = cdiv(C(2 * ci, 0), cadd(nci, ct));
    var absorbing = Math.abs(n2c.im) > 1e-12;
    var tir = !absorbing && kx > n2c.re + 1e-12;
    var Rs = cabs2(rs), Rp = cabs2(rp), Ts, Tp;
    if (tir || absorbing) { Ts = absorbing ? 1 - Rs : 0; Tp = absorbing ? 1 - Rp : 0; }
    else {
      var fac = k2y.re / (k1y || 1e-300);            /* (n2 cosθt)/(n1 cosθi) */
      Ts = fac * cabs2(ts);                            /* T = (n2cosθt / n1cosθi)|t|² for both */
      Tp = fac * cabs2(tp);
    }
    return {
      rs: rs, rp: rp, ts: ts, tp: tp,
      Rs: Rs, Rp: Rp, Ts: Ts, Tp: Tp,
      kx: kx, k1y: k1y, k2y: k2y, tir: tir, absorbing: absorbing,
      thetaT: (tir || absorbing) ? NaN : Math.asin(Math.min(1, kx / n2c.re)),
      /* 1/e depth of the evanescent FIELD in units of the vacuum wavelength */
      depth: k2y.im > 1e-12 ? 1 / (2 * Math.PI * k2y.im) : Infinity
    };
  }

  /* ---- spectral colour ----------------------------------------------------
     CIE 1931 2° colour-matching functions, multi-lobe Gaussian fit
     (Wyman, Sloan & Shirley 2013, JCGT 2(2)). Accurate to a few % over 380–780 nm. */
  function g(x, mu, s1, s2) { var t = (x - mu) / (x < mu ? s1 : s2); return Math.exp(-0.5 * t * t); }
  function cie(lam) {
    var X = 1.056 * g(lam, 599.8, 37.9, 31.0) + 0.362 * g(lam, 442.0, 16.0, 26.7) - 0.065 * g(lam, 501.1, 20.4, 26.2);
    var Y = 0.821 * g(lam, 568.8, 46.9, 40.5) + 0.286 * g(lam, 530.9, 16.3, 31.1);
    var Z = 1.217 * g(lam, 437.0, 11.8, 36.0) + 0.681 * g(lam, 459.0, 26.0, 13.8);
    /* the Gaussian x̄ lobe falls off too fast in the deep red (x̄(700) comes out 0.0057
       instead of 0.0114), which turns 700 nm orange. There the tabulated ratio x̄/ȳ is
       almost constant (2.65 at 650 nm → 2.77 from 700 nm on), so pin X to it. */
    if (lam > 650) X = Y * (2.65 + 0.12 * Math.min(1, (lam - 650) / 50));
    return [X, Y, Z];
  }
  function gammaC(u) { u = u <= 0 ? 0 : u; return u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055; }
  /* XYZ -> linear sRGB (D65) */
  function xyzToLin(X, Y, Z) {
    return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
  }
  /* display colour of a single wavelength, saturated and normalised for drawing
     (out-of-gamut spectral colours are desaturated toward white, then scaled to max 1) */
  function lambdaRGB(lam) {
    if (!(lam > 360 && lam < 830)) return [0.5, 0.5, 0.5];
    var c = cie(lam), l = xyzToLin(c[0], c[1], c[2]);
    /* spectral colours lie outside the sRGB gamut: clip the negative primary
       (adding white instead would turn deep red pink once gamma lifts it) */
    l[0] = Math.max(0, l[0]); l[1] = Math.max(0, l[1]); l[2] = Math.max(0, l[2]);
    var mx = Math.max(l[0], l[1], l[2]) || 1;
    /* fade toward the ends of the visible range, where the eye is insensitive */
    var f = lam < 420 ? 0.35 + 0.65 * (lam - 380) / 40 : lam > 680 ? 0.35 + 0.65 * (780 - lam) / 100 : 1;
    f = Math.max(0.25, Math.min(1, f));
    return [gammaC(l[0] / mx) * f, gammaC(l[1] / mx) * f, gammaC(l[2] / mx) * f];
  }
  function rgbCss(c, a) {
    var r = Math.round(255 * Math.max(0, Math.min(1, c[0]))), gg = Math.round(255 * Math.max(0, Math.min(1, c[1]))), b = Math.round(255 * Math.max(0, Math.min(1, c[2])));
    return a == null ? 'rgb(' + r + ',' + gg + ',' + b + ')' : 'rgba(' + r + ',' + gg + ',' + b + ',' + a + ')';
  }
  function lambdaCss(lam, a) { return rgbCss(lambdaRGB(lam), a); }
  /* perceived colour of a spectrum S(λ) (weights per nm, 380–780).
     Returns linear-light XYZ; use xyzToRGB to display. */
  function spectrumXYZ(S, step) {
    step = step || 5;
    var X = 0, Y = 0, Z = 0, lam;
    for (lam = 380; lam <= 780; lam += step) { var s = S(lam), c = cie(lam); X += s * c[0]; Y += s * c[1]; Z += s * c[2]; }
    return [X * step, Y * step, Z * step];
  }
  /* XYZ -> display sRGB with an exposure factor; clips softly */
  function xyzToRGB(xyz, exposure) {
    var e = exposure == null ? 1 : exposure, l = xyzToLin(xyz[0] * e, xyz[1] * e, xyz[2] * e);
    var mn = Math.min(l[0], l[1], l[2]);
    if (mn < 0) { l[0] -= mn; l[1] -= mn; l[2] -= mn; }        /* desaturate out-of-gamut */
    var mx = Math.max(l[0], l[1], l[2]);
    if (mx > 1) { l[0] /= mx; l[1] /= mx; l[2] /= mx; }        /* keep hue when over-exposed */
    return [gammaC(l[0]), gammaC(l[1]), gammaC(l[2])];
  }
  /* luminance normalisation: ∫ȳ dλ for a flat unit spectrum */
  var Y_FLAT = (function () { var s = 0, l; for (l = 380; l <= 780; l += 5) s += cie(l)[1]; return s * 5; })();

  /* ---- dispersion: Cauchy and Sellmeier ----------------------------------- */
  /* Cauchy n(λ) = A + B/λ² (λ in µm); BK7-like default */
  function cauchy(A, B, lamNm) { var l = lamNm / 1000; return A + B / (l * l); }
  /* Sellmeier for BK7 (Schott), λ in nm */
  function nBK7(lamNm) {
    var l2 = Math.pow(lamNm / 1000, 2);
    return Math.sqrt(1 + 1.03961212 * l2 / (l2 - 0.00600069867) + 0.231792344 * l2 / (l2 - 0.0200179144) + 1.01046945 * l2 / (l2 - 103.560653));
  }
  /* water at 20 °C (Cauchy fit through the F and C lines, good to 5e-4 in the visible: n_D ≈ 1.333) */
  function nWater(lamNm) { return cauchy(1.3238, 0.00314, lamNm); }

  /* ---- Planck ------------------------------------------------------------- */
  var h = 6.62607015e-34, c0 = 2.99792458e8, kB = 1.380649e-23, eV = 1.602176634e-19, sigmaSB = 5.670374419e-8;
  /* spectral radiance B_λ(λ, T) in W·sr⁻¹·m⁻³ (λ in m) */
  function planckLam(lam, T) { var x = h * c0 / (lam * kB * T); if (x > 700) return 0; return 2 * h * c0 * c0 / Math.pow(lam, 5) / (Math.expm1 ? Math.expm1(x) : Math.exp(x) - 1); }
  function rayleighJeans(lam, T) { return 2 * c0 * kB * T / Math.pow(lam, 4); }
  function wienApprox(lam, T) { return 2 * h * c0 * c0 / Math.pow(lam, 5) * Math.exp(-h * c0 / (lam * kB * T)); }
  var WIEN_B = 2.897771955e-3;                          /* m·K */
  function wienPeak(T) { return WIEN_B / T; }

  /* ---- Jones calculus ----------------------------------------------------- */
  /* 2-vectors of complex numbers [Ex, Ey]; 2×2 matrices [[a,b],[c,d]] */
  function jv(ex, ey) { return [ex, ey]; }
  function jmul(M, v) { return [cadd(cmul(M[0][0], v[0]), cmul(M[0][1], v[1])), cadd(cmul(M[1][0], v[0]), cmul(M[1][1], v[1]))]; }
  function jmm(A, B) {
    return [[cadd(cmul(A[0][0], B[0][0]), cmul(A[0][1], B[1][0])), cadd(cmul(A[0][0], B[0][1]), cmul(A[0][1], B[1][1]))],
            [cadd(cmul(A[1][0], B[0][0]), cmul(A[1][1], B[1][0])), cadd(cmul(A[1][0], B[0][1]), cmul(A[1][1], B[1][1]))]];
  }
  function jrot(a) { var c = Math.cos(a), s = Math.sin(a); return [[C(c), C(-s)], [C(s), C(c)]]; }
  /* linear polariser with transmission axis at angle a (from x) */
  function jPolarizer(a) { var c = Math.cos(a), s = Math.sin(a); return [[C(c * c), C(c * s)], [C(c * s), C(s * s)]]; }
  /* linear retarder: fast axis at angle a, retardance δ (slow axis delayed by δ) */
  function jRetarder(a, delta) {
    var D = [[C(1), C(0)], [C(0), cexpi(delta)]];
    return jmm(jmm(jrot(a), D), jrot(-a));
  }
  /* optical rotator (optical activity): rotates the plane of polarisation by β */
  function jRotator(b) { return jrot(b); }
  function jIntensity(v) { return cabs2(v[0]) + cabs2(v[1]); }
  /* Stokes parameters S0..S3. Gross §3.1.2: [1, i] = LEFT-circular (counter-clockwise for an
     observer facing the oncoming wave), [1, −i] = right-circular; so S3 > 0 means left-circular */
  function stokes(v) {
    var ax2 = cabs2(v[0]), ay2 = cabs2(v[1]), cr = cmul(cconj(v[0]), v[1]);
    return [ax2 + ay2, ax2 - ay2, 2 * cr.re, 2 * cr.im];
  }
  /* polarisation ellipse: azimuth ψ ∈ (−π/2, π/2], ellipticity angle χ ∈ [−π/4, π/4] */
  function ellipse(v) {
    var S = stokes(v);
    if (S[0] < 1e-14) return { psi: 0, chi: 0, S: S };
    return { psi: 0.5 * Math.atan2(S[2], S[1]), chi: 0.5 * Math.asin(Math.max(-1, Math.min(1, S[3] / S[0]))), S: S };
  }

  /* ---- paraxial ray-transfer (ABCD) matrices ------------------------------ */
  /* ray = [y, u] (height, angle); M = [[A,B],[C,D]] */
  function mProp(d) { return [[1, d], [0, 1]]; }
  function mThin(f) { return [[1, 0], [-1 / f, 1]]; }
  function mMul(A, B) { return [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]]; }
  function mApply(M, r) { return [M[0][0] * r[0] + M[0][1] * r[1], M[1][0] * r[0] + M[1][1] * r[1]]; }
  /* cardinal points of a system matrix from its first to its last plane (same medium on both sides) */
  function cardinal(M) {
    var A = M[0][0], B = M[0][1], Cc = M[1][0], D = M[1][1];
    if (Math.abs(Cc) < 1e-12) return { afocal: true, f: Infinity };
    var f = -1 / Cc;
    return {
      afocal: false, f: f,
      bfl: -A / Cc,               /* back focal distance from the LAST plane */
      ffl: D / Cc,                /* front focal point measured from the FIRST plane (negative = in front) */
      H2: (1 - A) / Cc,           /* rear principal plane from the last plane */
      H1: (D - 1) / Cc            /* front principal plane from the first plane */
    };
  }
  /* thin-lens imaging (Gross: 1/f = 1/g + 1/b, g > 0 real object in front) */
  function thinImage(f, g) { if (Math.abs(g - f) < 1e-12) return { b: Infinity, m: Infinity }; var b = f * g / (g - f); return { b: b, m: -b / g }; }

  /* ---- FFT (radix-2, in place) -------------------------------------------- */
  function fft(re, im, inverse) {
    var n = re.length, i, j, k, len, tr, ti;
    for (i = 1, j = 0; i < n; i++) {
      var bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { tr = re[i]; re[i] = re[j]; re[j] = tr; tr = im[i]; im[i] = im[j]; im[j] = tr; }
    }
    for (len = 2; len <= n; len <<= 1) {
      var ang = 2 * Math.PI / len * (inverse ? 1 : -1), wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
      for (i = 0; i < n; i += len) {
        var cr = 1, ci = 0;
        for (k = 0; k < half; k++) {
          var a = i + k, b = a + half;
          tr = re[b] * cr - im[b] * ci; ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          var ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
    if (inverse) for (i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
  /* 2-D FFT of N×N row-major arrays (N a power of two), in place. Forward
     e^{−2πi kn/N}, inverse divided by N², like fft() above applied to the rows
     and then the columns, but with twiddle and bit-reversal tables per N, the
     rows transformed in place and the columns through a transpose: about 4×
     faster, which is what keeps a 256² aperture or filter change inside a frame. */
  var PLANS = {};
  function plan(N) {
    if (PLANS[N]) return PLANS[N];
    var rev = new Uint32Array(N), cs = new Float64Array(N / 2), sn = new Float64Array(N / 2), bits = Math.round(Math.log(N) / Math.LN2), i, j, b;
    for (i = 0; i < N; i++) { for (j = 0, b = 0; b < bits; b++) j |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = j; }
    for (i = 0; i < N / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / N); sn[i] = Math.sin(2 * Math.PI * i / N); }
    PLANS[N] = { rev: rev, cs: cs, sn: sn };
    return PLANS[N];
  }
  function fftRows(re, im, N, pl, inv) {
    var rev = pl.rev, cs = pl.cs, sn = pl.sn, sg = inv ? 1 : -1, r, i, k, size, t;
    for (r = 0; r < N; r++) {
      var o = r * N;
      for (i = 0; i < N; i++) { var j = rev[i]; if (i < j) { t = re[o + i]; re[o + i] = re[o + j]; re[o + j] = t; t = im[o + i]; im[o + i] = im[o + j]; im[o + j] = t; } }
      for (size = 2; size <= N; size <<= 1) {
        var half = size >> 1, step = N / size;
        for (i = 0; i < N; i += size) for (k = 0; k < half; k++) {
          var wr = cs[k * step], wi = sg * sn[k * step], a = o + i + k, b2 = a + half;
          var tr = re[b2] * wr - im[b2] * wi, ti = re[b2] * wi + im[b2] * wr;
          re[b2] = re[a] - tr; im[b2] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    }
  }
  function transposeSq(a, N) {
    var i, j, t;
    for (j = 0; j < N; j++) for (i = j + 1; i < N; i++) { t = a[j * N + i]; a[j * N + i] = a[i * N + j]; a[i * N + j] = t; }
  }
  function fft2(re, im, N, inverse) {
    var pl = plan(N), k, n2 = N * N;
    fftRows(re, im, N, pl, inverse);
    transposeSq(re, N); transposeSq(im, N);
    fftRows(re, im, N, pl, inverse);
    transposeSq(re, N); transposeSq(im, N);
    if (inverse) { var sc = 1 / n2; for (k = 0; k < n2; k++) { re[k] *= sc; im[k] *= sc; } }
  }
  /* swap quadrants so the zero frequency sits at the centre */
  function fftshift(a, N) {
    var h2 = N >> 1, x, y, t;
    for (y = 0; y < h2; y++) for (x = 0; x < N; x++) {
      var i1 = y * N + x, i2 = (y + h2) * N + ((x + h2) % N);
      t = a[i1]; a[i1] = a[i2]; a[i2] = t;
    }
  }

  /* ---- Bessel functions (Abramowitz & Stegun 9.4.1–9.4.6, |err| < 1e-7) --- */
  function besselJ0(x) {
    var ax = Math.abs(x), y, ans;
    if (ax < 8) {
      y = x * x;
      return (57568490574.0 + y * (-13362590354.0 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * (-184.9052456)))))) /
             (57568490411.0 + y * (1029532985.0 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y * 1.0)))));
    }
    var z = 8 / ax; y = z * z; var xx = ax - 0.785398164;
    var p1 = 1.0 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * (-0.2073370639e-5 + y * 0.2093887211e-6)));
    var p2 = -0.1562499995e-1 + y * (0.1430488765e-3 + y * (-0.6911147651e-5 + y * (0.7621095161e-6 - y * 0.934935152e-7)));
    ans = Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p1 - z * Math.sin(xx) * p2);
    return ans;
  }
  function besselJ1(x) {
    var ax = Math.abs(x), y, ans;
    if (ax < 8) {
      y = x * x;
      ans = x * (72362614232.0 + y * (-7895059235.0 + y * (242396853.1 + y * (-2972611.439 + y * (15704.48260 + y * (-30.16036606)))))) /
            (144725228442.0 + y * (2300535178.0 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y * 1.0)))));
      return ans;
    }
    var z = 8 / ax; y = z * z; var xx = ax - 2.356194491;
    var p1 = 1.0 + y * (0.183105e-2 + y * (-0.3516396496e-4 + y * (0.2457520174e-5 + y * (-0.240337019e-6))));
    var p2 = 0.04687499995 + y * (-0.2002690873e-3 + y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
    ans = Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p1 - z * Math.sin(xx) * p2);
    return x < 0 ? -ans : ans;
  }

  /* ---- Fraunhofer patterns ------------------------------------------------ */
  function sinc(x) { return Math.abs(x) < 1e-8 ? 1 : Math.sin(x) / x; }
  /* N slits of width a, period d, at angle θ (sinθ = s) and wavelength λ (same length unit) */
  function gratingI(s, a, d, N, lam) {
    var beta = Math.PI * a * s / lam, gam = Math.PI * d * s / lam;
    var env = sinc(beta); env *= env;
    if (N <= 1) return env;
    var sg = Math.sin(gam), arr;
    if (Math.abs(sg) < 1e-9) arr = 1;
    else { arr = Math.sin(N * gam) / (N * sg); arr *= arr; }
    return env * arr;
  }
  /* Airy pattern of a circular aperture, I/I0 = (2J1(x)/x)², x = k a sinθ */
  function airy(x) { if (Math.abs(x) < 1e-8) return 1; var v = 2 * besselJ1(x) / x; return v * v; }

  /* ---- multiple-beam interference ----------------------------------------- */
  /* Fabry–Pérot (Airy function), δ = round-trip phase */
  function fabryPerot(R, delta) { var F = 4 * R / Math.pow(1 - R, 2); var s = Math.sin(delta / 2); return 1 / (1 + F * s * s); }
  function finesse(R) { return Math.PI * Math.sqrt(R) / (1 - R); }
  /* thin film (n0 | n1, thickness d | n2), normal-ish incidence at angle th0 in n0,
     exact two-interface Airy sum; returns the reflectance for s, p and their mean */
  function thinFilm(n0, n1, n2, d, lam, th0) {
    th0 = th0 || 0;
    var f01 = fresnel(n0, n1, th0);
    var th1 = Math.asin(n0 * Math.sin(th0) / n1);
    var f12 = fresnel(n1, n2, th1);
    var f10 = fresnel(n1, n0, th1);
    var dphi = 2 * Math.PI / lam * 2 * n1 * d * Math.cos(th1);     /* round-trip phase in the film */
    function R(r01, r12) {
      var e = cexpi(dphi), num = cadd(r01, cmul(r12, e)), den = cadd(C(1), cmul(cmul(r01, r12), e));
      return cabs2(cdiv(num, den));
    }
    var Rs = R(f01.rs, f12.rs), Rp = R(cscale(f01.rp, -1), cscale(f12.rp, -1));   /* use the H-field-sign-consistent r_p */
    return { Rs: Rs, Rp: Rp, R: 0.5 * (Rs + Rp), phase: dphi, r10: f10 };
  }

  /* ---- Lorentz oscillator (classical atom) -------------------------------- */
  /* ε(ω) = 1 + Σ f_j ω_p² / (ω_j² − ω² − iγ_j ω); returns complex n = n' + iκ */
  function lorentzN(w, list) {
    var eps = C(1, 0), i;
    for (i = 0; i < list.length; i++) {
      var o = list[i], den = C(o.w0 * o.w0 - w * w, -o.g * w);
      eps = cadd(eps, cdiv(C(o.f, 0), den));
    }
    return csqrt(eps);
  }

  VF.Optics = {
    DEG: DEG,
    C: C, cadd: cadd, csub: csub, cmul: cmul, cdiv: cdiv, cabs: cabs, cabs2: cabs2, carg: carg, csqrt: csqrt, cexpi: cexpi, cscale: cscale, cconj: cconj,
    snell: snell, brewster: brewster, critical: critical, fresnel: fresnel,
    cie: cie, lambdaRGB: lambdaRGB, lambdaCss: lambdaCss, rgbCss: rgbCss, spectrumXYZ: spectrumXYZ, xyzToRGB: xyzToRGB, Y_FLAT: Y_FLAT,
    cauchy: cauchy, nBK7: nBK7, nWater: nWater,
    h: h, c: c0, kB: kB, eV: eV, sigmaSB: sigmaSB, WIEN_B: WIEN_B,
    planckLam: planckLam, rayleighJeans: rayleighJeans, wienApprox: wienApprox, wienPeak: wienPeak,
    jv: jv, jmul: jmul, jmm: jmm, jrot: jrot, jPolarizer: jPolarizer, jRetarder: jRetarder, jRotator: jRotator,
    jIntensity: jIntensity, stokes: stokes, ellipse: ellipse,
    mProp: mProp, mThin: mThin, mMul: mMul, mApply: mApply, cardinal: cardinal, thinImage: thinImage,
    fft: fft, fft2: fft2, fftshift: fftshift,
    besselJ0: besselJ0, besselJ1: besselJ1, sinc: sinc, gratingI: gratingI, airy: airy,
    fabryPerot: fabryPerot, finesse: finesse, thinFilm: thinFilm, lorentzN: lorentzN
  };

})(window.VF = window.VF || {});
