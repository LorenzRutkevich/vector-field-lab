/* =============================================================================
 * ui/kepler.js: the Kepler lab: central-force orbits F = −k r̂/rᵖ, the
 * Laplace–Runge–Lenz vector and perihelion precession
 * ========================================================================== */
(function (VF) {
  'use strict';

  var K = VF.UIKit;
  var state = K.state, ctl = K.ctl, cur = K.cur;
  var mk = K.mk, fmt = K.fmt, T = K.T, sectionTitle = K.sectionTitle, field = K.field, sliderCtl = K.sliderCtl;
  var select = K.select, button = K.button, setFormula = K.setFormula, setStats = K.setStats, syncSlider = K.syncSlider;
  var viz, dom;
  K.onInit(function (v, d) { viz = v; dom = d; });

  /* ======================================================================== */
  /*  KEPLER: central-force orbits                                            */
  /* ======================================================================== */
  var KP_PRESETS = [
    { name: 'circular', p: 2, r0: 2, vf: 1.0 },
    { name: 'ellipse', p: 2, r0: 2, vf: 0.74 },
    { name: 'near-parabolic', p: 2, r0: 2, vf: 1.38 },
    { name: 'hyperbolic flyby', p: 2, r0: 2, vf: 1.7 },
    { name: 'precessing (p = 2.3) ▶', p: 2.3, r0: 2, vf: 0.8 }
  ];
  /* The path ahead from the start values: one revolution of a closed orbit
     (p = 2), three turns of a rosette, or the way out / in of an orbit that
     escapes or falls. Drawn faintly behind the trail, so the sliders show what
     they do before ▶ is pressed, and the view is sized for the whole orbit
     instead of zooming out while the planet climbs. */
  function keplerAhead(k, p, s0) {
    var s = { x: s0.x, y: s0.y, vx: s0.vx, vy: s0.vy }, pts = [[s.x, s.y]], maxR = 0, n = 0;
    var ang = 0, prev = Math.atan2(s.y, s.x), turns = (p === 2 ? 1 : 3) * 2 * Math.PI + 0.05, r, ts, th, d;
    while (n++ < 6000 && Math.abs(ang) < turns) {
      r = Math.sqrt(s.x * s.x + s.y * s.y);
      if (r > maxR) maxR = r;
      ts = Math.sqrt(Math.pow(r, p + 1) / k);          /* the local orbital time scale 1/ω(r) */
      if (r > 14 || !(ts > 1e-6)) break;                /* gone, or falling into the centre */
      s = VF.Kepler.step(k, p, s, 0.02 * ts);
      th = Math.atan2(s.y, s.x); d = th - prev; ang += Math.atan2(Math.sin(d), Math.cos(d)); prev = th;
      pts.push([s.x, s.y]);
    }
    return { pts: pts, maxR: maxR };
  }
  function fmtE(e) { return fmt(Math.abs(e) < 1e-9 ? 0 : e); }   /* a circle has e = 0, not 4.83e-14 */
  function keplerInit() {
    var s0 = { x: state.kpR0, y: 0, vx: 0, vy: state.kpV0 }, ahead = keplerAhead(state.kpK, state.kpP, s0);
    cur.kepler = { s: s0, trail: [[state.kpR0, 0]], t: 0, maxR: Math.max(state.kpR0, Math.min(ahead.maxR, 6)), A0: null, ahead: ahead.pts };
    var inv = VF.Kepler.invariants(state.kpK, state.kpP, cur.kepler.s);
    cur.kepler.A0 = Math.atan2(inv.Ay, inv.Ax);
    cur.kepler.Aprev = cur.kepler.A0; cur.kepler.Acum = 0;   /* unwrapped LRL turn since t = 0 */
    renderKepler();
  }
  function renderKepler() {
    if (state.mode !== 'kepler') return;
    viz.set2DRange(6.2);
    var kp = cur.kepler;
    if (!kp) { keplerInit(); return; }
    var inv = VF.Kepler.invariants(state.kpK, state.kpP, kp.s);
    if (state.kpView === 'orbit') {
      var Rv = Math.max(3, kp.maxR * 1.25), curves = [], markers = [], arrows = [];
      if (kp.ahead && kp.ahead.length > 1) curves.push({ pts: kp.ahead, color: K.ref(), op: 0.75, w: 1.25, still: true });   /* never changed in place: keplerInit() makes a new one */
      curves.push({ pts: kp.trail, color: 0x4cc9f0, op: 0.9 });
      markers.push({ x: 0, y: 0, color: 0xffd166, r: 0.03 });
      markers.push({ x: kp.s.x, y: kp.s.y, color: 0x4cc9f0, r: 0.02 });
      var vsc = Rv * 0.16 / (Math.sqrt(kp.s.vx * kp.s.vx + kp.s.vy * kp.s.vy) || 1);
      arrows.push({ x0: kp.s.x, y0: kp.s.y, x1: kp.s.x + kp.s.vx * vsc, y1: kp.s.y + kp.s.vy * vsc, color: 0x63e6a0, op: 0.95 });
      if (state.kpP === 2 && inv.Amag > 1e-9)
        arrows.push({ x0: 0, y0: 0, x1: inv.Ax / state.kpK * Rv * 0.45, y1: inv.Ay / state.kpK * Rv * 0.45, color: 0xff5cc8, op: 0.9 });
      viz.render2D({ xr: [-Rv, Rv], yr: [-Rv, Rv], xlabel: 'x', ylabel: 'y', curves: curves, markers: markers, arrows: arrows, equal: true });   /* an ellipse's shape IS the physics */
    } else {
      var rmax = Math.max(6, kp.maxR * 1.6), NV = 240, vp = [], i, vmin = Infinity, vmax = -Infinity;
      for (i = 1; i <= NV; i++) {
        var rr = rmax * i / NV, vv = VF.Kepler.veff(state.kpK, state.kpP, inv.L, rr);
        vp.push([rr, vv]);
        if (rr > 0.2 && isFinite(vv)) { if (vv < vmin) vmin = vv; if (vv > vmax) vmax = vv; }
      }
      var lo = Math.min(vmin, inv.E) - 0.1, hi = Math.max(0.2, inv.E + 0.3, vmax * 0.3);
      viz.render2D({
        xr: [0, rmax], yr: [lo, hi], xlabel: 'r', ylabel: 'V_eff',
        curves: [{ pts: vp, color: 0x4cc9f0, op: 0.95 }],
        hlines: [{ y: inv.E, color: 0xffd166, op: 0.8, label: 'E' }],
        markers: [{ x: inv.r, y: VF.Kepler.veff(state.kpK, state.kpP, inv.L, inv.r), color: 0xff5cc8, r: 0.018 }]
      });
    }
    setFormula('F = −k r̂ / r<sup>' + fmt(state.kpP) + '</sup> &nbsp;·&nbsp; V_eff = L²/2r² + V(r)');
    setStats('E = ' + fmt(inv.E) + ' · L = ' + fmt(inv.L) +
      (inv.a ? ' · a = ' + fmt(inv.a) + ' · e = ' + fmtE(inv.e) + ' · T = ' + fmt(inv.T) : (inv.e != null ? ' · e = ' + fmtE(inv.e) : '')) +
      ' · t = ' + fmt(kp.t));
    keplerReadout(inv);
  }
  function keplerReadout(inv) {
    if (!dom.kpReadout || !cur.kepler) return;
    var kp = cur.kepler, html = '';
    html += '<div class="ro-line"><span>E</span><b>' + fmt(inv.E) + '</b><span>L</span><b>' + fmt(inv.L) + '</b></div>';
    if (kp.done) html += '<div class="hint-bad">' + T('The run has ended: the planet escaped or fell into the centre. ▶ starts it again.') + '</div>';
    if (state.kpP === 2) {
      html += '<div class="ro-sub">' + T('Laplace–Runge–Lenz vector (magenta, points to the perihelion)') + '</div>';
      html += '<div class="ro-vec">A = (' + fmt(inv.Ax) + ', ' + fmt(inv.Ay) + ') &nbsp;·&nbsp; e = |A|/k = ' + fmt(inv.Amag / state.kpK) + '</div>';
      if (inv.a) html += '<div class="hint-good">' + T('Kepler’s laws: 1) an ellipse with the force centre in one focus (e = ') + fmtE(inv.e) + T('); 2) dA/dt = L/2 = ') + fmt(inv.L / 2) + T(', constant, equal areas in equal times; 3) T² = 4π²a³/k, here T = ') + fmt(inv.T) + '.</div>';
      else html += '<div class="muted small">' + T('E ≥ 0: an unbound orbit (parabola / hyperbola), the flyby of a comet.') + '</div>';
    } else {
      var dphi = kp.Acum || 0;          /* accumulated in frame(): no ±2π jumps, counts full turns */
      html += '<div class="hint-bad">' + T('p ≠ 2: the LRL vector is NOT conserved; the perihelion precesses (rosette orbit). Only 1/r² and the harmonic force close every bound orbit (Bertrand’s theorem).') + '</div>';
      html += '<div class="ro-line"><span>' + T('perihelion advance') + '</span><b>' + fmt(dphi) + ' rad</b></div>';
    }
    html += '<div class="muted small">' + T('Kepler’s 2nd law holds for EVERY central force (it is conservation of L); the 1st and 3rd are special to 1/r². Switch to the V_eff view to read the turning points where E = V_eff.') + '</div>';
    html = '<div class="muted small">' + T('Grey: the path ahead from these start values. Blue: the path travelled.') + '</div>' + html;
    if (html !== kp.html || dom.kpReadout.firstChild === null) { dom.kpReadout.innerHTML = html; kp.html = html; }   /* not on every frame: E and L are constants of the motion */
  }
  function toggleKeplerPlay() {
    if (!state.kpPlaying && cur.kepler && cur.kepler.done) keplerInit();   /* a finished run (escaped / fell in) starts over */
    state.kpPlaying = !state.kpPlaying; ctl.kpPlay.textContent = state.kpPlaying ? T('❚❚ Pause') : T('▶ Orbit'); ctl.kpPlay.classList.toggle('active', state.kpPlaying);
  }
  function buildKeplerPanel() {
    var panel = mk('div', { 'class': 'panel-body' });
    panel.appendChild(mk('div', { 'class': 'note', text: T('A planet (m = 1) under the central force F = −k r̂/r^p. For p = 2 the orbit is a closed conic and the Laplace–Runge–Lenz vector freezes the perihelion; nudge p away from 2 and the ellipse starts to precess. Bertrand’s theorem, live.') }));
    panel.appendChild(sectionTitle('Force & start'));
    ctl.kpKS = sliderCtl(0.3, 3, 0.05, state.kpK, function (v) { state.kpK = v; keplerInit(); });
    panel.appendChild(field('strength k', ctl.kpKS.node));
    ctl.kpPS = sliderCtl(1.5, 3, 0.05, state.kpP, function (v) { state.kpP = v; keplerInit(); });
    panel.appendChild(field('exponent p', ctl.kpPS.node, 'p = 2: gravity'));
    ctl.kpR0S = sliderCtl(0.5, 5, 0.05, state.kpR0, function (v) { state.kpR0 = v; keplerInit(); });
    panel.appendChild(field('start radius r₀', ctl.kpR0S.node));
    ctl.kpV0S = sliderCtl(0.05, 2.5, 0.01, state.kpV0, function (v) { state.kpV0 = v; keplerInit(); });
    panel.appendChild(field('start speed v₀ (tangential)', ctl.kpV0S.node));
    panel.appendChild(sectionTitle('Presets'));
    var pb = mk('div', { 'class': 'presets' });
    KP_PRESETS.forEach(function (p) {
      pb.appendChild(button(p.name, 'preset', function () {
        state.kpP = p.p; state.kpR0 = p.r0;
        state.kpV0 = p.vf * Math.sqrt(state.kpK / p.r0);
        syncSlider(ctl.kpPS, p.p); syncSlider(ctl.kpR0S, p.r0); syncSlider(ctl.kpV0S, state.kpV0);
        keplerInit();
      }));
    });
    panel.appendChild(pb);
    ctl.kpPlay = button('▶ Orbit', 'wide', toggleKeplerPlay);
    panel.appendChild(ctl.kpPlay);
    var sp4 = sliderCtl(0.1, 4, 0.1, state.kpSpeed, function (v) { state.kpSpeed = v; });
    panel.appendChild(field('speed', sp4.node));
    ctl.kpViewSel = select([{ v: 'orbit', label: 'orbit (x, y)' }, { v: 'veff', label: 'effective potential V_eff(r)' }],
      state.kpView, function (v) { state.kpView = v; renderKepler(); });
    panel.appendChild(field('View', ctl.kpViewSel));
    panel.appendChild(sectionTitle('Readout'));
    ctl.kpReadout = mk('div', { 'class': 'readout' });
    dom.kpReadout = ctl.kpReadout;
    panel.appendChild(ctl.kpReadout);
    return panel;
  }


  K.lab({
    key: 'kepler', label: 'Kepler', flat: true, panel: buildKeplerPanel,
    enter: function () { viz._render2D = renderKepler; if (cur.kepler) renderKepler(); else keplerInit(); },
    togglePlay: toggleKeplerPlay,
    frame: function () {
      if (!(state.kpPlaying && cur.kepler)) return;
      /* pacing: 4 × speed·0.006·clamp(r) of orbit time per frame (slower near
         the centre).  Accuracy: that time is cut into RK4 substeps no longer than
         0.006·√(r^{p+1}/k), the local orbital time scale, so a close perihelion
         gets as many steps as a wide one (a fixed floor pumped energy in) */
      var kpq = cur.kepler, rr5 = Math.sqrt(kpq.s.x * kpq.s.x + kpq.s.y * kpq.s.y);
      var tgt5 = 4 * state.kpSpeed * 0.006 * Math.max(0.15, Math.min(1, rr5)), el5 = 0, ns5 = 0;
      while (el5 < tgt5 && ns5 < 4000) {
        var r6 = Math.sqrt(kpq.s.x * kpq.s.x + kpq.s.y * kpq.s.y);
        /* fall into the centre (p near 3 with L² < k): the local time scale drops
           below the step floor, and stepping on would pump energy in without bound */
        if (0.006 * Math.sqrt(Math.pow(r6, state.kpP + 1) / state.kpK) < 1e-9) { kpq.done = true; break; }
        var dt5 = Math.min(tgt5 - el5, Math.max(1e-9, 0.006 * Math.min(1, Math.sqrt(Math.pow(r6, state.kpP + 1) / state.kpK))));
        kpq.s = VF.Kepler.step(state.kpK, state.kpP, kpq.s, dt5);
        kpq.t += dt5; el5 += dt5; ns5++;
        var iv6 = VF.Kepler.invariants(state.kpK, state.kpP, kpq.s), A6 = Math.atan2(iv6.Ay, iv6.Ax), dA6 = A6 - kpq.Aprev;
        kpq.Acum += Math.atan2(Math.sin(dA6), Math.cos(dA6)); kpq.Aprev = A6;
      }
      kpq.trail.push([kpq.s.x, kpq.s.y]);
      if (kpq.trail.length > 2600) kpq.trail.shift();
      var rn5 = Math.sqrt(kpq.s.x * kpq.s.x + kpq.s.y * kpq.s.y);
      if (rn5 > kpq.maxR) kpq.maxR = rn5;
      if (rn5 > 60) kpq.done = true;                  /* escaped far beyond view */
      if (kpq.done) toggleKeplerPlay();               /* the run is over: pause AND reset the button */
      renderKepler();
    }
  });

})(window.VF = window.VF || {});
