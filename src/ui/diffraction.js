/* =============================================================================
 * ui/diffraction.js: the Diffraction lab (Beugung und Interferenz, Gross Kap. 5)
 * -----------------------------------------------------------------------------
 * Five views on one theme: every point of an aperture radiates a wavelet and
 * the pattern is their coherent sum.
 *   tank      ripple tank: a plane wave hits a barrier with slits; behind it the
 *             field is an explicit Huygens–Fresnel sum of 2-D wavelets
 *             e^{ikr}/√r (optionally with obliquity). The screen profile is
 *             compared with the Fraunhofer prediction; a probe point shows the
 *             path difference Δs and the phasor chain.
 *   fraun     Fraunhofer patterns I(θ) of slit, double slit, grating and
 *             circular hole, with the coloured screen image, white light,
 *             the sodium doublet (λ/Δλ = mN) and photon-by-photon detection.
 *   aper      2-D apertures: far field = |Fourier transform|² (FFT, 256²),
 *             Babinet's complementary screen, pattern size ∝ 1/aperture.
 *   rayl      Rayleigh / Sparrow: two incoherent Airy patterns.
 *   fres      Fresnel zones: circular hole or disc at distance L, Fresnel
 *             number N_F = R²/(λL), numerical Fresnel–Kirchhoff (Hankel) integral.
 * Notation as in Gross, Physik III, Kap. 5: slit width b, slit spacing
 * (grating constant) a, aperture radius R, distance L, k₀ = 2π/λ.
 * ========================================================================== */
