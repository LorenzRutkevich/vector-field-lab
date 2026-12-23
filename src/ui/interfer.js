/* =============================================================================
 * ui/interfer.js: the Interference lab (Interferometrie und Kohärenz)
 * -----------------------------------------------------------------------------
 * Gross, Physik III, §5.7 (two- and multiple-beam interference) and chapter 6
 * (coherence). Four views on one 2-D canvas (VF.OptView):
 *   mich     Michelson interferometer: drag / scan the mirror M1, tilt M2; the
 *            screen shows Haidinger rings or straight fringes in true colour,
 *            the interferogram I(d) carries the visibility envelope |γ(τ)|,
 *            which is the Fourier transform of the spectrum (Wiener–Khinchin).
 *   fp       Fabry–Pérot: zig-zag of partial waves (brightness ∝ R^k), their
 *            phasor sum curling up off resonance, the Airy function T(δ) and
 *            the transmitted ring pattern.
 *   film     thin films (equal thickness): draining soap film, oil on water,
 *            λ/4 anti-reflection coating and Newton's rings, all rendered by
 *            integrating the exact two-interface reflectance over the spectrum.
 *   spatial  spatial coherence: Young's double slit lit by an extended source
 *            of width w; visibility follows a sinc (van Cittert–Zernike).
 * Conventions as in the script: δ = round-trip phase, F = 4R/(1−R)²,
 * F* = π√R/(1−R), l_c ≈ λ²/Δλ, τ_c = l_c/c. The Michelson output used here is
 * the one with a dark zero-order fringe (I = ½I₀[1 − Re γ]), as in Gross §5.7.
 * ========================================================================== */
