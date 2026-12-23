/* =============================================================================
 * ui/polar.js: the Polarization lab (Jones calculus in 3-D)
 * -----------------------------------------------------------------------------
 * A light wave travels along +x through up to three optical elements
 * (polariser, λ/4, λ/2, general retarder, optical rotator). The E-vector is
 * drawn as a comb of arrows along the beam, its tip traces the familiar
 * sine / helix / ellipse, and a screen at the end shows the polarisation
 * ellipse. Each segment's state is a Jones vector J; every element is a 2×2
 * Jones matrix (VF.Optics). The side panel shows the states on the Poincaré
 * sphere and the transmitted intensity as the last element is rotated
 * (Malus' law and its generalisations).
 *
 * Handedness (Gross §3.1.2): J = (1, −i)/√2 is RIGHT-circular (clockwise for
 * an observer facing the oncoming wave), J = (1, +i)/√2 is LEFT-circular.
 * World frame: beam along +x, Jones x → world y, Jones y → world z (up).
 * ========================================================================== */
(function (VF) {
  'use strict';

  var K = VF.UIKit, O = VF.Optics, OV = VF.OptView;
  var state = K.state, ctl = K.ctl;
  var mk = K.mk, fmt = K.fmt, T = K.T, sectionTitle = K.sectionTitle, field = K.field, sliderCtl = K.sliderCtl;
  var select = K.select, checkbox = K.checkbox, button = K.button, setFormula = K.setFormula, setStats = K.setStats, syncSlider = K.syncSlider;
  var DEG = Math.PI / 180, C = O.C;

  /* ---- German strings ------------------------------------------------------- */
  OV.i18n({
    /* element types */
    '— (empty)': '— (leer)',
    'linear polariser': 'Linearpolarisator',
    'λ/4 plate': 'λ/4-Plättchen',
    'λ/2 plate': 'λ/2-Plättchen',
    'retarder δ': 'Verzögerungsplatte δ',
    'optical rotator': 'optischer Rotator',
    /* presets */
    'Malus\' law': 'Gesetz von Malus',
    'Linear light hits an analyser at angle θ: only the projection E·cosθ passes, so I = I₀cos²θ (Malus). Rotate the analyser and watch the curve below.':
      'Linear polarisiertes Licht trifft unter dem Winkel θ auf einen Analysator: Nur die Projektion E·cosθ kommt durch, also I = I₀cos²θ (Malus). Drehe den Analysator und beobachte die Kurve unten.',
    'crossed polarisers': 'gekreuzte Polarisatoren',
    'Unpolarised light: the first polariser passes half of it; the second, at 90°, blocks everything. No light reaches the screen.':
      'Unpolarisiertes Licht: Der erste Polarisator lässt die Hälfte durch; der zweite, um 90° gedreht, sperrt alles. Kein Licht erreicht den Schirm.',
    'three polarisers': 'drei Polarisatoren',
    'The paradox: inserting a THIRD polariser at 45° between two crossed ones lets light through again: I = ½·cos²45°·cos²45° = 1/8. A polariser does not just filter, it re-projects the state.':
      'Das Paradox: Ein DRITTER Polarisator unter 45° zwischen zwei gekreuzten lässt wieder Licht durch: I = ½·cos²45°·cos²45° = 1/8. Ein Polarisator filtert nicht nur, er projiziert den Zustand neu.',
    'λ/4 → circular': 'λ/4 → zirkular',
    'A quarter-wave plate at 45° to the incoming linear polarisation splits it into equal fast and slow components and delays one by 90°: the E-vector now rotates, it is circularly polarised (a helix along the beam).':
      'Ein λ/4-Plättchen unter 45° zur einfallenden linearen Polarisation zerlegt sie in gleich große Komponenten längs schneller und langsamer Achse und verzögert eine um 90°: Der E-Vektor rotiert jetzt, das Licht ist zirkular polarisiert (eine Schraube entlang des Strahls).',
    'λ/2 rotates': 'λ/2 dreht',
    'A half-wave plate mirrors the polarisation at its fast axis: linear light at angle α leaves at 2θ − α. Here 0° → 60°.':
      'Ein λ/2-Plättchen spiegelt die Polarisation an seiner schnellen Achse: Lineares Licht unter dem Winkel α verlässt es unter 2θ − α. Hier 0° → 60°.',
    'circular → linear': 'zirkular → linear',
    'The reverse: a λ/4 plate turns circular light back into linear light (here at ±45°), which the analyser then passes or blocks completely; this is how you tell right from left circular.':
      'Umgekehrt: Ein λ/4-Plättchen macht aus zirkularem Licht wieder lineares (hier unter ±45°), das der Analysator dann ganz durchlässt oder ganz sperrt; so unterscheidet man rechts- von linkszirkular.',
    'optical activity': 'optische Aktivität',
    'A chiral medium (sugar solution, quartz along its axis) rotates the plane of polarisation by β ∝ concentration × length. The analyser set to β passes everything again (polarimetry).':
      'Ein chirales Medium (Zuckerlösung, Quarz längs der optischen Achse) dreht die Polarisationsebene um β ∝ Konzentration × Länge. Der auf β gestellte Analysator lässt wieder alles durch (Polarimetrie).',
    'elliptical': 'elliptisch',
    'A general retarder (δ = 60°) with its axis not at 45° produces ELLIPTICAL light: the tip of E runs on an ellipse. Linear and circular are the two limits.':
      'Eine allgemeine Verzögerungsplatte (δ = 60°), deren Achse nicht unter 45° steht, erzeugt ELLIPTISCHES Licht: Die Spitze von E läuft auf einer Ellipse. Linear und zirkular sind die beiden Grenzfälle.',
    /* state names */
    'unpolarised': 'unpolarisiert',
    'no light': 'kein Licht',
    'linear': 'linear',
    'left-circular': 'linkszirkular',
    'right-circular': 'rechtszirkular',
    'left-elliptical': 'linkselliptisch',
    'right-elliptical': 'rechtselliptisch',
    /* 3-D labels */
    'source': 'Quelle',
    'polariser': 'Polarisator',
    'retarder': 'Verzögerungsplatte',
    'rotator': 'Rotator',
    'fast': 'schnell',
    'screen': 'Schirm',
    /* panel canvases */
    '(left circ.)': '(linkszirk.)',
    '(right circ.)': '(rechtszirk.)',
    'in': 'ein',
    'S₁ = H−V, S₂ = ±45°, S₃ = L−R': 'S₁ = H−V, S₂ = ±45°, S₃ = L−R',
    'add an element to see I(θ)': 'Element hinzufügen, um I(θ) zu sehen',
    'angle θ of the last element': 'Winkel θ des letzten Elements',
    /* readout */
    'input': 'Eingang',
    'Output': 'Ausgang',
    'System matrix M = M_n ⋯ M₁': 'Systemmatrix M = M_n ⋯ M₁',
    '<b>Three polarisers.</b> Two crossed polarisers block everything, yet a third one <i>between</i> them at 45° lets 1/8 through. Each polariser projects onto its axis, and the middle one creates a component the last one can pass. Quantum mechanically: each photon is re-prepared by every measurement.':
      '<b>Drei Polarisatoren.</b> Zwei gekreuzte Polarisatoren sperren alles, doch ein dritter <i>dazwischen</i> unter 45° lässt 1/8 durch. Jeder Polarisator projiziert auf seine Achse, und der mittlere erzeugt eine Komponente, die der letzte passieren lässt. Quantenmechanisch: Jedes Photon wird durch jede Messung neu präpariert.',
    '<b>Extinction.</b> The light arrives polarised exactly perpendicular to the last transmission axis: the projection is zero. Rotate any element to let light through.':
      '<b>Auslöschung.</b> Das Licht kommt genau senkrecht zur letzten Durchlassrichtung polarisiert an: Die Projektion ist null. Drehe irgendein Element, um Licht durchzulassen.',
    '<b>Unpolarised light</b> changes its polarisation randomly on a time scale of the coherence time. Wave plates and rotators cannot polarise it; only a polariser can (and it always passes exactly half the power).':
      '<b>Unpolarisiertes Licht</b> ändert seine Polarisation zufällig auf der Zeitskala der Kohärenzzeit. Verzögerungsplatten und Rotatoren können es nicht polarisieren; das kann nur ein Polarisator (und er lässt immer genau die Hälfte der Leistung durch).',
    '<b>Circular light.</b> The λ/4 plate delays the slow component by a quarter period; equal fast and slow amplitudes then add to an E-vector of constant length that rotates once per period. Frozen in time it is a helix along the beam. Here it is':
      '<b>Zirkulares Licht.</b> Das λ/4-Plättchen verzögert die langsame Komponente um eine Viertelperiode; gleich große Amplituden längs schneller und langsamer Achse addieren sich dann zu einem E-Vektor konstanter Länge, der sich einmal pro Periode dreht. Zu einem festen Zeitpunkt ist das eine Schraube entlang des Strahls. Hier ist es',
    'LEFT-circular': 'LINKSzirkular',
    'RIGHT-circular': 'RECHTSzirkular',
    '(Gross: clockwise for an observer facing the wave = right).': '(Gross: im Uhrzeigersinn für einen Beobachter, der der Welle entgegenblickt = rechts).',
    '<b>Half-wave plate.</b> A delay of half a period flips the sign of the slow component: the polarisation is mirrored at the fast axis. Linear light at α leaves at 2θ − α, and circular light reverses its handedness.':
      '<b>λ/2-Plättchen.</b> Eine Verzögerung um eine halbe Periode kehrt das Vorzeichen der langsamen Komponente um: Die Polarisation wird an der schnellen Achse gespiegelt. Lineares Licht unter α verlässt es unter 2θ − α, und zirkulares Licht kehrt seine Händigkeit um.',
    '<b>Optical activity.</b> A chiral medium has slightly different indices for left- and right-circular light. Linear light is their sum, and the phase lag between them turns the plane of polarisation by β = π(n_L − n_R)d/λ.':
      '<b>Optische Aktivität.</b> Ein chirales Medium hat leicht verschiedene Brechungsindizes für links- und rechtszirkulares Licht. Lineares Licht ist ihre Summe, und der Phasenunterschied zwischen beiden dreht die Polarisationsebene um β = π(n_L − n_R)d/λ.',
    '<b>Malus\' law.</b> A polariser keeps only the component of E along its axis: E → E cos θ, so the intensity drops as I = I₀ cos²θ. The curve above sweeps the angle of the last element.':
      '<b>Gesetz von Malus.</b> Ein Polarisator behält nur die Komponente von E längs seiner Achse: E → E cos θ, die Intensität fällt also wie I = I₀ cos²θ. Die Kurve oben fährt den Winkel des letzten Elements ab.',
    '<b>Jones calculus.</b> The state is a complex 2-vector J = (E_x, E_y); every element is a 2×2 matrix, and the system is their product in order. Amplitude ratio and relative phase of the two components fix the polarisation ellipse; the intensity is |J|².':
      '<b>Jones-Formalismus.</b> Der Zustand ist ein komplexer 2-Vektor J = (E_x, E_y); jedes Element ist eine 2×2-Matrix, und das System ist ihr Produkt in Reihenfolge. Amplitudenverhältnis und relative Phase der beiden Komponenten legen die Polarisationsellipse fest; die Intensität ist |J|².',
    /* panel */
    'A light wave travels from left to right through up to three elements. The arrows are the <b>electric field E</b> along the beam, frozen at one instant and animated; the screen shows the <b>polarisation ellipse</b> traced by its tip. Each element is a 2×2 <b>Jones matrix</b>.':
      'Eine Lichtwelle läuft von links nach rechts durch bis zu drei Elemente. Die Pfeile sind das <b>elektrische Feld E</b> entlang des Strahls, als Momentaufnahme und animiert; der Schirm zeigt die <b>Polarisationsellipse</b>, die seine Spitze beschreibt. Jedes Element ist eine 2×2-<b>Jones-Matrix</b>.',
    'Incoming light': 'Einfallendes Licht',
    'State': 'Zustand',
    'angle / azimuth ψ (°)': 'Winkel / Azimut ψ (°)',
    'ellipticity χ (°)': 'Elliptizität χ (°)',
    '>0 left, <0 right': '>0 links, <0 rechts',
    'Optical elements': 'Optische Elemente',
    'retardance δ (°)': 'Verzögerung δ (°)',
    'Element': 'Element',
    'axis angle θ (°)': 'Achsenwinkel θ (°)',
    'rotation angle β (°)': 'Drehwinkel β (°)',
    'from horizontal': 'gegen die Horizontale',
    'E-field arrows': 'E-Feld-Pfeile',
    'tip curve (helix / sine)': 'Spitzenkurve (Schraube / Sinus)',
    'B-field (⊥ E)': 'B-Feld (⊥ E)',
    'Poincaré sphere': 'Poincaré-Kugel',
    'Every polarisation state is a point on this sphere: linear states on the equator, circular at the poles. A wave plate rotates the sphere about its axis; a polariser projects onto a point. (The same sphere as the Bloch sphere in the Spin lab.)':
      'Jeder Polarisationszustand ist ein Punkt auf dieser Kugel: lineare Zustände am Äquator, zirkulare an den Polen. Eine Verzögerungsplatte dreht die Kugel um ihre Achse; ein Polarisator projiziert auf einen Punkt. (Dieselbe Kugel wie die Bloch-Kugel im Spin-Labor.)',
    'Transmitted intensity': 'Transmittierte Intensität',
    'States': 'Zustände',
    /* overlays */
    'Jones calculus': 'Jones-Formalismus',
    'output state': 'Ausgangszustand',
    'beam along x, E in the y–z plane': 'Strahl längs x, E in der y–z-Ebene',
    'drag to orbit': 'ziehen zum Drehen'
  });

  OV.addHelp(
    '<h3>Polarization (Polarisation)</h3>' +
    '<p>A light wave runs along +x from the source through up to three optical elements to a screen. The arrows are the field <b>E</b> along the ' +
    'beam (optionally <b>B</b>), the magenta tip curve shows its shape (sine for linear, helix for circular light), and the screen shows the ' +
    'polarisation ellipse that is left. Each element is a 2×2 <b>Jones matrix</b>; the panel lists the state after every element, the system ' +
    'matrix, the path of the states on the <b>Poincaré sphere</b> and the transmitted intensity as the last element is rotated (Malus\' law and ' +
    'its generalisations).</p>' +
    '<p><b>Interact:</b> choose the incoming state, then set each element (linear polariser, λ/4 or λ/2 plate, general retarder δ, optical ' +
    'rotator) and its axis angle θ, measured from the horizontal. Presets cover Malus, crossed and three polarisers, λ/4 → circular and back, ' +
    'optical activity and elliptical light. Drag to orbit the 3-D view, <b>Space</b> pauses.</p>' +
    '<p><b>Handedness</b> (Gross): <code>J = (1, −i)/√2</code> is <b>right-circular</b>, i.e. the E-vector turns clockwise for an observer facing ' +
    'the oncoming wave; <code>(1, +i)/√2</code> is left-circular. Ellipticity χ &gt; 0 means left-handed.</p>' +
    '<p><b>Try this:</b> load <i>crossed polarisers</i> (dark screen), then set Element 2 to a linear polariser at 45°: light returns. ' +
    'Or load <i>λ/4 → circular</i> and rotate the plate away from 45°: the point on the Poincaré sphere leaves the pole and the light becomes elliptical.</p>',

    '<h3>Polarisation</h3>' +
    '<p>Eine Lichtwelle läuft längs +x von der Quelle durch bis zu drei optische Elemente auf einen Schirm. Die Pfeile sind das Feld <b>E</b> ' +
    'entlang des Strahls (wahlweise auch <b>B</b>), die magentafarbene Spitzenkurve zeigt seine Form (Sinus bei linearem, Schraube bei zirkularem ' +
    'Licht), und der Schirm zeigt die verbleibende Polarisationsellipse. Jedes Element ist eine 2×2-<b>Jones-Matrix</b>; das Panel listet den Zustand ' +
    'nach jedem Element, die Systemmatrix, den Weg der Zustände auf der <b>Poincaré-Kugel</b> und die transmittierte Intensität, während das ' +
    'letzte Element gedreht wird (Gesetz von Malus und seine Verallgemeinerungen).</p>' +
    '<p><b>Bedienung:</b> den einfallenden Zustand wählen, dann jedes Element einstellen (Linearpolarisator, λ/4- oder λ/2-Plättchen, allgemeine ' +
    'Verzögerungsplatte δ, optischer Rotator) samt Achsenwinkel θ gegen die Horizontale. Die Voreinstellungen zeigen Malus, gekreuzte und drei ' +
    'Polarisatoren, λ/4 → zirkular und zurück, optische Aktivität und elliptisches Licht. Ziehen dreht die 3-D-Ansicht, die <b>Leertaste</b> pausiert.</p>' +
    '<p><b>Händigkeit</b> (Gross): <code>J = (1, −i)/√2</code> ist <b>rechtszirkular</b>, d. h. der E-Vektor dreht sich für einen Beobachter, ' +
    'der der Welle entgegenblickt, im Uhrzeigersinn; <code>(1, +i)/√2</code> ist linkszirkular. Elliptizität χ &gt; 0 bedeutet linkshändig.</p>' +
    '<p><b>Probiere:</b> Lade <i>gekreuzte Polarisatoren</i> (dunkler Schirm) und setze dann Element 2 auf einen Linearpolarisator unter 45°: ' +
    'Das Licht kommt zurück. Oder lade <i>λ/4 → zirkular</i> und drehe das Plättchen von 45° weg: Der Punkt auf der Poincaré-Kugel verlässt den ' +
    'Pol, und das Licht wird elliptisch.</p>'
  );

  var viz;
  K.onInit(function (v) { viz = v; });

  /* ---- state ---------------------------------------------------------------- */
  var S = {
    input: 'lin', inAng: 0, inChi: 20,
    els: [{ type: 'pol', ang: 0, delta: 90 }, { type: 'none', ang: 45, delta: 90 }, { type: 'pol', ang: 60, delta: 90 }],
    t: 0, playing: true, speed: 1, arrows: true, tip: true, bfield: false, lam: 532
  };
  state.pl = S;

  var TYPES = [
    { v: 'none', label: '— (empty)' },
    { v: 'pol', label: 'linear polariser' },
    { v: 'qwp', label: 'λ/4 plate' },
    { v: 'hwp', label: 'λ/2 plate' },
    { v: 'ret', label: 'retarder δ' },
    { v: 'rot', label: 'optical rotator' }
  ];
  var PRESETS = [
    { name: 'Malus\' law', input: 'lin', inAng: 0, els: [['none'], ['none'], ['pol', 60]], desc: 'Linear light hits an analyser at angle θ: only the projection E·cosθ passes, so I = I₀cos²θ (Malus). Rotate the analyser and watch the curve below.' },
    { name: 'crossed polarisers', input: 'unpol', els: [['pol', 0], ['none'], ['pol', 90]], desc: 'Unpolarised light: the first polariser passes half of it; the second, at 90°, blocks everything. No light reaches the screen.' },
    { name: 'three polarisers', input: 'unpol', els: [['pol', 0], ['pol', 45], ['pol', 90]], desc: 'The paradox: inserting a THIRD polariser at 45° between two crossed ones lets light through again: I = ½·cos²45°·cos²45° = 1/8. A polariser does not just filter, it re-projects the state.' },
    { name: 'λ/4 → circular', input: 'lin', inAng: 0, els: [['none'], ['qwp', 45], ['none']], desc: 'A quarter-wave plate at 45° to the incoming linear polarisation splits it into equal fast and slow components and delays one by 90°: the E-vector now rotates, it is circularly polarised (a helix along the beam).' },
    { name: 'λ/2 rotates', input: 'lin', inAng: 0, els: [['none'], ['hwp', 30], ['none']], desc: 'A half-wave plate mirrors the polarisation at its fast axis: linear light at angle α leaves at 2θ − α. Here 0° → 60°.' },
    { name: 'circular → linear', input: 'circR', els: [['qwp', 0], ['none'], ['pol', 45]], desc: 'The reverse: a λ/4 plate turns circular light back into linear light (here at ±45°), which the analyser then passes or blocks completely; this is how you tell right from left circular.' },
    { name: 'optical activity', input: 'lin', inAng: 0, els: [['rot', 40], ['none'], ['pol', 40]], desc: 'A chiral medium (sugar solution, quartz along its axis) rotates the plane of polarisation by β ∝ concentration × length. The analyser set to β passes everything again (polarimetry).' },
    { name: 'elliptical', input: 'lin', inAng: 20, els: [['ret', 0, 60], ['none'], ['none']], desc: 'A general retarder (δ = 60°) with its axis not at 45° produces ELLIPTICAL light: the tip of E runs on an ellipse. Linear and circular are the two limits.' }
  ];

  /* ---- Jones physics ----------------------------------------------------------- */
  function inputJones() {
    var a = S.inAng * DEG, s2 = Math.SQRT1_2;
    if (S.input === 'circR') return [C(s2), C(0, -s2)];
    if (S.input === 'circL') return [C(s2), C(0, s2)];
    if (S.input === 'ellip') {
      /* ellipse with azimuth ψ = inAng, ellipticity χ = inChi (χ > 0: left, Gross) */
      var chi = S.inChi * DEG, c1 = Math.cos(chi), sn = Math.sin(chi);
      var ex = C(c1, 0), ey = C(0, sn);                   /* axes along x/y, then rotate by ψ */
      return O.jmul(O.jrot(a), [ex, ey]);
    }
    return [C(Math.cos(a)), C(Math.sin(a))];           /* linear (also the reference for 'unpol') */
  }
  function elMatrix(e) {
    var a = e.ang * DEG;
    if (e.type === 'pol') return O.jPolarizer(a);
    if (e.type === 'qwp') return O.jRetarder(a, Math.PI / 2);
    if (e.type === 'hwp') return O.jRetarder(a, Math.PI);
    if (e.type === 'ret') return O.jRetarder(a, e.delta * DEG);
    if (e.type === 'rot') return O.jRotator(a);
    return null;
  }
  function activeEls() { var out = [], i; for (i = 0; i < S.els.length; i++) if (S.els[i].type !== 'none') out.push(S.els[i]); return out; }
  /* states after each active element: [{J, I, unpol}] (segment 0 = input) */
  function chain(els) {
    els = els || activeEls();
    var J = inputJones(), unpol = S.input === 'unpol', I = 1, segs = [{ J: J, I: 1, unpol: unpol }], i;
    for (i = 0; i < els.length; i++) {
      var M = elMatrix(els[i]);
      if (unpol) {
        if (els[i].type === 'pol') {
          /* first polariser: half the power, fully polarised along its axis */
          var a = els[i].ang * DEG; I = 0.5;
          J = [C(Math.cos(a) * Math.SQRT1_2), C(Math.sin(a) * Math.SQRT1_2)];
          unpol = false;
        }
      } else { J = O.jmul(M, J); I = O.jIntensity(J); }
      segs.push({ J: J, I: unpol ? 1 : I, unpol: unpol });
    }
    return segs;
  }
  /* human-readable state name */
  function describe(seg) {
    if (seg.unpol) return T('unpolarised');
    if (seg.I < 1e-9) return T('no light');
    var e = O.ellipse(seg.J), chi = e.chi / DEG, psi = e.psi / DEG;
    if (Math.abs(chi) < 0.5) return T('linear') + ' ' + fmt(Math.round(psi * 10) / 10) + '°';
    if (Math.abs(Math.abs(chi) - 45) < 0.5) return chi > 0 ? T('left-circular') : T('right-circular');
    return (chi > 0 ? T('left-elliptical') : T('right-elliptical')) + ' (ψ ' + fmt(Math.round(psi)) + '°, χ ' + fmt(Math.round(chi)) + '°)';
  }

  /* ---- 3-D scene ------------------------------------------------------------- */
  var G = null;                        /* {group, shafts, heads, tips[], bArrows…} */
  var XA = -5.6, XB = 5.6, XSCREEN = 5.9, NARR = 92, KV = 2 * Math.PI / 1.7, AMP = 1.45;
  function elX(i, n) { return n <= 1 ? 0 : -3.2 + 6.4 * i / (n - 1); }
  function hex(c) { return (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255); }
  function label(text, color, scale) {
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d'), f = 'bold 40px system-ui, Arial, sans-serif';
    ctx.font = f; var w = Math.ceil(ctx.measureText(text).width) + 16; cv.width = w; cv.height = 54;
    ctx = cv.getContext('2d'); ctx.font = f; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color; ctx.fillText(text, w / 2, 28);
    var tex = new THREE.CanvasTexture(cv);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    var s = scale || 0.42; sp.scale.set(s * w / 54, s, 1);
    return sp;
  }
  function lineObj(pts, color, op) {
    var g = new THREE.BufferGeometry(), a = new Float32Array(pts.length * 3), i;
    for (i = 0; i < pts.length; i++) { a[3 * i] = pts[i][0]; a[3 * i + 1] = pts[i][1]; a[3 * i + 2] = pts[i][2]; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    return new THREE.Line(g, new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: op == null ? 1 : op }));
  }
  function build() {
    var root = viz.groupFunc, light = OV.col().light;
    var txt = light ? '#1b2330' : '#dfe5f0', muted = light ? 0x8592a8 : 0x55617a;
    var els = activeEls(), n = els.length, i, k;
    var grp = new THREE.Group(); root.add(grp);
    G = { group: grp, els: els, n: n };
    /* beam axis + a faint glow cylinder */
    grp.add(lineObj([[XA - 0.4, 0, 0], [XSCREEN, 0, 0]], muted, 0.9));
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, XSCREEN - XA, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: hex(O.lambdaRGB(S.lam)), transparent: true, opacity: 0.25, depthWrite: false }));
    beam.rotation.z = Math.PI / 2; beam.position.x = (XSCREEN + XA) / 2; grp.add(beam);
    /* source */
    var src = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), new THREE.MeshBasicMaterial({ color: hex(O.lambdaRGB(S.lam)) }));
    src.position.set(XA - 0.5, 0, 0); grp.add(src);
    var ls = label(T('source'), txt, 0.36); ls.position.set(XA - 0.5, 0, -0.75); grp.add(ls);
    /* elements */
    for (i = 0; i < n; i++) {
      var e = els[i], x = elX(i, n), a = e.ang * DEG;
      var col = e.type === 'pol' ? 0x8fa3c4 : e.type === 'rot' ? 0xb28dff : 0x4cc9f0;
      var disc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, e.type === 'rot' ? 0.9 : 0.06, 48, 1, false),
        new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: light ? 0.28 : 0.2, depthWrite: false, side: THREE.DoubleSide }));
      disc.rotation.z = Math.PI / 2; disc.position.x = x; grp.add(disc);
      /* rim */
      var rim = [];
      for (k = 0; k <= 64; k++) rim.push([x, 1.75 * Math.cos(2 * Math.PI * k / 64), 1.75 * Math.sin(2 * Math.PI * k / 64)]);
      grp.add(lineObj(rim, col, 0.9));
      /* axis: transmission axis (polariser, with grid lines) or fast axis (plates) */
      var ca = Math.cos(a), sa = Math.sin(a);
      if (e.type === 'pol') {
        for (k = -4; k <= 4; k++) {
          var off = k * 0.36, hl = Math.sqrt(Math.max(0, 1.75 * 1.75 - off * off));
          grp.add(lineObj([[x, ca * -hl - sa * off, sa * -hl + ca * off], [x, ca * hl - sa * off, sa * hl + ca * off]], col, 0.55));
        }
      }
      if (e.type !== 'rot') {
        var bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.7, 0.07), new THREE.MeshBasicMaterial({ color: e.type === 'pol' ? 0xffd166 : 0x4cc9f0 }));
        bar.position.x = x; bar.rotation.x = a; grp.add(bar);
      } else {
        /* curved arrow for the rotation sense */
        var arc = [];
        for (k = 0; k <= 30; k++) { var t = (e.ang >= 0 ? 1 : -1) * Math.max(0.3, Math.abs(a)) * k / 30 - 0.2; arc.push([x + 0.5, 2.05 * Math.cos(t + Math.PI / 2), 2.05 * Math.sin(t + Math.PI / 2)]); }
        grp.add(lineObj(arc, 0xb28dff, 1));
      }
      var name = e.type === 'pol' ? T('polariser') : e.type === 'qwp' ? 'λ/4' : e.type === 'hwp' ? 'λ/2' : e.type === 'ret' ? T('retarder') + ' δ=' + fmt(e.delta) + '°' : T('rotator');
      var lb = label(name + '  ' + fmt(e.ang) + '°', txt, 0.36); lb.position.set(x, 0, 2.35); grp.add(lb);
      if (e.type === 'qwp' || e.type === 'hwp' || e.type === 'ret') {
        var lf = label(T('fast'), '#4cc9f0', 0.28); lf.position.set(x, ca * 2.05, sa * 2.05); grp.add(lf);
      }
    }
    /* end screen */
    var scr = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), new THREE.MeshBasicMaterial({ color: light ? 0xffffff : 0x1a2030, transparent: true, opacity: light ? 0.85 : 0.75, side: THREE.DoubleSide, depthWrite: false }));
    scr.rotation.y = Math.PI / 2; scr.position.x = XSCREEN; grp.add(scr);
    var frameP = [[XSCREEN, -1.9, -1.9], [XSCREEN, 1.9, -1.9], [XSCREEN, 1.9, 1.9], [XSCREEN, -1.9, 1.9], [XSCREEN, -1.9, -1.9]];
    grp.add(lineObj(frameP, muted, 1));
    grp.add(lineObj([[XSCREEN + 0.01, -1.9, 0], [XSCREEN + 0.01, 1.9, 0]], muted, 0.5));
    grp.add(lineObj([[XSCREEN + 0.01, 0, -1.9], [XSCREEN + 0.01, 0, 1.9]], muted, 0.5));
    var lsc = label(T('screen'), txt, 0.36); lsc.position.set(XSCREEN, 0, 2.35); grp.add(lsc);
    /* screen glow ∝ transmitted intensity */
    G.glow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), new THREE.MeshBasicMaterial({ color: hex(O.lambdaRGB(S.lam)), transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
    G.glow.rotation.y = Math.PI / 2; G.glow.position.x = XSCREEN - 0.01; grp.add(G.glow);
    /* the polarisation ellipse on the screen (static per state) */
    G.ellipse = lineObj([[0, 0, 0], [0, 0, 0]], light ? 0x1b2330 : 0xffffff, 0.95); grp.add(G.ellipse);
    G.eArrow = null;
    /* E arrows as instanced cylinders + cones */
    var shaftG = new THREE.CylinderGeometry(0.028, 0.028, 1, 6, 1); shaftG.translate(0, 0.5, 0);
    var headG = new THREE.ConeGeometry(0.075, 0.2, 10); headG.translate(0, -0.1, 0);
    var eCol = hex(O.lambdaRGB(S.lam));
    G.shafts = new THREE.InstancedMesh(shaftG, new THREE.MeshLambertMaterial({ color: eCol }), NARR);
    G.heads = new THREE.InstancedMesh(headG, new THREE.MeshLambertMaterial({ color: eCol }), NARR);
    grp.add(G.shafts); grp.add(G.heads);
    G.bShafts = new THREE.InstancedMesh(shaftG, new THREE.MeshLambertMaterial({ color: 0x6ba6ff, transparent: true, opacity: 0.6 }), NARR);
    grp.add(G.bShafts);
    /* the tip curve (one per segment so it breaks at the elements) */
    G.tips = [];
    for (k = 0; k <= n; k++) {
      var tg = new THREE.BufferGeometry();
      tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NARR * 3), 3));
      tg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 12);   /* fixed: positions change every frame */
      var tl = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: light ? 0xc2189b : 0xff5cc8, transparent: true, opacity: 0.95 }));
      tl.frustumCulled = false; grp.add(tl); G.tips.push(tl);
    }
    /* the arrow on the screen (current E) */
    G.scrShaft = new THREE.Mesh(shaftG, new THREE.MeshBasicMaterial({ color: light ? 0xc2189b : 0xff5cc8 }));
    G.scrHead = new THREE.Mesh(headG, new THREE.MeshBasicMaterial({ color: light ? 0xc2189b : 0xff5cc8 }));
    grp.add(G.scrShaft); grp.add(G.scrHead);
    G.segs = chain(els);
    G.bounds = [XA]; for (i = 0; i < n; i++) G.bounds.push(elX(i, n)); G.bounds.push(XSCREEN);
    /* ellipse on the screen */
    var last = G.segs[G.segs.length - 1], ep = [];
    if (!last.unpol) for (k = 0; k <= 96; k++) { var ph = 2 * Math.PI * k / 96, E = fieldAt(last.J, ph); ep.push([XSCREEN + 0.02, E[0] * AMP, E[1] * AMP]); }
    else for (k = 0; k <= 96; k++) { var ph2 = 2 * Math.PI * k / 96; ep.push([XSCREEN + 0.02, Math.cos(ph2) * AMP, Math.sin(ph2) * AMP]); }
    grp.remove(G.ellipse);
    G.ellipse = lineObj(ep, light ? 0x1b2330 : 0xffffff, last.unpol ? 0.25 : 0.95); grp.add(G.ellipse);
    G.glow.material.opacity = 0.08 + 0.42 * Math.min(1, last.I);
  }
  /* real field (Ey, Ez) of Jones vector J at phase φ = kx − ωt */
  function fieldAt(J, ph) { var c = Math.cos(ph), s = Math.sin(ph); return [J[0].re * c - J[0].im * s, J[1].re * c - J[1].im * s]; }
  /* random but smooth polarisation angle for unpolarised light, function of (x − ct) */
  function randAngle(u) {
    return 2.1 * Math.sin(0.83 * u) + 1.7 * Math.sin(1.91 * u + 1.3) + 1.1 * Math.sin(3.7 * u + 0.4);
  }
  var tmpM = null, tmpQ = null, tmpV = null, tmpS = null, UPV = null;
  function setArrow(mesh, idx, x, ey, ez, len) {
    if (!tmpM) { tmpM = new THREE.Matrix4(); tmpQ = new THREE.Quaternion(); tmpV = new THREE.Vector3(); tmpS = new THREE.Vector3(); UPV = new THREE.Vector3(0, 1, 0); }
    var L = Math.sqrt(ey * ey + ez * ez);
    if (L < 1e-4) { tmpM.makeScale(0, 0, 0); mesh.setMatrixAt(idx, tmpM); return; }
    tmpV.set(0, ey / L, ez / L); tmpQ.setFromUnitVectors(UPV, tmpV);
    tmpS.set(1, len == null ? L : len, 1);
    tmpM.compose(new THREE.Vector3(x, 0, 0), tmpQ, tmpS);
    mesh.setMatrixAt(idx, tmpM);
  }
  function setHead(mesh, idx, x, ey, ez) {
    var L = Math.sqrt(ey * ey + ez * ez);
    if (L < 0.08) { tmpM.makeScale(0, 0, 0); mesh.setMatrixAt(idx, tmpM); return; }
    tmpV.set(0, ey / L, ez / L); tmpQ.setFromUnitVectors(UPV, tmpV);
    tmpS.set(1, 1, 1);
    tmpM.compose(new THREE.Vector3(x, ey, ez), tmpQ, tmpS);
    mesh.setMatrixAt(idx, tmpM);
  }
  function update() {
    if (!G) return;
    viz.invalidate();                  /* the arrows below are moved in place: tell the renderer the picture changed */
    var segs = G.segs, b = G.bounds, i, wt = 2 * Math.PI * S.t;
    var cnt = [], k2;
    for (k2 = 0; k2 < G.tips.length; k2++) cnt.push(0);
    for (i = 0; i < NARR; i++) {
      var x = XA + (XSCREEN - XA) * (i + 0.5) / NARR, s = 0;
      while (s < b.length - 2 && x > b[s + 1]) s++;
      var seg = segs[s], ph = KV * x - wt, E;
      if (seg.unpol) { var an = randAngle(x - wt / KV), cc = Math.cos(ph); E = [Math.cos(an) * cc, Math.sin(an) * cc]; }
      else E = fieldAt(seg.J, ph);
      var ey = E[0] * AMP, ez = E[1] * AMP;
      if (S.arrows) { setArrow(G.shafts, i, x, ey, ez); setHead(G.heads, i, x, ey, ez); }
      else { setArrow(G.shafts, i, x, 0, 0); setHead(G.heads, i, x, 0, 0); }
      /* B ⊥ E (B = k̂ × E / c): rotate (ey, ez) by +90° about x */
      if (S.bfield && !seg.unpol) setArrow(G.bShafts, i, x, -ez * 0.7, ey * 0.7); else setArrow(G.bShafts, i, x, 0, 0);
      /* tip curve: one polyline per segment, so it breaks at the elements */
      var ta = G.tips[s].geometry.attributes.position.array, ci = cnt[s]++;
      ta[3 * ci] = x; ta[3 * ci + 1] = ey; ta[3 * ci + 2] = ez;
    }
    for (k2 = 0; k2 < G.tips.length; k2++) {
      G.tips[k2].geometry.setDrawRange(0, cnt[k2]);
      G.tips[k2].geometry.attributes.position.needsUpdate = true;
      G.tips[k2].visible = S.tip && cnt[k2] > 1;
    }
    G.shafts.instanceMatrix.needsUpdate = true; G.heads.instanceMatrix.needsUpdate = true; G.bShafts.instanceMatrix.needsUpdate = true;
    /* the screen arrow */
    var last = segs[segs.length - 1], Es;
    if (last.unpol) { var an2 = randAngle(XSCREEN - wt / KV), c2 = Math.cos(KV * XSCREEN - wt); Es = [Math.cos(an2) * c2, Math.sin(an2) * c2]; }
    else Es = fieldAt(last.J, KV * XSCREEN - wt);
    var sy = Es[0] * AMP, sz = Es[1] * AMP, Ls = Math.sqrt(sy * sy + sz * sz);
    if (Ls > 0.05) {
      if (!tmpM) setArrow(G.shafts, 0, 0, 0, 0);
      tmpV.set(0, sy / Ls, sz / Ls); tmpQ.setFromUnitVectors(UPV, tmpV);
      G.scrShaft.position.set(XSCREEN + 0.03, 0, 0); G.scrShaft.quaternion.copy(tmpQ); G.scrShaft.scale.set(1.3, Ls, 1.3);
      G.scrHead.position.set(XSCREEN + 0.03, sy, sz); G.scrHead.quaternion.copy(tmpQ); G.scrHead.scale.set(1.3, 1.3, 1.3);
      G.scrShaft.visible = G.scrHead.visible = true;
    } else G.scrShaft.visible = G.scrHead.visible = false;
  }

  /* ---- panel canvases: Poincaré sphere and the intensity curve ---------------- */
  function sizeCanvas(cv, w, h) {
    var d = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    var c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); return c;
  }
  function drawPoincare() {
    var cv = ctl.plSphere; if (!cv) return;
    var w = cv.parentNode.clientWidth || 300, h = 230, c = sizeCanvas(cv, w, h), col = OV.col();
    c.clearRect(0, 0, w, h);
    var R = 80, cx = w / 2, cy = h / 2 - 5, az = -0.75, el = 0.32;
    /* orthographic projection: S1 → x-ish, S2 → depth, S3 → up */
    function P(s) {
      var x = s[0] * Math.cos(az) - s[1] * Math.sin(az), yv = s[0] * Math.sin(az) + s[1] * Math.cos(az);
      var y2 = yv * Math.sin(el) + s[2] * Math.cos(el), dz = yv * Math.cos(el) - s[2] * Math.sin(el);
      return [cx + R * x, cy - R * y2, dz];
    }
    c.lineWidth = 1;
    c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.fillStyle = col.light ? 'rgba(53,100,214,0.05)' : 'rgba(91,140,255,0.07)'; c.fill(); c.strokeStyle = col.line2; c.stroke();
    function ring(fn, color, dashBack) {
      var k, p, prev = null;
      for (k = 0; k <= 96; k++) {
        p = P(fn(2 * Math.PI * k / 96));
        if (prev) { c.beginPath(); c.moveTo(prev[0], prev[1]); c.lineTo(p[0], p[1]); c.strokeStyle = color; c.globalAlpha = p[2] > 0 && dashBack ? 0.3 : 0.9; c.stroke(); }
        prev = p;
      }
      c.globalAlpha = 1;
    }
    ring(function (a) { return [Math.cos(a), Math.sin(a), 0]; }, col.muted, true);       /* equator: linear */
    ring(function (a) { return [Math.cos(a), 0, Math.sin(a)]; }, col.line2, true);
    ring(function (a) { return [0, Math.cos(a), Math.sin(a)]; }, col.line2, true);
    function lab(s, txt, color) { var p = P(s); c.font = '600 11px system-ui, sans-serif'; c.fillStyle = color || col.muted; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, p[0], p[1]); }
    lab([1.22, 0, 0], 'H 0°'); lab([-1.22, 0, 0], 'V 90°'); lab([0, 1.25, 0], '+45°'); lab([0, -1.25, 0], '−45°');
    lab([0, 0, 1.18], 'L ' + T('(left circ.)'), col.text); lab([0, 0, -1.18], 'R ' + T('(right circ.)'), col.text);
    /* states after each element */
    var segs = chain(), pts = [], i;
    for (i = 0; i < segs.length; i++) {
      if (segs[i].unpol || segs[i].I < 1e-9) { pts.push(null); continue; }
      var st = O.stokes(segs[i].J);
      pts.push(P([st[1] / st[0], st[2] / st[0], st[3] / st[0]]));
    }
    var colors = [col.muted, col.warn, col.accent2, col.pink];
    for (i = 1; i < pts.length; i++) if (pts[i - 1] && pts[i]) {
      c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]);
      c.setLineDash([3, 3]); c.strokeStyle = col.muted; c.stroke(); c.setLineDash([]);
    }
    for (i = 0; i < pts.length; i++) {
      if (!pts[i]) continue;
      c.beginPath(); c.arc(pts[i][0], pts[i][1], i === pts.length - 1 ? 6 : 4.5, 0, 2 * Math.PI);
      c.fillStyle = colors[Math.min(i, 3)]; c.fill(); c.strokeStyle = col.bg; c.lineWidth = 1.5; c.stroke();
      c.font = '700 10.5px system-ui, sans-serif'; c.fillStyle = colors[Math.min(i, 3)]; c.textAlign = 'left';
      c.fillText(i === 0 ? T('in') : String(i), pts[i][0] + 7, pts[i][1] - 7);
    }
    c.font = '600 10.5px system-ui, sans-serif'; c.fillStyle = col.muted; c.textAlign = 'left';
    c.fillText(T('S₁ = H−V, S₂ = ±45°, S₃ = L−R'), 6, h - 8);
  }
  function drawMalus() {
    var cv = ctl.plMalus; if (!cv) return;
    var w = cv.parentNode.clientWidth || 300, h = 150, c = sizeCanvas(cv, w, h), col = OV.col();
    c.clearRect(0, 0, w, h);
    var els = activeEls();
    if (!els.length) { c.fillStyle = col.muted; c.font = '12px system-ui'; c.fillText(T('add an element to see I(θ)'), 10, 30); return; }
    var lastIdx = els.length - 1, orig = els[lastIdx].ang, pts = [], k, I0 = 1;
    var x0 = 34, x1 = w - 8, y0 = 10, y1 = h - 26;
    for (k = 0; k <= 180; k++) {
      els[lastIdx].ang = k;
      var sg = chain(els), I = sg[sg.length - 1].unpol ? 1 : sg[sg.length - 1].I;
      pts.push([x0 + (x1 - x0) * k / 180, y1 - (y1 - y0) * I]);
    }
    els[lastIdx].ang = orig;
    c.strokeStyle = col.line2; c.lineWidth = 1; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    c.font = '10.5px system-ui'; c.fillStyle = col.muted; c.textAlign = 'right'; c.textBaseline = 'middle';
    c.fillText('1', x0 - 4, y0); c.fillText('½', x0 - 4, (y0 + y1) / 2); c.fillText('0', x0 - 4, y1);
    c.textAlign = 'center';
    for (k = 0; k <= 180; k += 45) c.fillText(k + '°', x0 + (x1 - x0) * k / 180, y1 + 10);
    c.fillText(T('angle θ of the last element'), (x0 + x1) / 2, h - 5);
    c.beginPath(); for (k = 0; k < pts.length; k++) { if (k) c.lineTo(pts[k][0], pts[k][1]); else c.moveTo(pts[k][0], pts[k][1]); }
    c.strokeStyle = col.accent2; c.lineWidth = 2; c.stroke();
    var a = ((orig % 180) + 180) % 180, segs = chain(), Ic = segs[segs.length - 1].unpol ? 1 : segs[segs.length - 1].I;
    var mx = x0 + (x1 - x0) * a / 180, my = y1 - (y1 - y0) * Ic;
    c.beginPath(); c.moveTo(mx, y0); c.lineTo(mx, y1); c.strokeStyle = col.warn; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(mx, my, 4.5, 0, 2 * Math.PI); c.fillStyle = col.warn; c.fill();
    c.textAlign = 'left'; c.fillStyle = col.text; c.font = '600 11px system-ui';
    c.fillText('I/I₀ = ' + Ic.toFixed(3), Math.min(mx + 6, x1 - 80), Math.max(y0 + 8, my - 10));
  }

  /* ---- readout + explanation ----------------------------------------------- */
  function cfmt(z) {
    var re = Math.abs(z.re) < 5e-4 ? 0 : z.re, im = Math.abs(z.im) < 5e-4 ? 0 : z.im;
    if (im === 0) return fmt(Math.round(re * 1000) / 1000);
    if (re === 0) return fmt(Math.round(im * 1000) / 1000) + 'i';
    return fmt(Math.round(re * 1000) / 1000) + (im < 0 ? '−' : '+') + fmt(Math.round(Math.abs(im) * 1000) / 1000) + 'i';
  }
  function sfmt(v) { return fmt(Math.abs(v) < 5e-4 ? 0 : v); }   /* rounding noise such as 5.55e-17 reads 0 */
  function readout() {
    if (!ctl.plReadout) return;
    var segs = chain(), els = activeEls(), rows = [], i;
    rows.push([T('input'), describe(segs[0]) + (segs[0].unpol ? '' : ' · J = (' + cfmt(segs[0].J[0]) + ', ' + cfmt(segs[0].J[1]) + ')')]);
    for (i = 1; i < segs.length; i++) {
      var e = els[i - 1], nm = e.type === 'pol' ? T('polariser') : e.type === 'qwp' ? 'λ/4' : e.type === 'hwp' ? 'λ/2' : e.type === 'ret' ? T('retarder') : T('rotator');
      rows.push([i + '. ' + nm + ' ' + fmt(e.ang) + '°', describe(segs[i]) + ' · I = ' + segs[i].I.toFixed(3), i === segs.length - 1]);
    }
    var html = OV.roGrid(rows), last = segs[segs.length - 1];
    if (!last.unpol && last.I > 1e-9) {
      var st = O.stokes(last.J);
      html += '<div class="ro-sub">' + T('Output') + '</div>' + OV.roGrid([
        ['J_out', '(' + cfmt(last.J[0]) + ', ' + cfmt(last.J[1]) + ')'],
        ['Stokes S₁,S₂,S₃ / S₀', sfmt(st[1] / st[0]) + ', ' + sfmt(st[2] / st[0]) + ', ' + sfmt(st[3] / st[0])]
      ]);
    }
    if (els.length) {
      var M = elMatrix(els[0]); for (i = 1; i < els.length; i++) M = O.jmm(elMatrix(els[i]), M);
      html += '<div class="ro-sub">' + T('System matrix M = M_n ⋯ M₁') + '</div><table class="mat-out"><tr><td>' + cfmt(M[0][0]) + '</td><td>' + cfmt(M[0][1]) + '</td></tr><tr><td>' + cfmt(M[1][0]) + '</td><td>' + cfmt(M[1][1]) + '</td></tr></table>';
    }
    html += '<div class="explain">' + explain(segs, els) + '</div>';
    ctl.plReadout.innerHTML = html;
  }
  function explain(segs, els) {
    var last = segs[segs.length - 1], i;
    var npol = 0; for (i = 0; i < els.length; i++) if (els[i].type === 'pol') npol++;
    if (S.input === 'unpol' && npol === 3 && last.I > 0.1 && last.I < 0.15) return T('<b>Three polarisers.</b> Two crossed polarisers block everything, yet a third one <i>between</i> them at 45° lets 1/8 through. Each polariser projects onto its axis, and the middle one creates a component the last one can pass. Quantum mechanically: each photon is re-prepared by every measurement.');
    if (last.I < 1e-6 && els.length) return T('<b>Extinction.</b> The light arrives polarised exactly perpendicular to the last transmission axis: the projection is zero. Rotate any element to let light through.');
    if (S.input === 'unpol' && npol === 0) return T('<b>Unpolarised light</b> changes its polarisation randomly on a time scale of the coherence time. Wave plates and rotators cannot polarise it; only a polariser can (and it always passes exactly half the power).');
    var e = O.ellipse(last.J), chi = e.chi / DEG;
    for (i = 0; i < els.length; i++) if (els[i].type === 'qwp' && Math.abs(Math.abs(chi) - 45) < 1) return T('<b>Circular light.</b> The λ/4 plate delays the slow component by a quarter period; equal fast and slow amplitudes then add to an E-vector of constant length that rotates once per period. Frozen in time it is a helix along the beam. Here it is') + ' ' + (chi > 0 ? T('LEFT-circular') : T('RIGHT-circular')) + ' ' + T('(Gross: clockwise for an observer facing the wave = right).');
    for (i = 0; i < els.length; i++) if (els[i].type === 'hwp') return T('<b>Half-wave plate.</b> A delay of half a period flips the sign of the slow component: the polarisation is mirrored at the fast axis. Linear light at α leaves at 2θ − α, and circular light reverses its handedness.');
    for (i = 0; i < els.length; i++) if (els[i].type === 'rot') return T('<b>Optical activity.</b> A chiral medium has slightly different indices for left- and right-circular light. Linear light is their sum, and the phase lag between them turns the plane of polarisation by β = π(n_L − n_R)d/λ.');
    if (npol >= 1 && Math.abs(chi) < 1) return T('<b>Malus\' law.</b> A polariser keeps only the component of E along its axis: E → E cos θ, so the intensity drops as I = I₀ cos²θ. The curve above sweeps the angle of the last element.');
    return T('<b>Jones calculus.</b> The state is a complex 2-vector J = (E_x, E_y); every element is a 2×2 matrix, and the system is their product in order. Amplitude ratio and relative phase of the two components fix the polarisation ellipse; the intensity is |J|².');
  }

  /* ---- panel ------------------------------------------------------------------ */
  var elRows = [];
  function buildPanel() {
    var panel = mk('div', { 'class': 'panel-body' });
    panel.appendChild(mk('div', { 'class': 'note', html: T('A light wave travels from left to right through up to three elements. The arrows are the <b>electric field E</b> along the beam, frozen at one instant and animated; the screen shows the <b>polarisation ellipse</b> traced by its tip. Each element is a 2×2 <b>Jones matrix</b>.') }));
    panel.appendChild(sectionTitle('Presets'));
    var pb = mk('div', { 'class': 'presets' });
    PRESETS.forEach(function (p) { pb.appendChild(button(p.name, 'preset', function () { applyPreset(p); })); });
    panel.appendChild(pb);
    ctl.plDesc = mk('div', { 'class': 'preset-desc' });
    panel.appendChild(ctl.plDesc);

    panel.appendChild(sectionTitle('Incoming light'));
    ctl.plInput = select([
      { v: 'lin', label: 'linear' }, { v: 'circR', label: 'right-circular' }, { v: 'circL', label: 'left-circular' },
      { v: 'ellip', label: 'elliptical' }, { v: 'unpol', label: 'unpolarised' }
    ], S.input, function (v) { S.input = v; syncInputs(); changed(); });
    panel.appendChild(field('State', ctl.plInput));
    ctl.plInAngBox = mk('div');
    ctl.plInAng = sliderCtl(-90, 90, 1, S.inAng, function (v) { S.inAng = v; changed(); });
    ctl.plInAngBox.appendChild(field('angle / azimuth ψ (°)', ctl.plInAng.node));
    panel.appendChild(ctl.plInAngBox);
    ctl.plChiBox = mk('div');
    ctl.plChi = sliderCtl(-45, 45, 1, S.inChi, function (v) { S.inChi = v; changed(); });
    ctl.plChiBox.appendChild(field('ellipticity χ (°)', ctl.plChi.node, '>0 left, <0 right'));
    panel.appendChild(ctl.plChiBox);

    panel.appendChild(sectionTitle('Optical elements'));
    elRows = [];
    S.els.forEach(function (e, i) {
      var box = mk('div', { 'class': 'part-row' });
      var sel = select(TYPES, e.type, function (v) { e.type = v; syncInputs(); changed(); });
      var ang = sliderCtl(-90, 180, 1, e.ang, function (v) { e.ang = v; changed(); });
      var del = sliderCtl(0, 360, 1, e.delta, function (v) { e.delta = v; changed(); });
      var delBox = mk('div', {}, [field('retardance δ (°)', del.node)]);
      box.appendChild(field(T('Element') + ' ' + (i + 1), sel));
      var angBox = mk('div', {}, [field('axis angle θ (°)', ang.node, 'from horizontal')]);
      box.appendChild(angBox); box.appendChild(delBox);
      panel.appendChild(box);
      elRows.push({ sel: sel, ang: ang, del: del, delBox: delBox, angBox: angBox });
    });

    panel.appendChild(sectionTitle('Display'));
    panel.appendChild(field('', checkbox('E-field arrows', S.arrows, function (v) { S.arrows = v; update(); })));
    panel.appendChild(field('', checkbox('tip curve (helix / sine)', S.tip, function (v) { S.tip = v; update(); })));
    panel.appendChild(field('', checkbox('B-field (⊥ E)', S.bfield, function (v) { S.bfield = v; update(); })));
    ctl.plSpeed = sliderCtl(0.1, 2, 0.05, S.speed, function (v) { S.speed = v; });
    panel.appendChild(field('animation speed', ctl.plSpeed.node));
    ctl.plPlay = button('❚❚ Pause', 'wide active', togglePlay);
    panel.appendChild(ctl.plPlay);

    panel.appendChild(sectionTitle('Poincaré sphere'));
    ctl.plSphere = mk('canvas', { style: 'width:100%;height:230px;display:block' });
    panel.appendChild(mk('div', {}, [ctl.plSphere]));
    panel.appendChild(mk('div', { 'class': 'muted small', html: T('Every polarisation state is a point on this sphere: linear states on the equator, circular at the poles. A wave plate rotates the sphere about its axis; a polariser projects onto a point. (The same sphere as the Bloch sphere in the Spin lab.)') }));
    panel.appendChild(sectionTitle('Transmitted intensity'));
    ctl.plMalus = mk('canvas', { style: 'width:100%;height:150px;display:block' });
    panel.appendChild(mk('div', {}, [ctl.plMalus]));
    panel.appendChild(sectionTitle('States'));
    ctl.plReadout = mk('div', { 'class': 'readout' });
    panel.appendChild(ctl.plReadout);
    syncInputs();
    return panel;
  }
  function syncInputs() {
    if (!ctl.plInput) return;
    ctl.plInput.value = S.input;
    ctl.plInAngBox.style.display = (S.input === 'lin' || S.input === 'ellip') ? '' : 'none';
    ctl.plChiBox.style.display = S.input === 'ellip' ? '' : 'none';
    syncSlider(ctl.plInAng, S.inAng); syncSlider(ctl.plChi, S.inChi);
    for (var i = 0; i < elRows.length; i++) {
      var e = S.els[i], r = elRows[i];
      r.sel.value = e.type; syncSlider(r.ang, e.ang); syncSlider(r.del, e.delta);
      r.delBox.style.display = e.type === 'ret' ? '' : 'none';
      r.angBox.style.display = e.type === 'none' ? 'none' : '';
      /* a rotator has no axis: its one number is the angle it turns the plane by */
      var lab = r.angBox.querySelector('.ctl-label'), isRot = e.type === 'rot';
      if (lab && lab.firstChild) lab.firstChild.nodeValue = T(isRot ? 'rotation angle β (°)' : 'axis angle θ (°)');
      if (lab && lab.lastChild !== lab.firstChild) lab.lastChild.style.display = isRot ? 'none' : '';
    }
  }
  function applyPreset(p) {
    S.input = p.input; if (p.inAng != null) S.inAng = p.inAng;
    for (var i = 0; i < 3; i++) {
      var d = p.els[i] || ['none'];
      S.els[i].type = d[0]; if (d[1] != null) S.els[i].ang = d[1]; if (d[2] != null) S.els[i].delta = d[2];
    }
    syncInputs();
    ctl.plDesc.innerHTML = '<b>' + T(p.name) + '</b>: ' + T(p.desc);
    changed();
  }
  function changed() {
    if (state.mode !== 'polar') return;
    viz.clearFunc(); build(); update(); readout(); drawPoincare(); drawMalus(); overlays();
  }
  function overlays() {
    var segs = chain(), last = segs[segs.length - 1];
    setFormula(T('Jones calculus') + ': <b>J_out = M_n ⋯ M₂ M₁ J_in</b> &nbsp;·&nbsp; I = |J|² &nbsp;·&nbsp; ' + T('output state') + ': ' + describe(last));
    setStats('I/I₀ = ' + (last.unpol ? '1' : last.I.toFixed(3)) + ' · ' + T('beam along x, E in the y–z plane'));
  }
  function syncPlay() { if (!ctl.plPlay) return; ctl.plPlay.textContent = S.playing ? T('❚❚ Pause') : T('▶ Animate'); ctl.plPlay.classList.toggle('active', S.playing); }
  function togglePlay() { S.playing = !S.playing; syncPlay(); }
  /* the bench is long and low: on a narrow or portrait view the camera steps
     back until source and screen both fit (the distance was tuned for ~1.3:1) */
  function resetView() {
    var asp = (viz.camera && viz.camera.aspect) || 1.3;
    viz.controls.setView({ theta: -0.72, phi: 1.2, radius: 12.5 * Math.max(1, 1.3 / asp), target: new THREE.Vector3(0.9, 0, -0.2) });
  }

  K.lab({
    key: 'polar', label: 'Polarization',
    panel: buildPanel,
    refresh: function () { syncInputs(); syncPlay(); },
    enter: function () {
      viz.setHelpersVisible(false);
      K.hideColorbar();
      if (!G) resetView();             /* not on a theme / language switch (no leave in between) */
      syncPlay();
      changed();
    },
    leave: function () { viz.setHelpersVisible(state.showHelpers !== false); G = null; },
    resetView: resetView,
    togglePlay: togglePlay,
    frame: function () {
      if (!S.playing || !G) return;
      S.t += 0.006 * S.speed;
      update();
    }
  });

  /* ---- self-tests -------------------------------------------------------------- */
  VF.extraTests = VF.extraTests || [];
  VF.extraTests.push(function (ok, approx) {
    var keep = JSON.stringify(S);
    function run(input, ang, els) {
      S.input = input; S.inAng = ang;
      var list = els.map(function (d) { return { type: d[0], ang: d[1], delta: d[2] || 90 }; });
      var sg = chain(list); return sg[sg.length - 1];
    }
    ok('Polarization: Malus I = cos²60° = 1/4', approx(run('lin', 0, [['pol', 60]]).I, 0.25, 1e-12));
    ok('Polarization: three polarisers pass 1/8 of unpolarised light', approx(run('unpol', 0, [['pol', 0], ['pol', 45], ['pol', 90]]).I, 0.125, 1e-12));
    var q = run('lin', 0, [['qwp', 45]]), sq = O.stokes(q.J);
    ok('Polarization: λ/4 at 45° makes H circular (|S₃| = S₀)', approx(Math.abs(sq[3]), sq[0], 1e-12));
    var hw = run('lin', 0, [['hwp', 30]]), eh = O.ellipse(hw.J);
    ok('Polarization: λ/2 at 30° turns 0° into 60°', approx(eh.psi / DEG, 60, 1e-9) && approx(eh.chi, 0, 1e-9));
    var r = O.ellipse([C(Math.SQRT1_2), C(0, -Math.SQRT1_2)]);
    ok('Polarization: (1, −i)/√2 is right-circular (χ = −45°, Gross)', approx(r.chi / DEG, -45, 1e-9));
    var rot = run('lin', 10, [['rot', 25]]);
    ok('Polarization: rotator turns 10° into 35°', approx(O.ellipse(rot.J).psi / DEG, 35, 1e-9));
    var restore = JSON.parse(keep); for (var k in restore) if (k !== 'els') S[k] = restore[k];   /* the panel's controls hold S.els */
  });

})(window.VF = window.VF || {});
