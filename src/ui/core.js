/* =============================================================================
 * ui/core.js: orchestration: lab switching, the animation frame, the shell
 * (top bar, side panel, help), the language rebuild, and the public VF.UI.
 * -----------------------------------------------------------------------------
 * Every lab registers itself with VF.UIKit.lab() as its script loads; this file
 * drives them all through that one table, so adding a lab means adding a file,
 * and nothing in here changes.
 * ========================================================================== */
(function (VF) {
  'use strict';

  var K = VF.UIKit;
  var state = K.state, labs = K.labs;
  var T = K.T, setError = K.setError, hideColorbar = K.hideColorbar;
  var viz, dom;
  K.onInit(function (v, d) { viz = v; dom = d; });
  var root = document.documentElement;
  function byId(id) { return document.getElementById(id); }

  var HUD_3D = 'drag&nbsp;·&nbsp;orbit&nbsp;&nbsp;|&nbsp;&nbsp;right-drag&nbsp;·&nbsp;pan&nbsp;&nbsp;|&nbsp;&nbsp;wheel&nbsp;·&nbsp;zoom';
  var HUD_MINK = 'drag&nbsp;β&nbsp;·&nbsp;boost&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;animate&nbsp;&nbsp;|&nbsp;&nbsp;flat 1+1 spacetime';
  var HUD_FLAT = 'flat 2-D view&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;play/animate';

  /* a lab's key fixes its DOM ids: 'kepler' -> dom.tabKepler / dom.panelKepler */
  function cap(key) { return key.charAt(0).toUpperCase() + key.slice(1); }
  /* labs added later (Optics) are found by id, so app.js's dom map needn't grow */
  function tabEl(key) { return dom['tab' + cap(key)] || byId('tab-' + key); }
  function panelEl(key) { return dom['panel' + cap(key)] || byId('panel-' + key); }

  /* ---- lab navigation: Math / Physics / Optics ------------------------------
     27 labs do not fit one strip, so the group labels become a switch and only
     the active group's labs are listed. The switch reuses the label spans
     (#grp-math …) so applyStaticI18n keeps translating them. The strip never
     wraps: when a group is wider than the bar it scrolls sideways (wheel, touch
     or arrow keys) and fades at the edge that has more. */
  var groups = [], lastInGroup = {};
  function setupGroups() {
    var wrap = document.querySelector('.tabs-wrap'); if (!wrap) return;
    var els = wrap.querySelectorAll('.tab-group'); if (els.length < 2) return;
    var sw = document.createElement('div'); sw.className = 'group-switch';
    for (var i = 0; i < els.length; i++) (function (g, gid) {
      var lbl = g.querySelector('.tab-group-label'), first = g.querySelector('.tab');
      var b = document.createElement('button'); b.className = 'group-btn';
      if (lbl) b.appendChild(lbl);
      b.addEventListener('click', function () {
        var key = lastInGroup[gid] || (first && first.id.replace('tab-', ''));
        if (key && labs[key]) switchMode(key); else showGroup(g);
      });
      sw.appendChild(b);
      groups.push({ el: g, btn: b, id: gid });
    })(els[i], 'g' + i);
    wrap.insertBefore(sw, wrap.firstChild);
    wrap.classList.add('grouped');
  }
  function showGroup(gEl) {
    for (var i = 0; i < groups.length; i++) {
      var on = groups[i].el === gEl;
      groups[i].el.classList.toggle('collapsed', !on);
      groups[i].btn.classList.toggle('active', on);
      groups[i].btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function syncGroup(m) {
    var tb = tabEl(m); if (!tb) return;
    for (var i = 0; i < groups.length; i++) if (groups[i].el.contains(tb)) { lastInGroup[groups[i].id] = m; showGroup(groups[i].el); return; }
  }
  function fadeStrip(strip) {
    var max = strip.scrollWidth - strip.clientWidth;
    strip.classList.toggle('more-left', strip.scrollLeft > 2);
    strip.classList.toggle('more-right', strip.scrollLeft < max - 2);
  }
  function fadeStrips() {
    var strips = document.querySelectorAll('.tabs');
    for (var i = 0; i < strips.length; i++) fadeStrip(strips[i]);
  }
  /* keep the active lab's name in sight when its strip is scrolled */
  function revealTab(tb) {
    var strip = tb && tb.parentNode; if (!strip || !strip.getBoundingClientRect) return;
    var r = tb.getBoundingClientRect(), s = strip.getBoundingClientRect(), pad = 30;
    if (r.left < s.left + pad) strip.scrollLeft -= (s.left + pad - r.left);
    else if (r.right > s.right - pad) strip.scrollLeft += (r.right - (s.right - pad));
    fadeStrip(strip);
  }
  function setupStrips() {
    var strips = document.querySelectorAll('.tabs');
    for (var i = 0; i < strips.length; i++) (function (strip) {
      strip.addEventListener('scroll', function () { fadeStrip(strip); }, { passive: true });
      /* a mouse wheel over the strip scrolls it sideways */
      strip.addEventListener('wheel', function (e) {
        if (strip.scrollWidth <= strip.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        strip.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 30 : 1);
        e.preventDefault();
      }, { passive: false });
      /* ← → walk the labs of the group */
      strip.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        var t = document.activeElement, n = t && t.parentNode === strip ? (e.key === 'ArrowLeft' ? t.previousElementSibling : t.nextElementSibling) : null;
        if (n) { e.preventDefault(); n.focus(); revealTab(n); }
      });
    })(strips[i]);
    window.addEventListener('resize', fadeStrips);
  }

  /* ---- the HUD hint ---------------------------------------------------------
     A lab may give a string or a function (per-view hints). Hints are written
     as "gesture · effect | gesture · effect": show the gesture in full
     contrast and the effect muted, and drop parts that name no gesture. */
  function hudHtml(s) {
    var parts = String(s).split(/(?:&nbsp;|\s)*\|(?:&nbsp;|\s)*/), out = '', i;
    for (i = 0; i < parts.length; i++) {
      var kv = parts[i].split(/(?:&nbsp;|\s)*·(?:&nbsp;|\s)*/);
      if (kv.length < 2) continue;
      out += '<span class="hk"><b>' + kv[0] + '</b> ' + kv.slice(1).join(', ') + '</span>';
    }
    return out;
  }
  function refreshHud() {
    var L = labs[state.mode] || {}, h = typeof L.hud === 'function' ? L.hud() : L.hud;
    if (dom.hudHint) dom.hudHint.innerHTML = hudHtml(T(h || (state.mode === 'minkowski' ? HUD_MINK : (L.flat ? HUD_FLAT : HUD_3D))));
  }

  /* ---- mode switching ----------------------------------------------------- */
  function switchMode(m) {
    var prev = labs[state.mode], changed = state.mode !== m;
    if (prev && prev.leave && changed) prev.leave();   /* e.g. restore 3-D helpers the lab hid */
    /* a 3-D lab with its own camera placement must not leave it to the next lab */
    if (prev && changed && prev.resetView && !prev.flat && !prev.canvas) viz.controls.setView(viz.controls.home);
    state.mode = m;
    syncGroup(m);
    K.eachLab(function (L, key) {
      if (L.tab === false) return;
      var tb = tabEl(key);
      if (tb) { tb.classList.toggle('active', m === key); if (m === key) tb.setAttribute('aria-current', 'page'); else tb.removeAttribute('aria-current'); }
      var pn = panelEl(key); if (pn) pn.style.display = m === key ? '' : 'none';
    });
    revealTab(tabEl(m));
    var L = labs[m] || {};
    var flat = !!L.flat;
    if (dom.panelPoints) dom.panelPoints.style.display = (flat || L.canvas) ? 'none' : '';   /* 3-D annotations don't apply to the flat labs */
    if (changed && dom.panel) dom.panel.scrollTop = 0;
    viz.clearVectorField(); viz.clearScalar(); viz.clearStreamlines(); viz.clearMatrix(); viz.clearFunc(); viz.clearPointMarker();
    setError(null);                                 /* a stale error from another tab must not linger */
    var wantR = L.viewR ? L.viewR() : state.R;      /* Atom keeps its own (much larger) view radius */
    if (viz.R !== wantR) viz.setDomain(wantR);
    viz.setBodiesVisible(m === 'fields');           /* bodies persist, but belong to the Fields tab */
    viz.setRigidVisible(m === 'rigid');
    /* per-axis scale is a Functions-tab feature; keep other tabs at 1:1:1 */
    var as = L.axisScale ? L.axisScale() : [1, 1, 1];
    viz.setAxisScale(as[0], as[1], as[2]);
    if (flat) viz.enter2D(); else viz.exit2D();
    if (flat) hideColorbar();
    /* the Optics labs draw on their own 2-D canvas overlay (ui/optview.js),
       which hides the WebGL view completely: no need to keep drawing it */
    viz.setCovered(!!L.canvas);
    if (VF.OptView) VF.OptView.setActive(!!L.canvas, L);
    refreshHud();
    if (L.enter) L.enter();
    viz.invalidate();
    if (changed) setHash(m);
  }

  /* ---- the address names the lab: index.html#quantum -------------------------
     A reload stays in the lab you were working in, and a link opens the lab it
     names. Without a hash the app opens on Fields. */
  function hashLab() {
    var h = (window.location.hash || '').replace(/^#/, '');
    return (labs[h] && labs[h].tab !== false) ? h : null;
  }
  function setHash(m) {
    if (hashLab() === m) return;
    try { window.history.replaceState(null, '', '#' + m); } catch (e) {}   /* some browsers refuse this on file:// */
  }

  /* ---- the animation frame ------------------------------------------------
     Only the active lab steps. The renderer draws on demand: scene.js marks the
     picture dirty whenever something is rebuilt through its API, so a paused
     lab costs nothing. A lab that moves Three.js objects by hand each frame
     declares `continuous: true` and is redrawn every frame it runs. */
  function frame() {
    var L = labs[state.mode];
    if (L && L.frame) { L.frame(); if (L.continuous) viz.invalidate(); }
  }

  /* ---- panel build / refresh ---------------------------------------------- */
  /* build (or rebuild) every side panel: reused by init and the language switch */
  function buildAllPanels() {
    K.eachLab(function (L, key) {
      var host = panelEl(key);
      if (host && L.panel) { host.appendChild(L.panel()); K.sectionize(host, key); }
    });
  }
  function refreshAllInputs() {
    K.eachLab(function (L) { if (L.refresh) L.refresh(); });
  }

  /* ---- side panel: hide / show / resize ------------------------------------
     State lives on <html> (data-panel, --panel-w) so the inline script in
     index.html can restore it before the first paint. */
  var PANEL_MIN = 260, PANEL_MAX = 620, PANEL_DEFAULT = 340;
  function panelHidden() { return root.getAttribute('data-panel') === 'hidden'; }
  function setPanelHidden(on, remember) {
    if (on) root.setAttribute('data-panel', 'hidden'); else root.removeAttribute('data-panel');
    if (remember !== false) K.pref('panel', on ? 'hidden' : 'shown');
    labelPanelButton();
    if (viz) viz.resize();
  }
  function labelPanelButton() {
    var b = byId('btn-panel'); if (!b) return;
    var s = T(panelHidden() ? 'Show the panel' : 'Hide the panel') + ' ( [ )';
    b.title = s; b.setAttribute('aria-label', s); b.setAttribute('aria-pressed', panelHidden() ? 'false' : 'true');
  }
  function setupPanel() {
    var btn = byId('btn-panel'), grip = byId('panel-resizer');
    if (btn) btn.addEventListener('click', function () { setPanelHidden(!panelHidden()); });
    if (!grip) return;
    var startX = 0, startW = 0, dragging = false;
    function width() { return dom.panel ? dom.panel.getBoundingClientRect().width : PANEL_DEFAULT; }
    function apply(w) {
      w = Math.max(PANEL_MIN, Math.min(PANEL_MAX, Math.min(w, window.innerWidth - 240)));
      root.style.setProperty('--panel-w', Math.round(w) + 'px');
      return w;
    }
    grip.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      dragging = true; startX = e.clientX; startW = width();
      grip.classList.add('dragging'); document.body.classList.add('resizing');
      try { grip.setPointerCapture(e.pointerId); } catch (er) {}
      e.preventDefault();
    });
    grip.addEventListener('pointermove', function (e) { if (dragging) apply(startW + e.clientX - startX); });
    function end() {
      if (!dragging) return;
      dragging = false;
      grip.classList.remove('dragging'); document.body.classList.remove('resizing');
      K.pref('panel-w', Math.round(width()));
      refreshActive();                                /* panels with canvases redraw at the new width */
    }
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
    grip.addEventListener('dblclick', function () {
      root.style.removeProperty('--panel-w'); K.pref('panel-w', null); refreshActive();
    });
  }
  /* re-run the active lab's entry so everything it sized from the DOM is redrawn */
  function refreshActive() { if (viz) { viz.resize(); switchMode(state.mode); } }

  /* ---- help ----------------------------------------------------------------
     A long manual: a contents column on the left jumps to a lab's section. */
  var helpEN = null, helpReturn = null;
  function helpOpen() { var h = byId('help'); return !!h && !h.classList.contains('hidden'); }
  function buildHelpToc() {
    var toc = byId('help-toc'), body = byId('help-body'); if (!toc || !body) return;
    var hs = body.querySelectorAll('h3'), i;
    toc.innerHTML = '';
    for (i = 0; i < hs.length; i++) (function (h, n) {
      h.id = 'help-s' + n;
      var a = document.createElement('a');
      a.href = '#' + h.id; a.textContent = h.textContent.replace(/\s*[:(].*$/, '');   /* "Fields: …" -> "Fields" */
      a.addEventListener('click', function (e) { e.preventDefault(); body.scrollTop = h.offsetTop - 6; });
      toc.appendChild(a);
    })(hs[i], i);
    markHelpToc();
  }
  function markHelpToc() {
    var toc = byId('help-toc'), body = byId('help-body'); if (!toc || !body) return;
    var hs = body.querySelectorAll('h3'), links = toc.children, cur = 0, i;
    for (i = 0; i < hs.length; i++) if (hs[i].offsetTop - 14 <= body.scrollTop) cur = i;
    for (i = 0; i < links.length; i++) links[i].classList.toggle('active', i === cur);
  }
  function openHelp() {
    var h = byId('help'); if (!h || helpOpen()) return;
    helpReturn = document.activeElement;
    h.classList.remove('hidden');
    markHelpToc();
    var c = byId('btn-close-help'); if (c) c.focus();
  }
  function closeHelp() {
    var h = byId('help'); if (!h || !helpOpen()) return;
    h.classList.add('hidden');
    if (helpReturn && helpReturn.focus) helpReturn.focus();
    helpReturn = null;
  }
  function setupHelp() {
    var h = byId('help'), body = byId('help-body'); if (!h) return;
    var ob = byId('btn-help'), cb = byId('btn-close-help');
    if (ob) ob.addEventListener('click', openHelp);
    if (cb) cb.addEventListener('click', closeHelp);
    h.addEventListener('mousedown', function (e) { if (e.target === h) closeHelp(); });
    if (body) body.addEventListener('scroll', markHelpToc, { passive: true });
    /* keep keyboard focus inside the dialog while it is open */
    document.addEventListener('focusin', function (e) {
      if (helpOpen() && !h.contains(e.target) && cb) cb.focus();
    });
  }

  /* ---- self-test status ------------------------------------------------------
     Quiet while everything passes (a muted count), loud when something fails. */
  var testRes = null;
  function showTests(res) {
    if (res) testRes = res;
    var badge = byId('diag-badge'), foot = byId('help-foot');
    if (!badge) return;
    if (!testRes) { badge.className = 'diag'; badge.textContent = ''; badge.title = T('self-tests'); if (foot) foot.textContent = ''; return; }
    var ok = testRes.passed === testRes.total, fails = [], i;
    for (i = 0; i < testRes.results.length; i++) if (!testRes.results[i].pass) fails.push(testRes.results[i].name);
    badge.className = 'diag ' + (ok ? 'ok' : 'fail');
    badge.textContent = (ok ? '✓ ' : '✕ ') + testRes.passed + '/' + testRes.total;
    var line = ok ? T('All self-tests passed: the maths was checked on this device at start-up.')
                  : T('Some self-tests failed. Results in the affected labs may be wrong:');
    badge.title = ok ? line : line + '\n' + fails.join('\n');
    if (foot) foot.textContent = T('self-tests') + ' ' + testRes.passed + '/' + testRes.total + '. ' + line + (ok ? '' : ' ' + fails.join('; '));
  }

  /* localise the parts NOT rebuilt on a language switch: tab labels, top-bar
     buttons, and the help manual (swapped wholesale). */
  function tip(id, text) { var e = byId(id); if (e) { e.title = text; e.setAttribute('aria-label', text); } }
  function applyStaticI18n() {
    K.eachLab(function (L, key) {
      if (L.tab === false || !L.label) return;
      var tb = tabEl(key);
      if (tb) tb.textContent = T(L.label);
    });
    var de = VF.I18n && VF.I18n.getLang() === 'de';
    root.setAttribute('lang', de ? 'de' : 'en');
    var gm = byId('grp-math'); if (gm) gm.textContent = T('Math');
    var gp = byId('grp-phys'); if (gp) gp.textContent = T('Physics');
    var go = byId('grp-optics'); if (go) go.textContent = T('Optics');
    tip('btn-save', T('save this view as a PNG image'));
    tip('btn-reset', T('Reset view') + ' (R)');
    tip('btn-help', T('Help') + ' (?)');
    tip('btn-theme', T('toggle light / dark'));
    tip('btn-close-help', T('Close') + ' (Esc)');
    /* the language button names the language it switches TO, in that language */
    var lb = byId('btn-lang'); if (lb) { lb.textContent = de ? 'EN' : 'DE'; tip('btn-lang', de ? 'Switch to English' : 'Auf Deutsch umschalten'); }
    var grip = byId('panel-resizer'); if (grip) grip.title = T('drag to resize, double-click to reset');
    labelPanelButton();
    showTests();
    var htitle = byId('help-title');
    if (htitle) htitle.textContent = T('Vector Field Lab: quick guide');
    var hbody = byId('help-body');
    if (hbody && VF.I18n) { hbody.innerHTML = de ? VF.I18n.helpDE() : (helpEN || hbody.innerHTML); hbody.scrollTop = 0; }
    buildHelpToc();
    fadeStrips();
  }
  /* empty every panel, rebuild it in the new language, and re-render the active tab */
  function rebuildPanels() {
    /* the rebuilt play buttons all start as "▶": pause every animation so each
       button matches its state (otherwise the next click would stop, not start) */
    for (var sk in state) if (state.hasOwnProperty(sk) && (sk === 'playing' || /Playing$/.test(sk))) state[sk] = false;
    var scroll = dom.panel ? dom.panel.scrollTop : 0;
    K.resetSliderRegistries();
    K.eachLab(function (L, key) { var h = panelEl(key); if (h) h.innerHTML = ''; });
    buildAllPanels();
    refreshAllInputs();
    switchMode(state.mode);
    if (dom.panel) dom.panel.scrollTop = scroll;
  }
  function setLanguage(l) {
    VF.I18n.setLang(l);                    /* also remembers the choice */
    applyStaticI18n();
    rebuildPanels();
  }

  /* ---- keyboard --------------------------------------------------------------
     Space plays/pauses, R resets the view, [ hides the panel, ? opens help.
     A shortcut is skipped only when the focused control needs that key itself:
     text boxes need every key, a checkbox needs Space, a slider needs neither
     (so Space still works right after dragging one). */
  function ownsKey(el, key) {
    if (!el || !el.tagName) return false;
    var tag = el.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return true;
    if (tag !== 'INPUT') return false;
    var t = (el.type || '').toLowerCase();
    if (t === 'range') return false;
    if (t === 'checkbox' || t === 'radio' || t === 'color') return key === ' ';
    return true;
  }
  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;     /* leave Ctrl+R (reload) etc. to the browser */
    if (helpOpen()) { if (e.key === 'Escape') { e.preventDefault(); closeHelp(); } return; }
    if (ownsKey(e.target, e.key)) return;
    if (e.key === ' ') {
      e.preventDefault();
      if (e.repeat) return;                             /* holding Space must not flicker play/pause */
      var L = labs[state.mode];
      if (L && L.togglePlay) L.togglePlay();
    } else if (e.key === 'r' || e.key === 'R') resetView();
    else if (e.key === '[') setPanelHidden(!panelHidden());
    else if (e.key === '?') { e.preventDefault(); openHelp(); }
  }
  /* Space is the play key even while a button has focus (you have just clicked
     it): some browsers "click" the focused button when Space is released */
  function onKeyUp(e) {
    if (e.key === ' ' && e.target && e.target.tagName === 'BUTTON' && !helpOpen() && !e.ctrlKey && !e.metaKey && !e.altKey) e.preventDefault();
  }

  /* ---- init --------------------------------------------------------------- */
  function init(vizInstance, domRefs) {
    K.setRuntime(vizInstance, domRefs);   /* hands viz + dom to every lab module */
    if (!dom.panel) dom.panel = byId('panel');
    setupGroups();
    setupStrips();
    syncGroup(state.mode);

    buildAllPanels();

    K.eachLab(function (L, key) {
      if (L.tab === false) return;
      var tb = tabEl(key);
      if (tb) tb.addEventListener('click', function () { switchMode(key); });
    });

    refreshAllInputs();
    viz.onFrame(frame);
    setupPanel();
    setupHelp();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    /* cache the English help (from index.html) before any swap, then localise chrome */
    var hb = byId('help-body');
    helpEN = hb ? hb.innerHTML : '';
    applyStaticI18n();

    /* first render: index.html opens on the Fields tab already marked active,
       so that lab starts in place; a lab named in the address is entered instead */
    var named = hashLab(), first = labs[state.mode];
    if (named && named !== state.mode) switchMode(named);
    else if (first && first.start) first.start();
    window.addEventListener('hashchange', function () { var h = hashLab(); if (h && h !== state.mode) switchMode(h); });
    refreshHud();
    revealTab(tabEl(state.mode));
    viz.invalidate();
  }

  function resetView() {
    var L = labs[state.mode];
    if (L && L.resetView) L.resetView();
    else viz.controls.reset();
    viz.invalidate();
  }
  /* every lab picks its colours from the theme at render time (and some bake
     them into geometry), so the active one is re-entered on a theme switch */
  function setTheme(mode) { viz.setTheme(mode); switchMode(state.mode); }

  VF.UI = {
    init: init, setTheme: setTheme, refreshHud: refreshHud, resetView: resetView, setLanguage: setLanguage, _state: state,
    showTests: showTests, openHelp: openHelp, closeHelp: closeHelp, setPanelHidden: setPanelHidden, switchTo: switchMode,
    /* test seam: advance the dropped bodies deterministically (E2E / screenshots) */
    _stepBodies: function (n) {
      var F = labs.fields;
      for (var i = 0; i < (n || 1); i++) F.stepBodies();
    }
  };

})(window.VF = window.VF || {});