(function (VF) {
  'use strict';

  var K = VF.UIKit, O = VF.Optics, OV = VF.OptView;
  var state = K.state, ctl = K.ctl;
  var mk = K.mk, fmt = K.fmt, T = K.T, sectionTitle = K.sectionTitle, field = K.field, sliderCtl = K.sliderCtl;
  var select = K.select, checkbox = K.checkbox, button = K.button, setFormula = K.setFormula, setStats = K.setStats;
  var PI = Math.PI, TAU = 2 * Math.PI;

  /* ---- German strings ----------------------------------------------------- */
  OV.i18n({
    'Diffraction': 'Beugung',
    'Tank': 'Wanne', 'Fraunhofer': 'Fraunhofer', '2-D / FT': '2-D / FT', 'Rayleigh': 'Rayleigh', 'Fresnel': 'Fresnel',
    'Every point of an opening sends out a wavelet; the pattern behind it is their <b>coherent sum</b>. Follow it from the ripple tank to the far field (Fraunhofer = Fourier transform), to resolving power and to Fresnel zones.':
      'Jeder Punkt einer Öffnung sendet eine Elementarwelle aus; das Muster dahinter ist ihre <b>kohärente Summe</b>. Verfolge sie von der Wellenwanne zum Fernfeld (Fraunhofer = Fourier-Transformation), zum Auflösungsvermögen und zu den Fresnel-Zonen.',
    'View': 'Ansicht', 'Presets': 'Voreinstellungen', 'Light': 'Licht', 'Numbers': 'Zahlen', 'Display': 'Darstellung',
    'wavelength λ (nm), sets the colour': 'Wellenlänge λ (nm), bestimmt die Farbe',
    'Aperture': 'Blende', 'Slits': 'Spalte',
    'single': 'Einzelspalt', 'double': 'Doppelspalt', 'grating': 'Gitter', 'edge': 'Kante', 'circle': 'Kreisloch',
    'slit width b (µm)': 'Spaltbreite b (µm)', 'slit spacing a (µm)': 'Spaltabstand a (µm)', 'number of slits N': 'Zahl der Spalte N',
    'screen distance L (µm)': 'Schirmabstand L (µm)', 'hole diameter D = 2R (µm)': 'Lochdurchmesser D = 2R (µm)',
    'grating constant a (µm)': 'Gitterkonstante a (µm)', 'illuminated lines N': 'beleuchtete Striche N',
    'Tank shows': 'Wanne zeigt', 'field (snapshot, animated)': 'Feld (Momentaufnahme, animiert)', 'intensity (time average)': 'Intensität (Zeitmittel)',
    'obliquity factor (1 + cos χ)/2': 'Neigungsfaktor (1 + cos χ)/2', 'phasor diagram at P': 'Zeigerdiagramm bei P', 'Fraunhofer prediction on the screen': 'Fraunhofer-Vorhersage auf dem Schirm',
    'monochromatic': 'monochromatisch', 'white light': 'weißes Licht', 'sodium doublet 589.0 / 589.6 nm': 'Natrium-Doppellinie 589,0 / 589,6 nm',
    'Spectrum': 'Spektrum', 'order m for the doublet zoom': 'Ordnung m für die Doppellinien-Lupe',
    'x axis': 'x-Achse', 'sin θ': 'sin θ', 'angle θ (°)': 'Winkel θ (°)',
    'exposure of the screen image': 'Belichtung des Schirmbilds', 'single-slit envelope': 'Einhüllende des Einzelspalts',
    'photon by photon': 'Photon für Photon', 'photons per frame': 'Photonen pro Bild', 'Clear photons': 'Photonen löschen',
    'Shape': 'Form', 'aperture size D (µm)': 'Blendengröße D (µm)', 'rotation (°)': 'Drehung (°)',
    'Babinet: complementary screen': 'Babinet: komplementärer Schirm', 'logarithmic intensity': 'logarithmische Intensität', 'dynamic range (decades)': 'Dynamikbereich (Dekaden)',
    'square': 'Quadrat', 'rectangle 2:1': 'Rechteck 2:1', 'two holes': 'zwei Löcher', 'triangle': 'Dreieck', 'hexagon': 'Sechseck', 'ring': 'Ring', 'grid of holes': 'Lochgitter', 'slit': 'Spalt',
    'Two point sources': 'Zwei Punktquellen', 'separation (units of 1.22 λ/D)': 'Abstand (Einheiten von 1,22 λ/D)', 'brightness of the 2nd source': 'Helligkeit der 2. Quelle',
    'Obstacle': 'Hindernis', 'circular hole': 'Kreisblende', 'circular disc': 'Kreisscheibe', 'radius R (mm)': 'Radius R (mm)', 'distance L to the screen (m)': 'Abstand L zum Schirm (m)',
    'draw the Fresnel zones': 'Fresnel-Zonen einzeichnen',
    '❚❚ Pause': '❚❚ Pause', '▶ Animate': '▶ Animieren', '▶ Emit photons': '▶ Photonen aussenden', '▶ Sweep size': '▶ Größe variieren', '▶ Sweep separation': '▶ Abstand variieren', '▶ Sweep L': '▶ L variieren',
    /* presets */
    'Young double slit': 'Youngscher Doppelspalt', 'Single slit': 'Einzelspalt', 'Grating N = 4': 'Gitter N = 4', 'Wide slit, near field': 'Breiter Spalt, Nahfeld', 'Straight edge': 'Gerade Kante', 'Red vs. blue': 'Rot gegen Blau',
    'Two narrow slits act as coherent point sources: bright fringes where Δs = a·sinθ = mλ, dark ones where Δs = (m + ½)λ. Drag the probe P anywhere behind the barrier or click the screen profile.':
      'Zwei schmale Spalte wirken wie kohärente Punktquellen: helle Streifen bei Δs = a·sinθ = mλ, dunkle bei Δs = (m + ½)λ. Ziehe den Messpunkt P irgendwohin hinter die Blende oder klicke ins Schirmprofil.',
    'The central maximum is twice as wide as the side maxima. P sits on the first minimum: the path difference between the two edges is exactly λ, so the slit splits into two halves that cancel pairwise and the phasor chain closes into a full circle.':
      'Das Hauptmaximum ist doppelt so breit wie die Nebenmaxima. P sitzt im ersten Minimum: Der Gangunterschied der beiden Ränder ist genau λ, der Spalt zerfällt in zwei Hälften, die sich paarweise auslöschen, und die Zeigerkette schließt sich zu einem vollen Kreis.',
    'Four slits: sharp principal maxima at a·sinθ = mλ and N − 2 = 2 weak secondary maxima in between. At every zero the four phasors close into a polygon. Close to the grating the field forms a Talbot carpet (self-images); raise N to see it.':
      'Vier Spalte: scharfe Hauptmaxima bei a·sinθ = mλ und N − 2 = 2 schwache Nebenmaxima dazwischen. An jeder Nullstelle schließen sich die vier Zeiger zu einem Polygon. Nahe am Gitter bildet das Feld einen Talbot-Teppich (Selbstabbildung); erhöhe N, um ihn zu sehen.',
    'A slit many wavelengths wide, with the screen close: Fresnel number N_F ≈ 1, so the screen shows a blurred geometric image with edge ripples, not the sinc² of the far field. Drag the screen away and compare with the dashed Fraunhofer curve.':
      'Ein Spalt von vielen Wellenlängen Breite und ein naher Schirm: Fresnel-Zahl N_F ≈ 1, der Schirm zeigt ein verwaschenes geometrisches Bild mit Randwellen, nicht das sinc² des Fernfelds. Ziehe den Schirm weg und vergleiche mit der gestrichelten Fraunhofer-Kurve.',
    'A half-plane: light bends into the geometric shadow (below) and the lit side shows fringes rising up to 1.37 I₀. The dashed curve is the Fresnel-integral result; the phasor chain is half a Cornu spiral.':
      'Eine Halbebene: Licht wird in den geometrischen Schatten (unten) gebeugt, und die beleuchtete Seite zeigt Streifen bis 1,37 I₀. Die gestrichelte Kurve ist das Ergebnis mit Fresnel-Integralen; die Zeigerkette ist eine halbe Cornu-Spirale.',
    'The same double slit in red light (650 nm): longer waves, wider fringe spacing Δy ≈ Lλ/a. Switch to 450 nm and watch the fringes close up.':
      'Derselbe Doppelspalt in rotem Licht (650 nm): längere Wellen, größerer Streifenabstand Δy ≈ Lλ/a. Wechsle zu 450 nm und sieh, wie die Streifen zusammenrücken.',
    'Double slit a = 3b': 'Doppelspalt a = 3b', 'Grating N = 5': 'Gitter N = 5', 'White-light grating': 'Gitter in weißem Licht', 'Sodium doublet': 'Natrium-Doppellinie', 'Circular hole (Airy)': 'Kreisloch (Airy)', 'Photon by photon': 'Photon für Photon',
    'sinc²: the side maxima carry only 4.7 % and 1.7 % of the central intensity (raise the exposure to see them in the screen image). Zeros at b·sinθ = mλ, m ≠ 0.':
      'sinc²: Die Nebenmaxima haben nur 4,7 % und 1,7 % der zentralen Intensität (erhöhe die Belichtung, um sie im Schirmbild zu sehen). Nullstellen bei b·sinθ = mλ, m ≠ 0.',
    'cos² fringes under the sinc² envelope (Gross Abb. 5.23). Every third order is missing: the fringe maxima at a·sinθ = 3λ fall exactly on the envelope zero b·sinθ = λ.':
      'cos²-Streifen unter der sinc²-Einhüllenden (Gross Abb. 5.23). Jede dritte Ordnung fehlt: Die Streifenmaxima bei a·sinθ = 3λ fallen genau auf die Nullstelle der Einhüllenden b·sinθ = λ.',
    'Principal maxima where a·sinθ = mλ; between two of them N − 1 = 4 zeros and N − 2 = 3 secondary maxima. Raise N: the principal maxima get sharper (width ∝ 1/N) while their positions stay.':
      'Hauptmaxima bei a·sinθ = mλ; zwischen zweien davon N − 1 = 4 Nullstellen und N − 2 = 3 Nebenmaxima. Erhöhe N: Die Hauptmaxima werden schärfer (Breite ∝ 1/N), ihre Lage bleibt.',
    'Each order is a rainbow: violet is diffracted least, red most (sinθ = mλ/a). Only the zeroth order stays white; the 2nd and 3rd orders already overlap.':
      'Jede Ordnung ist ein Regenbogen: Violett wird am wenigsten gebeugt, Rot am stärksten (sinθ = mλ/a). Nur die nullte Ordnung bleibt weiß; die 2. und 3. Ordnung überlappen bereits.',
    'λ/Δλ = 589.3/0.6 ≈ 982 is needed. With N = 400 illuminated lines the doublet is NOT resolved in 1st order (mN = 400); go to order m = 3 (mN = 1200) or raise N.':
      'Nötig ist λ/Δλ = 589,3/0,6 ≈ 982. Mit N = 400 beleuchteten Strichen ist die Doppellinie in 1. Ordnung NICHT aufgelöst (mN = 400); gehe zur Ordnung m = 3 (mN = 1200) oder erhöhe N.',
    'The Airy disc: (2J₁(x)/x)² with x = k₀R sinθ. 84 % of the light lands inside the first dark ring at sinθ = 1.22 λ/D.':
      'Das Airy-Scheibchen: (2J₁(x)/x)² mit x = k₀R sinθ. 84 % des Lichts landen innerhalb des ersten dunklen Rings bei sinθ = 1,22 λ/D.',
    'Single photons land at random places; only the statistics of many builds the fringes (Gross §10.4.2). No photon ever lands at a zero of I(θ): each photon "interferes with itself".':
      'Einzelne Photonen landen an zufälligen Stellen; erst die Statistik vieler erzeugt die Streifen (Gross §10.4.2). Kein Photon landet je in einer Nullstelle von I(θ): Jedes Photon „interferiert mit sich selbst“.',
    'Circle → Airy': 'Kreis → Airy', 'Square → cross': 'Quadrat → Kreuz', 'Rectangle': 'Rechteck', 'Two holes': 'Zwei Löcher', 'Hexagon → star': 'Sechseck → Stern', 'Triangle': 'Dreieck', 'Grid of holes': 'Lochgitter', 'Babinet': 'Babinet',
    'A round hole gives rings: the Airy pattern, first dark ring at sinθ = 1.22 λ/D. Shrink the hole: the rings grow.':
      'Ein rundes Loch ergibt Ringe: das Airy-Muster, erster dunkler Ring bei sinθ = 1,22 λ/D. Verkleinere das Loch: Die Ringe wachsen.',
    'A square transmits sinc(u)·sinc(v): a bright cross along the two edge directions. Rotate the square and the cross turns with it.':
      'Ein Quadrat liefert sinc(u)·sinc(v): ein helles Kreuz entlang der beiden Kantenrichtungen. Drehe das Quadrat, und das Kreuz dreht sich mit.',
    'The long side gives the NARROW direction of the pattern: Fourier partners are reciprocal (Δx·Δu ≈ 2π).':
      'Die lange Seite ergibt die SCHMALE Richtung des Musters: Fourier-Partner sind reziprok (Δx·Δu ≈ 2π).',
    'Two holes = one hole convolved with two δ-peaks, so the pattern is the Airy pattern MULTIPLIED by cos² fringes (Young with round holes, Gross Abb. 5.25).':
      'Zwei Löcher = ein Loch gefaltet mit zwei δ-Peaks, also ist das Muster das Airy-Muster MULTIPLIZIERT mit cos²-Streifen (Young mit runden Löchern, Gross Abb. 5.25).',
    'Each pair of parallel edges throws a streak perpendicular to itself: three edge directions give a six-armed star.':
      'Jedes Paar paralleler Kanten wirft einen Strahl senkrecht zu sich: drei Kantenrichtungen ergeben einen sechsarmigen Stern.',
    'Three edges, but SIX arms: |FT|² of a real aperture is always point-symmetric, so the far field cannot tell the triangle from its upside-down copy.':
      'Drei Kanten, aber SECHS Arme: |FT|² einer reellen Blende ist immer punktsymmetrisch, das Fernfeld kann das Dreieck nicht von seinem umgedrehten Spiegelbild unterscheiden.',
    'A periodic grid of holes: the pattern is a lattice of sharp spots (the reciprocal lattice) under the envelope of a single hole.':
      'Ein periodisches Lochgitter: Das Muster ist ein Gitter scharfer Punkte (das reziproke Gitter) unter der Einhüllenden eines einzelnen Lochs.',
    'A disc instead of a hole: away from the centre the pattern is IDENTICAL, because the two fields add up to the unobstructed beam, which is zero everywhere except in the central spot.':
      'Eine Scheibe statt eines Lochs: Außerhalb der Mitte ist das Muster IDENTISCH, denn beide Felder addieren sich zum ungestörten Strahl, und der ist überall null außer im zentralen Fleck.',
    'Rayleigh limit': 'Rayleigh-Grenze', 'Sparrow limit': 'Sparrow-Grenze', 'Clearly resolved': 'Klar aufgelöst', 'Unresolved': 'Nicht aufgelöst', 'Unequal stars': 'Ungleiche Sterne',
    'The maximum of one Airy pattern falls on the first dark ring of the other: δθ = 1.22 λ/D. The sum has a dip to 73.5 % between the peaks; just enough for the eye.':
      'Das Maximum des einen Airy-Musters fällt auf den ersten dunklen Ring des anderen: δθ = 1,22 λ/D. Die Summe hat zwischen den Spitzen eine Senke auf 73,5 %; gerade genug fürs Auge.',
    'At 0.95 λ/D the dip just vanishes: the curvature at the midpoint is zero. Below this no measurement of the profile shape alone shows two sources.':
      'Bei 0,95 λ/D verschwindet die Senke gerade: Die Krümmung in der Mitte ist null. Darunter zeigt die Profilform allein keine zwei Quellen mehr.',
    'Twice the Rayleigh distance: two separate Airy discs with a deep gap.': 'Doppelter Rayleigh-Abstand: zwei getrennte Airy-Scheibchen mit tiefer Lücke.',
    'Half the Rayleigh distance: one slightly elongated blob, no dip at all.': 'Halber Rayleigh-Abstand: ein leicht länglicher Fleck, gar keine Senke.',
    'A bright star with a faint companion (30 %): the companion hides in the first bright ring of its neighbour; resolution gets harder.':
      'Ein heller Stern mit schwachem Begleiter (30 %): Der Begleiter versteckt sich im ersten hellen Ring des Nachbarn; die Auflösung wird schwieriger.',
    'One zone: bright': 'Eine Zone: hell', 'Two zones: dark': 'Zwei Zonen: dunkel', 'Poisson–Arago spot': 'Poisson-Arago-Fleck', 'Far field N_F ≪ 1': 'Fernfeld N_F ≪ 1', 'Many zones': 'Viele Zonen',
    'Exactly the first Fresnel zone is open (N_F = 1): all its wavelets arrive within half a period, the phasors form a half circle and the centre is 4× brighter than without the hole.':
      'Genau die erste Fresnel-Zone ist offen (N_F = 1): Alle ihre Elementarwellen kommen innerhalb einer halben Periode an, die Zeiger bilden einen Halbkreis, und die Mitte ist 4× heller als ohne Blende.',
    'Two zones open (N_F = 2): the second cancels the first, the centre of the pattern is DARK although the hole is wider. A purely wave-optical effect.':
      'Zwei Zonen offen (N_F = 2): Die zweite löscht die erste aus, die Mitte des Musters ist DUNKEL, obwohl das Loch größer ist. Ein rein wellenoptischer Effekt.',
    'Behind an opaque disc the centre of the shadow is bright, as bright as without the disc (Poisson predicted it to refute Fresnel; Arago saw it, Gross §5.3.1). Only the zones outside the disc contribute and they all add up in phase on the axis.':
      'Hinter einer undurchsichtigen Scheibe ist die Mitte des Schattens hell, so hell wie ohne Scheibe (Poisson sagte es voraus, um Fresnel zu widerlegen; Arago sah es, Gross §5.3.1). Nur die Zonen außerhalb der Scheibe tragen bei, und auf der Achse addieren sie sich gleichphasig.',
    'Far away the hole covers only a fraction of the first zone: Fraunhofer regime, the pattern is the Airy disc and the on-axis intensity falls as (πN_F)² ∝ 1/L².':
      'Weit weg bedeckt das Loch nur einen Bruchteil der ersten Zone: Fraunhofer-Bereich, das Muster ist das Airy-Scheibchen, und die Intensität auf der Achse fällt wie (πN_F)² ∝ 1/L².',
    'Close to the hole many zones are open: the screen shows almost the geometric shadow with fine edge ripples, and the centre still flips between bright and dark as L changes.':
      'Nahe an der Blende sind viele Zonen offen: Der Schirm zeigt fast den geometrischen Schatten mit feinen Randwellen, und die Mitte wechselt mit L immer noch zwischen hell und dunkel.',
    /* canvas labels */
    'plane wave': 'ebene Welle', 'screen': 'Schirm', 'barrier': 'Blende', 'Intensity on the screen': 'Intensität auf dem Schirm',
    'Huygens sum': 'Huygens-Summe', 'Fresnel edge (Cornu)': 'Fresnel-Kante (Cornu)', 'Phasors at P': 'Zeiger bei P',
    'maximum': 'Maximum', 'minimum': 'Minimum', 'in between': 'dazwischen',
    'principal maximum': 'Hauptmaximum', 'zero: the phasors close into a polygon': 'Nullstelle: Die Zeiger schließen sich zum Polygon',
    'secondary maximum': 'Nebenmaximum', 'between maxima': 'zwischen den Maxima',
    'central maximum': 'Hauptmaximum (Mitte)', 'minimum: the two halves cancel pairwise': 'Minimum: Die beiden Hälften löschen sich paarweise aus',
    'maximum, but the single-slit envelope is zero here: missing order': 'Maximum, aber die Einhüllende des Einzelspalts ist hier null: fehlende Ordnung',
    'edge: no simple path-difference rule, follow the Cornu spiral': 'Kante: keine einfache Gangunterschied-Regel, folge der Cornu-Spirale',
    'shadow': 'Schatten', 'lit side': 'beleuchtete Seite',
    'Fraunhofer pattern': 'Fraunhofer-Beugungsbild', 'Screen image': 'Schirmbild', 'Screen image: photon detections': 'Schirmbild: Photonen-Nachweise',
    'missing': 'fehlt', 'secondary maxima': 'Nebenmaxima', 'photons': 'Photonen', 'detections': 'Nachweise',
    'Sodium doublet in order': 'Natrium-Doppellinie in Ordnung', 'sum': 'Summe', 'resolved': 'aufgelöst', 'not resolved': 'nicht aufgelöst',
    'this order does not exist (mλ > a)': 'diese Ordnung gibt es nicht (mλ > a)',
    'wavelength equivalent a·sinθ/m (nm)': 'Wellenlängen-Äquivalent a·sinθ/m (nm)', 'needed': 'nötig',
    'luminance (white light)': 'Leuchtdichte (weißes Licht)',
    'Aperture f(x, y)': 'Blende f(x, y)', 'Far field |F(u, v)|²': 'Fernfeld |F(u, v)|²', 'Cut through the centre (v = 0)': 'Schnitt durch die Mitte (v = 0)',
    'FFT': 'FFT', 'closed form': 'geschlossene Form', 'original aperture': 'ursprüngliche Blende', 'complement': 'Komplement',
    'central spot: the unobstructed beam': 'zentraler Fleck: der ungestörte Strahl', 'complementary screen': 'komplementärer Schirm',
    'Image of two point sources': 'Bild zweier Punktquellen', 'Profile through both centres': 'Profil durch beide Mitten', 'Dip between the peaks': 'Senke zwischen den Spitzen',
    'angle θ in units of λ/D': 'Winkel θ in Einheiten von λ/D', 'separation in units of 1.22 λ/D': 'Abstand in Einheiten von 1,22 λ/D', 'I_min / I_max': 'I_min / I_max',
    'source 1': 'Quelle 1', 'source 2': 'Quelle 2', 'unresolved': 'nicht aufgelöst', 'first dark ring': 'erster dunkler Ring',
    'resolved: Rayleigh criterion met': 'aufgelöst: Rayleigh-Kriterium erfüllt', 'dip visible, but below the Rayleigh limit': 'Senke sichtbar, aber unter der Rayleigh-Grenze', 'unresolved: a single blob': 'nicht aufgelöst: ein einziger Fleck',
    'Fresnel zones seen from the screen': 'Fresnel-Zonen vom Schirm aus gesehen', 'Screen at distance L': 'Schirm im Abstand L', 'Radial profile I(r)': 'Radialprofil I(r)', 'On-axis intensity vs. distance L': 'Intensität auf der Achse gegen Abstand L',
    'zones': 'Zonen', 'vibration curve': 'Vibrationskurve', 'geometric edge': 'geometrischer Rand', 'Fraunhofer region': 'Fraunhofer-Bereich',
    'radius r / R': 'Radius r / R', 'distance L (m)': 'Abstand L (m)', 'I(0) / I₀': 'I(0) / I₀', 'I / I₀': 'I / I₀',
    'Poisson spot': 'Poisson-Fleck', 'schematic, with obliquity': 'schematisch, mit Neigungsfaktor', 'too many zones to draw': 'zu viele Zonen zum Zeichnen',
    /* formulas / stats */
    'Huygens–Fresnel': 'Huygens-Fresnel', 'maxima at': 'Maxima bei',
    'drag P behind the barrier · drag the screen · wheel: zoom': 'P hinter der Blende ziehen · Schirm ziehen · Rad: Zoom',
    'drag in the graph: read off I(θ) · wheel: zoom': 'im Graphen ziehen: I(θ) ablesen · Rad: Zoom',
    'drag the aperture to rotate it · wheel on the pattern: zoom': 'Blende ziehen zum Drehen · Rad auf dem Muster: Zoom',
    'drag in the image or the dip graph to change the separation': 'im Bild oder im Senken-Graphen ziehen, um den Abstand zu ändern',
    'drag the zone picture to change R · drag the L graph to move the screen': 'Zonenbild ziehen ändert R · L-Graph ziehen verschiebt den Schirm',
    'resolving power': 'Auflösungsvermögen',
    /* readout */
    'Fresnel number N_F': 'Fresnel-Zahl N_F', 'probe angle θ': 'Winkel θ des Messpunkts', 'verdict': 'Befund', 'first zero sinθ = λ/b': 'erste Nullstelle sinθ = λ/b',
    'highest order m_max = a/λ': 'höchste Ordnung m_max = a/λ', 'missing orders': 'fehlende Ordnungen', 'none': 'keine',
    'first dark ring sinθ = 1.22 λ/D': 'erster dunkler Ring sinθ = 1,22 λ/D', 'resolving power mN': 'Auflösungsvermögen mN', 'needed λ/Δλ': 'nötig λ/Δλ',
    'fringe period λ/a': 'Streifenperiode λ/a', 'central peak width': 'Breite des Hauptmaximums',
    'pattern scale λ/D': 'Musterskala λ/D', 'first zero': 'erste Nullstelle', 'transmitted area': 'durchgelassene Fläche',
    'separation': 'Abstand', 'dip I_min/I_max': 'Senke I_min/I_max', 'Sparrow separation': 'Sparrow-Abstand',
    'on-axis I(0)/I₀ numeric': 'I(0)/I₀ auf der Achse, numerisch', 'closed form 4 sin²(πN_F/2)': 'geschlossene Form 4 sin²(πN_F/2)',
    'radius of zone 1': 'Radius der 1. Zone', 'Fraunhofer distance R²/λ': 'Fraunhofer-Abstand R²/λ',
    /* explain */
    '<b>Huygens–Fresnel.</b> Every point of each opening is the source of a cylindrical wavelet e^(ikr)/√r (2-D). The picture behind the barrier is nothing but their sum; nothing else is put in. Where the wavelets from the two slits arrive with a path difference Δs = mλ they reinforce, at Δs = (m + ½)λ they cancel.':
      '<b>Huygens-Fresnel.</b> Jeder Punkt jeder Öffnung ist Quelle einer Zylinderwelle e^(ikr)/√r (2-D). Das Bild hinter der Blende ist nichts als deren Summe; sonst steckt nichts drin. Wo die Elementarwellen der beiden Spalte mit Gangunterschied Δs = mλ ankommen, verstärken sie sich, bei Δs = (m + ½)λ löschen sie sich aus.',
    '<b>Phasors.</b> Each wavelet arrives at P as a little arrow with phase k₀r. A single slit gives a chain of tiny arrows that bends into an arc; when the edge path difference is mλ the arc closes into m full circles and the sum is zero.':
      '<b>Zeiger.</b> Jede Elementarwelle kommt bei P als kleiner Pfeil mit Phase k₀r an. Ein Einzelspalt ergibt eine Kette winziger Pfeile, die sich zu einem Bogen krümmt; ist der Gangunterschied der Ränder mλ, schließt sich der Bogen zu m vollen Kreisen und die Summe ist null.',
    '<b>Grating.</b> N phasors of equal length with a constant angle δ = 2πΔs/λ between neighbours. They all point the same way when Δs = mλ (principal maximum, I ∝ N²) and close into a regular polygon whenever Nδ is a multiple of 2π: N − 1 zeros and N − 2 secondary maxima between two principal maxima.':
      '<b>Gitter.</b> N gleich lange Zeiger mit konstantem Winkel δ = 2πΔs/λ zwischen Nachbarn. Alle zeigen in dieselbe Richtung bei Δs = mλ (Hauptmaximum, I ∝ N²) und schließen sich zu einem regelmäßigen Polygon, wann immer Nδ ein Vielfaches von 2π ist: N − 1 Nullstellen und N − 2 Nebenmaxima zwischen zwei Hauptmaxima.',
    '<b>Edge diffraction.</b> There is no aperture width here: the wavelets of the open half-plane add up along a Cornu spiral. In the shadow the intensity falls off smoothly; on the lit side it overshoots to 1.37 I₀ and oscillates around I₀.':
      '<b>Beugung an der Kante.</b> Hier gibt es keine Spaltbreite: Die Elementarwellen der offenen Halbebene addieren sich entlang einer Cornu-Spirale. Im Schatten fällt die Intensität glatt ab; auf der beleuchteten Seite schießt sie bis 1,37 I₀ über und schwingt um I₀.',
    '<b>Near field.</b> The screen is close: N_F = (D/2)²/(λL) is not small, so the Huygens sum (solid) differs from the Fraunhofer curve (dashed). Drag the screen further away or shrink the aperture to reach the far field.':
      '<b>Nahfeld.</b> Der Schirm ist nah: N_F = (D/2)²/(λL) ist nicht klein, daher weicht die Huygens-Summe (durchgezogen) von der Fraunhofer-Kurve (gestrichelt) ab. Ziehe den Schirm weiter weg oder verkleinere die Öffnung, um ins Fernfeld zu kommen.',
    '<b>Single slit.</b> Pair every wavelet of the upper half with one of the lower half, b/2 below it: when b·sinθ = λ each pair differs by λ/2 and cancels. Hence the zeros at b·sinθ = mλ and a central maximum twice as wide as the others.':
      '<b>Einzelspalt.</b> Paare jede Elementarwelle der oberen Hälfte mit einer der unteren, b/2 tiefer: Bei b·sinθ = λ unterscheidet sich jedes Paar um λ/2 und löscht sich aus. Daher die Nullstellen bei b·sinθ = mλ und ein Hauptmaximum, doppelt so breit wie die anderen.',
    '<b>Double slit.</b> The amplitude is the product of an interference term cos(ua/2) and the diffraction term sin(bu/2)/(bu/2) (Gross 5.5.3). The fringes sit at a·sinθ = mλ; the single-slit envelope decides how bright they are, and kills an order where its zero falls on a fringe.':
      '<b>Doppelspalt.</b> Die Amplitude ist das Produkt eines Interferenzterms cos(ua/2) und des Beugungsterms sin(bu/2)/(bu/2) (Gross 5.5.3). Die Streifen liegen bei a·sinθ = mλ; die Einhüllende des Einzelspalts bestimmt ihre Helligkeit und löscht eine Ordnung, wo ihre Nullstelle auf einen Streifen fällt.',
    '<b>Grating.</b> With N slits the principal maxima stay at a·sinθ = mλ but get N times sharper and N² times brighter; in between lie N − 1 zeros and N − 2 weak secondary maxima. Resolving power λ/Δλ = mN: two lines are separated when the maximum of one falls on the first zero of the other.':
      '<b>Gitter.</b> Bei N Spalten bleiben die Hauptmaxima bei a·sinθ = mλ, werden aber N-mal schärfer und N²-mal heller; dazwischen liegen N − 1 Nullstellen und N − 2 schwache Nebenmaxima. Auflösungsvermögen λ/Δλ = mN: Zwei Linien sind getrennt, wenn das Maximum der einen auf die erste Nullstelle der anderen fällt.',
    '<b>Circular hole.</b> In polar coordinates the Fourier transform of a disc is a Bessel function: I = I₀(2J₁(x)/x)², x = k₀R sinθ. The first zero x = 3.83 gives sinθ = 1.22 λ/D: the size of the Airy disc limits every telescope and microscope.':
      '<b>Kreisloch.</b> In Polarkoordinaten ist die Fourier-Transformierte einer Scheibe eine Bessel-Funktion: I = I₀(2J₁(x)/x)², x = k₀R sinθ. Die erste Nullstelle x = 3,83 ergibt sinθ = 1,22 λ/D: Die Größe des Airy-Scheibchens begrenzt jedes Teleskop und Mikroskop.',
    '<b>Resolving power.</b> The order m shifts by Δ(sinθ) = mΔλ/a, the peaks have a half-width λ/(Na). Both lines separate when mΔλ/a ≥ λ/(Na), i.e. λ/Δλ ≤ mN.':
      '<b>Auflösungsvermögen.</b> Die Ordnung m verschiebt sich um Δ(sinθ) = mΔλ/a, die Spitzen haben die Halbwertsbreite λ/(Na). Beide Linien trennen sich für mΔλ/a ≥ λ/(Na), also λ/Δλ ≤ mN.',
    '<b>White light.</b> Every wavelength makes its own pattern scaled with λ. At the centre all colours coincide (white); elsewhere they separate, so a grating sorts light by colour, the basis of the grating spectrometer.':
      '<b>Weißes Licht.</b> Jede Wellenlänge erzeugt ihr eigenes, mit λ skaliertes Muster. In der Mitte fallen alle Farben zusammen (weiß); sonst trennen sie sich: Ein Gitter sortiert Licht nach Farben, die Grundlage des Gitterspektrometers.',
    '<b>Photon by photon.</b> Each detection is a single random event drawn from |ψ|² ∝ I(θ). After a few photons you see noise; after thousands the interference pattern. The wave decides where a photon may land, never where it will land.':
      '<b>Photon für Photon.</b> Jeder Nachweis ist ein einzelnes Zufallsereignis, gezogen aus |ψ|² ∝ I(θ). Nach wenigen Photonen sieht man Rauschen, nach Tausenden das Interferenzmuster. Die Welle entscheidet, wo ein Photon landen darf, nie, wo es landen wird.',
    '<b>Fraunhofer = Fourier.</b> In the far field the amplitude in the direction (u, v) = k₀(sinθx, sinθy) is the 2-D Fourier transform of the aperture. Small apertures give large patterns, edges throw streaks perpendicular to themselves, and periodic structures give sharp spots.':
      '<b>Fraunhofer = Fourier.</b> Im Fernfeld ist die Amplitude in Richtung (u, v) = k₀(sinθx, sinθy) die 2-D-Fourier-Transformierte der Blende. Kleine Blenden ergeben große Muster, Kanten werfen Strahlen senkrecht zu sich, periodische Strukturen ergeben scharfe Punkte.',
    '<b>Babinet.</b> Hole and complementary disc together let the whole beam through: U_hole + U_disc = U_free. In the far field U_free is concentrated in the central spot, so everywhere else U_disc = −U_hole and the intensities are equal (Gross §5.4.8).':
      '<b>Babinet.</b> Loch und komplementäre Scheibe zusammen lassen den ganzen Strahl durch: U_Loch + U_Scheibe = U_frei. Im Fernfeld steckt U_frei nur im zentralen Fleck, überall sonst gilt U_Scheibe = −U_Loch, und die Intensitäten sind gleich (Gross §5.4.8).',
    '<b>Rayleigh criterion.</b> Two incoherent sources add in INTENSITY. They count as resolved when the maximum of one Airy pattern falls on the first dark ring of the other: δθ_min = 1.22 λ/D. The profile then dips to 73.5 % between the peaks.':
      '<b>Rayleigh-Kriterium.</b> Zwei inkohärente Quellen addieren sich in der INTENSITÄT. Sie gelten als aufgelöst, wenn das Maximum des einen Airy-Musters auf den ersten dunklen Ring des anderen fällt: δθ_min = 1,22 λ/D. Das Profil sinkt dann zwischen den Spitzen auf 73,5 %.',
    '<b>Below Rayleigh.</b> A shallow dip is still there; with a good detector (Sparrow criterion, 0.95 λ/D) two sources can still be told apart, but by eye they merge.':
      '<b>Unter Rayleigh.</b> Eine flache Senke ist noch da; mit einem guten Detektor (Sparrow-Kriterium, 0,95 λ/D) lassen sich die Quellen noch trennen, fürs Auge verschmelzen sie.',
    '<b>Unresolved.</b> The two Airy discs overlap into one elongated blob with no dip. A bigger aperture D (or a shorter λ) shrinks the discs: that is why telescopes are large and microscopes use blue light or electrons.':
      '<b>Nicht aufgelöst.</b> Die beiden Airy-Scheibchen verschmelzen zu einem länglichen Fleck ohne Senke. Eine größere Öffnung D (oder kürzeres λ) verkleinert die Scheibchen: Darum sind Teleskope groß und Mikroskope nutzen blaues Licht oder Elektronen.',
    '<b>Fresnel zones.</b> Seen from the axis point, the aperture splits into rings whose distances to P grow in steps of λ/2: R_m = √(mλL). Neighbouring zones contribute with opposite sign. An odd number of open zones gives a bright centre, an even number a dark one: I(0) = 4I₀ sin²(πN_F/2).':
      '<b>Fresnel-Zonen.</b> Vom Achsenpunkt aus gesehen zerfällt die Blende in Ringe, deren Abstände zu P in Schritten von λ/2 wachsen: R_m = √(mλL). Benachbarte Zonen tragen mit entgegengesetztem Vorzeichen bei. Eine ungerade Zahl offener Zonen ergibt eine helle Mitte, eine gerade eine dunkle: I(0) = 4I₀ sin²(πN_F/2).',
    '<b>Poisson–Arago spot.</b> The disc blocks the first N_F zones; all remaining zones add up on the axis exactly like the unobstructed wave minus the blocked part, and the result has |U|² = I₀: a bright spot in the middle of the shadow, at every distance.':
      '<b>Poisson-Arago-Fleck.</b> Die Scheibe blockiert die ersten N_F Zonen; alle übrigen addieren sich auf der Achse genau wie die ungestörte Welle minus dem blockierten Teil, und das Ergebnis hat |U|² = I₀: ein heller Fleck mitten im Schatten, in jedem Abstand.',
    '<b>Fraunhofer limit.</b> For N_F ≪ 1 the hole is smaller than the first zone: all wavelets arrive almost in phase, the pattern is the Airy disc and only its size (∝ L) changes with distance.':
      '<b>Fraunhofer-Grenzfall.</b> Für N_F ≪ 1 ist das Loch kleiner als die erste Zone: Alle Elementarwellen kommen fast in Phase an, das Muster ist das Airy-Scheibchen, und mit dem Abstand ändert sich nur seine Größe (∝ L).',
    'drag&nbsp;·&nbsp;probe / screen / aperture&nbsp;&nbsp;|&nbsp;&nbsp;wheel&nbsp;·&nbsp;zoom&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;play':
      'ziehen&nbsp;·&nbsp;Messpunkt / Schirm / Blende&nbsp;&nbsp;|&nbsp;&nbsp;Rad&nbsp;·&nbsp;Zoom&nbsp;&nbsp;|&nbsp;&nbsp;Leertaste&nbsp;·&nbsp;abspielen'
  });

  /* ---- state -------------------------------------------------------------- */
  var S = {
    view: 'tank', lam: 532,
    play: { tank: true, fraun: false, aper: false, rayl: false, fres: false },
    /* ripple tank (lengths in µm) */
    tAp: 'double', tb: 0.45, ta: 2.0, tN: 6, tL: 11, tShow: 'field', tOblq: true, tPhasor: true, tFraun: true, tZoom: 1, t: 0,
    probe: { x: null, y: null },
    /* Fraunhofer (µm) */
    fAp: 'double', fb: 4, fa: 12, fN: 5, fD: 10, fLight: 'mono', fm: 1, fAxis: 'sin', fExpo: 1, fEnv: true, fZoom: 1, fCur: null,
    photons: false, pRate: 4,
    /* 2-D apertures (µm) */
    aShape: 'circle', aD: 8, aRot: 0, aBab: false, aLog: true, aDec: 4, aZoom: 1, aPh: 0,
    /* Rayleigh */
    rSep: 1, rRatio: 1, rPh: 0,
    /* Fresnel zones (R in mm, L in m) */
    zObs: 'aperture', zR: 1, zL: 1.88, zZones: true, zPh: 0
  };
  state.df = S;

  /* ---- small helpers ------------------------------------------------------ */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function fx(v, d) { return (+v).toFixed(d == null ? 2 : d); }
  function inRect(r, x, y) { return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function film(I, e) { return 1 - Math.exp(-3 * e * I); }               /* photographic film response */
  function rgb255(l) { var c = O.lambdaRGB(l); return [c[0] * 255, c[1] * 255, c[2] * 255]; }
  function sinc(x) { return Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x; }
  var PHOTO_BG = [5, 7, 11];
  function lamUm() { return S.lam / 1000; }

  /* =========================================================================
     MATH (pure; also used by the self-tests)
     ========================================================================= */
  /* N-slit array factor [sin(Nγ)/(N sinγ)]², γ = πa sinθ/λ */
  function arrayFactor(g, N) {
    var sg = Math.sin(g);
    if (Math.abs(sg) < 1e-9) return 1;
    var v = Math.sin(N * g) / (N * sg);
    return v * v;
  }
  /* Fraunhofer I/I₀ at sinθ = s (lengths and λ in µm) */
  function fraunI(kind, s, b, a, N, D, lam) {
    if (kind === 'circle') return O.airy(PI * D * s / lam);
    var e = sinc(PI * b * s / lam); e *= e;
    if (kind === 'single') return e;
    if (kind === 'double') { var c = Math.cos(PI * a * s / lam); return e * c * c; }
    return e * arrayFactor(PI * a * s / lam, N);
  }
  /* Fresnel integrals C(w), S(w) (Simpson) */
  function fresnelCS(w) {
    var aw = Math.abs(w), n = 2 * Math.ceil(8 + 6 * aw * aw + 10 * aw), h = aw / n, c = 0, s = 0, i;
    if (aw < 1e-12) return [0, 0];
    for (i = 0; i <= n; i++) {
      var t = i * h, ph = PI * t * t / 2, wt = (i === 0 || i === n) ? 1 : (i % 2 ? 4 : 2);
      c += wt * Math.cos(ph); s += wt * Math.sin(ph);
    }
    c *= h / 3; s *= h / 3;
    return w < 0 ? [-c, -s] : [c, s];
  }
  /* straight edge (open for y > 0): I/I₀ at w = y·√(2/(λL)) */
  function edgeI(w) { var cs = fresnelCS(w); return 0.5 * ((cs[0] + 0.5) * (cs[0] + 0.5) + (cs[1] + 0.5) * (cs[1] + 0.5)); }

  /* Fresnel–Kirchhoff field of a circular hole (radius R) on a screen at
     distance L, plane-wave illumination, normalised to the free wave:
       U(ρ) = −2πi N_F e^{iπN_F ρ²} ∫₀¹ J₀(2πN_F ρ u) e^{iπN_F u²} u du,   ρ = r/R
     (Hankel transform; Gross 5.3.4 generalised off axis). The disc is 1 − U. */
  function fresnelHole(NF, rho) {
    var A = PI * NF, B = TAU * NF * rho;
    var M = 2 * Math.ceil((64 + 20 * NF * (1 + rho)) / 2);
    if (M > 12000) M = 12000;
    var h = 1 / M, re = 0, im = 0, j;
    for (j = 1; j <= M; j++) {
      var u = j * h, wt = j === M ? 1 : (j % 2 ? 4 : 2);
      var f = wt * O.besselJ0(B * u) * u, ph = A * u * u;
      re += f * Math.cos(ph); im += f * Math.sin(ph);
    }
    re *= h / 3; im *= h / 3;
    var p = A * rho * rho, c = Math.cos(p), s = Math.sin(p);
    var pr = c * re - s * im, pi = c * im + s * re;
    return [TAU * NF * pi, -TAU * NF * pr];                 /* (−i)·2πN_F·(pr + i·pi) */
  }
  /* Rayleigh: two Airy patterns (u = θ in units of λ/D); separation in units of 1.22 λ/D */
  function airyU(u) { return O.airy(PI * u); }
  function twoAiry(u, sep, ratio) { var h = 0.61 * sep; return airyU(u + h) + ratio * airyU(u - h); }
  /* dip between the two peaks along the line through both centres: I_min / min(I_max) (1 = no dip) */
  function dipOf(sep, ratio) {
    var h = 0.61 * sep, lo = -h - 0.25, hi = h + 0.25, n = 500, i, v = [], maxima = [];
    for (i = 0; i <= n; i++) v.push(twoAiry(lo + (hi - lo) * i / n, sep, ratio));
    var gmax = 0; for (i = 0; i <= n; i++) if (v[i] > gmax) gmax = v[i];
    for (i = 1; i < n; i++) if (v[i] >= v[i - 1] && v[i] > v[i + 1] && v[i] > 0.2 * gmax * Math.min(1, ratio)) maxima.push(i);
    if (maxima.length < 2) return { dip: 1, two: false };
    var a = maxima[0], b = maxima[maxima.length - 1], mn = Infinity;
    for (i = a; i <= b; i++) if (v[i] < mn) mn = v[i];
    return { dip: mn / Math.min(v[a], v[b]), two: true };
  }
  /* Sparrow separation (units of 1.22 λ/D): the dip just appears */
  var sparrowCache = {};
  function sparrowSep(ratio) {
    var key = ratio.toFixed(3);
    if (sparrowCache[key]) return sparrowCache[key];
    var a = 0.4, b = 1.3, i;
    for (i = 0; i < 40; i++) { var m = 0.5 * (a + b); if (dipOf(m, ratio).two) b = m; else a = m; }
    sparrowCache[key] = 0.5 * (a + b);
    return sparrowCache[key];
  }

  /* ---- 2-D apertures on a 256² grid, pixel = 0.25 µm --------------------- */
  var NG = 256, DXA = 0.25, BEAM_R = 20;
  /* transmission of the shape at (x, y) µm in the shape's own frame */
  function shapeIn(shape, x, y, D) {
    var R = D / 2, r, i;
    switch (shape) {
      case 'circle': return x * x + y * y <= R * R;
      case 'square': return Math.abs(x) <= R && Math.abs(y) <= R;
      case 'rect': return Math.abs(x) <= R && Math.abs(y) <= R / 2;
      case 'slit': return Math.abs(x) <= D / 10 && Math.abs(y) <= R * 1.6;
      case 'holes': { var rh = 0.16 * D, dx1 = x - 0.36 * D, dx2 = x + 0.36 * D; return dx1 * dx1 + y * y <= rh * rh || dx2 * dx2 + y * y <= rh * rh; }
      case 'ring': r = x * x + y * y; return r <= R * R && r >= 0.72 * 0.72 * R * R;
      case 'triangle': {                                      /* equilateral, circumradius R, apex up */
        for (i = 0; i < 3; i++) { var an = PI / 2 + i * TAU / 3 + PI; if (x * Math.cos(an) + y * Math.sin(an) > R / 2) return false; }
        return true;
      }
      case 'hexagon': {
        for (i = 0; i < 6; i++) { var a6 = i * PI / 3 + PI / 6; if (x * Math.cos(a6) + y * Math.sin(a6) > R * 0.866) return false; }
        return true;
      }
      case 'grid': {
        var p = D / 4, gx = x / p + 2, gy = y / p + 2;
        if (gx < 0 || gx > 4 || gy < 0 || gy > 4) return false;
        var fxp = (gx - Math.floor(gx) - 0.5) * p, fyp = (gy - Math.floor(gy) - 0.5) * p, rh2 = 0.17 * p;
        return fxp * fxp + fyp * fyp <= rh2 * rh2;
      }
    }
    return false;
  }
  /* aperture × beam on the grid (2×2 supersampled); comp: complementary screen */
  function buildAperture(shape, D, rotDeg, comp, uniform) {
    var a = new Float64Array(NG * NG), ca = Math.cos(rotDeg * PI / 180), sa = Math.sin(rotDeg * PI / 180), i, j, q;
    var off = [-0.25, 0.25], lim = 0.85 * D + 0.5;              /* no shape reaches beyond this radius (slit corner: 0.81 D) */
    for (j = 0; j < NG; j++) for (i = 0; i < NG; i++) {
      var x0 = (i - NG / 2) * DXA, y0 = (NG / 2 - j) * DXA, cov = 0, r = Math.sqrt(x0 * x0 + y0 * y0);
      if (r > lim && !comp) continue;                             /* outside every shape: stays 0 */
      if (r <= lim) for (q = 0; q < 4; q++) {
        var x = x0 + off[q & 1] * DXA, y = y0 + off[q >> 1] * DXA;
        if (shapeIn(shape, ca * x + sa * y, -sa * x + ca * y, D)) cov += 0.25;
      }
      var B = uniform ? 1 : Math.exp(-Math.pow(r / BEAM_R, 4));
      a[j * NG + i] = B * (comp ? 1 - cov : cov);
    }
    return a;
  }
  /* |FT|² with the zero frequency at the centre */
  function farField(ap) {
    var re = new Float64Array(ap), im = new Float64Array(NG * NG), I = new Float64Array(NG * NG), k;
    O.fft2(re, im, NG);
    for (k = 0; k < I.length; k++) I[k] = re[k] * re[k] + im[k] * im[k];
    O.fftshift(I, NG);
    return I;
  }

  /* =========================================================================
     LAYOUT
     ========================================================================= */
  var TOP = 64, BOT = 48, LAY = null;
  function layout() {
    TOP = Math.min(OV.topInset(64), 130);       /* the formula box wraps to two lines in some views */
    var W = OV.W, H = OV.H, ah = H - TOP - BOT, wide = W >= 760, L = { W: W, H: H, wide: wide }, w2, h1;
    if (S.view === 'tank') {
      var pw = Math.round(clamp(W * 0.22, 150, 250));
      L.sc = { x: 14, y: TOP, w: W - 28 - pw - 10, h: ah };
      L.pr = { x: L.sc.x + L.sc.w + 10, y: TOP, w: pw, h: ah };
      L.ppu = (L.sc.h / 14) * S.tZoom;
      L.bx = L.sc.x + Math.round(L.sc.w * 0.2);
      L.cy = L.sc.y + L.sc.h / 2;
      L.xmax = (L.sc.x + L.sc.w - L.bx) / L.ppu;
      L.ymax = (L.sc.h / 2) / L.ppu;
    } else if (S.view === 'fraun') {
      var zH = S.fLight === 'doublet' && S.fAp === 'grating' ? Math.round(clamp(ah * 0.3, 140, 230)) : 0;
      var phH = Math.round(clamp(ah * 0.19, 84, 130));
      L.pl = { x: 14, y: TOP, w: W - 28, h: ah - phH - 10 - (zH ? zH + 10 : 0) };
      L.ph = { x: 14, y: L.pl.y + L.pl.h + 10, w: W - 28, h: phH };
      if (zH) L.zm = { x: 14, y: L.ph.y + phH + 10, w: W - 28, h: zH };
      L.px0 = L.pl.x + 50; L.px1 = L.pl.x + L.pl.w - 14;
    } else if (S.view === 'aper') {
      var cutH = clamp(ah * 0.3, 110, 220);
      var q = Math.floor(Math.min((W - 28 - 12) / 2, ah - cutH - 12));
      var gx = Math.round((W - (2 * q + 12)) / 2);
      L.ap = { x: gx, y: TOP, w: q, h: q }; L.pat = { x: gx + q + 12, y: TOP, w: q, h: q };
      L.cut = { x: 14, y: TOP + q + 12, w: W - 28, h: ah - q - 12 };
    } else if (S.view === 'rayl') {
      if (wide) {
        var qq = Math.floor(Math.min(ah, (W - 28 - 12) * 0.5));
        L.img = { x: 14, y: TOP, w: qq, h: qq };
        w2 = W - 28 - qq - 12; h1 = Math.round((ah - 12) * 0.55);
        L.prof = { x: 14 + qq + 12, y: TOP, w: w2, h: h1 };
        L.dip = { x: 14 + qq + 12, y: TOP + h1 + 12, w: w2, h: ah - h1 - 12 };
      } else {
        var q2 = Math.floor(Math.min(W - 28, ah * 0.5));
        L.img = { x: 14, y: TOP, w: q2, h: q2 };
        var rest = ah - q2 - 12, half = Math.floor((W - 28 - 12) / 2);
        L.prof = { x: 14, y: TOP + q2 + 12, w: half, h: rest };
        L.dip = { x: 14 + half + 12, y: TOP + q2 + 12, w: half, h: rest };
      }
    } else {
      w2 = Math.floor((W - 28 - 12) / 2); h1 = Math.round((ah - 12) * 0.57);
      L.zn = { x: 14, y: TOP, w: w2, h: h1 };
      L.scr = { x: 14 + w2 + 12, y: TOP, w: W - 28 - w2 - 12, h: h1 };
      L.rp = { x: 14, y: TOP + h1 + 12, w: w2, h: ah - h1 - 12 };
      L.lp = { x: 14 + w2 + 12, y: TOP + h1 + 12, w: W - 28 - w2 - 12, h: ah - h1 - 12 };
    }
    LAY = L;
    return L;
  }

  /* =========================================================================
     VIEW 1: RIPPLE TANK
     ========================================================================= */
  function effA() { return Math.max(S.ta, S.tb + 0.1); }
  function tankN() { return S.tAp === 'double' ? 2 : S.tAp === 'grating' ? S.tN : 1; }
  function screenL() { return clamp(S.tL, 0.6, LAY.xmax - 0.12); }
  function tankToPx(x, y) { return [LAY.bx + x * LAY.ppu, LAY.cy - y * LAY.ppu]; }
  function tankToW(px, py) { return [(px - LAY.bx) / LAY.ppu, (LAY.cy - py) / LAY.ppu]; }
  /* openings [y0, y1] (µm), bottom to top */
  function tankApertures() {
    var b = S.tb, a = effA(), N = tankN(), list = [], i;
    if (S.tAp === 'single') list.push([-b / 2, b / 2]);
    else if (S.tAp === 'edge') list.push([0, LAY.ymax + 8]);
    else for (i = 0; i < N; i++) { var yc = (i - (N - 1) / 2) * a; list.push([yc - b / 2, yc + b / 2]); }
    return list;
  }
  /* secondary sources: midpoints of sub-intervals, weight = length */
  var SRC = null, srcKey = '';
  function tankSources() {
    var lamU = lamUm(), key = [S.tAp, S.tb, S.ta, S.tN, S.lam, LAY.ymax.toFixed(3)].join('|');
    if (SRC && key === srcKey) return SRC;
    srcKey = key;
    var aps = tankApertures(), ys = [], ws = [], gs = [], i, j, total = 0;
    for (i = 0; i < aps.length; i++) total += aps[i][1] - aps[i][0];
    var d = Math.min(lamU / 3, Math.max(lamU / (S.tAp === 'edge' ? 6 : 8), total / 260));
    for (i = 0; i < aps.length; i++) {
      var y0 = aps[i][0], y1 = aps[i][1], m = Math.max(1, Math.ceil((y1 - y0) / d)), h = (y1 - y0) / m;
      for (j = 0; j < m; j++) {
        var y = y0 + (j + 0.5) * h, wt = h;
        if (S.tAp === 'edge') { var tail = y1 - y; if (tail < 4) { var sw = Math.sin(PI / 2 * tail / 4); wt *= sw * sw; } }
        ys.push(y); ws.push(wt); gs.push(i);
      }
    }
    SRC = { y: new Float64Array(ys), w: new Float64Array(ws), g: gs, n: ys.length, aps: aps };
    return SRC;
  }
  /* 2-D Kirchhoff kernel e^{i(kr − π/4)}/√(λr), tabulated in r */
  var TBL = null;
  function kernelTable(lamU, rmax) {
    var key = lamU + '|' + rmax.toFixed(1);
    if (TBL && TBL.key === key) return TBL;
    var h = lamU / 48, n = Math.ceil(rmax / h) + 4, tr = new Float64Array(n), ti = new Float64Array(n), k = TAU / lamU, rmin = lamU / 4, i;
    for (i = 0; i < n; i++) {
      var r = i * h, a = 1 / Math.sqrt(lamU * Math.max(r, rmin)), ph = k * r - PI / 4;
      tr[i] = a * Math.cos(ph); ti[i] = a * Math.sin(ph);
    }
    TBL = { key: key, tr: tr, ti: ti, inv: 1 / h, n: n };
    return TBL;
  }
  /* complex amplitude on the tank raster (cached on everything but time) */
  var TF = null, tfKey = '';
  function computeTank() {
    var sc = LAY.sc, lamU = lamUm(), src = tankSources(), sym = S.tAp !== 'edge', step;
    for (step = 3; step < 8; step++) { var cells = (sc.w / step) * (sc.h / step) * 0.8 * (sym ? 0.5 : 1); if (cells * src.n < 3e6) break; }
    var nx = Math.max(30, Math.round(sc.w / step)), ny = Math.max(30, Math.round(sc.h / step));
    var key = [srcKey, S.tOblq, nx, ny, LAY.ppu.toFixed(4), sc.w, sc.h, LAY.bx].join('|');
    if (TF && key === tfKey) return TF;
    tfKey = key;
    var re = new Float32Array(nx * ny), im = new Float32Array(nx * ny), xs = new Float64Array(nx), ysA = new Float64Array(ny), i, j, q;
    for (i = 0; i < nx; i++) xs[i] = (sc.x + (i + 0.5) * sc.w / nx - LAY.bx) / LAY.ppu;
    for (j = 0; j < ny; j++) ysA[j] = (LAY.cy - (sc.y + (j + 0.5) * sc.h / ny)) / LAY.ppu;
    var rmax = Math.sqrt(Math.pow(LAY.xmax + 1, 2) + Math.pow(2 * LAY.ymax + 10, 2));
    var tb = kernelTable(lamU, rmax), TR = tb.tr, TI = tb.ti, inv = tb.inv, nmax = tb.n - 2;
    var k = TAU / lamU, SY = src.y, SW = src.w, ns = src.n, ob = S.tOblq;
    var jEnd = sym ? Math.ceil(ny / 2) : ny, s2 = 0, cnt = 0, xRef = Math.max(1.5, 3 * lamU);
    for (j = 0; j < jEnd; j++) {
      var y = ysA[j], row = j * nx, mrow = (ny - 1 - j) * nx;
      for (i = 0; i < nx; i++) {
        var x = xs[i], sr, si;
        if (x < 0) { sr = Math.cos(k * x); si = Math.sin(k * x); }
        else {
          sr = 0; si = 0;
          for (q = 0; q < ns; q++) {
            var dy = y - SY[q], r = Math.sqrt(x * x + dy * dy), t = r * inv, i0 = t | 0;
            if (i0 > nmax) i0 = nmax;
            var f = t - i0, a0r = TR[i0], a0i = TI[i0];
            var w = ob ? SW[q] * (0.5 + 0.5 * x / (r + 1e-12)) : SW[q];
            sr += w * (a0r + f * (TR[i0 + 1] - a0r)); si += w * (a0i + f * (TI[i0 + 1] - a0i));
          }
          if (x > xRef) { s2 += sr * sr + si * si; cnt++; }
        }
        re[row + i] = sr; im[row + i] = si;
        if (sym) { re[mrow + i] = sr; im[mrow + i] = si; }
      }
    }
    var rms = Math.sqrt(s2 / Math.max(1, cnt));
    TF = { re: re, im: im, nx: nx, ny: ny, xs: xs, gain: clamp(0.62 / Math.max(rms, 1e-6), 0.6, 5) };
    return TF;
  }
  /* exact field at one point (µm) and the individual wavelet phasors */
  function tankAt(x, y, keep) {
    var src = tankSources(), lamU = lamUm(), k = TAU / lamU, sr = 0, si = 0, q, list = keep ? [] : null;
    for (q = 0; q < src.n; q++) {
      var dy = y - src.y[q], r = Math.sqrt(x * x + dy * dy), a = src.w[q] / Math.sqrt(lamU * Math.max(r, lamU / 4));
      if (S.tOblq) a *= 0.5 + 0.5 * x / (r + 1e-12);
      var ph = k * r - PI / 4, cr = a * Math.cos(ph), ci = a * Math.sin(ph);
      sr += cr; si += ci;
      if (list) list.push([cr, ci, src.g[q]]);
    }
    return { re: sr, im: si, I: sr * sr + si * si, list: list };
  }
  /* screen profile: Huygens sum vs Fraunhofer (or the Fresnel edge) */
  var SP = null, spKey = '';
  function screenProfile() {
    var sc = LAY.sc, Ls = screenL(), lamU = lamUm(), n = Math.max(60, Math.round(sc.h / 1.5));
    var key = [srcKey, S.tOblq, Ls.toFixed(4), n, LAY.ppu.toFixed(4)].join('|');
    tankSources();
    if (SP && key === spKey) return SP;
    spKey = key;
    var ys = new Float64Array(n), Ih = new Float64Array(n), If = new Float64Array(n), p, mh = 0, mf = 0, edge = S.tAp === 'edge';
    var b = S.tb, a = effA(), N = tankN(), kind = S.tAp === 'single' ? 'single' : S.tAp === 'double' ? 'double' : 'grating';
    for (p = 0; p < n; p++) {
      var y = (LAY.cy - (sc.y + (p + 0.5) * sc.h / n)) / LAY.ppu;
      ys[p] = y;
      Ih[p] = tankAt(Ls, y, false).I;
      if (edge) If[p] = edgeI(y * Math.sqrt(2 / (lamU * Ls)));
      else {
        var r = Math.sqrt(y * y + Ls * Ls), s = y / r, ct = Ls / r, geo = (Ls / r) * (S.tOblq ? Math.pow((1 + ct) / 2, 2) : 1);
        If[p] = fraunI(kind, s, b, a, N, 0, lamU) * geo;
      }
      if (Ih[p] > mh) mh = Ih[p];
      if (If[p] > mf) mf = If[p];
    }
    if (!edge) for (p = 0; p < n; p++) { Ih[p] /= mh || 1; If[p] /= mf || 1; }
    SP = { ys: ys, Ih: Ih, If: If, n: n, max: edge ? Math.max(1.45, mh) : 1, edge: edge };
    return SP;
  }
  function defaultProbeY(Ls) {
    var lamU = lamUm(), s;
    if (S.tAp === 'edge') return 0.8;
    s = S.tAp === 'single' ? lamU / S.tb : lamU / effA();
    if (s >= 0.95) return LAY.ymax * 0.4;
    var y0 = Math.min(Ls * Math.tan(Math.asin(s)), LAY.ymax * 0.85);
    /* snap to the nearest extremum of the actual Huygens profile (maximum; minimum for the single slit) */
    var SPp = screenProfile(), win = 0.3 * Ls * s, best = -1, p, wantMin = S.tAp === 'single';
    for (p = 1; p < SPp.n - 1; p++) {
      if (Math.abs(SPp.ys[p] - y0) > win) continue;
      var v = SPp.Ih[p], ext = wantMin ? (v <= SPp.Ih[p - 1] && v <= SPp.Ih[p + 1]) : (v >= SPp.Ih[p - 1] && v >= SPp.Ih[p + 1]);
      if (ext && (best < 0 || Math.abs(SPp.ys[p] - y0) < Math.abs(SPp.ys[best] - y0))) best = p;
    }
    return best >= 0 ? SPp.ys[best] : y0;
  }
  function probePoint() {
    var Ls = screenL();
    var x = S.probe.x == null ? Ls : clamp(S.probe.x, 0.15, Ls);
    var y = S.probe.y == null ? defaultProbeY(Ls) : S.probe.y;
    return [x, clamp(y, -LAY.ymax + 0.1, LAY.ymax - 0.1)];
  }
  /* path differences and the verdict at P */
  function probeVerdict(P) {
    var lamU = lamUm(), x = P[0], y = P[1], kind = S.tAp;
    function r(yy) { return Math.sqrt(x * x + (y - yy) * (y - yy)); }
    var out = { pairs: null, q: NaN, label: '', cls: 'mid', theta: Math.atan2(y, x) * 180 / PI };
    if (kind === 'edge') { out.label = T('edge: no simple path-difference rule, follow the Cornu spiral'); return out; }
    var b = S.tb, a = effA(), N = tankN();
    if (kind === 'single') {
      var ds = r(-b / 2) - r(b / 2), q = ds / lamU, aq = Math.abs(q), m = Math.round(aq);
      out.pairs = [b / 2, -b / 2]; out.q = q;
      if (aq < 0.3) { out.label = T('central maximum'); out.cls = 'max'; }
      else if (Math.abs(aq - m) < 0.08 && m >= 1) { out.label = T('minimum: the two halves cancel pairwise') + ' (m = ' + m + ')'; out.cls = 'min'; }
      else if (Math.abs(aq - (Math.floor(aq) + 0.43)) < 0.1 && aq > 1) { out.label = T('secondary maximum'); out.cls = 'max'; }
      else out.label = T('in between');
      return out;
    }
    /* the pair of neighbouring slits closest to the centre of the aperture */
    var iu = Math.floor(N / 2), yU = ((N - 1) / 2 - (iu - 1)) * a;
    if (N % 2) yU = a;
    var yTop = N === 2 ? a / 2 : yU, ds2 = r(yTop - a) - r(yTop), q2 = ds2 / lamU, fr = q2 - Math.round(q2), mm = Math.round(q2);
    out.pairs = [yTop, yTop - a]; out.q = q2;
    var envZero = (function () { var qb = q2 * b / a, mb = Math.round(qb); return mb !== 0 && Math.abs(qb - mb) < 0.06; })();
    if (kind === 'double') {
      if (Math.abs(fr) < 0.08) { out.label = envZero ? T('maximum, but the single-slit envelope is zero here: missing order') : T('maximum') + ' (m = ' + mm + ')'; out.cls = envZero ? 'min' : 'max'; }
      else if (Math.abs(fr) > 0.42) { out.label = T('minimum') + ' (Δs = (m + ½)λ)'; out.cls = 'min'; }
      else out.label = T('in between');
      return out;
    }
    var nq = N * q2, nfr = nq - Math.round(nq);
    if (Math.abs(fr) < 0.25 / N) { out.label = envZero ? T('maximum, but the single-slit envelope is zero here: missing order') : T('principal maximum') + ' (m = ' + mm + ')'; out.cls = envZero ? 'min' : 'max'; }
    else if (Math.abs(nfr) < 0.12) { out.label = T('zero: the phasors close into a polygon'); out.cls = 'min'; }
    else if (Math.abs(Math.abs(nfr) - 0.5) < 0.15) { out.label = T('secondary maximum'); out.cls = 'mid'; }
    else out.label = T('between maxima');
    return out;
  }

  function drawTank() {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc, F = computeTank(), lamU = lamUm(), Ls = screenL();
    var P = rgb255(S.lam), bg = c.bgRGB, Nn = c.light ? [60, 80, 135] : [38, 58, 108];
    var wt = TAU * S.t, cw = Math.cos(wt), sw = Math.sin(wt), showI = S.tShow === 'intensity';
    var re = F.re, im = F.im, nx = F.nx, xs = F.xs, gain = F.gain;
    var ramp = new Float64Array(nx), i;
    for (i = 0; i < nx; i++) ramp[i] = xs[i] < 0 ? 1 : 1 + (gain - 1) * Math.min(1, xs[i] / (2 * lamU));
    OV.raster(nx, F.ny, function (i, j, out) {
      var k = j * nx + i, g = ramp[i], v;
      if (showI) {
        v = (re[k] * re[k] + im[k] * im[k]) * g * g * 0.5;
        v = v > 1 ? 1 : Math.pow(v, 0.7);
        out[0] = bg[0] + v * (P[0] - bg[0]); out[1] = bg[1] + v * (P[1] - bg[1]); out[2] = bg[2] + v * (P[2] - bg[2]);
      } else {
        v = (re[k] * cw + im[k] * sw) * g;
        if (v > 1) v = 1; else if (v < -1) v = -1;
        if (v >= 0) { out[0] = bg[0] + v * (P[0] - bg[0]); out[1] = bg[1] + v * (P[1] - bg[1]); out[2] = bg[2] + v * (P[2] - bg[2]); }
        else { v = -v * 0.8; out[0] = bg[0] + v * (Nn[0] - bg[0]); out[1] = bg[1] + v * (Nn[1] - bg[1]); out[2] = bg[2] + v * (Nn[2] - bg[2]); }
      }
    }, sc.x, sc.y, sc.w, sc.h, true);
    ctx.save(); ctx.beginPath(); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip();
    /* beyond the screen: dark */
    var sx = tankToPx(Ls, 0)[0];
    ctx.fillStyle = c.panel; ctx.fillRect(sx, sc.y, sc.x + sc.w - sx, sc.h);
    /* barrier with its openings */
    var aps = tankApertures(), wallC = c.light ? '#4a5263' : '#9aa4b8', y0px = sc.y + sc.h, k2;
    ctx.fillStyle = wallC;
    var edges = [];
    for (k2 = 0; k2 < aps.length; k2++) edges.push([tankToPx(0, aps[k2][0])[1], tankToPx(0, aps[k2][1])[1]]);   /* [bottomPx, topPx] */
    var cur = y0px;
    for (k2 = 0; k2 < edges.length; k2++) { if (cur > edges[k2][0]) ctx.fillRect(LAY.bx - 3, edges[k2][0], 6, cur - edges[k2][0]); cur = edges[k2][1]; }
    if (cur > sc.y) ctx.fillRect(LAY.bx - 3, sc.y, 6, cur - sc.y);
    /* path-difference construction */
    var Pp = probePoint(), V = probeVerdict(Pp), pP = tankToPx(Pp[0], Pp[1]);
    drawProbeRays(Pp, pP, V);
    /* the screen: a strip coloured by the Huygens intensity */
    var SPp = screenProfile(), p;
    var stripW = 9;
    for (p = 0; p < SPp.n; p++) {
      var Iv = SPp.Ih[p] / (SPp.edge ? 1.4 : 1), vv = film(Iv, 1.2), yy = sc.y + p * sc.h / SPp.n;
      ctx.fillStyle = 'rgb(' + Math.round(PHOTO_BG[0] + vv * (P[0] - PHOTO_BG[0])) + ',' + Math.round(PHOTO_BG[1] + vv * (P[1] - PHOTO_BG[1])) + ',' + Math.round(PHOTO_BG[2] + vv * (P[2] - PHOTO_BG[2])) + ')';
      ctx.fillRect(sx, yy, stripW, sc.h / SPp.n + 0.6);
    }
    OV.line(sx, sc.y, sx, sc.y + sc.h, c.text, 1.2);
    ctx.restore();
    ctx.strokeStyle = c.line2; ctx.lineWidth = 1; ctx.strokeRect(sc.x + 0.5, sc.y + 0.5, sc.w - 1, sc.h - 1);
    /* handle for the screen */
    OV.pill('↔ ' + T('screen') + '  L = ' + fx(Ls, 1) + ' µm', Math.min(sx + 4, sc.x + sc.w - 4), sc.y + 16, c.text, 11.5, sx > sc.x + sc.w - 150 ? 'right' : 'left');
    OV.pill(T('plane wave') + '  λ = ' + S.lam + ' nm', sc.x + 8, sc.y + 16, O.lambdaCss(S.lam), 11.5, 'left');
    OV.pill(T('barrier'), LAY.bx + 7, sc.y + sc.h - 16, c.muted, 11, 'left', 0.6);
    /* probe point + verdict */
    OV.dot(pP[0], pP[1], 6, c.warn, c.bg);
    OV.pill('P', pP[0] + 9, pP[1] - 11, c.warn, 12);
    var vcol = V.cls === 'max' ? c.good : V.cls === 'min' ? c.pink : c.text;
    var msg = isFinite(V.q) ? 'Δs = ' + fx(V.q, 2) + ' λ' + (sc.w > 560 ? '  ·  Δφ = ' + fx(2 * V.q, 2) + ' π' : '') + '  →  ' + V.label : V.label;
    OV.pill(msg, sc.x + sc.w / 2 + (LAY.bx - sc.x) / 2, sc.y + sc.h - 16, vcol, 12, 'center');
    if (S.tPhasor) drawPhasorInset(Pp);
    drawTankProfile(SPp, Pp);
  }
  /* rays from the openings to P, with the extra path Δs highlighted */
  function drawProbeRays(Pw, pP, V) {
    var c = OV.col(), ctx = OV.ctx, i, a = effA(), N = tankN();
    var pts = [];
    if (S.tAp === 'single') pts = [S.tb / 2, 0, -S.tb / 2];
    else if (S.tAp === 'edge') pts = [0];
    else for (i = 0; i < N; i++) pts.push((N - 1) / 2 * a - i * a);
    ctx.globalAlpha = 0.85;
    for (i = 0; i < pts.length; i++) {
      var s0 = tankToPx(0, pts[i]);
      var main = V.pairs && (Math.abs(pts[i] - V.pairs[0]) < 1e-9 || Math.abs(pts[i] - V.pairs[1]) < 1e-9);
      OV.line(s0[0], s0[1], pP[0], pP[1], main ? c.text : c.muted, main ? 1.5 : 1, main ? null : [3, 4]);
      OV.dot(s0[0], s0[1], 2.6, c.text);
    }
    ctx.globalAlpha = 1;
    if (!V.pairs) return;
    /* along the longer ray, mark the stretch that is longer than the other ray */
    var ya = V.pairs[0], yb = V.pairs[1], x = Pw[0], y = Pw[1];
    var ra = Math.hypot(x, y - ya), rb = Math.hypot(x, y - yb);
    var yl = rb > ra ? yb : ya, rs = Math.min(ra, rb), rl = Math.max(ra, rb), d = rl - rs;
    var ux = (0 - x) / rl, uy = (yl - y) / rl;                       /* from P toward the far opening */
    var q0 = tankToPx(x + ux * rs, y + uy * rs), q1 = tankToPx(0, yl);
    OV.line(q0[0], q0[1], q1[0], q1[1], c.warn, 4);
    /* the arc of radius r_short about P shows where the short ray "ends" */
    var near = tankToPx(0, rb > ra ? ya : yb);
    var a0 = Math.atan2(near[1] - pP[1], near[0] - pP[0]), a1 = Math.atan2(q0[1] - pP[1], q0[0] - pP[0]), da = a1 - a0;
    while (da > PI) da -= TAU;
    while (da < -PI) da += TAU;
    ctx.beginPath(); ctx.arc(pP[0], pP[1], rs * LAY.ppu, a0, a0 + da, da < 0);
    ctx.strokeStyle = c.warn; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
    if (d * LAY.ppu > 4) OV.pill('Δs', (q0[0] + q1[0]) / 2 - 8, (q0[1] + q1[1]) / 2 + (rb > ra ? 12 : -12), c.warn, 11, 'right');
  }
  /* phasor chain of all wavelets at P, rotating with e^{−iωt} */
  function drawPhasorInset(Pw) {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc, A = tankAt(Pw[0], Pw[1], true), L = A.list, i;
    var size = Math.round(clamp(Math.min(LAY.bx - sc.x - 14, sc.h * 0.34), 110, 190));
    var bx = sc.x + 8, by = sc.y + sc.h - size - 34;
    OV.card(bx, by, size, size, T('Phasors at P'));
    var wt = -TAU * S.t, cw = Math.cos(wt), sw = Math.sin(wt);
    var pts = [[0, 0]], x = 0, y = 0;
    for (i = 0; i < L.length; i++) {
      var r = L[i][0] * cw - L[i][1] * sw, im = L[i][0] * sw + L[i][1] * cw;
      x += r; y += im; pts.push([x, y]);
    }
    var minx = 0, maxx = 0, miny = 0, maxy = 0;
    for (i = 0; i < pts.length; i++) { minx = Math.min(minx, pts[i][0]); maxx = Math.max(maxx, pts[i][0]); miny = Math.min(miny, pts[i][1]); maxy = Math.max(maxy, pts[i][1]); }
    var span = Math.max(maxx - minx, maxy - miny, 1e-6), inner = size - 30, sca = inner / span;
    var ox = bx + 15 + (inner - (maxx - minx) * sca) / 2 - minx * sca, oy = by + 24 + (inner - (maxy - miny) * sca) / 2 + maxy * sca;
    var lc = O.lambdaCss(S.lam), lc2 = O.lambdaCss(S.lam, 0.45);
    ctx.lineWidth = 2;
    for (i = 1; i < pts.length; i++) {
      ctx.beginPath(); ctx.moveTo(ox + pts[i - 1][0] * sca, oy - pts[i - 1][1] * sca); ctx.lineTo(ox + pts[i][0] * sca, oy - pts[i][1] * sca);
      ctx.strokeStyle = L[i - 1][2] % 2 ? lc2 : lc; ctx.stroke();
    }
    OV.arrow(ox, oy, ox + x * sca, oy - y * sca, c.warn, 2.2, 9);
    OV.dot(ox, oy, 2.5, c.text);
    OV.text('|U|² = ' + fx(A.I, 3), bx + size - 8, by + size - 10, c.warn, 10.5, 'right', 'middle', '700', true);
  }
  /* intensity profile, aligned with the tank's y axis */
  function drawTankProfile(SPp, Pw) {
    var c = OV.col(), ctx = OV.ctx, pr = LAY.pr, sc = LAY.sc, p, Ls = screenL(), lamU = lamUm();
    OV.card(pr.x, pr.y, pr.w, pr.h, T('Intensity on the screen'));
    var x0 = pr.x + 12, x1 = pr.x + pr.w - 12, Imax = SPp.max;
    function X(v) { return x0 + (x1 - x0) * v / Imax; }
    var gy0 = sc.y + 26, gy1 = sc.y + sc.h - 46;
    ctx.save(); ctx.beginPath(); ctx.rect(pr.x + 1, gy0, pr.w - 2, gy1 - gy0); ctx.clip();
    var g;
    for (g = 0; g <= 4; g++) { var gv = Imax * g / 4; OV.line(X(gv), gy0, X(gv), gy1, c.grid, 1); }
    if (SPp.edge) OV.line(X(1), gy0, X(1), gy1, c.muted, 1, [4, 4]);
    OV.line(x0, LAY.cy, x1, LAY.cy, c.grid, 1);
    /* predicted orders */
    if (S.tAp === 'double' || S.tAp === 'grating') {
      var a = effA(), m;
      for (m = -6; m <= 6; m++) {
        var s = m * lamU / a; if (Math.abs(s) >= 0.99) continue;
        var ym = LAY.cy - Ls * Math.tan(Math.asin(s)) * LAY.ppu;
        if (ym < gy0 + 6 || ym > gy1 - 6) continue;
        OV.line(x0, ym, x0 + 8, ym, c.muted, 1);
        OV.text('m=' + m, x0 + 11, ym, c.muted, 10, 'left', 'middle', '600');
      }
    }
    /* Huygens sum (filled) and the comparison curve */
    var pts = [], ptsF = [];
    for (p = 0; p < SPp.n; p++) { var yp = sc.y + (p + 0.5) * sc.h / SPp.n; pts.push([X(SPp.Ih[p]), yp]); ptsF.push([X(SPp.If[p]), yp]); }
    ctx.beginPath(); ctx.moveTo(x0, pts[0][1]);
    for (p = 0; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);
    ctx.lineTo(x0, pts[pts.length - 1][1]); ctx.closePath(); ctx.fillStyle = O.lambdaCss(S.lam, 0.22); ctx.fill();
    OV.poly(pts, O.lambdaCss(S.lam), 2);
    if (S.tFraun) OV.poly(ptsF, c.text, 1.3, [5, 4]);
    /* probe height */
    var pp = tankToPx(Pw[0], Pw[1]);
    if (Math.abs(Pw[0] - Ls) < 1e-6) OV.line(pr.x + 2, pp[1], pr.x + pr.w - 2, pp[1], c.warn, 1.2, [2, 3]);
    ctx.restore();
    /* labels */
    OV.text('0', x0, gy1 + 10, c.muted, 10, 'center');
    OV.text(fx(Imax, SPp.edge ? 2 : 0), x1, gy1 + 10, c.muted, 10, 'center');
    OV.text(SPp.edge ? T('I / I₀') : 'I / I_max', (x0 + x1) / 2, gy1 + 10, c.muted, 10.5, 'center', 'middle', '600');
    var ly = pr.y + pr.h - 26;
    OV.line(x0, ly, x0 + 18, ly, O.lambdaCss(S.lam), 2.4); OV.text(T('Huygens sum'), x0 + 24, ly, c.text, 10.5, 'left', 'middle', '600');
    if (S.tFraun) { OV.line(x0, ly + 14, x0 + 18, ly + 14, c.text, 1.4, [5, 4]); OV.text(SPp.edge ? T('Fresnel edge (Cornu)') : T('Fraunhofer'), x0 + 24, ly + 14, c.text, 10.5, 'left', 'middle', '600'); }
    if (SPp.edge) {
      OV.text(T('lit side'), x1, gy0 + 10, c.muted, 10, 'right'); OV.text(T('shadow'), x1, gy1 - 10, c.muted, 10, 'right');
    }
  }

  /* =========================================================================
     VIEW 2: FRAUNHOFER PATTERNS
     ========================================================================= */
  function fPar() {
    var b = S.fb, a = Math.max(S.fa, S.fb * 1.0001), N = S.fAp === 'double' ? 2 : S.fAp === 'grating' ? S.fN : 1;
    return { kind: S.fAp, b: b, a: a, N: N, D: S.fD };
  }
  function fLams() {
    if (S.fLight === 'white') { var l = [], x; for (x = 400; x <= 700; x += 10) l.push(x); return l; }
    if (S.fLight === 'doublet') return [589.0, 589.6];
    return [S.lam];
  }
  function fRefLam() { return S.fLight === 'white' ? 0.7 : S.fLight === 'doublet' ? 0.5893 : lamUm(); }
  /* plotted range in sinθ */
  function fSmax() {
    var p = fPar(), l = fRefLam(), s;
    if (p.kind === 'single') s = 3.6 * l / p.b;
    else if (p.kind === 'circle') s = 4.3 * l / p.D;
    else if (p.kind === 'double') s = Math.max(2.25 * l / p.b, 2.6 * l / p.a);
    else s = S.fLight === 'doublet' ? (Math.max(S.fm, 1) + 0.7) * l / p.a : S.fLight === 'white' ? 2.35 * l / p.a : Math.max(3.5 * l / p.a, 0);
    return clamp(s / S.fZoom, 1e-4, 1);
  }
  function fXr() { var s = fSmax(); return S.fAxis === 'deg' ? Math.asin(s) * 180 / PI : s; }
  function toS(x) { return S.fAxis === 'deg' ? Math.sin(x * PI / 180) : x; }
  /* peak-preserving value over a column [s0, s1]: samples plus any principal maximum inside */
  function colPeak(p, s0, s1, lam) {
    var v = Math.max(fraunI(p.kind, s0, p.b, p.a, p.N, p.D, lam), fraunI(p.kind, 0.5 * (s0 + s1), p.b, p.a, p.N, p.D, lam), fraunI(p.kind, s1, p.b, p.a, p.N, p.D, lam));
    if (p.kind === 'grating' || p.kind === 'double') {
      var m0 = Math.ceil(Math.min(s0, s1) * p.a / lam), m1 = Math.floor(Math.max(s0, s1) * p.a / lam), m;
      for (m = m0; m <= m1 && m - m0 < 4; m++) v = Math.max(v, fraunI(p.kind, m * lam / p.a, p.b, p.a, p.N, p.D, lam));
    }
    return v;
  }
  /* per-column data for the curve and the screen image (cached) */
  var FC = null, fcKey = '';
  function fColumns() {
    var p = fPar(), ncol = Math.max(120, Math.round(LAY.px1 - LAY.px0)), xr = fXr();
    var key = [p.kind, p.b, p.a, p.N, p.D, S.fLight, S.lam, S.fAxis, xr, ncol].join('|');
    if (FC && key === fcKey) return FC;
    fcKey = key;
    var I = new Float64Array(ncol), X = new Float64Array(ncol), Y = new Float64Array(ncol), Z = new Float64Array(ncol), xs = new Float64Array(ncol), i, j;
    var white = S.fLight === 'white', lams = [], step = 2;
    if (white) for (j = 390; j <= 720; j += step) lams.push(j);
    else lams = fLams();
    var cmf = [], ysum = 0;
    for (j = 0; j < lams.length; j++) { cmf.push(O.cie(lams[j])); ysum += cmf[j][1]; }
    for (i = 0; i < ncol; i++) {
      var xa = -xr + 2 * xr * i / ncol, xb = -xr + 2 * xr * (i + 1) / ncol, s0 = toS(xa), s1 = toS(xb);
      xs[i] = 0.5 * (xa + xb);
      var sx = 0, sy = 0, sz = 0, sm = 0;
      for (j = 0; j < lams.length; j++) {
        var v = colPeak(p, s0, s1, lams[j] / 1000);
        sx += v * cmf[j][0]; sy += v * cmf[j][1]; sz += v * cmf[j][2]; sm += v;
      }
      X[i] = sx / ysum; Y[i] = sy / ysum; Z[i] = sz / ysum;
      I[i] = white ? Y[i] : sm / lams.length;
    }
    FC = { n: ncol, xs: xs, I: I, X: X, Y: Y, Z: Z, white: white };
    return FC;
  }
  /* ---- photons (nh odd: the central maximum gets a histogram bin of its own) ---- */
  var PH = { key: '', cdf: null, wl: null, lams: null, nb: 0, hist: null, nh: 121, n: 0, list: [], film: null, filmKey: '', drawn: 0, Z: 1, theo: null };
  function photonSetup() {
    var p = fPar(), xr = fXr(), lams = fLams(), key = [p.kind, p.b, p.a, p.N, p.D, S.fLight, S.lam, S.fAxis, xr].join('|');
    if (PH.key === key) return;
    PH.key = key; PH.lams = lams; PH.nb = 10 * PH.nh; PH.cdf = []; PH.n = 0; PH.list = []; PH.drawn = 0; PH.filmKey = '';
    PH.hist = new Float64Array(PH.nh);
    var j, i, nb = PH.nb, per = nb / PH.nh, Ztot = 0, wsum = 0, theo = new Float64Array(PH.nh);
    PH.wl = [];
    for (j = 0; j < lams.length; j++) {
      var lam = lams[j] / 1000, c = new Float64Array(nb + 1), acc = 0;
      for (i = 0; i < nb; i++) {
        var xa = -xr + 2 * xr * i / nb, xb = -xr + 2 * xr * (i + 1) / nb, sa = toS(xa), sb = toS(xb), avg = 0, q;
        /* bin width in units of the principal-maximum width λ/(N·a): sample finely enough to integrate the peaks */
        var fine = p.kind === 'grating' ? Math.abs(sb - sa) * p.N * p.a / lam : 0, nq = clamp(Math.ceil(1.5 * fine), 6, 24);
        if (fine > 16) {                                               /* peaks far narrower than a bin: each order carries the area λ/(N·a) */
          var m0 = Math.ceil(Math.min(sa, sb) * p.a / lam), m1 = Math.ceil(Math.max(sa, sb) * p.a / lam) - 1, m;
          for (m = m0; m <= m1; m++) avg += fraunI(p.kind, m * lam / p.a, p.b, p.a, p.N, p.D, lam) / fine;
        } else {
          for (q = 0; q < nq; q++) avg += fraunI(p.kind, sa + (sb - sa) * (q + 0.5) / nq, p.b, p.a, p.N, p.D, lam);
          avg /= nq;
        }
        /* comparison curve: mean over the wavelengths, binned like the histogram */
        theo[Math.floor(i / per)] += avg / (per * lams.length);
        acc += avg; c[i + 1] = acc;
      }
      for (i = 0; i <= nb; i++) c[i] /= acc || 1;
      PH.cdf.push(c);
      wsum += acc; PH.wl.push(wsum);                                   /* a wavelength is drawn in proportion to its light inside the window */
    }
    for (i = 0; i < PH.nh; i++) Ztot += theo[i];
    PH.theo = theo; PH.Z = Ztot;
  }
  function emitPhotons(n) {
    photonSetup();
    var xr = fXr(), i;
    for (i = 0; i < n; i++) {
      var uw = Math.random() * PH.wl[PH.wl.length - 1], li = 0; while (li < PH.wl.length - 1 && PH.wl[li] < uw) li++;
      var c = PH.cdf[li], u = Math.random(), lo = 0, hi = PH.nb;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (c[mid] < u) lo = mid; else hi = mid; }
      var fr = (u - c[lo]) / Math.max(1e-12, c[lo + 1] - c[lo]);
      var x = -xr + 2 * xr * (lo + clamp(fr, 0, 1)) / PH.nb;
      var hb = Math.floor((x + xr) / (2 * xr) * PH.nh); if (hb >= 0 && hb < PH.nh) PH.hist[hb]++;
      PH.n++;
      if (PH.list.length < 40000) PH.list.push([x, Math.random(), PH.lams[li]]);
    }
  }
  function clearPhotons() { PH.key = ''; photonSetup(); }

  function drawFraun() {
    var c = OV.col(), ctx = OV.ctx, p = fPar(), FCd = fColumns(), xr = fXr(), i, lamU = lamUm();
    var pts = [];
    for (i = 0; i < FCd.n; i++) pts.push([FCd.xs[i], FCd.I[i]]);
    var lc = S.fLight === 'mono' ? O.lambdaCss(S.lam) : S.fLight === 'doublet' ? O.lambdaCss(589.3) : c.text;
    var curves = [], vlines = [], refl = S.fLight === 'white' ? 0.55 : fRefLam();
    var showPh = S.photons;
    if (showPh) photonSetup();
    curves.push({ pts: pts, color: lc, width: 2, fill: S.fLight === 'mono' || S.fLight === 'doublet' ? (S.fLight === 'mono' ? O.lambdaCss(S.lam, 0.18) : O.lambdaCss(589.3, 0.18)) : null,
      label: S.fLight === 'white' ? T('luminance (white light)') : 'I(θ)/I₀' });
    if (S.fEnv && (p.kind === 'double' || p.kind === 'grating') && S.fLight !== 'white') {
      curves.push({ fn: function (x) { var e = sinc(PI * p.b * toS(x) / refl); return e * e; }, n: 500, color: c.muted, width: 1.4, dash: [6, 4], label: T('single-slit envelope') });
    }
    /* missing orders */
    var missing = [];
    if (p.kind === 'double' || p.kind === 'grating') {
      var m;
      for (m = 1; m <= 40; m++) {
        var sm = m * refl / p.a; if (sm > Math.min(1, toS(xr))) break;
        var qb = m * p.b / p.a, mb = Math.round(qb);
        if (mb !== 0 && Math.abs(qb - mb) < 0.03) missing.push(m);
      }
    }
    var xm = function (s) { return S.fAxis === 'deg' ? Math.asin(clamp(s, -1, 1)) * 180 / PI : s; };
    for (i = 0; i < missing.length; i++) { vlines.push({ x: xm(missing[i] * refl / p.a), color: c.pink, dash: [3, 4], label: i === 0 ? T('missing') : null, row: 1 }); vlines.push({ x: -xm(missing[i] * refl / p.a), color: c.pink, dash: [3, 4] }); }
    if (S.fCur != null && Math.abs(S.fCur) <= xr) vlines.push({ x: S.fCur, color: c.warn, dash: [1, 0], width: 1.6 });
    var title = T('Fraunhofer pattern') + ' · ' + T(p.kind === 'single' ? 'single' : p.kind === 'double' ? 'double' : p.kind === 'grating' ? 'grating' : 'circle') +
      (p.kind === 'grating' ? ' N = ' + p.N : '') + (S.fLight === 'white' ? ' · ' + T('white light') : '');
    var G = OV.plot(LAY.pl, { title: title, xr: [-xr, xr], yr: [0, 1.08], xlabel: S.fAxis === 'deg' ? T('angle θ (°)') : T('sin θ'), ylabel: 'I / I₀',
      curves: curves, vlines: vlines, legendAt: [1, 0.02], padL: 50 });
    LAY.G = G;
    /* white light: colour the area under the curve column by column */
    if (FCd.white) {
      ctx.save(); ctx.beginPath(); ctx.rect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0); ctx.clip();
      for (i = 0; i < FCd.n; i++) {
        var rgb = O.xyzToRGB([FCd.X[i], FCd.Y[i], FCd.Z[i]], 1 / Math.max(FCd.Y[i], 1e-6));
        var xp = G.X(FCd.xs[i]);
        ctx.fillStyle = O.rgbCss(rgb, 0.85); ctx.fillRect(xp - 0.5, G.Y(FCd.I[i]), (G.x1 - G.x0) / FCd.n + 1, G.Y(0) - G.Y(FCd.I[i]));
      }
      var pp2 = []; for (i = 0; i < FCd.n; i++) pp2.push([G.X(FCd.xs[i]), G.Y(FCd.I[i])]);
      OV.poly(pp2, c.text, 1.4);
      ctx.restore();
    }
    /* photon histogram */
    if (showPh && PH.n > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0); ctx.clip();
      var bw = 2 * xr / PH.nh, tmax = 0; for (i = 0; i < PH.nh; i++) tmax = Math.max(tmax, PH.theo[i]);
      var hc = S.fLight === 'white' ? (c.light ? 'rgba(40,90,170,0.35)' : 'rgba(120,170,255,0.35)') : O.lambdaCss(S.fLight === 'doublet' ? 589.3 : S.lam, 0.38);
      for (i = 0; i < PH.nh; i++) {
        var hv = PH.hist[i] / PH.n * PH.Z / Math.max(tmax, 1e-9);     /* → binned I / max */
        var xa = G.X(-xr + i * bw), xb = G.X(-xr + (i + 1) * bw);
        ctx.fillStyle = hc; ctx.fillRect(xa + 0.5, G.Y(hv), xb - xa - 1, G.Y(0) - G.Y(hv));
      }
      var tp = []; for (i = 0; i < PH.nh; i++) { tp.push([G.X(-xr + i * bw), G.Y(PH.theo[i] / tmax)]); tp.push([G.X(-xr + (i + 1) * bw), G.Y(PH.theo[i] / tmax)]); }
      OV.poly(tp, c.text, 1.4);
      ctx.restore();
      OV.pill(PH.n + ' ' + T('photons'), G.x0 + 8, G.y0 + 30, c.text, 11.5, 'left');
    }
    /* order labels and the secondary-maxima bracket */
    if (p.kind === 'double' || p.kind === 'grating') {
      var mm, cnt = 0;
      for (mm = -12; mm <= 12; mm++) {
        var so = mm * refl / p.a; if (Math.abs(so) > toS(xr) || Math.abs(so) >= 1) continue;
        var xo = G.X(xm(so)); if (missing.indexOf(Math.abs(mm)) >= 0) continue;
        if (Math.abs(G.X(xm(refl / p.a)) - G.X(0)) < 30) break;
        if (++cnt > 13) break;
        OV.text('m=' + mm, xo, G.y0 + 10, c.muted, 10, 'center', 'middle', '600');
      }
      if (p.kind === 'grating' && p.N >= 3 && p.N <= 14 && S.fLight !== 'white') {
        var sA = refl / (p.N * p.a), sB = (p.N - 1) * refl / (p.N * p.a);
        var xA = G.X(xm(sA)), xB = G.X(xm(sB)), yb = G.Y(0.16);
        if (xB - xA > 50) {
          OV.line(xA, yb, xB, yb, c.accent2, 1.2); OV.line(xA, yb - 4, xA, yb + 4, c.accent2, 1.2); OV.line(xB, yb - 4, xB, yb + 4, c.accent2, 1.2);
          OV.pill('N − 2 = ' + (p.N - 2) + ' ' + T('secondary maxima'), (xA + xB) / 2, yb - 13, c.accent2, 10.5, 'center');
        }
      }
    }
    /* cursor readout */
    if (S.fCur != null && Math.abs(S.fCur) <= xr) {
      var sC = toS(S.fCur), IC = 0, ll = fLams(), q;
      for (q = 0; q < ll.length; q++) IC += fraunI(p.kind, sC, p.b, p.a, p.N, p.D, ll[q] / 1000) / ll.length;
      var lab = 'θ = ' + fx(Math.asin(sC) * 180 / PI, 2) + '°  ·  sinθ = ' + fx(sC, 4) + '  ·  I/I₀ = ' + fx(IC, 4);
      OV.pill(lab, clamp(G.X(S.fCur), G.x0 + 150, G.x1 - 150), G.y1 - 14, c.warn, 11.5, 'center');
    }
    drawPhoto(G, FCd);
    if (LAY.zm) drawDoublet();
  }
  /* photograph-like screen image under the graph */
  var filmCv = null;
  function drawPhoto(G, FCd) {
    var c = OV.col(), ctx = OV.ctx, ph = LAY.ph, p = fPar(), i, j;
    OV.card(ph.x, ph.y, ph.w, ph.h, S.photons ? T('Screen image: photon detections') : T('Screen image'));
    var x0 = G.x0, x1 = G.x1, y0 = ph.y + 26, y1 = ph.y + ph.h - 8, w = x1 - x0, h = y1 - y0;
    ctx.fillStyle = 'rgb(' + PHOTO_BG.join(',') + ')'; ctx.fillRect(x0, y0, w, h);
    if (S.photons) {
      photonSetup();
      var dpr = OV.dpr || 1, fk = [PH.key, Math.round(w), Math.round(h), dpr].join('|');
      if (!filmCv) filmCv = document.createElement('canvas');
      if (PH.filmKey !== fk) {
        filmCv.width = Math.max(1, Math.round(w * dpr)); filmCv.height = Math.max(1, Math.round(h * dpr));
        PH.filmKey = fk; PH.drawn = 0;
      }
      var fc = filmCv.getContext('2d'), xr = fXr();
      fc.globalCompositeOperation = 'lighter';
      for (i = PH.drawn; i < PH.list.length; i++) {
        var d = PH.list[i], px = (d[0] + xr) / (2 * xr) * filmCv.width, py = (0.06 + 0.88 * d[1]) * filmCv.height;
        fc.fillStyle = O.lambdaCss(d[2], 0.6);
        fc.beginPath(); fc.arc(px, py, 1.6 * dpr, 0, TAU); fc.fill();
      }
      PH.drawn = PH.list.length;
      ctx.drawImage(filmCv, x0, y0, w, h);
      return;
    }
    var expo = S.fExpo, n = FCd.n;
    if (p.kind === 'circle') {
      /* 2-D Airy rings: brightness from the radial profile */
      var ny = Math.max(8, Math.round(h / 2)), nx = Math.max(8, Math.round(w / 2)), xr2 = fXr(), lam = lamUm(), P = rgb255(S.fLight === 'doublet' ? 589.3 : S.lam);
      var pxPerX = w / (2 * xr2), white = FCd.white;
      OV.raster(nx, ny, function (i, j, out) {
        var dx = (i + 0.5) / nx * w - w / 2, dy = (j + 0.5) / ny * h - h / 2, rx = Math.sqrt(dx * dx + dy * dy) / pxPerX;
        var k = Math.min(n - 1, Math.max(0, Math.round((rx + xr2) / (2 * xr2) * n - 0.5)));
        if (white) { var rgb = O.xyzToRGB([FCd.X[k], FCd.Y[k], FCd.Z[k]], film(FCd.Y[k], expo) / Math.max(FCd.Y[k], 1e-9)); out[0] = rgb[0] * 255; out[1] = rgb[1] * 255; out[2] = rgb[2] * 255; return; }
        var v = rx > xr2 ? 0 : film(FCd.I[k], expo);
        out[0] = PHOTO_BG[0] + v * (P[0] - PHOTO_BG[0]); out[1] = PHOTO_BG[1] + v * (P[1] - PHOTO_BG[1]); out[2] = PHOTO_BG[2] + v * (P[2] - PHOTO_BG[2]);
      }, x0, y0, w, h, true);
      return;
    }
    /* slits: vertical fringes, a soft band like a photographed laser line */
    var cols = [], Pm = rgb255(S.fLight === 'doublet' ? 589.3 : S.lam);
    for (i = 0; i < n; i++) {
      if (FCd.white) { var r2 = O.xyzToRGB([FCd.X[i], FCd.Y[i], FCd.Z[i]], film(FCd.Y[i], expo) / Math.max(FCd.Y[i], 1e-9)); cols.push([r2[0] * 255, r2[1] * 255, r2[2] * 255]); }
      else { var v2 = film(FCd.I[i], expo); cols.push([PHOTO_BG[0] + v2 * (Pm[0] - PHOTO_BG[0]), PHOTO_BG[1] + v2 * (Pm[1] - PHOTO_BG[1]), PHOTO_BG[2] + v2 * (Pm[2] - PHOTO_BG[2])]); }
    }
    var nyb = 24, prof = [];
    for (j = 0; j < nyb; j++) { var tt = (j + 0.5) / nyb * 2 - 1; prof.push(Math.exp(-Math.pow(Math.abs(tt) / 0.62, 6))); }
    OV.raster(n, nyb, function (i, j, out) {
      var f = prof[j], cc = cols[i];
      out[0] = PHOTO_BG[0] + f * (cc[0] - PHOTO_BG[0]); out[1] = PHOTO_BG[1] + f * (cc[1] - PHOTO_BG[1]); out[2] = PHOTO_BG[2] + f * (cc[2] - PHOTO_BG[2]);
    }, x0, y0, w, h, true);
  }
  /* sodium doublet: zoom on order m */
  function drawDoublet() {
    var c = OV.col(), p = fPar(), m = Math.max(1, S.fm), l1 = 0.5890, l2 = 0.5896;
    var R = m * p.N, need = 589.3 / 0.6, wHalf = Math.max(0.9, 3.2 * 589.3 / (m * p.N));
    function I(lnm, l) { var s = m * lnm / 1000 / p.a; return s >= 1 ? NaN : fraunI('grating', s, p.b, p.a, p.N, 0, l); }
    var ymax = 0.05, k;
    for (k = 0; k <= 400; k++) { var xl = 589.3 - wHalf + 2 * wHalf * k / 400, vs = I(xl, l1) + I(xl, l2); if (vs > ymax) ymax = vs; }
    var col1 = c.accent2, col2 = c.pink;
    var G = OV.plot(LAY.zm, {
      title: T('Sodium doublet in order') + ' m = ' + m + ' · ' + T('resolving power') + ' mN = ' + R + ' · ' + T('needed') + ' λ/Δλ = ' + Math.round(need),
      xr: [589.3 - wHalf, 589.3 + wHalf], yr: [0, ymax * 1.18], xlabel: T('wavelength equivalent a·sinθ/m (nm)'), ylabel: 'I / I₀', padL: 50,
      curves: [
        { fn: function (x) { return I(x, l1); }, n: 700, color: col1, width: 1.4, dash: [5, 3], label: '589.0 nm' },
        { fn: function (x) { return I(x, l2); }, n: 700, color: col2, width: 1.4, dash: [5, 3], label: '589.6 nm' },
        { fn: function (x) { return I(x, l1) + I(x, l2); }, n: 700, color: c.text, width: 2.2, label: T('sum'), fill: O.lambdaCss(589.3, 0.2) }
      ],
      legendAt: [1, 0.04]
    });
    var ok = R >= need;
    if (m * l2 >= p.a) { OV.pill('✗ ' + T('this order does not exist (mλ > a)'), G.x0 + 8, G.y0 + 12, c.pink, 12, 'left'); return; }   /* sinθ = mλ/a > 1: nothing to resolve */
    OV.pill((ok ? '✓ ' + T('resolved') : '✗ ' + T('not resolved')) + '  (mN ' + (ok ? '≥' : '<') + ' ' + Math.round(need) + ')', G.x0 + 8, G.y0 + 12, ok ? c.good : c.pink, 12, 'left');
  }

  /* =========================================================================
     VIEW 3: 2-D APERTURES (FFT)
     ========================================================================= */
  var AC = {};
  function apData(comp) {
    var key = [S.aShape, S.aD.toFixed(3), S.aRot.toFixed(2), comp ? 1 : 0].join('|');
    if (AC[key]) return AC[key];
    var keys = Object.keys(AC); if (keys.length > 6) AC = {};
    var ap = buildAperture(S.aShape, S.aD, S.aRot, comp, false), I = farField(ap), mx = 0, k, area = 0;
    for (k = 0; k < I.length; k++) if (I[k] > mx) mx = I[k];
    for (k = 0; k < ap.length; k++) area += ap[k];
    AC[key] = { ap: ap, I: I, max: mx, area: area * DXA * DXA };
    return AC[key];
  }
  function apSmax() { return 0.42 / S.aZoom; }
  function squareIn(r, title) {
    OV.card(r.x, r.y, r.w, r.h, title);
    var s = Math.min(r.w - 16, r.h - 34);
    return { x: r.x + (r.w - s) / 2, y: r.y + 26 + (r.h - 34 - s) / 2, s: s };
  }
  function drawAper() {
    var c = OV.col(), ctx = OV.ctx, orig = apData(false), cur = S.aBab ? apData(true) : orig, lam = lamUm(), P = rgb255(S.lam);
    /* aperture image */
    var A = squareIn(LAY.ap, T('Aperture f(x, y)') + (S.aBab ? ' · ' + T('complementary screen') : ''));
    LAY.apSq = A;
    var hw = 10, nd = 160, ap = cur.ap, op = c.light ? [52, 58, 70] : [24, 28, 36];
    OV.raster(nd, nd, function (i, j, out) {
      var x = -hw + 2 * hw * (i + 0.5) / nd, y = hw - 2 * hw * (j + 0.5) / nd;
      var gx = x / DXA + NG / 2, gy = NG / 2 - y / DXA, ix = Math.floor(gx), iy = Math.floor(gy), fx2 = gx - ix, fy = gy - iy;
      var v = (ap[iy * NG + ix] * (1 - fx2) + ap[iy * NG + ix + 1] * fx2) * (1 - fy) + (ap[(iy + 1) * NG + ix] * (1 - fx2) + ap[(iy + 1) * NG + ix + 1] * fx2) * fy;
      out[0] = op[0] + v * (P[0] - op[0]); out[1] = op[1] + v * (P[1] - op[1]); out[2] = op[2] + v * (P[2] - op[2]);
    }, A.x, A.y, A.s, A.s, true);
    var ppu = A.s / (2 * hw), sb = 5 * ppu;
    OV.line(A.x + 12, A.y + A.s - 14, A.x + 12 + sb, A.y + A.s - 14, '#ffffff', 2.5);
    OV.text('5 µm', A.x + 12 + sb / 2, A.y + A.s - 25, '#ffffff', 11, 'center', 'middle', '700');
    OV.text('D = ' + fx(S.aD, 1) + ' µm', A.x + A.s - 10, A.y + 14, '#ffffff', 11.5, 'right', 'middle', '700');
    /* far field */
    var B = squareIn(LAY.pat, T('Far field |F(u, v)|²') + (S.aLog ? ' (log)' : ''));
    LAY.patSq = B;
    var sm = apSmax(), binPer = NG * DXA / lam, Kb = Math.min(NG / 2 - 1, Math.ceil(sm * binPer) + 1), nb = 2 * Kb + 1;
    var Iref = orig.max, I = cur.I, dec = S.aDec, lg = S.aLog, c0 = NG / 2;
    ctx.save(); ctx.beginPath(); ctx.rect(B.x, B.y, B.s, B.s); ctx.clip();
    ctx.fillStyle = 'rgb(' + PHOTO_BG.join(',') + ')'; ctx.fillRect(B.x, B.y, B.s, B.s);
    var pxPerBin = B.s / (2 * sm * binPer), cx = B.x + B.s / 2, cy = B.y + B.s / 2;
    OV.raster(nb, nb, function (i, j, out) {
      var v = I[(c0 - Kb + j) * NG + (c0 - Kb + i)] / Iref;
      if (lg) v = v <= 0 ? 0 : (Math.log(v) / Math.LN10 + dec) / dec; else v = Math.sqrt(v);
      if (v < 0) v = 0; else if (v > 1) v = 1;
      out[0] = PHOTO_BG[0] + v * (P[0] - PHOTO_BG[0]); out[1] = PHOTO_BG[1] + v * (P[1] - PHOTO_BG[1]); out[2] = PHOTO_BG[2] + v * (P[2] - PHOTO_BG[2]);
    }, cx - (Kb + 0.5) * pxPerBin, cy - (Kb + 0.5) * pxPerBin, nb * pxPerBin, nb * pxPerBin, true);
    /* first Airy ring for round shapes */
    if (S.aShape === 'circle') {
      var rr = 1.22 * lam / S.aD * B.s / (2 * sm);
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
      OV.text('1.22 λ/D', cx + rr * 0.72 + 4, cy - rr * 0.72 - 6, '#ffffff', 11, 'left', 'middle', '700');
    }
    if (S.aBab) OV.pill('↑ ' + T('central spot: the unobstructed beam'), cx, cy + B.s * 0.3, c.warn, 11, 'center');
    ctx.restore();
    var sbar = 0.1 * B.s / (2 * sm);
    OV.line(B.x + 12, B.y + B.s - 14, B.x + 12 + sbar, B.y + B.s - 14, '#ffffff', 2.5);
    OV.text('Δ sinθ = 0.1', B.x + 12 + sbar / 2, B.y + B.s - 25, '#ffffff', 11, 'center', 'middle', '700');
    OV.text('λ = ' + S.lam + ' nm', B.x + B.s - 10, B.y + 14, O.lambdaCss(S.lam), 11.5, 'right', 'middle', '700');
    if (LAY.cut) drawCut(orig, cur, sm, binPer);
  }
  function cutTheory(s, lam) {
    var D = S.aD, sh = S.aShape, R = D / 2, x;
    if (sh === 'circle') return O.airy(PI * D * s / lam);
    if (sh === 'ring') {
      var e = 0.72; x = TAU / lam * R * s;
      var f = function (z) { return Math.abs(z) < 1e-9 ? 1 : 2 * O.besselJ1(z) / z; };
      var u = (f(x) - e * e * f(e * x)) / (1 - e * e); return u * u;
    }
    if (Math.abs(S.aRot) > 0.01 && Math.abs(S.aRot - 180) > 0.01) return NaN;
    if (sh === 'square' || sh === 'rect') { var q = sinc(PI * D * s / lam); return q * q; }
    if (sh === 'slit') { var q2 = sinc(PI * D / 5 * s / lam); return q2 * q2; }
    if (sh === 'holes') { var cc = Math.cos(PI * 0.72 * D * s / lam); return O.airy(PI * 0.32 * D * s / lam) * cc * cc; }
    return NaN;
  }
  function drawCut(orig, cur, sm, binPer) {
    var c = OV.col(), lam = lamUm(), Kb = Math.min(NG / 2 - 1, Math.ceil(sm * binPer) + 1), c0 = NG / 2, k, pts = [], pto = [];
    var lo = Math.pow(10, -S.aDec);
    for (k = -Kb; k <= Kb; k++) {
      var s = k / binPer;
      pts.push([s, Math.max(lo * 0.5, cur.I[c0 * NG + c0 + k] / orig.max)]);
      if (S.aBab) pto.push([s, Math.max(lo * 0.5, orig.I[c0 * NG + c0 + k] / orig.max)]);
    }
    var curves = [{ pts: pts, color: O.lambdaCss(S.lam), width: 2.2, label: S.aBab ? T('complement') + ' (FFT)' : T('FFT') }];
    if (S.aBab) curves.push({ pts: pto, color: c.warn, width: 1.4, dash: [5, 4], label: T('original aperture') });
    else if (isFinite(cutTheory(0.01, lam))) curves.push({ fn: function (s) { return Math.max(lo * 0.5, cutTheory(s, lam)); }, n: 700, color: c.text, width: 1.2, dash: [4, 4], label: T('closed form') });
    OV.plot(LAY.cut, { title: T('Cut through the centre (v = 0)'), xr: [-sm, sm], yr: S.aLog ? [lo, 2] : [0, 1.05], logy: S.aLog,
      xlabel: 'sin θx', ylabel: 'I / I₀', curves: curves.map(function (cv) { if (!S.aLog && cv.pts) cv.pts = cv.pts.map(function (q) { return [q[0], Math.min(q[1], 1.05)]; }); return cv; }), legendAt: [1, 0.02], padL: 50 });
  }

  /* =========================================================================
     VIEW 4: RAYLEIGH CRITERION
     ========================================================================= */
  var RI = null, riKey = '', dipPts = null, dipKey = null;   /* dip curve: depends on the brightness ratio only */
  function raylWindow() { return Math.max(2.4, 0.61 * S.rSep + 1.9); }
  function drawRayl() {
    var c = OV.col(), ctx = OV.ctx, im = LAY.img, sep = S.rSep, ratio = S.rRatio, hw = raylWindow(), P = rgb255(S.lam);
    OV.card(im.x, im.y, im.w, im.h, T('Image of two point sources'));
    var s = Math.min(im.w - 16, im.h - 34), ix = im.x + (im.w - s) / 2, iy = im.y + 26 + (im.h - 34 - s) / 2;
    LAY.imgSq = { x: ix, y: iy, s: s, hw: hw };
    var n = 170, key = [sep, ratio, hw, n].join('|');
    if (!RI || riKey !== key) {
      riKey = key; RI = new Float32Array(n * n);
      var i, j, h = 0.61 * sep, mx = 0;
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
        var x = -hw + 2 * hw * (i + 0.5) / n, y = hw - 2 * hw * (j + 0.5) / n;
        var v = airyU(Math.sqrt((x + h) * (x + h) + y * y)) + ratio * airyU(Math.sqrt((x - h) * (x - h) + y * y));
        RI[j * n + i] = v; if (v > mx) mx = v;
      }
      for (i = 0; i < RI.length; i++) RI[i] /= mx;
    }
    OV.raster(n, n, function (i, j, out) {
      var v = Math.pow(RI[j * n + i], 0.55);
      out[0] = PHOTO_BG[0] + v * (P[0] - PHOTO_BG[0]); out[1] = PHOTO_BG[1] + v * (P[1] - PHOTO_BG[1]); out[2] = PHOTO_BG[2] + v * (P[2] - PHOTO_BG[2]);
    }, ix, iy, s, s, true);
    var sc = s / (2 * hw), cx = ix + s / 2, cy = iy + s / 2, hh = 0.61 * sep;
    /* first dark rings and the geometric images */
    ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, s, s); ctx.clip();
    ctx.setLineDash([4, 4]); ctx.lineWidth = 1.1;
    ctx.strokeStyle = 'rgba(120,200,255,0.7)'; ctx.beginPath(); ctx.arc(cx - hh * sc, cy, 1.22 * sc, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,120,200,0.7)'; ctx.beginPath(); ctx.arc(cx + hh * sc, cy, 1.22 * sc, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    OV.line(ix, cy, ix + s, cy, 'rgba(255,255,255,0.18)', 1, [2, 4]);
    ctx.restore();
    var cr = function (x, col) { OV.line(x - 4, cy - 4, x + 4, cy + 4, col, 1.6); OV.line(x - 4, cy + 4, x + 4, cy - 4, col, 1.6); };
    cr(cx - hh * sc, '#7cc8ff'); cr(cx + hh * sc, '#ff8ccf');
    OV.text(T('first dark ring') + ' (1.22 λ/D)', ix + 10, iy + s - 14, '#ffffff', 11, 'left', 'middle', '600');
    var V = raylVerdict();
    OV.pill(V.text, ix + s / 2, iy + 16, V.col, 12, 'center');
    /* profile */
    var lc = O.lambdaCss(S.lam);
    OV.plot(LAY.prof, {
      title: T('Profile through both centres'), xr: [-hw, hw], yr: [0, Math.max(1, ratio) * 1.25 + 0.05], xlabel: T('angle θ in units of λ/D'), ylabel: 'I / I₀', padL: 50,
      curves: [
        { fn: function (u) { return airyU(u + hh); }, n: 500, color: '#5fb6ff', width: 1.3, dash: [5, 4], label: T('source 1') },
        { fn: function (u) { return ratio * airyU(u - hh); }, n: 500, color: c.pink, width: 1.3, dash: [5, 4], label: T('source 2') },
        { fn: function (u) { return twoAiry(u, sep, ratio); }, n: 600, color: lc, width: 2.4, fill: O.lambdaCss(S.lam, 0.15), label: T('sum') }
      ],
      vlines: [{ x: -hh, color: '#5fb6ff', dash: [2, 3] }, { x: hh, color: c.pink, dash: [2, 3] }],
      legendAt: [1, 0.02]
    });
    /* dip vs separation */
    var sp = sparrowSep(ratio), d = dipOf(sep, ratio), k;
    if (dipKey !== ratio) { dipKey = ratio; dipPts = []; for (k = 0; k <= 160; k++) dipPts.push([0.3 + 1.9 * k / 160, dipOf(0.3 + 1.9 * k / 160, ratio).dip]); }
    var G = OV.plot(LAY.dip, {
      title: T('Dip between the peaks'), xr: [0.3, 2.2], yr: [0, 1.08], xlabel: T('separation in units of 1.22 λ/D'), ylabel: T('I_min / I_max'), padL: 50,
      curves: [{ pts: dipPts, color: lc, width: 2.2 }],
      vlines: [{ x: 1, color: c.good, label: 'Rayleigh', dash: [5, 4] }, { x: sp, color: c.orange, label: 'Sparrow', dash: [5, 4], row: 1 }, { x: sep, color: c.warn, dash: [1, 0], width: 1.6 }],
      bands: [{ x0: 0.3, x1: sp, color: c.light ? 'rgba(194,24,155,0.07)' : 'rgba(255,92,200,0.08)' }],
      markers: [{ x: sep, y: d.dip, color: c.warn }]
    });
    OV.text(T('unresolved'), G.X((0.3 + sp) / 2), G.Y(0.25), c.pink, 10.5, 'center', 'middle', '700');
    LAY.dipG = G;
  }
  function raylVerdict() {
    var c = OV.col(), sp = sparrowSep(S.rRatio);
    if (S.rSep >= 0.995) return { text: '✓ ' + T('resolved: Rayleigh criterion met'), col: c.good, k: 'ok' };
    if (S.rSep >= sp) return { text: '≈ ' + T('dip visible, but below the Rayleigh limit'), col: c.warn, k: 'mid' };
    return { text: '✗ ' + T('unresolved: a single blob'), col: c.pink, k: 'no' };
  }

  /* =========================================================================
     VIEW 5: FRESNEL ZONES
     ========================================================================= */
  function NF() { return (S.zR * S.zR) / (S.lam * S.zL) * 1000; }      /* R in mm, λ in nm, L in m */
  var ZP = null, zpKey = '';
  function zoneProfile() {
    var nf = NF(), disc = S.zObs === 'disc', rmax = 2 * Math.SQRT2, n = 230, key = [nf.toFixed(6), disc, n].join('|');
    if (ZP && key === zpKey) return ZP;
    zpKey = key;
    var I = new Float64Array(n + 1), i, mx = 0;
    for (i = 0; i <= n; i++) {
      var rho = rmax * i / n, U = fresnelHole(nf, rho), re = disc ? 1 - U[0] : U[0], im = disc ? -U[1] : U[1];
      I[i] = re * re + im * im; if (rho <= 2 && I[i] > mx) mx = I[i];
    }
    ZP = { I: I, n: n, rmax: rmax, max: mx };
    return ZP;
  }
  function zI(rho) { var Z = zoneProfile(), t = Math.abs(rho) / Z.rmax * Z.n, i = Math.floor(t); if (i >= Z.n) return Z.I[Z.n]; var f = t - i; return Z.I[i] * (1 - f) + Z.I[i + 1] * f; }
  function drawFres() {
    var c = OV.col(), ctx = OV.ctx, nf = NF(), disc = S.zObs === 'disc', P = rgb255(S.lam), lc = O.lambdaCss(S.lam);
    /* --- zones as seen from the axis point --- */
    var zn = LAY.zn;
    OV.card(zn.x, zn.y, zn.w, zn.h, T('Fresnel zones seen from the screen'));
    var side = Math.min(zn.h - 40, zn.w * 0.52), zx = zn.x + 12, zy = zn.y + 28 + (zn.h - 36 - side) / 2, zcx = zx + side / 2, zcy = zy + side / 2;
    var Rpx = disc ? side * 0.27 : side * 0.44, oc = c.light ? '#8c95a6' : '#3b4250', even = c.light ? '#2e3d63' : '#22304f';
    LAY.zone = { cx: zcx, cy: zcy, Rpx: Rpx, x: zx, y: zy, s: side };
    ctx.save(); ctx.beginPath(); ctx.rect(zx, zy, side, side); ctx.clip();
    ctx.fillStyle = oc; ctx.fillRect(zx, zy, side, side);
    var rCorner = Math.SQRT2 * side / 2 / Rpx, mTop = Math.ceil(disc ? nf * rCorner * rCorner : nf), m, tooMany = false;
    if (S.zZones) {
      if (mTop > 600) { mTop = 600; tooMany = true; }
      for (m = mTop; m >= 1; m--) {
        var rm = Math.sqrt(m / nf) * Rpx; if (!disc && m > Math.ceil(nf)) continue;
        var wpx = rm - Math.sqrt(Math.max(0, m - 1) / nf) * Rpx;
        ctx.fillStyle = wpx < 1.1 ? O.lambdaCss(S.lam, 0.45) : (m % 2 ? lc : even);
        ctx.beginPath(); ctx.arc(zcx, zcy, Math.min(rm, disc ? 1e5 : Rpx), 0, TAU); ctx.fill();
      }
    } else { ctx.fillStyle = lc; ctx.beginPath(); ctx.arc(zcx, zcy, disc ? side : Rpx, 0, TAU); ctx.fill(); }
    if (!disc) {                                                        /* opaque screen around the hole */
      ctx.beginPath(); ctx.rect(zx, zy, side, side); ctx.arc(zcx, zcy, Rpx, 0, TAU, true); ctx.fillStyle = oc; ctx.fill();
    } else { ctx.beginPath(); ctx.arc(zcx, zcy, Rpx, 0, TAU); ctx.fillStyle = oc; ctx.fill(); }
    ctx.beginPath(); ctx.arc(zcx, zcy, Rpx, 0, TAU); ctx.strokeStyle = c.text; ctx.lineWidth = 1.5; ctx.stroke();
    /* signs on the first zones */
    if (S.zZones) for (m = 1; m <= Math.min(4, mTop); m++) {
      var rmid = Math.sqrt((m - 0.5) / nf) * Rpx; if ((!disc && rmid > Rpx) || (disc && rmid < Rpx) || Math.sqrt(m / nf) * Rpx - Math.sqrt((m - 1) / nf) * Rpx < 11) continue;
      OV.text(m % 2 ? '+' : '−', zcx + rmid * 0.707, zcy - rmid * 0.707, m % 2 ? '#10131a' : '#ffffff', 13, 'center', 'middle', '800');
    }
    ctx.restore();
    OV.text('2R', zcx, zy + side - 10, c.text, 11, 'center', 'middle', '700');
    OV.pill((side > 300 ? 'N_F = R²/(λL) = ' : 'N_F = ') + fx(nf, 2) + ' ' + T('zones'), zx + 4, zy + 14, c.text, 11.5, 'left');
    if (tooMany) OV.pill(T('too many zones to draw'), zx + 4, zy + 36, c.warn, 10.5, 'left');
    /* vibration curve */
    var vw = zn.x + zn.w - (zx + side) - 22;
    if (vw > 90) drawVibration(zx + side + 12, zn.y + 30, vw, zn.h - 44, nf, disc);
    /* --- screen image --- */
    var sc = LAY.scr;
    OV.card(sc.x, sc.y, sc.w, sc.h, T('Screen at distance L') + ' = ' + fx(S.zL, 2) + ' m');
    var s2 = Math.min(sc.w - 16, sc.h - 34), sx = sc.x + (sc.w - s2) / 2, sy = sc.y + 26 + (sc.h - 34 - s2) / 2, Z = zoneProfile(), Iref = Math.max(Z.max, 1e-6);
    var nr = 200;
    OV.raster(nr, nr, function (i, j, out) {
      var x = (i + 0.5) / nr * 4 - 2, y = (j + 0.5) / nr * 4 - 2, v = zI(Math.sqrt(x * x + y * y)) / Iref;
      v = v > 1 ? 1 : Math.pow(v, 0.7);
      out[0] = PHOTO_BG[0] + v * (P[0] - PHOTO_BG[0]); out[1] = PHOTO_BG[1] + v * (P[1] - PHOTO_BG[1]); out[2] = PHOTO_BG[2] + v * (P[2] - PHOTO_BG[2]);
    }, sx, sy, s2, s2, true);
    ctx.beginPath(); ctx.arc(sx + s2 / 2, sy + s2 / 2, s2 / 4, 0, TAU); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
    OV.text(T('geometric edge'), sx + s2 / 2 + s2 / 4 * 0.72 + 4, sy + s2 / 2 - s2 / 4 * 0.72 - 6, 'rgba(255,255,255,0.75)', 10.5, 'left', 'middle', '600');
    OV.text('I(0) = ' + fx(zI(0), 3) + ' I₀', sx + 10, sy + s2 - 12, '#ffffff', 11.5, 'left', 'middle', '700');
    if (disc) OV.text(T('Poisson spot'), sx + s2 / 2, sy + s2 / 2 + 22, c.warn, 11, 'center', 'middle', '700');
    LAY.scrSq = { x: sx, y: sy, s: s2 };
    /* --- radial profile --- */
    var pts = [], i;
    for (i = -260; i <= 260; i++) { var rho = 2 * i / 260; pts.push([rho, zI(rho)]); }
    var yTop = Math.max(1.3, Z.max * 1.12);
    OV.plot(LAY.rp, {
      title: T('Radial profile I(r)'), xr: [-2, 2], yr: [0, yTop], xlabel: T('radius r / R'), ylabel: T('I / I₀'), padL: 46,
      curves: [{ pts: pts, color: lc, width: 2, fill: O.lambdaCss(S.lam, 0.18) }],
      hlines: [{ y: 1, color: c.muted, dash: [4, 4] }],
      bands: disc ? [{ x0: -1, x1: 1, color: c.light ? 'rgba(30,40,60,0.07)' : 'rgba(200,215,240,0.06)' }] : [{ x0: -2, x1: -1, color: c.light ? 'rgba(30,40,60,0.07)' : 'rgba(200,215,240,0.06)' }, { x0: 1, x1: 2, color: c.light ? 'rgba(30,40,60,0.07)' : 'rgba(200,215,240,0.06)' }],
      vlines: [{ x: -1, color: c.muted, dash: [2, 3] }, { x: 1, color: c.muted, dash: [2, 3], label: T('geometric edge') }]
    });
    /* --- on-axis intensity vs L --- */
    var L0 = 0.05, L1 = 20, LF = S.zR * S.zR / S.lam * 1000;
    var vl = [{ x: S.zL, color: c.warn, dash: [1, 0], width: 1.6 }], q;
    for (q = 1; q <= 4; q++) { var Lq = LF / q; if (Lq > L0 && Lq < L1) vl.push({ x: Lq, color: q === 1 ? c.good : c.muted, dash: [3, 4], label: q <= 2 ? 'N_F=' + q : null, row: q === 1 ? 0 : 1 }); }
    var G = OV.plot(LAY.lp, {
      title: T('On-axis intensity vs. distance L'), xr: [L0, L1], yr: [0, 4.4], logx: true, xlabel: T('distance L (m)'), ylabel: T('I(0) / I₀'), padL: 46,
      curves: [{ fn: function (L) { if (disc) return 1; var s = Math.sin(PI * S.zR * S.zR / (S.lam * L) * 1000 / 2); return 4 * s * s; }, n: 1600, color: lc, width: 1.8 }],
      hlines: [{ y: 1, color: c.muted, dash: [4, 4] }],
      bands: [{ x0: LF, x1: L1, color: c.light ? 'rgba(30,140,90,0.07)' : 'rgba(70,209,158,0.07)' }],
      vlines: vl, markers: [{ x: S.zL, y: zI(0), color: c.warn }]
    });
    if (G.X(LF) < G.x1 - 60) OV.text(T('Fraunhofer region'), Math.min(G.x1 - 6, (Math.max(G.X(LF), G.x0) + G.x1) / 2), G.y0 + 36, c.good, 10.5, Math.max(G.X(LF), G.x0) > G.x1 - 120 ? 'right' : 'center', 'middle', '700');
    LAY.lpG = G;
  }
  /* the vibration curve (Vibrationskurve): phasor sum over the zones, with a weak obliquity decay */
  function drawVibration(x, y, w, h, nf, disc) {
    var c = OV.col(), ctx = OV.ctx, eps = 0.035, R = Math.min(w / 3.4, (h - 40) / 3.2), cx = x + w / 2, cy = y + 10 + (h - 30) / 2, i;
    OV.text(T('vibration curve'), cx, y + 2, c.muted, 11, 'center', 'middle', '700');
    function z(ph) { var d = Math.exp(-eps * ph); return [1 - Math.cos(ph) * d, -Math.sin(ph) * d]; }
    function toP(q) { return [cx - R + q[0] * R, cy - q[1] * R]; }
    var Phi = PI * nf, end = Phi + 60 * PI, n = 900, ptsA = [], ptsB = [];
    for (i = 0; i <= n; i++) { var ph = end * i / n; (ph <= Phi ? ptsA : ptsB).push(toP(z(ph))); }
    ptsB.unshift(toP(z(Phi)));
    ctx.globalAlpha = 0.9;
    OV.poly(ptsA, disc ? c.muted : O.lambdaCss(S.lam), disc ? 1 : 2, disc ? [2, 3] : null);
    OV.poly(ptsB, disc ? O.lambdaCss(S.lam) : c.muted, disc ? 1.6 : 1, disc ? null : [2, 3]);
    ctx.globalAlpha = 1;
    var o = toP([0, 0]), e = toP(z(Phi)), cen = toP([1, 0]);
    if (disc) OV.arrow(e[0], e[1], cen[0], cen[1], c.warn, 2.4, 10); else OV.arrow(o[0], o[1], e[0], e[1], c.warn, 2.4, 10);
    OV.dot(o[0], o[1], 2.5, c.text);
    OV.text(T('schematic, with obliquity'), cx, y + h - 6, c.muted, 10, 'center');
  }

  /* =========================================================================
     MAIN RENDER, OVERLAYS, READOUT
     ========================================================================= */
  function render() {
    if (state.mode !== 'diffraction') return;
    OV.begin(); layout();
    if (S.view === 'tank') drawTank();
    else if (S.view === 'fraun') drawFraun();
    else if (S.view === 'aper') drawAper();
    else if (S.view === 'rayl') drawRayl();
    else drawFres();
    overlays();
  }
  function overlays() {
    var v = S.view, p, narrow = OV.W < 700;
    if (v === 'tank') {
      setFormula((narrow ? '' : T('Huygens–Fresnel') + ': ') + '<b>U(P) = ∫ e^(ik₀r)/√(λr) · K(χ) dy′</b>' + (narrow ? '' : ' &nbsp;·&nbsp; ' + T('maxima at') + ' Δs = a·sinθ = mλ'));
      setStats(T('drag P behind the barrier · drag the screen · wheel: zoom'));
    } else if (v === 'fraun') {
      p = fPar();
      var f = p.kind === 'single' ? 'I(θ) = I₀ [sin(β)/β]², β = πb·sinθ/λ'
        : p.kind === 'double' ? 'I(θ) = I₀ cos²(πa·sinθ/λ) · [sin(β)/β]²'
        : p.kind === 'grating' ? 'I(θ) = I₀ [sin(β)/β]² · [sin(Nγ)/(N sinγ)]²' + (narrow ? '' : ', γ = πa·sinθ/λ')
        : 'I(θ) = I₀ [2J₁(x)/x]², x = k₀R·sinθ';
      setFormula('<b>' + f + '</b>' + (p.kind === 'grating' && S.fLight === 'doublet' && !narrow ? ' &nbsp;·&nbsp; ' + T('resolving power') + ' λ/Δλ = mN' : ''));
      setStats(T('drag in the graph: read off I(θ) · wheel: zoom'));
    } else if (v === 'aper') {
      setFormula((narrow ? '' : 'Fraunhofer: ') + '<b>U(u, v) ∝ ∬ f(x, y) e^(−i(ux + vy)) dx dy</b>' + (narrow ? '' : ' &nbsp;·&nbsp; u = k₀ sinθx' + (S.aBab ? ' &nbsp;·&nbsp; Babinet: U_hole + U_disc = U_free' : '')));
      setStats(T('drag the aperture to rotate it · wheel on the pattern: zoom'));
    } else if (v === 'rayl') {
      setFormula('Rayleigh: <b>δθ_min = 1.22 λ/D</b> &nbsp;·&nbsp; Sparrow: δθ = 0.95 λ/D' + (narrow ? '' : ' &nbsp;·&nbsp; I = I₁ + I₂ (' + T('Two point sources') + ')'));
      setStats(T('drag in the image or the dip graph to change the separation'));
    } else {
      setFormula('<b>N_F = R²/(λL)</b> &nbsp;·&nbsp; ' + (narrow ? '' : 'R_m = √(mλL) &nbsp;·&nbsp; ') + (S.zObs === 'disc' ? T('Poisson spot') + ': <b>I(0) = I₀</b>' : '<b>I(0) = 4I₀ sin²(πN_F/2)</b>'));
      setStats(T('drag the zone picture to change R · drag the L graph to move the screen'));
    }
    readout();
  }
  function readout() {
    if (!ctl.dfReadout) return;
    var rows = [], lam = lamUm(), ex = '', p;
    if (S.view === 'tank') {
      var Ls = screenL(), aps = tankApertures(), D = S.tAp === 'edge' ? NaN : aps[aps.length - 1][1] - aps[0][0];
      var Pp = probePoint(), V = probeVerdict(Pp), nF = (D / 2) * (D / 2) / (lam * Ls);
      rows.push(['λ', S.lam + ' nm']);
      if (S.tAp !== 'edge') rows.push(['b , a', fx(S.tb, 2) + ' µm , ' + (S.tAp === 'single' ? '—' : fx(effA(), 2) + ' µm')]);
      rows.push(['L', fx(Ls, 2) + ' µm']);
      if (isFinite(nF)) rows.push([T('Fresnel number N_F') + ' (D/2)²/(λL)', fx(nF, 2)]);
      rows.push([T('probe angle θ'), fx(V.theta, 2) + '°']);
      if (isFinite(V.q)) rows.push(['Δs / λ', fx(V.q, 3), true]);
      rows.push(['|U(P)|²', fx(tankAt(Pp[0], Pp[1], false).I, 4)]);
      rows.push([T('verdict'), V.label]);
      ex = S.tAp === 'edge' ? T('<b>Edge diffraction.</b> There is no aperture width here: the wavelets of the open half-plane add up along a Cornu spiral. In the shadow the intensity falls off smoothly; on the lit side it overshoots to 1.37 I₀ and oscillates around I₀.')
        : nF > 0.6 ? T('<b>Near field.</b> The screen is close: N_F = (D/2)²/(λL) is not small, so the Huygens sum (solid) differs from the Fraunhofer curve (dashed). Drag the screen further away or shrink the aperture to reach the far field.')
        : S.tAp === 'single' ? T('<b>Phasors.</b> Each wavelet arrives at P as a little arrow with phase k₀r. A single slit gives a chain of tiny arrows that bends into an arc; when the edge path difference is mλ the arc closes into m full circles and the sum is zero.')
        : S.tAp === 'grating' ? T('<b>Grating.</b> N phasors of equal length with a constant angle δ = 2πΔs/λ between neighbours. They all point the same way when Δs = mλ (principal maximum, I ∝ N²) and close into a regular polygon whenever Nδ is a multiple of 2π: N − 1 zeros and N − 2 secondary maxima between two principal maxima.')
        : T('<b>Huygens–Fresnel.</b> Every point of each opening is the source of a cylindrical wavelet e^(ikr)/√r (2-D). The picture behind the barrier is nothing but their sum; nothing else is put in. Where the wavelets from the two slits arrive with a path difference Δs = mλ they reinforce, at Δs = (m + ½)λ they cancel.');
    } else if (S.view === 'fraun') {
      p = fPar(); var rl = fRefLam();
      rows.push(['λ', S.fLight === 'mono' ? S.lam + ' nm' : S.fLight === 'white' ? '400–700 nm' : '589.0 / 589.6 nm']);
      if (p.kind === 'circle') {
        rows.push(['D', fx(p.D, 2) + ' µm']);
        rows.push([T('first dark ring sinθ = 1.22 λ/D'), fx(1.22 * rl / p.D, 4) + '  (' + fx(Math.asin(Math.min(1, 1.22 * rl / p.D)) * 180 / PI, 2) + '°)', true]);
      } else {
        rows.push(['b', fx(p.b, 2) + ' µm']);
        if (p.kind !== 'single') rows.push(['a', fx(p.a, 2) + ' µm']);
        if (p.kind === 'grating') rows.push(['N', '' + p.N]);
        rows.push([T('first zero sinθ = λ/b'), p.b > rl ? fx(rl / p.b, 4) : '—', p.kind === 'single']);
        if (p.kind !== 'single') {
          rows.push([T('fringe period λ/a'), fx(rl / p.a, 4), true]);
          rows.push([T('highest order m_max = a/λ'), '' + Math.floor(p.a / rl)]);
          var miss = [], m; for (m = 1; m <= Math.floor(p.a / rl) && miss.length < 4; m++) { var qb = m * p.b / p.a; if (Math.round(qb) !== 0 && Math.abs(qb - Math.round(qb)) < 0.03) miss.push('±' + m); }
          rows.push([T('missing orders'), miss.length ? miss.join(', ') : T('none')]);
        }
        if (p.kind === 'grating') rows.push([T('central peak width'), 'Δsinθ = 2λ/(Na) = ' + fx(2 * rl / (p.N * p.a), 5)]);
        if (p.kind === 'grating' && S.fLight === 'doublet') { rows.push([T('resolving power mN'), '' + (S.fm * p.N), true]); rows.push([T('needed λ/Δλ'), '982']); }
      }
      if (S.photons) rows.push([T('detections'), '' + PH.n]);
      ex = S.photons ? T('<b>Photon by photon.</b> Each detection is a single random event drawn from |ψ|² ∝ I(θ). After a few photons you see noise; after thousands the interference pattern. The wave decides where a photon may land, never where it will land.')
        : p.kind === 'grating' && S.fLight === 'doublet' ? T('<b>Resolving power.</b> The order m shifts by Δ(sinθ) = mΔλ/a, the peaks have a half-width λ/(Na). Both lines separate when mΔλ/a ≥ λ/(Na), i.e. λ/Δλ ≤ mN.')
        : S.fLight === 'white' ? T('<b>White light.</b> Every wavelength makes its own pattern scaled with λ. At the centre all colours coincide (white); elsewhere they separate, so a grating sorts light by colour, the basis of the grating spectrometer.')
        : p.kind === 'single' ? T('<b>Single slit.</b> Pair every wavelet of the upper half with one of the lower half, b/2 below it: when b·sinθ = λ each pair differs by λ/2 and cancels. Hence the zeros at b·sinθ = mλ and a central maximum twice as wide as the others.')
        : p.kind === 'double' ? T('<b>Double slit.</b> The amplitude is the product of an interference term cos(ua/2) and the diffraction term sin(bu/2)/(bu/2) (Gross 5.5.3). The fringes sit at a·sinθ = mλ; the single-slit envelope decides how bright they are, and kills an order where its zero falls on a fringe.')
        : p.kind === 'grating' ? T('<b>Grating.</b> With N slits the principal maxima stay at a·sinθ = mλ but get N times sharper and N² times brighter; in between lie N − 1 zeros and N − 2 weak secondary maxima. Resolving power λ/Δλ = mN: two lines are separated when the maximum of one falls on the first zero of the other.')
        : T('<b>Circular hole.</b> In polar coordinates the Fourier transform of a disc is a Bessel function: I = I₀(2J₁(x)/x)², x = k₀R sinθ. The first zero x = 3.83 gives sinθ = 1.22 λ/D: the size of the Airy disc limits every telescope and microscope.');
    } else if (S.view === 'aper') {
      var od = apData(false);
      rows.push(['D', fx(S.aD, 2) + ' µm']);
      rows.push(['λ', S.lam + ' nm']);
      rows.push([T('pattern scale λ/D'), fx(lam / S.aD, 4), true]);
      if (S.aShape === 'circle') rows.push([T('first zero') + ' 1.22 λ/D', fx(1.22 * lam / S.aD, 4)]);
      if (S.aShape === 'square' || S.aShape === 'rect') rows.push([T('first zero') + ' λ/D', fx(lam / S.aD, 4)]);
      rows.push([T('transmitted area'), fx(od.area, 2) + ' µm²']);
      rows.push(['FFT', '256 × 256, Δx = 0.25 µm']);
      ex = S.aBab ? T('<b>Babinet.</b> Hole and complementary disc together let the whole beam through: U_hole + U_disc = U_free. In the far field U_free is concentrated in the central spot, so everywhere else U_disc = −U_hole and the intensities are equal (Gross §5.4.8).')
        : T('<b>Fraunhofer = Fourier.</b> In the far field the amplitude in the direction (u, v) = k₀(sinθx, sinθy) is the 2-D Fourier transform of the aperture. Small apertures give large patterns, edges throw streaks perpendicular to themselves, and periodic structures give sharp spots.');
    } else if (S.view === 'rayl') {
      var d = dipOf(S.rSep, S.rRatio), sp = sparrowSep(S.rRatio), V2 = raylVerdict();
      rows.push([T('separation') + ' / (1.22 λ/D)', fx(S.rSep, 3), true]);
      rows.push([T('separation') + ' / (λ/D)', fx(1.22 * S.rSep, 3)]);
      rows.push([T('dip I_min/I_max'), d.two ? fx(d.dip, 3) : '—']);
      rows.push([T('Sparrow separation') + ' / (λ/D)', fx(1.22 * sp, 3)]);
      rows.push([T('verdict'), V2.text]);
      ex = V2.k === 'ok' ? T('<b>Rayleigh criterion.</b> Two incoherent sources add in INTENSITY. They count as resolved when the maximum of one Airy pattern falls on the first dark ring of the other: δθ_min = 1.22 λ/D. The profile then dips to 73.5 % between the peaks.')
        : V2.k === 'mid' ? T('<b>Below Rayleigh.</b> A shallow dip is still there; with a good detector (Sparrow criterion, 0.95 λ/D) two sources can still be told apart, but by eye they merge.')
        : T('<b>Unresolved.</b> The two Airy discs overlap into one elongated blob with no dip. A bigger aperture D (or a shorter λ) shrinks the discs: that is why telescopes are large and microscopes use blue light or electrons.');
    } else {
      var nf = NF(), disc = S.zObs === 'disc', s0 = Math.sin(PI * nf / 2);
      rows.push(['R', fx(S.zR, 2) + ' mm']);
      rows.push(['L', fx(S.zL, 3) + ' m']);
      rows.push([T('Fresnel number N_F'), fx(nf, 3), true]);
      rows.push([T('radius of zone 1') + ' √(λL)', fx(Math.sqrt(S.lam * 1e-9 * S.zL) * 1000, 3) + ' mm']);
      rows.push([T('on-axis I(0)/I₀ numeric'), fx(zI(0), 4)]);
      rows.push([disc ? T('Poisson spot') + ' I(0)/I₀' : T('closed form 4 sin²(πN_F/2)'), disc ? '1' : fx(4 * s0 * s0, 4)]);
      rows.push([T('Fraunhofer distance R²/λ'), fx(S.zR * S.zR / S.lam * 1000, 3) + ' m']);
      ex = disc ? T('<b>Poisson–Arago spot.</b> The disc blocks the first N_F zones; all remaining zones add up on the axis exactly like the unobstructed wave minus the blocked part, and the result has |U|² = I₀: a bright spot in the middle of the shadow, at every distance.')
        : nf < 0.6 ? T('<b>Fraunhofer limit.</b> For N_F ≪ 1 the hole is smaller than the first zone: all wavelets arrive almost in phase, the pattern is the Airy disc and only its size (∝ L) changes with distance.')
        : T('<b>Fresnel zones.</b> Seen from the axis point, the aperture splits into rings whose distances to P grow in steps of λ/2: R_m = √(mλL). Neighbouring zones contribute with opposite sign. An odd number of open zones gives a bright centre, an even number a dark one: I(0) = 4I₀ sin²(πN_F/2).');
    }
    ctl.dfReadout.innerHTML = OV.roGrid(rows) + '<div class="explain">' + ex + '</div>';
  }

  /* =========================================================================
     POINTER
     ========================================================================= */
  var drag = null, dragRef = null;
  function setSync(name, v) { var sc = ctl[name]; if (!sc) return; if (sc.set) sc.set(v); else K.syncSlider(sc, v); }
  var pointer = {
    down: function (x, y) {
      if (!LAY) return false;
      var v = S.view;
      if (v === 'tank') {
        var sx = tankToPx(screenL(), 0)[0];
        if (inRect(LAY.pr, x, y)) { drag = 'probeScreen'; pointer.move(x, y); return true; }
        if (inRect(LAY.sc, x, y)) {
          if (Math.abs(x - sx) < 9) { drag = 'screen'; return true; }
          if (x > LAY.bx + 2) { drag = 'probe'; pointer.move(x, y); return true; }
        }
        return false;
      }
      if (v === 'fraun' && LAY.G && inRect(LAY.pl, x, y)) { drag = 'fcur'; pointer.move(x, y); return true; }
      if (v === 'aper' && LAY.apSq && inRect(LAY.ap, x, y)) {
        var cxa = LAY.apSq.x + LAY.apSq.s / 2, cya = LAY.apSq.y + LAY.apSq.s / 2;
        drag = 'rot'; dragRef = { a: Math.atan2(y - cya, x - cxa), rot: S.aRot }; return true;
      }
      if (v === 'rayl') {
        if (LAY.imgSq && inRect(LAY.img, x, y)) { drag = 'rsepImg'; pointer.move(x, y); return true; }
        if (LAY.dipG && inRect(LAY.dip, x, y)) { drag = 'rsepG'; pointer.move(x, y); return true; }
      }
      if (v === 'fres') {
        if (LAY.zone && inRect(LAY.zn, x, y)) { drag = 'zR'; dragRef = { r: Math.max(8, Math.hypot(x - LAY.zone.cx, y - LAY.zone.cy)), R: S.zR }; return true; }
        if (LAY.lpG && inRect(LAY.lp, x, y)) { drag = 'zL'; pointer.move(x, y); return true; }
      }
      return false;
    },
    move: function (x, y) {
      if (!drag) return;
      if (drag === 'screen') { S.tL = clamp(tankToW(x, y)[0], 0.6, LAY.xmax - 0.12); setSync('dfTL', +S.tL.toFixed(2)); render(); }
      else if (drag === 'probe') { var w = tankToW(x, y); S.probe.x = w[0] >= screenL() - 0.25 ? null : w[0]; S.probe.y = w[1]; render(); }
      else if (drag === 'probeScreen') { S.probe.x = null; S.probe.y = tankToW(x, y)[1]; render(); }
      else if (drag === 'fcur') { S.fCur = clamp(LAY.G.iX(x), -fXr(), fXr()); render(); }
      else if (drag === 'rot') {
        var cxa = LAY.apSq.x + LAY.apSq.s / 2, cya = LAY.apSq.y + LAY.apSq.s / 2, a = Math.atan2(y - cya, x - cxa);
        var r = dragRef.rot - (a - dragRef.a) * 180 / PI; r = ((r % 180) + 180) % 180;
        S.aRot = Math.round(r); setSync('dfARot', S.aRot); render();
      } else if (drag === 'rsepImg') {
        /* inverse of raylWindow(): the window widens with the separation, so solve for the source under the pointer */
        var sq = LAY.imgSq, f = Math.min(0.99, Math.abs((x - (sq.x + sq.s / 2)) / (sq.s / 2))), u = Math.max(2.4 * f, 1.9 * f / (1 - f));
        S.rSep = clamp(+(u / 0.61).toFixed(3), 0.3, 2.5); setSync('dfRSep', S.rSep); render();
      } else if (drag === 'rsepG') { S.rSep = clamp(+LAY.dipG.iX(x).toFixed(3), 0.3, 2.5); setSync('dfRSep', S.rSep); render(); }
      else if (drag === 'zR') {
        var rr = Math.hypot(x - LAY.zone.cx, y - LAY.zone.cy);
        S.zR = clamp(+(dragRef.R * rr / dragRef.r).toPrecision(3), 0.2, 2.5); setSync('dfZR', S.zR); render();
      } else if (drag === 'zL') { S.zL = clamp(+LAY.lpG.iX(x).toPrecision(3), 0.05, 20); setSync('dfZL', S.zL); render(); }
    },
    up: function () { drag = null; },
    hover: function (x, y) {
      if (!LAY) return 'default';
      var v = S.view;
      if (v === 'tank') {
        if (inRect(LAY.pr, x, y)) return 'ns-resize';
        if (inRect(LAY.sc, x, y)) { if (Math.abs(x - tankToPx(screenL(), 0)[0]) < 9) return 'ew-resize'; if (x > LAY.bx) return 'crosshair'; }
        return 'default';
      }
      if (v === 'fraun' && inRect(LAY.pl, x, y)) return 'crosshair';
      if (v === 'aper' && inRect(LAY.ap, x, y)) return 'grab';
      if (v === 'rayl' && (inRect(LAY.img, x, y) || inRect(LAY.dip, x, y))) return 'ew-resize';
      if (v === 'fres' && (inRect(LAY.zn, x, y) || inRect(LAY.lp, x, y))) return inRect(LAY.zn, x, y) ? 'nwse-resize' : 'ew-resize';
      return 'default';
    },
    wheel: function (x, y, dy) {
      var f = dy > 0 ? 1 / 1.12 : 1.12;
      if (S.view === 'tank' && inRect(LAY.sc, x, y)) { S.tZoom = clamp(S.tZoom * f, 0.5, 3); render(); }
      else if (S.view === 'fraun' && inRect(LAY.pl, x, y)) { S.fZoom = clamp(S.fZoom * f, 0.25, 40); render(); }
      else if (S.view === 'aper' && inRect(LAY.pat, x, y)) { S.aZoom = clamp(S.aZoom * f, 0.5, 4); render(); }
    }
  };

  /* =========================================================================
     PANEL
     ========================================================================= */
  /* slider on a logarithmic scale with the same look as K.sliderCtl */
  function logSlider(min, max, val, on, integer) {
    var lmin = Math.log(min), lmax = Math.log(max);
    function toT(v) { return Math.round(1000 * (Math.log(v) - lmin) / (lmax - lmin)); }
    function rnd(v) { return integer ? Math.round(v) : +v.toPrecision(3); }
    function fromT(t) { return rnd(Math.exp(lmin + (lmax - lmin) * t / 1000)); }
    var out = mk('input', { type: 'text', 'class': 'sl-val', value: fmt(val), inputmode: 'decimal', spellcheck: 'false' });
    var s = mk('input', { type: 'range', min: 0, max: 1000, step: 1, value: toT(val), 'class': 'sl' });
    s.addEventListener('input', function () { var v = fromT(+s.value); out.value = fmt(v); on(v); });
    out.addEventListener('input', function () { var v = K.evalNum(out.value); if (isFinite(v) && v > 0) { v = rnd(clamp(v, min, max)); s.value = toT(v); on(v); } });
    out.addEventListener('change', function () { var v = K.evalNum(out.value); out.value = fmt(isFinite(v) && v > 0 ? rnd(clamp(v, min, max)) : fromT(+s.value)); });
    out.addEventListener('keydown', function (e) { if (e.key === 'Enter') out.blur(); });
    return { node: mk('div', { 'class': 'slider' }, [s, out]), input: s, out: out, set: function (v) { s.value = toT(v); if (document.activeElement !== out) out.value = fmt(v); } };
  }

  var PRESETS = {
    tank: [
      { name: 'Young double slit', s: { tAp: 'double', tb: 0.45, ta: 2.0, lam: 532, tL: 11 }, desc: 'Two narrow slits act as coherent point sources: bright fringes where Δs = a·sinθ = mλ, dark ones where Δs = (m + ½)λ. Drag the probe P anywhere behind the barrier or click the screen profile.' },
      { name: 'Single slit', s: { tAp: 'single', tb: 1.6, lam: 532, tL: 11 }, desc: 'The central maximum is twice as wide as the side maxima. P sits on the first minimum: the path difference between the two edges is exactly λ, so the slit splits into two halves that cancel pairwise and the phasor chain closes into a full circle.' },
      { name: 'Grating N = 4', s: { tAp: 'grating', tN: 4, tb: 0.3, ta: 1.3, lam: 532, tL: 12 }, desc: 'Four slits: sharp principal maxima at a·sinθ = mλ and N − 2 = 2 weak secondary maxima in between. At every zero the four phasors close into a polygon. Close to the grating the field forms a Talbot carpet (self-images); raise N to see it.' },
      { name: 'Wide slit, near field', s: { tAp: 'single', tb: 3.6, lam: 532, tL: 6 }, desc: 'A slit many wavelengths wide, with the screen close: Fresnel number N_F ≈ 1, so the screen shows a blurred geometric image with edge ripples, not the sinc² of the far field. Drag the screen away and compare with the dashed Fraunhofer curve.' },
      { name: 'Straight edge', s: { tAp: 'edge', lam: 532, tL: 10 }, desc: 'A half-plane: light bends into the geometric shadow (below) and the lit side shows fringes rising up to 1.37 I₀. The dashed curve is the Fresnel-integral result; the phasor chain is half a Cornu spiral.' },
      { name: 'Red vs. blue', s: { tAp: 'double', tb: 0.45, ta: 2.0, lam: 650, tL: 11 }, desc: 'The same double slit in red light (650 nm): longer waves, wider fringe spacing Δy ≈ Lλ/a. Switch to 450 nm and watch the fringes close up.' }
    ],
    fraun: [
      { name: 'Single slit', s: { fAp: 'single', fb: 5, fLight: 'mono', lam: 532, photons: false, fZoom: 1 }, desc: 'sinc²: the side maxima carry only 4.7 % and 1.7 % of the central intensity (raise the exposure to see them in the screen image). Zeros at b·sinθ = mλ, m ≠ 0.' },
      { name: 'Double slit a = 3b', s: { fAp: 'double', fb: 4, fa: 12, fLight: 'mono', lam: 532, photons: false, fZoom: 1 }, desc: 'cos² fringes under the sinc² envelope (Gross Abb. 5.23). Every third order is missing: the fringe maxima at a·sinθ = 3λ fall exactly on the envelope zero b·sinθ = λ.' },
      { name: 'Grating N = 5', s: { fAp: 'grating', fb: 2.5, fa: 10, fN: 5, fLight: 'mono', lam: 532, photons: false, fZoom: 1 }, desc: 'Principal maxima where a·sinθ = mλ; between two of them N − 1 = 4 zeros and N − 2 = 3 secondary maxima. Raise N: the principal maxima get sharper (width ∝ 1/N) while their positions stay.' },
      { name: 'White-light grating', s: { fAp: 'grating', fb: 0.8, fa: 2.5, fN: 40, fLight: 'white', photons: false, fZoom: 1, fExpo: 2 }, desc: 'Each order is a rainbow: violet is diffracted least, red most (sinθ = mλ/a). Only the zeroth order stays white; the 2nd and 3rd orders already overlap.' },
      { name: 'Sodium doublet', s: { fAp: 'grating', fb: 1.2, fa: 3.33, fN: 400, fLight: 'doublet', fm: 1, photons: false, fZoom: 1 }, desc: 'λ/Δλ = 589.3/0.6 ≈ 982 is needed. With N = 400 illuminated lines the doublet is NOT resolved in 1st order (mN = 400); go to order m = 3 (mN = 1200) or raise N.' },
      { name: 'Circular hole (Airy)', s: { fAp: 'circle', fD: 10, fLight: 'mono', lam: 532, photons: false, fZoom: 1, fExpo: 3 }, desc: 'The Airy disc: (2J₁(x)/x)² with x = k₀R sinθ. 84 % of the light lands inside the first dark ring at sinθ = 1.22 λ/D.' },
      { name: 'Photon by photon', s: { fAp: 'double', fb: 4, fa: 12, fLight: 'mono', lam: 532, photons: true, pRate: 3, fZoom: 1 }, desc: 'Single photons land at random places; only the statistics of many builds the fringes (Gross §10.4.2). No photon ever lands at a zero of I(θ): each photon "interferes with itself".' }
    ],
    aper: [
      { name: 'Circle → Airy', s: { aShape: 'circle', aD: 8, aRot: 0, aBab: false }, desc: 'A round hole gives rings: the Airy pattern, first dark ring at sinθ = 1.22 λ/D. Shrink the hole: the rings grow.' },
      { name: 'Square → cross', s: { aShape: 'square', aD: 7, aRot: 0, aBab: false }, desc: 'A square transmits sinc(u)·sinc(v): a bright cross along the two edge directions. Rotate the square and the cross turns with it.' },
      { name: 'Rectangle', s: { aShape: 'rect', aD: 9, aRot: 0, aBab: false }, desc: 'The long side gives the NARROW direction of the pattern: Fourier partners are reciprocal (Δx·Δu ≈ 2π).' },
      { name: 'Two holes', s: { aShape: 'holes', aD: 10, aRot: 0, aBab: false }, desc: 'Two holes = one hole convolved with two δ-peaks, so the pattern is the Airy pattern MULTIPLIED by cos² fringes (Young with round holes, Gross Abb. 5.25).' },
      { name: 'Hexagon → star', s: { aShape: 'hexagon', aD: 8, aRot: 0, aBab: false }, desc: 'Each pair of parallel edges throws a streak perpendicular to itself: three edge directions give a six-armed star.' },
      { name: 'Triangle', s: { aShape: 'triangle', aD: 9, aRot: 0, aBab: false }, desc: 'Three edges, but SIX arms: |FT|² of a real aperture is always point-symmetric, so the far field cannot tell the triangle from its upside-down copy.' },
      { name: 'Grid of holes', s: { aShape: 'grid', aD: 14, aRot: 0, aBab: false }, desc: 'A periodic grid of holes: the pattern is a lattice of sharp spots (the reciprocal lattice) under the envelope of a single hole.' },
      { name: 'Babinet', s: { aShape: 'circle', aD: 6, aRot: 0, aBab: true }, desc: 'A disc instead of a hole: away from the centre the pattern is IDENTICAL, because the two fields add up to the unobstructed beam, which is zero everywhere except in the central spot.' }
    ],
    rayl: [
      { name: 'Rayleigh limit', s: { rSep: 1, rRatio: 1 }, desc: 'The maximum of one Airy pattern falls on the first dark ring of the other: δθ = 1.22 λ/D. The sum has a dip to 73.5 % between the peaks; just enough for the eye.' },
      { name: 'Sparrow limit', s: { rSep: -1, rRatio: 1 }, desc: 'At 0.95 λ/D the dip just vanishes: the curvature at the midpoint is zero. Below this no measurement of the profile shape alone shows two sources.' },
      { name: 'Clearly resolved', s: { rSep: 2, rRatio: 1 }, desc: 'Twice the Rayleigh distance: two separate Airy discs with a deep gap.' },
      { name: 'Unresolved', s: { rSep: 0.5, rRatio: 1 }, desc: 'Half the Rayleigh distance: one slightly elongated blob, no dip at all.' },
      { name: 'Unequal stars', s: { rSep: 1.3, rRatio: 0.3 }, desc: 'A bright star with a faint companion (30 %): the companion hides in the first bright ring of its neighbour; resolution gets harder.' }
    ],
    fres: [
      { name: 'One zone: bright', s: { zObs: 'aperture', zR: 1, nf: 1 }, desc: 'Exactly the first Fresnel zone is open (N_F = 1): all its wavelets arrive within half a period, the phasors form a half circle and the centre is 4× brighter than without the hole.' },
      { name: 'Two zones: dark', s: { zObs: 'aperture', zR: 1, nf: 2 }, desc: 'Two zones open (N_F = 2): the second cancels the first, the centre of the pattern is DARK although the hole is wider. A purely wave-optical effect.' },
      { name: 'Poisson–Arago spot', s: { zObs: 'disc', zR: 1, nf: 4 }, desc: 'Behind an opaque disc the centre of the shadow is bright, as bright as without the disc (Poisson predicted it to refute Fresnel; Arago saw it, Gross §5.3.1). Only the zones outside the disc contribute and they all add up in phase on the axis.' },
      { name: 'Far field N_F ≪ 1', s: { zObs: 'aperture', zR: 0.5, nf: 0.25 }, desc: 'Far away the hole covers only a fraction of the first zone: Fraunhofer regime, the pattern is the Airy disc and the on-axis intensity falls as (πN_F)² ∝ 1/L².' },
      { name: 'Many zones', s: { zObs: 'aperture', zR: 1.5, nf: 15.3 }, desc: 'Close to the hole many zones are open: the screen shows almost the geometric shadow with fine edge ripples, and the centre still flips between bright and dark as L changes.' }
    ]
  };
  function applyPreset(pr) {
    var k, s = pr.s;
    for (k in s) if (s.hasOwnProperty(k) && k !== 'nf') S[k] = s[k];
    if (S.view === 'tank') { S.probe = { x: null, y: null }; S.tZoom = 1; }
    if (S.view === 'rayl' && s.rSep < 0) S.rSep = +sparrowSep(1).toFixed(3);
    if (s.nf) S.zL = +(S.zR * S.zR / (S.lam * s.nf) * 1000).toPrecision(4);
    if (S.view === 'fraun') { S.fCur = null; if (S.photons) { clearPhotons(); S.play.fraun = true; } }
    syncAll(); syncPlay();
    ctl.dfDesc.innerHTML = '<b>' + T(pr.name) + '</b>: ' + T(pr.desc);
    render();
  }
  function fillPresets() {
    var pb = ctl.dfPresets; if (!pb) return;
    pb.innerHTML = '';
    PRESETS[S.view].forEach(function (p) { pb.appendChild(button(p.name, 'preset', function () { applyPreset(p); })); });
    ctl.dfDesc.innerHTML = '';
  }
  function syncAll() {
    setSync('dfLam', S.lam);
    if (ctl.dfTAp) ctl.dfTAp.setVal(S.tAp);
    setSync('dfTb', S.tb); setSync('dfTa', S.ta); setSync('dfTN', S.tN); setSync('dfTL', S.tL);
    if (ctl.dfFAp) ctl.dfFAp.setVal(S.fAp);
    setSync('dfFb', S.fb); setSync('dfFa', S.fa); setSync('dfFN', S.fN); setSync('dfFD', S.fD); setSync('dfFm', S.fm); setSync('dfFExpo', S.fExpo); setSync('dfPRate', S.pRate);
    if (ctl.dfFLight) ctl.dfFLight.value = S.fLight;
    if (ctl.dfPhot) ctl.dfPhot.checked = S.photons;
    if (ctl.dfAShape) ctl.dfAShape.value = S.aShape;
    setSync('dfAD', S.aD); setSync('dfARot', S.aRot);
    if (ctl.dfABab) ctl.dfABab.checked = S.aBab;
    setSync('dfRSep', S.rSep); setSync('dfRRatio', S.rRatio);
    if (ctl.dfZObs) ctl.dfZObs.setVal(S.zObs);
    setSync('dfZR', S.zR); setSync('dfZL', S.zL);
    updateVisibility();
  }
  function chk(label, key, after) {
    var node = checkbox(label, S[key], function (v) { S[key] = v; if (after) after(v); render(); });
    return { node: node, input: node.querySelector('input') };
  }
  function updateVisibility() {
    var v = S.view, sec = ctl.dfSecs;
    if (!sec) return;
    var k; for (k in sec) if (sec.hasOwnProperty(k)) sec[k].style.display = k === v ? '' : 'none';
    var p = S.fAp;
    if (ctl.dfRowFb) ctl.dfRowFb.style.display = p === 'circle' ? 'none' : '';
    if (ctl.dfRowFa) ctl.dfRowFa.style.display = p === 'double' || p === 'grating' ? '' : 'none';
    if (ctl.dfRowFN) ctl.dfRowFN.style.display = p === 'grating' ? '' : 'none';
    if (ctl.dfRowFD) ctl.dfRowFD.style.display = p === 'circle' ? '' : 'none';
    if (ctl.dfRowFm) ctl.dfRowFm.style.display = p === 'grating' && S.fLight === 'doublet' ? '' : 'none';
    if (ctl.dfRowPRate) ctl.dfRowPRate.style.display = S.photons ? '' : 'none';
    if (ctl.dfRowTa) ctl.dfRowTa.style.display = S.tAp === 'double' || S.tAp === 'grating' ? '' : 'none';
    if (ctl.dfRowTb) ctl.dfRowTb.style.display = S.tAp === 'edge' ? 'none' : '';
    if (ctl.dfRowTN) ctl.dfRowTN.style.display = S.tAp === 'grating' ? '' : 'none';
    if (ctl.dfRowLam) ctl.dfRowLam.style.display = v === 'fraun' && S.fLight !== 'mono' ? 'none' : '';
  }
  function buildPanel() {
    var panel = mk('div', { 'class': 'panel-body' });
    panel.appendChild(mk('div', { 'class': 'note', html: T('Every point of an opening sends out a wavelet; the pattern behind it is their <b>coherent sum</b>. Follow it from the ripple tank to the far field (Fraunhofer = Fourier transform), to resolving power and to Fresnel zones.') }));
    ctl.dfView = OV.seg([{ v: 'tank', label: 'Tank' }, { v: 'fraun', label: 'Fraunhofer' }, { v: 'aper', label: '2-D / FT' }, { v: 'rayl', label: 'Rayleigh' }, { v: 'fres', label: 'Fresnel' }], S.view, function (v) {
      S.view = v; fillPresets(); updateVisibility(); syncPlay(); render();
    });
    ctl.dfView.style.flexWrap = 'wrap';
    panel.appendChild(field('View', ctl.dfView));
    panel.appendChild(sectionTitle('Presets'));
    ctl.dfPresets = mk('div', { 'class': 'presets' });
    panel.appendChild(ctl.dfPresets);
    ctl.dfDesc = mk('div', { 'class': 'preset-desc' });
    panel.appendChild(ctl.dfDesc);

    /* light (shared) */
    panel.appendChild(sectionTitle('Light'));
    ctl.dfLam = sliderCtl(380, 750, 1, S.lam, function (v) { S.lam = v; render(); });
    ctl.dfRowLam = field('wavelength λ (nm), sets the colour', ctl.dfLam.node);
    panel.appendChild(ctl.dfRowLam);

    var secs = {};
    /* --- tank --- */
    var st = secs.tank = mk('div');
    st.appendChild(sectionTitle('Slits'));
    ctl.dfTAp = OV.seg([{ v: 'single', label: 'single' }, { v: 'double', label: 'double' }, { v: 'grating', label: 'grating' }, { v: 'edge', label: 'edge' }], S.tAp, function (v) { S.tAp = v; S.probe = { x: null, y: null }; updateVisibility(); render(); });
    st.appendChild(field('', ctl.dfTAp));
    ctl.dfTb = sliderCtl(0.1, 4, 0.01, S.tb, function (v) { S.tb = v; render(); });
    ctl.dfRowTb = field('slit width b (µm)', ctl.dfTb.node); st.appendChild(ctl.dfRowTb);
    ctl.dfTa = sliderCtl(0.5, 5, 0.01, S.ta, function (v) { S.ta = v; render(); });
    ctl.dfRowTa = field('slit spacing a (µm)', ctl.dfTa.node); st.appendChild(ctl.dfRowTa);
    ctl.dfTN = sliderCtl(2, 8, 1, S.tN, function (v) { S.tN = v; render(); });
    ctl.dfRowTN = field('number of slits N', ctl.dfTN.node); st.appendChild(ctl.dfRowTN);
    ctl.dfTL = sliderCtl(1, 16, 0.05, S.tL, function (v) { S.tL = v; render(); });
    st.appendChild(field('screen distance L (µm)', ctl.dfTL.node));
    st.appendChild(sectionTitle('Display'));
    st.appendChild(field('Tank shows', select([{ v: 'field', label: 'field (snapshot, animated)' }, { v: 'intensity', label: 'intensity (time average)' }], S.tShow, function (v) { S.tShow = v; render(); })));
    st.appendChild(field('', chk('obliquity factor (1 + cos χ)/2', 'tOblq').node));
    st.appendChild(field('', chk('phasor diagram at P', 'tPhasor').node));
    st.appendChild(field('', chk('Fraunhofer prediction on the screen', 'tFraun').node));

    /* --- Fraunhofer --- */
    var sf = secs.fraun = mk('div');
    sf.appendChild(sectionTitle('Aperture'));
    ctl.dfFAp = OV.seg([{ v: 'single', label: 'single' }, { v: 'double', label: 'double' }, { v: 'grating', label: 'grating' }, { v: 'circle', label: 'circle' }], S.fAp, function (v) { S.fAp = v; S.fCur = null; updateVisibility(); render(); });
    sf.appendChild(field('', ctl.dfFAp));
    ctl.dfFb = sliderCtl(0.3, 30, 0.05, S.fb, function (v) { S.fb = v; render(); });
    ctl.dfRowFb = field('slit width b (µm)', ctl.dfFb.node); sf.appendChild(ctl.dfRowFb);
    ctl.dfFa = sliderCtl(0.8, 60, 0.05, S.fa, function (v) { S.fa = v; render(); });
    ctl.dfRowFa = field('grating constant a (µm)', ctl.dfFa.node); sf.appendChild(ctl.dfRowFa);
    ctl.dfFN = logSlider(2, 3000, S.fN, function (v) { S.fN = v; render(); }, true);
    ctl.dfRowFN = field('illuminated lines N', ctl.dfFN.node); sf.appendChild(ctl.dfRowFN);
    ctl.dfFD = sliderCtl(1, 40, 0.1, S.fD, function (v) { S.fD = v; render(); });
    ctl.dfRowFD = field('hole diameter D = 2R (µm)', ctl.dfFD.node); sf.appendChild(ctl.dfRowFD);
    sf.appendChild(sectionTitle('Spectrum'));
    ctl.dfFLight = select([{ v: 'mono', label: 'monochromatic' }, { v: 'white', label: 'white light' }, { v: 'doublet', label: 'sodium doublet 589.0 / 589.6 nm' }], S.fLight, function (v) { S.fLight = v; updateVisibility(); render(); });
    sf.appendChild(field('', ctl.dfFLight));
    ctl.dfFm = sliderCtl(1, 4, 1, S.fm, function (v) { S.fm = v; render(); });
    ctl.dfRowFm = field('order m for the doublet zoom', ctl.dfFm.node); sf.appendChild(ctl.dfRowFm);
    sf.appendChild(sectionTitle('Display'));
    sf.appendChild(field('x axis', select([{ v: 'sin', label: 'sin θ' }, { v: 'deg', label: 'angle θ (°)' }], S.fAxis, function (v) { S.fAxis = v; S.fCur = null; render(); })));
    ctl.dfFExpo = logSlider(0.2, 100, S.fExpo, function (v) { S.fExpo = v; render(); }, false);
    sf.appendChild(field('exposure of the screen image', ctl.dfFExpo.node));
    sf.appendChild(field('', chk('single-slit envelope', 'fEnv').node));
    var ph = chk('photon by photon', 'photons', function (v) { if (v) { clearPhotons(); S.play.fraun = true; } updateVisibility(); syncPlay(); });
    ctl.dfPhot = ph.input; sf.appendChild(field('', ph.node));
    ctl.dfPRate = logSlider(1, 400, S.pRate, function (v) { S.pRate = v; }, true);
    ctl.dfRowPRate = mk('div', {}, [field('photons per frame', ctl.dfPRate.node), button('Clear photons', 'wide', function () { clearPhotons(); render(); })]);
    sf.appendChild(ctl.dfRowPRate);

    /* --- 2-D apertures --- */
    var sa = secs.aper = mk('div');
    sa.appendChild(sectionTitle('Aperture'));
    ctl.dfAShape = select([{ v: 'circle', label: 'circle' }, { v: 'square', label: 'square' }, { v: 'rect', label: 'rectangle 2:1' }, { v: 'slit', label: 'slit' }, { v: 'holes', label: 'two holes' },
      { v: 'triangle', label: 'triangle' }, { v: 'hexagon', label: 'hexagon' }, { v: 'ring', label: 'ring' }, { v: 'grid', label: 'grid of holes' }], S.aShape, function (v) { S.aShape = v; render(); });
    sa.appendChild(field('Shape', ctl.dfAShape));
    ctl.dfAD = sliderCtl(3, 16, 0.1, S.aD, function (v) { S.aD = v; render(); });
    sa.appendChild(field('aperture size D (µm)', ctl.dfAD.node));
    ctl.dfARot = sliderCtl(0, 180, 1, S.aRot, function (v) { S.aRot = v; render(); });
    sa.appendChild(field('rotation (°)', ctl.dfARot.node));
    var bb = chk('Babinet: complementary screen', 'aBab'); ctl.dfABab = bb.input; sa.appendChild(field('', bb.node));
    sa.appendChild(field('', chk('logarithmic intensity', 'aLog').node));
    sa.appendChild(field('dynamic range (decades)', sliderCtl(2, 7, 0.5, S.aDec, function (v) { S.aDec = v; render(); }).node));

    /* --- Rayleigh --- */
    var sr = secs.rayl = mk('div');
    sr.appendChild(sectionTitle('Two point sources'));
    ctl.dfRSep = sliderCtl(0.3, 2.5, 0.005, S.rSep, function (v) { S.rSep = v; render(); });
    sr.appendChild(field('separation (units of 1.22 λ/D)', ctl.dfRSep.node));
    ctl.dfRRatio = sliderCtl(0.1, 1, 0.01, S.rRatio, function (v) { S.rRatio = v; render(); });
    sr.appendChild(field('brightness of the 2nd source', ctl.dfRRatio.node));

    /* --- Fresnel --- */
    var sz = secs.fres = mk('div');
    sz.appendChild(sectionTitle('Obstacle'));
    ctl.dfZObs = OV.seg([{ v: 'aperture', label: 'circular hole' }, { v: 'disc', label: 'circular disc' }], S.zObs, function (v) { S.zObs = v; render(); });
    sz.appendChild(field('', ctl.dfZObs));
    ctl.dfZR = sliderCtl(0.2, 2.5, 0.01, S.zR, function (v) { S.zR = v; render(); });
    sz.appendChild(field('radius R (mm)', ctl.dfZR.node));
    ctl.dfZL = logSlider(0.05, 20, S.zL, function (v) { S.zL = v; render(); }, false);
    sz.appendChild(field('distance L to the screen (m)', ctl.dfZL.node));
    sz.appendChild(field('', chk('draw the Fresnel zones', 'zZones').node));

    ctl.dfSecs = secs;
    for (var k in secs) if (secs.hasOwnProperty(k)) panel.appendChild(secs[k]);
    ctl.dfPlay = button('❚❚ Pause', 'wide active', togglePlay);
    panel.appendChild(ctl.dfPlay);
    panel.appendChild(sectionTitle('Numbers'));
    ctl.dfReadout = mk('div', { 'class': 'readout' });
    panel.appendChild(ctl.dfReadout);
    fillPresets();
    updateVisibility();
    return panel;
  }
  function playLabel() {
    return S.view === 'tank' ? '▶ Animate' : S.view === 'fraun' ? '▶ Emit photons' : S.view === 'aper' ? '▶ Sweep size' : S.view === 'rayl' ? '▶ Sweep separation' : '▶ Sweep L';
  }
  function syncPlay() {
    if (!ctl.dfPlay) return;
    var on = S.play[S.view];
    ctl.dfPlay.textContent = on ? T('❚❚ Pause') : T(playLabel());
    ctl.dfPlay.classList.toggle('active', !!on);
    ctl.dfPlay.style.display = S.view === 'fraun' && !S.photons ? 'none' : '';
  }
  function togglePlay() {
    if (S.view === 'fraun' && !S.photons) { S.photons = true; if (ctl.dfPhot) ctl.dfPhot.checked = true; clearPhotons(); S.play.fraun = true; updateVisibility(); }
    else S.play[S.view] = !S.play[S.view];
    syncPlay(); render();
  }
  function frame() {
    var v = S.view;
    if (!S.play[v]) return;
    if (v === 'tank') S.t += 0.014;
    else if (v === 'fraun') { if (!S.photons) return; emitPhotons(Math.round(S.pRate)); }
    else if (v === 'aper') { S.aPh += 0.025; S.aD = +(3.5 * Math.pow(15 / 3.5, 0.5 + 0.5 * Math.sin(S.aPh))).toFixed(2); setSync('dfAD', S.aD); }
    else if (v === 'rayl') { S.rPh += 0.012; S.rSep = +(1.2 + 0.85 * Math.sin(S.rPh)).toFixed(3); setSync('dfRSep', S.rSep); }
    else { S.zPh += 0.006; var nf = Math.exp(Math.log(0.4) + (Math.log(9) - Math.log(0.4)) * (0.5 + 0.5 * Math.sin(S.zPh))); S.zL = +(S.zR * S.zR / (S.lam * nf) * 1000).toPrecision(4); setSync('dfZL', S.zL); }
    render();
  }

  /* ---- help + tests ------------------------------------------------------- */
  OV.addHelp(
    '<h3>Diffraction (Beugung)</h3>' +
    '<p><b>Ripple tank.</b> A plane wave hits a barrier with slits (or an edge). Behind it the field is computed as an explicit Huygens–Fresnel sum of cylindrical wavelets e<sup>ikr</sup>/√r from points spread over every opening. Drag the <b>screen</b> line to change L, drag the probe <b>P</b> anywhere: the rays from the slits show the path difference Δs, the verdict says maximum or minimum, and the inset shows the phasor chain. The profile on the right compares the sum with the Fraunhofer formula; close to the slits (large Fresnel number) they differ.</p>' +
    '<p><b>Fraunhofer.</b> I(θ) for single slit (sinc²), double slit (cos²·sinc², envelope dashed), grating (N − 2 secondary maxima, missing orders) and circular hole (Airy). The screen image below uses a film-like response; raise the exposure to see weak maxima. <b>White light</b> turns grating orders into rainbows; the <b>sodium doublet</b> zoom shows when λ/Δλ = mN is reached. <b>Photon by photon</b> draws single detections from I(θ).</p>' +
    '<p><b>2-D / FT.</b> The far field of a 2-D aperture is |Fourier transform|² (FFT on 256²). Drag the aperture to rotate it, change its size (pattern ∝ 1/size), switch on <b>Babinet</b> for the complementary screen.</p>' +
    '<p><b>Rayleigh.</b> Two incoherent point sources imaged through a round aperture; drag to change their separation in units of 1.22 λ/D and watch the dip (Rayleigh 73.5 %, Sparrow: no dip).</p>' +
    '<p><b>Fresnel.</b> A round hole or disc at distance L: N_F = R²/(λL) zones are open; the screen image comes from a numerical Fresnel–Kirchhoff (Hankel) integral. Odd zone numbers give a bright centre, even ones a dark one; behind a disc there is always the Poisson–Arago spot.</p>',
    '<h3>Beugung</h3>' +
    '<p><b>Wellenwanne.</b> Eine ebene Welle trifft auf eine Blende mit Spalten (oder eine Kante). Dahinter wird das Feld als explizite Huygens-Fresnel-Summe von Zylinderwellen e<sup>ikr</sup>/√r berechnet, ausgehend von Punkten, die über jede Öffnung verteilt sind. Ziehe die <b>Schirm</b>-Linie, um L zu ändern, und den Messpunkt <b>P</b> beliebig: Die Strahlen von den Spalten zeigen den Gangunterschied Δs, der Befund sagt Maximum oder Minimum, und der Einschub zeigt die Zeigerkette. Das Profil rechts vergleicht die Summe mit der Fraunhofer-Formel; nahe an den Spalten (große Fresnel-Zahl) weichen sie ab.</p>' +
    '<p><b>Fraunhofer.</b> I(θ) für Einzelspalt (sinc²), Doppelspalt (cos²·sinc², Einhüllende gestrichelt), Gitter (N − 2 Nebenmaxima, fehlende Ordnungen) und Kreisloch (Airy). Das Schirmbild darunter hat eine filmartige Schwärzungskurve; erhöhe die Belichtung, um schwache Maxima zu sehen. <b>Weißes Licht</b> macht die Gitterordnungen zu Regenbögen; die Lupe auf die <b>Natrium-Doppellinie</b> zeigt, wann λ/Δλ = mN erreicht ist. <b>Photon für Photon</b> zieht einzelne Nachweise aus I(θ).</p>' +
    '<p><b>2-D / FT.</b> Das Fernfeld einer 2-D-Blende ist |Fourier-Transformierte|² (FFT auf 256²). Ziehe die Blende, um sie zu drehen, ändere ihre Größe (Muster ∝ 1/Größe), schalte <b>Babinet</b> für den komplementären Schirm ein.</p>' +
    '<p><b>Rayleigh.</b> Zwei inkohärente Punktquellen, abgebildet durch eine runde Öffnung; ziehe, um ihren Abstand in Einheiten von 1,22 λ/D zu ändern, und beobachte die Senke (Rayleigh 73,5 %, Sparrow: keine Senke).</p>' +
    '<p><b>Fresnel.</b> Ein rundes Loch oder eine Scheibe im Abstand L: N_F = R²/(λL) Zonen sind offen; das Schirmbild stammt aus einem numerischen Fresnel-Kirchhoff-(Hankel-)Integral. Ungerade Zonenzahlen ergeben eine helle Mitte, gerade eine dunkle; hinter einer Scheibe gibt es immer den Poisson-Arago-Fleck.</p>'
  );

  /* test seam: the lab's pure math */
  VF.DiffractionMath = { fraunI: fraunI, arrayFactor: arrayFactor, edgeI: edgeI, fresnelHole: fresnelHole, dipOf: dipOf, sparrowSep: sparrowSep };

  VF.extraTests = VF.extraTests || [];
  VF.extraTests.push(function (ok, approx) {
    var lam = 0.5, b = 2, a = 6, N = 6, s, i;
    /* 1: single-slit zero at sinθ = λ/b */
    ok('Diffraction: single-slit first zero at sinθ = λ/b', fraunI('single', lam / b, b, a, 1, 0, lam) < 1e-12 && fraunI('single', 0.5 * lam / b, b, a, 1, 0, lam) > 0.3);
    /* 2: N-slit principal maximum = envelope at sinθ = mλ/a, and N − 2 secondary maxima between orders 0 and 1 */
    s = lam / a; var e = sinc(PI * b * s / lam);
    var pm = approx(fraunI('grating', s, 1e-9, a, N, 0, lam), 1, 1e-9) && approx(fraunI('grating', s, b, a, N, 0, lam), e * e, 1e-9);
    var nmax = 0, prev2 = -1, prev1 = -1, M = 4000;
    for (i = 1; i < M; i++) { var v = arrayFactor(PI * a * (i / M * lam / a) / lam, N); if (prev2 >= 0 && prev1 > prev2 && prev1 > v) nmax++; prev2 = prev1; prev1 = v; }
    ok('Diffraction: N-slit principal maximum = 1 at a·sinθ = mλ with N−2 secondary maxima between', pm && nmax === N - 2);
    /* 3: Airy first zero at x ≈ 3.8317 */
    var lo = 3, hi = 4.5; for (i = 0; i < 60; i++) { var mid = 0.5 * (lo + hi); if (O.besselJ1(mid) > 0) lo = mid; else hi = mid; }
    ok('Diffraction: Airy first zero at x = 3.8317 (sinθ = 1.22 λ/D)', approx(0.5 * (lo + hi), 3.8317, 2e-4) && O.airy(0.5 * (lo + hi)) < 1e-8);
    /* 4: Babinet (uniform illumination): |F|² of hole and complement agree except at u = v = 0 */
    var A = buildAperture('circle', 6, 0, false, true), Cc = buildAperture('circle', 6, 0, true, true);
    var IA = farField(A), IC = farField(Cc), worst = 0, c0 = NG / 2 * NG + NG / 2;
    for (i = 0; i < IA.length; i++) if (i !== c0) worst = Math.max(worst, Math.abs(IA[i] - IC[i]) / (IA[c0] || 1));
    ok('Diffraction: Babinet: complementary screen gives the same pattern away from the centre', worst < 1e-9 && IC[c0] > 10 * IA[c0]);
    /* 5: Fresnel on-axis intensity 4 sin²(πN_F/2) for a hole, 1 for a disc (Poisson spot) */
    var nfs = [0.5, 1, 1.3, 2, 3.7], good = true;
    for (i = 0; i < nfs.length; i++) {
      var U = fresnelHole(nfs[i], 0), Ih = U[0] * U[0] + U[1] * U[1], sn = Math.sin(PI * nfs[i] / 2);
      var Id = (1 - U[0]) * (1 - U[0]) + U[1] * U[1];
      if (!approx(Ih, 4 * sn * sn, 1e-4) || !approx(Id, 1, 1e-4)) good = false;
    }
    ok('Diffraction: Fresnel on-axis I = 4 sin²(πN_F/2) (hole), Poisson spot I = I₀ (disc)', good);
    /* 6: Rayleigh dip ≈ 0.735, Sparrow at 0.947 λ/D */
    ok('Diffraction: Rayleigh dip 0.735 and Sparrow limit 0.947 λ/D', approx(dipOf(1, 1).dip, 0.735, 0.004) && approx(1.22 * sparrowSep(1), 0.947, 0.006));
    /* 7: a faint companion is still a second maximum: beyond the first dark ring the dip is deep */
    var dF = dipOf(2, 0.15);
    ok('Diffraction: a faint companion (15 %) at twice the Rayleigh distance is a second peak behind a deep dip', dF.two && dF.dip < 0.01 && sparrowSep(0.15) < 1.25);
    /* 8: photon statistics. Grating orders carry the slit envelope sinc²(mπb/a); for white light the
       expected histogram is the binned mean intensity over the wavelengths (the comparison curve) */
    var sK = ['fAp', 'fb', 'fa', 'fN', 'fLight', 'fAxis', 'fZoom', 'lam'], keepS = {}, keepP = {}, kk, j;
    for (i = 0; i < sK.length; i++) keepS[sK[i]] = S[sK[i]];
    for (kk in PH) if (PH.hasOwnProperty(kk)) keepP[kk] = PH[kk];
    var okOrders = false, worstP = 1;
    try {
      S.fAp = 'grating'; S.fb = 1.2; S.fa = 3.33; S.fN = 400; S.fLight = 'mono'; S.fAxis = 'sin'; S.fZoom = 1; S.lam = 589;
      PH.key = ''; photonSetup();
      var xrP = fXr(), cP = PH.cdf[0], per = 0.589 / 3.33;
      var mass = function (mo) { return cP[Math.round((mo * per + per / 4 + xrP) / (2 * xrP) * PH.nb)] - cP[Math.round((mo * per - per / 4 + xrP) / (2 * xrP) * PH.nb)]; };
      var e1 = Math.pow(sinc(PI * 1.2 / 3.33), 2), e2 = Math.pow(sinc(2 * PI * 1.2 / 3.33), 2);
      okOrders = approx(mass(1) / mass(0), e1, 0.02) && approx(mass(-1) / mass(0), e1, 0.02) && approx(mass(2) / mass(0), e2, 0.01);
      S.fAp = 'single'; S.fb = 5; S.fLight = 'white';
      PH.key = ''; photonSetup();
      var lamsP = fLams(), xrW = fXr(), wTot = PH.wl[PH.wl.length - 1], ref = [], refSum = 0;
      worstP = 0;
      for (i = 0; i < PH.nh; i++) {
        var acc = 0, q;
        for (j = 0; j < lamsP.length; j++) for (q = 0; q < 40; q++) acc += fraunI('single', -xrW + 2 * xrW * (i + (q + 0.5) / 40) / PH.nh, 5, 5, 1, 0, lamsP[j] / 1000);
        ref.push(acc); refSum += acc;
      }
      for (i = 0; i < PH.nh; i++) {
        var pb = 0, stepP = PH.nb / PH.nh;
        for (j = 0; j < lamsP.length; j++) pb += (PH.wl[j] - (j ? PH.wl[j - 1] : 0)) / wTot * (PH.cdf[j][(i + 1) * stepP] - PH.cdf[j][i * stepP]);
        worstP = Math.max(worstP, Math.abs(pb - ref[i] / refSum) / (ref[i] / refSum), Math.abs(PH.theo[i] / PH.Z - ref[i] / refSum) / (ref[i] / refSum));
      }
    } finally {
      for (i = 0; i < sK.length; i++) S[sK[i]] = keepS[sK[i]];
      for (kk in keepP) PH[kk] = keepP[kk];
    }
    ok('Diffraction: photon statistics: grating orders weighted by sinc²(mπb/a), white light follows the binned mean intensity', okOrders && worstP < 0.01);
  });

  K.lab({
    key: 'diffraction', label: 'Diffraction', flat: true, canvas: true,
    hud: 'drag&nbsp;·&nbsp;probe / screen / aperture&nbsp;&nbsp;|&nbsp;&nbsp;wheel&nbsp;·&nbsp;zoom&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;play',
    panel: buildPanel,
    refresh: function () { syncPlay(); },
    enter: function () { OV.setPointer(pointer); OV.setRender(render); updateVisibility(); syncPlay(); render(); },
    togglePlay: togglePlay,
    resetView: function () { S.tZoom = 1; S.fZoom = 1; S.aZoom = 1; render(); },
    frame: frame
  });

})(window.VF = window.VF || {});
