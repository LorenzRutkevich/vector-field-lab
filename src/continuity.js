/* =============================================================================
 * continuity.js: numerical continuity classification (VF.Continuity)
 * -----------------------------------------------------------------------------
 * Classifies f on the plotted domain D = [−R,R]ⁿ (∩ constraints):
 *
 *      Lipschitz  ⊂  uniformly continuous  ⊂  continuous
 *
 * The certificates are numerical but honest about what they measure:
 *   - candidate discontinuities (large neighbour differences) are refined by
 *     bisection: a gap that survives 40 halvings is a JUMP; values that grow
 *     beyond every bound mark a POLE (f stays continuous on its domain there)
 *   - undefined points / domain edges are approached geometrically: divergent
 *     values → blow-up (1/x, ln x), non-vanishing oscillation → essential
 *     (sin(1/x)), vanishing oscillation → removable (sin(x)/x)
 *   - the Lipschitz bound sup‖∇f‖ is maximised on a grid, then the argmax is
 *     zoomed ×4 per level: a stabilising max is the constant L (mean value
 *     theorem); a max that keeps growing kills every candidate L (√|x| kink)
 *
 * On a compact domain continuity ⇒ uniform continuity (Heine–Cantor); the
 * classic x²-on-ℝ failure is reported as an OUTLOOK: the slope still grows
 * at 2R.  That is only a hint (tanh(x−3) at R = 2 grows too, yet is Lipschitz
 * on ℝ), so the UI words it as one, never as a proof.
 * Pure math, ES5/JScript-safe, no DOM.
 * ========================================================================== */
