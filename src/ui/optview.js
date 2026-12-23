/* =============================================================================
 * ui/optview.js: the shared 2-D canvas for the Optics labs (VF.OptView)
 * -----------------------------------------------------------------------------
 * The optics labs draw rich diagrams (wave fields, rays, lenses, graphs) with
 * the plain Canvas 2D API on an overlay canvas that sits above the WebGL view.
 * A lab opts in with `canvas: true` in its K.lab() definition; core.js shows
 * the overlay for that lab and hides it everywhere else.
 *
 *   OV.ctx, OV.W, OV.H     drawing context and size in CSS pixels
 *   OV.setPointer(h)       {down(x,y,e), move(x,y,e), up(x,y,e), hover(x,y)} -> cursor
 *   OV.setRender(fn)       re-render callback (resize, theme)
 *   OV.col()               theme colours (read from the CSS variables)
 *   OV.plot(rect, model)   a small, consistent chart renderer (axes, curves, markers)
 *   OV.text / arrow / line / pill …  drawing helpers
 *
 * Coordinates are CSS pixels; HiDPI is handled here once.
 * ========================================================================== */
(function (VF) {
  'use strict';

  var canvas = null, ctx = null, W = 800, H = 600, dpr = 1, active = false, lab = null;
  var pointer = null, renderFn = null, dragging = false;

  function ensure() {
    if (canvas) return;
    var vp = document.getElementById('viewport');
    canvas = document.createElement('canvas');
    canvas.id = 'opt-canvas';
    canvas.className = 'opt-canvas hidden';
    vp.insertBefore(canvas, vp.children[1] || null);
    ctx = canvas.getContext('2d');
    OV.ctx = ctx; OV.canvas = canvas;
    function pos(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    canvas.addEventListener('pointerdown', function (e) {
      if (!pointer || !pointer.down) return;
      var p = pos(e);
      if (pointer.down(p[0], p[1], e) !== false) { dragging = true; try { canvas.setPointerCapture(e.pointerId); } catch (er) {} }
    });
    canvas.addEventListener('pointermove', function (e) {
      var p = pos(e);
      if (dragging && pointer && pointer.move) { pointer.move(p[0], p[1], e); return; }
      if (pointer && pointer.hover) { var cur = pointer.hover(p[0], p[1]); canvas.style.cursor = cur || 'default'; }
    });
    function end(e) { if (!dragging) return; dragging = false; var p = pos(e); if (pointer && pointer.up) pointer.up(p[0], p[1], e); }
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', function (e) { if (pointer && pointer.wheel) { e.preventDefault(); var p = pos(e); pointer.wheel(p[0], p[1], e.deltaY, e); } }, { passive: false });
    if (window.ResizeObserver) new ResizeObserver(function () { resize(); }).observe(vp);
    else window.addEventListener('resize', resize);
    resize();
  }
  function resize() {
    if (!canvas) return;
    var vp = canvas.parentNode, w = vp.clientWidth || 800, h = vp.clientHeight || 600;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    W = w; H = h; OV.W = W; OV.H = H; OV.dpr = dpr;
    if (active && renderFn) renderFn();
  }
  /* called by core.js on every mode switch */
  function setActive(on, L) {
    ensure();
    active = !!on; lab = on ? L : null;
    canvas.classList.toggle('hidden', !active);
    canvas.parentNode.classList.toggle('opt-mode', active);   /* moves the HUD hint aside (CSS) */
    if (!active) { pointer = null; renderFn = null; canvas.style.cursor = 'default'; }
    resize();
  }
  /* begin a frame: clear and set the HiDPI transform */
  function begin() {
    ensure();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var c = col();
    ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    return ctx;
  }

  /* theme colours from the CSS variables, plus a few canvas-specific ones */
  var colCache = null, colTheme = null;
  function col() {
    var th = document.documentElement.getAttribute('data-theme') || 'dark';
    if (colCache && colTheme === th) return colCache;
    var cs = getComputedStyle(document.documentElement);
    function v(n, d) { var s = cs.getPropertyValue(n); return s ? s.trim() || d : d; }
    var light = th === 'light';
    colCache = {
      light: light,
      bg: v('--bg', '#111214'), panel: v('--panel', '#18191c'), panel2: v('--panel-2', '#212327'),
      line: v('--line', '#2a2c31'), line2: v('--line-2', '#3b3e45'),
      text: v('--text', '#e8e8e6'), muted: v('--muted', '#9d9ea3'),
      accent: v('--accent', '#5b8cff'), accent2: v('--accent-2', '#4cc9f0'),
      good: v('--good', '#46d19e'), bad: v('--bad', '#ff6b6b'), warn: v('--warn', '#ffcf5c'),
      pink: light ? '#c2189b' : '#ff5cc8', violet: light ? '#6b46c1' : '#b28dff', orange: light ? '#c25e00' : '#ffb454',
      glass: light ? 'rgba(80,140,220,0.16)' : 'rgba(120,170,255,0.13)', glassEdge: light ? 'rgba(40,90,170,0.75)' : 'rgba(160,200,255,0.8)',
      grid: light ? 'rgba(40,40,44,0.08)' : 'rgba(225,225,222,0.07)',
      bgRGB: light ? [243, 243, 241] : [17, 18, 20]
    };
    colTheme = th;
    return colCache;
  }

  /* ---- drawing helpers ---------------------------------------------------- */
  function font(px, weight, mono) { return (weight || '') + ' ' + px + 'px ' + (mono ? "'JetBrains Mono', 'SF Mono', ui-monospace, Consolas, monospace" : "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"); }
  function line(x0, y0, x1, y1, color, width, dash) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    ctx.strokeStyle = color; ctx.lineWidth = width || 1; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
  }
  function poly(pts, color, width, dash, close) {
    if (!pts.length) return;
    ctx.beginPath();
    var pen = false;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (!p || !isFinite(p[0]) || !isFinite(p[1])) { pen = false; continue; }
      if (pen) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); pen = true; }
    }
    if (close) ctx.closePath();
    ctx.strokeStyle = color; ctx.lineWidth = width || 1; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
  }
  function arrow(x0, y0, x1, y1, color, width, head) {
    var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy);
    if (L < 1e-6) return;
    head = head || Math.min(12, 0.4 * L + 4);
    var ux = dx / L, uy = dy / L;
    line(x0, y0, x1 - ux * head * 0.6, y1 - uy * head * 0.6, color, width);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - ux * head - uy * head * 0.45, y1 - uy * head + ux * head * 0.45);
    ctx.lineTo(x1 - ux * head + uy * head * 0.45, y1 - uy * head - ux * head * 0.45);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  function text(s, x, y, color, px, align, base, weight, mono) {
    ctx.font = font(px || 12, weight, mono);
    ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = base || 'middle';
    ctx.fillText(s, x, y);
  }
  /* a line that must stay inside maxW pixels (a card's width): it shrinks by up
     to a fifth, and only then ends in an ellipsis. German runs ~30 % longer than
     English, and a sentence cut off at a card edge reads as a bug. */
  function textFit(s, x, y, color, px, maxW, align, base, weight) {
    px = px || 12;
    ctx.font = font(px, weight);
    var w = ctx.measureText(s).width;
    if (maxW > 0 && w > maxW) {
      px = Math.max(px * 0.8, px * maxW / w);
      ctx.font = font(px, weight);
      if (ctx.measureText(s).width > maxW) {
        while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
        s += '…';
      }
    }
    ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = base || 'middle';
    ctx.fillText(s, x, y);
  }
  /* greedy word wrap: the lines of s that fit into maxW pixels at this size */
  function wrap(s, px, maxW, weight) {
    ctx.font = font(px || 12, weight);
    var words = String(s).split(' '), lines = [], cur = '', i;
    for (i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = words[i]; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  /* text on a rounded translucent pill (labels that must stay readable over fields) */
  function pill(s, x, y, color, px, align, bgAlpha) {
    var c = col();
    px = px || 12;
    ctx.font = font(px, '600');
    var w = ctx.measureText(s).width + 10, h = px + 8;
    var x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.fillStyle = c.light ? 'rgba(255,255,255,' + (bgAlpha == null ? 0.85 : bgAlpha) + ')' : 'rgba(17,18,20,' + (bgAlpha == null ? 0.78 : bgAlpha) + ')';
    rrect(x0, y - h / 2, w, h, 5); ctx.fill();
    text(s, x0 + 5, y + 0.5, color, px, 'left', 'middle', '600');
    return w;
  }
  /* a pill that wraps onto several lines when wider than maxW */
  function note(s, x, y, color, px, maxW, align) {
    var c = col(); px = px || 12;
    ctx.font = font(px, '600');
    var words = String(s).split(' '), lines = [], cur = '', i;
    for (i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW - 12 && cur) { lines.push(cur); cur = words[i]; } else cur = t;
    }
    if (cur) lines.push(cur);
    var w = 0; for (i = 0; i < lines.length; i++) w = Math.max(w, ctx.measureText(lines[i]).width);
    w += 12; var lh = px + 4, h = lines.length * lh + 8;
    var x0 = align === 'left' ? x : x - w / 2, y0 = y - h + lh / 2 + 4;
    ctx.fillStyle = c.light ? 'rgba(255,255,255,0.88)' : 'rgba(17,18,20,0.8)';
    rrect(x0, y0 - lh / 2 - 4, w, h, 6); ctx.fill();
    for (i = 0; i < lines.length; i++) text(lines[i], x0 + 6, y0 + i * lh, color, px, 'left', 'middle', '600');
  }
  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function card(x, y, w, h, title) {
    var c = col();
    ctx.fillStyle = c.light ? 'rgba(255,255,255,0.92)' : 'rgba(24,25,28,0.9)';
    rrect(x, y, w, h, 9); ctx.fill();
    ctx.strokeStyle = c.line; ctx.lineWidth = 1; ctx.stroke();
    if (title) text(title, x + 12, y + 15, c.muted, 11, 'left', 'middle', '700');
  }
  function dot(x, y, r, color, ring) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
    if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  /* an angle arc at (cx,cy) from a0 to a1 (canvas radians), with a label */
  function angleArc(cx, cy, r, a0, a1, color, label, lpx) {
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.min(a0, a1), Math.max(a0, a1));
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
    if (label) {
      var am = (a0 + a1) / 2;
      text(label, cx + Math.cos(am) * (r + 14), cy + Math.sin(am) * (r + 14), color, lpx || 12, 'center', 'middle', '700');
    }
  }
  /* horizontal colour strip of the visible spectrum */
  function spectrumStrip(x, y, w, h, l0, l1, alpha) {
    var O = VF.Optics, n = Math.max(2, Math.round(w)), i;
    for (i = 0; i < n; i++) {
      var lam = l0 + (l1 - l0) * (i + 0.5) / n;
      if (lam < 380 || lam > 780) continue;
      ctx.fillStyle = O.lambdaCss(lam, alpha == null ? 1 : alpha);
      ctx.fillRect(x + (w * i) / n, y, w / n + 0.6, h);
    }
  }

  /* ---- a small chart renderer -------------------------------------------- */
  function niceStep(range, target) {
    var raw = range / (target || 6), mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), n = raw / mag;
    return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
  }
  function ticks(a, b, target) {
    var s = niceStep(b - a, target), t = Math.ceil(a / s - 1e-9) * s, out = [];
    for (; t <= b + 1e-9 * Math.abs(s) && out.length < 30; t += s) out.push(Math.abs(t) < s * 1e-9 ? 0 : t);
    return out;
  }
  function tfmt(v) {
    if (v === 0) return '0';
    var a = Math.abs(v);
    if (a >= 1e4 || a < 1e-3) return v.toExponential(0).replace('e+', 'e');
    return String(Math.round(v * 1000) / 1000);
  }
  /* model: { xr, yr, xlabel, ylabel, title, curves:[{pts|fn,n,color,width,dash,label,fill}],
              vlines:[{x,color,label,dash}], hlines:[{y,color,dash,label}], markers:[{x,y,color,r,label}],
              bands:[{x0,x1,color}], xfmt, yfmt, xticks, yticks, legend, noCard, logx, logy } */
  function plot(rect, m) {
    var c = col();
    if (!m.noCard) card(rect.x, rect.y, rect.w, rect.h, m.title);
    var padL = m.padL || 46, padR = m.padR || 14, padT = m.title ? 30 : 14, padB = m.xlabel ? 36 : 24;
    var x0 = rect.x + padL, x1 = rect.x + rect.w - padR, y0 = rect.y + padT, y1 = rect.y + rect.h - padB;
    var xa = m.xr[0], xb = m.xr[1], ya = m.yr[0], yb = m.yr[1];
    var lx = !!m.logx, ly = !!m.logy;
    function tx(v) { return lx ? Math.log(v) / Math.LN10 : v; }
    function ty(v) { return ly ? Math.log(Math.max(v, 1e-300)) / Math.LN10 : v; }
    var XA = tx(xa), XB = tx(xb), YA = ty(ya), YB = ty(yb);
    function X(v) { return x0 + (tx(v) - XA) / (XB - XA || 1) * (x1 - x0); }
    function Y(v) { return y1 - (ty(v) - YA) / (YB - YA || 1) * (y1 - y0); }
    function iX(px) { var t = XA + (px - x0) / (x1 - x0) * (XB - XA); return lx ? Math.pow(10, t) : t; }
    function iY(py) { var t = YA + (y1 - py) / (y1 - y0) * (YB - YA); return ly ? Math.pow(10, t) : t; }
    var i, j;
    /* bands (shaded x-ranges) */
    if (m.bands) for (i = 0; i < m.bands.length; i++) {
      var bd = m.bands[i], bx0 = Math.max(x0, X(bd.x0)), bx1 = Math.min(x1, X(bd.x1));
      if (bx1 > bx0) { ctx.fillStyle = bd.color; ctx.fillRect(bx0, y0, bx1 - bx0, y1 - y0); }
    }
    /* grid + ticks */
    var xt = m.xticks || (lx ? logTicks(xa, xb) : ticks(xa, xb, Math.max(3, Math.round((x1 - x0) / 70))));
    var yt = m.yticks || (ly ? logTicks(ya, yb) : ticks(ya, yb, Math.max(3, Math.round((y1 - y0) / 42))));
    ctx.lineWidth = 1;
    for (i = 0; i < xt.length; i++) { var gx = X(xt[i]); if (gx < x0 - 0.5 || gx > x1 + 0.5) continue; line(gx, y0, gx, y1, c.grid, 1); text((m.xfmt || tfmt)(xt[i]), gx, y1 + 11, c.muted, 10.5, 'center'); }
    for (i = 0; i < yt.length; i++) { var gy = Y(yt[i]); if (gy < y0 - 0.5 || gy > y1 + 0.5) continue; line(x0, gy, x1, gy, c.grid, 1); text((m.yfmt || tfmt)(yt[i]), x0 - 6, gy, c.muted, 10.5, 'right'); }
    /* zero line */
    if (!ly && ya < 0 && yb > 0) line(x0, Y(0), x1, Y(0), c.line2, 1);
    ctx.strokeStyle = c.line2; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    if (m.xlabel) text(m.xlabel, (x0 + x1) / 2, y1 + 27, c.muted, 11, 'center', 'middle', '600');
    if (m.ylabel) { ctx.save(); ctx.translate(rect.x + 11, (y0 + y1) / 2); ctx.rotate(-Math.PI / 2); text(m.ylabel, 0, 0, c.muted, 11, 'center', 'middle', '600'); ctx.restore(); }
    /* clip the data area */
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0 - 1, x1 - x0, y1 - y0 + 2); ctx.clip();
    if (m.hlines) for (i = 0; i < m.hlines.length; i++) { var hl = m.hlines[i]; line(x0, Y(hl.y), x1, Y(hl.y), hl.color || c.muted, hl.width || 1, hl.dash || [4, 4]); }
    if (m.curves) for (i = 0; i < m.curves.length; i++) {
      var cv = m.curves[i], pts = cv.pts, P = [];
      if (!pts && cv.fn) {
        pts = []; var nn = cv.n || 300;
        for (j = 0; j <= nn; j++) { var xv = lx ? Math.pow(10, XA + (XB - XA) * j / nn) : xa + (xb - xa) * j / nn; pts.push([xv, cv.fn(xv)]); }
      }
      for (j = 0; j < pts.length; j++) { var yv = pts[j][1]; P.push(isFinite(yv) && (!ly || yv > 0) ? [X(pts[j][0]), Y(yv)] : null); }
      if (cv.fill) {
        ctx.beginPath(); var started = false, lastX = null, firstX = null;
        for (j = 0; j < P.length; j++) { if (!P[j]) continue; if (!started) { ctx.moveTo(P[j][0], Y(cv.fillTo || (ly ? ya : 0))); firstX = P[j][0]; started = true; } ctx.lineTo(P[j][0], P[j][1]); lastX = P[j][0]; }
        if (started) { ctx.lineTo(lastX, Y(cv.fillTo || (ly ? ya : 0))); ctx.closePath(); ctx.fillStyle = cv.fill; ctx.fill(); }
      }
      if (cv.width !== 0) poly(P, cv.color || c.accent2, cv.width || 2, cv.dash);
    }
    if (m.vlines) for (i = 0; i < m.vlines.length; i++) {
      var vl = m.vlines[i], vx = X(vl.x);
      if (!isFinite(vx)) continue;
      line(vx, y0, vx, y1, vl.color || c.muted, vl.width || 1.2, vl.dash || [5, 4]);
    }
    if (m.markers) for (i = 0; i < m.markers.length; i++) { var mk = m.markers[i]; if (isFinite(mk.y)) dot(X(mk.x), Y(mk.y), mk.r || 4, mk.color || c.warn, c.bg); }
    ctx.restore();
    /* vline labels above the frame (staggered) */
    if (m.vlines) for (i = 0; i < m.vlines.length; i++) {
      var vl2 = m.vlines[i]; if (!vl2.label) continue;
      var vx2 = X(vl2.x); if (!(vx2 >= x0 - 1 && vx2 <= x1 + 1)) continue;
      text(vl2.label, vx2 + 3, y0 + 9 + 13 * (vl2.row || 0), vl2.color || c.muted, 10.5, vx2 > x1 - 60 ? 'right' : 'left', 'middle', '700');
    }
    if (m.markers) for (i = 0; i < m.markers.length; i++) { var mk2 = m.markers[i]; if (mk2.label && isFinite(mk2.y)) text(mk2.label, X(mk2.x) + 7, Y(mk2.y) - 9, mk2.color || c.warn, 11, 'left', 'middle', '700'); }
    /* legend */
    if (m.curves && m.legend !== false) {
      var lxp = x1 - 8, lyp = y0 + 10, labs = [];
      for (i = 0; i < m.curves.length; i++) if (m.curves[i].label) labs.push(m.curves[i]);
      if (labs.length) {
        ctx.font = font(11, '600');
        var wmax = 0; for (i = 0; i < labs.length; i++) wmax = Math.max(wmax, ctx.measureText(labs[i].label).width);
        var bw = wmax + 34, bh = labs.length * 16 + 8, bx = m.legendLeft ? x0 + 8 : lxp - bw;
        if (m.legendAt) { bx = x0 + (x1 - x0 - bw) * m.legendAt[0]; lyp = y0 + 4 + (y1 - y0 - bh) * m.legendAt[1]; }
        ctx.fillStyle = c.light ? 'rgba(255,255,255,0.85)' : 'rgba(17,18,20,0.8)'; rrect(bx, lyp - 4, bw, bh, 6); ctx.fill();
        for (i = 0; i < labs.length; i++) {
          var yy = lyp + 6 + 16 * i;
          line(bx + 7, yy, bx + 23, yy, labs[i].color || c.accent2, 2.4, labs[i].dash);
          text(labs[i].label, bx + 28, yy, c.text, 11, 'left', 'middle', '600');
        }
      }
    }
    return { X: X, Y: Y, iX: iX, iY: iY, x0: x0, x1: x1, y0: y0, y1: y1 };
  }
  function logTicks(a, b) {
    var out = [], e;
    for (e = Math.floor(Math.log(a) / Math.LN10); e <= Math.ceil(Math.log(b) / Math.LN10); e++) { var v = Math.pow(10, e); if (v >= a * 0.999 && v <= b * 1.001) out.push(v); }
    return out;
  }

  /* ---- raster helper: draw a W×H float field through a colour function ---- */
  var scratch = null;
  function raster(nx, ny, colorFn, dx, dy, dw, dh, smooth) {
    if (!scratch) scratch = document.createElement('canvas');
    if (scratch.width !== nx || scratch.height !== ny) { scratch.width = nx; scratch.height = ny; }
    var sc = scratch.getContext('2d', { willReadFrequently: true }), img = sc.createImageData(nx, ny), d = img.data, i, j, k = 0, rgb = [0, 0, 0];
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      colorFn(i, j, rgb);
      d[k] = rgb[0]; d[k + 1] = rgb[1]; d[k + 2] = rgb[2]; d[k + 3] = 255; k += 4;
    }
    sc.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = smooth !== false;
    ctx.drawImage(scratch, dx, dy, dw, dh);
  }

  /* top edge (CSS px) below which content is clear of the formula overlay,
     which wraps onto two lines on narrow screens */
  function topInset(min) {
    var f = document.getElementById('ov-formula'), vp = canvas && canvas.parentNode;
    if (!f || !vp || !f.offsetHeight) return min || 64;
    var b = f.getBoundingClientRect().bottom - vp.getBoundingClientRect().top + 8;
    return Math.max(min || 64, Math.round(b));
  }

  /* PNG snapshot of the canvas (used by ⤓ Save while an optics lab is active) */
  function capture() { ensure(); return canvas.toDataURL('image/png'); }
  function isActive() { return active; }

  /* ---- panel helpers shared by the optics labs --------------------------- */
  /* segmented control: [{v, label}], returns a node with .setVal(v) */
  function seg(opts, val, on) {
    var K = VF.UIKit, box = K.mk('div', { 'class': 'seg' }), btns = [];
    opts.forEach(function (o) {
      var b = K.button(o.label, val === o.v ? 'active' : '', function () {
        btns.forEach(function (bb) { bb.classList.remove('active'); }); b.classList.add('active'); on(o.v);
      });
      btns.push(b); box.appendChild(b);
    });
    box.setVal = function (v) { for (var i = 0; i < opts.length; i++) btns[i].classList.toggle('active', opts[i].v === v); };
    return box;
  }
  /* key/value readout grid: rows [[key, value, highlight?]] -> HTML */
  function roGrid(rows) {
    var h = '<div class="ro-grid">', i;
    for (i = 0; i < rows.length; i++) h += '<span class="k">' + rows[i][0] + '</span><span class="v' + (rows[i][2] ? ' hl' : '') + '">' + rows[i][1] + '</span>';
    return h + '</div>';
  }
  /* a lab contributes its help section in both languages at load time
     (core.js caches the English help after all scripts have loaded) */
  function addHelp(en, de) {
    var hb = document.getElementById('help-body');
    if (hb && en) hb.insertAdjacentHTML('beforeend', en);
    if (de && VF.I18n && VF.I18n.addHelpDE) VF.I18n.addHelpDE(de);
  }
  /* a lab merges its German strings */
  function i18n(dict) { if (VF.I18n && VF.I18n.extend) VF.I18n.extend(dict); }

  var OV = {
    seg: seg, roGrid: roGrid, addHelp: addHelp, i18n: i18n,
    ctx: null, canvas: null, W: 800, H: 600, dpr: 1,
    setActive: setActive, isActive: isActive, topInset: topInset, begin: begin, resize: resize, capture: capture,
    setPointer: function (h) { pointer = h; if (!h && canvas) canvas.style.cursor = 'default'; },
    setRender: function (fn) { renderFn = fn; },
    render: function () { if (active && renderFn) renderFn(); },
    col: col, font: font, line: line, poly: poly, arrow: arrow, text: text, textFit: textFit, wrap: wrap, pill: pill, note: note, rrect: rrect, card: card, dot: dot,
    angleArc: angleArc, spectrumStrip: spectrumStrip, plot: plot, ticks: ticks, tfmt: tfmt, raster: raster
  };
  VF.OptView = OV;

})(window.VF = window.VF || {});
