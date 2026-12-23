/* =============================================================================
 * scene.js: Three.js rendering engine (VF.Viz)
 * -----------------------------------------------------------------------------
 * A thin, reusable renderer. It knows nothing about parsing or calculus; it is
 * handed already-sampled data and draws it fast:
 *   - vector fields  -> LineSegments (shafts) + InstancedMesh (cone heads)
 *   - scalar fields  -> colored Points (volume / iso-shell / dense slice)
 *   - streamlines    -> vertex-colored Lines
 *   - matrices       -> deformed cube, basis & eigenvector arrows, exp(tA) flow
 * ========================================================================== */
(function (VF) {
  'use strict';

  var YUP = new THREE.Vector3(0, 1, 0);

  /* neutral greys: the chrome and the scaffolding carry no hue, so every
     colour on screen belongs to the data (see styles.css) */
  var THEMES = {
    dark:  { bg: 0x111214, box: 0x3d4047, grid1: 0x34363c, grid2: 0x232529, wire: 0x4a4d55, text: 0xe8e8e6,
             axis: 0xc9cace, grid: 0x24262b, tick: 0x8f9096, faint: 0x5d6067 },
    light: { bg: 0xf3f3f1, box: 0xb4b3ad, grid1: 0xcdccc6, grid2: 0xdddcd7, wire: 0xa9a8a2, text: 0x1b1c1f,
             axis: 0x3c3d42, grid: 0xe1e0db, tick: 0x6c6d73, faint: 0xa3a29c }
  };

  /* ---- render on demand ---------------------------------------------------
     The frame loop only draws when something changed. Every helper that adds
     to or clears a group calls touch(); Viz methods that move things call
     invalidate(). `live` is the one Viz instance. */
  var live = null;
  function touch() { if (live) live._dirty = true; }

  function clearGroup(g) {
    touch();
    for (var i = g.children.length - 1; i >= 0; i--) {
      var c = g.children[i];
      if (c.children && c.children.length) clearGroup(c); /* nested decorations (e.g. the box's edge lines) */
      /* InstancedMesh keeps its instance buffers outside the geometry; without
         this the arrow-head buffers leak on every re-render (t-animation!) */
      if (c.isInstancedMesh && c.dispose) c.dispose();
      if (c.geometry && !c.geometry._shared && !c.isSprite) c.geometry.dispose();   /* all sprites share one quad */
      if (c.material) {
        /* text sprites and image meshes own their canvas texture; free it
           (Points share this.disc, and cached label textures are flagged
           _shared: both must stay alive).
           NB: on a multi-material Array, .map is Array.prototype.map. Check first! */
        if (Array.isArray(c.material)) c.material.forEach(function (m) { if (m.map && !m.map._shared) m.map.dispose(); m.dispose(); });
        else {
          if ((c.isSprite || c.isMesh) && c.material.map && !c.material.map._shared) c.material.map.dispose();
          c.material.dispose();
        }
      }
      g.remove(c);
    }
  }

  /* ---- text labels ---------------------------------------------------------
     One canvas texture per distinct (text, colour, size), reused across
     frames: an animating 2-D lab used to rasterise and upload ~30 label
     textures every frame. Textures are drawn at device resolution, so a
     label placed on the pixel grid is as crisp as HTML text. */
  /* ---- ink(): a data colour that stays readable on the current background ---
     The labs' accent colours (gold, mint, white …) were picked for the dark
     theme and nearly vanish on the light one. Rather than every lab carrying a
     second palette, the shared drawing helpers pass their colour through here:
     on the light theme a colour with too little contrast against the
     background is darkened (same hue, a little more saturated) until it reads.
     Colormap colours never come through here: they must match the colorbar. */
  function lumOf(hex) {
    function ch(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * ch(hex >> 16 & 255) + 0.7152 * ch(hex >> 8 & 255) + 0.0722 * ch(hex & 255);
  }
  function hslHex(h, s2, l) {
    function f(n) { var k = (n + h * 12) % 12, a = s2 * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }
    return (f(0) << 16) | (f(8) << 8) | f(4);
  }
  var inkCache = null;
  function ink(hex) {
    if (typeof hex !== 'number' || !live || live.theme !== 'light') return hex;
    if (!inkCache) { inkCache = {}; for (var tk in THEMES.light) inkCache[THEMES.light[tk]] = THEMES.light[tk]; }   /* the theme's own greys are faint on purpose */
    var hit = inkCache[hex]; if (hit !== undefined) return hit;
    var bgL = lumOf(THEMES.light.bg) + 0.05, out = hex;
    if (bgL / (lumOf(hex) + 0.05) < 1.6) {
      var r = (hex >> 16 & 255) / 255, g = (hex >> 8 & 255) / 255, b = (hex & 255) / 255;
      var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, h = 0, s2 = 0, k = 0;
      if (d > 1e-6) {
        s2 = d / (1 - Math.abs(2 * l - 1));
        h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h /= 6; s2 = Math.min(1, s2 * 1.15);
      }
      while (bgL / (lumOf(out) + 0.05) < 2.5 && k++ < 60) { l *= 0.97; out = hslHex(h, s2, l); }
    }
    return (inkCache[hex] = out);
  }

  var LABEL_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  var labelCache = {}, labelCount = 0, LABEL_CAP = 700;
  function cssHex(hex) { return '#' + ('000000' + (hex >>> 0).toString(16)).slice(-6); }
  function labelTexture(text, hex, fontPx, weight, dpr) {
    hex = ink(hex);
    var key = text + '\u0001' + hex + '\u0001' + fontPx + '\u0001' + weight + '\u0001' + dpr, hit = labelCache[key];
    if (hit) return hit;
    if (labelCount >= LABEL_CAP) {
      /* drop the whole cache; textures still on screen are un-flagged so the
         next clearGroup frees them like any other sprite texture */
      for (var k in labelCache) { labelCache[k].tex._shared = false; labelCache[k].tex.dispose(); }
      labelCache = {}; labelCount = 0;
    }
    var c = document.createElement('canvas'), ctx = c.getContext('2d');
    var font = weight + ' ' + (fontPx * dpr) + 'px ' + LABEL_FONT;
    ctx.font = font;
    var wpx = Math.ceil(ctx.measureText(text).width + 6 * dpr), hpx = Math.ceil(fontPx * 1.5 * dpr);
    c.width = wpx; c.height = hpx;
    ctx = c.getContext('2d');
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = cssHex(hex);
    ctx.fillText(text, wpx / 2, hpx / 2 + 0.5 * dpr);
    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    tex.needsUpdate = true; tex._shared = true;
    hit = labelCache[key] = { tex: tex, w: wpx / dpr, h: hpx / dpr };   /* size in CSS px */
    labelCount++;
    return hit;
  }
  var measureCtx = null;
  function labelWidth(text, fontPx, weight) {                  /* CSS px, without building a texture */
    if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
    measureCtx.font = weight + ' ' + fontPx + 'px ' + LABEL_FONT;
    return Math.ceil(measureCtx.measureText(text).width + 6);
  }

  function makeDisc() {
    var s = 64, c = document.createElement('canvas'); c.width = c.height = s;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0.0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,1)');
    g.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); ctx.fill();
    var tex = new THREE.CanvasTexture(c); tex.needsUpdate = true; return tex;
  }

  /* a text sprite for the 3-D scene: `size` is its height in world units */
  function makeTextSprite(text, hex, size) {
    var L = labelTexture(text, hex, 30, '600', 2);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: L.tex, transparent: true, depthTest: false }));
    var s = size || 0.8;
    sp.scale.set(s * L.w / L.h, s, 1);
    return sp;
  }

  var FILL = 0.87;                  /* the domain box fills at most this share of the view's width / height */

  /* ---- Constructor -------------------------------------------------------- */
  function Viz(canvas) {
    var self = this;
    live = this;
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.localClippingEnabled = true;   /* 2-D plots clip their curves to the plot area */
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(THEMES.dark.bg);

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.05, 4000);
    this.controls = new VF.OrbitControls(this.camera, canvas);

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.78));
    var dir = new THREE.DirectionalLight(0xffffff, 0.55); dir.position.set(8, 6, 14); this.scene.add(dir);
    var dir2 = new THREE.DirectionalLight(0x8899ff, 0.25); dir2.position.set(-8, -6, -4); this.scene.add(dir2);

    this.groupHelpers = new THREE.Group();
    this.groupArrows = new THREE.Group();
    this.groupScalar = new THREE.Group();
    this.groupStreams = new THREE.Group();
    this.groupMatrix = new THREE.Group();
    this.groupFlow = new THREE.Group();
    this.groupFunc = new THREE.Group();
    this.groupMarker = new THREE.Group();   /* the "values at point P" marker */
    this.groupPoints = new THREE.Group();   /* user's custom annotation points (persist across tabs) */
    this.groupBodies = new THREE.Group();   /* test bodies dropped into the field (Fields tab) */
    this.groupRigid = new THREE.Group();    /* the spinning-top body (Rigid tab) */
    this.groupRigid.visible = false;
    this.groupRoot = new THREE.Group();   /* holds all content; per-axis scaling applies here */
    this.groupRoot.add(this.groupHelpers, this.groupArrows, this.groupScalar,
      this.groupStreams, this.groupMatrix, this.groupFlow, this.groupFunc, this.groupMarker, this.groupPoints, this.groupBodies, this.groupRigid);
    this.scene.add(this.groupRoot);

    /* Shared 2-D orthographic mode for the flat labs (Minkowski, Quantum, Phase
       space, Fourier): a head-on, undistorted view driven by an explicit data box.
       group2D lives outside groupRoot so it is unaffected by per-axis scaling and
       toggles independently. Only one 2-D lab is shown at a time. */
    this.orthoCamera = new THREE.OrthographicCamera(-8, 8, 6, -6, 0.1, 1000);
    this.orthoCamera.position.set(0, 0, 100);
    this.orthoCamera.up.set(0, 1, 0);
    this.orthoCamera.lookAt(0, 0, 0);
    this.is2D = false;
    this.half2D = 6;                               /* symmetric range (Minkowski) */
    this.box2D = { l: -8, r: 8, b: -6, t: 6 };     /* explicit view box (all 2-D labs) */
    this._render2D = null;                          /* ui sets this to re-render the active lab on resize */
    this._topInset = 0; this._topInsetRight = 0; this._relayout = false;
    this.group2D = new THREE.Group();
    this.group2D.visible = false;
    this.scene.add(this.group2D);

    this.disc = makeDisc();
    this.R = 5;
    this.domain = { min: [-5, -5, -5], max: [5, 5, 5] };
    this._frameCbs = [];
    this.theme = 'dark';
    this._helperColors = THEMES.dark;
    this._points = [];
    this._dirty = true;       /* something changed since the last draw */
    this._covered = false;    /* an opaque 2-D canvas lab sits on top: skip drawing entirely */
    this._idle = 0;           /* frames since the last draw */
    this.heartbeat = 30;      /* redraw at least this often (frames) as a safety net; 0 = never */
    this.frames = 0;          /* draws so far (diagnostics) */

    this._w = 0; this._h = 0;
    this.resize();
    this.setDomain(5);
    this.controls.home.radius = this.fitRadius();
    this.controls.setView(this.controls.home);

    function animate() {
      self._raf = requestAnimationFrame(animate);
      var moving = self.is2D ? false : self.controls.update();   /* 2-D view is fixed head-on: no orbit */
      if (self._relayout) { self._relayout = false; if (self.is2D && self._render2D) self._render2D(); }
      for (var i = 0; i < self._frameCbs.length; i++) self._frameCbs[i]();
      if (self._covered) return;
      self._idle++;
      if (moving || self._dirty || (self.heartbeat && self._idle >= self.heartbeat)) self.renderNow();
    }
    animate();
    window.addEventListener('resize', function () { self.resize(); });
    /* the viewport also changes size without a window resize: the side panel
       is resized or hidden, the top bar changes with the language */
    if (window.ResizeObserver) new ResizeObserver(function () { self.resize(); }).observe(this.canvas);
    /* any interaction with the page may change what is shown: draw the next
       frame. (Pointer moves are covered by the camera and by the controls'
       own input events.) */
    ['input', 'change', 'click', 'keydown', 'keyup', 'pointerdown', 'pointerup', 'wheel'].forEach(function (ev) {
      window.addEventListener(ev, touch, true);
    });
    canvas.addEventListener('webglcontextrestored', touch);
  }

  Viz.prototype.onFrame = function (cb) { this._frameCbs.push(cb); };

  /* request a redraw on the next frame; cheap, call it freely */
  Viz.prototype.invalidate = function () { this._dirty = true; };
  Viz.prototype.renderNow = function () {
    this._dirty = false; this._idle = 0; this.frames++;
    this.renderer.render(this.scene, this.is2D ? this.orthoCamera : this.camera);
  };
  /* core.js: an Optics canvas lab covers the whole WebGL view, so drawing it is wasted work */
  Viz.prototype.setCovered = function (on) { this._covered = !!on; this._dirty = true; };

  Viz.prototype.resize = function () {
    var w = this.canvas.clientWidth || this.canvas.parentNode.clientWidth || 800;
    var h = this.canvas.clientHeight || this.canvas.parentNode.clientHeight || 600;
    if (w === this._w && h === this._h) return;
    this._w = w; this._h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    if (this.controls.home) this.controls.home.radius = this.fitRadius();
    if (this.is2D) this.set2DRange(this.half2D); else this._applyOrtho2D();
    if (this.is2D && this._render2D) this._render2D();   /* re-fit the active 2-D lab */
    /* setSize cleared the drawing buffer: draw now, in the same frame, or the
       view flickers while the window or the panel is being resized */
    if (!this._covered && this._frameCbs) this.renderNow();
  };

  /* Camera distance at which the whole domain box fits the viewport, seen from
     the home direction. Exact, not a bounding-sphere guess: each corner of the
     box must project inside FILL of the half-width and half-height (perspective
     makes the near corners reach further out than the far ones). */
  Viz.prototype.fitRadius = function () {
    var h = this.controls.home, st = Math.sin(h.phi);
    var p = [st * Math.cos(h.theta), st * Math.sin(h.theta), Math.cos(h.phi)];   /* unit vector target -> camera (z up) */
    var rl = Math.sqrt(p[0] * p[0] + p[1] * p[1]) || 1, rt = [-p[1] / rl, p[0] / rl, 0];   /* camera right */
    var up = [-p[2] * rt[1], p[2] * rt[0], p[0] * rt[1] - p[1] * rt[0]];                    /* camera up = p × right */
    var tv = Math.tan(this.camera.fov * Math.PI / 360), th = tv * (this.camera.aspect || 1), R = this.R, need = 0, i;
    for (i = 0; i < 8; i++) {
      var cx = (i & 1 ? R : -R), cy = (i & 2 ? R : -R), cz = (i & 4 ? R : -R);
      var a = cx * p[0] + cy * p[1] + cz * p[2];                                    /* how far the corner is toward the camera */
      var u = Math.abs(cx * rt[0] + cy * rt[1]), v = Math.abs(cx * up[0] + cy * up[1] + cz * up[2]);
      need = Math.max(need, a + u / (th * FILL), a + v / (tv * FILL));
    }
    return need;
  };

  /* height (CSS px) of what covers the top of the view (the formula box). The
     active 2-D plot is laid out again, one frame later, when it changes. */
  Viz.prototype.setTopInset = function (px, rightPx) {
    px = Math.max(0, Math.round(px || 0)); rightPx = Math.max(0, Math.round(rightPx || 0));
    if (px === this._topInset && rightPx === this._topInsetRight) return;
    this._topInset = px; this._topInsetRight = rightPx;       /* the box's lower and right edge, from the view's top-left corner */
    this._relayout = true; this._dirty = true;
  };

  Viz.prototype._applyOrtho2D = function () {
    var oc = this.orthoCamera, b = this.box2D;
    oc.left = b.l; oc.right = b.r; oc.top = b.t; oc.bottom = b.b;
    oc.updateProjectionMatrix();
    this._dirty = true;
  };
  /* explicit data box: used by Quantum / Phase / Fourier (units differ per axis) */
  Viz.prototype.set2DBox = function (l, r, b, t) { this.box2D = { l: l, r: r, b: b, t: t }; this._applyOrtho2D(); };
  /* symmetric, equal-scale box (Minkowski): ±H vertical, aspect-widened horizontally,
     so a 45° light line really looks 45° and the hyperbola calibration is undistorted */
  Viz.prototype.set2DRange = function (H) {
    this.half2D = H;
    var w = this.canvas.clientWidth || 800, h = this.canvas.clientHeight || 600, a = w / Math.max(1, h);
    if (a >= 1) this.set2DBox(-H * a, H * a, -H, H); else this.set2DBox(-H, H, -H / a, H / a);
  };
  Viz.prototype.enter2D = function () { this.is2D = true; this.controls.enabled = false; this.groupRoot.visible = false; this.group2D.visible = true; this._applyOrtho2D(); };
  Viz.prototype.exit2D = function () { this.is2D = false; this.controls.enabled = true; this.groupRoot.visible = true; this.group2D.visible = false; this._render2D = null; clearGroup(this.group2D); };

  /* ---- Domain helpers (axes / box / floor grid) --------------------------- */
  Viz.prototype.setDomain = function (R) {
    var oldR = this.R;
    this.R = R;
    this.domain = { min: [-R, -R, -R], max: [R, R, R] };
    var g = this.groupHelpers;
    clearGroup(g);

    var axisData = [
      { to: [R, 0, 0], hex: 0xff6b6b, label: 'x' },
      { to: [0, R, 0], hex: 0x63e6a0, label: 'y' },
      { to: [0, 0, R], hex: 0x6ba6ff, label: 'z' }
    ];
    for (var i = 0; i < 3; i++) {
      var a = axisData[i];
      var neg = [-a.to[0], -a.to[1], -a.to[2]];
      var lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(
        [neg[0], neg[1], neg[2], a.to[0], a.to[1], a.to[2]]), 3));
      g.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: a.hex, transparent: true, opacity: 0.55 })));
      addArrowTo(g, [0, 0, 0], a.to, a.hex, { headLen: R * 0.06, opacity: 0.95 });
      var sp = makeTextSprite(a.label, a.hex, R * 0.15);   /* sized with the domain, like the arrow heads */
      sp.position.set(a.to[0] * 1.08, a.to[1] * 1.08, a.to[2] * 1.08);
      g.add(sp);
    }

    var tc = this._helperColors;
    addCubeEdges(g, R, null, tc.box, 0.5);              /* domain box */

    var grid = new THREE.GridHelper(2 * R, 12, tc.grid1, tc.grid2);
    grid.rotation.x = Math.PI / 2;   /* lay the floor grid in the x–y plane */
    grid.position.z = -R;            /* floor at z = -R (z is up) */
    if (grid.material) { grid.material.transparent = true; grid.material.opacity = 0.55; }
    g.add(grid);

    if (this.controls) {
      /* the camera follows the domain: the same framing at ±2 and at ±12
         (it used to stay 16 units out, i.e. inside any box larger than ±9) */
      this.controls.minR = R * 0.25;
      this.controls.maxR = R * 40;
      this.controls.home.radius = this.fitRadius();
      if (oldR && oldR !== R) this.controls.rescale(R / oldR);
    }
    if (this._points.length && oldR !== R) this.setCustomPoints(this._points);   /* marker size follows R */
  };

  Viz.prototype.setHelpersVisible = function (v) { this.groupHelpers.visible = v; this._dirty = true; };

  Viz.prototype.setTheme = function (mode) {
    this.theme = mode;
    this._helperColors = THEMES[mode] || THEMES.dark;
    this.scene.background = new THREE.Color(this._helperColors.bg);
    this.setDomain(this.R);     /* rebuild helpers in theme colors */
  };

  Viz.prototype.setAxisScale = function (sx, sy, sz) { this.groupRoot.scale.set(sx, sy, sz); this._dirty = true; };

  Viz.prototype.setPointMarker = function (pos, hex, r) {
    hex = hex == null ? 0xff5cc8 : hex; r = r || this.R * 0.03;
    var g = this.groupMarker, m = g.children[0];
    /* the marker is moved every frame of an animation: move it, don't rebuild it */
    if (pos && m && g.children.length === 1 && m._hex === hex && m._r === r) {
      m.position.set(pos[0], pos[1], pos[2]); this._dirty = true; return;
    }
    clearGroup(g);
    if (pos) { addMarker(g, pos, hex, r); g.children[0]._hex = hex; g.children[0]._r = r; }
  };
  Viz.prototype.clearPointMarker = function () { clearGroup(this.groupMarker); };

  /* high-resolution PNG snapshot of the current view (render-then-read; restores size) */
  Viz.prototype.captureImage = function () {
    var w = this.canvas.clientWidth || 800, h = this.canvas.clientHeight || 600, oldPR = this.renderer.getPixelRatio();
    var scale = Math.max(oldPR, 2200 / Math.max(w, h)); if (scale > 4) scale = 4;
    this.renderer.setPixelRatio(scale);
    this.renderer.setSize(w, h, false);
    if (this.is2D && this._render2D) this._render2D();   /* redraw labels and line widths at the capture resolution */
    this.renderer.render(this.scene, this.is2D ? this.orthoCamera : this.camera);
    var url = this.canvas.toDataURL('image/png');
    this.renderer.setPixelRatio(oldPR);
    this._w = 0;                 /* force resize() to restore the on-screen buffer */
    this.resize();
    return url;
  };

  /* user's custom annotation points: colored spheres + small index labels */
  Viz.prototype.setCustomPoints = function (pts) {
    this._points = pts;
    clearGroup(this.groupPoints);
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], hex = p.color == null ? 0xffd166 : p.color;
      addMarker(this.groupPoints, [p.x, p.y, p.z], hex, this.R * 0.035);
      var sp = makeTextSprite(String(i + 1), hex, this.R * 0.11);
      sp.position.set(p.x + this.R * 0.05, p.y + this.R * 0.05, p.z + this.R * 0.05);
      this.groupPoints.add(sp);
    }
  };

  /* ---- Test bodies (Fields tab): dropped objects that ride the field ----- */
  /* a die-like cube: six distinctly coloured faces make rotation and shear
     visible; matrix is set directly (matrixAutoUpdate=false) so ui.js can
     apply position + orientation R (or the full deformation gradient A). */
  Viz.prototype.addBody = function (size, faceHexes) {
    var mats = [];
    for (var i = 0; i < 6; i++) mats.push(new THREE.MeshLambertMaterial({ color: faceHexes[i % faceHexes.length] }));
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mats);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),
      new THREE.LineBasicMaterial({ color: 0x10141f, transparent: true, opacity: 0.5 })));
    mesh.matrixAutoUpdate = false;
    this.groupBodies.add(mesh);
    this._dirty = true;
    return mesh;
  };
  /* place the body: world matrix = translation(x) · B, B a 3×3 basis (rows) */
  Viz.prototype.setBodyTransform = function (mesh, x, B) {
    mesh.matrix.set(
      B[0][0], B[0][1], B[0][2], x[0],
      B[1][0], B[1][1], B[1][2], x[1],
      B[2][0], B[2][1], B[2][2], x[2],
      0, 0, 0, 1);
    mesh.matrixWorldNeedsUpdate = true;
    this._dirty = true;
  };
  Viz.prototype.setBodyFaded = function (mesh, faded) {
    for (var i = 0; i < mesh.material.length; i++) {
      mesh.material[i].transparent = faded;
      mesh.material[i].opacity = faded ? 0.3 : 1;
    }
    this._dirty = true;
  };
  /* trail (pathline): preallocated line, grown via setDrawRange */
  Viz.prototype.addBodyTrail = function (hex, cap) {
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3));
    geo.setDrawRange(0, 0);
    var line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: ink(hex), transparent: true, opacity: 0.7 }));
    line.frustumCulled = false;                    /* bounds change every frame */
    this.groupBodies.add(line);
    this._dirty = true;
    return line;
  };
  Viz.prototype.updateBodyTrail = function (line, pts) {
    var a = line.geometry.attributes.position.array;
    var n = Math.min(pts.length, Math.floor(a.length / 3));
    for (var i = 0; i < n; i++) { a[3 * i] = pts[i][0]; a[3 * i + 1] = pts[i][1]; a[3 * i + 2] = pts[i][2]; }
    line.geometry.setDrawRange(0, n);
    line.geometry.attributes.position.needsUpdate = true;
    this._dirty = true;
  };
  Viz.prototype.removeBody = function (obj) {      /* dispose incl. edge-line child */
    for (var i = obj.children.length - 1; i >= 0; i--) {
      var c = obj.children[i];
      if (c.geometry) c.geometry.dispose();
      if (c.material) c.material.dispose();
      obj.remove(c);
    }
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach(function (m) { m.dispose(); });
      else obj.material.dispose();
    }
    this.groupBodies.remove(obj);
    this._dirty = true;
  };
  Viz.prototype.clearBodies = function () {
    for (var i = this.groupBodies.children.length - 1; i >= 0; i--) this.removeBody(this.groupBodies.children[i]);
  };
  Viz.prototype.setBodiesVisible = function (v) { this.groupBodies.visible = v; this._dirty = true; };

  /* ---- the spinning top (Rigid tab): a die-faced box with per-axis sizes --- */
  /* build a compound rigid body from axis-aligned primitives, drawn about the
     ROTATION CENTRE ref (each part at pos − ref): that is the COM for a free
     body, or the pivot when the body is pinned.  opts: { Q (principal axes,
     columns, built frame), axisLen, spinAxis (unit vector, built frame) +
     spinLen, showAxes, partColors, comMark (COM relative to ref, drawn as a
     body-fixed dot with an arm), pivotMark (mark ref itself), markR }.
     The group's matrix is set per frame via rigidTransform. */
  Viz.prototype.rigidCompound = function (parts, ref, opts) {
    clearGroup(this.groupRigid);
    opts = opts || {};
    var group = new THREE.Group(), i, p;
    var cols = opts.partColors || [0x8fa3c8, 0xc8a37f, 0x8fc8a8, 0xc88fa3, 0x9a8fc8, 0xc8bf8f];
    for (i = 0; i < parts.length; i++) {
      p = parts[i];
      var geo, mesh;
      var mat = new THREE.MeshLambertMaterial({ color: cols[i % cols.length] });
      if (p.type === 'box') geo = new THREE.BoxGeometry(p.dims[0], p.dims[1], p.dims[2]);
      else if (p.type === 'sphere') geo = new THREE.SphereGeometry(p.dims[0], 24, 16);
      else if (p.type === 'ellipsoid') geo = new THREE.SphereGeometry(1, 24, 16);
      else if (p.type === 'cylinder') geo = new THREE.CylinderGeometry(p.dims[0], p.dims[0], p.dims[1], 24);
      else geo = new THREE.TorusGeometry(p.dims[0], p.dims[1], 12, 36);
      mesh = new THREE.Mesh(geo, mat);
      if (p.type === 'ellipsoid') mesh.scale.set(p.dims[0], p.dims[1], p.dims[2]);
      if (p.type === 'cylinder') {                     /* THREE cylinder axis = y */
        if (p.axis === 'x') mesh.rotation.z = Math.PI / 2;
        else if (p.axis === 'z') mesh.rotation.x = Math.PI / 2;
      }
      if (p.type === 'ring') {                         /* THREE torus axis = z */
        if (p.axis === 'x') mesh.rotation.y = Math.PI / 2;
        else if (p.axis === 'y') mesh.rotation.x = Math.PI / 2;
      }
      mesh.position.set(p.pos[0] - ref[0], p.pos[1] - ref[1], p.pos[2] - ref[2]);
      if (p.type === 'box') mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: 0x10141f, transparent: true, opacity: 0.5 })));
      group.add(mesh);
    }
    /* principal axes e₁/e₂/e₃ (columns of Q) as body-fixed lines through COM */
    var AXCOL = [0x4cc9f0, 0xff8c42, 0xa78bfa], L = opts.axisLen || 2;
    if (opts.showAxes && opts.Q) {
      for (i = 0; i < 3; i++) {
        var d = [opts.Q[0][i], opts.Q[1][i], opts.Q[2][i]];
        var lg = new THREE.BufferGeometry();
        lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(
          [-L * d[0], -L * d[1], -L * d[2], L * d[0], L * d[1], L * d[2]]), 3));
        group.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: AXCOL[i] })));
      }
    }
    /* the chosen spin axis, body-fixed, dashed gold: starts aligned with the
       (solid gold) ω arrow and separates from it as instability develops */
    if (opts.spinAxis) {
      var sL = opts.spinLen || L * 1.25, sa = opts.spinAxis;
      var sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(
        [-sL * sa[0], -sL * sa[1], -sL * sa[2], sL * sa[0], sL * sa[1], sL * sa[2]]), 3));
      var sline = new THREE.Line(sg, new THREE.LineDashedMaterial({ color: ink(0xffd166), dashSize: 0.18, gapSize: 0.12, transparent: true, opacity: 0.9 }));
      sline.computeLineDistances();
      group.add(sline);
    }
    /* the centre of mass, body-fixed, so when the body turns about a pivot it
       is seen to orbit; the thin arm is the lever d = com − ref */
    var mR = opts.markR || 0.09;
    if (opts.comMark) {
      var cm = opts.comMark;
      var cmesh = new THREE.Mesh(new THREE.SphereGeometry(mR, 16, 12),
        new THREE.MeshBasicMaterial({ color: ink(0xf2f5ff) }));
      cmesh.position.set(cm[0], cm[1], cm[2]);
      group.add(cmesh);
      var ag = new THREE.BufferGeometry();
      ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, cm[0], cm[1], cm[2]]), 3));
      group.add(new THREE.Line(ag, new THREE.LineBasicMaterial({ color: ink(0xf2f5ff), transparent: true, opacity: 0.55 })));
    }
    /* the pivot: sits at the group origin, hence fixed in space */
    if (opts.pivotMark) group.add(new THREE.Mesh(new THREE.SphereGeometry(mR * 0.85, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xff5a5a })));
    group.matrixAutoUpdate = false;
    this.groupRigid.add(group);
    this._rigidMesh = group;
    return group;
  };
  /* B = built→space rotation, x = where the rotation centre sits in space */
  Viz.prototype.rigidTransform = function (B, x) { if (this._rigidMesh) this.setBodyTransform(this._rigidMesh, x || [0, 0, 0], B); };
  Viz.prototype.setRigidVisible = function (v) { this.groupRigid.visible = v; this._dirty = true; };

  /* translucent sphere (the Gauss surface in the Charges tab), additive */
  /* lives in the marker group so it can be moved cheaply, without rebuilding the field scene */
  Viz.prototype.addTranslucentSphere = function (center, R, hex, opacity) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20),
      new THREE.MeshLambertMaterial({ color: hex, transparent: true, opacity: opacity == null ? 0.16 : opacity, side: THREE.DoubleSide, depthWrite: false }));
    m.position.set(center[0], center[1], center[2]);
    this.groupMarker.add(m);
    this._dirty = true;
  };

  /* ---- Bloch sphere (Spin tab): wire sphere + state / axis / trail --------- */
  Viz.prototype.renderBloch = function (m) {
    clearGroup(this.groupFunc);
    var g = this.groupFunc, R = this.R * 0.62, i, k;
    var wire = this._helperColors.wire, txt = this._helperColors.text;
    g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24),
      new THREE.MeshLambertMaterial({ color: 0x5b8cff, transparent: true, opacity: 0.07, depthWrite: false })));
    function circle(axis, rad, z0, hex, op) {
      var pts = [];
      for (k = 0; k <= 72; k++) {
        var a = 2 * Math.PI * k / 72, c = rad * Math.cos(a), s = rad * Math.sin(a);
        if (axis === 'z') pts.push([c, s, z0]);
        else if (axis === 'x') pts.push([z0, c, s]);
        else pts.push([c, z0, s]);
      }
      addPolyline(g, pts, hex, op);
    }
    circle('z', R, 0, wire, 0.8);                              /* equator */
    circle('x', R, 0, wire, 0.5); circle('y', R, 0, wire, 0.5);
    for (i = 1; i <= 2; i++) {                                 /* parallels */
      var zz = R * i / 3, rr = Math.sqrt(R * R - zz * zz);
      circle('z', rr, zz, wire, 0.3); circle('z', rr, -zz, wire, 0.3);
    }
    addPolyline(g, [[0, 0, -R * 1.15], [0, 0, R * 1.15]], wire, 0.6);
    var s0 = makeTextSprite('|0⟩', txt, R * 0.26); s0.position.set(0, 0, R * 1.28); g.add(s0);
    var s1 = makeTextSprite('|1⟩', txt, R * 0.26); s1.position.set(0, 0, -R * 1.28); g.add(s1);
    if (m.omega && m.omegaMag > 1e-9) {                        /* precession axis Ω */
      var o = m.omega, on = m.omegaMag;
      addArrowTo(g, [-o[0] / on * R * 1.1, -o[1] / on * R * 1.1, -o[2] / on * R * 1.1],
        [o[0] / on * R * 1.1, o[1] / on * R * 1.1, o[2] / on * R * 1.1], 0x4cc9f0, { headLen: R * 0.09, opacity: 0.85 });
    }
    if (m.trail && m.trail.length > 1) {
      var tp = [];
      for (i = 0; i < m.trail.length; i++) tp.push([m.trail[i][0] * R, m.trail[i][1] * R, m.trail[i][2] * R]);
      addPolyline(g, tp, 0xff5cc8, 0.9);
    }
    addArrowTo(g, [0, 0, 0], [m.r[0] * R, m.r[1] * R, m.r[2] * R], 0xffd166, { headLen: R * 0.1 });
    addMarker(g, [m.r[0] * R, m.r[1] * R, m.r[2] * R], 0xffd166, R * 0.045);
  };

  /* ---- Vector field (batched arrows) ------------------------------------- */
  Viz.prototype.renderVectorField = function (samples, opts) {
    clearGroup(this.groupArrows);
    buildArrows(this.groupArrows, samples, opts);
  };
  Viz.prototype.clearVectorField = function () { clearGroup(this.groupArrows); };

  /* ---- Scalar field (points) --------------------------------------------- */
  Viz.prototype.renderScalarPoints = function (list, opts) {
    clearGroup(this.groupScalar);
    opts = opts || {};
    var n = list.pos.length; if (!n) return;
    var map = opts.map, size = opts.size || 0.25, centerZero = opts.centerZero;
    var min = list.min, max = list.max;
    var maxAbs = Math.max(Math.abs(min), Math.abs(max)) || 1;
    var span = (max > min) ? (max - min) : 1;
    var hideBelow = opts.hideBelow || 0;
    var color = new THREE.Color(), pos = [], col = [];
    for (var i = 0; i < n; i++) {
      var val = list.val[i];
      if (!isFinite(val)) continue;
      if (hideBelow > 0 && Math.abs(val) < hideBelow) continue;
      var tt = centerZero ? (0.5 + 0.5 * val / maxAbs) : (val - min) / span;
      tt = tt < 0 ? 0 : (tt > 1 ? 1 : tt);
      var c = map(tt); color.setRGB(c.r, c.g, c.b);
      var p = list.pos[i];
      pos.push(p[0], p[1], p[2]); col.push(color.r, color.g, color.b);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    var mat = new THREE.PointsMaterial({
      size: size, sizeAttenuation: true, vertexColors: true,
      map: this.disc, transparent: true, alphaTest: 0.5, depthWrite: true
    });
    this.groupScalar.add(new THREE.Points(geo, mat));
  };
  Viz.prototype.clearScalar = function () { clearGroup(this.groupScalar); };

  /* ---- Streamlines -------------------------------------------------------- */
  Viz.prototype.renderStreamlines = function (lines, opts) {
    clearGroup(this.groupStreams);
    opts = opts || {};
    var map = opts.map, min = opts.min, max = opts.max;
    var span = (max > min) ? (max - min) : 1;
    /* every line goes into ONE LineSegments (one draw call, one material),
       instead of one Line object per streamline: hundreds at high density */
    var total = 0, l, i;
    for (l = 0; l < lines.length; l++) if (lines[l].pts.length > 1) total += lines[l].pts.length - 1;
    if (!total) return;
    var P = new Float32Array(6 * total), C = new Float32Array(6 * total), o = 0;
    for (l = 0; l < lines.length; l++) {
      var pts = lines[l].pts, sp = lines[l].speeds, m = pts.length;
      if (m < 2) continue;
      var pr = 0, pg = 0, pb = 0;
      for (i = 0; i < m; i++) {
        var tt = (sp[i] - min) / span; tt = tt < 0 ? 0 : (tt > 1 ? 1 : tt);
        var c = map(tt);
        if (i > 0) {
          var a = pts[i - 1], b = pts[i];
          P[o] = a[0]; P[o + 1] = a[1]; P[o + 2] = a[2]; P[o + 3] = b[0]; P[o + 4] = b[1]; P[o + 5] = b[2];
          C[o] = pr; C[o + 1] = pg; C[o + 2] = pb; C[o + 3] = c.r; C[o + 4] = c.g; C[o + 5] = c.b;
          o += 6;
        }
        pr = c.r; pg = c.g; pb = c.b;
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    var obj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 }));
    obj.frustumCulled = false;
    this.groupStreams.add(obj);
  };
  Viz.prototype.clearStreamlines = function () { clearGroup(this.groupStreams); };

  /* ---- Matrix visualization ---------------------------------------------- */
  /* a matrix with an entry like 1e200 has nothing to draw: its cube lies at
     infinity and Three.js would log NaN bounding spheres for every part */
  function drawable(A) {
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) if (!(Math.abs(A[i][j]) < 1e12)) return false;
    return true;
  }
  Viz.prototype.renderMatrix = function (A, opts) {
    clearGroup(this.groupMatrix);
    if (!drawable(A)) return;
    opts = opts || {};
    var g = this.groupMatrix;
    var La = VF.LinAlg;
    var s = opts.cubeSize || Math.max(1.2, this.R * 0.5);

    if (opts.showCube) {
      addCubeEdges(g, s, null, this._helperColors.wire, 0.55);   /* original cube (faint) */
      addCubeEdges(g, s, A, 0xffb454, 0.95);            /* transformed cube */
    }
    if (opts.showBasis) {
      var cols = [0xff6b6b, 0x63e6a0, 0x6ba6ff];
      for (var j = 0; j < 3; j++) {
        var e = [0, 0, 0]; e[j] = s;
        addArrowTo(g, [0, 0, 0], e, cols[j], { headLen: s * 0.12, opacity: 0.35 });   /* e_j */
        var Ae = La.matVec(A, e);
        addArrowTo(g, [0, 0, 0], Ae, cols[j], { headLen: s * 0.14, opacity: 1.0 });   /* A·e_j (= column j) */
      }
    }
    if (opts.showEig) {
      var e2 = La.eig(A);
      for (var k = 0; k < e2.values.length; k++) {
        var v = e2.vectors[k];
        if (!v) continue;
        var lam = e2.values[k].re;
        var hex = lam >= 0 ? 0xffd166 : 0x4cc9f0;
        var L = s * 1.15;
        addArrowTo(g, [0, 0, 0], [v[0] * L, v[1] * L, v[2] * L], hex, { headLen: s * 0.13 });
        addArrowTo(g, [0, 0, 0], [-v[0] * L, -v[1] * L, -v[2] * L], hex, { headLen: s * 0.13, opacity: 0.5 });
      }
    }
    if (opts.showField && opts.fieldSamples) {
      buildArrows(g, opts.fieldSamples, opts.fieldOpts);
    }
  };

  /* animated one-parameter flow  x(tt) = exp(tt·A)·x0 */
  Viz.prototype.renderMatrixFlow = function (A, tt, opts) {
    clearGroup(this.groupFlow);
    if (!drawable(A)) return;
    opts = opts || {};
    var La = VF.LinAlg;
    var seeds = opts.seeds || defaultSeeds(Math.max(1.2, this.R * 0.45));
    var steps = opts.steps || 26;
    var map = opts.map || VF.Colormaps.get('turbo');
    if (tt <= 1e-4) tt = 1e-4;
    var ds = tt / steps;
    var E = La.expm(La.scale(A, ds));
    var Ms = [La.ident()];
    for (var s = 1; s <= steps; s++) Ms.push(La.mul(Ms[s - 1], E));   /* Ms[k] = exp(k·ds·A) */

    var color = new THREE.Color();
    var curP = [], curC = [];
    for (var q = 0; q < seeds.length; q++) {
      var seed = seeds[q];
      var P = new Float32Array(3 * (steps + 1)), C = new Float32Array(3 * (steps + 1));
      for (var kk = 0; kk <= steps; kk++) {
        var pt = La.matVec(Ms[kk], seed);
        P[3 * kk] = pt[0]; P[3 * kk + 1] = pt[1]; P[3 * kk + 2] = pt[2];
        var c = map(kk / steps); color.setRGB(c.r, c.g, c.b);
        C[3 * kk] = color.r; C[3 * kk + 1] = color.g; C[3 * kk + 2] = color.b;
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
      this.groupFlow.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 })));
      var last = La.matVec(Ms[steps], seed);
      curP.push(last[0], last[1], last[2]); curC.push(1, 1, 1);
    }
    var pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(curP), 3));
    pg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(curC), 3));
    this.groupFlow.add(new THREE.Points(pg, new THREE.PointsMaterial({
      size: this.R * 0.06, sizeAttenuation: true, vertexColors: true, map: this.disc,
      transparent: true, alphaTest: 0.4, depthWrite: true
    })));
  };
  Viz.prototype.clearMatrix = function () { clearGroup(this.groupMatrix); clearGroup(this.groupFlow); };
  Viz.prototype.clearFlow = function () { clearGroup(this.groupFlow); };

  /* ---- Function graphs (Functions tab) ----------------------------------- */
  Viz.prototype.clearFunc = function () { clearGroup(this.groupFunc); };

  /* 1-D curve  y = f(x): points are pre-scaled [x, 0, value]. Additive (caller clears once). */
  Viz.prototype.renderFunctionCurve = function (c, opts) {
    opts = opts || {};
    var g = this.groupFunc;
    if (c.main && c.main.length) addPolyline(g, c.main, opts.color || 0x6ba6ff, 1.0);
    if (c.taylor) addPolyline(g, c.taylor, opts.taylorColor || 0xffb454, 0.95);
    if (c.marker) addMarker(g, c.marker, opts.markerColor || 0xffffff, this.R * 0.03);
  };

  /* 2-D surface  z = f(x,y). Additive. opts.solidColor → semi-transparent solid (extra functions).
     s.skipCells (per-cell flags) + s.soup (clipped boundary triangles) give smooth region edges. */
  Viz.prototype.renderFunctionSurface = function (s, opts) {
    opts = opts || {};
    var g = this.groupFunc, map = opts.map || VF.Colormaps.get('viridis');
    if (opts.solidColor != null) addSurfaceMesh(g, s.pos, null, s.res, null, 0, 0, true, opts.solidColor, s.skipCells);
    else addSurfaceMesh(g, s.pos, s.val, s.res, map, s.min, s.max, false, 0, s.skipCells);
    if (s.soup && s.soup.pos.length)
      addTriSoup(g, s.soup.pos, s.soup.val, map, s.min, s.max, opts.solidColor != null, opts.solidColor || 0);
    if (s.taylorPos) addSurfaceMesh(g, s.taylorPos, null, s.res, null, 0, 0, true, opts.taylorColor || 0xffb454, s.skipCells);
    if (s.taylorSoup && s.taylorSoup.pos.length)
      addTriSoup(g, s.taylorSoup.pos, s.taylorSoup.val, null, 0, 0, true, opts.taylorColor || 0xffb454);
    if (s.marker) addMarker(g, s.marker, opts.markerColor || 0xffffff, this.R * 0.03);
    if (s.grad) addArrowTo(g, s.grad.from, s.grad.to, opts.gradColor || 0xff5cc8, { headLen: this.R * 0.05 });
  };

  /* vector function F: field arrows + the Jacobian's local action (deformed cube) at P */
  Viz.prototype.renderFuncVector = function (v, opts) {
    clearGroup(this.groupFunc);
    opts = opts || {};
    var g = this.groupFunc;
    if (v.samples) buildArrows(g, v.samples, v.fieldOpts || {});
    if (v.jac && v.point) {
      var s = v.cubeSize || Math.max(0.8, this.R * 0.28);
      addCubeEdgesAt(g, s, null, v.point, this._helperColors.wire, 0.55);   /* reference cube at P */
      addCubeEdgesAt(g, s, v.jac, v.point, 0xffb454, 0.95);   /* J·(cube): local linear image */
    }
    if (v.point) addMarker(g, v.point, opts.markerColor || 0xffffff, this.R * 0.028);
  };

  /* parametric curve r(t), colored by tangential work F·T; moving point + velocity arrow */
  Viz.prototype.renderFuncCurve = function (c, opts) {
    clearGroup(this.groupFunc);
    opts = opts || {};
    var g = this.groupFunc;
    if (c.fieldSamples) buildArrows(g, c.fieldSamples, c.fieldOpts || {});
    if (c.pts && c.pts.length > 1) {
      if (c.colors) addColoredPath(g, c.pts, c.colors);
      else addPolyline(g, c.pts, opts.color || 0x6ba6ff, 1);
    }
    if (c.marker) addMarker(g, c.marker, opts.markerColor || 0xffe066, this.R * 0.035);
    if (c.velocity) addArrowTo(g, c.velocity.from, c.velocity.to, opts.velColor || 0x4cc9f0, { headLen: this.R * 0.05 });
  };

  /* ---- Manifolds ---------------------------------------------------------- */
  /* parametric surface: curvature-coloured mesh + tangent plane + normal */
  Viz.prototype.renderManifoldSurface = function (s, opts) {
    clearGroup(this.groupFunc);
    opts = opts || {};
    var g = this.groupFunc, R = this.R;
    if (opts.showSurface !== false) addSurfaceMesh(g, s.pos, s.K, s.res, opts.map || VF.Colormaps.get('coolwarm'), opts.cmin, opts.cmax, false, 0);
    var loc = s.local;
    if (loc && loc.phi) {
      if (opts.showTangent) addTangentPlane(g, loc.phi, loc.n, R * 0.7, opts.tangentColor || 0xffb454);
      if (opts.showNormal) addArrowTo(g, loc.phi, [loc.phi[0] + loc.n[0] * R * 0.5, loc.phi[1] + loc.n[1] * R * 0.5, loc.phi[2] + loc.n[2] * R * 0.5], 0x4cc9f0, { headLen: R * 0.06 });
      addMarker(g, loc.phi, 0xffe066, R * 0.03);
    }
  };

  /* implicit surface (marching-tetrahedra soup) + ∇g normals + critical points */
  Viz.prototype.renderImplicitSurface = function (m, opts) {
    clearGroup(this.groupFunc);
    opts = opts || {};
    var g = this.groupFunc, R = this.R, pos = m.pos, nor = m.nor, n = pos.length, i;
    if (n >= 3 && opts.showSurface !== false) {
      var P = new Float32Array(n * 3), N = new Float32Array(n * 3);
      for (i = 0; i < n; i++) { P[3 * i] = pos[i][0]; P[3 * i + 1] = pos[i][1]; P[3 * i + 2] = pos[i][2]; N[3 * i] = nor[i][0]; N[3 * i + 1] = nor[i][1]; N[3 * i + 2] = nor[i][2]; }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: opts.color || 0x5b8cff, side: THREE.DoubleSide })));
    }
    if (opts.showNormals) {
      var step = Math.max(3, Math.floor(n / 240)) * 3;   /* sparse: one per ~80 triangles */
      for (i = 0; i < n; i += step) addArrowTo(g, pos[i], [pos[i][0] + nor[i][0] * R * 0.16, pos[i][1] + nor[i][1] * R * 0.16, pos[i][2] + nor[i][2] * R * 0.16], 0x4cc9f0, { headLen: R * 0.03, opacity: 0.9 });
    }
    if (opts.critical) for (i = 0; i < opts.critical.length; i++) addMarker(g, opts.critical[i], 0xff5cc8, R * 0.045);
    /* tangent plane at the footpoint Q on g = c (T_Q M = ker dg = ∇g⊥) */
    var tp = opts.tangent;
    if (tp && tp.p) {
      if (opts.showTangent) addTangentPlane(g, tp.p, tp.n, R * 0.7, 0xffb454);
      if (opts.showNormal) addArrowTo(g, tp.p, [tp.p[0] + tp.n[0] * R * 0.5, tp.p[1] + tp.n[1] * R * 0.5, tp.p[2] + tp.n[2] * R * 0.5], 0x4cc9f0, { headLen: R * 0.06 });
      addMarker(g, tp.p, 0x63e6a0, R * 0.032);
    }
  };

  /* constraint surface {g = c} in the 3-D functions view: marching-tets soup
     with ∇g normals, coloured by the values of f (volume colormap & range) */
  Viz.prototype.renderConstraintSurface = function (m, opts) {
    opts = opts || {};                                 /* additive by design (drawn in a loop), no clearGroup here */
    var g = this.groupFunc, pos = m.pos, nor = m.nor, val = m.val, n = pos.length;
    if (n < 3) return;
    this._dirty = true;
    var map = opts.map || VF.Colormaps.get('viridis'), span = (m.max > m.min) ? (m.max - m.min) : 1, color = new THREE.Color();
    var P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      P[3 * i] = pos[i][0]; P[3 * i + 1] = pos[i][1]; P[3 * i + 2] = pos[i][2];
      N[3 * i] = nor[i][0]; N[3 * i + 1] = nor[i][1]; N[3 * i + 2] = nor[i][2];
      var tt = (val[i] - m.min) / span; tt = tt < 0 ? 0 : (tt > 1 ? 1 : tt);
      var c = map(tt); color.setRGB(c.r, c.g, c.b);
      C[3 * i] = color.r; C[3 * i + 1] = color.g; C[3 * i + 2] = color.b;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  };

  /* curve + Frenet frame T (red), N (green), B (blue) */
  Viz.prototype.renderManifoldCurve = function (c, opts) {
    clearGroup(this.groupFunc);
    opts = opts || {};
    var g = this.groupFunc, R = this.R, s = R * 0.35;
    if (c.pts && c.pts.length > 1) addPolyline(g, c.pts, opts.color || this._helperColors.axis, 1);
    var fr = c.frame;
    if (fr && fr.p) {
      addArrowTo(g, fr.p, [fr.p[0] + fr.T[0] * s, fr.p[1] + fr.T[1] * s, fr.p[2] + fr.T[2] * s], 0xff6b6b, { headLen: R * 0.05 });
      addArrowTo(g, fr.p, [fr.p[0] + fr.N[0] * s, fr.p[1] + fr.N[1] * s, fr.p[2] + fr.N[2] * s], 0x63e6a0, { headLen: R * 0.05 });
      addArrowTo(g, fr.p, [fr.p[0] + fr.B[0] * s, fr.p[1] + fr.B[1] * s, fr.p[2] + fr.B[2] * s], 0x6ba6ff, { headLen: R * 0.05 });
      addMarker(g, fr.p, 0xffe066, R * 0.03);
    }
  };
  /* ---- flat 2-D drawing (Minkowski, Quantum, Phase, Fourier, …) -------------
     The 2-D labs redraw their whole picture every animation frame, so the
     drawing is batched: all hairlines of a picture go into ONE LineSegments and
     all filled shapes into ONE Mesh per layer, with colour and opacity per
     vertex. (It used to be one geometry + one material per line, arrow and dot:
     hundreds of allocations and draw calls a frame.)

     Curves are ribbons with a real width in pixels, since WebGL lines are
     capped at 1 px; scaffolding (grid, ticks, axes) stays a hairline, so the
     data is what stands out. Layers are painted in order with the depth test
     off, so nothing z-fights. Sizes are in CSS pixels, converted with `wpp`
     (world units per pixel; the 2-D box is isotropic). */
  var CIRC = (function () { var a = [], n = 20, i; for (i = 0; i <= n; i++) a.push([Math.cos(2 * Math.PI * i / n), Math.sin(2 * Math.PI * i / n)]); return a; })();
  function Layer() { this.lp = []; this.lc = []; this.tp = []; this.tc = []; this.chunks = []; this.chunkLen = 0; }
  function Draw2D(viz, group) {
    var b = viz.box2D, ch = viz.canvas.clientHeight || 600;
    this.viz = viz; this.g = group; this.layers = [];
    this.planes = null; this.clipFrom = 99;        /* clip(): layers >= clipFrom are cut to a rectangle */
    this.wpp = (b.t - b.b) / Math.max(1, ch);
    this.dpr = viz.renderer.getPixelRatio();
  }
  Draw2D.prototype.layer = function (z) { return this.layers[z] || (this.layers[z] = new Layer()); };
  function rgbOf(hex) { hex = ink(hex); return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; }
  /* a hairline segment */
  Draw2D.prototype.seg = function (z, x0, y0, x1, y1, hex, op) {
    if (!isFinite(x0 + y0 + x1 + y1)) return;
    var L = this.layer(z), c = rgbOf(hex), a = op == null ? 1 : op;
    L.lp.push(x0, y0, 0, x1, y1, 0); L.lc.push(c[0], c[1], c[2], a, c[0], c[1], c[2], a);
  };
  /* a hairline polyline (breaks at non-finite points) */
  Draw2D.prototype.hair = function (z, pts, hex, op) {
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i - 1], q = pts[i];
      if (p && q) this.seg(z, p[0], p[1], q[0], q[1], hex, op);
    }
  };
  Draw2D.prototype.tri = function (z, x0, y0, x1, y1, x2, y2, hex, op) {
    var L = this.layer(z), c = rgbOf(hex), a = op == null ? 1 : op;
    L.tp.push(x0, y0, 0, x1, y1, 0, x2, y2, 0);
    L.tc.push(c[0], c[1], c[2], a, c[0], c[1], c[2], a, c[0], c[1], c[2], a);
  };
  /* a polyline `px` pixels wide, mitred at the joints; breaks at non-finite points */
  Draw2D.prototype.ribbon = function (z, pts, hex, op, px) {
    this.addChunk(z, this.ribbonChunk(pts, 1, 0, 1, 0, hex, op, px));
  };
  /* The ribbon as two ready-made vertex arrays (position ×3, colour ×4, six
     vertices a segment), for points mapped by X = sx·x + ox, Y = sy·y + oy.
     Curves are by far the largest part of a 2-D picture (tens of thousands of
     points in phase space), so this writes typed arrays directly: no array per
     point, no second copy. A caller may keep the result and hand it to
     addChunk() again while the curve and the mapping stay the same. */
  Draw2D.prototype.ribbonChunk = function (pts, sx, ox, sy, oy, hex, op, px) {
    var c = rgbOf(hex), a = op == null ? 1 : op, hw = (px || 1.75) * 0.5 * this.wpp;
    var n = pts.length, i, segs = 0, run = 0, q;
    for (i = 0; i < n; i++) {
      q = pts[i];
      if (q && isFinite(q[0]) && isFinite(q[1])) { if (run > 0) segs++; run++; } else run = 0;
    }
    var P = new Float32Array(segs * 18), Cc = new Float32Array(segs * 24), o = 0;
    if (!segs) return { p: P, c: Cc };
    for (i = 0; i < Cc.length; i += 4) { Cc[i] = c[0]; Cc[i + 1] = c[1]; Cc[i + 2] = c[2]; Cc[i + 3] = a; }
    i = 0;
    while (i < n) {
      while (i < n && !((q = pts[i]) && isFinite(q[0]) && isFinite(q[1]))) i++;
      var s = i;
      while (i < n && (q = pts[i]) && isFinite(q[0]) && isFinite(q[1])) i++;
      if (i - s < 2) continue;                                   /* a lone point draws nothing */
      var lx = 0, ly = 0, rx = 0, ry = 0, have = false, pnx = 0, pny = 0, k;
      var x0 = 0, y0 = 0, x1 = pts[s][0] * sx + ox, y1 = pts[s][1] * sy + oy, x2 = 0, y2 = 0;   /* previous, this, next */
      for (k = s; k < i; k++) {
        var nx = 0, ny = 0, ax = 0, ay = 0, bx = 0, by = 0, la = 0, lb = 0;
        if (k > s) { ax = x1 - x0; ay = y1 - y0; la = Math.sqrt(ax * ax + ay * ay); }
        if (k < i - 1) { x2 = pts[k + 1][0] * sx + ox; y2 = pts[k + 1][1] * sy + oy; bx = x2 - x1; by = y2 - y1; lb = Math.sqrt(bx * bx + by * by); }
        if (la > 0) { ax /= la; ay /= la; }
        if (lb > 0) { bx /= lb; by /= lb; }
        if (la > 0 && lb > 0) {
          /* mitre: the offset direction bisects the two segment normals */
          nx = -(ay + by); ny = ax + bx;
          var nl = Math.sqrt(nx * nx + ny * ny);
          if (nl < 1e-6) { nx = -ay; ny = ax; } else {
            nx /= nl; ny /= nl;
            var m = 1 / Math.max(0.35, nx * -ay + ny * ax);      /* limit the spike at sharp corners */
            nx *= m; ny *= m;
          }
        } else if (la > 0) { nx = -ay; ny = ax; }
        else if (lb > 0) { nx = -by; ny = bx; }
        else { nx = pnx; ny = pny; }                             /* repeated point: keep the last direction */
        pnx = nx; pny = ny;
        var Lx = x1 + nx * hw, Ly = y1 + ny * hw, Rx = x1 - nx * hw, Ry = y1 - ny * hw;
        if (have) {
          P[o] = lx; P[o + 1] = ly; P[o + 3] = rx; P[o + 4] = ry; P[o + 6] = Lx; P[o + 7] = Ly;
          P[o + 9] = rx; P[o + 10] = ry; P[o + 12] = Rx; P[o + 13] = Ry; P[o + 15] = Lx; P[o + 16] = Ly;
          o += 18;
        }
        lx = Lx; ly = Ly; rx = Rx; ry = Ry; have = true;
        x0 = x1; y0 = y1; x1 = x2; y1 = y2;
      }
    }
    return { p: P, c: Cc };
  };
  Draw2D.prototype.addChunk = function (z, ch) {
    if (!ch || !ch.p.length) return;
    var L = this.layer(z);
    L.chunks.push(ch); L.chunkLen += ch.p.length / 3;
  };
  /* a filled dot of radius `px` pixels */
  Draw2D.prototype.dot = function (z, x, y, px, hex, op) {
    if (!isFinite(x + y)) return;
    var r = px * this.wpp, i;
    for (i = 0; i < CIRC.length - 1; i++)
      this.tri(z, x, y, x + CIRC[i][0] * r, y + CIRC[i][1] * r, x + CIRC[i + 1][0] * r, y + CIRC[i + 1][1] * r, hex, op);
  };
  /* an arrow: a shaft `px` wide and a flat head `headPx` long */
  Draw2D.prototype.arrow = function (z, x0, y0, x1, y1, hex, op, px, headPx) {
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy);
    if (!(len > 1e-12) || !isFinite(len)) return;
    var ux = dx / len, uy = dy / len, h = Math.min((headPx || 7) * this.wpp, len * 0.6), w = h * 0.42;
    var bx = x1 - ux * h, by = y1 - uy * h;
    this.ribbon(z, [[x0, y0], [bx + ux * h * 0.2, by + uy * h * 0.2]], hex, op, px || 1.2);
    this.tri(z, x1, y1, bx - uy * w, by + ux * w, bx + uy * w, by - ux * w, hex, op);
  };
  /* text. size/weight in CSS px; align 'left' | 'center' | 'right' about x.
     Snapped to the device-pixel grid, so it is as sharp as the HTML around it. */
  Draw2D.prototype.text = function (str, x, y, hex, size, align, weight) {
    if (!isFinite(x + y)) return 0;
    var b = this.viz.box2D, wpp = this.wpp, dpr = this.dpr;
    var T = labelTexture(String(str), hex, size || 12, weight || '500', dpr), w = T.w * wpp, h = T.h * wpp;
    var left = align === 'left' ? x : align === 'right' ? x - w : x - w / 2, top = y + h / 2, q = wpp / dpr;
    left = b.l + Math.round((left - b.l) / q) * q; top = b.t - Math.round((b.t - top) / q) * q;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.tex, transparent: true, depthTest: false }));
    sp.scale.set(w, h, 1);
    sp.position.set(left + w / 2, top - h / 2, 0);
    sp.renderOrder = 100;
    this.g.add(sp);
    return w;
  };
  Draw2D.prototype.textWidth = function (str, size, weight) { return labelWidth(String(str), size || 12, weight || '500') * this.wpp; };
  /* cut layers fromZ..toZ to the rectangle [l, r] × [b, t] (the plot area) */
  Draw2D.prototype.clip = function (l, r, b, t, fromZ, toZ) {
    this.planes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -l), new THREE.Plane(new THREE.Vector3(-1, 0, 0), r),
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -b), new THREE.Plane(new THREE.Vector3(0, -1, 0), t)];
    this.clipFrom = fromZ; this.clipTo = toZ;
  };
  /* build the batched objects (call once, after everything is drawn) */
  Draw2D.prototype.flush = function () {
    touch();
    for (var z = 0; z < this.layers.length; z++) {
      var L = this.layers[z]; if (!L) continue;
      var geo, obj, cut = (this.planes && z >= this.clipFrom && z <= this.clipTo) ? this.planes : null;
      if (L.lp.length) {
        geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(L.lp), 3));
        geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(L.lc), 4));
        obj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthTest: false }));
        if (cut) obj.material.clippingPlanes = cut;
        obj.renderOrder = 2 * z; obj.frustumCulled = false;
        this.g.add(obj);
      }
      if (L.tp.length || L.chunkLen) {
        var nv = L.tp.length / 3 + L.chunkLen, tpos = new Float32Array(nv * 3), tcol = new Float32Array(nv * 4), at = 0, ci;
        /* ribbons first, loose triangles (arrow heads, dots) on top, as they were pushed */
        for (ci = 0; ci < L.chunks.length; ci++) { tpos.set(L.chunks[ci].p, at * 3); tcol.set(L.chunks[ci].c, at * 4); at += L.chunks[ci].p.length / 3; }
        tpos.set(L.tp, at * 3); tcol.set(L.tc, at * 4);
        geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(tpos, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(tcol, 4));
        obj = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, side: THREE.DoubleSide }));
        if (cut) obj.material.clippingPlanes = cut;
        obj.renderOrder = 2 * z + 1; obj.frustumCulled = false;
        this.g.add(obj);
      }
    }
  };

  /* ---- Minkowski (spacetime) diagram ----------------------------------------
     Input is a plain geometry model from VF.Mink.buildModel (arrays of [x, ct]).
     x → world-x (horizontal), ct → world-y (vertical), at true scale: no
     margins, so 45° is 45°. */
  Viz.prototype.renderMinkowski = function (m) {
    var g = this.group2D, H = this.half2D, tc = this._helperColors;
    clearGroup(g);
    var lightTheme = this.theme === 'light';
    var C = { axis: tc.axis, grid: tc.grid, hyper: tc.faint, simul: lightTheme ? 0xa56fc9 : 0x9b7fc0, tick: tc.tick, text: tc.text };
    var LIGHT = lightTheme ? 0xc97d0a : 0xf5a524, PRIMED = lightTheme ? 0x0e86a8 : 0x4cc9f0, CONE_F = 0x4cc9f0, CONE_P = 0xff6b6b;
    var D = new Draw2D(this, g), px = D.wpp;
    var Z = { cone: 0, grid: 1, hyper: 2, simul: 3, axis: 4, light: 5, primed: 6, world: 7, path: 8, event: 9 };
    var tickLen = 4 * px, headPx = 9;

    function endAlong(s, dir) { return (s[0][0] * dir[0] + s[0][1] * dir[1]) >= (s[1][0] * dir[0] + s[1][1] * dir[1]) ? s[0] : s[1]; }
    function startAlong(s, dir) { var e = endAlong(s, dir); return e === s[0] ? s[1] : s[0]; }
    function axisArrow(z, s, dir, hex, w) {                    /* full line + a head at the +end */
      if (!s) return;
      var e = endAlong(s, dir), o = startAlong(s, dir);
      D.arrow(z, o[0], o[1], e[0], e[1], hex, 1, w, headPx);
    }
    /* The diagram fills the view at true scale, so an axis can end under the
       formula box (top left): a label that would hide there moves just below it. */
    var box = this.box2D, insetH = this._topInset || 0, insetR = this._topInsetRight || 0;
    function label(text, at, hex, dx, dy, size) {
      var X = at[0] + (dx || 0) * px, Y = at[1] + (dy || 0) * px;
      if (insetH && box && (X - box.l) / px < insetR + 16 && (box.t - Y) / px < insetH + 12) Y = box.t - (insetH + 14) * px;
      D.text(text, X, Y, hex, size || 14, 'center', '600');
    }

    /* causal shading (behind everything) */
    if (m.cone) {
      var cf = m.cone.future, cp = m.cone.past;
      D.tri(Z.cone, cf[0][0], cf[0][1], cf[1][0], cf[1][1], cf[2][0], cf[2][1], CONE_F, lightTheme ? 0.10 : 0.12);
      D.tri(Z.cone, cp[0][0], cp[0][1], cp[1][0], cp[1][1], cp[2][0], cp[2][1], CONE_P, lightTheme ? 0.09 : 0.11);
    }

    var i;
    for (i = 0; i < m.grid.length; i++) if (m.grid[i]) D.hair(Z.grid, m.grid[i], C.grid, 1);
    for (i = 0; i < m.hyper.length; i++) D.hair(Z.hyper, m.hyper[i], C.hyper, 0.85);
    for (i = 0; i < m.simul.length; i++) if (m.simul[i]) D.hair(Z.simul, m.simul[i], C.simul, 0.75);

    /* lab axes + integer ticks */
    axisArrow(Z.axis, m.lab.x, [1, 0], C.axis, 1.2);
    axisArrow(Z.axis, m.lab.ct, [0, 1], C.axis, 1.2);
    for (i = 0; i < m.lab.ticks.length; i++) {
      var tk = m.lab.ticks[i];
      if (tk.x === 0) D.seg(Z.axis, -tickLen, tk.ct, tickLen, tk.ct, C.tick, 0.9);
      else D.seg(Z.axis, tk.x, -tickLen, tk.x, tickLen, C.tick, 0.9);
    }
    if (m.lab.x) label('x', endAlong(m.lab.x, [1, 0]), C.text, -16, -14);
    if (m.lab.ct) label('ct', endAlong(m.lab.ct, [0, 1]), C.text, 18, -12);

    /* light lines (invariant 45°) */
    for (i = 0; i < m.light.length; i++) if (m.light[i]) D.ribbon(Z.light, m.light[i], LIGHT, 0.95, 1.5);

    /* primed (moving-frame) axes + unit ticks + labels */
    if (m.primed) {
      var dct = [m.sinh, m.gamma], dx = [m.gamma, m.sinh];   /* ct′ ∝ (sinhφ,coshφ)=(sinh,γ); x′ ∝ (coshφ,sinhφ)=(γ,sinh) */
      axisArrow(Z.primed, m.primed.ct, dct, PRIMED, 1.6);
      axisArrow(Z.primed, m.primed.x, dx, PRIMED, 1.6);
      for (i = 0; i < m.primedTicks.length; i++) { var p = m.primedTicks[i].p; D.dot(Z.primed, p[0], p[1], 3, PRIMED, 1); }
      if (m.primed.ct) label("ct'", endAlong(m.primed.ct, dct), PRIMED, 20, -12);
      if (m.primed.x) label("x'", endAlong(m.primed.x, dx), PRIMED, -10, -16);
    }

    /* worldlines */
    for (i = 0; i < m.worldlines.length; i++) {
      var w = m.worldlines[i], hex = w.color == null ? 0x63e6a0 : w.color;
      if (!w.seg) continue;
      D.ribbon(Z.world, w.seg, hex, 0.97, 2);
      if (w.label) { var we = endAlong(w.seg, w.dir); label(w.label, we, hex, 12, -12, 12); }
    }

    /* piecewise paths (e.g. the twin's route) */
    for (i = 0; i < m.paths.length; i++) {
      var pa = m.paths[i], phex = pa.color == null ? 0xffd166 : pa.color;
      D.ribbon(Z.path, pa.pts, phex, 0.97, 2);
      for (var j = 0; j < pa.pts.length; j++) D.dot(Z.path, pa.pts[j][0], pa.pts[j][1], 3.5, phex, 1);
      if (pa.label && pa.pts.length) label(pa.label, pa.pts[Math.floor(pa.pts.length / 2)], phex, 16, 0, 12);
    }

    /* events */
    for (i = 0; i < m.events.length; i++) {
      var e = m.events[i], ehex = e.color == null ? 0xff5cc8 : e.color;
      D.dot(Z.event, e.x, e.ct, 5, ehex, 1);
      if (e.label) label(e.label, [e.x, e.ct], ehex, 16, 14, 12);
    }
    D.flush();
  };

  /* ---- generic 2-D plotter (Quantum / Phase space / Fourier / …) ------------
     Takes a model in DATA coordinates and lays it out in the view box with
     margins in pixels. One renderer for every flat lab. Model fields:
       xr,yr        [min,max] data ranges                     (required)
       xlabel,ylabel                                           axis names
       curves  [{pts:[[x,y]…], color, op, w}]                  polylines (break on NaN), w = width in px
       arrows  [{x0,y0,x1,y1,color,op}]                        direction-field arrows
       hlines  [{y,color,op,x0,x1,label,labelX}]               horizontal reference lines
       markers [{x,y,color,r,label}]                           dots (+ optional labels)
       dots    [{pts, color, size}]                            point clouds (Poincaré sections)
       image   {canvas, x0, x1, y0, y1}                        a raster under everything (domain colouring)
       equal   true                                            one unit is the same length on both axes
                                                               (orbits, trajectories, the complex plane): the
                                                               ranges are widened to fill the plot area
     Curves are clipped to the plot area. Colours default to the theme. */
  Viz.prototype.render2D = function (model) {
    var g = this.group2D;
    clearGroup(g);
    var C = this._helperColors, b = this.box2D;
    var D = new Draw2D(this, g), px = D.wpp;
    var cw = (b.r - b.l) / px, chh = (b.t - b.b) / px;            /* view size in CSS px */
    var Zc = { grid: 0, axis: 1, ref: 2, curve: 3, over: 4 };
    var xr = model.xr, yr = model.yr;
    var xmin = xr[0], xmax = xr[1], ymin = yr[0], ymax = yr[1];

    /* margins: room for the tick labels on the left, the formula box (and the
       y-axis name under it) on top, the stats line at the bottom and the
       x-axis name on the right */
    var xlW = model.xlabel ? D.textWidth(model.xlabel, 12.5, '600') / px : 0;
    var mL = Math.min(60, cw * 0.16), mR = Math.min(Math.max(26, xlW + 30), cw * 0.2);
    var mB = Math.min(68, chh * 0.2), mT = Math.min((this._topInset || 20) + 26, chh * 0.3);
    var Xl = b.l + mL * px, Xr = b.r - mR * px, Yb = b.b + mB * px, Yt = b.t - mT * px;
    var sx = (Xr - Xl) / ((xmax - xmin) || 1), sy = (Yt - Yb) / ((ymax - ymin) || 1);
    if (model.equal) {
      /* a circle must look like a circle: use the smaller scale for both axes
         and show more of the other one */
      var se = Math.min(sx, sy), cxm = (xmin + xmax) / 2, cym = (ymin + ymax) / 2;
      xmin = cxm - (Xr - Xl) / (2 * se); xmax = cxm + (Xr - Xl) / (2 * se);
      ymin = cym - (Yt - Yb) / (2 * se); ymax = cym + (Yt - Yb) / (2 * se);
      sx = sy = se;
    }
    function X(x) { return Xl + (x - xmin) * sx; }
    function Y(y) { return Yb + (y - ymin) * sy; }
    var i;
    D.clip(Xl, Xr, Yb, Yt, Zc.ref, Zc.curve);

    /* raster layer (domain colouring): a canvas texture stretched over its data box */
    if (model.image) {
      var imt = new THREE.CanvasTexture(model.image.canvas);
      imt.needsUpdate = true;
      var iw = (model.image.x1 - model.image.x0) * sx, ih = (model.image.y1 - model.image.y0) * sy;
      var imesh = new THREE.Mesh(new THREE.PlaneGeometry(iw, ih), new THREE.MeshBasicMaterial({ map: imt, depthTest: false }));
      imesh.position.set((X(model.image.x0) + X(model.image.x1)) / 2, (Y(model.image.y0) + Y(model.image.y1)) / 2, 0);
      imesh.renderOrder = -2;
      g.add(imesh);
    }
    /* dots. A few hundred (the terms of a sequence) are drawn as exact discs;
       thousands (a Poincaré section) as one cheap Points cloud. `size` is the
       diameter in pixels. */
    if (model.dots) for (i = 0; i < model.dots.length; i++) {
      var dset = model.dots[i], dpts = dset.pts, dhex = dset.color == null ? 0xffd166 : dset.color, dsz = dset.size || 3.5, dq;
      if (dpts.length <= 400) {
        for (dq = 0; dq < dpts.length; dq++) D.dot(Zc.curve, X(dpts[dq][0]), Y(dpts[dq][1]), dsz * 0.5 + 0.5, dhex, 1);
        continue;
      }
      var DP = new Float32Array(dpts.length * 3);
      for (dq = 0; dq < dpts.length; dq++) { DP[3 * dq] = X(dpts[dq][0]); DP[3 * dq + 1] = Y(dpts[dq][1]); DP[3 * dq + 2] = 0; }
      var dgeo = new THREE.BufferGeometry();
      dgeo.setAttribute('position', new THREE.BufferAttribute(DP, 3));
      var dobj = new THREE.Points(dgeo, new THREE.PointsMaterial({
        color: ink(dhex), size: dsz + 1, sizeAttenuation: false,
        map: this.disc, transparent: true, alphaTest: 0.4, depthTest: false
      }));
      dobj.material.clippingPlanes = D.planes;
      dobj.renderOrder = 2 * Zc.curve; dobj.frustumCulled = false;
      g.add(dobj);
    }

    /* grid + ticks along the bottom and left edges. No grid over a raster. */
    var xticks = ticksIn(xmin, xmax, Math.max(3, Math.min(10, Math.round((Xr - Xl) / px / 90))));
    var yticks = ticksIn(ymin, ymax, Math.max(3, Math.min(9, Math.round((Yt - Yb) / px / 60))));
    var tl = 4 * px, xt, yt;
    for (i = 0; i < xticks.length; i++) {
      xt = X(xticks[i]);
      if (!model.image) D.seg(Zc.grid, xt, Yb, xt, Yt, C.grid, 1);
      D.seg(Zc.axis, xt, Yb - tl, xt, Yb, C.tick, 0.9);
      D.text(fmtNum(xticks[i]), xt, Yb - 15 * px, C.tick, 11, 'center', '500');
    }
    for (i = 0; i < yticks.length; i++) {
      yt = Y(yticks[i]);
      if (!model.image) D.seg(Zc.grid, Xl, yt, Xr, yt, C.grid, 1);
      D.seg(Zc.axis, Xl - tl, yt, Xl, yt, C.tick, 0.9);
      D.text(fmtNum(yticks[i]), Xl - 9 * px, yt, C.tick, 11, 'right', '500');
    }
    /* axes: through data 0 if visible, else along the drawing border */
    var yAxisX = (xmin < 0 && xmax > 0) ? 0 : xmin;
    var xAxisY = (ymin < 0 && ymax > 0) ? 0 : ymin;
    D.seg(Zc.axis, Xl, Y(xAxisY), Xr, Y(xAxisY), C.axis, 0.9);
    D.seg(Zc.axis, X(yAxisX), Yb, X(yAxisX), Yt, C.axis, 0.9);
    if (model.xlabel) {
      /* when the axis runs along the bottom edge its name sits next to the last
         tick label: start it clear of that label */
      var lastT = xticks.length ? xticks[xticks.length - 1] : null, gap = 9 * px;
      if (lastT != null && xAxisY === ymin && X(lastT) > Xr - 12 * px) gap = Math.max(gap, X(lastT) - Xr + D.textWidth(fmtNum(lastT), 11, '500') / 2 + 3 * px);
      D.text(model.xlabel, Xr + gap, Y(xAxisY), C.text, 12.5, 'left', '600');
    }
    if (model.ylabel) D.text(model.ylabel, X(yAxisX), Yt + 14 * px, C.text, 12.5, 'center', '600');

    /* horizontal reference lines (energy levels, ⟨E⟩ …); labelX staggers labels
       so near-degenerate levels (double-well doublets) stay readable */
    if (model.hlines) for (i = 0; i < model.hlines.length; i++) {
      var hl = model.hlines[i], hc = hl.color == null ? C.faint : hl.color;
      D.seg(Zc.ref, X(hl.x0 == null ? xmin : hl.x0), Y(hl.y), X(hl.x1 == null ? xmax : hl.x1), Y(hl.y), hc, hl.op == null ? 0.7 : hl.op);
      if (hl.label != null) D.text(hl.label, hl.labelX != null ? X(hl.labelX) : Xl + 8 * px, Y(hl.y) + 10 * px, hc, 11.5, hl.labelX != null ? 'center' : 'left', '600');
    }

    /* direction-field arrows (phase space) */
    if (model.arrows) for (i = 0; i < model.arrows.length; i++) {
      var ar = model.arrows[i];
      D.arrow(Zc.ref, X(ar.x0), Y(ar.y0), X(ar.x1), Y(ar.y1), ar.color == null ? C.faint : ar.color, ar.op == null ? 0.7 : ar.op, 1.1, 6.5);
    }

    /* curves: the data, drawn heavier than the scaffolding */
    if (model.curves) for (i = 0; i < model.curves.length; i++) {
      var cv = model.curves[i], cp = cv.pts; if (!cp || !cp.length) continue;
      var chex = cv.color == null ? C.axis : cv.color, cw = cv.w || 1.75, chunk = null, ckey = null;
      /* `still: true` is a lab's promise that this pts array is never changed in
         place: its ribbon is then kept on the array and reused for as long as
         the mapping, colour and width stay the same (a marker moving over a
         fixed phase portrait rebuilds nothing) */
      if (cv.still) {
        ckey = [sx, Xl - xmin * sx, sy, Yb - ymin * sy, D.wpp, ink(chex), cv.op, cw, cp.length].join(',');
        if (cp._ribbon && cp._ribbon.key === ckey) chunk = cp._ribbon.chunk;
      }
      if (!chunk) {
        chunk = D.ribbonChunk(cp, sx, Xl - xmin * sx, sy, Yb - ymin * sy, chex, cv.op, cw);
        if (ckey) cp._ribbon = { key: ckey, chunk: chunk };
      }
      D.addChunk(Zc.curve, chunk);
    }

    /* markers (with optional labels); r is a fraction of the view, kept as pixels */
    if (model.markers) for (i = 0; i < model.markers.length; i++) {
      var mk2 = model.markers[i], rpx = Math.max(2.5, Math.min(13, (mk2.r == null ? 0.02 : mk2.r) * 380));
      var mkx = X(mk2.x), mky = Y(mk2.y), slack = 2 * px;
      if (!(mkx >= Xl - slack && mkx <= Xr + slack && mky >= Yb - slack && mky <= Yt + slack)) continue;   /* outside the plot (or NaN) */
      D.dot(Zc.over, X(mk2.x), Y(mk2.y), rpx, mk2.color == null ? 0xff5cc8 : mk2.color, 1);
      if (mk2.label) D.text(mk2.label, X(mk2.x) + (rpx + 6) * px, Y(mk2.y) + 11 * px, mk2.color == null ? C.text : mk2.color, 12, 'left', '600');
    }
    D.flush();
  };

  function niceStep(range, target) {
    var raw = range / (target || 8), mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), n = raw / mag;
    return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
  }
  function ticksIn(min, max, target) {
    var s = niceStep(max - min, target), t0 = Math.ceil(min / s - 1e-9) * s, out = [], v;
    if (!(s > 0) || !isFinite(s)) return out;                    /* empty or inverted range */
    for (v = t0; v <= max + 1e-9 * s && out.length < 40; v += s) out.push(Math.abs(v) < 1e-9 * s ? 0 : v);
    return out;
  }
  function fmtNum(v) {
    if (v === 0) return '0';
    var a = Math.abs(v), s;
    if (a >= 1e4 || a < 1e-3) s = v.toExponential(0).replace('e+', 'e');
    else s = '' + Math.round(v * 1000) / 1000;
    return s.replace(/-/g, '\u2212');                            /* a real minus sign */
  }

  function addTangentPlane(group, center, normal, s, hex) {
    touch();
    var nn = new THREE.Vector3(normal[0], normal[1], normal[2]);
    if (nn.lengthSq() < 1e-12) return;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(s, s),
      new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nn.normalize());
    m.position.set(center[0], center[1], center[2]);
    group.add(m);
  }

  /* ---- function-graph drawing helpers ------------------------------------ */
  function addCubeEdgesAt(group, half, A, origin, hex, opacity) {
    touch();
    var corners = [];
    for (var b = 0; b < 8; b++) {
      var p = [(b & 1 ? 1 : -1) * half, (b & 2 ? 1 : -1) * half, (b & 4 ? 1 : -1) * half];
      if (A) p = VF.LinAlg.matVec(A, p);
      corners.push([p[0] + origin[0], p[1] + origin[1], p[2] + origin[2]]);
    }
    var verts = [];
    for (var i = 0; i < 8; i++)
      for (var bit = 0; bit < 3; bit++) {
        var j = i ^ (1 << bit);
        if (i < j) verts.push(corners[i][0], corners[i][1], corners[i][2], corners[j][0], corners[j][1], corners[j][2]);
      }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
    group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: ink(hex), transparent: true, opacity: opacity })));
  }

  function addColoredPath(group, pts, colors) {
    touch();
    var m = pts.length, P = new Float32Array(3 * m), C = new Float32Array(3 * m);
    for (var i = 0; i < m; i++) {
      P[3 * i] = pts[i][0]; P[3 * i + 1] = pts[i][1]; P[3 * i + 2] = pts[i][2];
      C[3 * i] = colors[i][0]; C[3 * i + 1] = colors[i][1]; C[3 * i + 2] = colors[i][2];
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    group.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ vertexColors: true })));
  }

  /* ---- more function-graph drawing helpers ------------------------------- */
  function addPolyline(group, pts, hex, opacity) {
    touch();
    var seg = [], color = new THREE.Color(ink(hex));
    function flush() {
      if (seg.length < 2) { seg = []; return; }
      var P = new Float32Array(seg.length * 3);
      for (var i = 0; i < seg.length; i++) { P[3 * i] = seg[i][0]; P[3 * i + 1] = seg[i][1]; P[3 * i + 2] = seg[i][2]; }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
      group.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: color, transparent: opacity < 1, opacity: opacity })));
      seg = [];
    }
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (p && isFinite(p[0]) && isFinite(p[1]) && isFinite(p[2])) seg.push(p); else flush();
    }
    flush();
  }

  function addMarker(group, pos, hex, r) {
    touch();
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: ink(hex) }));
    m.position.set(pos[0], pos[1], pos[2]);
    group.add(m);
  }

  function addSurfaceMesh(group, pos, val, res, map, vmin, vmax, solid, hex, skip) {
    touch();
    var n = pos.length, P = new Float32Array(n * 3), valid = new Array(n);
    var col = solid ? null : new Float32Array(n * 3), color = new THREE.Color();
    var span = (vmax > vmin) ? (vmax - vmin) : 1;
    for (var i = 0; i < n; i++) {
      var p = pos[i], ok = p && isFinite(p[0]) && isFinite(p[1]) && isFinite(p[2]);
      valid[i] = ok;
      P[3 * i] = ok ? p[0] : 0; P[3 * i + 1] = ok ? p[1] : 0; P[3 * i + 2] = ok ? p[2] : 0;
      if (col) {
        var tt = ok ? (val[i] - vmin) / span : 0; tt = tt < 0 ? 0 : (tt > 1 ? 1 : tt);
        var c = map(tt); color.setRGB(c.r, c.g, c.b);
        col[3 * i] = color.r; col[3 * i + 1] = color.g; col[3 * i + 2] = color.b;
      }
    }
    var idx = [];
    for (var b = 0; b < res - 1; b++)
      for (var a = 0; a < res - 1; a++) {
        if (skip && skip[b * (res - 1) + a]) continue;   /* cell owned by the clipped soup */
        var i00 = b * res + a, i01 = b * res + a + 1, i10 = (b + 1) * res + a, i11 = (b + 1) * res + a + 1;
        if (valid[i00] && valid[i01] && valid[i11]) idx.push(i00, i01, i11);
        if (valid[i00] && valid[i11] && valid[i10]) idx.push(i00, i11, i10);
      }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    var mat = solid
      ? new THREE.MeshLambertMaterial({ color: hex, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
      : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    group.add(new THREE.Mesh(geo, mat));
  }

  /* non-indexed triangle soup for region-clipped boundary cells; matches the
     grid mesh's colouring (vertex colormap or the extras' solid material) */
  function addTriSoup(group, pos, val, map, vmin, vmax, solid, hex) {
    var n = pos.length; if (!n) return;
    touch();
    var P = new Float32Array(n * 3), col = solid ? null : new Float32Array(n * 3), color = new THREE.Color();
    var span = (vmax > vmin) ? (vmax - vmin) : 1;
    for (var i = 0; i < n; i++) {
      P[3 * i] = pos[i][0]; P[3 * i + 1] = pos[i][1]; P[3 * i + 2] = pos[i][2];
      if (col) {
        var tt = (val[i] - vmin) / span; tt = tt < 0 ? 0 : (tt > 1 ? 1 : tt);
        var c = map(tt); color.setRGB(c.r, c.g, c.b);
        col[3 * i] = color.r; col[3 * i + 1] = color.g; col[3 * i + 2] = color.b;
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    var mat = solid
      ? new THREE.MeshLambertMaterial({ color: hex, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
      : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    group.add(new THREE.Mesh(geo, mat));
  }

  /* ---- shared drawing helpers -------------------------------------------- */
  var CONE_GEO = null;
  function buildArrows(group, samples, opts) {
    touch();
    opts = opts || {};
    var n = samples.count || samples.pos.length;
    if (!n) return;
    var map = opts.map || VF.Colormaps.get('viridis');
    var min = opts.min, max = opts.max;
    if (min == null) min = samples.min; if (max == null) max = samples.max;
    var span = (max > min) ? (max - min) : 1;
    var spacing = opts.spacing || 1;
    var userScale = opts.scale == null ? 1 : opts.scale;
    var normalize = !!opts.normalize;
    var baseLen = spacing * 0.9 * userScale;
    var minLen = spacing * 0.06, maxLen = spacing * 1.7;

    var shaftPos = new Float32Array(6 * n), shaftCol = new Float32Array(6 * n);
    if (!CONE_GEO) { CONE_GEO = new THREE.ConeGeometry(1, 1, 10); CONE_GEO._shared = true; }   /* one head shape for every field */
    var cones = new THREE.InstancedMesh(CONE_GEO, new THREE.MeshLambertMaterial({}), n);
    cones.frustumCulled = false;

    var dir = new THREE.Vector3(), quat = new THREE.Quaternion(), m4 = new THREE.Matrix4();
    var scl = new THREE.Vector3(), posv = new THREE.Vector3(), col = new THREE.Color();
    var count = 0;
    for (var i = 0; i < n; i++) {
      var p = samples.pos[i], v = samples.vec[i], mag = samples.mag[i];
      if (!(mag > 1e-12) || !isFinite(mag)) continue;
      /* the direction comes from the vector itself: `mag` may be a display value
         (Charges caps |E| near a point charge), and dividing by that gave an
         arrow 160 units long shooting out of the box */
      var vl = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
      if (!(vl > 0) || !isFinite(vl)) continue;
      dir.set(v[0] / vl, v[1] / vl, v[2] / vl);
      var len = normalize ? baseLen * 0.62 : baseLen * (mag / (max || 1));
      if (len < minLen) len = minLen; if (len > maxLen) len = maxLen;
      var tx = p[0] + dir.x * len, ty = p[1] + dir.y * len, tz = p[2] + dir.z * len;
      var tt = (mag - min) / span; tt = tt < 0 ? 0 : (tt > 1 ? 1 : tt);
      var c = map(tt); col.setRGB(c.r, c.g, c.b);
      var o = 6 * count;
      shaftPos[o] = p[0]; shaftPos[o + 1] = p[1]; shaftPos[o + 2] = p[2];
      shaftPos[o + 3] = tx; shaftPos[o + 4] = ty; shaftPos[o + 5] = tz;
      shaftCol[o] = col.r; shaftCol[o + 1] = col.g; shaftCol[o + 2] = col.b;
      shaftCol[o + 3] = col.r; shaftCol[o + 4] = col.g; shaftCol[o + 5] = col.b;
      var headLen = len * 0.32;
      var hlMin = spacing * 0.05, hlMax = spacing * 0.42;
      if (headLen < hlMin) headLen = hlMin; if (headLen > hlMax) headLen = hlMax;
      quat.setFromUnitVectors(YUP, dir);
      posv.set(tx - dir.x * headLen * 0.5, ty - dir.y * headLen * 0.5, tz - dir.z * headLen * 0.5);
      scl.set(headLen * 0.42, headLen, headLen * 0.42);
      m4.compose(posv, quat, scl);
      cones.setMatrixAt(count, m4);
      cones.setColorAt(count, col);
      count++;
    }
    var sp = count === n ? shaftPos : shaftPos.subarray(0, 6 * count);
    var sc = count === n ? shaftCol : shaftCol.subarray(0, 6 * count);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
    var lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true }));
    lines.frustumCulled = false;
    group.add(lines);
    cones.count = count;
    cones.instanceMatrix.needsUpdate = true;
    if (cones.instanceColor) cones.instanceColor.needsUpdate = true;
    group.add(cones);
  }

  function addArrowTo(group, from, to, hex, opts) {
    touch();
    opts = opts || {};
    var dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
    var len = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (len < 1e-9) return;
    var dir = new THREE.Vector3(dx / len, dy / len, dz / len);
    var color = new THREE.Color(ink(hex));
    var opacity = opts.opacity == null ? 1 : opts.opacity;
    var transp = opacity < 1;
    var lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(
      [from[0], from[1], from[2], to[0], to[1], to[2]]), 3));
    group.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: color, transparent: transp, opacity: opacity })));
    var headLen = opts.headLen || Math.min(len * 0.22, 0.6);
    var headRad = opts.headRad || headLen * 0.46;
    var cone = new THREE.Mesh(new THREE.ConeGeometry(headRad, headLen, 12),
      new THREE.MeshLambertMaterial({ color: color, transparent: transp, opacity: opacity }));
    cone.quaternion.setFromUnitVectors(YUP, dir);
    cone.position.set(to[0] - dir.x * headLen * 0.5, to[1] - dir.y * headLen * 0.5, to[2] - dir.z * headLen * 0.5);
    group.add(cone);
  }

  function addCubeEdges(group, half, A, hex, opacity) {
    touch();
    var corners = [];
    for (var b = 0; b < 8; b++) {
      var p = [(b & 1 ? 1 : -1) * half, (b & 2 ? 1 : -1) * half, (b & 4 ? 1 : -1) * half];
      if (A) p = VF.LinAlg.matVec(A, p);
      corners.push(p);
    }
    var verts = [];
    for (var i = 0; i < 8; i++) {
      for (var bit = 0; bit < 3; bit++) {
        var j = i ^ (1 << bit);
        if (i < j) {
          verts.push(corners[i][0], corners[i][1], corners[i][2], corners[j][0], corners[j][1], corners[j][2]);
        }
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
    group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: ink(hex), transparent: true, opacity: opacity })));
  }

  function defaultSeeds(s) {
    var seeds = [], vals = [-s, 0, s];
    for (var i = 0; i < 3; i++)
      for (var j = 0; j < 3; j++)
        for (var k = 0; k < 3; k++) {
          if (i === 1 && j === 1 && k === 1) continue;   /* skip the origin (fixed point) */
          seeds.push([vals[i], vals[j], vals[k]]);
        }
    return seeds;
  }

  VF.Viz = Viz;
  VF.vizHelpers = { addArrowTo: addArrowTo };

})(window.VF = window.VF || {});