(function (VF) {
  'use strict';

  var K = VF.UIKit, O = VF.Optics, OV = VF.OptView;
  var state = K.state, ctl = K.ctl;
  var mk = K.mk, fmt = K.fmt, T = K.T, sectionTitle = K.sectionTitle, field = K.field, sliderCtl = K.sliderCtl;
  var select = K.select, checkbox = K.checkbox, button = K.button, setFormula = K.setFormula, setStats = K.setStats, syncSlider = K.syncSlider;
  var PI = Math.PI, TAU = 2 * Math.PI;
  var C_UM_FS = 0.299792458;                 /* speed of light in µm per fs */

  OV.i18n({
    /* tab, views, panel */
    'Interference': 'Interferenz', 'Michelson': 'Michelson', 'Fabry–Pérot': 'Fabry–Pérot', 'Thin films': 'Dünne Schichten', 'Spatial': 'Räumlich',
    'View': 'Ansicht', 'Presets': 'Voreinstellungen', 'Numbers': 'Zahlenwerte',
    'Light source': 'Lichtquelle', 'Source': 'Quelle', 'Laser': 'Laser', 'Na doublet': 'Na-Dublett', 'Line Δλ': 'Linie Δλ', 'White': 'Weiß',
    'wavelength λ₀ (nm)': 'Wellenlänge λ₀ (nm)', 'line width Δλ (nm, FWHM)': 'Linienbreite Δλ (nm, FWHM)', 'l_c ≈ λ²/Δλ': 'l_c ≈ λ²/Δλ',
    'Mirrors': 'Spiegel', 'displacement of M1: d (µm)': 'Verschiebung von M1: d (µm)', 'Δs = 2d': 'Δs = 2d',
    'tilt of M2: α (µrad)': 'Verkippung von M2: α (µrad)', '0 = parallel': '0 = parallel', 'scan speed of M1': 'Verfahrgeschwindigkeit von M1',
    'Etalon': 'Etalon', 'mirror reflectivity R': 'Reflexionsgrad R der Spiegel', 'mirror spacing d (mm)': 'Spiegelabstand d (mm)',
    'wavelength λ (nm)': 'Wellenlänge λ (nm)', 'round-trip phase δ / π': 'Umlaufphase δ / π', 'mod 2': 'mod 2',
    'second line at λ + Δλ (resolving power)': 'zweite Linie bei λ + Δλ (Auflösungsvermögen)', 'line splitting Δλ (pm)': 'Linienabstand Δλ (pm)',
    'Sample': 'Probe', 'Soap film': 'Seifenfilm', 'Oil': 'Öl', 'AR coating': 'Entspiegelung', 'Newton': 'Newton',
    'Illumination': 'Beleuchtung', 'White light': 'Weißes Licht', 'Monochromatic': 'Monochromatisch',
    'film age t (s)': 'Alter des Films t (s)', 'Space: let time run': 'Leertaste: Zeit laufen lassen',
    'coating index n_F': 'Brechzahl der Schicht n_F', 'MgF₂: 1.38': 'MgF₂: 1,38', 'coating thickness d (nm)': 'Schichtdicke d (nm)', 'λ/4: 99.6 nm': 'λ/4: 99,6 nm',
    'lens radius of curvature R (m)': 'Krümmungsradius der Linse R (m)', 'extra gap at the centre (nm)': 'zusätzlicher Spalt in der Mitte (nm)', 'lift the lens': 'Linse anheben',
    'Geometry': 'Geometrie', 'source width w (mm)': 'Quellenbreite w (mm)', 'L = 1 m': 'L = 1 m', 'D = 1 m': 'D = 1 m', 'slit separation a (mm)': 'Spaltabstand a (mm)',
    '▶ Animate': '▶ Animieren', '❚❚ Pause': '❚❚ Pause', '▶ Scan mirror M1': '▶ Spiegel M1 verfahren', '▶ Scan δ': '▶ δ durchfahren',
    '▶ Widen the source': '▶ Quelle verbreitern', '▶ Lift and lower the lens': '▶ Linse heben und senken', '▶ Vary the coating thickness': '▶ Schichtdicke variieren',
    '▶ Let the oil spread': '▶ Öl ausbreiten lassen', '▶ Let the film drain': '▶ Film ablaufen lassen',
    'drag&nbsp;·&nbsp;mirrors, probes, curves&nbsp;&nbsp;|&nbsp;&nbsp;wheel&nbsp;·&nbsp;zoom the interferogram&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;play':
      'Ziehen&nbsp;·&nbsp;Spiegel, Sonden, Kurven&nbsp;&nbsp;|&nbsp;&nbsp;Mausrad&nbsp;·&nbsp;Interferogramm zoomen&nbsp;&nbsp;|&nbsp;&nbsp;Leertaste&nbsp;·&nbsp;Start',
    /* intros */
    'One beam is split in two, sent along two arms and recombined. Move mirror <b>M1</b> to change the path difference, watch the rings on the screen and the <b>interferogram</b>: its fading envelope is the <b>coherence</b> of the light, the Fourier transform of its spectrum.':
      'Ein Strahl wird geteilt, durchläuft zwei Arme und wird wieder überlagert. Verschiebe den Spiegel <b>M1</b>, um den Gangunterschied zu ändern, und beobachte die Ringe auf dem Schirm und das <b>Interferogramm</b>: Seine abklingende Einhüllende ist die <b>Kohärenz</b> des Lichts, die Fourier-Transformierte seines Spektrums.',
    'Two highly reflecting mirrors send the light back and forth. The transmitted beam is the sum of infinitely many partial waves, each weaker by R and turned by the round-trip phase <b>δ</b>. Watch their <b>phasors</b> line up on resonance and curl up in between.':
      'Zwei hochreflektierende Spiegel schicken das Licht hin und her. Der transmittierte Strahl ist die Summe unendlich vieler Teilwellen, jede um R schwächer und um die Umlaufphase <b>δ</b> gedreht. Beobachte, wie sich ihre <b>Zeiger</b> in Resonanz ausrichten und dazwischen einrollen.',
    'Light reflected at the top and at the bottom of a thin layer interferes. Which wavelengths survive depends on the <b>thickness</b>, so white light paints contours of equal thickness in true <b>interference colours</b>.':
      'Das an Ober- und Unterseite einer dünnen Schicht reflektierte Licht interferiert. Welche Wellenlängen übrig bleiben, hängt von der <b>Dicke</b> ab: Weißes Licht zeichnet Linien gleicher Dicke in echten <b>Interferenzfarben</b>.',
    'Young\'s double slit lit by an <b>extended</b> source: every source point makes its own, shifted fringe pattern. The wider the source, the more they wash each other out: <b>spatial coherence</b>.':
      'Young\'scher Doppelspalt mit einer <b>ausgedehnten</b> Quelle: Jeder Quellpunkt erzeugt sein eigenes, verschobenes Streifenmuster. Je breiter die Quelle, desto mehr verwaschen sie sich gegenseitig: <b>räumliche Kohärenz</b>.',
    /* presets: Michelson */
    'HeNe laser': 'HeNe-Laser', 'Straight fringes': 'Gerade Streifen', 'Sodium doublet': 'Natrium-Dublett', 'Gaussian line': 'Gauß-Linie',
    'Monochromatic light: the visibility stays 1 at any mirror position. Press Space to scan: every λ/2 of travel a ring is born in the centre. Count rings to measure length in wavelengths.':
      'Monochromatisches Licht: Die Sichtbarkeit bleibt bei jeder Spiegelstellung 1. Mit der Leertaste verfahren: Alle λ/2 Weg entsteht in der Mitte ein neuer Ring. Ringe zählen heißt Längen in Wellenlängen messen.',
    'Tilt M2: M1 and the image of M2 form an air wedge, and the rings turn into straight fringes of equal thickness. Scanning d makes them march sideways.':
      'M2 verkippen: M1 und das Bild von M2 bilden einen Luftkeil, aus den Ringen werden gerade Streifen gleicher Dicke. Beim Verfahren von d wandern sie seitwärts.',
    'Two lines 0.6 nm apart. Scan the mirror: the fringe contrast dies and revives every λ²/(2Δλ) ≈ 0.29 mm of mirror travel. Michelson measured line splittings exactly this way.':
      'Zwei Linien im Abstand 0,6 nm. Spiegel verfahren: Der Streifenkontrast verschwindet und kehrt alle λ²/(2Δλ) ≈ 0,29 mm Spiegelweg zurück. Genau so hat Michelson Linienaufspaltungen gemessen.',
    'A line of width Δλ = 10 nm is coherent only over l_c ≈ λ²/Δλ ≈ 30 µm. The Gaussian envelope of the interferogram is the Fourier transform of the Gaussian line. Change Δλ and watch both widths change inversely.':
      'Eine Linie der Breite Δλ = 10 nm ist nur über l_c ≈ λ²/Δλ ≈ 30 µm kohärent. Die gaußförmige Einhüllende des Interferogramms ist die Fourier-Transformierte der Gauß-Linie. Ändere Δλ: Beide Breiten ändern sich umgekehrt proportional.',
    'l_c ≈ 1 µm: coloured fringes only within a few fringes of zero path difference, with a black zero-order fringe in the middle. Scan through it and watch the colour strip below the interferogram.':
      'l_c ≈ 1 µm: farbige Streifen nur wenige Streifen um den Gangunterschied null, mit einem schwarzen Streifen nullter Ordnung in der Mitte. Fahre hindurch und beobachte den Farbstreifen unter dem Interferogramm.',
    /* presets: Fabry–Pérot */
    'Low finesse R = 0.3': 'Kleine Finesse R = 0,3', 'R = 0.8': 'R = 0,8', 'High finesse R = 0.97': 'Hohe Finesse R = 0,97', 'Doublet: just resolved': 'Dublett: gerade aufgelöst',
    'Few partial waves count: the phasor chain is short and T(δ) only ripples. A plain glass plate behaves like this.':
      'Nur wenige Teilwellen zählen: Die Zeigerkette ist kurz und T(δ) wellt sich nur leicht. So verhält sich eine einfache Glasplatte.',
    'The chain of phasors gets long. Scan δ (Space): on resonance it straightens into a line of length 1, off resonance it curls into a spiral near the origin.':
      'Die Zeigerkette wird lang. δ durchfahren (Leertaste): In Resonanz streckt sie sich zu einer Linie der Länge 1, außerhalb rollt sie sich zu einer Spirale nahe dem Ursprung ein.',
    'Hundreds of partial waves: a tiny phase step already curls the spiral up. Transmission peaks are now very narrow: thin bright rings on a dark background.':
      'Hunderte Teilwellen: Schon ein winziger Phasenschritt rollt die Spirale ein. Die Transmissionsmaxima werden sehr schmal: dünne helle Ringe auf dunklem Grund.',
    'Two lines 8 pm apart. With R = 0.6 the line width δλ = FSR/F* is about as large as the splitting: the two ring systems barely separate. Raise R and they split cleanly: resolving power λ/δλ = m·F*.':
      'Zwei Linien im Abstand 8 pm. Bei R = 0,6 ist die Linienbreite δλ = FSR/F* etwa so groß wie die Aufspaltung: Die beiden Ringsysteme trennen sich gerade noch. Erhöhe R und sie trennen sich sauber: Auflösungsvermögen λ/δλ = m·F*.',
    /* presets: thin films */
    'Draining soap film': 'Ablaufender Seifenfilm', 'Old film: black top': 'Alter Film: schwarz oben', 'Soap film, sodium light': 'Seifenfilm, Natriumlicht',
    'Oil on water': 'Öl auf Wasser', 'AR coating (λ/4 MgF₂)': 'Entspiegelung (λ/4 MgF₂)', 'Ideal AR: n_F = √n_glass': 'Ideale Entspiegelung: n_F = √n_Glas',
    'Newton\'s rings (white)': 'Newton\'sche Ringe (weiß)', 'Newton\'s rings (sodium)': 'Newton\'sche Ringe (Natrium)',
    'Horizontal bands of interference colour, thin at the top. Press Space and let it drain: the bands slide down and the black film grows from the top.':
      'Waagrechte Bänder aus Interferenzfarben, oben dünn. Mit der Leertaste ablaufen lassen: Die Bänder rutschen nach unten und der schwarze Film wächst von oben.',
    'After a minute the top is only nanometres thick. The two reflections differ by π, so it reflects nothing: the black film, seen just before the bubble bursts.':
      'Nach einer Minute ist der Film oben nur noch Nanometer dick. Die beiden Reflexe unterscheiden sich um π und löschen sich aus: der schwarze Film, kurz bevor die Blase platzt.',
    'In monochromatic light the colours become dark bands of equal thickness, one every λ/(2n) ≈ 220 nm of thickness.':
      'In monochromatischem Licht werden die Farben zu dunklen Streifen gleicher Dicke, einer alle λ/(2n) ≈ 220 nm Dicke.',
    'An oil slick spreading on a puddle. Lines of equal colour are lines of equal thickness; the thin rim is dark, the thick centre colourless.':
      'Ein Ölfleck breitet sich auf einer Pfütze aus. Linien gleicher Farbe sind Linien gleicher Dicke; der dünne Rand ist dunkel, die dicke Mitte farblos.',
    'A quarter-wave MgF₂ layer designed for 550 nm. Compare R(λ) with bare glass: reflection drops from 4.3 % to about 1.3 % in the middle of the spectrum, the ends give the purple sheen.':
      'Eine λ/4-Schicht aus MgF₂ für 550 nm. Vergleiche R(λ) mit unbeschichtetem Glas: Die Reflexion sinkt in der Mitte des Spektrums von 4,3 % auf etwa 1,3 %, die Enden ergeben den violetten Schimmer.',
    'With n_F = √(n₀ n₂) both reflected waves have equal amplitude and cancel completely at λ₀: R(λ₀) = 0.':
      'Mit n_F = √(n₀ n₂) haben beide reflektierten Wellen gleiche Amplitude und löschen sich bei λ₀ vollständig aus: R(λ₀) = 0.',
    'A lens resting on a glass plate: a dark centre, then rings of interference colour that crowd together outward and fade to white.':
      'Eine Linse liegt auf einer Glasplatte: ein dunkles Zentrum, dann Ringe in Interferenzfarben, die nach außen enger werden und in Weiß übergehen.',
    'Monochromatic light: sharp dark rings at r_m = √(mλR). The graph marks these radii; the rendered minima fall exactly on them.':
      'Monochromatisches Licht: scharfe dunkle Ringe bei r_m = √(mλR). Der Graph markiert diese Radien; die berechneten Minima liegen genau darauf.',
    /* presets: spatial */
    'Point-like source': 'Punktförmige Quelle', 'First zero': 'Erste Nullstelle', 'Contrast reversal': 'Kontrastumkehr', 'Wider slit separation': 'Größerer Spaltabstand',
    'A tiny source: all source points give the same pattern, the fringes have full contrast.': 'Eine winzige Quelle: Alle Quellpunkte liefern dasselbe Muster, die Streifen haben vollen Kontrast.',
    'w = λL/a: the edge patterns are shifted by exactly one fringe period and fill each other in, V = 0.': 'w = λL/a: Die Muster der Ränder sind um genau eine Streifenperiode verschoben und füllen sich gegenseitig auf, V = 0.',
    'Past the first zero γ₁₂ < 0: weak fringes come back with bright and dark swapped.': 'Hinter der ersten Nullstelle ist γ₁₂ < 0: Schwache Streifen kehren zurück, hell und dunkel vertauscht.',
    'The same source looks less coherent to slits farther apart: the coherence width x_c = λL/w is the largest useful slit separation.': 'Dieselbe Quelle erscheint weiter entfernten Spalten weniger kohärent: Der Kohärenzabstand x_c = λL/w ist der größte brauchbare Spaltabstand.',
    /* canvas: Michelson */
    'Michelson interferometer': 'Michelson-Interferometer', 'beam splitter': 'Strahlteiler', 'laser': 'Laser', 'Na lamp': 'Na-Lampe', 'line source': 'Linienquelle', 'white lamp': 'Weißlichtlampe',
    'exaggerated': 'übertrieben', 'lens': 'Linse', 'screen / detector': 'Schirm / Detektor', 'two output waves:': 'die beiden Ausgangswellen:',
    'crests in step': 'Wellenberge im Takt', 'crests out of step': 'Wellenberge außer Takt',
    'Screen: fringes of equal thickness': 'Schirm: Streifen gleicher Dicke', 'Screen: rings of equal inclination': 'Schirm: Ringe gleicher Neigung',
    'Interferogram: detector signal at the screen centre': 'Interferogramm: Detektorsignal in der Schirmmitte', 'mirror displacement d (µm)': 'Spiegelverschiebung d (µm)',
    'envelope': 'Einhüllende', 'zoom': 'Lupe', 'Spectrum S(λ)': 'Spektrum S(λ)',
    /* canvas: Fabry–Pérot */
    'Multiple-beam interference': 'Vielstrahlinterferenz', 'in': 'ein', 'phase': 'Phase', 'brightness ∝ R^k': 'Helligkeit ∝ R^k',
    'Phasor sum of the transmitted partial waves': 'Zeigersumme der transmittierten Teilwellen', 'dashed circle: where E_T goes as δ varies': 'gestrichelter Kreis: Weg von E_T bei variablem δ',
    'Transmission: Airy function T(δ)': 'Transmission: Airy-Funktion T(δ)', 'round-trip phase δ': 'Umlaufphase δ', 'free spectral range': 'freier Spektralbereich',
    'Ring pattern (transmitted)': 'Ringsystem (Transmission)',
    /* canvas: thin films */
    'Vertical soap film': 'Senkrechter Seifenfilm', 'Oil film on water (top view)': 'Ölfilm auf Wasser (Draufsicht)', 'Anti-reflection coating': 'Antireflexschicht',
    'Newton\'s rings (reflected light)': 'Newton\'sche Ringe (reflektiertes Licht)', 'white light': 'weißes Licht', 'gravity': 'Schwerkraft', 'black film': 'schwarzer Film',
    'water': 'Wasser', 'lens (radius R)': 'Linse (Radius R)', 'air gap d = r²/2R': 'Luftspalt d = r²/2R', 'bare glass': 'Glas, unbeschichtet', 'λ/4 coating': 'λ/4-Schicht',
    'reflection of a bright window (same exposure)': 'Spiegelbild eines hellen Fensters (gleiche Belichtung)',
    'Reflected intensity vs radius': 'Reflektierte Intensität über dem Radius', 'radius r (mm)': 'Radius r (mm)', 'dashed: dark rings r_m = √(mλR)': 'gestrichelt: dunkle Ringe r_m = √(mλR)',
    'dashed: dark rings where 2d = mλ': 'gestrichelt: dunkle Ringe bei 2d = mλ', 'first dark ring (2d = mλ)': 'erster dunkler Ring (2d = mλ)',
    'ideal n_F = √n_glass': 'ideal n_F = √n_Glas', 'Reflectance R(λ): coated vs bare glass': 'Reflexionsgrad R(λ): beschichtet und unbeschichtet',
    'Reflectance R(λ) at the probe': 'Reflexionsgrad R(λ) an der Sonde', 'Colour vs thickness d': 'Farbe über der Dicke d',
    'Two reflected waves and their phase jumps': 'Zwei reflektierte Wellen und ihre Phasensprünge',
    'air': 'Luft', 'soap water': 'Seifenwasser', 'oil': 'Öl', 'glass': 'Glas', 'glass (lens)': 'Glas (Linse)', 'air gap': 'Luftspalt', 'glass (plate)': 'Glas (Platte)',
    'top surface:': 'Oberseite:', 'bottom surface:': 'Unterseite:', 'phase jump π': 'Phasensprung π', 'no jump': 'kein Sprung',
    '② travels 2 n_F d further': '② läuft 2 n_F d weiter', 'both jump: they cancel when': 'beide springen: Auslöschung, wenn',
    'only ① jumps: they add when': 'nur ① springt: Verstärkung, wenn', '→ no anti-reflection for n_F > n₂': '→ keine Entspiegelung für n_F > n₂', 'coating': 'Schicht',
    'equal amplitudes need n_F = √(n₀ n₂)': 'gleiche Amplituden verlangen n_F = √(n₀ n₂)', 'one jump: d ≪ λ ⇒ ① and ② cancel': 'ein Sprung: d ≪ λ ⇒ ① und ② löschen sich aus',
    '→ dark centre of Newton\'s rings': '→ dunkles Zentrum der Newton\'schen Ringe', '→ the film looks black': '→ der Film erscheint schwarz',
    'bright when 2 n_F d = (m + ½) λ': 'hell, wenn 2 n_F d = (m + ½) λ', 'no relative jump: bright when': 'kein relativer Sprung: hell, wenn',
    /* canvas: spatial */
    'Young\'s double slit with an extended source': 'Young\'scher Doppelspalt mit ausgedehnter Quelle', 'edge patterns': 'Muster der Ränder',
    'Visibility V(w) (van Cittert–Zernike)': 'Sichtbarkeit V(w) (van Cittert–Zernike)', 'source width w (mm)': 'Quellenbreite w (mm)',
    'Screen: fringes and the patterns of individual source points': 'Schirm: Streifen und die Muster einzelner Quellpunkte',
    'sum (what you see)': 'Summe (was man sieht)', 'single source points': 'einzelne Quellpunkte', 'position on the screen x (mm)': 'Ort auf dem Schirm x (mm)',
    /* overlays */
    'drag M1 or the interferogram to move the mirror': 'M1 oder das Interferogramm ziehen: Spiegel verschieben', 'drag M2 to tilt it': 'M2 ziehen: verkippen',
    'wheel on the interferogram: zoom': 'Mausrad auf dem Interferogramm: Zoom', 'drag the Airy curve or the right mirror to change δ': 'Airy-Kurve oder rechten Spiegel ziehen: δ ändern',
    'scan δ (slows down near resonance)': 'δ durchfahren (wird nahe der Resonanz langsamer)', 'dark': 'dunkel', 'two-beam interference': 'Zweistrahlinterferenz',
    'drag the colour strip to set the coating thickness': 'Farbstreifen ziehen: Schichtdicke einstellen', 'drag in the picture to probe the local thickness': 'im Bild ziehen: lokale Dicke abtasten',
    'coherence width': 'Kohärenzabstand', 'fringe period': 'Streifenperiode', 'drag the source or the visibility curve to change w': 'Quelle oder Sichtbarkeitskurve ziehen: w ändern',
    'widen the source': 'Quelle verbreitern',
    /* readout */
    'path difference Δs = 2d': 'Gangunterschied Δs = 2d', 'delay τ = Δs/c': 'Verzögerung τ = Δs/c', 'fringe order Δs/λ': 'Ordnung Δs/λ',
    'beat period λ²/(2Δλ)': 'Schwebungsperiode λ²/(2Δλ)', 'coherence length l_c ≈ λ²/Δλ': 'Kohärenzlänge l_c ≈ λ²/Δλ',
    '∞ (ideal laser)': '∞ (idealer Laser)', 'coherence time τ_c = l_c/c': 'Kohärenzzeit τ_c = l_c/c', 'visibility V = |γ(τ)|': 'Sichtbarkeit V = |γ(τ)|', 'detector I/I₀': 'Detektor I/I₀',
    'finesse F* = π√R/(1−R)': 'Finesse F* = π√R/(1−R)', 'transmission T(δ)': 'Transmission T(δ)', 'order m = 2d/λ': 'Ordnung m = 2d/λ',
    'free spectral range λ²/2d': 'freier Spektralbereich λ²/2d', 'line width δλ = FSR/F*': 'Linienbreite δλ = FSR/F*', 'resolving power λ/δλ = m F*': 'Auflösungsvermögen λ/δλ = m F*',
    'doublet Δλ / δλ': 'Dublett Δλ / δλ', 'coating thickness d': 'Schichtdicke d', 'design wavelength λ₀ = 4 n_F d': 'Designwellenlänge λ₀ = 4 n_F d',
    'R(λ₀) coated': 'R(λ₀) beschichtet', 'R bare glass': 'R unbeschichtet', 'mean R̄ coated / bare': 'mittleres R̄ beschichtet / unbeschichtet',
    'ideal n_F = √(n₀ n₂)': 'ideal n_F = √(n₀ n₂)', 'reflected colour': 'reflektierte Farbe', 'probe radius r': 'Radius der Sonde r',
    'first dark ring √(λR)': 'erster dunkler Ring √(λR)', 'thickness d at the probe': 'Dicke d an der Sonde', 'optical path difference 2 n_F d': 'optischer Gangunterschied 2 n_F d',
    'R at λ': 'R bei λ', 'film age t': 'Alter des Films t', 'perceived colour': 'wahrgenommene Farbe',
    'angular size θ = w/L': 'Winkelausdehnung θ = w/L', 'coherence width x_c = λL/w': 'Kohärenzabstand x_c = λL/w', 'slit separation a': 'Spaltabstand a',
    'first zero w₀ = λL/a': 'erste Nullstelle w₀ = λL/a', 'fringe period λD/a': 'Streifenperiode λD/a', 'visibility V': 'Sichtbarkeit V', 'Now': 'Jetzt', 'Space:': 'Leertaste:',
    /* explanations */
    '<b>Tilted mirror: fringes of equal thickness.</b> M1 and the mirror image of M2 form a thin air wedge of angle α. Across the field the path difference grows linearly, giving straight fringes, one per λ/(2α) on the mirror. Moving M1 makes the fringes march sideways.':
      '<b>Verkippter Spiegel: Streifen gleicher Dicke.</b> M1 und das Spiegelbild von M2 bilden einen dünnen Luftkeil mit dem Winkel α. Über das Feld wächst der Gangunterschied linear: gerade Streifen, einer pro λ/(2α) auf dem Spiegel. Verschiebt man M1, wandern die Streifen seitwärts.',
    '<b>Zero path difference.</b> Both arms are equally long: the whole field is uniformly dark (the zero-order fringe; the two beams differ by π because one is reflected on the outside and one on the inside of the beam splitter). Move M1 and rings grow out of the centre.':
      '<b>Gangunterschied null.</b> Beide Arme sind gleich lang: Das ganze Feld ist gleichmäßig dunkel (Streifen nullter Ordnung; die beiden Strahlen unterscheiden sich um π, weil einer an der Außen- und einer an der Innenseite des Strahlteilers reflektiert wird). Verschiebe M1, dann wachsen Ringe aus der Mitte.',
    '<b>Haidinger rings (equal inclination).</b> Light leaving at angle θ has the path difference Δs = 2d cos θ, so each ring is a cone of constant θ. Each λ/2 of mirror travel creates (or swallows) one ring at the centre: counting them measures length in units of λ/2. A laser is so monochromatic that the visibility stays 1 over the whole scan.':
      '<b>Haidinger\'sche Ringe (gleiche Neigung).</b> Licht unter dem Winkel θ hat den Gangunterschied Δs = 2d cos θ, jeder Ring ist also ein Kegel konstanten Winkels θ. Jede λ/2 Spiegelweg erzeugt (oder verschluckt) in der Mitte einen Ring: Durch Zählen misst man Längen in Einheiten von λ/2. Ein Laser ist so monochromatisch, dass die Sichtbarkeit über den ganzen Weg 1 bleibt.',
    '<b>Sodium doublet.</b> The two lines (589.0 and 589.6 nm) each make their own ring system. They are in step at d = 0 and drift apart: after Δs = λ²/(2Δλ) (mirror travel λ²/(4Δλ) ≈ 0.15 mm) bright rings of one line fall on dark rings of the other and the fringes vanish. The visibility beats with period λ²/(2Δλ) ≈ 0.29 mm in d: |γ| = |cos(πΔσ Δs)| is the Fourier transform of two spikes. (Equal line strengths assumed; the real 2:1 ratio leaves V_min ≈ 1/3.)':
      '<b>Natrium-Dublett.</b> Die beiden Linien (589,0 und 589,6 nm) erzeugen je ein eigenes Ringsystem. Bei d = 0 sind sie im Takt und laufen dann auseinander: Nach Δs = λ²/(2Δλ) (Spiegelweg λ²/(4Δλ) ≈ 0,15 mm) fallen helle Ringe der einen Linie auf dunkle der anderen, die Streifen verschwinden. Die Sichtbarkeit schwebt mit der Periode λ²/(2Δλ) ≈ 0,29 mm in d: |γ| = |cos(πΔσ Δs)| ist die Fourier-Transformierte zweier Linien. (Gleiche Linienstärken angenommen; das echte Verhältnis 2:1 lässt V_min ≈ 1/3.)',
    '<b>Finite line width.</b> Every wavelength in the line makes its own fringes; they agree only while Δs ≲ l_c ≈ λ²/Δλ. The envelope |γ(τ)| is the Fourier transform of the spectrum (Wiener–Khinchin): a Gaussian line gives a Gaussian envelope, and halving Δλ doubles the coherence length. Measuring I(d) and transforming back is Fourier-transform spectroscopy.':
      '<b>Endliche Linienbreite.</b> Jede Wellenlänge der Linie erzeugt eigene Streifen; sie stimmen nur überein, solange Δs ≲ l_c ≈ λ²/Δλ. Die Einhüllende |γ(τ)| ist die Fourier-Transformierte des Spektrums (Wiener–Khinchin): Eine Gauß-Linie gibt eine gaußförmige Einhüllende, halbes Δλ heißt doppelte Kohärenzlänge. I(d) messen und zurücktransformieren ist Fourier-Transformationsspektroskopie.',
    '<b>White light.</b> All colours are in step only at Δs ≈ 0. A few fringes away blue and red are already out of step, which gives Newton\'s colour sequence, and after about 1 µm the field turns uniformly white: l_c ≈ λ²/Δλ ≈ 0.8 µm. The zero-order fringe is black for every colour; that is how the exact zero position of an interferometer is found.':
      '<b>Weißes Licht.</b> Alle Farben sind nur bei Δs ≈ 0 im Takt. Wenige Streifen weiter sind Blau und Rot schon außer Takt, daraus entsteht die Newton\'sche Farbfolge, und nach etwa 1 µm wird das Feld gleichmäßig weiß: l_c ≈ λ²/Δλ ≈ 0,8 µm. Der Streifen nullter Ordnung ist für jede Farbe schwarz; so findet man die exakte Nullstellung eines Interferometers.',
    '<b>On resonance.</b> The round trip 2d cos θ is a whole number of wavelengths: all partial waves leave in phase, their phasors line up and add to E_T = 1. Even with R close to 1 the light gets through completely: the weak waves leaking out add up coherently.':
      '<b>In Resonanz.</b> Der Umlauf 2d cos θ ist ein ganzzahliges Vielfaches der Wellenlänge: Alle Teilwellen treten in Phase aus, ihre Zeiger reihen sich auf und ergeben E_T = 1. Selbst bei R nahe 1 kommt das Licht vollständig durch: Die schwachen austretenden Wellen addieren sich kohärent.',
    '<b>Off resonance.</b> Every round trip turns the next partial wave by δ while shrinking it by R. The phasors curl into a spiral that closes near the origin: the transmitted waves cancel and the light is reflected instead.':
      '<b>Außerhalb der Resonanz.</b> Jeder Umlauf dreht die nächste Teilwelle um δ und schwächt sie um R. Die Zeiger rollen sich zu einer Spirale ein, die nahe dem Ursprung endet: Die transmittierten Wellen löschen sich aus, das Licht wird stattdessen reflektiert.',
    'With R this high many waves contribute, so a tiny change of δ already curls the chain up: the resonances become sharp. The finesse F* counts how many line widths fit into one free spectral range.':
      'Bei so hohem R tragen viele Wellen bei, schon eine winzige Änderung von δ rollt die Kette ein: Die Resonanzen werden scharf. Die Finesse F* gibt an, wie viele Linienbreiten in einen freien Spektralbereich passen.',
    'With low R only a few waves contribute and the phasor chain is short: T(δ) is a gentle ripple, the resonances are broad.':
      'Bei kleinem R tragen nur wenige Wellen bei und die Zeigerkette ist kurz: T(δ) wellt sich sanft, die Resonanzen sind breit.',
    '<b>λ/4 anti-reflection coating.</b> Both reflections (air→MgF₂, MgF₂→glass) go to a denser medium, so both jump by π and only the path 2 n_F d counts. For n_F d = λ₀/4 the two waves are half a wavelength apart and cancel. They cancel completely only if their amplitudes match, n_F = √(n₀ n₂) ≈ 1.23; MgF₂ (1.38) leaves':
      '<b>λ/4-Antireflexschicht.</b> Beide Reflexionen (Luft→MgF₂, MgF₂→Glas) erfolgen am optisch dichteren Medium, beide springen um π, es zählt nur der Weg 2 n_F d. Für n_F d = λ₀/4 sind die beiden Wellen eine halbe Wellenlänge gegeneinander verschoben und löschen sich aus. Vollständig nur bei gleichen Amplituden, n_F = √(n₀ n₂) ≈ 1,23; MgF₂ (1,38) lässt',
    'instead of 4.3 %. Blue and red are reflected a little more, which gives coated lenses their purple sheen.':
      'statt 4,3 % übrig. Blau und Rot werden etwas stärker reflektiert, daher der violette Schimmer vergüteter Linsen.',
    '<b>Newton\'s rings.</b> The air gap between the lens and the plate grows as d = r²/2R, so circles of equal thickness appear. Reflection at the bottom (air→glass) jumps by π, at the top (glass→air) it does not: at the contact point d = 0 the waves cancel and the centre is black. Dark rings lie where 2d = mλ, i.e. r_m = √(mλR); the rings crowd together outward because d grows quadratically. Press the lens (Space) and the rings run into the centre.':
      '<b>Newton\'sche Ringe.</b> Der Luftspalt zwischen Linse und Platte wächst wie d = r²/2R, es entstehen Kreise gleicher Dicke. Die Reflexion unten (Luft→Glas) springt um π, die oben (Glas→Luft) nicht: Am Berührpunkt d = 0 löschen sich die Wellen aus, das Zentrum ist schwarz. Dunkle Ringe liegen bei 2d = mλ, also r_m = √(mλR); nach außen rücken sie zusammen, weil d quadratisch wächst. Linse bewegen (Leertaste): Die Ringe laufen in die Mitte.',
    '<b>Oil on water.</b> n_oil ≈ 1.47 lies above n_water ≈ 1.33, so only the top reflection jumps by π: like a soap film, the thinnest edge of the slick looks dark. Lines of equal colour are lines of equal thickness, so the slick is its own contour map. Beyond about 1 µm all colours overlap and the film looks colourless.':
      '<b>Öl auf Wasser.</b> n_Öl ≈ 1,47 liegt über n_Wasser ≈ 1,33, daher springt nur die obere Reflexion um π: Wie beim Seifenfilm erscheint der dünnste Rand dunkel. Linien gleicher Farbe sind Linien gleicher Dicke, der Fleck ist seine eigene Höhenkarte. Ab etwa 1 µm überlagern sich alle Farben und der Film wirkt farblos.',
    '<b>Black film.</b> Here the film is only a few nanometres thick. The front reflection (air→water) jumps by π, the back one (water→air) does not, so for d ≪ λ the two waves cancel for every colour: the top of an old soap film looks black, just before it bursts.':
      '<b>Schwarzer Film.</b> Hier ist der Film nur wenige Nanometer dick. Die vordere Reflexion (Luft→Wasser) springt um π, die hintere (Wasser→Luft) nicht, für d ≪ λ löschen sich daher beide Wellen für jede Farbe aus: Der obere Teil eines alten Seifenfilms erscheint schwarz, kurz bevor er platzt.',
    '<b>Monochromatic light.</b> Dark bands appear wherever 2 n_F d = m λ: one band every Δd = λ/(2 n_F) ≈':
      '<b>Monochromatisches Licht.</b> Dunkle Streifen liegen überall, wo 2 n_F d = m λ: ein Streifen alle Δd = λ/(2 n_F) ≈',
    'They are contours of equal thickness, crowded where the film thickens quickly.': 'Es sind Linien gleicher Dicke, dicht gedrängt, wo der Film schnell dicker wird.',
    '<b>Draining soap film.</b> Gravity pulls the water down, so the film is wedge-shaped: thin at the top, thick at the bottom. Each thickness reflects a different mixture of wavelengths: horizontal bands of interference colour. With time the film thins, the bands slide downward and the black film grows from the top. Below about 1 µm the colours wash out into white.':
      '<b>Ablaufender Seifenfilm.</b> Die Schwerkraft zieht das Wasser nach unten, der Film ist keilförmig: oben dünn, unten dick. Jede Dicke reflektiert eine andere Mischung von Wellenlängen: waagrechte Bänder in Interferenzfarben. Mit der Zeit wird der Film dünner, die Bänder rutschen nach unten und der schwarze Film wächst von oben. Ab etwa 1 µm verblassen die Farben zu Weiß.',
    '<b>Nearly point-like source.</b> All source points produce the same fringe pattern: full contrast, V ≈ 1. The light at the two slits is spatially coherent.':
      '<b>Nahezu punktförmige Quelle.</b> Alle Quellpunkte erzeugen dasselbe Streifenmuster: voller Kontrast, V ≈ 1. Das Licht an den beiden Spalten ist räumlich kohärent.',
    '<b>Contrast reversal.</b> Beyond the first zero γ₁₂ is negative: most source points put a bright fringe where the centre point would put a dark one. The fringes return with low contrast and swapped bright and dark.':
      '<b>Kontrastumkehr.</b> Hinter der ersten Nullstelle ist γ₁₂ negativ: Die meisten Quellpunkte setzen einen hellen Streifen dorthin, wo der Mittelpunkt einen dunklen hätte. Die Streifen kehren mit kleinem Kontrast und vertauschtem Hell und Dunkel zurück.',
    '<b>Fringes washed out.</b> The patterns from the two edges of the source are shifted by a whole fringe period (w a / L = λ), so the source points fill in each other\'s dark fringes. This is how Michelson measured the diameter of stars: increase the slit separation until the fringes disappear.':
      '<b>Streifen verwaschen.</b> Die Muster der beiden Quellränder sind um eine ganze Streifenperiode verschoben (w a / L = λ), die Quellpunkte füllen gegenseitig ihre dunklen Streifen auf. So hat Michelson Sterndurchmesser gemessen: den Spaltabstand vergrößern, bis die Streifen verschwinden.',
    '<b>Extended incoherent source.</b> Each source point makes its own fringe pattern, shifted by s·D/L. The patterns add in intensity, so the contrast drops. The visibility is the Fourier transform of the source profile (van Cittert–Zernike): for a uniform strip a sinc, with its first zero at w = λL/a.':
      '<b>Ausgedehnte inkohärente Quelle.</b> Jeder Quellpunkt erzeugt sein eigenes Streifenmuster, verschoben um s·D/L. Die Muster addieren sich in der Intensität, der Kontrast sinkt. Die Sichtbarkeit ist die Fourier-Transformierte des Quellprofils (van Cittert–Zernike): für einen gleichmäßigen Streifen eine sinc-Funktion mit erster Nullstelle bei w = λL/a.'
  });

  /* ---- state -------------------------------------------------------------- */
  var S = {
    view: 'mich', playing: false, t: 0,
    /* Michelson: d = displacement of M1 in µm, α = tilt of M2 in µrad */
    src: 'laser', lam0: 632.8, dlam: 10, d: 150, alpha: 0, span: 300, speed: 1, dir: 1,
    /* Fabry–Pérot: spacing in mm, δ = round-trip phase (rad, mod 2π), doublet splitting in pm */
    R: 0.8, fpD: 5, fpLam: 632.8, delta: 0.5, dbl: false, dblD: 8,
    /* thin films */
    film: 'soap', illum: 'white', fLam: 589, age: 12, pu: 0.5, pz: 0.3, nf: 1.38, arD: 99.6, lensR: 1, gap0: 0,
    /* spatial coherence (mm): source width, slit separation; L = D = 1 m */
    w: 0.3, a: 1, sLam: 550
  };
  state.interfer = S;
  var N_GLASS = 1.52, N_OIL = 1.47, N_MGF2 = 1.38;
  var NA = [588.995, 589.592];               /* sodium D2, D1 (nm) */

  /* ---- small helpers ------------------------------------------------------ */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function inRect(r, x, y) { return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function p3(x) { var a = Math.abs(x); return a >= 100 ? String(Math.round(x)) : x.toPrecision(3); }
  /* length given in µm, printed with a sensible unit */
  function fLen(um) {
    if (!isFinite(um)) return '∞';
    var a = Math.abs(um);
    if (a >= 999.5e3) return p3(um / 1e6) + ' m';
    if (a >= 999.5) return p3(um / 1000) + ' mm';
    if (a >= 0.9995 || a === 0) return p3(um) + ' µm';
    return p3(um * 1000) + ' nm';
  }
  function fTime(fs) {
    if (!isFinite(fs)) return '∞';
    var a = Math.abs(fs);
    if (a >= 1e9) return p3(fs / 1e9) + ' µs';
    if (a >= 1e6) return p3(fs / 1e6) + ' ns';
    if (a >= 1e3) return p3(fs / 1e3) + ' ps';
    return p3(fs) + ' fs';
  }
  function pct(x) { return (100 * x).toFixed(x < 0.1 ? 2 : 1) + ' %'; }

  /* colour pipeline: CIE XYZ -> linear sRGB (out-of-gamut desaturated) -> 8 bit */
  function srgb(u) { u = u <= 0 ? 0 : u >= 1 ? 1 : u; return u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055; }
  /* wb: optional per-channel white balance, so that the (equal-energy) white
     illuminant itself renders neutral instead of slightly pink */
  function linOf(X, Y, Z, o, wb) {
    var r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z, g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z, b = 0.0557 * X - 0.2040 * Y + 1.0570 * Z;
    if (wb) { r *= wb[0]; g *= wb[1]; b *= wb[2]; }
    var mn = Math.min(r, g, b);
    if (mn < 0) { r -= mn; g -= mn; b -= mn; }
    o[0] = r; o[1] = g; o[2] = b; return o;
  }
  var TMP = [0, 0, 0];
  function linMax(X, Y, Z, wb) { linOf(X, Y, Z, TMP, wb); return Math.max(TMP[0], TMP[1], TMP[2]) || 1; }
  function wbOf(X, Y, Z) {
    var r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z, g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z, b = 0.0557 * X - 0.2040 * Y + 1.0570 * Z, m = (r + g + b) / 3;
    return [m / r, m / g, m / b];
  }
  function rgb255(X, Y, Z, o, wb) {
    linOf(X, Y, Z, o, wb);
    var mx = Math.max(o[0], o[1], o[2]);
    if (mx > 1) { o[0] /= mx; o[1] /= mx; o[2] /= mx; }
    o[0] = 255 * srgb(o[0]); o[1] = 255 * srgb(o[1]); o[2] = 255 * srgb(o[2]);
    return o;
  }
  function cssOf(o, a) { return 'rgba(' + Math.round(o[0]) + ',' + Math.round(o[1]) + ',' + Math.round(o[2]) + ',' + (a == null ? 1 : a) + ')'; }
  /* CIE colour-matching functions tabulated every 2 nm */
  var CMF = (function () {
    var L = [], X = [], Y = [], Z = [], l;
    for (l = 380; l <= 780; l += 2) { var c = O.cie(l); L.push(l); X.push(c[0]); Y.push(c[1]); Z.push(c[2]); }
    return { lam: L, x: X, y: Y, z: Z, n: L.length };
  })();
  /* a wavelength colour that stays readable on the light theme too */
  function lamCss(lam, a) {
    var c = O.lambdaRGB(lam), k = OV.col().light ? 0.72 : 1;
    return O.rgbCss([c[0] * k, c[1] * k, c[2] * k], a);
  }
  /* fill the area under fn(λ) of a plot with the spectral colours */
  function specFill(P, fn, alpha) {
    var ctx = OV.ctx, x, yb = Math.min(P.y1, P.Y(0));
    for (x = Math.ceil(P.x0); x < P.x1; x++) {
      var lam = P.iX(x + 0.5), v = fn(lam);
      if (!(v > 0) || lam < 380 || lam > 780) continue;
      var y = Math.max(P.y0, P.Y(v));
      ctx.fillStyle = O.lambdaCss(lam, alpha);
      ctx.fillRect(x, y, 1.2, yb - y);
    }
  }
  /* label on a physical (always dark) image, independent of the theme */
  function imgPill(txt, x, y, align) {
    var ctx = OV.ctx;
    ctx.font = OV.font(11, '600');
    var w = ctx.measureText(txt).width + 10, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.fillStyle = 'rgba(0,0,0,0.62)'; OV.rrect(x0, y - 9.5, w, 19, 5); ctx.fill();
    OV.text(txt, x0 + 5, y + 0.5, '#ffffff', 11, 'left', 'middle', '600');
  }
  function darkBack(r) {               /* physical images sit on black in both themes */
    var ctx = OV.ctx;
    ctx.fillStyle = '#05070b'; OV.rrect(r.x, r.y, r.w, r.h, 6); ctx.fill();
  }

  /* =========================================================================
   * Michelson: spectrum, degree of coherence γ(τ), colour lookup
   * ======================================================================= */
  var TH_M = 0.15;            /* half field angle of the screen image (rad) */
  var XM = 5000;              /* half width of the mirror field seen on the screen (µm) */
  /* spectrum as a list of lines (σ = 1/λ in 1/µm, weight w); see the tests */
  function buildSpec(src, lam0, dlam) {
    var L = [], i, X = 0, Y = 0, Z = 0, W = 0;
    function add(lam, w) { var c = O.cie(lam); L.push({ s: 1000 / lam, lam: lam, w: w, x: c[0], y: c[1], z: c[2] }); }
    if (src === 'laser') add(lam0, 1);
    else if (src === 'sodium') { add(NA[0], 1); add(NA[1], 1); }
    else if (src === 'gauss') {
      /* Gaussian in wavenumber with FWHM Δσ = Δλ/λ₀² */
      var s0 = 1000 / lam0, fw = 1000 * dlam / (lam0 * lam0), sg = fw / 2.354820045, n = 121;
      for (i = 0; i < n; i++) { var u = -4 + 8 * i / (n - 1); add(1000 / (s0 + u * sg), Math.exp(-0.5 * u * u)); }
    } else for (i = 380; i <= 780; i += 2) add(i, 1);          /* equal-energy white */
    for (i = 0; i < L.length; i++) { W += L[i].w; X += L[i].w * L[i].x; Y += L[i].w * L[i].y; Z += L[i].w * L[i].z; }
    var wb = src === 'white' ? wbOf(X, Y, Z) : null;
    return { key: src + '|' + lam0 + '|' + dlam, src: src, lam0: lam0, dlam: dlam, L: L, W: W, wb: wb, expo: 1 / linMax(X, Y, Z, wb) };
  }
  var SPEC = null;
  function spec() {
    var key = S.src + '|' + S.lam0 + '|' + S.dlam;
    if (!SPEC || SPEC.key !== key) SPEC = buildSpec(S.src, S.lam0, S.dlam);
    return SPEC;
  }
  /* complex degree of temporal coherence at path difference ds (µm) */
  function gam(sp, ds) {
    var re = 0, im = 0, L = sp.L, i;
    for (i = 0; i < L.length; i++) { var p = TAU * L[i].s * ds; re += L[i].w * Math.cos(p); im += L[i].w * Math.sin(p); }
    return [re / sp.W, im / sp.W];
  }
  function detI(sp, d) { return 0.5 * (1 - gam(sp, 2 * d)[0]); }
  function visAt(sp, d) { var g = gam(sp, 2 * d); return Math.sqrt(g[0] * g[0] + g[1] * g[1]); }
  function lcUm(src) {
    src = src || S.src;
    if (src === 'gauss') return S.lam0 * S.lam0 / S.dlam / 1000;
    if (src === 'white') return 580 * 580 / 400 / 1000;
    return Infinity;
  }
  function meanLam() { return S.src === 'sodium' ? 589.29 : S.src === 'white' ? 580 : S.lam0; }
  function defaultSpan(src) {
    if (src === 'laser') return 300;
    if (src === 'sodium') return 800;
    if (src === 'white') return 3;
    return Math.max(3, 1.2 * lcUm('gauss'));
  }
  /* colour of the fringe field as a function of the path difference */
  var MLUT = null;
  function mLUT(sp, a, b) {
    var n = clamp(Math.ceil((b - a) / 0.008), 64, 4096);
    var key = sp.key + '|' + a.toFixed(5) + '|' + b.toFixed(5) + '|' + n;
    if (MLUT && MLUT.key === key) return MLUT;
    var tab = new Uint8ClampedArray(n * 3), L = sp.L, E = sp.expo, wb = sp.wb, o = [0, 0, 0], i, j;
    for (j = 0; j < n; j++) {
      var ds = a + (b - a) * j / (n - 1), X = 0, Y = 0, Z = 0;
      for (i = 0; i < L.length; i++) { var f = L[i].w * 0.5 * (1 - Math.cos(TAU * L[i].s * ds)); X += f * L[i].x; Y += f * L[i].y; Z += f * L[i].z; }
      rgb255(X * E, Y * E, Z * E, o, wb);
      tab[3 * j] = o[0]; tab[3 * j + 1] = o[1]; tab[3 * j + 2] = o[2];
    }
    MLUT = { key: key, tab: tab, n: n, a: a, b: b };
    return MLUT;
  }
  function tiltK() { return 2 * S.alpha * 1e-6 * XM; }   /* extra Δs at the screen edge u = ±1 (µm) */

  /* ---- layout ------------------------------------------------------------- */
  var LAY = null;
  /* keep clear of the formula overlay (top) and the stats line (bottom), which wrap on narrow screens */
  function margins() {
    /* the formula box wraps on narrow screens (measured); the stats line and the
       key hints share one fixed row at the bottom */
    return [Math.min(OV.topInset(64), 130), 48];
  }
  function layout() {
    var W = OV.W, H = OV.H, mg = margins(), top = mg[0], bot = mg[1], m = 14, g = 12;
    var x0 = m, y0 = top, aw = W - 2 * m, ah = H - top - bot, L = { W: W, H: H };
    if (S.view === 'mich') {
      var h1 = Math.round(ah * 0.56), h2 = ah - h1 - g, sw = Math.round((aw - g) * 0.56);
      L.sch = { x: x0, y: y0, w: sw, h: h1 };
      L.scr = { x: x0 + sw + g, y: y0, w: aw - sw - g, h: h1 };
      var iw = Math.round((aw - g) * (aw > 700 ? 0.71 : 0.62));
      L.gr = { x: x0, y: y0 + h1 + g, w: iw, h: h2 };
      L.spec = { x: x0 + iw + g, y: L.gr.y, w: aw - iw - g, h: h2 };
    } else if (S.view === 'fp') {
      var h1f = Math.round(ah * 0.53), h2f = ah - h1f - g, zw = Math.round((aw - g) * 0.54);
      L.zig = { x: x0, y: y0, w: zw, h: h1f };
      L.ph = { x: x0 + zw + g, y: y0, w: aw - zw - g, h: h1f };
      var rw = Math.min(h2f + 10, Math.round((aw - g) * 0.4));
      L.gr = { x: x0, y: y0 + h1f + g, w: aw - rw - g, h: h2f };
      L.ring = { x: x0 + aw - rw, y: L.gr.y, w: rw, h: h2f };
    } else if (S.view === 'film') {
      var lw = Math.round((aw - g) * (aw > 700 ? 0.44 : 0.5)), rx = x0 + lw + g, rw2 = aw - lw - g;
      var gh = Math.round(ah * 0.45), sh = 84, xh = ah - gh - sh - 2 * g;
      L.img = { x: x0, y: y0, w: lw, h: ah };
      L.gr = { x: rx, y: y0, w: rw2, h: gh };
      L.strip = { x: rx, y: y0 + gh + g, w: rw2, h: sh };
      L.xs = { x: rx, y: L.strip.y + sh + g, w: rw2, h: xh };
    } else {
      var h1s = Math.round(ah * 0.54), h2s = ah - h1s - g, s1 = Math.round((aw - g) * 0.55);
      L.sch = { x: x0, y: y0, w: s1, h: h1s };
      L.vis = { x: x0 + s1 + g, y: y0, w: aw - s1 - g, h: h1s };
      L.scr = { x: x0, y: y0 + h1s + g, w: aw, h: h2s };
    }
    LAY = L;
    return L;
  }

  /* =========================================================================
   * Michelson drawing
   * ======================================================================= */
  function beamCols() {
    if (S.src === 'white') return [lamCss(450), lamCss(510), lamCss(570), lamCss(620)];
    return [lamCss(S.src === 'sodium' ? 589.3 : S.lam0)];
  }
  /* a beam segment with wave crests at s = CR·(m + phase) (phase grows with time) */
  var CR = 13;
  function beam(x0, y0, x1, y1, phase, alpha) {
    var ctx = OV.ctx, cols = beamCols(), dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy), k;
    if (L < 1) return;
    var nx = -dy / L, ny = dx / L, ux = dx / L, uy = dy / L;
    ctx.globalAlpha = (alpha == null ? 1 : alpha) * 0.22;           /* cheap glow: a wide faint under-stroke */
    OV.line(x0, y0, x1, y1, cols[Math.floor(cols.length / 2)], 9);
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    for (k = 0; k < cols.length; k++) {
      var off = (k - (cols.length - 1) / 2) * 1.5;
      OV.line(x0 + nx * off, y0 + ny * off, x1 + nx * off, y1 + ny * off, cols[k], cols.length > 1 ? 1.5 : 2.6);
    }
    var f = phase - Math.floor(phase), s;
    for (s = f * CR; s < L; s += CR) {
      var px = x0 + ux * s, py = y0 + uy * s;
      OV.line(px - nx * 4.5, py - ny * 4.5, px + nx * 4.5, py + ny * 4.5, cols[Math.min(cols.length - 1, 1)], 1.3);
    }
    ctx.globalAlpha = 1;
  }
  function mirror(x0, y0, x1, y1, hatchSide, color) {
    var c = OV.col(), dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L * hatchSide, ny = dx / L * hatchSide, k;
    for (k = 0; k <= 8; k++) {
      var px = x0 + dx * k / 8, py = y0 + dy * k / 8;
      OV.line(px, py, px + nx * 6 + dx / L * 4, py + ny * 6 + dy / L * 4, c.muted, 1);
    }
    OV.line(x0, y0, x1, y1, color || c.text, 3.4);
  }
  function drawMichSchem(r) {
    var c = OV.col(), ctx = OV.ctx;
    OV.card(r.x, r.y, r.w, r.h, T('Michelson interferometer'));
    var cx = r.x + Math.round(r.w * 0.42), cy = r.y + Math.round(r.h * 0.50);
    var armR = r.x + r.w - 58 - cx, armU = cy - (r.y + 58), armD = r.y + r.h - 40 - cy;
    var travel = Math.max(14, Math.min(34, armR * 0.24));
    var m1x = cx + armR + travel * clamp(S.d / S.span, -1, 1);
    var m2y = cy - armU, srcX = r.x + 40;
    var lam = meanLam() / 1000, ds = 2 * S.d;
    var ph = S.t * 1.4;                                   /* crest phase (cosmetic propagation) */
    /* beams: in, the two arms, and the two output beams side by side */
    beam(srcX + 18, cy, cx, cy, ph);
    beam(cx, cy, m1x, cy, ph - (cx - srcX) / CR, 0.9);
    beam(m1x, cy - 3, cx, cy - 3, ph - (cx - srcX + m1x - cx) / CR, 0.55);
    beam(cx, cy, cx, m2y, ph - (cx - srcX) / CR, 0.9);
    beam(cx + 3, m2y, cx + 3, cy, ph - (cx - srcX + armU) / CR, 0.55);
    /* output: crests of the M1 beam lag by Δs/λ + ½ (π from the beam splitter) */
    var yScr = cy + armD;
    beam(cx - 3.5, cy, cx - 3.5, yScr, ph - (ds / lam + 0.5));
    beam(cx + 3.5, cy, cx + 3.5, yScr, ph);
    /* beam splitter and compensator plate */
    var bs = 17;
    ctx.fillStyle = c.glass; ctx.strokeStyle = c.glassEdge; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx - bs - 3, cy + bs - 3); ctx.lineTo(cx - bs + 3, cy + bs + 3); ctx.lineTo(cx + bs + 3, cy - bs + 3); ctx.lineTo(cx + bs - 3, cy - bs - 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    var pxp = cx + Math.round(armR * 0.42);
    ctx.beginPath(); ctx.moveTo(pxp - 14, cy + 11); ctx.lineTo(pxp - 9, cy + 16); ctx.lineTo(pxp + 14, cy - 7); ctx.lineTo(pxp + 9, cy - 12); ctx.closePath(); ctx.fillStyle = c.glass; ctx.fill(); ctx.stroke();
    OV.text('P', pxp + 12, cy + 18, c.muted, 11, 'left', 'middle', '700');
    OV.text(T('beam splitter'), cx - bs - 8, cy + bs + 12, c.muted, 11, 'right', 'middle', '600');
    /* source */
    var sc0 = beamCols();
    ctx.fillStyle = c.panel2; OV.rrect(srcX - 14, cy - 18, 32, 36, 6); ctx.fill(); ctx.strokeStyle = c.line2; ctx.stroke();
    OV.dot(srcX + 2, cy, 7, sc0[Math.floor(sc0.length / 2)]);
    var sname = S.src === 'laser' ? T('laser') : S.src === 'sodium' ? T('Na lamp') : S.src === 'gauss' ? T('line source') : T('white lamp');
    OV.text(sname, srcX + 2, cy - 28, c.muted, 11, 'center', 'middle', '600');
    /* M1: movable, with its travel ruler */
    var rul = cy + 40;
    OV.line(cx + armR - travel, rul, cx + armR + travel, rul, c.line2, 1.5);
    OV.line(cx + armR, rul - 5, cx + armR, rul + 5, c.muted, 1.5);
    OV.line(cx + armR - travel, rul - 3, cx + armR - travel, rul + 3, c.muted, 1);
    OV.line(cx + armR + travel, rul - 3, cx + armR + travel, rul + 3, c.muted, 1);
    OV.dot(m1x, rul, 4.5, c.warn, c.bg);
    mirror(m1x, cy - 26, m1x, cy + 26, 1, c.warn);
    OV.pill('M1', m1x + 2, cy - 38, c.warn, 12, 'center');
    OV.text('d = ' + fLen(S.d), cx + armR, rul + 16, c.warn, 11.5, 'center', 'middle', '700');
    /* M2: fixed, tiltable (tilt exaggerated in the drawing) */
    var ta = clamp(S.alpha / 400, 0, 1) * 10 * PI / 180, hw = 26;
    mirror(cx - hw * Math.cos(ta), m2y + hw * Math.sin(ta), cx + hw * Math.cos(ta), m2y - hw * Math.sin(ta), 1, c.accent2);
    OV.pill('M2', cx + hw + 8, m2y - 4, c.accent2, 12, 'left');
    if (S.alpha > 0) OV.text('α = ' + Math.round(S.alpha) + ' µrad (' + T('exaggerated') + ')', cx + hw + 8, m2y + 16, c.accent2, 10.5, 'left', 'middle', '600');
    /* lens and screen */
    var ly = cy + Math.round(armD * 0.52);
    ctx.beginPath(); ctx.ellipse(cx, ly, 20, 5.5, 0, 0, TAU); ctx.fillStyle = c.glass; ctx.fill(); ctx.strokeStyle = c.glassEdge; ctx.stroke();
    OV.text(T('lens'), cx + 26, ly, c.muted, 11, 'left', 'middle', '600');
    OV.line(cx - 34, yScr + 2, cx + 34, yScr + 2, c.text, 3);
    OV.text(T('screen / detector'), cx + 40, yScr + 2, c.muted, 11, 'left', 'middle', '600');
    /* the two output waves: in step or not? */
    var fr = ds / lam + 0.5, frac = fr - Math.round(fr);
    var inStep = Math.abs(frac) < 0.25;
    OV.text(T('two output waves:') + ' ' + (inStep ? T('crests in step') : T('crests out of step')), r.x + 12, r.y + r.h - 14, inStep ? c.good : c.muted, 11, 'left', 'middle', '600');
    LAY.mich = { cx: cx, cy: cy, m1x: m1x, m2y: m2y, armR: armR, travel: travel };
  }

  function drawMichScreen(r) {
    var c = OV.col(), ctx = OV.ctx, sp = spec();
    OV.card(r.x, r.y, r.w, r.h, S.alpha > 0 ? T('Screen: fringes of equal thickness') : T('Screen: rings of equal inclination'));
    var side = Math.max(60, Math.min(r.w - 24, r.h - 46)), cx = r.x + r.w / 2, cy = r.y + 30 + (r.h - 34) / 2;
    var R0 = side / 2, N = Math.min(200, Math.round(side / 1.6));
    var k = tiltK(), d = S.d, c0 = Math.cos(TH_M);
    var a = Math.min(2 * d, 2 * d * c0) - k - 1e-4, b = Math.max(2 * d, 2 * d * c0) + k + 1e-4;
    var lut = mLUT(sp, a, b), tab = lut.tab, n1 = lut.n - 1, scl = n1 / (b - a);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R0, 0, TAU); ctx.clip();
    OV.raster(N, N, function (i, j, out) {
      var u = 2 * (i + 0.5) / N - 1, v = 2 * (j + 0.5) / N - 1, rho = Math.sqrt(u * u + v * v);
      if (rho > 1) rho = 1;
      var q = (2 * d * Math.cos(TH_M * rho) + k * u - a) * scl;
      if (q < 0) q = 0; else if (q > n1) q = n1;
      var i0 = Math.floor(q), f = q - i0, i1 = i0 < n1 ? i0 + 1 : i0;
      var vg = rho > 0.78 ? 1 - 2.2 * (rho - 0.78) : 1;            /* soft vignette at the rim */
      out[0] = vg * (tab[3 * i0] + f * (tab[3 * i1] - tab[3 * i0]));
      out[1] = vg * (tab[3 * i0 + 1] + f * (tab[3 * i1 + 1] - tab[3 * i0 + 1]));
      out[2] = vg * (tab[3 * i0 + 2] + f * (tab[3 * i1 + 2] - tab[3 * i0 + 2]));
    }, cx - R0, cy - R0, side, side, true);
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, R0, 0, TAU); ctx.strokeStyle = c.line2; ctx.lineWidth = 1.5; ctx.stroke();
    /* detector spot at the centre */
    ctx.beginPath(); ctx.arc(cx, cy, 5, 0, TAU); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2; ctx.stroke();
    OV.text('θ = ' + (TH_M * 180 / PI).toFixed(1) + '°', cx + R0 * 0.72, cy + R0 * 0.92, 'rgba(255,255,255,0.6)', 10.5, 'center', 'middle', '600');
    LAY.screen = { cx: cx, cy: cy, R: R0 };
  }

  /* interferogram I(d) at the screen centre, envelope ½(1 ± |γ|) */
  var ICACHE = null;
  function interfData(sp, span, nPts) {
    var key = sp.key + '|' + span + '|' + nPts;
    if (ICACHE && ICACHE.key === key) return ICACHE;
    var pts = [], up = [], lo = [], i, nE = 360;
    for (i = 0; i <= nPts; i++) { var d = -span + 2 * span * i / nPts; pts.push([d, detI(sp, d)]); }
    for (i = 0; i <= nE; i++) { var d2 = -span + 2 * span * i / nE, v = visAt(sp, d2); up.push([d2, 0.5 * (1 + v)]); lo.push([d2, 0.5 * (1 - v)]); }
    ICACHE = { key: key, pts: pts, up: up, lo: lo, strip: null };
    return ICACHE;
  }
  var GR = null;
  function drawInterf(r) {
    var c = OV.col(), ctx = OV.ctx, sp = spec(), span = S.span;
    var plotW = Math.max(100, r.w - 60), per = meanLam() / 2000;
    var resolved = per / (2 * span) * plotW > 5;
    var D = interfData(sp, span, resolved ? Math.min(3000, Math.round(plotW * 2)) : 8);
    var lineCol = S.src === 'white' ? c.text : lamCss(meanLam());
    var P = OV.plot(r, {
      title: T('Interferogram: detector signal at the screen centre'),
      xr: [-span, span], yr: [-0.2, 1.5], yticks: [0, 0.5, 1],
      xlabel: T('mirror displacement d (µm)'), ylabel: 'I / I₀',
      curves: resolved ? [{ pts: D.pts, color: lineCol, width: 1.5 }] : [], legend: false
    });
    GR = P;
    ctx.save(); ctx.beginPath(); ctx.rect(P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0); ctx.clip();
    var i;
    if (!resolved) {
      /* fringes far denser than a pixel: show the band they fill */
      ctx.beginPath();
      for (i = 0; i < D.up.length; i++) { var pu = [P.X(D.up[i][0]), P.Y(D.up[i][1])]; if (i) ctx.lineTo(pu[0], pu[1]); else ctx.moveTo(pu[0], pu[1]); }
      for (i = D.lo.length - 1; i >= 0; i--) ctx.lineTo(P.X(D.lo[i][0]), P.Y(D.lo[i][1]));
      ctx.closePath(); ctx.fillStyle = lamCss(meanLam(), 0.4); ctx.fill();
    }
    var upP = [], loP = [];
    for (i = 0; i < D.up.length; i++) { upP.push([P.X(D.up[i][0]), P.Y(D.up[i][1])]); loP.push([P.X(D.lo[i][0]), P.Y(D.lo[i][1])]); }
    OV.poly(upP, c.warn, 1.8, [6, 4]); OV.poly(loP, c.warn, 1.8, [6, 4]);
    /* true-colour strip: what the detector "sees" at each d */
    if (resolved) {
      var y0s = P.Y(-0.05), y1s = P.Y(-0.17), key = D.key + '|' + P.x0 + '|' + P.x1;
      if (!D.strip || D.strip.key !== key) {
        var cols = [], o = [0, 0, 0], L = sp.L, E = sp.expo;
        for (var x = Math.floor(P.x0); x <= P.x1; x++) {
          var ds = 2 * P.iX(x + 0.5), X = 0, Y = 0, Z = 0, j;
          for (j = 0; j < L.length; j++) { var f = L[j].w * 0.5 * (1 - Math.cos(TAU * L[j].s * ds)); X += f * L[j].x; Y += f * L[j].y; Z += f * L[j].z; }
          rgb255(X * E, Y * E, Z * E, o, sp.wb); cols.push('rgb(' + (o[0] | 0) + ',' + (o[1] | 0) + ',' + (o[2] | 0) + ')');
        }
        D.strip = { key: key, cols: cols, x: Math.floor(P.x0) };
      }
      for (i = 0; i < D.strip.cols.length; i++) { ctx.fillStyle = D.strip.cols[i]; ctx.fillRect(D.strip.x + i, y1s, 1.2, y0s - y1s); }
    }
    ctx.restore();
    /* current mirror position */
    var xd = P.X(S.d), Ic = detI(sp, S.d);
    OV.line(xd, P.y0, xd, P.y1, c.warn, 1.6);
    OV.dot(xd, P.Y(Ic), 4.5, c.warn, c.bg);
    var lab = T('envelope') + ' ½(1 ± |γ(τ)|)', leftSide = xd > (P.x0 + P.x1) / 2;
    var labW = OV.pill(lab, leftSide ? P.x0 + 6 : P.x1 - 6, P.Y(1.27), c.warn, 11, leftSide ? 'left' : 'right', 0.7);
    /* loupe: the real fringes around the current position (kept clear of the envelope label on narrow plots) */
    if (!resolved) {
      var room = (leftSide ? xd - P.x0 : P.x1 - xd) - labW - 10;
      var lw = Math.max(80, Math.min(190, (P.x1 - P.x0) * 0.42, 2 * room)), lh = P.Y(1.08) - P.Y(1.46);
      var lx = clamp(xd - lw / 2, P.x0 + 2, P.x1 - lw - 2), ly = P.Y(1.46);
      ctx.fillStyle = c.light ? 'rgba(255,255,255,0.95)' : 'rgba(10,13,20,0.95)';
      OV.rrect(lx, ly, lw, lh, 6); ctx.fill(); ctx.strokeStyle = c.warn; ctx.lineWidth = 1; ctx.stroke();
      OV.line(xd, ly + lh, xd, P.Y(1.02), c.warn, 1, [2, 3]);
      var half = 3 * per, pts = [], m;
      for (m = 0; m <= 120; m++) { var dd = S.d - half + 2 * half * m / 120; pts.push([lx + 4 + (lw - 8) * m / 120, ly + lh - 4 - (lh - 8) * detI(sp, dd)]); }
      OV.poly(pts, lineCol, 1.6);
      OV.line(lx + lw / 2, ly + 2, lx + lw / 2, ly + lh - 2, c.warn, 1, [2, 2]);
      var zoom = (2 * span / (P.x1 - P.x0)) / (2 * half / (lw - 8));
      OV.text(T('zoom') + ' ×' + Math.round(zoom), lx + 6, ly + 9, c.muted, 10, 'left', 'middle', '700');
    }
  }
  function specShape(lam) {
    if (S.src === 'laser') { var u = (lam - S.lam0) / 0.025; return Math.exp(-u * u); }
    if (S.src === 'sodium') { var a = (lam - NA[0]) / 0.02, b = (lam - NA[1]) / 0.02; return Math.exp(-a * a) + Math.exp(-b * b); }
    if (S.src === 'gauss') {
      var s0 = 1000 / S.lam0, fw = 1000 * S.dlam / (S.lam0 * S.lam0), sg = fw / 2.354820045, q = (1000 / lam - s0) / sg;
      return Math.exp(-0.5 * q * q);
    }
    return lam >= 380 && lam <= 780 ? 1 : 0;
  }
  function specWin() {
    if (S.src === 'laser') return [S.lam0 - 1.5, S.lam0 + 1.5];
    if (S.src === 'sodium') return [587.8, 591];
    if (S.src === 'gauss') return [Math.max(300, S.lam0 - 3 * S.dlam), Math.min(850, S.lam0 + 3 * S.dlam)];
    return [360, 800];
  }
  function drawSpec(r) {
    var c = OV.col(), win = specWin();
    var P = OV.plot(r, {
      title: T('Spectrum S(λ)'), xr: win, yr: [0, S.src === 'sodium' ? 1.75 : 1.5], yticks: [0, 1], padL: 30,
      xlabel: 'λ (nm)', curves: [{ fn: specShape, n: 700, color: c.text, width: 1.3 }], legend: false
    });
    specFill(P, specShape, 0.85);
    if (S.src === 'sodium') {
      OV.text('D₂', P.X(NA[0]) - 4, P.Y(1.08), c.text, 10.5, 'right', 'middle', '700');
      OV.text('D₁', P.X(NA[1]) + 4, P.Y(1.08), c.text, 10.5, 'left', 'middle', '700');
      OV.text('Δλ = 0.597 nm', (P.x0 + P.x1) / 2, P.Y(1.32), c.muted, 10.5, 'center', 'middle', '600');
    } else if (S.src === 'gauss') {
      var hl = P.X(S.lam0 - S.dlam / 2), hr = P.X(S.lam0 + S.dlam / 2), yh = P.Y(0.5);
      OV.line(hl, yh, hr, yh, c.warn, 1.5);
      OV.text('Δλ', hr + 4, yh, c.warn, 10.5, 'left', 'middle', '700');
    }
    OV.text('FT ⟶ |γ(τ)|', (P.x0 + P.x1) / 2, P.Y(S.src === 'sodium' ? 1.6 : 1.3), c.warn, 11, 'center', 'middle', '700');
  }
  function renderMich() {
    drawMichSchem(LAY.sch);
    drawMichScreen(LAY.scr);
    drawInterf(LAY.gr);
    drawSpec(LAY.spec);
  }

  /* =========================================================================
   * Fabry–Pérot
   * ======================================================================= */
  /* sum of the first N transmitted partial waves (1−R) R^k e^{ikδ} -> |Σ|² */
  function fpPhasorT(R, delta, N) {
    var re = 0, im = 0, a = 1 - R, k;
    for (k = 0; k < N; k++) { re += a * Math.cos(k * delta); im += a * Math.sin(k * delta); a *= R; }
    return re * re + im * im;
  }
  function Fcoef(R) { return 4 * R / ((1 - R) * (1 - R)); }
  function fwhmDelta(R) { return 4 * Math.asin(Math.min(1, 1 / Math.sqrt(Fcoef(R)))); }   /* full width at half maximum of an Airy peak, in δ */
  function fpColour() { return lamCss(S.fpLam); }
  function drawZig(r) {
    var c = OV.col(), ctx = OV.ctx, R = S.R, col = O.lambdaRGB(S.fpLam), lc = OV.col().light ? 0.75 : 1;
    OV.card(r.x, r.y, r.w, r.h, T('Multiple-beam interference'));
    var xa = r.x + Math.round(r.w * 0.30), xb = r.x + Math.round(r.w * 0.58), bot = r.y + r.h - 16;
    var ang = 10 * PI / 180, dy = (xb - xa) * Math.tan(ang), top = r.y + 44 + (xa - 9 - r.x - 16) * Math.tan(ang);
    function css(a) { return O.rgbCss([col[0] * lc, col[1] * lc, col[2] * lc], a); }
    /* mirror plates */
    ctx.fillStyle = c.glass; ctx.fillRect(xa - 9, top - 14, 9, bot - top + 14); ctx.fillRect(xb, top - 14, 9, bot - top + 14);
    OV.line(xa, top - 14, xa, bot, c.glassEdge, 2.4); OV.line(xb, top - 14, xb, bot, c.glassEdge, 2.4);
    OV.text('R', xa - 5, top - 22, c.muted, 11, 'center', 'middle', '700');
    OV.text('R', xb + 5, top - 22, c.muted, 11, 'center', 'middle', '700');
    OV.arrow((xa + xb) / 2 - 2, top - 22, xa + 2, top - 22, c.muted, 1.2, 6); OV.arrow((xa + xb) / 2 + 2, top - 22, xb - 2, top - 22, c.muted, 1.2, 6);
    OV.text('d', (xa + xb) / 2, top - 31, c.muted, 11, 'center', 'middle', '700');
    /* incoming beam, and its strong first reflection at the outer surface */
    var tn = Math.tan(ang), y0 = top + 6, inX = r.x + 16, inY = y0 - (xa - 9 - inX) * tn;
    ctx.globalAlpha = 0.22; OV.line(inX, inY, xa - 9, y0, css(1), 9); ctx.globalAlpha = 1;
    OV.line(inX, inY, xa - 9, y0, css(1), 3);
    ctx.globalAlpha = 0.12 + 0.88 * R;
    OV.line(xa - 9, y0, inX, y0 + (xa - 9 - inX) * tn, css(1), 1 + 1.8 * R);
    ctx.globalAlpha = 1;
    OV.text(T('in'), inX, inY - 10, c.muted, 11, 'left', 'middle', '600');
    var k, x = xa, y = y0, xe = r.x + r.w - 26, clocks = [];
    for (k = 0; k < 120; k++) {
      var nx = k % 2 === 0 ? xb : xa, ny = y + dy;
      if (ny > bot - 2) break;
      var I = Math.pow(R, k);                  /* intensity ∝ R^k after k internal reflections */
      if (I < 0.01) break;
      ctx.globalAlpha = 0.12 + 0.88 * I;
      OV.line(x, y, nx, ny, css(1), 1 + 1.8 * I);
      if (k % 2 === 0) {                        /* leaves through the right mirror: transmitted wave m = k/2 */
        var m = k / 2, It = Math.pow(R, 2 * m), yEnd = ny + (xe - 12 - nx - 9) * tn;
        if (yEnd < bot + 10) {
          ctx.globalAlpha = 0.12 + 0.88 * It;
          OV.line(nx + 9, ny, xe - 12, yEnd, css(1), 1 + 1.8 * It);
          clocks.push({ m: m, y: yEnd, I: It });
        }
      } else {                                  /* leaves to the left (reflected side) */
        var Ir = Math.pow(R, k) * (1 - R);
        ctx.globalAlpha = 0.12 + 0.88 * Math.sqrt(Ir);
        OV.line(nx - 9, ny, r.x + 16, ny + (nx - 9 - r.x - 16) * tn, css(1), 1 + 1.4 * Math.sqrt(Ir));
      }
      x = nx; y = ny;
    }
    ctx.globalAlpha = 1;
    /* phase clocks: partial wave m carries the phase m·δ (same orientation as the phasor plot) */
    for (k = 0; k < clocks.length; k++) {
      var ck = clocks[k], th = ck.m * S.delta, rr = 7.5;
      ctx.globalAlpha = 0.25 + 0.75 * Math.sqrt(ck.I);
      ctx.beginPath(); ctx.arc(xe, ck.y, rr, 0, TAU); ctx.strokeStyle = c.muted; ctx.lineWidth = 1; ctx.stroke();
      OV.line(xe, ck.y, xe + rr * Math.cos(th), ck.y - rr * Math.sin(th), css(1), 2);
      ctx.globalAlpha = 1;
      if (k < 3 && clocks.length > 1) OV.text(k === 0 ? '1' : k === 1 ? 'R eⁱᵟ' : 'R² e²ⁱᵟ', xe - 12, ck.y - 9, c.muted, 10.5, 'right', 'middle', '600');
    }
    if (clocks.length) OV.text(T('phase'), xe, clocks[0].y - 16, c.muted, 10, 'center', 'middle', '700');
    OV.text(T('brightness ∝ R^k'), r.x + 12, r.y + r.h - 12, c.muted, 10.5, 'left', 'middle', '600');
    LAY.fpm = { xb: xb, top: top, bot: bot };
  }
  function drawPhasor(r) {
    var c = OV.col(), ctx = OV.ctx, R = S.R, dl = S.delta, col = O.lambdaRGB(S.fpLam), lc = c.light ? 0.75 : 1;
    OV.card(r.x, r.y, r.w, r.h, T('Phasor sum of the transmitted partial waves'));
    var bx0 = -0.38, bx1 = 1.18, by = 0.86;
    var sc = Math.min((r.w - 28) / (bx1 - bx0), (r.h - 48) / (2 * by));
    var ox = r.x + 14 + ((r.w - 28) - (bx1 - bx0) * sc) / 2 - bx0 * sc, oy = r.y + 28 + (r.h - 34) / 2;
    function P(re, im) { return [ox + re * sc, oy - im * sc]; }
    ctx.save(); ctx.beginPath(); ctx.rect(r.x + 2, r.y + 24, r.w - 4, r.h - 26); ctx.clip();
    /* axes */
    var a0 = P(bx0, 0), a1 = P(bx1, 0), b0 = P(0, -by), b1 = P(0, by);
    OV.line(a0[0], a0[1], a1[0], a1[1], c.line2, 1); OV.line(b0[0], b0[1], b1[0], b1[1], c.line2, 1);
    OV.text('Re', a1[0] - 4, a1[1] - 9, c.muted, 10, 'right', 'middle', '700');
    OV.text('Im', b1[0] + 6, b1[1] + 8, c.muted, 10, 'left', 'middle', '700');
    /* locus of the resultant as δ varies: a circle through (1−R)/(1+R) and 1 */
    var cc = P(1 / (1 + R), 0);
    ctx.beginPath(); ctx.arc(cc[0], cc[1], R / (1 + R) * sc, 0, TAU); ctx.strokeStyle = c.muted; ctx.setLineDash([3, 4]); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
    var one = P(1, 0);
    OV.line(one[0], one[1] - 5, one[0], one[1] + 5, c.good, 2);
    OV.text('1', one[0] + 5, one[1] + 10, c.good, 10.5, 'left', 'middle', '700');
    /* the partial waves head to tail: (1−R) R^k e^{ikδ} */
    function chain(Pf, scl) {
      var re = 0, im = 0, amp = 1 - R, k, x0 = 0, x1 = 0, y0 = 0, y1 = 0;
      for (k = 0; k < 600; k++) {
        if (amp * scl < 0.3) break;
        var nre = re + amp * Math.cos(k * dl), nim = im + amp * Math.sin(k * dl);
        var p0 = Pf(re, im), p1 = Pf(nre, nim), fade = Math.pow(R, k);
        var cs = O.rgbCss([col[0] * lc, col[1] * lc, col[2] * lc], 0.25 + 0.75 * fade);
        if (amp * scl > 9 && k < 40) OV.arrow(p0[0], p0[1], p1[0], p1[1], cs, 1.8, Math.min(8, amp * scl * 0.4));
        else OV.line(p0[0], p0[1], p1[0], p1[1], cs, 1.4);
        re = nre; im = nim; amp *= R;
        x0 = Math.min(x0, re); x1 = Math.max(x1, re); y0 = Math.min(y0, im); y1 = Math.max(y1, im);
      }
      return [x0, x1, y0, y1];
    }
    var bb = chain(P, sc);
    /* angle δ between the first two phasors */
    if ((1 - R) * R * sc > 12) {
      var q0 = P(1 - R, 0), rad = Math.min(22, (1 - R) * sc * 0.45);
      var aEnd = -((dl + PI) % TAU - PI);
      ctx.beginPath(); ctx.arc(q0[0], q0[1], rad, Math.min(0, aEnd), Math.max(0, aEnd)); ctx.strokeStyle = c.warn; ctx.lineWidth = 1.3; ctx.stroke();
      OV.text('δ', q0[0] + (rad + 9) * Math.cos(aEnd / 2), q0[1] + (rad + 9) * Math.sin(aEnd / 2), c.warn, 11, 'center', 'middle', '700');
    }
    /* resultant E_T = (1−R)/(1 − R e^{iδ}) */
    var den = 1 - 2 * R * Math.cos(dl) + R * R, Er = (1 - R) * (1 - R * Math.cos(dl)) / den, Ei = (1 - R) * R * Math.sin(dl) / den;
    var o0 = P(0, 0), e1 = P(Er, Ei);
    OV.arrow(o0[0], o0[1], e1[0], e1[1], c.warn, 2.8, 11);
    ctx.restore();
    /* magnifier: at high R the off-resonance spiral is tiny, so show it enlarged */
    var ext = Math.max(bb[1] - bb[0], bb[3] - bb[2]);
    if (ext * sc < 60 && r.h > 160) {
      var bs = Math.round(Math.min(r.w * 0.36, r.h * 0.42)), lx = r.x + r.w - bs - 10, ly = r.y + r.h - bs - 10;
      var mg = bs * 0.8 / Math.max(ext * sc, 1e-6), sc2 = sc * mg, mx = (bb[0] + bb[1]) / 2, my = (bb[2] + bb[3]) / 2;
      ctx.fillStyle = c.light ? 'rgba(255,255,255,0.96)' : 'rgba(10,13,20,0.96)';
      OV.rrect(lx, ly, bs, bs, 7); ctx.fill(); ctx.strokeStyle = c.warn; ctx.lineWidth = 1; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.rect(lx + 1, ly + 1, bs - 2, bs - 2); ctx.clip();
      var P2 = function (a, b) { return [lx + bs / 2 + (a - mx) * sc2, ly + bs / 2 - (b - my) * sc2]; };
      chain(P2, sc2);
      var q0 = P2(0, 0), q1 = P2(Er, Ei);
      OV.arrow(q0[0], q0[1], q1[0], q1[1], c.warn, 2.2, 9);
      ctx.restore();
      OV.text(T('zoom') + ' ×' + Math.round(mg), lx + 7, ly + 10, c.muted, 10, 'left', 'middle', '700');
      ctx.beginPath(); ctx.arc(o0[0], o0[1], 9, 0, TAU); ctx.strokeStyle = c.warn; ctx.lineWidth = 1; ctx.stroke();
    }
    var Tt = O.fabryPerot(R, dl);
    OV.pill('E_T:  |E_T|² = T = ' + Tt.toFixed(3), r.x + 12, r.y + r.h - 16, c.warn, 11.5, 'left');
    if (r.w > 400) OV.text(T('dashed circle: where E_T goes as δ varies'), r.x + r.w - 12, r.y + 15, c.muted, 10, 'right', 'middle', '600');
  }
  function dispDelta() { var v = S.delta / PI; v = ((v + 1) % 2 + 2) % 2 - 1; return v; }  /* δ/π in [−1, 1) */
  var FPG = null;
  function drawAiry(r) {
    var c = OV.col(), R = S.R, i;
    var cmp = [0.2, 0.5, 0.8, 0.95], curves = [];
    var faint = c.light ? 'rgba(60,70,95,0.32)' : 'rgba(190,200,225,0.28)';
    for (i = 0; i < cmp.length; i++) if (Math.abs(cmp[i] - R) > 0.02) (function (Rc) { curves.push({ fn: function (x) { return O.fabryPerot(Rc, x * PI); }, color: faint, width: 1.2, n: 600 }); })(cmp[i]);
    var Delta0 = 4 * PI * S.fpD * 1e6 * (S.dblD / 1000) / (S.fpLam * S.fpLam);
    if (S.dbl) curves.push({ fn: function (x) { return O.fabryPerot(R, x * PI - Delta0); }, color: c.pink, width: 1.8, n: 900, dash: [5, 3], label: 'λ + Δλ' });
    curves.push({ fn: function (x) { return O.fabryPerot(R, x * PI); }, color: fpColour(), width: 2.4, n: 900, label: 'R = ' + R.toFixed(3) });
    var xd = dispDelta();
    var P = OV.plot(r, {
      title: T('Transmission: Airy function T(δ)'), xr: [-1, 3], yr: [0, 1.16], yticks: [0, 0.5, 1], xticks: [-1, 0, 1, 2, 3],
      xfmt: function (v) { return v === 0 ? '0' : v === 1 ? 'π' : v === -1 ? '−π' : v + 'π'; },
      xlabel: T('round-trip phase δ'), ylabel: 'T', curves: curves, legendAt: [0.5, 0.42],
      vlines: [{ x: xd, color: c.warn, dash: [1, 0], width: 1.8, label: 'δ' }, { x: xd + 2, color: c.warn, dash: [3, 3], width: 1.2 }]
    });
    FPG = P;
    OV.dot(P.X(xd), P.Y(O.fabryPerot(R, S.delta)), 4.5, c.warn, c.bg);
    /* comparison labels at the valleys */
    for (i = 0; i < cmp.length; i++) if (Math.abs(cmp[i] - R) > 0.02 && cmp[i] < 0.7) {
      var tm = Math.pow(1 - cmp[i], 2) / Math.pow(1 + cmp[i], 2);
      OV.text(String(cmp[i]), P.X(1), P.Y(tm) - 7, c.muted, 9.5, 'center', 'middle', '600');
    }
    /* FWHM and FSR markers */
    var hw = fwhmDelta(R) / PI;
    if (hw < 0.9) {
      var yh = P.Y(0.5);
      OV.line(P.X(2 - hw / 2), yh, P.X(2 + hw / 2), yh, c.good, 2);
      OV.text('FWHM = 2π/F*', P.X(2 + hw / 2) + 6, yh, c.good, 10.5, 'left', 'middle', '700');
    }
    var yf = P.Y(1.08);
    OV.arrow(P.X(1), yf, P.X(0) + 2, yf, c.muted, 1.2, 6); OV.arrow(P.X(1), yf, P.X(2) - 2, yf, c.muted, 1.2, 6);
    OV.pill(T('free spectral range'), P.X(1), yf, c.muted, 10, 'center', 0.85);
  }
  /* mean of the Airy function over the phase interval [d − h, d + h] (closed form), so that rings
     thinner than a raster cell keep their flux instead of breaking into dots */
  function airyInt(q, x) { return Math.atan(q * Math.tan(x / 2)) + PI * Math.round(x / TAU); }
  function airyMean(F, d, h) {
    if (h < 1e-3) { var s = Math.sin(d / 2); return 1 / (1 + F * s * s); }
    var q = Math.sqrt(1 + F);
    return (airyInt(q, d + h) - airyInt(q, d - h)) / (q * h);
  }
  var RLUT = null;
  function drawFpRings(r) {
    var c = OV.col(), ctx = OV.ctx;
    OV.card(r.x, r.y, r.w, r.h, T('Ring pattern (transmitted)'));
    var side = Math.max(60, Math.min(r.w - 24, r.h - 40)), cx = r.x + r.w / 2, cy = r.y + 26 + (r.h - 30) / 2, R0 = side / 2;
    var key = S.fpLam;
    if (!RLUT || RLUT.key !== key) {
      var cm = O.cie(S.fpLam), E = 1 / linMax(cm[0], cm[1], cm[2]), tab = new Uint8ClampedArray(257 * 3), o = [0, 0, 0], j;
      for (j = 0; j <= 256; j++) { var f = j / 256; rgb255(cm[0] * E * f, cm[1] * E * f, cm[2] * E * f, o); tab[3 * j] = o[0]; tab[3 * j + 1] = o[1]; tab[3 * j + 2] = o[2]; }
      RLUT = { key: key, tab: tab };
    }
    var tab2 = RLUT.tab, N = Math.min(240, Math.round(side / 1.3)), thM = 0.03, dc = 4 * PI * S.fpD * 1e6 / S.fpLam;
    var F = Fcoef(S.R), dl = S.delta, dbl = S.dbl, D0 = 4 * PI * S.fpD * 1e6 * (S.dblD / 1000) / (S.fpLam * S.fpLam);
    /* the pattern depends on the radius only: tabulate it, each entry averaged over one raster cell */
    var np = 2 * N, prof = new Uint16Array(np + 1), k;
    for (k = 0; k <= np; k++) {
      var rh = k / np, ct = Math.cos(thM * rh), d1 = dl + dc * (ct - 1), hc = dc * thM * Math.sin(thM * rh) / N, I = airyMean(F, d1, hc);   /* hc: half the phase spread across a cell */
      if (dbl) I = 0.5 * (I + airyMean(F, d1 - D0 * ct, hc));
      prof[k] = Math.round(I * 256) * 3;
    }
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R0, 0, TAU); ctx.clip();
    OV.raster(N, N, function (i, j, out) {
      var u = 2 * (i + 0.5) / N - 1, v = 2 * (j + 0.5) / N - 1, rho = Math.sqrt(u * u + v * v);
      if (rho > 1) rho = 1;
      var q = prof[Math.round(rho * np)];
      out[0] = tab2[q]; out[1] = tab2[q + 1]; out[2] = tab2[q + 2];
    }, cx - R0, cy - R0, side, side, true);
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, R0, 0, TAU); ctx.strokeStyle = c.line2; ctx.lineWidth = 1.5; ctx.stroke();
    LAY.ringc = { cx: cx, cy: cy, R: R0 };
  }
  function renderFP() {
    drawZig(LAY.zig);
    drawPhasor(LAY.ph);
    drawAiry(LAY.gr);
    drawFpRings(LAY.ring);
  }

  /* =========================================================================
   * Thin films
   * ======================================================================= */
  /* exact two-interface (Airy) reflectance at normal incidence, real indices.
     Same expression as O.thinFilm (checked in the tests), but cheap enough to
     tabulate thousands of thicknesses × 201 wavelengths. */
  function filmRefl(n0, n1, n2, d, lam) {
    var r01 = (n0 - n1) / (n0 + n1), r12 = (n1 - n2) / (n1 + n2), p = r01 * r12, cs = Math.cos(4 * PI * n1 * d / lam);
    return (r01 * r01 + r12 * r12 + 2 * p * cs) / (1 + p * p + 2 * p * cs);
  }
  function filmNs(lam) {
    if (S.film === 'soap') return [1, O.nWater(lam), 1];
    if (S.film === 'oil') return [1, N_OIL, O.nWater(lam)];
    if (S.film === 'ar') return [1, S.nf, N_GLASS];
    return [N_GLASS, 1, N_GLASS];                              /* Newton: air gap between glasses */
  }
  function filmRref() { return S.film === 'newton' ? 0.17 : S.film === 'ar' ? 0.075 : S.film === 'oil' ? 0.09 : 0.085; }
  function filmDmax() { return S.film === 'newton' ? 6000 : S.film === 'ar' ? 700 : 2400; }
  var FLUT = null;
  function filmLUT() {
    var white = S.illum === 'white' || S.film === 'ar';
    var key = [S.film, white, S.fLam, S.nf].join('|');
    if (FLUT && FLUT.key === key) return FLUT;
    var dmax = filmDmax(), n = Math.round(dmax / 1.5) + 1, lams = white ? CMF.lam : [S.fLam], nl = lams.length, i, j;
    var A = new Float64Array(nl), B = new Float64Array(nl), Pp = new Float64Array(nl), Kk = new Float64Array(nl);
    var cx = new Float64Array(nl), cy = new Float64Array(nl), cz = new Float64Array(nl), X0 = 0, Y0 = 0, Z0 = 0;
    for (j = 0; j < nl; j++) {
      var ns = filmNs(lams[j]), r01 = (ns[0] - ns[1]) / (ns[0] + ns[1]), r12 = (ns[1] - ns[2]) / (ns[1] + ns[2]);
      A[j] = r01 * r01 + r12 * r12; Pp[j] = r01 * r12; B[j] = 1 + Pp[j] * Pp[j]; Kk[j] = 4 * PI * ns[1] / lams[j];
      var cm = white ? [CMF.x[j], CMF.y[j], CMF.z[j]] : O.cie(lams[j]);
      cx[j] = cm[0]; cy[j] = cm[1]; cz[j] = cm[2]; X0 += cm[0]; Y0 += cm[1]; Z0 += cm[2];
    }
    var wb = white ? wbOf(X0, Y0, Z0) : null;
    var E = 1 / (filmRref() * linMax(X0, Y0, Z0, wb)), tab = new Uint8ClampedArray(n * 3), lum = new Float32Array(n), o = [0, 0, 0];
    for (i = 0; i < n; i++) {
      var d = dmax * i / (n - 1), X = 0, Y = 0, Z = 0;
      for (j = 0; j < nl; j++) { var cs = Math.cos(Kk[j] * d), q = 2 * Pp[j] * cs, Rr = (A[j] + q) / (B[j] + q); X += Rr * cx[j]; Y += Rr * cy[j]; Z += Rr * cz[j]; }
      rgb255(X * E, Y * E, Z * E, o, wb);
      tab[3 * i] = o[0]; tab[3 * i + 1] = o[1]; tab[3 * i + 2] = o[2]; lum[i] = Y / Y0;
    }
    FLUT = { key: key, tab: tab, lum: lum, n: n, dmax: dmax, white: white };
    return FLUT;
  }
  function lutAt(L, d, out) {
    var q = d / L.dmax * (L.n - 1);
    if (q < 0) q = 0; else if (q > L.n - 1) q = L.n - 1;
    var i0 = Math.floor(q), f = q - i0, i1 = i0 < L.n - 1 ? i0 + 1 : i0, t = L.tab;
    out[0] = t[3 * i0] + f * (t[3 * i1] - t[3 * i0]); out[1] = t[3 * i0 + 1] + f * (t[3 * i1 + 1] - t[3 * i0 + 1]); out[2] = t[3 * i0 + 2] + f * (t[3 * i1 + 2] - t[3 * i0 + 2]);
    return out;
  }
  /* soap film: thickness (nm) at (u across, z down) after t seconds of drainage */
  function soapD(u, z, t) {
    var D = 1700 / (1 + t / 16), zb = 0.32 * (1 - Math.exp(-t / 40));
    if (z <= zb) return 5 + 6 * z;                              /* common black film */
    var q = (z - zb) / (1 - zb);
    var sw = 0.075 * Math.sin(TAU * (1.6 * u + 0.8 * q) + 0.35 * t + 1.6 * Math.sin(TAU * (0.7 * u - 1.2 * q) - 0.21 * t)) +
             0.04 * Math.sin(TAU * (3.1 * u - 2.1 * q) - 0.5 * t);
    var edge = Math.exp(-u / 0.025) + Math.exp(-(1 - u) / 0.025);
    return 5 + 6 * zb + D * Math.pow(q, 0.8) * (1 + sw * Math.sqrt(q)) + 700 * edge * (0.2 + q);
  }
  /* oil slick (top view), u, v ∈ [0,1] */
  function oilD(u, v, t) {
    var x = u - 0.5, y = v - 0.5, r = Math.sqrt(x * x + y * y), ph = Math.atan2(y, x);
    var Rr = 0.17 * Math.pow(1 + t / 12, 0.45);
    var re = r / Rr * (1 + 0.12 * Math.sin(3 * ph + 0.1 * t) + 0.07 * Math.sin(5 * ph - 0.17 * t + 1.3) + 0.05 * Math.sin(2 * ph + 2.1));
    if (re >= 1) return 0;
    var q = 1 - re * re, Dm = 1500 * Math.pow(0.17 / Rr, 2);
    return Dm * Math.pow(q, 0.85) * (1 + 0.1 * Math.sin(11 * re + 2 * ph + 0.3 * t) * (1 - q));
  }
  function newtonRmax() { return Math.sqrt(14 * 589e-6 * S.lensR * 1000); }        /* mm */
  function newtonD(rmm) { return rmm * rmm * 1e3 / (2 * S.lensR) + S.gap0; }      /* nm, R in m */
  function newtonDark(m, lam) { return Math.sqrt(Math.max(0, m * lam - 2 * S.gap0) * 1e-6 * S.lensR * 1000); }   /* mm: dark ring of order m, 2d = mλ */
  function probeD() {
    if (S.film === 'soap') return soapD(S.pu, S.pz, S.age);
    if (S.film === 'oil') return oilD(S.pu, S.pz, S.age);
    if (S.film === 'ar') return S.arD;
    return newtonD(probeR());
  }
  function probeR() { var x = (S.pu - 0.5) * 2, y = (S.pz - 0.5) * 2; return Math.min(1, Math.sqrt(x * x + y * y)) * newtonRmax(); }

  function drawFilmImg(r) {
    var c = OV.col(), ctx = OV.ctx, L = filmLUT(), o = [0, 0, 0];
    var title = S.film === 'soap' ? T('Vertical soap film') : S.film === 'oil' ? T('Oil film on water (top view)') :
                S.film === 'ar' ? T('Anti-reflection coating') : T('Newton\'s rings (reflected light)');
    if (S.film !== 'ar') title += '  ·  ' + (S.illum === 'mono' ? 'λ = ' + Math.round(S.fLam) + ' nm' : T('white light'));
    OV.card(r.x, r.y, r.w, r.h, title);
    var ir = { x: r.x + 10, y: r.y + 28, w: r.w - 20, h: r.h - 38 };
    darkBack(ir);
    var box = null;
    if (S.film === 'soap') {
      var fh = ir.h - 40, fw = Math.min(ir.w - 40, fh * 0.62), fx = ir.x + (ir.w - fw) / 2, fy = ir.y + 26;
      var nx = Math.max(40, Math.round(fw / 2)), ny = Math.max(60, Math.round(fh / 2)), t = S.age;
      OV.raster(nx, ny, function (i, j, out) { lutAt(L, soapD((i + 0.5) / nx, (j + 0.5) / ny, t), out); }, fx, fy, fw, fh, true);
      ctx.strokeStyle = '#9aa3b5'; ctx.lineWidth = 3; ctx.strokeRect(fx - 1.5, fy - 1.5, fw + 3, fh + 3);
      OV.line(fx + fw / 2, fy - 2, fx + fw / 2, ir.y + 4, '#9aa3b5', 3);
      OV.text('g', fx + fw + 16, fy + fh * 0.5 - 12, 'rgba(255,255,255,0.65)', 12, 'center', 'middle', '700');
      OV.arrow(fx + fw + 16, fy + fh * 0.5, fx + fw + 16, fy + fh * 0.5 + 36, 'rgba(255,255,255,0.6)', 1.5, 8);
      box = { x: fx, y: fy, w: fw, h: fh };
      var py = fy + S.pz * fh, pxp = fx + S.pu * fw;
      OV.line(fx - 8, py, fx + fw + 8, py, 'rgba(255,255,255,0.85)', 1.2, [5, 4]);
      OV.dot(pxp, py, 5, 'rgba(0,0,0,0)', '#ffffff');
      imgPill('d = ' + Math.round(probeD()) + ' nm', clamp(pxp + 10, fx + 4, fx + fw - 90), py - 14, 'left');
      var zb = 0.32 * (1 - Math.exp(-S.age / 40));
      if (zb * fh > 14) OV.text(T('black film'), fx + 10, fy + zb * fh / 2, 'rgba(255,255,255,0.7)', 11, 'left', 'middle', '700');
    } else if (S.film === 'oil') {
      var sd = Math.min(ir.w - 16, ir.h - 16), ox = ir.x + (ir.w - sd) / 2, oy = ir.y + (ir.h - sd) / 2, nn = Math.max(60, Math.round(sd / 2.2)), ta = S.age;
      OV.raster(nn, nn, function (i, j, out) { lutAt(L, oilD((i + 0.5) / nn, (j + 0.5) / nn, ta), out); }, ox, oy, sd, sd, true);
      box = { x: ox, y: oy, w: sd, h: sd };
      var qx = ox + S.pu * sd, qy = oy + S.pz * sd;
      OV.line(qx - 10, qy, qx + 10, qy, '#ffffff', 1.4); OV.line(qx, qy - 10, qx, qy + 10, '#ffffff', 1.4);
      imgPill('d = ' + Math.round(probeD()) + ' nm', qx + 12, qy - 12, 'left');
      OV.text(T('water'), ox + 10, oy + sd - 12, 'rgba(255,255,255,0.6)', 11, 'left', 'middle', '600');
    } else if (S.film === 'newton') {
      var dside = Math.min(ir.w - 16, ir.h - 96), ncx = ir.x + ir.w / 2, ncy = ir.y + 8 + dside / 2, NR = dside / 2, rmax = newtonRmax();
      var nN = Math.min(260, Math.round(dside / 1.3));
      ctx.save(); ctx.beginPath(); ctx.arc(ncx, ncy, NR, 0, TAU); ctx.clip();
      OV.raster(nN, nN, function (i, j, out) {
        var u = 2 * (i + 0.5) / nN - 1, v = 2 * (j + 0.5) / nN - 1, rr = Math.sqrt(u * u + v * v) * rmax;
        lutAt(L, newtonD(rr), out);
      }, ncx - NR, ncy - NR, dside, dside, true);
      ctx.restore();
      box = { x: ncx - NR, y: ncy - NR, w: dside, h: dside };
      var gx = ncx + (S.pu - 0.5) * dside, gy = ncy + (S.pz - 0.5) * dside;
      OV.line(ncx, ncy, gx, gy, 'rgba(255,255,255,0.8)', 1.2, [4, 3]);
      OV.dot(gx, gy, 4.5, 'rgba(0,0,0,0)', '#ffffff');
      imgPill('r = ' + probeR().toFixed(3) + ' mm', gx + 10, gy - 12, 'left');
      /* side view: lens of radius R on a flat plate (gap exaggerated) */
      var sy = ncy + NR + 22, sw2 = Math.min(dside, ir.w - 40), sx0 = ncx - sw2 / 2, sx1 = ncx + sw2 / 2;
      ctx.fillStyle = 'rgba(120,170,255,0.18)'; ctx.fillRect(sx0, sy + 30, sw2, 14);
      OV.line(sx0, sy + 30, sx1, sy + 30, 'rgba(160,200,255,0.8)', 1.4);
      var kk;
      ctx.beginPath();
      for (kk = 0; kk <= 60; kk++) { var x2 = -1 + 2 * kk / 60, y2 = sy + 29 - (S.gap0 / 1000) * 5 - 22 * x2 * x2; if (kk) ctx.lineTo(ncx + x2 * sw2 / 2, y2); else ctx.moveTo(ncx + x2 * sw2 / 2, y2); }
      ctx.lineTo(sx1, sy); ctx.lineTo(sx0, sy); ctx.closePath();
      ctx.fillStyle = 'rgba(120,170,255,0.18)'; ctx.fill(); ctx.strokeStyle = 'rgba(160,200,255,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
      OV.text(T('lens (radius R)'), sx0 + 4, sy - 6, 'rgba(255,255,255,0.6)', 10.5, 'left', 'middle', '600');
      OV.text(T('air gap d = r²/2R'), sx1, sy + 52, 'rgba(255,255,255,0.6)', 10.5, 'right', 'middle', '600');
      var gxs = ncx + clamp((gx - ncx) / NR, -1, 1) * sw2 / 2;
      OV.line(gxs, sy + 29 - 22 * Math.pow((gxs - ncx) / (sw2 / 2), 2) - (S.gap0 / 1000) * 5, gxs, sy + 30, '#ffd166', 2);
    } else {
      /* AR coating: bare vs coated lens, each reflecting a bright window */
      var bw = Math.min((ir.w - 30) / 2, ir.h * 0.5), byc = ir.y + ir.h * 0.36, xs = [ir.x + ir.w * 0.27, ir.x + ir.w * 0.73];
      var Rc = arMean(S.arD), Rbm = arMean(0);
      for (var li = 0; li < 2; li++) {
        var lx = xs[li], hw = bw * 0.42, hh = bw * 0.62;
        ctx.beginPath(); ctx.ellipse(lx, byc, hw, hh, 0, 0, TAU);
        ctx.fillStyle = 'rgba(70,90,120,0.35)'; ctx.fill(); ctx.strokeStyle = 'rgba(160,200,255,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
        lutAt(L, li === 0 ? 0 : S.arD, o);
        var wc = cssOf(o, 1);
        /* reflected window (four panes) */
        var ww = hw * 0.7, wh = hh * 0.55, wx = lx - ww / 2, wy = byc - wh / 2 - hh * 0.12;
        ctx.fillStyle = wc; ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = '#05070b'; ctx.fillRect(lx - 1.5, wy, 3, wh); ctx.fillRect(wx, wy + wh / 2 - 1.5, ww, 3);
        OV.text(li === 0 ? T('bare glass') : T('λ/4 coating'), lx, byc + hh + 18, 'rgba(255,255,255,0.85)', 12, 'center', 'middle', '700');
        OV.text('R̄ = ' + pct(li === 0 ? Rbm : Rc), lx, byc + hh + 36, 'rgba(255,255,255,0.7)', 11.5, 'center', 'middle', '600');
      }
      OV.text(T('reflection of a bright window (same exposure)'), ir.x + ir.w / 2, ir.y + ir.h - 14, 'rgba(255,255,255,0.55)', 10.5, 'center', 'middle', '600');
    }
    LAY.fbox = box;
  }
  /* luminance-weighted mean reflectance of the AR stack for white light */
  function arMean(d) {
    var s = 0, w = 0, j;
    for (j = 0; j < CMF.n; j++) { s += filmRefl(1, S.nf, N_GLASS, d, CMF.lam[j]) * CMF.y[j]; w += CMF.y[j]; }
    return s / w;
  }
  var FGR = null;
  function drawFilmGraph(r) {
    var c = OV.col(), i;
    if (S.film === 'newton') {
      var rmax = newtonRmax(), lamN = S.illum === 'white' ? 589 : S.fLam, L = filmLUT();
      var fnI = function (rr) { var d = newtonD(rr); return S.illum === 'white' ? L.lum[Math.min(L.n - 1, Math.round(d / L.dmax * (L.n - 1)))] : filmRefl(N_GLASS, 1, N_GLASS, d, lamN); };
      var vl = [], m, m0 = Math.floor(2 * S.gap0 / lamN);              /* dark rings: 2(r²/2R + d₀) = mλ */
      for (m = m0 + 1; m <= m0 + 12; m++) {
        var rm = newtonDark(m, lamN);
        if (rm > rmax) break;
        vl.push({ x: rm, color: c.accent2, dash: [3, 3], width: 1, label: m <= m0 + 3 ? 'r' + K.subN(m) : null });
      }
      vl.push({ x: probeR(), color: c.warn, dash: [1, 0], width: 1.8, label: 'r', row: 1 });
      FGR = OV.plot(r, {
        title: T('Reflected intensity vs radius'),
        xr: [0, rmax], yr: [0, S.illum === 'white' ? 0.22 : 0.17], xlabel: T('radius r (mm)'), ylabel: 'R',
        curves: [{ fn: fnI, n: 900, color: S.illum === 'white' ? c.text : lamCss(lamN), width: 1.8 }], vlines: vl, legend: false
      });
      if (r.w > 430) OV.text(T(S.gap0 > 0 ? 'dashed: dark rings where 2d = mλ' : 'dashed: dark rings r_m = √(mλR)') + (S.illum === 'white' ? ' (λ = 589 nm)' : ''), r.x + r.w - 12, r.y + 15, c.accent2, 10.5, 'right', 'middle', '600');
      return;
    }
    /* exact reflectance (O.thinFilm) tabulated every 2 nm, interpolated for drawing */
    var d = probeD(), tabR = [], li;
    for (li = 0; li <= 200; li++) { var lt = 380 + 2 * li, n3 = filmNs(lt); tabR.push(100 * O.thinFilm(n3[0], n3[1], n3[2], d, lt, 0).R); }
    var fR = function (lam) { var q = clamp((lam - 380) / 2, 0, 200), i0 = Math.min(199, Math.floor(q)), f = q - i0; return tabR[i0] + f * (tabR[i0 + 1] - tabR[i0]); };
    var curves = [], ymax;
    if (S.film === 'ar') {
      var fB = function (lam) { return 100 * filmRefl(1, N_GLASS, N_GLASS, 0, lam); };
      var nid = Math.sqrt(N_GLASS), did = S.nf * S.arD / nid;          /* same design wavelength 4 n_F d */
      var fI = function (lam) { return 100 * filmRefl(1, nid, N_GLASS, did, lam); };
      curves.push({ fn: fB, color: c.muted, width: 1.6, dash: [6, 4], label: T('bare glass') });
      curves.push({ fn: fI, color: c.good, width: 1.4, dash: [2, 3], label: T('ideal n_F = √n_glass') });
      curves.push({ fn: fR, color: c.accent2, width: 2.4, label: 'n_F = ' + S.nf.toFixed(2) + ', d = ' + Math.round(S.arD) + ' nm' });
      ymax = 6;
      for (i = 380; i <= 780; i += 5) ymax = Math.max(ymax, Math.ceil(fR(i) * 1.1));   /* n_F > n_glass reflects more than bare glass */
    } else {
      var mx = 0;
      for (i = 380; i <= 780; i += 5) mx = Math.max(mx, fR(i));
      ymax = Math.max(2, Math.ceil(mx * 1.25));
      curves.push({ fn: fR, color: c.text, width: 2, n: 400 });
    }
    var lam0 = 4 * S.nf * S.arD;
    FGR = OV.plot(r, {
      title: S.film === 'ar' ? T('Reflectance R(λ): coated vs bare glass') : T('Reflectance R(λ) at the probe') + ':  d = ' + Math.round(d) + ' nm',
      xr: [380, 780], yr: [0, ymax], xlabel: 'λ (nm)', ylabel: 'R (%)', curves: curves, legendAt: [0.98, 0.02],
      vlines: S.film === 'ar' && lam0 > 380 && lam0 < 780 ? [{ x: lam0, color: c.warn, label: 'λ₀ = 4 n_F d', dash: [4, 3] }] :
              (S.illum === 'mono' ? [{ x: S.fLam, color: c.warn, label: 'λ', dash: [4, 3] }] : null)
    });
    if (S.film !== 'ar') specFill(FGR, fR, 0.55);
  }
  function drawStrip(r) {
    var c = OV.col(), ctx = OV.ctx, L = filmLUT(), o = [0, 0, 0];
    var dm = S.film === 'ar' ? 400 : S.film === 'newton' ? 2500 : 1500, x;
    var lbl = L.white ? T('white light') : 'λ = ' + Math.round(S.fLam) + ' nm';
    OV.card(r.x, r.y, r.w, r.h, T('Colour vs thickness d') + '  ·  ' + lbl);
    var x0 = r.x + 12, x1 = r.x + r.w - 12, y0 = r.y + 26, h = r.h - 52;
    for (x = x0; x < x1; x++) { lutAt(L, (x - x0 + 0.5) / (x1 - x0) * dm, o); ctx.fillStyle = cssOf(o); ctx.fillRect(x, y0, 1.2, h); }
    var nt = Math.max(3, Math.floor((x1 - x0) / 62)), step = [50, 100, 250, 500, 1000].filter(function (q) { return dm / q <= nt; })[0] || 1000, t;
    for (t = 0; t <= dm + 1e-6; t += step) {
      var xt = x0 + t / dm * (x1 - x0);
      OV.line(xt, y0 + h, xt, y0 + h + 4, c.muted, 1);
      OV.text(String(t) + (t >= dm ? ' nm' : ''), xt, y0 + h + 12, c.muted, 10, t === 0 ? 'left' : t >= dm ? 'right' : 'center', 'middle', '600');
    }
    var dp = probeD();
    if (dp <= dm) {
      var xp = x0 + dp / dm * (x1 - x0);
      OV.line(xp, y0 - 3, xp, y0 + h + 3, c.light ? '#000' : '#fff', 2);
      OV.dot(xp, y0 - 3, 3.5, c.warn);
    }
    LAY.stripX = [x0, x1, dm];
  }
  function drawXS(r) {
    var c = OV.col(), ctx = OV.ctx, ns = filmNs(550);
    if (r.h < 120) return;
    OV.card(r.x, r.y, r.w, r.h, T('Two reflected waves and their phase jumps'));
    var stack = r.w < 400, x0 = r.x + 12, dw = stack ? r.w - 24 : Math.min(r.w * 0.5, 250), x1 = x0 + dw;
    var dh = stack ? Math.max(90, r.h - 40 - 6 * 15) : r.h - 40;
    var ya = r.y + 28, yT = ya + dh * 0.42, yB = yT + Math.max(22, dh * 0.24), yz = ya + dh + 2;
    var dense = function (n) { return n > 1.2 ? c.glass : 'rgba(0,0,0,0)'; };
    ctx.fillStyle = dense(ns[0]); ctx.fillRect(x0, ya, dw, yT - ya);
    ctx.fillStyle = S.film === 'soap' || S.film === 'oil' ? (c.light ? 'rgba(60,140,220,0.22)' : 'rgba(90,160,255,0.22)') : dense(ns[1]); ctx.fillRect(x0, yT, dw, yB - yT);
    ctx.fillStyle = dense(ns[2]); ctx.fillRect(x0, yB, dw, yz - yB);
    if (S.film === 'ar') { ctx.fillStyle = c.light ? 'rgba(160,80,200,0.2)' : 'rgba(190,120,255,0.22)'; ctx.fillRect(x0, yT, dw, yB - yT); }
    OV.line(x0, yT, x1, yT, c.glassEdge, 1.5); OV.line(x0, yB, x1, yB, c.glassEdge, 1.5);
    var names = S.film === 'soap' ? [T('air'), T('soap water'), T('air')] : S.film === 'oil' ? [T('air'), T('oil'), T('water')] :
                S.film === 'ar' ? [T('air'), Math.abs(S.nf - N_MGF2) < 0.005 ? 'MgF₂' : T('coating'), T('glass')] : [T('glass (lens)'), T('air gap'), T('glass (plate)')];
    OV.text(names[0] + '  n₀ = ' + ns[0].toFixed(2), x0 + 6, ya + 10, c.muted, 10.5, 'left', 'middle', '600');
    OV.text(names[1] + '  n_F = ' + ns[1].toFixed(2), x0 + 6, (yT + yB) / 2, c.text, 10.5, 'left', 'middle', '700');
    OV.text(names[2] + '  n₂ = ' + ns[2].toFixed(2), x0 + 6, yz - 10, c.muted, 10.5, 'left', 'middle', '600');
    /* rays */
    var lc = c.warn, ax = x0 + dw * 0.52, sl = (yT - ya - 6) * 0.55, tl = (yB - yT) * 0.35;
    OV.arrow(ax - sl, ya + 4, ax, yT, lc, 1.8, 8);
    OV.arrow(ax, yT, ax + sl * 0.6, ya + 4 + (yT - ya) * 0.4, c.accent2, 1.8, 8);
    OV.line(ax, yT, ax + tl, yB, lc, 1.5);
    OV.line(ax + tl, yB, ax + 2 * tl, yT, lc, 1.5);
    OV.arrow(ax + 2 * tl, yT, ax + 2 * tl + sl * 0.6, ya + 4 + (yT - ya) * 0.4, c.pink, 1.8, 8);
    OV.text('①', ax + sl * 0.6 + 4, ya + (yT - ya) * 0.4 - 4, c.accent2, 12, 'left', 'middle', '700');
    OV.text('②', ax + 2 * tl + sl * 0.6 + 4, ya + (yT - ya) * 0.4 - 4, c.pink, 12, 'left', 'middle', '700');
    var j1 = ns[1] > ns[0], j2 = ns[2] > ns[1];
    OV.pill(j1 ? 'π' : '0', ax - 8, yT, j1 ? c.bad : c.good, 10.5, 'right', 0.85);
    OV.pill(j2 ? 'π' : '0', ax + tl, yB + 11, j2 ? c.bad : c.good, 10.5, 'center', 0.85);
    /* text */
    var tx = stack ? x0 : x1 + 14, ty = stack ? yz + 12 : r.y + 40, lh = stack ? 14.5 : 17, fs = stack || r.w - dw - 40 < 190 ? 10 : 11;
    /* a long (German) line wraps when the card has the height for it, else it shrinks to fit */
    var availW = r.x + r.w - tx - 10, roomy = !stack && r.h >= 40 + 8 * lh;
    function line(s, col, bold) {
      var wt = bold ? '700' : '500', parts = roomy ? OV.wrap(s, fs, availW, wt) : [s], q;
      for (q = 0; q < parts.length; q++) { OV.textFit(parts[q], tx, ty, col || c.text, fs, availW, 'left', 'middle', wt); ty += lh; }
    }
    line('① ' + T('top surface:') + ' ' + (j1 ? T('phase jump π') : T('no jump')), c.accent2, true);
    line('② ' + T('bottom surface:') + ' ' + (j2 ? T('phase jump π') : T('no jump')), c.pink, true);
    line(T('② travels 2 n_F d further'), c.text);
    ty += 4;
    if (S.film === 'ar' && j2) {
      line(T('both jump: they cancel when'), c.muted);
      line('2 n_F d = λ/2  ⇒  n_F d = λ/4', c.warn, true);
      line(T('equal amplitudes need n_F = √(n₀ n₂)'), c.muted);
    } else if (S.film === 'ar') {
      line(T('only ① jumps: they add when'), c.muted);
      line('2 n_F d = λ/2  ⇒  n_F d = λ/4', c.warn, true);
      line(T('→ no anti-reflection for n_F > n₂'), c.muted);
    } else if (j1 !== j2) {
      line(T('one jump: d ≪ λ ⇒ ① and ② cancel'), c.muted);
      line(S.film === 'newton' ? T('→ dark centre of Newton\'s rings') : T('→ the film looks black'), c.warn, true);
      line(T('bright when 2 n_F d = (m + ½) λ'), c.muted);
    } else {
      line(T('no relative jump: bright when'), c.muted);
      line('2 n_F d = m λ', c.warn, true);
    }
  }
  function renderFilm() {
    drawFilmImg(LAY.img);
    drawFilmGraph(LAY.gr);
    drawStrip(LAY.strip);
    drawXS(LAY.xs);
  }

  /* =========================================================================
   * Spatial coherence (Young + extended source), L = D = 1 m
   * ======================================================================= */
  var LS = 1000, DS = 1000;                       /* mm */
  function sinc(x) { return Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x; }
  function spatV(w, a, lamNm) { return sinc(PI * w * a / (lamNm * 1e-6 * LS)); }
  function spatW0() { return S.sLam * 1e-6 * LS / S.a; }
  function drawSpatSchem(r) {
    var c = OV.col(), ctx = OV.ctx;
    OV.card(r.x, r.y, r.w, r.h, T('Young\'s double slit with an extended source'));
    var cy = r.y + r.h / 2 + 8, xs = r.x + 46, xp = r.x + Math.round(r.w * 0.46), xsc = r.x + r.w - 70;
    var hs = clamp(S.w / 2.5, 0, 1) * (r.h * 0.34) + 1.5, ap = 16 + clamp(S.a / 3, 0, 1) * r.h * 0.22;
    var lc = lamCss(S.sLam), top = [xs, cy - hs], botp = [xs, cy + hs];
    /* source strip */
    ctx.fillStyle = lamCss(S.sLam, 0.25); ctx.fillRect(xs - 8, cy - hs - 4, 16, 2 * hs + 8);
    ctx.fillStyle = lc; ctx.fillRect(xs - 4, cy - hs, 8, 2 * hs);
    OV.text('w', xs - 12, cy, c.text, 12, 'right', 'middle', '700');
    /* slit plate */
    OV.line(xp, r.y + 34, xp, cy - ap / 2 - 3, c.text, 4); OV.line(xp, cy - ap / 2 + 3, xp, cy + ap / 2 - 3, c.text, 4); OV.line(xp, cy + ap / 2 + 3, xp, r.y + r.h - 14, c.text, 4);
    OV.text('a', xp + 10, cy, c.text, 12, 'left', 'middle', '700');
    /* screen */
    OV.line(xsc, r.y + 34, xsc, r.y + r.h - 14, c.muted, 2);
    /* rays from both edges of the source through both slits to the screen centre */
    var s1 = [xp, cy - ap / 2], s2 = [xp, cy + ap / 2], P0 = [xsc, cy];
    var cA = c.accent2, cB = c.pink;
    [[top, cA], [botp, cB]].forEach(function (q) {
      ctx.globalAlpha = 0.85;
      OV.poly([q[0], s1, P0], q[1], 1.3); OV.poly([q[0], s2, P0], q[1], 1.3, [4, 3]);
      ctx.globalAlpha = 1;
    });
    OV.dot(top[0], top[1], 3.5, cA); OV.dot(botp[0], botp[1], 3.5, cB);
    /* the two edge patterns on the screen, shifted against each other */
    var per = S.sLam * 1e-6 * DS / S.a, shift = S.w / 2 * DS / LS, X = 2.2 * per, k;
    var hh = r.h - 60, amp = 22;
    function pat(sh, col) {
      var pts = [];
      for (k = 0; k <= 160; k++) { var xx = -X + 2 * X * k / 160, I = 0.5 * (1 + Math.cos(TAU * (xx + sh) / per)); pts.push([xsc + 6 + amp * I, cy + xx / X * hh / 2]); }
      OV.poly(pts, col, 1.6);
    }
    pat(shift, cA); pat(-shift, cB);
    OV.text(T('L = 1 m'), (xs + xp) / 2, r.y + r.h - 22, c.muted, 11, 'center', 'middle', '600');
    OV.text(T('D = 1 m'), (xp + xsc) / 2, r.y + r.h - 22, c.muted, 11, 'center', 'middle', '600');
    OV.text(T('edge patterns'), r.x + r.w - 10, r.y + 15, c.muted, 10.5, 'right', 'middle', '600');
    LAY.src = { x: xs, cy: cy, h: r.h * 0.34 };
  }
  var VGR = null;
  function drawVis(r) {
    var c = OV.col(), w0 = spatW0(), V = spatV(S.w, S.a, S.sLam);
    var fnA = function (w) { return Math.abs(spatV(w, S.a, S.sLam)); }, fnS = function (w) { return spatV(w, S.a, S.sLam); };
    var vl = [{ x: S.w, color: c.warn, dash: [1, 0], width: 1.8, label: 'w' }];
    if (w0 < 2.5) vl.push({ x: w0, color: c.muted, label: 'λL/a', row: 1 });
    VGR = OV.plot(r, {
      title: T('Visibility V(w) (van Cittert–Zernike)'), xr: [0, 2.5], yr: [-0.3, 1.08], yticks: [0, 0.5, 1],
      xlabel: T('source width w (mm)'), ylabel: 'V',
      curves: [{ fn: fnS, color: c.muted, width: 1.3, dash: [5, 4], label: 'γ₁₂ = sinc(πwa/λL)', n: 500 }, { fn: fnA, color: c.accent2, width: 2.4, label: 'V = |γ₁₂|', n: 500 }],
      vlines: vl, legendAt: [0.97, 0.05]
    });
    OV.dot(VGR.X(S.w), VGR.Y(Math.abs(V)), 4.5, c.warn, c.bg);
  }
  function drawSpatScreen(r) {
    var c = OV.col(), ctx = OV.ctx, per = S.sLam * 1e-6 * DS / S.a, X = 4.5 * per, V = spatV(S.w, S.a, S.sLam);
    var sh = Math.min(70, r.h * 0.26), ir = { x: r.x + 56, y: r.y + 28, w: r.w - 70, h: sh };
    OV.card(r.x, r.y, r.w, r.h, T('Screen: fringes and the patterns of individual source points'));
    var cm = O.cie(S.sLam), E = 1 / linMax(cm[0], cm[1], cm[2]), o = [0, 0, 0], nx = Math.max(100, Math.round(ir.w / 2)), cols = [], i;
    for (i = 0; i < nx; i++) { var xx = -X + 2 * X * (i + 0.5) / nx, I = 0.5 * (1 + V * Math.cos(TAU * xx / per)); rgb255(cm[0] * E * I, cm[1] * E * I, cm[2] * E * I, o); cols.push([o[0], o[1], o[2]]); }
    OV.raster(nx, 1, function (ii, jj, out) { out[0] = cols[ii][0]; out[1] = cols[ii][1]; out[2] = cols[ii][2]; }, ir.x, ir.y, ir.w, ir.h, true);
    ctx.strokeStyle = c.line2; ctx.lineWidth = 1; ctx.strokeRect(ir.x, ir.y, ir.w, ir.h);
    var pr = { x: r.x, y: ir.y + ir.h + 2, w: r.w, h: r.h - (ir.y + ir.h + 2 - r.y) };
    var curves = [], np = 7, j;
    for (j = 0; j < np; j++) {
      (function (s) {
        var t = np > 1 ? j / (np - 1) : 0.5, col = 'rgba(' + Math.round(76 + t * (255 - 76)) + ',' + Math.round(201 - t * 109) + ',' + Math.round(240 - t * 40) + ',0.33)';
        curves.push({ fn: function (x) { return 0.5 * (1 + Math.cos(TAU * (x + s * DS / LS) / per)); }, color: col, width: 1.1, n: 400 });
      })(np > 1 ? -S.w / 2 + S.w * j / (np - 1) : 0);
    }
    curves.push({ fn: function (x) { return 0.5 * (1 + V * Math.cos(TAU * x / per)); }, color: lamCss(S.sLam), width: 2.6, n: 600, label: T('sum (what you see)') });
    curves[0].label = T('single source points');
    OV.plot(pr, { noCard: true, xr: [-X, X], yr: [0, 1.05], yticks: [0, 0.5, 1], xlabel: T('position on the screen x (mm)'), ylabel: 'I / I₀', curves: curves, legendAt: [0.99, 0.02], padL: 56, padR: 14 });
  }
  function renderSpatial() {
    drawSpatSchem(LAY.sch);
    drawVis(LAY.vis);
    drawSpatScreen(LAY.scr);
  }

  /* =========================================================================
   * main render, overlays, readout
   * ======================================================================= */
  function render() {
    if (state.mode !== 'interfer') return;
    overlays();
    OV.begin(); layout();
    if (S.view === 'mich') renderMich();
    else if (S.view === 'fp') renderFP();
    else if (S.view === 'film') renderFilm();
    else renderSpatial();
  }
  function overlays() {
    var nar = OV.W < 760;
    if (S.view === 'mich') {
      if (nar) setFormula('<b>I = ½I₀[1 − Re γ(τ)]</b> · l<sub>c</sub> ≈ λ²/Δλ'); else setFormula('<b>I = ½I₀[1 − Re γ(τ)]</b> · τ = 2d cosθ/c · γ(τ) = ∫S(ν)e<sup>−2πiντ</sup>dν / ∫S dν · l<sub>c</sub> ≈ λ²/Δλ');
      setStats(T('drag M1 or the interferogram to move the mirror') + ' · ' + T('drag M2 to tilt it') + ' · ' + T('wheel on the interferogram: zoom'));
    } else if (S.view === 'fp') {
      setFormula(nar ? '<b>T = 1/[1 + F sin²(δ/2)]</b> · F* = π√R/(1−R)' : '<b>T(δ) = 1 / [1 + F sin²(δ/2)]</b> · F = 4R/(1−R)² · F* = π√R/(1−R) · δ = 4πnd cosθ/λ');
      setStats(T('drag the Airy curve or the right mirror to change δ') + ' · ' + T('Space:') + ' ' + T('scan δ (slows down near resonance)'));
    } else if (S.view === 'film') {
      var f = '<b>R = |r<sub>01</sub> + r<sub>12</sub>e<sup>iδ</sup>|² / |1 + r<sub>01</sub>r<sub>12</sub>e<sup>iδ</sup>|²</b> · δ = 4πn<sub>F</sub>d/λ';
      if (S.film === 'newton') f += ' · d = r²/2R · ' + T('dark') + ': r<sub>m</sub> = √(mλR)';
      if (S.film === 'ar') f = '<b>n<sub>F</sub>d = λ₀/4 ⇒ R(λ₀) = ((n₀n₂ − n<sub>F</sub>²)/(n₀n₂ + n<sub>F</sub>²))²</b> · δ = 4πn<sub>F</sub>d/λ';
      if (nar) f = S.film === 'ar' ? '<b>n<sub>F</sub>d = λ₀/4</b> · R<sub>min</sub> = ((n₀n₂ − n<sub>F</sub>²)/(n₀n₂ + n<sub>F</sub>²))²' : S.film === 'newton' ? '<b>d = r²/2R</b> · ' + T('dark') + ': r<sub>m</sub> = √(mλR)' : '<b>δ = 4πn<sub>F</sub>d/λ</b> · ' + T('two-beam interference');
      setFormula(f);
      setStats(S.film === 'ar' ? T('drag the colour strip to set the coating thickness') : T('drag in the picture to probe the local thickness'));
    } else {
      setFormula(nar ? '<b>V = |sinc(πwa/λL)|</b> · x<sub>c</sub> = λL/w' : '<b>V = |γ₁₂| = |sinc(π w a / λL)|</b> · ' + T('coherence width') + ' x<sub>c</sub> = λL/w = λ/θ · ' + T('fringe period') + ' λD/a');
      setStats(T('drag the source or the visibility curve to change w') + ' · ' + T('Space:') + ' ' + T('widen the source'));
    }
    readout();
  }
  function readout() {
    if (!ctl.ifReadout) return;
    var rows = [], ex = '';
    if (S.view === 'mich') {
      var sp = spec(), ds = 2 * S.d, V = visAt(sp, S.d), lc = lcUm(), Ic = detI(sp, S.d);
      rows.push([T('path difference Δs = 2d'), fLen(ds)]);
      rows.push([T('delay τ = Δs/c'), fTime(ds / C_UM_FS)]);
      rows.push([T('fringe order Δs/λ'), (ds / (meanLam() / 1000)).toFixed(1)]);
      if (S.src === 'sodium') rows.push([T('beat period λ²/(2Δλ)'), fLen(589.29 * 589.29 / (2 * (NA[1] - NA[0])) / 1000)]);
      rows.push([T('coherence length l_c ≈ λ²/Δλ'), S.src === 'sodium' ? '—' : (isFinite(lc) ? fLen(lc) : T('∞ (ideal laser)'))]);
      rows.push([T('coherence time τ_c = l_c/c'), S.src === 'sodium' ? '—' : fTime(lc / C_UM_FS)]);
      rows.push([T('visibility V = |γ(τ)|'), V.toFixed(3), true]);
      rows.push([T('detector I/I₀'), Ic.toFixed(3)]);
      ex = explainMich(V, lc);
    } else if (S.view === 'fp') {
      var R = S.R, F = Fcoef(R), Fs = O.finesse(R), dnm = S.fpD * 1e6, m = 2 * dnm / S.fpLam, fsr = S.fpLam * S.fpLam / (2 * dnm), Tt = O.fabryPerot(R, S.delta);
      rows.push(['F = 4R/(1−R)²', fmt(F)]);
      rows.push([T('finesse F* = π√R/(1−R)'), Fs.toFixed(1), true]);
      rows.push([T('transmission T(δ)'), Tt.toFixed(4)]);
      rows.push(['T_min = (1−R)²/(1+R)²', (Math.pow(1 - R, 2) / Math.pow(1 + R, 2)).toFixed(4)]);
      rows.push([T('order m = 2d/λ'), Math.round(m).toLocaleString('en-US')]);
      rows.push([T('free spectral range λ²/2d'), (fsr * 1000).toFixed(1) + ' pm  (' + (299792.458 / (2 * S.fpD) / 1000).toFixed(1) + ' GHz)']);
      rows.push([T('line width δλ = FSR/F*'), (fsr * 1000 / Fs).toFixed(2) + ' pm']);
      rows.push([T('resolving power λ/δλ = m F*'), fmt(m * Fs)]);
      if (S.dbl) rows.push([T('doublet Δλ / δλ'), (S.dblD / (fsr * 1000 / Fs)).toFixed(2)]);
      ex = explainFP(Tt, Fs, fsr);
    } else if (S.view === 'film') {
      var d = probeD(), ns = filmNs(S.illum === 'mono' ? S.fLam : 550), L = filmLUT(), o = lutAt(L, d, [0, 0, 0]);
      var sw = '<span style="display:inline-block;width:34px;height:11px;border-radius:3px;vertical-align:middle;background:' + cssOf(o) + '"></span>';
      if (S.film === 'ar') {
        var lam0 = 4 * S.nf * S.arD, Rm = Math.pow((N_GLASS - S.nf * S.nf) / (N_GLASS + S.nf * S.nf), 2);
        rows.push([T('coating thickness d'), Math.round(S.arD) + ' nm']);
        rows.push([T('design wavelength λ₀ = 4 n_F d'), Math.round(lam0) + ' nm']);
        rows.push([T('R(λ₀) coated'), pct(filmRefl(1, S.nf, N_GLASS, S.arD, lam0)), true]);
        rows.push(['((n₀n₂ − n_F²)/(n₀n₂ + n_F²))²', pct(Rm)]);
        rows.push([T('R bare glass'), pct(filmRefl(1, N_GLASS, N_GLASS, 0, 550))]);
        rows.push([T('mean R̄ coated / bare'), pct(arMean(S.arD)) + ' / ' + pct(arMean(0))]);
        rows.push([T('ideal n_F = √(n₀ n₂)'), Math.sqrt(N_GLASS).toFixed(3)]);
        rows.push([T('reflected colour'), sw]);
      } else {
        if (S.film === 'newton') { rows.push([T('probe radius r'), probeR().toFixed(3) + ' mm']); var lN = S.illum === 'mono' ? S.fLam : 589; rows.push([S.gap0 > 0 ? T('first dark ring (2d = mλ)') : T('first dark ring √(λR)'), newtonDark(Math.floor(2 * S.gap0 / lN) + 1, lN).toFixed(3) + ' mm']); }
        rows.push([T('thickness d at the probe'), Math.round(d) + ' nm', true]);
        rows.push([T('optical path difference 2 n_F d'), Math.round(2 * ns[1] * d) + ' nm']);
        if (S.illum === 'mono') rows.push([T('R at λ'), pct(filmRefl(ns[0], ns[1], ns[2], d, S.fLam))]);
        if (S.film === 'soap' || S.film === 'oil') rows.push([T('film age t'), S.age.toFixed(1) + ' s']);
        rows.push([T('perceived colour'), sw]);
      }
      ex = explainFilm(d);
    } else {
      var V2 = spatV(S.w, S.a, S.sLam), w0 = spatW0(), th = S.w / LS;
      rows.push([T('angular size θ = w/L'), (th * 1000).toFixed(3) + ' mrad']);
      rows.push([T('coherence width x_c = λL/w'), S.w > 0 ? fLen(S.sLam * 1e-6 * LS / S.w * 1000) : '∞']);
      rows.push([T('slit separation a'), S.a.toFixed(2) + ' mm']);
      rows.push([T('first zero w₀ = λL/a'), w0.toFixed(3) + ' mm']);
      rows.push([T('fringe period λD/a'), (S.sLam * 1e-6 * DS / S.a * 1000).toFixed(0) + ' µm']);
      rows.push(['γ₁₂ = sinc(πwa/λL)', (Math.abs(V2) < 5e-4 ? 0 : V2).toFixed(3)]);
      rows.push([T('visibility V'), Math.abs(V2).toFixed(3), true]);
      ex = explainSpatial(V2, w0);
    }
    ctl.ifReadout.innerHTML = OV.roGrid(rows) + '<div class="explain">' + ex + '</div>';
  }

  /* ---- contextual explanations -------------------------------------------- */
  function explainMich(V, lc) {
    if (S.src === 'laser') {
      if (S.alpha > 0) return T('<b>Tilted mirror: fringes of equal thickness.</b> M1 and the mirror image of M2 form a thin air wedge of angle α. Across the field the path difference grows linearly, giving straight fringes, one per λ/(2α) on the mirror. Moving M1 makes the fringes march sideways.');
      if (Math.abs(S.d) < 1) return T('<b>Zero path difference.</b> Both arms are equally long: the whole field is uniformly dark (the zero-order fringe; the two beams differ by π because one is reflected on the outside and one on the inside of the beam splitter). Move M1 and rings grow out of the centre.');
      return T('<b>Haidinger rings (equal inclination).</b> Light leaving at angle θ has the path difference Δs = 2d cos θ, so each ring is a cone of constant θ. Each λ/2 of mirror travel creates (or swallows) one ring at the centre: counting them measures length in units of λ/2. A laser is so monochromatic that the visibility stays 1 over the whole scan.');
    }
    if (S.src === 'sodium') return T('<b>Sodium doublet.</b> The two lines (589.0 and 589.6 nm) each make their own ring system. They are in step at d = 0 and drift apart: after Δs = λ²/(2Δλ) (mirror travel λ²/(4Δλ) ≈ 0.15 mm) bright rings of one line fall on dark rings of the other and the fringes vanish. The visibility beats with period λ²/(2Δλ) ≈ 0.29 mm in d: |γ| = |cos(πΔσ Δs)| is the Fourier transform of two spikes. (Equal line strengths assumed; the real 2:1 ratio leaves V_min ≈ 1/3.)') + ' ' + T('Now') + ': V = ' + V.toFixed(2) + '.';
    if (S.src === 'gauss') return T('<b>Finite line width.</b> Every wavelength in the line makes its own fringes; they agree only while Δs ≲ l_c ≈ λ²/Δλ. The envelope |γ(τ)| is the Fourier transform of the spectrum (Wiener–Khinchin): a Gaussian line gives a Gaussian envelope, and halving Δλ doubles the coherence length. Measuring I(d) and transforming back is Fourier-transform spectroscopy.') + ' l_c = ' + fLen(lc) + ', V = ' + V.toFixed(2) + '.';
    return T('<b>White light.</b> All colours are in step only at Δs ≈ 0. A few fringes away blue and red are already out of step, which gives Newton\'s colour sequence, and after about 1 µm the field turns uniformly white: l_c ≈ λ²/Δλ ≈ 0.8 µm. The zero-order fringe is black for every colour; that is how the exact zero position of an interferometer is found.') + ' V = ' + V.toFixed(2) + '.';
  }
  function explainFP(Tt, Fs, fsr) {
    var R = S.R, near = Tt > 0.5;
    var head = near ? T('<b>On resonance.</b> The round trip 2d cos θ is a whole number of wavelengths: all partial waves leave in phase, their phasors line up and add to E_T = 1. Even with R close to 1 the light gets through completely: the weak waves leaking out add up coherently.')
                    : T('<b>Off resonance.</b> Every round trip turns the next partial wave by δ while shrinking it by R. The phasors curl into a spiral that closes near the origin: the transmitted waves cancel and the light is reflected instead.');
    var tail = R > 0.85 ? ' ' + T('With R this high many waves contribute, so a tiny change of δ already curls the chain up: the resonances become sharp. The finesse F* counts how many line widths fit into one free spectral range.')
                       : ' ' + T('With low R only a few waves contribute and the phasor chain is short: T(δ) is a gentle ripple, the resonances are broad.');
    return head + tail + ' F* = ' + Fs.toFixed(1) + ', δλ = ' + (fsr * 1000 / Fs).toFixed(2) + ' pm.';
  }
  function explainFilm(d) {
    if (S.film === 'ar') {
      var Rm = Math.pow((N_GLASS - N_MGF2 * N_MGF2) / (N_GLASS + N_MGF2 * N_MGF2), 2);
      return T('<b>λ/4 anti-reflection coating.</b> Both reflections (air→MgF₂, MgF₂→glass) go to a denser medium, so both jump by π and only the path 2 n_F d counts. For n_F d = λ₀/4 the two waves are half a wavelength apart and cancel. They cancel completely only if their amplitudes match, n_F = √(n₀ n₂) ≈ 1.23; MgF₂ (1.38) leaves') + ' R = ' + pct(Rm) + ' ' + T('instead of 4.3 %. Blue and red are reflected a little more, which gives coated lenses their purple sheen.');
    }
    if (S.film === 'newton') return T('<b>Newton\'s rings.</b> The air gap between the lens and the plate grows as d = r²/2R, so circles of equal thickness appear. Reflection at the bottom (air→glass) jumps by π, at the top (glass→air) it does not: at the contact point d = 0 the waves cancel and the centre is black. Dark rings lie where 2d = mλ, i.e. r_m = √(mλR); the rings crowd together outward because d grows quadratically. Press the lens (Space) and the rings run into the centre.');
    if (S.film === 'oil') return T('<b>Oil on water.</b> n_oil ≈ 1.47 lies above n_water ≈ 1.33, so only the top reflection jumps by π: like a soap film, the thinnest edge of the slick looks dark. Lines of equal colour are lines of equal thickness, so the slick is its own contour map. Beyond about 1 µm all colours overlap and the film looks colourless.') + ' d = ' + Math.round(d) + ' nm.';
    if (d < 40) return T('<b>Black film.</b> Here the film is only a few nanometres thick. The front reflection (air→water) jumps by π, the back one (water→air) does not, so for d ≪ λ the two waves cancel for every colour: the top of an old soap film looks black, just before it bursts.');
    if (S.illum === 'mono') return T('<b>Monochromatic light.</b> Dark bands appear wherever 2 n_F d = m λ: one band every Δd = λ/(2 n_F) ≈') + ' ' + Math.round(S.fLam / (2 * O.nWater(S.fLam))) + ' nm. ' + T('They are contours of equal thickness, crowded where the film thickens quickly.');
    return T('<b>Draining soap film.</b> Gravity pulls the water down, so the film is wedge-shaped: thin at the top, thick at the bottom. Each thickness reflects a different mixture of wavelengths: horizontal bands of interference colour. With time the film thins, the bands slide downward and the black film grows from the top. Below about 1 µm the colours wash out into white.') + ' d = ' + Math.round(d) + ' nm.';
  }
  function explainSpatial(V, w0) {
    if (S.w < 0.05 * w0) return T('<b>Nearly point-like source.</b> All source points produce the same fringe pattern: full contrast, V ≈ 1. The light at the two slits is spatially coherent.');
    if (V < -0.02) return T('<b>Contrast reversal.</b> Beyond the first zero γ₁₂ is negative: most source points put a bright fringe where the centre point would put a dark one. The fringes return with low contrast and swapped bright and dark.');
    if (Math.abs(V) < 0.1) return T('<b>Fringes washed out.</b> The patterns from the two edges of the source are shifted by a whole fringe period (w a / L = λ), so the source points fill in each other\'s dark fringes. This is how Michelson measured the diameter of stars: increase the slit separation until the fringes disappear.');
    return T('<b>Extended incoherent source.</b> Each source point makes its own fringe pattern, shifted by s·D/L. The patterns add in intensity, so the contrast drops. The visibility is the Fourier transform of the source profile (van Cittert–Zernike): for a uniform strip a sinc, with its first zero at w = λL/a.');
  }

  /* ---- pointer interaction ------------------------------------------------ */
  var drag = null;
  function setD(v) { S.d = clamp(v, -S.span, S.span); if (ctl.ifD) syncSlider(ctl.ifD, Math.round(S.d * 1000) / 1000); render(); }
  function setDelta(v) { S.delta = ((v % TAU) + TAU) % TAU; if (ctl.ifDelta) syncSlider(ctl.ifDelta, Math.round(S.delta / PI * 1000) / 1000); render(); }
  function setW(v) { S.w = clamp(v, 0, 2.5); if (ctl.ifW) syncSlider(ctl.ifW, Math.round(S.w * 1000) / 1000); render(); }
  function setProbe(x, y) {
    var b = LAY.fbox; if (!b) return;
    S.pu = clamp((x - b.x) / b.w, 0, 1); S.pz = clamp((y - b.y) / b.h, 0, 1); render();
  }
  var pointer = {
    down: function (x, y) {
      if (!LAY) return false;
      if (S.view === 'mich') {
        var M = LAY.mich;
        if (M && Math.abs(x - M.m1x) < 22 && Math.abs(y - M.cy) < 52) { drag = { k: 'm1', off: x - M.m1x }; return true; }
        if (M && Math.abs(x - M.cx) < 40 && Math.abs(y - M.m2y) < 24) { drag = { k: 'm2', x: x, a: S.alpha }; return true; }
        if (inRect(LAY.gr, x, y) && GR) { drag = 'plot'; pointer.move(x, y); return true; }
        return false;
      }
      if (S.view === 'fp') {
        if (inRect(LAY.gr, x, y) && FPG) { drag = 'airy'; pointer.move(x, y); return true; }
        if (LAY.fpm && Math.abs(x - LAY.fpm.xb) < 18 && y > LAY.fpm.top - 20 && y < LAY.fpm.bot) { drag = { k: 'fpm', x: x, d: S.delta }; return true; }
        return false;
      }
      if (S.view === 'film') {
        if (S.film === 'ar' && inRect(LAY.strip, x, y)) { drag = 'arstrip'; pointer.move(x, y); return true; }
        if (S.film !== 'ar' && LAY.fbox && inRect({ x: LAY.fbox.x - 10, y: LAY.fbox.y - 10, w: LAY.fbox.w + 20, h: LAY.fbox.h + 20 }, x, y)) { drag = 'probe'; pointer.move(x, y); return true; }
        return false;
      }
      if (inRect(LAY.vis, x, y) && VGR) { drag = 'vis'; pointer.move(x, y); return true; }
      if (LAY.src && Math.abs(x - LAY.src.x) < 30 && Math.abs(y - LAY.src.cy) < LAY.src.h + 20) { drag = 'src'; pointer.move(x, y); return true; }
      return false;
    },
    move: function (x, y) {
      if (!drag) return;
      if (drag.k === 'm1') { var M = LAY.mich; setD((x - drag.off - (M.cx + M.armR)) / M.travel * S.span); }
      else if (drag.k === 'm2') { S.alpha = clamp(Math.round(drag.a + (x - drag.x) * 4), 0, 400); syncSlider(ctl.ifAlpha, S.alpha); render(); }
      else if (drag === 'plot') setD(GR.iX(x));
      else if (drag === 'airy') setDelta(FPG.iX(x) * PI);
      else if (drag.k === 'fpm') setDelta(drag.d + (x - drag.x) * 0.02);
      else if (drag === 'arstrip') { var sx = LAY.stripX; S.arD = clamp(Math.round((x - sx[0]) / (sx[1] - sx[0]) * sx[2]), 0, 300); syncSlider(ctl.ifArD, S.arD); render(); }
      else if (drag === 'probe') setProbe(x, y);
      else if (drag === 'vis') setW(VGR.iX(x));
      else if (drag === 'src') setW(Math.abs(y - LAY.src.cy) / LAY.src.h * 2.5);
    },
    up: function () { drag = null; },
    hover: function (x, y) {
      if (!LAY) return 'default';
      if (S.view === 'mich') {
        var M = LAY.mich;
        if (M && Math.abs(x - M.m1x) < 22 && Math.abs(y - M.cy) < 52) return 'ew-resize';
        if (M && Math.abs(x - M.cx) < 40 && Math.abs(y - M.m2y) < 24) return 'ew-resize';
        if (inRect(LAY.gr, x, y)) return 'ew-resize';
      } else if (S.view === 'fp') {
        if (inRect(LAY.gr, x, y)) return 'ew-resize';
        if (LAY.fpm && Math.abs(x - LAY.fpm.xb) < 18 && y > LAY.fpm.top - 20 && y < LAY.fpm.bot) return 'ew-resize';
      } else if (S.view === 'film') {
        if (S.film === 'ar' && inRect(LAY.strip, x, y)) return 'ew-resize';
        if (S.film !== 'ar' && LAY.fbox && inRect(LAY.fbox, x, y)) return 'crosshair';
      } else {
        if (inRect(LAY.vis, x, y)) return 'ew-resize';
        if (LAY.src && Math.abs(x - LAY.src.x) < 30 && Math.abs(y - LAY.src.cy) < LAY.src.h + 20) return 'ns-resize';
      }
      return 'default';
    },
    wheel: function (x, y, dy) {
      if (S.view !== 'mich' || !inRect(LAY.gr, x, y)) return;
      var base = defaultSpan(S.src);
      S.span = clamp(S.span * (dy > 0 ? 1.25 : 0.8), base / 60, base * 3);
      boundD(); render();
    }
  };

  /* ---- panel -------------------------------------------------------------- */
  var INTRO = {
    mich: 'One beam is split in two, sent along two arms and recombined. Move mirror <b>M1</b> to change the path difference, watch the rings on the screen and the <b>interferogram</b>: its fading envelope is the <b>coherence</b> of the light, the Fourier transform of its spectrum.',
    fp: 'Two highly reflecting mirrors send the light back and forth. The transmitted beam is the sum of infinitely many partial waves, each weaker by R and turned by the round-trip phase <b>δ</b>. Watch their <b>phasors</b> line up on resonance and curl up in between.',
    film: 'Light reflected at the top and at the bottom of a thin layer interferes. Which wavelengths survive depends on the <b>thickness</b>, so white light paints contours of equal thickness in true <b>interference colours</b>.',
    spatial: 'Young\'s double slit lit by an <b>extended</b> source: every source point makes its own, shifted fringe pattern. The wider the source, the more they wash each other out: <b>spatial coherence</b>.'
  };
  var PRESETS = {
    mich: [
      { name: 'HeNe laser', p: { src: 'laser', lam0: 632.8, d: 150, alpha: 0, speed: 1 }, desc: 'Monochromatic light: the visibility stays 1 at any mirror position. Press Space to scan: every λ/2 of travel a ring is born in the centre. Count rings to measure length in wavelengths.' },
      { name: 'Straight fringes', p: { src: 'laser', lam0: 632.8, d: 2, alpha: 160, speed: 0.3 }, desc: 'Tilt M2: M1 and the image of M2 form an air wedge, and the rings turn into straight fringes of equal thickness. Scanning d makes them march sideways.' },
      { name: 'Sodium doublet', p: { src: 'sodium', d: 0, alpha: 0, speed: 30 }, desc: 'Two lines 0.6 nm apart. Scan the mirror: the fringe contrast dies and revives every λ²/(2Δλ) ≈ 0.29 mm of mirror travel. Michelson measured line splittings exactly this way.' },
      { name: 'Gaussian line', p: { src: 'gauss', lam0: 550, dlam: 10, d: 0, alpha: 0, speed: 3 }, desc: 'A line of width Δλ = 10 nm is coherent only over l_c ≈ λ²/Δλ ≈ 30 µm. The Gaussian envelope of the interferogram is the Fourier transform of the Gaussian line. Change Δλ and watch both widths change inversely.' },
      { name: 'White light', p: { src: 'white', d: 0, alpha: 110, speed: 0.3 }, desc: 'l_c ≈ 1 µm: coloured fringes only within a few fringes of zero path difference, with a black zero-order fringe in the middle. Scan through it and watch the colour strip below the interferogram.' }
    ],
    fp: [
      { name: 'Low finesse R = 0.3', p: { R: 0.3, dbl: false }, desc: 'Few partial waves count: the phasor chain is short and T(δ) only ripples. A plain glass plate behaves like this.' },
      { name: 'R = 0.8', p: { R: 0.8, dbl: false }, desc: 'The chain of phasors gets long. Scan δ (Space): on resonance it straightens into a line of length 1, off resonance it curls into a spiral near the origin.' },
      { name: 'High finesse R = 0.97', p: { R: 0.97, dbl: false }, desc: 'Hundreds of partial waves: a tiny phase step already curls the spiral up. Transmission peaks are now very narrow: thin bright rings on a dark background.' },
      { name: 'Doublet: just resolved', p: { R: 0.6, dbl: true, dblD: 8, fpD: 5, fpLam: 589 }, desc: 'Two lines 8 pm apart. With R = 0.6 the line width δλ = FSR/F* is about as large as the splitting: the two ring systems barely separate. Raise R and they split cleanly: resolving power λ/δλ = m·F*.' }
    ],
    film: [
      { name: 'Draining soap film', p: { film: 'soap', illum: 'white', age: 10, pz: 0.3 }, desc: 'Horizontal bands of interference colour, thin at the top. Press Space and let it drain: the bands slide down and the black film grows from the top.' },
      { name: 'Old film: black top', p: { film: 'soap', illum: 'white', age: 70, pz: 0.12 }, desc: 'After a minute the top is only nanometres thick. The two reflections differ by π, so it reflects nothing: the black film, seen just before the bubble bursts.' },
      { name: 'Soap film, sodium light', p: { film: 'soap', illum: 'mono', fLam: 589, age: 10 }, desc: 'In monochromatic light the colours become dark bands of equal thickness, one every λ/(2n) ≈ 220 nm of thickness.' },
      { name: 'Oil on water', p: { film: 'oil', illum: 'white', age: 6, pu: 0.55, pz: 0.5 }, desc: 'An oil slick spreading on a puddle. Lines of equal colour are lines of equal thickness; the thin rim is dark, the thick centre colourless.' },
      { name: 'AR coating (λ/4 MgF₂)', p: { film: 'ar', nf: 1.38, arD: 99.6 }, desc: 'A quarter-wave MgF₂ layer designed for 550 nm. Compare R(λ) with bare glass: reflection drops from 4.3 % to about 1.3 % in the middle of the spectrum, the ends give the purple sheen.' },
      { name: 'Ideal AR: n_F = √n_glass', p: { film: 'ar', nf: 1.233, arD: 111.5 }, desc: 'With n_F = √(n₀ n₂) both reflected waves have equal amplitude and cancel completely at λ₀: R(λ₀) = 0.' },
      { name: 'Newton\'s rings (white)', p: { film: 'newton', illum: 'white', lensR: 1, gap0: 0, pu: 0.62, pz: 0.5 }, desc: 'A lens resting on a glass plate: a dark centre, then rings of interference colour that crowd together outward and fade to white.' },
      { name: 'Newton\'s rings (sodium)', p: { film: 'newton', illum: 'mono', fLam: 589, lensR: 1, gap0: 0, pu: 0.62, pz: 0.5 }, desc: 'Monochromatic light: sharp dark rings at r_m = √(mλR). The graph marks these radii; the rendered minima fall exactly on them.' }
    ],
    spatial: [
      { name: 'Point-like source', p: { w: 0.02, a: 1, sLam: 550 }, desc: 'A tiny source: all source points give the same pattern, the fringes have full contrast.' },
      { name: 'First zero', p: { w: 0.55, a: 1, sLam: 550 }, desc: 'w = λL/a: the edge patterns are shifted by exactly one fringe period and fill each other in, V = 0.' },
      { name: 'Contrast reversal', p: { w: 0.79, a: 1, sLam: 550 }, desc: 'Past the first zero γ₁₂ < 0: weak fringes come back with bright and dark swapped.' },
      { name: 'Wider slit separation', p: { w: 0.3, a: 2.5, sLam: 550 }, desc: 'The same source looks less coherent to slits farther apart: the coherence width x_c = λL/w is the largest useful slit separation.' }
    ]
  };

  var seg = OV.seg;
  function rowShow(el, on) { if (el) el.style.display = on ? '' : 'none'; }
  function boundD() {
    if (!ctl.ifD) return;
    var s = ctl.ifD.input;
    s.min = -S.span; s.max = S.span; s.step = S.span / 2000;
    S.d = clamp(S.d, -S.span, S.span);
    syncSlider(ctl.ifD, Math.round(S.d * 1000) / 1000);
  }
  function setSource(v, keepD) {
    S.src = v; S.span = defaultSpan(v);
    if (!keepD) S.d = clamp(S.d, -S.span, S.span);
    if (ctl.ifSrc) ctl.ifSrc.setVal(v);
    boundD(); refreshRows();
  }
  function refreshRows() {
    if (!ctl.ifBlk) return;
    for (var k in ctl.ifBlk) if (ctl.ifBlk.hasOwnProperty(k)) rowShow(ctl.ifBlk[k], k === S.view);
    rowShow(ctl.ifRowLam0, S.src === 'laser' || S.src === 'gauss');
    rowShow(ctl.ifRowDlam, S.src === 'gauss');
    rowShow(ctl.ifRowDblD, S.dbl);
    var f = S.film;
    rowShow(ctl.ifRowIllum, f !== 'ar');
    rowShow(ctl.ifRowFLam, f !== 'ar' && S.illum === 'mono');
    rowShow(ctl.ifRowAge, f === 'soap' || f === 'oil');
    rowShow(ctl.ifRowNf, f === 'ar'); rowShow(ctl.ifRowArD, f === 'ar');
    rowShow(ctl.ifRowLens, f === 'newton'); rowShow(ctl.ifRowGap, f === 'newton');
  }
  function fillPresets() {
    if (!ctl.ifPresets) return;
    ctl.ifPresets.innerHTML = '';
    PRESETS[S.view].forEach(function (p) { ctl.ifPresets.appendChild(button(p.name, 'preset', function () { applyPreset(p); })); });
    ctl.ifNote.innerHTML = T(INTRO[S.view]);
    ctl.ifDesc.innerHTML = '';
  }
  function setView(v) {
    S.view = v; S.playing = false;
    if (ctl.ifView) ctl.ifView.setVal(v);
    fillPresets(); refreshRows(); syncPlay(); render();
  }
  function applyPreset(pr) {
    var p = pr.p, k;
    if (p.src) setSource(p.src, true);
    for (k in p) if (p.hasOwnProperty(k) && k !== 'src') S[k] = p[k];
    if (p.src) { S.span = defaultSpan(S.src); }
    syncAll();
    ctl.ifDesc.innerHTML = '<b>' + T(pr.name) + '</b>: ' + T(pr.desc);
    S.playing = false; syncPlay();
    render();
  }
  function syncAll() {
    syncSlider(ctl.ifLam0, S.lam0); syncSlider(ctl.ifDlam, S.dlam); syncSlider(ctl.ifAlpha, S.alpha);
    if (ctl.ifSrc) ctl.ifSrc.setVal(S.src);
    boundD();
    if (ctl.ifSpeed) ctl.ifSpeed.value = String(S.speed);
    syncSlider(ctl.ifR, S.R); syncSlider(ctl.ifFpD, S.fpD); syncSlider(ctl.ifFpLam, S.fpLam); syncSlider(ctl.ifDelta, Math.round(S.delta / PI * 1000) / 1000);
    if (ctl.ifDbl) ctl.ifDbl.querySelector('input').checked = S.dbl;
    syncSlider(ctl.ifDblD, S.dblD);
    if (ctl.ifFilm) ctl.ifFilm.setVal(S.film);
    if (ctl.ifIllum) ctl.ifIllum.setVal(S.illum);
    syncSlider(ctl.ifFLam, S.fLam); syncSlider(ctl.ifAge, S.age); syncSlider(ctl.ifNf, S.nf); syncSlider(ctl.ifArD, S.arD);
    syncSlider(ctl.ifLens, S.lensR); syncSlider(ctl.ifGap, S.gap0);
    syncSlider(ctl.ifW, S.w); syncSlider(ctl.ifA, S.a); syncSlider(ctl.ifSLam, S.sLam);
    refreshRows();
  }
  function buildPanel() {
    var panel = mk('div', { 'class': 'panel-body' });
    ctl.ifNote = mk('div', { 'class': 'note' });
    panel.appendChild(ctl.ifNote);
    ctl.ifView = seg([{ v: 'mich', label: 'Michelson' }, { v: 'fp', label: 'Fabry–Pérot' }, { v: 'film', label: 'Thin films' }, { v: 'spatial', label: 'Spatial' }], S.view, setView);
    panel.appendChild(field('View', ctl.ifView));
    panel.appendChild(sectionTitle('Presets'));
    ctl.ifPresets = mk('div', { 'class': 'presets' });
    panel.appendChild(ctl.ifPresets);
    ctl.ifDesc = mk('div', { 'class': 'preset-desc' });
    panel.appendChild(ctl.ifDesc);
    ctl.ifBlk = {};

    /* Michelson */
    var bm = mk('div');
    bm.appendChild(sectionTitle('Light source'));
    ctl.ifSrc = seg([{ v: 'laser', label: 'Laser' }, { v: 'sodium', label: 'Na doublet' }, { v: 'gauss', label: 'Line Δλ' }, { v: 'white', label: 'White' }], S.src, function (v) { setSource(v); render(); });
    bm.appendChild(field('Source', ctl.ifSrc));
    ctl.ifLam0 = sliderCtl(400, 700, 0.1, S.lam0, function (v) { S.lam0 = v; if (S.src === 'gauss') { S.span = defaultSpan('gauss'); boundD(); } render(); });
    ctl.ifRowLam0 = field('wavelength λ₀ (nm)', ctl.ifLam0.node); bm.appendChild(ctl.ifRowLam0);
    ctl.ifDlam = sliderCtl(0.5, 80, 0.1, S.dlam, function (v) { S.dlam = v; S.span = defaultSpan('gauss'); boundD(); render(); });
    ctl.ifRowDlam = field('line width Δλ (nm, FWHM)', ctl.ifDlam.node, 'l_c ≈ λ²/Δλ'); bm.appendChild(ctl.ifRowDlam);
    bm.appendChild(sectionTitle('Mirrors'));
    ctl.ifD = sliderCtl(-S.span, S.span, S.span / 2000, S.d, function (v) { S.d = v; render(); });
    bm.appendChild(field('displacement of M1: d (µm)', ctl.ifD.node, 'Δs = 2d'));
    ctl.ifAlpha = sliderCtl(0, 400, 1, S.alpha, function (v) { S.alpha = v; render(); });
    bm.appendChild(field('tilt of M2: α (µrad)', ctl.ifAlpha.node, '0 = parallel'));
    ctl.ifSpeed = select([{ v: '0.1', label: '0.1 µm/s' }, { v: '0.3', label: '0.3 µm/s' }, { v: '1', label: '1 µm/s' }, { v: '3', label: '3 µm/s' }, { v: '10', label: '10 µm/s' }, { v: '30', label: '30 µm/s' }, { v: '100', label: '100 µm/s' }], String(S.speed), function (v) { S.speed = parseFloat(v); });
    bm.appendChild(field('scan speed of M1', ctl.ifSpeed));
    ctl.ifBlk.mich = bm; panel.appendChild(bm);

    /* Fabry–Pérot */
    var bf = mk('div');
    bf.appendChild(sectionTitle('Etalon'));
    ctl.ifR = sliderCtl(0.05, 0.99, 0.005, S.R, function (v) { S.R = v; render(); });
    bf.appendChild(field('mirror reflectivity R', ctl.ifR.node));
    ctl.ifFpD = sliderCtl(0.5, 20, 0.1, S.fpD, function (v) { S.fpD = v; render(); });
    bf.appendChild(field('mirror spacing d (mm)', ctl.ifFpD.node));
    ctl.ifFpLam = sliderCtl(400, 700, 0.1, S.fpLam, function (v) { S.fpLam = v; render(); });
    bf.appendChild(field('wavelength λ (nm)', ctl.ifFpLam.node));
    ctl.ifDelta = sliderCtl(0, 2, 0.001, Math.round(S.delta / PI * 1000) / 1000, function (v) { S.delta = v * PI; render(); });
    bf.appendChild(field('round-trip phase δ / π', ctl.ifDelta.node, 'mod 2'));
    ctl.ifDbl = checkbox('second line at λ + Δλ (resolving power)', S.dbl, function (v) { S.dbl = v; refreshRows(); render(); });
    bf.appendChild(field('', ctl.ifDbl));
    ctl.ifDblD = sliderCtl(1, 40, 0.5, S.dblD, function (v) { S.dblD = v; render(); });
    ctl.ifRowDblD = field('line splitting Δλ (pm)', ctl.ifDblD.node); bf.appendChild(ctl.ifRowDblD);
    ctl.ifBlk.fp = bf; panel.appendChild(bf);

    /* thin films */
    var bt = mk('div');
    bt.appendChild(sectionTitle('Sample'));
    ctl.ifFilm = seg([{ v: 'soap', label: 'Soap film' }, { v: 'oil', label: 'Oil' }, { v: 'ar', label: 'AR coating' }, { v: 'newton', label: 'Newton' }], S.film, function (v) { S.film = v; S.playing = false; syncPlay(); refreshRows(); render(); });
    bt.appendChild(field('', ctl.ifFilm));
    ctl.ifIllum = seg([{ v: 'white', label: 'White light' }, { v: 'mono', label: 'Monochromatic' }], S.illum, function (v) { S.illum = v; refreshRows(); render(); });
    ctl.ifRowIllum = field('Illumination', ctl.ifIllum); bt.appendChild(ctl.ifRowIllum);
    ctl.ifFLam = sliderCtl(400, 700, 1, S.fLam, function (v) { S.fLam = v; render(); });
    ctl.ifRowFLam = field('wavelength λ (nm)', ctl.ifFLam.node); bt.appendChild(ctl.ifRowFLam);
    ctl.ifAge = sliderCtl(0, 90, 0.1, S.age, function (v) { S.age = v; render(); });
    ctl.ifRowAge = field('film age t (s)', ctl.ifAge.node, 'Space: let time run'); bt.appendChild(ctl.ifRowAge);
    ctl.ifNf = sliderCtl(1.15, 2.2, 0.001, S.nf, function (v) { S.nf = v; render(); });
    ctl.ifRowNf = field('coating index n_F', ctl.ifNf.node, 'MgF₂: 1.38'); bt.appendChild(ctl.ifRowNf);
    ctl.ifArD = sliderCtl(0, 300, 0.1, S.arD, function (v) { S.arD = v; render(); });
    ctl.ifRowArD = field('coating thickness d (nm)', ctl.ifArD.node, 'λ/4: 99.6 nm'); bt.appendChild(ctl.ifRowArD);
    ctl.ifLens = sliderCtl(0.2, 5, 0.01, S.lensR, function (v) { S.lensR = v; render(); });
    ctl.ifRowLens = field('lens radius of curvature R (m)', ctl.ifLens.node); bt.appendChild(ctl.ifRowLens);
    ctl.ifGap = sliderCtl(0, 1000, 1, S.gap0, function (v) { S.gap0 = v; render(); });
    ctl.ifRowGap = field('extra gap at the centre (nm)', ctl.ifGap.node, 'lift the lens'); bt.appendChild(ctl.ifRowGap);
    ctl.ifBlk.film = bt; panel.appendChild(bt);

    /* spatial coherence */
    var bs = mk('div');
    bs.appendChild(sectionTitle('Geometry'));
    ctl.ifW = sliderCtl(0, 2.5, 0.005, S.w, function (v) { S.w = v; render(); });
    bs.appendChild(field('source width w (mm)', ctl.ifW.node, 'L = 1 m'));
    ctl.ifA = sliderCtl(0.2, 3, 0.01, S.a, function (v) { S.a = v; render(); });
    bs.appendChild(field('slit separation a (mm)', ctl.ifA.node));
    ctl.ifSLam = sliderCtl(400, 700, 1, S.sLam, function (v) { S.sLam = v; render(); });
    bs.appendChild(field('wavelength λ (nm)', ctl.ifSLam.node));
    ctl.ifBlk.spatial = bs; panel.appendChild(bs);

    ctl.ifPlay = button('▶ Animate', 'wide', togglePlay);
    panel.appendChild(ctl.ifPlay);
    panel.appendChild(sectionTitle('Numbers'));
    ctl.ifReadout = mk('div', { 'class': 'readout' });
    panel.appendChild(ctl.ifReadout);
    fillPresets(); refreshRows();
    return panel;
  }
  function playLabel() {
    if (S.view === 'mich') return T('▶ Scan mirror M1');
    if (S.view === 'fp') return T('▶ Scan δ');
    if (S.view === 'spatial') return T('▶ Widen the source');
    if (S.film === 'newton') return T('▶ Lift and lower the lens');
    if (S.film === 'ar') return T('▶ Vary the coating thickness');
    return S.film === 'oil' ? T('▶ Let the oil spread') : T('▶ Let the film drain');
  }
  function syncPlay() {
    if (!ctl.ifPlay) return;
    ctl.ifPlay.textContent = S.playing ? T('❚❚ Pause') : playLabel();
    ctl.ifPlay.classList.toggle('active', S.playing);
  }
  var lastT = 0;
  function togglePlay() { S.playing = !S.playing; lastT = 0; syncPlay(); render(); }
  function bounce(v, lo, hi, dirKey) {
    if (v > hi) { v = hi; S[dirKey] = -1; } else if (v < lo) { v = lo; S[dirKey] = 1; }
    return v;
  }
  S.fdir = 1; S.gdir = 1; S.wdir = 1;
  function frame() {
    if (!S.playing) { lastT = 0; return; }
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    var dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    S.t += dt;
    if (S.view === 'mich') {
      S.d = bounce(S.d + S.dir * S.speed * dt, -S.span, S.span, 'dir');
      if (ctl.ifD) K.animSync(ctl.ifD.input, ctl.ifD.out, Math.round(S.d * 1000) / 1000);
    } else if (S.view === 'fp') {
      var Tt = O.fabryPerot(S.R, S.delta);
      S.delta = (S.delta + dt * 0.5 * PI * Math.max(0.04, 1 - Tt)) % TAU;
      if (ctl.ifDelta) K.animSync(ctl.ifDelta.input, ctl.ifDelta.out, Math.round(S.delta / PI * 1000) / 1000);
    } else if (S.view === 'film') {
      if (S.film === 'soap' || S.film === 'oil') { S.age += dt * (S.film === 'soap' ? 2 : 1.5); if (S.age > 90) S.age = 0; if (ctl.ifAge) K.animSync(ctl.ifAge.input, ctl.ifAge.out, Math.round(S.age * 10) / 10); }
      else if (S.film === 'newton') { S.gap0 = bounce(S.gap0 + S.gdir * 120 * dt, 0, 1000, 'gdir'); if (ctl.ifGap) K.animSync(ctl.ifGap.input, ctl.ifGap.out, Math.round(S.gap0)); }
      else { S.arD = bounce(S.arD + S.fdir * 25 * dt, 0, 300, 'fdir'); if (ctl.ifArD) K.animSync(ctl.ifArD.input, ctl.ifArD.out, Math.round(S.arD * 10) / 10); }
    } else {
      S.w = bounce(S.w + S.wdir * 0.12 * dt, 0, 2.5, 'wdir');
      if (ctl.ifW) K.animSync(ctl.ifW.input, ctl.ifW.out, Math.round(S.w * 1000) / 1000);
    }
    render();
  }

  OV.addHelp(
    '<h3>Interference</h3>' +
    '<p>Interferometry and coherence (Gross, Physik III, §5.7 and chapter 6). Four views: <b>Michelson</b>, <b>Fabry–Pérot</b>, <b>thin films</b> and <b>spatial coherence</b>. Every picture is computed from the exact formulas and shown in true colour: the spectrum of the light is integrated against the CIE colour-matching functions.</p>' +
    '<p><b>Michelson:</b> drag mirror M1 (or the interferogram) to change the path difference Δs = 2d, drag M2 to tilt it. Space scans the mirror. The screen shows rings of equal inclination (parallel mirrors) or straight fringes of equal thickness (tilted M2). The interferogram is the detector signal at the screen centre; its envelope ½(1 ± |γ(τ)|) is the visibility, the Fourier transform of the spectrum (Wiener–Khinchin). Compare laser, sodium doublet (beats every 0.29 mm), a Gaussian line (l<sub>c</sub> ≈ λ²/Δλ) and white light (coloured fringes only near Δs = 0). Wheel over the interferogram zooms; when the fringes are too dense, a loupe shows them.</p>' +
    '<p><b>Fabry–Pérot:</b> the zig-zag shows the partial waves, their brightness falling as R<sup>k</sup>; the phasor diagram adds them head to tail. On resonance (δ = 2πm) they line up to length 1, in between they curl up. The Airy plot shows T(δ) with faint curves for other R; the readout gives finesse, free spectral range and resolving power. Tick "second line" to test whether a doublet is resolved.</p>' +
    '<p><b>Thin films:</b> a draining soap film, an oil slick, a λ/4 anti-reflection coating and Newton&#39;s rings, coloured by the exact two-interface reflectance. Drag in the picture to probe the local thickness; the graph shows R(λ) there. The card below explains the phase jumps: one jump of π makes very thin films (and the centre of Newton&#39;s rings) black.</p>' +
    '<p><b>Spatial:</b> Young&#39;s double slit lit by an extended source of width w. The visibility follows |sinc(πwa/λL)| (van Cittert–Zernike); drag the source or the curve.</p>',
    '<h3>Interferenz</h3>' +
    '<p>Interferometrie und Kohärenz (Gross, Physik III, §5.7 und Kapitel 6). Vier Ansichten: <b>Michelson</b>, <b>Fabry–Pérot</b>, <b>dünne Schichten</b> und <b>räumliche Kohärenz</b>. Alle Bilder werden aus den exakten Formeln berechnet und in echten Farben gezeigt: Das Spektrum des Lichts wird mit den CIE-Normspektralwertfunktionen integriert.</p>' +
    '<p><b>Michelson:</b> Spiegel M1 (oder das Interferogramm) ziehen ändert den Gangunterschied Δs = 2d, M2 ziehen verkippt ihn. Die Leertaste verfährt den Spiegel. Der Schirm zeigt Ringe gleicher Neigung (parallele Spiegel) oder gerade Streifen gleicher Dicke (verkipptes M2). Das Interferogramm ist das Detektorsignal in der Schirmmitte; seine Einhüllende ½(1 ± |γ(τ)|) ist die Sichtbarkeit, die Fourier-Transformierte des Spektrums (Wiener–Khinchin). Vergleiche Laser, Natrium-Dublett (Schwebung alle 0,29 mm), eine Gauß-Linie (l<sub>c</sub> ≈ λ²/Δλ) und weißes Licht (farbige Streifen nur nahe Δs = 0). Das Mausrad über dem Interferogramm zoomt; sind die Streifen zu dicht, zeigt eine Lupe sie an.</p>' +
    '<p><b>Fabry–Pérot:</b> Der Zickzack zeigt die Teilwellen, deren Helligkeit wie R<sup>k</sup> abnimmt; das Zeigerdiagramm addiert sie Kopf an Fuß. In Resonanz (δ = 2πm) reihen sie sich zur Länge 1 auf, dazwischen rollen sie sich ein. Der Airy-Graph zeigt T(δ) mit blassen Kurven für andere R; die Zahlenwerte liefern Finesse, freien Spektralbereich und Auflösungsvermögen. Mit „zweite Linie“ prüfst du, ob ein Dublett aufgelöst wird.</p>' +
    '<p><b>Dünne Schichten:</b> ein ablaufender Seifenfilm, ein Ölfleck, eine λ/4-Antireflexschicht und Newton&#39;sche Ringe, gefärbt mit dem exakten Zwei-Grenzflächen-Reflexionsgrad. Im Bild ziehen tastet die lokale Dicke ab; der Graph zeigt dort R(λ). Die Karte darunter erklärt die Phasensprünge: Ein Sprung um π macht sehr dünne Filme (und das Zentrum der Newton&#39;schen Ringe) schwarz.</p>' +
    '<p><b>Räumlich:</b> Young&#39;scher Doppelspalt mit einer ausgedehnten Quelle der Breite w. Die Sichtbarkeit folgt |sinc(πwa/λL)| (van Cittert–Zernike); Quelle oder Kurve ziehen.</p>'
  );

  K.lab({
    key: 'interfer', label: 'Interference', flat: true, canvas: true,
    hud: 'drag&nbsp;·&nbsp;mirrors, probes, curves&nbsp;&nbsp;|&nbsp;&nbsp;wheel&nbsp;·&nbsp;zoom the interferogram&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;play',
    panel: buildPanel,
    refresh: function () { if (ctl.ifPlay) { syncAll(); syncPlay(); fillPresets(); refreshRows(); } },
    enter: function () { OV.setPointer(pointer); OV.setRender(render); syncPlay(); render(); },
    togglePlay: togglePlay,
    resetView: function () { S.span = defaultSpan(S.src); boundD(); render(); },   /* undo the wheel zoom of the interferogram */
    frame: frame
  });

  /* ---- self-tests ----------------------------------------------------------- */
  VF.extraTests = VF.extraTests || [];
  VF.extraTests.push(function (ok, approx) {
    /* Fabry–Pérot: the phasor sum reproduces the Airy function */
    var R = 0.85;
    ok('Interference: Fabry–Pérot T = 1 at δ = 2πm, T_min = (1−R)²/(1+R)² (phasor sum = Airy)',
      approx(fpPhasorT(R, 2 * TAU, 3000), 1, 1e-9) && approx(fpPhasorT(R, PI, 3000), Math.pow(1 - R, 2) / Math.pow(1 + R, 2), 1e-9) &&
      approx(fpPhasorT(R, 0.7, 3000), O.fabryPerot(R, 0.7), 1e-9));
    /* finesse = 2π / FWHM of the numerical Airy peak */
    var Rf = 0.9, lo = 0, hi = PI, it;
    for (it = 0; it < 80; it++) { var mid = (lo + hi) / 2; if (O.fabryPerot(Rf, mid) > 0.5) lo = mid; else hi = mid; }
    var fsFromPeak = TAU / (lo + hi);
    ok('Interference: finesse π√R/(1−R) = 2π / FWHM of the Airy peak', Math.abs(fsFromPeak / (PI * Math.sqrt(Rf) / (1 - Rf)) - 1) < 2e-3 && approx(O.finesse(Rf), PI * Math.sqrt(Rf) / (1 - Rf), 1e-12));
    /* Newton's rings: minima of the rendered reflectance at r_m = √(mλR) */
    var lamN = 589, RL = 1.2, okN = true, m;
    for (m = 1; m <= 4; m++) {
      var guess = Math.sqrt(m * lamN * 1e-6 * RL * 1000), a = guess * 0.97, b = guess * 1.03, gr = (Math.sqrt(5) - 1) / 2, k;
      var f = function (rr) { return filmRefl(N_GLASS, 1, N_GLASS, rr * rr * 1e3 / (2 * RL), lamN); };
      var x1 = b - gr * (b - a), x2 = a + gr * (b - a), f1 = f(x1), f2 = f(x2);
      for (k = 0; k < 90; k++) { if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = b - gr * (b - a); f1 = f(x1); } else { a = x1; x1 = x2; f1 = f2; x2 = a + gr * (b - a); f2 = f(x2); } }
      if (Math.abs((a + b) / 2 / guess - 1) > 1e-6 || f((a + b) / 2) > 1e-12) okN = false;
    }
    ok('Interference: Newton dark rings of the rendered reflectance at r_m = √(mλR)', okN);
    /* lifted lens: the marked dark rings follow 2(r²/2R + d₀) = mλ */
    var keepGap = S.gap0, keepLens = S.lensR, okG = true;
    S.gap0 = 147; S.lensR = 1.2;
    for (m = 1; m <= 4; m++) if (filmRefl(N_GLASS, 1, N_GLASS, newtonD(newtonDark(m, lamN)), lamN) > 1e-12) okG = false;
    okG = okG && approx(newtonDark(1, lamN), Math.sqrt((lamN - 294) * 1e-6 * 1200), 1e-12);
    S.gap0 = keepGap; S.lensR = keepLens;
    ok('Interference: Newton dark-ring markers stay on the minima when the lens is lifted', okG);
    /* Airy peak: T = ½ at ±FWHM/2; the cell average of T (ring image) equals the numerical mean */
    var Fm = Fcoef(0.97), nm = 0, km;
    for (km = 0; km < 20000; km++) nm += O.fabryPerot(0.97, 0.02 - 0.5 + (km + 0.5) / 20000) / 20000;
    var nm2 = 0; for (km = 0; km < 20000; km++) nm2 += O.fabryPerot(0.97, 3.1 - 0.3 + 0.6 * (km + 0.5) / 20000) / 20000;
    ok('Interference: Airy FWHM marker ends at T = ½, cell-averaged ring intensity = numerical mean',
      approx(O.fabryPerot(0.8, fwhmDelta(0.8) / 2), 0.5, 1e-12) && approx(airyMean(Fm, 0.02, 0.5), nm, 1e-6) && approx(airyMean(Fm, 3.1, 0.3), nm2, 1e-9) && approx(airyMean(Fm, 0.7, 0), O.fabryPerot(0.97, 0.7), 1e-12));
    /* λ/4 MgF₂ on glass: exact thin-film reflectance at the design wavelength */
    var nf = 1.38, ng = 1.52, l0 = 550, dq = l0 / (4 * nf), Rq = O.thinFilm(1, nf, ng, dq, l0, 0).R, Rform = Math.pow((ng - nf * nf) / (ng + nf * nf), 2);
    ok('Interference: λ/4 MgF₂ coating R(λ₀) = ((n₀n₂ − n_F²)/(n₀n₂ + n_F²))², fast film formula = O.thinFilm',
      approx(Rq, Rform, 1e-12) && approx(filmRefl(1, nf, ng, 137, 480), O.thinFilm(1, nf, ng, 137, 480, 0).R, 1e-12) &&
      approx(filmRefl(1, O.nWater(600), 1, 333, 600), O.thinFilm(1, O.nWater(600), 1, 333, 600, 0).R, 1e-12));
    /* sodium doublet: visibility minima of γ(τ) are λ²/(2Δλ) apart in mirror travel */
    var spN = buildSpec('sodium', 589, 1), dsig = 1000 / NA[0] - 1000 / NA[1];
    function minVis(g0) {
      var a2 = g0 * 0.9, b2 = g0 * 1.1, k2, g2 = (Math.sqrt(5) - 1) / 2, y1, y2, z1, z2;
      z1 = b2 - g2 * (b2 - a2); z2 = a2 + g2 * (b2 - a2); y1 = visAt(spN, z1); y2 = visAt(spN, z2);
      for (k2 = 0; k2 < 90; k2++) { if (y1 < y2) { b2 = z2; z2 = z1; y2 = y1; z1 = b2 - g2 * (b2 - a2); y1 = visAt(spN, z1); } else { a2 = z1; z1 = z2; y1 = y2; z2 = a2 + g2 * (b2 - a2); y2 = visAt(spN, z2); } }
      return (a2 + b2) / 2;
    }
    var dm1 = minVis(1 / (4 * dsig)), dm2 = minVis(3 / (4 * dsig)), lbar = (NA[0] + NA[1]) / 2;
    ok('Interference: sodium visibility beats with period λ²/(2Δλ) in mirror travel', Math.abs((dm2 - dm1) / (lbar * lbar / (2 * (NA[1] - NA[0])) / 1000) - 1) < 1e-3 && visAt(spN, dm1) < 1e-6);
    /* Wiener–Khinchin: |γ| of a Gaussian line = Gaussian envelope; van Cittert–Zernike: sinc */
    var spG = buildSpec('gauss', 600, 5), fw = 1000 * 5 / (600 * 600), lcG = 1 / fw, dsT = 0.6 * lcG;
    var gA = Math.exp(-Math.pow(PI * fw * dsT, 2) / (4 * Math.LN2)), gN = visAt(spG, dsT / 2);
    var sum = 0, np = 4001, j, wS = 0.4, aS = 1, lS = 550;
    for (j = 0; j < np; j++) { var s = -wS / 2 + wS * (j + 0.5) / np; sum += Math.cos(TAU * aS * s / (lS * 1e-6 * LS)); }
    ok('Interference: |γ(τ)| = Fourier transform of the spectrum (Gaussian), source strip gives sinc visibility',
      approx(gN, gA, 1e-3) && approx(sum / np, spatV(wS, aS, lS), 1e-6));
  });

})(window.VF = window.VF || {});
