/* =============================================================================
 * scatter.js: classical scattering off a central potential (VF.Scatter)
 * -----------------------------------------------------------------------------
 * A beam of particles (m = 1, energy E = ½v∞², impact parameter b) hits a
 * central potential V(r).  Two independent computations:
 *
 * 1. The EXACT deflection function from the classical scattering integral
 *    (energy & angular-momentum conservation, u = 1/r):
 *
 *        Θ(b) = π − 2 ∫₀^{u_max} b du / √(g(u)),   g(u) = 1 − b²u² − V(1/u)/E,
 *
 *    where u_max is the first positive root of g (the turning point r_min).
 *    The integrand has a 1/√ singularity at u_max; the substitution
 *    u = u_max(1 − t²) removes it exactly, so a plain midpoint rule converges.
 *    No root up to r ≈ 0 means the particle falls into the centre (capture).
 *
 * 2. RK4 trajectories in the scattering plane, ẍ = −V'(r)·x̂, for the beam
 *    picture (with true timestamps: particles slow near the turning point).
 *    Their asymptotic deflection must agree with (1), and is unit-tested to.
 *
 * The differential cross-section follows from the Jacobian of b → θ:
 *
 *        dσ/dΩ = (b / sin θ) · |db/dθ|,      θ = folded |Θ| ∈ (0, π].
 *
 * Closed forms used as ground truth in tests:
 *   Rutherford  V = k/r:      Θ(b) = 2·atan(k/(2Eb)),  dσ/dΩ = (k/4E)²/sin⁴(θ/2)
 *   hard sphere V = ∞·(r<R):  θ(b) = π − 2·asin(b/R),  dσ/dΩ = R²/4
 * Pure math, no DOM/three.js.
 * ========================================================================== */
