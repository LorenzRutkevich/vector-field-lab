/* =============================================================================
 * controls.js: lightweight damped orbit camera (no external dependency)
 * -----------------------------------------------------------------------------
 *   left-drag / one finger          orbit
 *   right-drag / shift-drag         pan
 *   wheel / pinch                   zoom   (two fingers also pan)
 *
 * update() returns true while the camera is still moving, so the renderer can
 * stop drawing once the view has settled (scene.js renders on demand).
 * ========================================================================== */
(function (VF) {
  'use strict';

  VF.OrbitControls = function (camera, dom) {
    var self = this;
    this.camera = camera;
    this.dom = dom;
    this.target = new THREE.Vector3(0, 0, 0);
    this.radius = 15;
    this.minR = 1.5;
    this.maxR = 500;
    this.theta = Math.PI * 0.25;    /* azimuth in the x–y plane */
    this.phi = Math.PI * 0.36;      /* polar angle from +Z (z is up) */
    this.damping = 0.18;            /* fraction of the remaining way covered per 1/60 s */
    this.rotateSpeed = 0.005;
    this.zoomSpeed = 0.0015;
    this.enabled = true;            /* false in the flat 2-D labs: input must not steer the hidden 3-D camera */
    /* the view R / "Reset view" returns to; scene.js keeps home.radius fitted to the domain */
    this.home = { theta: Math.PI * 0.25, phi: Math.PI * 0.36, radius: 16, target: new THREE.Vector3(0, 0, 0) };

    var dTheta = this.theta, dPhi = this.phi, dRadius = this.radius;
    var dTarget = this.target.clone();
    var mode = null, activeId = null, stale = true, lastT = 0;
    var pts = {}, nPts = 0, pinchD = 0, pinchX = 0, pinchY = 0;

    function clampR(r) { return Math.max(self.minR, Math.min(self.maxR, r)); }
    function panBy(dx, dy) {
      var el = dom.clientHeight || 600;
      var scaleF = 2 * self.radius * Math.tan((camera.fov * 0.5) * Math.PI / 180) / el;
      var right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
      var up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
      dTarget.addScaledVector(right, -dx * scaleF);
      dTarget.addScaledVector(up, dy * scaleF);
    }
    function pinchState() {
      var a = null, b = null, id;
      for (id in pts) { if (!a) a = pts[id]; else if (!b) b = pts[id]; }
      if (!a || !b) return null;
      var dx = a.x - b.x, dy = a.y - b.y;
      return { d: Math.sqrt(dx * dx + dy * dy) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    function dropAll() { pts = {}; nPts = 0; mode = null; activeId = null; }

    function onDown(e) {
      if (!self.enabled) return;
      if (dom.setPointerCapture) { try { dom.setPointerCapture(e.pointerId); } catch (err) {} }
      if (!pts[e.pointerId]) nPts++;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (nPts === 1) {
        activeId = e.pointerId;
        var pan = (e.button === 2) || (e.button === 1) || (e.button === 0 && (e.shiftKey || e.ctrlKey || e.metaKey));
        mode = pan ? 'pan' : 'rotate';
      } else if (nPts === 2) {
        var ps = pinchState();
        mode = 'pinch'; pinchD = ps.d; pinchX = ps.x; pinchY = ps.y;
      }
      e.preventDefault();
    }
    function onMove(e) {
      var p = pts[e.pointerId];
      if (!p || !mode) return;
      if (!self.enabled) { dropAll(); return; }   /* tab switched mid-drag */
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (mode === 'pinch') {
        var ps = pinchState(); if (!ps) return;
        dRadius = clampR(dRadius * pinchD / ps.d);
        panBy(ps.x - pinchX, ps.y - pinchY);
        pinchD = ps.d; pinchX = ps.x; pinchY = ps.y;
      } else if (e.pointerId === activeId) {
        if (mode === 'rotate') {
          dTheta -= dx * self.rotateSpeed;
          dPhi -= dy * self.rotateSpeed;
          var eps = 0.02;
          dPhi = Math.max(eps, Math.min(Math.PI - eps, dPhi));
        } else panBy(dx, dy);
      }
      e.preventDefault();
    }
    function onUp(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId]; nPts--;
      if (nPts <= 0) dropAll();
      else if (nPts === 1) { for (var id in pts) activeId = +id; mode = 'rotate'; }   /* one finger left: back to orbiting */
    }
    function onWheel(e) {
      e.preventDefault();
      if (!self.enabled) return;
      var dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1);   /* lines / pages -> pixels */
      dRadius = clampR(dRadius * Math.exp(dy * self.zoomSpeed));
    }

    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    function place() {
      var sinP = Math.sin(self.phi), cosP = Math.cos(self.phi);
      camera.position.set(
        self.target.x + self.radius * sinP * Math.cos(self.theta),   /* x = r sinφ cosθ */
        self.target.y + self.radius * sinP * Math.sin(self.theta),   /* y = r sinφ sinθ */
        self.target.z + self.radius * cosP                           /* z = r cosφ  (z is up) */
      );
      camera.up.set(0, 0, 1);
      camera.lookAt(self.target);
    }

    /* ease toward the requested view; true while the camera is still moving */
    this.update = function () {
      var now = (window.performance && performance.now) ? performance.now() : Date.now();
      var dt = lastT ? Math.min(100, now - lastT) : 16.7;
      lastT = now;
      var eT = dTheta - self.theta, eP = dPhi - self.phi, eR = dRadius - self.radius;
      var eD = self.target.distanceTo(dTarget), tol = 1e-4 * Math.max(1, self.radius);
      var moving = Math.abs(eT) > 1e-4 || Math.abs(eP) > 1e-4 || Math.abs(eR) > tol || eD > tol;
      if (!moving) {
        if (!stale) return false;
        self.theta = dTheta; self.phi = dPhi; self.radius = dRadius; self.target.copy(dTarget);
        stale = false;
        place();
        return true;                                  /* one frame to show the snapped view */
      }
      var d = 1 - Math.pow(1 - self.damping, dt / 16.7);   /* the same feel at 60 Hz and 144 Hz */
      self.theta += eT * d;
      self.phi += eP * d;
      self.radius += eR * d;
      self.target.lerp(dTarget, d);
      stale = true;                                   /* snap exactly once the motion has died down */
      place();
      return true;
    };

    this.setView = function (o) {
      if (o.theta != null) { self.theta = dTheta = o.theta; }
      if (o.phi != null) { self.phi = dPhi = o.phi; }
      if (o.radius != null) { self.radius = dRadius = o.radius; }
      if (o.target) { self.target.copy(o.target); dTarget.copy(o.target); }
      stale = true;
    };
    /* the domain changed size: keep the same framing (zoom and pan scale with it) */
    this.rescale = function (k) {
      if (!(k > 0) || !isFinite(k)) return;
      self.radius *= k; dRadius *= k;
      self.target.multiplyScalar(k); dTarget.multiplyScalar(k);
      stale = true;
    };
    /* glide back to the home view (the shorter way round) */
    this.reset = function () {
      var h = self.home, turn = 2 * Math.PI;
      dTheta = h.theta + turn * Math.round((self.theta - h.theta) / turn);
      dPhi = h.phi; dRadius = h.radius; dTarget.copy(h.target);
      stale = true;
    };
  };

})(window.VF = window.VF || {});
