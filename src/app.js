/* =============================================================================
 * app.js: bootstrap. Build the renderer, wire the UI, then run the self-tests
 * ========================================================================== */
(function () {
  'use strict';

  function showFatal(msg) {
    var e = document.getElementById('ov-error');
    if (e) { e.textContent = '⚠ ' + msg; e.classList.remove('hidden'); }
  }

  function download(dataUrl, name) {
    var a = document.createElement('a');
    a.href = dataUrl; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }
  function txt(id) { var e = document.getElementById(id); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }

  /* save the current view as a captioned PNG (image + expression + stats + watermark) */
  function saveImage(viz) {
    /* the Optics labs draw on their own 2-D canvas, not the WebGL one */
    var url = (window.VF.OptView && window.VF.OptView.isActive()) ? window.VF.OptView.capture() : viz.captureImage();
    var light = document.documentElement.getAttribute('data-theme') === 'light';
    var bg = light ? '#f3f3f1' : '#111214', fg = light ? '#1b1c1f' : '#e8e8e6', sub = light ? '#666870' : '#9d9ea3';
    var caption = txt('ov-formula'), subcap = txt('ov-stats');
    var img = new Image();
    img.onload = function () {
      try {
        var W = img.width, pad = Math.round(W * 0.02), capH = Math.round(W * (caption ? 0.075 : 0.03));
        var c = document.createElement('canvas'); c.width = W; c.height = img.height + capH;
        var g = c.getContext('2d');
        g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0);
        g.textBaseline = 'middle';
        if (caption) {
          g.fillStyle = fg; g.font = '600 ' + Math.round(W * 0.021) + 'px system-ui, Arial, sans-serif';
          g.fillText(caption, pad, img.height + capH * 0.36);
          if (subcap) { g.fillStyle = sub; g.font = Math.round(W * 0.015) + 'px system-ui, Arial, sans-serif'; g.fillText(subcap, pad, img.height + capH * 0.70); }
        }
        g.fillStyle = sub; g.font = Math.round(W * 0.014) + 'px system-ui, Arial, sans-serif'; g.textAlign = 'right';
        g.fillText('∇ Vector Field Lab', c.width - pad, img.height + capH * 0.5);
        download(c.toDataURL('image/png'), 'vector-field-lab.png');
      } catch (e) { download(url, 'vector-field-lab.png'); }
    };
    img.onerror = function () { download(url, 'vector-field-lab.png'); };
    img.src = url;
  }
  window.addEventListener('error', function (ev) {
    showFatal((ev.message || 'Script error') + ' in ' + ((ev.filename || '').split('/').pop()) + ':' + ev.lineno);
  });

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }
  function stored(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  /* The self-tests check the maths (parser, autodiff, solvers …) on this very
     browser. They take the better part of a second, so they run once the first
     picture is on screen instead of holding it back. */
  function scheduleSelfTests(VF) {
    function report(res) {
      var fails = res.results.filter(function (r) { return !r.pass; });
      if (fails.length) console.warn('Self-test failures:', fails);
      VF.selfTest = res;                 /* for the console, and for automated checks */
      if (VF.UI && VF.UI.showTests) VF.UI.showTests(res);
    }
    function crashed(te) {
      console.error('Self-tests crashed', te);
      report({ passed: 0, total: 1, results: [{ name: 'self-tests crashed: ' + (te && te.message || te), pass: false }] });
    }
    /* in idle-time slices: the suite is a second of work, and run in one piece
       it froze the page just as the first picture invited a drag */
    function start() {
      try {
        if (VF.runTestsSliced) VF.runTestsSliced(report);
        else report(VF.runTests());
      } catch (te) { crashed(te); }
    }
    /* two frames: the first picture has certainly been painted */
    if (window.requestAnimationFrame) requestAnimationFrame(function () { requestAnimationFrame(start); });
    else setTimeout(start, 200);
  }

  ready(function () {
    var VF = window.VF;
    if (!window.THREE) { showFatal('Three.js failed to load (vendor/three.min.js).'); return; }
    if (!VF || !VF.Viz) { showFatal('Application scripts failed to load.'); return; }

    try {
      var root = document.documentElement;
      var canvas = document.getElementById('gl');
      var viz = new VF.Viz(canvas);
      VF._viz = viz;   /* expose for console/debugging */

      /* labs find their tab and panel by id (tab-<key>, panel-<key>); this map
         holds only the shared pieces */
      var dom = {
        panel: document.getElementById('panel'),
        panelPoints: document.getElementById('panel-points'),
        hudHint: document.getElementById('hud-hint'),
        err: document.getElementById('ov-error'),
        formula: document.getElementById('ov-formula'),
        stats: document.getElementById('ov-stats'),
        colorbar: document.getElementById('colorbar'),
        cbGrad: document.getElementById('cb-grad'),
        cbHi: document.getElementById('cb-hi'),
        cbMid: document.getElementById('cb-mid'),
        cbLo: document.getElementById('cb-lo'),
        cbLabel: document.getElementById('cb-label')
      };

      /* language and theme are restored BEFORE the panels are built and the
         first picture is drawn, so nothing is built or drawn twice. (The theme
         attribute itself was set by the inline script in index.html.) */
      if (VF.I18n) VF.I18n.setLang(stored('vf-lang') || 'en');
      var theme = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      viz.setTheme(theme);

      VF.UI.init(viz, dom);

      var langBtn = document.getElementById('btn-lang');
      if (langBtn) langBtn.addEventListener('click', function () {
        VF.UI.setLanguage(VF.I18n.getLang() === 'de' ? 'en' : 'de');
      });

      /* theme toggle (remembered once chosen; until then it follows the system) */
      function applyTheme(mode, remember) {
        root.setAttribute('data-theme', mode);
        VF.UI.setTheme(mode);
        if (remember) { try { localStorage.setItem('vf-theme', mode); } catch (e) {} }
      }
      document.getElementById('btn-theme').addEventListener('click', function () {
        applyTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light', true);
      });
      if (window.matchMedia) {
        var mq = window.matchMedia('(prefers-color-scheme: light)');
        var follow = function (e) { if (!stored('vf-theme')) applyTheme(e.matches ? 'light' : 'dark', false); };
        if (mq.addEventListener) mq.addEventListener('change', follow); else if (mq.addListener) mq.addListener(follow);
      }

      document.getElementById('btn-reset').addEventListener('click', function () { VF.UI.resetView(); });
      document.getElementById('btn-save').addEventListener('click', function () { saveImage(viz); });

      scheduleSelfTests(VF);
    } catch (e) {
      showFatal(String(e && e.stack || e));
      console.error(e);
    }
  });
})();