(function (VF) {
  'use strict';

  function median(arr) {
    if (!arr.length) return 0;
    var s = arr.slice().sort(function (a, b) { return a - b; });
    return s[s.length >> 1];
  }

  /* analyze(fn, gradMag, opts)
     fn(x,y,z,t) → value;  gradMag({x,y,z,t}) → ‖∇f‖;
     opts = { vars: ['x'(,'y'(,'z'))], R, t, region: fn|null } */
  function analyze(fn, gradMag, opts) {
    var vars = opts.vars, n = vars.length, R = opts.R, t = opts.t || 0, region = opts.region || null;
    var per = n === 1 ? 601 : (n === 2 ? 61 : 17);
    var spacing = 2 * R / (per - 1), axes = [], i;
    for (i = 0; i < per; i++) axes.push(-R + 2 * R * i / (per - 1));

    function P3(c) { var P = { x: 0, y: 0, z: 0, t: t }; for (var q = 0; q < n; q++) P[vars[q]] = c[q]; return P; }
    function F(c) { var P = P3(c); return fn(P.x, P.y, P.z, t); }
    function G(c) { var g = gradMag(P3(c)); return isFinite(g) ? g : 1e300; }
    function inReg(c) { if (!region) return true; var P = P3(c); return region(P.x, P.y, P.z, t) !== 0; }

    /* ---- grid pass: values, status, slope maximum ------------------------- */
    var D0 = per, D1 = n > 1 ? per : 1, D2 = n > 2 ? per : 1;
    var vals = new Array(D0 * D1 * D2), stat = new Array(D0 * D1 * D2);   /* 0 out, 1 hole, 2 defined */
    var maxG = 0, argG = null, fmin = Infinity, fmax = -Infinity, absV = [], defined = 0, holes = 0;
    var i2, j2, k2;
    function coord(a, b, c) { return [axes[a], n > 1 ? axes[b] : 0, n > 2 ? axes[c] : 0].slice(0, n); }
    for (k2 = 0; k2 < D2; k2++) for (j2 = 0; j2 < D1; j2++) for (i2 = 0; i2 < D0; i2++) {
      var idx = (k2 * D1 + j2) * D0 + i2, c = coord(i2, j2, k2);
      if (!inReg(c)) { stat[idx] = 0; continue; }
      var v = F(c);
      if (!isFinite(v)) { stat[idx] = 1; holes++; continue; }
      stat[idx] = 2; vals[idx] = v; defined++;
      if (v < fmin) fmin = v; if (v > fmax) fmax = v;
      absV.push(Math.abs(v));
      var g = G(c);
      if (g > maxG || argG === null) { maxG = g; argG = c; }   /* slope 0 everywhere (a constant) is still a maximum: L = 0 */
    }
    if (defined < 8) return { inconclusive: true, defined: defined };
    var medAbs = median(absV), range = Math.max(fmax - fmin, 1e-30);

    /* ---- refine a suspicious segment: jump, pole, or just steep ----------- */
    function probeSegment(cA, cB, fA, fB) {
      function at(s) { var c = [], q; for (q = 0; q < n; q++) c.push(cA[q] + s * (cB[q] - cA[q])); return F(c); }
      var a = 0, b = 1, fa = fA, fb = fB, scale0 = Math.abs(fB - fA);
      var bigV = 1e6 * (1 + Math.abs(fA) + Math.abs(fB)), q2, fm20 = 0;
      for (q2 = 0; q2 < 40; q2++) {
        var m = (a + b) / 2, fm = at(m);
        if (!isFinite(fm) || Math.abs(fm) > bigV) return { kind: 'pole', s: m };
        /* a grid node almost ON a pole makes bigV useless (fA ~ 1e15): judge by
           growth instead; across a jump the midpoints stay bounded */
        if (q2 <= 20 && Math.abs(fm) > fm20) fm20 = Math.abs(fm);
        if (q2 === 39 && Math.abs(fm) > 1e3 * (1 + fm20)) return { kind: 'pole', s: m };
        if (Math.abs(fm - fa) >= Math.abs(fb - fm)) { b = m; fb = fm; } else { a = m; fa = fm; }
      }
      if (Math.abs(fa) > 1e3 * (1 + Math.abs(fA) + Math.abs(fB)) || Math.abs(fb) > 1e3 * (1 + Math.abs(fA) + Math.abs(fB)))
        return { kind: 'pole', s: (a + b) / 2 };
      var osc = Math.abs(fb - fa);
      if (osc > 0.5 * scale0) return { kind: 'jump', s: (a + b) / 2, size: osc };
      return { kind: 'smooth' };
    }
    function segPoint(cA, cB, s) { var c = [], q; for (q = 0; q < n; q++) c.push(cA[q] + s * (cB[q] - cA[q])); return c; }

    /* ---- approach a domain edge (hole / region border): classify it -------- */
    function probeEdge(cIn, cOut) {
      /* largest s∈[0,1] along cIn→cOut that is still defined & in-region */
      var lo = 0, hi = 1, q;
      for (q = 0; q < 30; q++) {
        var m = (lo + hi) / 2, cm = segPoint(cIn, cOut, m);
        if (inReg(cm) && isFinite(F(cm))) lo = m; else hi = m;
      }
      var vsq = [], dstep = lo;
      for (q = 1; q <= 6; q++) {
        var sq = lo - dstep * Math.pow(4, -q) - 1e-12;
        if (sq <= 0) break;
        var vq = F(segPoint(cIn, cOut, sq));
        if (isFinite(vq)) vsq.push(vq);
      }
      if (vsq.length < 3) return { kind: 'tame' };
      var oscs = [], mono = true;
      for (q = 1; q < vsq.length; q++) {
        oscs.push(Math.abs(vsq[q] - vsq[q - 1]));
        if (Math.abs(vsq[q]) <= Math.abs(vsq[q - 1])) mono = false;
      }
      var oFirst = oscs[0], oLast = oscs[oscs.length - 1];
      if (oLast < 0.15 * oFirst || oLast < 1e-9 * (1 + medAbs)) return { kind: 'tame', lim: vsq[vsq.length - 1], full: lo > 1 - 1e-6 };
      if (mono) return { kind: 'blowup', at: segPoint(cIn, cOut, hi), v: vsq[vsq.length - 1] };
      return { kind: 'osc', at: segPoint(cIn, cOut, hi), amp: oLast };
    }

    /* a hole is removable only if f tends to ONE value from every side: compare
       the limits along all lattice directions into it (|x|/x at 0, xy/(x²+y²)) */
    function probeHole(cH) {
      var lmin = Infinity, lmax = -Infinity, nd = Math.pow(3, n), d, q;
      for (d = 0; d < nd; d++) {
        var c = [], r = d, okd = d !== (nd - 1) / 2;
        for (q = 0; q < n; q++) { c.push(cH[q] + (r % 3 - 1) * spacing); r = (r - r % 3) / 3; if (c[q] < -R || c[q] > R) okd = false; }
        if (!okd || !inReg(c) || !isFinite(F(c))) continue;
        var pd = probeEdge(c, cH);
        if (pd.kind !== 'tame') return pd;
        if (pd.full) { if (pd.lim < lmin) lmin = pd.lim; if (pd.lim > lmax) lmax = pd.lim; }
      }
      return lmax - lmin > thr ? { kind: 'osc', at: cH, amp: lmax - lmin, sides: true } : { kind: 'tame' };   /* sides: the limit depends on the direction of approach (no wild oscillation) */
    }

    /* ---- neighbour scan: jump/pole candidates + domain edges --------------- */
    var cands = [], edges = [], thinE = [], allD = [], AXD = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], ax, ci;
    for (ax = 0; ax < n; ax++) {
      for (k2 = 0; k2 < D2; k2++) for (j2 = 0; j2 < D1; j2++) for (i2 = 0; i2 < D0; i2++) {
        var iB = i2 + AXD[ax][0], jB = j2 + AXD[ax][1], kB = k2 + AXD[ax][2];
        if (iB >= D0 || jB >= D1 || kB >= D2) continue;
        var idA = (k2 * D1 + j2) * D0 + i2, idB = (kB * D1 + jB) * D0 + iB;
        if (stat[idA] === 2 && stat[idB] === 2) {
          var d = Math.abs(vals[idB] - vals[idA]);
          if (!isFinite(d)) continue;
          allD.push(d);          /* median over ALL pairs: zeros included, else a lone jump IS the median */
          if (d > 0) cands.push({ d: d, a: coord(i2, j2, k2), b: coord(iB, jB, kB), fa: vals[idA], fb: vals[idB] });
        } else if ((stat[idA] === 2) !== (stat[idB] === 2)) {
          /* a THIN hole (f is defined again right behind it: an isolated point, a hole line) is
             where poles and direction-dependent limits sit.  It gets its own probe quota: region
             borders and the rims of large undefined areas come first in scan order and used to
             take every slot (1/ρ on the half plane x ≥ 0 then passed as "removable") */
          var ca = ax === 0 ? i2 : (ax === 1 ? j2 : k2), Da = ax === 0 ? D0 : (ax === 1 ? D1 : D2), sI = idB - idA;
          var thin = stat[idA] === 2 ? (stat[idB] === 1 && ca + 2 < Da && stat[idB + sI] === 2) : (stat[idA] === 1 && ca > 0 && stat[idA - sI] === 2);
          var eL = thin ? thinE : edges;
          if (eL.length < 40) eL.push(stat[idA] === 2
            ? { cin: coord(i2, j2, k2), cout: coord(iB, jB, kB), hole: thin }
            : { cin: coord(iB, jB, kB), cout: coord(i2, j2, k2), hole: thin });
        }
      }
    }
    var thr = Math.max(8 * median(allD), 0.04 * range, 1e-9 * (1 + medAbs));   /* last term: round-off crumbs (sin²+cos²) are no jumps */
    cands.sort(function (p, q) { return q.d - p.d; });
    var jump = null, pole = null;
    for (ci = 0; ci < cands.length && ci < 6 && !jump; ci++) {
      if (cands[ci].d <= thr) break;
      var pr = probeSegment(cands[ci].a, cands[ci].b, cands[ci].fa, cands[ci].fb);
      if (pr.kind === 'jump') jump = { at: segPoint(cands[ci].a, cands[ci].b, pr.s), size: pr.size };
      else if (pr.kind === 'pole' && !pole) pole = { at: segPoint(cands[ci].a, cands[ci].b, pr.s) };
    }
    var blow = null, oscE = null, removable = false, ei;
    edges = thinE.slice(0, 6).concat(edges.slice(0, 6));
    for (ei = 0; ei < edges.length && !blow && !oscE; ei++) {
      var pe = probeEdge(edges[ei].cin, edges[ei].cout);
      if (pe.kind === 'tame' && pe.full && edges[ei].hole) pe = probeHole(edges[ei].cout);
      if (pe.kind === 'blowup') blow = { at: pe.at, v: pe.v };
      else if (pe.kind === 'osc') oscE = { at: pe.at, amp: pe.amp, sides: !!pe.sides };
      else removable = removable || (holes > 0 && edges[ei].hole);   /* only a thin hole can be "removable", not the rim of an undefined area (√x for x < 0) */
    }

    /* ---- Lipschitz: zoom the slope maximum -------------------------------- */
    var L = null, slopeUnb = null;
    if (argG) {
      var w = spacing, cur = argG.slice(), g0 = Math.max(maxG, 1e-30), gPrev = g0, gLast = maxG, lastRatio = 1, lv, m2 = 4;   /* m2 = 4: each level's window (w/4) must reach the previous lattice spacing (w/m2), or the zoom stalls beside a singular node */
      var nb0 = 0, nbPrev = 0, nbLast = 0;       /* slope max over the ring AROUND cur, per level */
      for (lv = 0; lv < 5; lv++) {
        var best = gLast, bestC = cur, o0, o1v, o2, nb = 0;
        for (o2 = -m2; o2 <= m2; o2++) for (o1v = -m2; o1v <= m2; o1v++) for (o0 = -m2; o0 <= m2; o0++) {
          if (n < 3 && o2 !== 0) continue;
          if (n < 2 && o1v !== 0) continue;
          var cc = [cur[0] + o0 * w / m2], q3;
          if (n > 1) cc.push(cur[1] + o1v * w / m2);
          if (n > 2) cc.push(cur[2] + o2 * w / m2);
          var okc = true;
          for (q3 = 0; q3 < n; q3++) if (cc[q3] < -R || cc[q3] > R) okc = false;
          if (!okc || !inReg(cc) || !isFinite(F(cc))) continue;
          var gg = G(cc);
          if ((o0 !== 0 || o1v !== 0 || o2 !== 0) && gg > nb) nb = gg;
          if (gg > best) { best = gg; bestC = cc; }
        }
        if (lv === 0) nb0 = nb;
        nbPrev = nbLast; nbLast = nb;
        gPrev = gLast; gLast = best; cur = bestC; w /= 4;
        lastRatio = gLast / Math.max(gPrev, 1e-30);
      }
      /* unbounded if the max keeps growing at the last level, has exploded in
         total (a near-singular sample can plateau after one giant early jump:
         floating-point crumbs land at 1e−17, not exactly on the singularity),
         or is astronomically large outright.  The ring test catches a
         singular point sitting exactly on a grid node (cbrt(x) at 0): there the
         centre value is a finite-difference plateau, but the slopes around it
         keep growing as the ring shrinks */
      if ((nbLast > 4 * nb0 && nbLast > 1.15 * nbPrev) || (gLast > 4 * g0 && lastRatio > 1.15) || gLast > 100 * g0 || gLast > 1e9) slopeUnb = { v: gLast >= 1e300 ? Infinity : gLast, d: w * 4, at: cur };
      else L = gLast;
      /* the values explode together with the slope: a pole BETWEEN grid nodes (tan², 1/((x−a)²+(y−b)²)),
         which no neighbour segment brackets (an even pole has no sign change to bisect on) */
      if (slopeUnb && !pole && !blow && Math.abs(F(cur)) > 100 * Math.max(Math.abs(fmin), Math.abs(fmax))) pole = { at: cur };
      if (L != null) argG = cur;
    }

    /* ---- outlook beyond the box (no constraints only) ---------------------- */
    var growth = null;
    if (!region && n <= 2 && !jump && !pole) {
      var perF = n === 1 ? 161 : 33, farMax = 0, fi, fj;
      for (fj = 0; fj < (n > 1 ? perF : 1); fj++) for (fi = 0; fi < perF; fi++) {
        var cf = [-2 * R + 4 * R * fi / (perF - 1)];
        if (n > 1) cf.push(-2 * R + 4 * R * fj / (perF - 1));
        if (!isFinite(F(cf))) continue;
        var gf = G(cf);
        if (gf < 1e290 && gf > farMax) farMax = gf;
      }
      growth = { far: farMax, growing: L != null && farMax > 1.8 * Math.max(L, 1e-30) };
    }

    var continuous = !jump;
    var uniform = continuous && !pole && !blow && !oscE;
    var lipschitz = uniform && slopeUnb == null && L != null;
    return {
      continuous: continuous, uniform: uniform, lipschitz: lipschitz,
      L: lipschitz ? L : null, Lat: argG, slopeUnb: slopeUnb,
      jump: jump, pole: pole, blow: blow, oscE: oscE,
      holes: holes, removable: removable && uniform, growth: growth, n: n
    };
  }

  VF.Continuity = { analyze: analyze };

})(window.VF = window.VF || {});