(function (VF) {
  'use strict';

  /* deflection by the scattering integral.  Vfn(r) -> V.  Returns
     { ok, capture, theta (signed total deflection Θ), rmin } */
  function deflection(Vfn, E, b) {
    function g(u) { return 1 - b * b * u * u - Vfn(1 / u) / E; }
    if (!(b > 0) || !(E > 0)) return { ok: false };
    if (g(1e-8) <= 0) return { ok: false, noBeam: true };      /* V(∞) ≥ E: no free beam */
    /* first positive root of g: linear scan + bisection */
    var U_CAP = 100, NS = 4000, du = U_CAP / NS, ua = 1e-8, ub = 0, i;
    var found = false;
    for (i = 1; i <= NS; i++) {
      var u = i * du;
      if (g(u) <= 0) { ub = u; found = true; break; }
      ua = u;
    }
    if (!found) return { ok: true, capture: true, theta: NaN, rmin: 0 };
    for (i = 0; i < 80; i++) {
      var um = (ua + ub) / 2;
      if (g(um) > 0) ua = um; else ub = um;
    }
    var umax = (ua + ub) / 2;
    /* φ∞ = ∫₀^{umax} b du/√g  with  u = umax(1 − t²)  (kills the √ singularity) */
    var N = 800, phi = 0;
    for (i = 0; i < N; i++) {
      var t = (i + 0.5) / N;
      var uu = umax * (1 - t * t);
      var gg = g(uu);
      if (gg < 1e-14) gg = 1e-14;
      phi += 2 * b * umax * t / Math.sqrt(gg);
    }
    phi /= N;
    return { ok: true, capture: false, theta: Math.PI - 2 * phi, rmin: 1 / umax };
  }

  /* fold a signed total deflection into a detector angle θ ∈ [0, π] */
  function fold(theta) {
    var t = Math.abs(theta) % (2 * Math.PI);
    return t > Math.PI ? 2 * Math.PI - t : t;
  }

  /* Θ(b) on a grid: the deflection function */
  function thetaOfB(Vfn, E, bmax, n) {
    n = n || 120;
    var bs = [], th = [], caps = 0, i;
    for (i = 1; i <= n; i++) {
      var b = bmax * i / n;
      var d = deflection(Vfn, E, b);
      if (!d.ok || d.capture) { caps += d.capture ? 1 : 0; bs.push(b); th.push(NaN); continue; }
      bs.push(b); th.push(d.theta);
    }
    return { bs: bs, th: th, captured: caps };
  }

  /* dσ/dΩ = (b/sinθ)|db/dθ| pointwise from the deflection grid (branches show
     up as separate curve pieces; a rainbow extremum → a genuine spike) */
  function crossSection(tb) {
    var bs = tb.bs, th = tb.th, n = bs.length, theta = [], ds = [], i;
    for (i = 1; i < n - 1; i++) {
      if (!isFinite(th[i - 1]) || !isFinite(th[i]) || !isFinite(th[i + 1])) continue;
      var dtdb = (fold(th[i + 1]) - fold(th[i - 1])) / (bs[i + 1] - bs[i - 1]);
      var t = fold(th[i]), s = Math.sin(t);
      if (Math.abs(dtdb) < 1e-12 || s < 1e-6) continue;
      theta.push(t);
      ds.push(bs[i] / (s * Math.abs(dtdb)));
    }
    return { theta: theta, ds: ds };
  }

  /* RK4 trajectory in the scattering plane; returns points + true timestamps.
     A STEP in V (hard sphere 50·(r<1), a square well) has no usable force: its
     finite-difference spike is far thinner than a step and would be skipped.
     So the force ignores jumps (two stencils disagree), and a step whose energy
     no longer balances crossed one: it is redone as an impulse along r̂ that
     refracts (½v_r² > ΔV, e.g. into a well) or reflects specularly (a wall). */
  function trajectory(Vfn, E, b, opts) {
    opts = opts || {};
    var R0 = opts.R0 || 30, hb = opts.h || 0.05, maxSteps = opts.maxSteps || 8000;
    var vinf = Math.sqrt(2 * E), eps = 1e-4;
    function acc(x, y) {
      var r = Math.sqrt(x * x + y * y);
      if (r < 1e-6) return [0, 0];
      var Vp = (Vfn(r + eps) - Vfn(r - eps)) / (2 * eps);
      var Vp2 = (Vfn(r + 2 * eps) - Vfn(r - 2 * eps)) / (4 * eps);
      if (Math.abs(Vp - Vp2) > 0.1 * (Math.abs(Vp) + Math.abs(Vp2)) + 1e-6) return [0, 0];   /* a jump: impulse below */
      return [-Vp * x / r, -Vp * y / r];
    }
    var x = -R0, y = b, vx = vinf, vy = 0, t = 0;
    /* opts.asym: start ON the true orbit.  The plain launch above (an undeflected
       ray with speed v∞ at finite R0) carries the energy E + V(R0) and skips all
       bending outside R0: degrees of error for a long-range V at the small R0 the
       beam view uses.  The orbit integral gives the exact state at r = R0, and
       the bending still to come after the exit. */
    function swept(um) {                 /* polar angle swept between r = ∞ and r = 1/um */
      var s = 0, n = 200, k, u;
      for (k = 0; k < n; k++) { u = um * (k + 0.5) / n; s += Math.abs(b) / Math.sqrt(Math.max(1e-14, 1 - b * b * u * u - Vfn(1 / u) / E)); }
      return s * um / n;
    }
    var g0 = 1 - b * b / (R0 * R0) - Vfn(R0) / E, asym = !!opts.asym && g0 > 0, sg = b < 0 ? -1 : 1;
    if (asym) {
      var ph0 = swept(1 / R0), vr0 = -vinf * Math.sqrt(g0), vt0 = vinf * Math.abs(b) / R0;
      x = -R0 * Math.cos(ph0); y = sg * R0 * Math.sin(ph0);
      vx = (vr0 * x + sg * vt0 * y) / R0; vy = (vr0 * y - sg * vt0 * x) / R0;
      t = (x + R0) / vinf;               /* keeps the beam front flat: all rays pass x = −R0 at t = 0 */
    }
    var pts = [[x, y]], ts = [t], captured = false, i;
    for (i = 0; i < maxSteps; i++) {
      var r = Math.sqrt(x * x + y * y);
      if (r < 0.02) { captured = true; break; }
      if (r > R0 * 1.02 && x * vx + y * vy > 0) break;
      var sp = Math.sqrt(vx * vx + vy * vy);
      var h = hb * Math.max(0.06, Math.min(1, r / 2)) / Math.max(1, sp);
      var xo = x, yo = y, vxo = vx, vyo = vy, Vo = Vfn(r), Ko = 0.5 * sp * sp;
      var a1 = acc(x, y);
      var x2 = x + h / 2 * vx, y2 = y + h / 2 * vy, vx2 = vx + h / 2 * a1[0], vy2 = vy + h / 2 * a1[1];
      var a2 = acc(x2, y2);
      var x3 = x + h / 2 * vx2, y3 = y + h / 2 * vy2, vx3 = vx + h / 2 * a2[0], vy3 = vy + h / 2 * a2[1];
      var a3 = acc(x3, y3);
      var x4 = x + h * vx3, y4 = y + h * vy3, vx4 = vx + h * a3[0], vy4 = vy + h * a3[1];
      var a4 = acc(x4, y4);
      x += h / 6 * (vx + 2 * vx2 + 2 * vx3 + vx4);
      y += h / 6 * (vy + 2 * vy2 + 2 * vy3 + vy4);
      vx += h / 6 * (a1[0] + 2 * a2[0] + 2 * a3[0] + a4[0]);
      vy += h / 6 * (a1[1] + 2 * a2[1] + 2 * a3[1] + a4[1]);
      var dV = Vfn(Math.sqrt(x * x + y * y)) - Vo;
      if (Math.abs(0.5 * (vx * vx + vy * vy) + dV - Ko) > 0.05 * (E + Ko)) {
        /* crossed a step of height dV: locate it on the straight chord (bisection),
           the normal there is r̂ (steps are spherical) */
        var sLo = 0, sHi = 1, k;
        for (k = 0; k < 40; k++) {
          var sm = (sLo + sHi) / 2, xm = xo + sm * h * vxo, ym = yo + sm * h * vyo;
          if (Math.abs(Vfn(Math.sqrt(xm * xm + ym * ym)) - Vo) < 0.5 * Math.abs(dV)) sLo = sm; else sHi = sm;
        }
        var xa = xo + sLo * h * vxo, ya = yo + sLo * h * vyo, ra = Math.sqrt(xa * xa + ya * ya) || r;
        var nx = xa / ra, ny = ya / ra, vr = vxo * nx + vyo * ny;
        if (0.5 * vr * vr > dV) {                  /* enough normal energy: refract */
          var vr2 = (vr < 0 ? -1 : 1) * Math.sqrt(vr * vr - 2 * dV);
          x = xo + sHi * h * vxo; y = yo + sHi * h * vyo;
          vx = vxo + (vr2 - vr) * nx; vy = vyo + (vr2 - vr) * ny;
        } else {                                   /* forbidden: specular reflection */
          x = xa; y = ya;
          vx = vxo - 2 * vr * nx; vy = vyo - 2 * vr * ny;
        }
      }
      t += h;
      pts.push([x, y]); ts.push(t);
    }
    var thOut = Math.atan2(vy, vx), rEnd = Math.sqrt(x * x + y * y);
    if (asym && !captured && rEnd > R0) { thOut = Math.atan2(y, x) - sg * swept(1 / rEnd); thOut = Math.atan2(Math.sin(thOut), Math.cos(thOut)); }
    return { pts: pts, ts: ts, T: t, captured: captured, theta: thOut, vEnd: [vx, vy] };
  }

  /* dσ/dΩ for ONE impact parameter, from a local derivative of the exact
     deflection integral:  dσ/dΩ = (b/sinθ)·|db/dθ|.  This is the per-ray
     Wirkungsquerschnitt (independent of any plotting grid). */
  function dSigma(Vfn, E, b, db) {
    db = db || Math.max(1e-3, 0.002 * b);
    var d0 = deflection(Vfn, E, b), dp = deflection(Vfn, E, b + db), dm = deflection(Vfn, E, b - db);
    if (!d0.ok || d0.capture || !dp.ok || dp.capture || !dm.ok || dm.capture) return { ok: false };
    var dtdb = (fold(dp.theta) - fold(dm.theta)) / (2 * db);
    var th = fold(d0.theta), s = Math.sin(th);
    if (Math.abs(dtdb) < 1e-12 || s < 1e-6) return { ok: false, theta: th };   /* 1e−6 as in crossSection: a missed ray's Θ is the quadrature's 2.6e−7 residue, not an angle */
    return { ok: true, theta: th, Theta: d0.theta, rmin: d0.rmin, dtdb: dtdb, ds: b / (s * Math.abs(dtdb)) };
  }

  /* head-on closest approach r₀: V(r₀) = E (how Rutherford sized the nucleus).
     Returns 0 if the potential never rises to E on the way in. */
  function headOn(Vfn, E, R) {
    R = R || 50;
    if (Vfn(R) >= E) return NaN;
    var lo = 1e-4, hi = R, i;
    if (Vfn(lo) < E) return 0;
    for (i = 0; i < 80; i++) {
      var m = (lo + hi) / 2;
      if (Vfn(m) >= E) lo = m; else hi = m;
    }
    return (lo + hi) / 2;
  }

  VF.Scatter = { deflection: deflection, fold: fold, thetaOfB: thetaOfB, crossSection: crossSection, dSigma: dSigma, trajectory: trajectory, headOn: headOn };

})(window.VF = window.VF || {});
