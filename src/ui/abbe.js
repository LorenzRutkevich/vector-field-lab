/* =============================================================================
 * ui/abbe.js: the Fourier-optics lab (Abbe's theory of image formation)
 * -----------------------------------------------------------------------------
 * A 4f system: object f_O(x,y) → lens L₁ → Fourier plane (filter T(u,v)) →
 * lens L₂ → image f_B(X,Y). The top band is the schematic with the diffraction
 * orders as ray bundles; below sit the object, the Fourier plane (log |FT|²,
 * filter mask on top) and the image intensity, all computed with a 256² FFT:
 *     coherent    f_B = FT⁻¹{ T · FT{f_O} },  I_B = |f_B|²
 *     incoherent  I_B = |f_O|² ⊗ |h|²,  h = FT⁻¹{T}   (OTF = FT{|h|²})
 * Field of view 40 µm; a Fourier-plane point is labelled by its direction
 * sinθ = λν (ν spatial frequency), so the pupil of an objective is |λν| ≤ NA.
 * Conventions as in Gross, Physik III, chapter 7 (7.1.2, 7.2.7/8, 7.3.1–3).
 * ========================================================================== */
(function (VF) {
  'use strict';

  var K = VF.UIKit, O = VF.Optics, OV = VF.OptView;
  var state = K.state, ctl = K.ctl;
  var mk = K.mk, fmt = K.fmt, T = K.T, sectionTitle = K.sectionTitle, field = K.field, sliderCtl = K.sliderCtl;
  var select = K.select, checkbox = K.checkbox, button = K.button, setFormula = K.setFormula, setStats = K.setStats, syncSlider = K.syncSlider;

  /* ---- German strings ----------------------------------------------------- */
  OV.i18n({
    'Fourier optics': 'Fourier-Optik',
    /* panel */
    'A <b>4f imaging system</b>: lens L₁ puts the Fourier transform of the object into its focal plane, where every diffraction order is a spot; lens L₂ transforms back into the image. A mask in the Fourier plane decides which spatial frequencies take part in the image (Abbe, §7.1–7.3).':
      'Ein <b>4f-Abbildungssystem</b>: Die Linse L₁ erzeugt in ihrer Brennebene die Fourier-Transformierte des Objekts, jede Beugungsordnung ist dort ein Fleck; die Linse L₂ transformiert zurück ins Bild. Eine Maske in der Fourier-Ebene bestimmt, welche Raumfrequenzen am Bild mitwirken (Abbe, §7.1–7.3).',
    'Illumination': 'Beleuchtung',
    'coherent': 'kohärent',
    'incoherent': 'inkohärent',
    'Presets': 'Voreinstellungen',
    'Object': 'Objekt',
    'transmission f_O(x,y)': 'Transmission f_O(x,y)',
    'line grating': 'Strichgitter',
    'cross grating (wire mesh)': 'Kreuzgitter (Drahtnetz)',
    'resolution target': 'Auflösungstestbild',
    'text': 'Text',
    'circular hole': 'Kreisblende',
    'phase object: cell': 'Phasenobjekt: Zelle',
    'weak phase grating': 'schwaches Phasengitter',
    'period a (µm)': 'Gitterkonstante a (µm)',
    'snapped to fit the 40 µm field': 'passend zum 40-µm-Bildfeld gerundet',
    'hole diameter D (µm)': 'Lochdurchmesser D (µm)',
    'phase φ₀ (rad)': 'Phase φ₀ (rad)',
    'Fourier-plane filter': 'Filter in der Fourier-Ebene',
    'Filter T(u,v)': 'Filter T(u,v)',
    'none (all propagating waves)': 'keiner (alle ausbreitungsfähigen Wellen)',
    'low-pass: circular pupil (NA)': 'Tiefpass: kreisförmige Pupille (NA)',
    'high-pass: dark field (stop on 0th order)': 'Hochpass: Dunkelfeld (Blende auf 0. Ordnung)',
    'horizontal slit': 'horizontaler Spalt',
    'vertical slit': 'vertikaler Spalt',
    'selected orders only': 'nur ausgewählte Ordnungen',
    'Zernike phase contrast': 'Zernike-Phasenkontrast',
    'Schlieren knife edge': 'Schlieren-Schneide',
    'pupil NA = sin α': 'Pupille NA = sin α',
    'objective aperture': 'Objektivapertur',
    'central stop radius (sinθ)': 'Radius der Zentralblende (sinθ)',
    'slit half-width (sinθ)': 'halbe Spaltbreite (sinθ)',
    'orders passed': 'durchgelassene Ordnungen',
    '+1 only': 'nur +1',
    '0 and +1': '0 und +1',
    '0 and ±1': '0 und ±1',
    '±1 (no 0th order)': '±1 (ohne 0. Ordnung)',
    'phase shift of the 0th order': 'Phasenschiebung der 0. Ordnung',
    '+π/2 (positive)': '+π/2 (positiv)',
    '−π/2 (negative)': '−π/2 (negativ)',
    '0th-order transmission τ': 'Transmission τ der 0. Ordnung',
    'intensity; 1 = no absorber': 'Intensität; 1 = ohne Absorber',
    'knife-edge position u₀ (sinθ)': 'Position der Schneide u₀ (sinθ)',
    'Light': 'Licht',
    'wavelength λ (nm)': 'Wellenlänge λ (nm)',
    'Display': 'Anzeige',
    'intensity profile along the marked row': 'Intensitätsprofil entlang der markierten Zeile',
    'diffraction orders as rays': 'Beugungsordnungen als Strahlen',
    '▶ Sweep NA': '▶ NA durchfahren',
    '❚❚ Pause': '❚❚ Pause',
    'Numbers': 'Zahlen',
    /* presets */
    "Abbe's experiment": 'Abbes Versuch',
    'A line grating (a = 2 µm) behind a pupil that slowly closes and opens again (Space pauses). Whenever a pair of orders leaves the pupil the image loses a Fourier component; below NA = λ/a ≈ 0.27 only the 0th order is left and the lines vanish completely, although the object has not changed.':
      'Ein Strichgitter (a = 2 µm) hinter einer Pupille, die sich langsam schließt und wieder öffnet (Leertaste hält an). Jedes Mal, wenn ein Ordnungspaar die Pupille verlässt, verliert das Bild eine Fourier-Komponente; unterhalb von NA = λ/a ≈ 0,27 bleibt nur die 0. Ordnung, und die Striche verschwinden vollständig, obwohl sich das Objekt nicht geändert hat.',
    'Abbe–Porter mesh': 'Abbe–Porter-Netz',
    'A wire mesh diffracts into a 2-D lattice of spots. The horizontal slit passes only the row of spots on the u axis, which come from the vertical wires: the horizontal wires disappear from the image. Switch to the vertical slit to remove the vertical wires instead.':
      'Ein Drahtnetz beugt in ein zweidimensionales Gitter von Flecken. Der horizontale Spalt lässt nur die Fleckenreihe auf der u-Achse durch, und die stammt von den senkrechten Drähten: Die waagrechten Drähte verschwinden aus dem Bild. Mit dem vertikalen Spalt verschwinden stattdessen die senkrechten.',
    'dark field': 'Dunkelfeld',
    'The transparent cell is a pure phase object and invisible in bright field. A central stop removes the undiffracted 0th order: the background turns black, only light scattered by the cell reaches the image, and the cell lights up, brightest where its thickness changes.':
      'Die durchsichtige Zelle ist ein reines Phasenobjekt und im Hellfeld unsichtbar. Eine Zentralblende entfernt die ungebeugte 0. Ordnung: Der Hintergrund wird schwarz, nur das von der Zelle gestreute Licht erreicht das Bild, und die Zelle leuchtet auf, am hellsten dort, wo sich ihre Dicke ändert.',
    'phase contrast': 'Phasenkontrast',
    "Zernike's λ/4 plate shifts the 0th order by π/2 and passes 25 % of its intensity. The diffracted light, 90° out of phase with the background before, now interferes constructively or destructively with it: optical thickness becomes brightness. Set the filter to none to see that the cell is invisible without it.":
      'Zernikes λ/4-Plättchen verschiebt die 0. Ordnung um π/2 und lässt 25 % ihrer Intensität durch. Das gebeugte Licht, vorher um 90° gegen den Untergrund phasenverschoben, interferiert jetzt konstruktiv oder destruktiv mit ihm: Aus optischer Dicke wird Helligkeit. Stelle den Filter auf „keiner“: Ohne Phasenplatte ist die Zelle unsichtbar.',
    'Schlieren': 'Schlierenmethode',
    'A knife edge in the focal plane removes half of the spectrum (u < 0). Phase gradients along x tilt the light toward or away from the edge, so slopes appear bright on one side and dark on the other: the relief look of Schlieren photographs of air flow.':
      'Eine Schneide in der Brennebene entfernt die Hälfte des Spektrums (u < 0). Phasengradienten in x-Richtung kippen das Licht zur Schneide hin oder von ihr weg, deshalb erscheinen Flanken auf der einen Seite hell und auf der anderen dunkel: der Relief-Eindruck von Schlierenaufnahmen einer Luftströmung.',
    'low-pass: blurred text': 'Tiefpass: unscharfer Text',
    'A small pupil (NA = 0.1) keeps only spatial frequencies below NA/λ: details finer than λ/NA ≈ 5 µm are lost, and the coherent image rings at the letter edges. Drag the pupil circle in the Fourier plane outward to sharpen the text.':
      'Eine kleine Pupille (NA = 0,1) lässt nur Raumfrequenzen unter NA/λ durch: Details feiner als λ/NA ≈ 5 µm gehen verloren, und das kohärente Bild zeigt Überschwinger an den Buchstabenkanten. Zieh den Pupillenkreis in der Fourier-Ebene nach außen, um den Text zu schärfen.',
    'high-pass: edge enhancement': 'Hochpass: Kantenverstärkung',
    'A large central stop removes the low spatial frequencies, i.e. the uniform areas. Only rapid changes survive: the letters turn into bright outlines. This is edge detection by spatial filtering.':
      'Eine große Zentralblende entfernt die niedrigen Raumfrequenzen, also die gleichmäßigen Flächen. Nur schnelle Änderungen bleiben übrig: Die Buchstaben werden zu hellen Umrissen. Das ist Kantendetektion durch räumliche Filterung.',
    'coherent vs incoherent': 'kohärent vs. inkohärent',
    'Resolution target behind NA = 0.4. Coherent light: groups with periods below λ/NA ≈ 1.3 µm turn grey. Switch the illumination to incoherent: the cutoff moves to λ/(2NA) ≈ 0.67 µm and the finer groups reappear, with lower contrast.':
      'Auflösungstestbild hinter NA = 0,4. Kohärentes Licht: Gruppen mit Perioden unter λ/NA ≈ 1,3 µm werden grau. Stelle die Beleuchtung auf inkohärent: Die Grenze rückt auf λ/(2NA) ≈ 0,67 µm, und die feineren Gruppen erscheinen wieder, mit geringerem Kontrast.',
    'two orders → fringes': 'zwei Ordnungen → Streifen',
    'Only the 0th and +1st orders pass. Two plane waves interfere into cos² fringes with the period a of the grating. Choose "+1 only" and the image turns uniform: a single plane wave carries no structure.':
      'Nur die 0. und die +1. Ordnung passieren. Zwei ebene Wellen interferieren zu cos²-Streifen mit der Gitterperiode a. Wähle „nur +1“, und das Bild wird gleichmäßig: Eine einzelne ebene Welle trägt keine Struktur.',
    /* canvas */
    'object': 'Objekt',
    'image': 'Bild',
    'Fourier plane': 'Fourier-Ebene',
    'filter': 'Filter',
    'illumination': 'Beleuchtung',
    'brightness |f_O|, colour arg f_O': 'Helligkeit |f_O|, Farbe arg f_O',
    'brightness = |f_O|': 'Helligkeit = |f_O|',
    'log |FT|², filter mask hatched': 'log |FT|², Filtermaske schraffiert',
    'shown upright': 'aufrecht dargestellt',
    'evanescent': 'evaneszent',
    'knife edge': 'Schneide',
    'pupil': 'Pupille',
    'stop': 'Blende',
    'gain': 'Verstärkung',
    'profile': 'Profil',
    '|f_O|² object': '|f_O|² Objekt',
    'φ(x) phase (rad)': 'φ(x) Phase (rad)',
    'I_B image': 'I_B Bild',
    'Intensity profile along the marked row': 'Intensitätsprofil entlang der markierten Zeile',
    'x (µm)': 'x (µm)',
    'blocked': 'blockiert',
    /* formula + stats */
    'drag in the Fourier plane': 'in der Fourier-Ebene ziehen',
    'pupil NA': 'Pupille NA',
    'stop radius': 'Blendenradius',
    'slit width': 'Spaltbreite',
    'knife-edge position': 'Position der Schneide',
    'drag an image: profile row': 'Bild ziehen: Profilzeile',
    'Space: sweep NA': 'Leertaste: NA durchfahren',
    'drag the Fourier plane&nbsp;·&nbsp;filter&nbsp;&nbsp;|&nbsp;&nbsp;drag an image&nbsp;·&nbsp;profile row&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;sweep NA':
      'Fourier-Ebene ziehen&nbsp;·&nbsp;Filter&nbsp;&nbsp;|&nbsp;&nbsp;Bild ziehen&nbsp;·&nbsp;Profilzeile&nbsp;&nbsp;|&nbsp;&nbsp;Leertaste&nbsp;·&nbsp;NA durchfahren',
    /* readout */
    'wavelength λ': 'Wellenlänge λ',
    'open (sinθ ≤ 1)': 'offen (sinθ ≤ 1)',
    'coherent, normal incidence: λ/NA': 'kohärent, senkrechter Einfall: λ/NA',
    'oblique or incoherent: λ/(2NA)': 'schräg oder inkohärent: λ/(2NA)',
    'period a': 'Gitterkonstante a',
    'orders passing': 'durchgelassene Ordnungen',
    'orders blocked': 'blockierte Ordnungen',
    'evanescent orders': 'evaneszente Ordnungen',
    'none': 'keine',
    'groups resolved': 'aufgelöste Gruppen',
    'image contrast V': 'Bildkontrast V',
    'display gain': 'Anzeigeverstärkung',
    'shifted by π/2': 'um π/2 verschoben',
    /* explain */
    '<b>Incoherent illumination.</b> The object points radiate independently, so intensities add: I<sub>B</sub> = |f<sub>O</sub>|² ⊗ |h|². The transfer function (OTF, the autocorrelation of the pupil) reaches out to 2NA/λ, so periods down to λ/(2NA) =':
      '<b>Inkohärente Beleuchtung.</b> Die Objektpunkte strahlen unabhängig, also addieren sich die Intensitäten: I<sub>B</sub> = |f<sub>O</sub>|² ⊗ |h|². Die Übertragungsfunktion (OTF, die Autokorrelation der Pupille) reicht bis 2NA/λ, also bleiben Perioden bis λ/(2NA) =',
    'remain visible, with reduced contrast: twice as fine as the coherent limit λ/NA. All phase information is lost, so phase objects stay invisible whatever the filter.':
      'sichtbar, mit verringertem Kontrast: doppelt so fein wie die kohärente Grenze λ/NA. Jede Phaseninformation geht verloren, Phasenobjekte bleiben daher bei jedem Filter unsichtbar.',
    'Here λ/a =': 'Hier ist λ/a =',
    'lies between NA and 2NA: coherent light would show a uniform image, incoherent light still resolves the grating.':
      'liegt zwischen NA und 2NA: Kohärentes Licht gäbe ein gleichmäßiges Bild, inkohärentes Licht löst das Gitter noch auf.',
    'exceeds 2NA: even incoherent light cannot resolve this period.': 'ist größer als 2NA: Selbst inkohärentes Licht löst diese Periode nicht mehr auf.',
    '<b>No filter.</b> Every wave that can propagate reaches the image. Only spatial frequencies above 1/λ (sinθ > 1) are missing: they are evanescent and never leave the object. Choose a filter to manipulate the spectrum.':
      '<b>Kein Filter.</b> Jede ausbreitungsfähige Welle erreicht das Bild. Es fehlen nur Raumfrequenzen über 1/λ (sinθ > 1): Sie sind evaneszent und verlassen das Objekt nie. Wähle einen Filter, um das Spektrum zu verändern.',
    '<b>Phase object in bright field.</b> f<sub>O</sub> = e<sup>iφ</sup> has |f<sub>O</sub>|² = 1 everywhere, so the cell is invisible: the light diffracted by it (≈ iφ) is 90° out of phase with the background and adds no intensity to first order in φ. Use phase contrast, dark field or Schlieren to see it.':
      '<b>Phasenobjekt im Hellfeld.</b> f<sub>O</sub> = e<sup>iφ</sup> hat überall |f<sub>O</sub>|² = 1, die Zelle ist also unsichtbar: Das an ihr gebeugte Licht (≈ iφ) ist um 90° gegen den Untergrund phasenverschoben und trägt in erster Ordnung in φ keine Intensität bei. Mit Phasenkontrast, Dunkelfeld oder Schlieren wird sie sichtbar.',
    '<b>Only the 0th order passes.</b> sinθ₁ = λ/a =': '<b>Nur die 0. Ordnung passiert.</b> sinθ₁ = λ/a =',
    'is larger than NA =': 'ist größer als NA =',
    ', so the ±1 orders miss the pupil. A single plane wave reaches the image plane: the image is uniform and carries no information about the period. <b>To see the grating you need the 0th and at least one 1st order</b>, i.e. a > λ/NA =':
      ', die ±1. Ordnungen verfehlen also die Pupille. Nur eine ebene Welle erreicht die Bildebene: Das Bild ist gleichmäßig und enthält keine Information über die Periode. <b>Um das Gitter zu sehen, braucht man die 0. und mindestens eine 1. Ordnung</b>, also a > λ/NA =',
    '(with oblique illumination one 1st order suffices: a > λ/(2NA)).': '(bei schräger Beleuchtung genügt eine 1. Ordnung: a > λ/(2NA)).',
    '<b>0th and ±1st orders pass.</b> Three plane waves interfere: the amplitude is the pure cosine c₀ + 2c₁ cos(2πx/a). The period is right, but the sharp edges, which are carried by the higher orders, are gone.':
      '<b>0. und ±1. Ordnung passieren.</b> Drei ebene Wellen interferieren: Die Amplitude ist der reine Kosinus c₀ + 2c₁ cos(2πx/a). Die Periode stimmt, aber die scharfen Kanten, die von den höheren Ordnungen getragen werden, fehlen.',
    '<b>Orders up to': '<b>Ordnungen bis',
    'pass.</b> Each extra pair of orders adds a finer Fourier component, and the image approaches the rectangular profile of the object. Shrink the pupil (drag the circle) and watch the orders drop out one by one.':
      'passieren.</b> Jedes weitere Ordnungspaar fügt eine feinere Fourier-Komponente hinzu, und das Bild nähert sich dem Rechteckprofil des Objekts. Verkleinere die Pupille (Kreis ziehen) und sieh zu, wie die Ordnungen einzeln herausfallen.',
    '<b>Weak phase grating in bright field.</b> f ≈ 1 + iφ: the diffracted orders are 90° out of phase with the 0th order, so they add (almost) no intensity and the image stays nearly uniform although the ±1 orders pass. Zernike phase contrast fixes exactly this.':
      '<b>Schwaches Phasengitter im Hellfeld.</b> f ≈ 1 + iφ: Die gebeugten Ordnungen sind um 90° gegen die 0. Ordnung phasenverschoben, tragen also (fast) keine Intensität bei, und das Bild bleibt nahezu gleichmäßig, obwohl die ±1. Ordnungen passieren. Genau das behebt der Zernike-Phasenkontrast.',
    '<b>Resolution target.</b> A bar group of period p is resolved when its ±1 orders (sinθ = λ/p) pass the pupil, i.e. p > λ/NA =':
      '<b>Auflösungstestbild.</b> Eine Strichgruppe der Periode p wird aufgelöst, wenn ihre ±1. Ordnungen (sinθ = λ/p) die Pupille passieren, also p > λ/NA =',
    '. Finer groups lose them and turn into uniform grey.': '. Feinere Gruppen verlieren sie und werden zu gleichmäßigem Grau.',
    '<b>Low-pass.</b> The pupil NA =': '<b>Tiefpass.</b> Die Pupille NA =',
    'passes spatial frequencies up to NA/λ only: details finer than about λ/NA =':
      'lässt nur Raumfrequenzen bis NA/λ durch: Details feiner als etwa λ/NA =',
    'are lost. In coherent light the sharp pupil edge makes the image ring at edges (the amplitude point spread function is an Airy pattern).':
      'gehen verloren. In kohärentem Licht führt der scharfe Pupillenrand zu Überschwingern an Kanten (die Amplituden-Punktantwort ist ein Airy-Muster).',
    '<b>Dark field, grating.</b> With the 0th order blocked, the ±1 orders interfere alone: |e<sup>iKx</sup> + e<sup>−iKx</sup>|² = 4cos²(Kx), fringes with HALF the period a/2. Dark field shows where light is scattered, not the true structure.':
      '<b>Dunkelfeld, Gitter.</b> Ohne 0. Ordnung interferieren die ±1. Ordnungen allein: |e<sup>iKx</sup> + e<sup>−iKx</sup>|² = 4cos²(Kx), Streifen mit der HALBEN Periode a/2. Das Dunkelfeld zeigt, wo Licht gestreut wird, nicht die wahre Struktur.',
    '<b>Dark field</b> (§7.3.1). The stop removes the undiffracted light, the 0th order. The background turns black; only light scattered by edges and small structures reaches the image, so outlines glow. Phase objects become visible too, but the signal |iφ|² ∝ φ² is quadratic in the phase.':
      '<b>Dunkelfeld</b> (§7.3.1). Die Blende entfernt das ungebeugte Licht, die 0. Ordnung. Der Hintergrund wird schwarz; nur das an Kanten und kleinen Strukturen gestreute Licht erreicht das Bild, deshalb leuchten Umrisse. Auch Phasenobjekte werden sichtbar, aber das Signal |iφ|² ∝ φ² ist quadratisch in der Phase.',
    '<b>High-pass.</b> A large stop also removes the low spatial frequencies of the object itself: uniform areas disappear and only rapid changes, the edges, remain bright.':
      '<b>Hochpass.</b> Eine große Blende entfernt auch die niedrigen Raumfrequenzen des Objekts selbst: Gleichmäßige Flächen verschwinden, nur schnelle Änderungen, die Kanten, bleiben hell.',
    '<b>Horizontal slit, wire mesh</b> (Abbe–Porter). The slit passes only the spots on the u axis. They come from structure that varies along x, i.e. the vertical wires: the horizontal wires vanish from the image.':
      '<b>Horizontaler Spalt, Drahtnetz</b> (Abbe–Porter). Der Spalt lässt nur die Flecken auf der u-Achse durch. Sie stammen von Strukturen, die sich in x-Richtung ändern, also von den senkrechten Drähten: Die waagrechten Drähte verschwinden aus dem Bild.',
    '<b>Vertical slit, wire mesh</b> (Abbe–Porter). The slit passes only the spots on the v axis. They come from structure that varies along y, i.e. the horizontal wires: the vertical wires vanish from the image.':
      '<b>Vertikaler Spalt, Drahtnetz</b> (Abbe–Porter). Der Spalt lässt nur die Flecken auf der v-Achse durch. Sie stammen von Strukturen, die sich in y-Richtung ändern, also von den waagrechten Drähten: Die senkrechten Drähte verschwinden aus dem Bild.',
    '<b>Vertical slit, line grating.</b> All orders of a grating with vertical lines lie on the u axis; the vertical slit blocks every one except the 0th, so the image is uniform.':
      '<b>Vertikaler Spalt, Strichgitter.</b> Alle Ordnungen eines Gitters mit senkrechten Strichen liegen auf der u-Achse; der vertikale Spalt blockiert alle außer der 0., das Bild ist also gleichmäßig.',
    '<b>Slit.</b> Only spatial frequencies along one direction pass: structure that varies across the slit direction is kept, structure varying along the other direction is smeared out.':
      '<b>Spalt.</b> Nur Raumfrequenzen entlang einer Richtung passieren: Strukturen, die sich in dieser Richtung ändern, bleiben erhalten, solche in der anderen Richtung werden verwaschen.',
    '<b>Only the +1st order.</b> A single plane wave: |e<sup>iKx</sup>|² = 1, a uniform image however bright it is. Intensity patterns need interference of at least two orders.':
      '<b>Nur die +1. Ordnung.</b> Eine einzelne ebene Welle: |e<sup>iKx</sup>|² = 1, ein gleichmäßiges Bild, wie hell es auch ist. Intensitätsmuster brauchen die Interferenz von mindestens zwei Ordnungen.',
    '<b>0th and +1st order.</b> Two plane waves interfere: I = c₀² + c₁² + 2c₀c₁ cos(2πx/a), cos² fringes with the period a of the grating. The grating is seen, though its rectangular shape is lost.':
      '<b>0. und +1. Ordnung.</b> Zwei ebene Wellen interferieren: I = c₀² + c₁² + 2c₀c₁ cos(2πx/a), cos²-Streifen mit der Gitterperiode a. Das Gitter ist zu sehen, seine Rechteckform aber verloren.',
    '<b>±1st orders without the 0th.</b> e<sup>iKx</sup> + e<sup>−iKx</sup> = 2cos(Kx), so I ∝ cos²(Kx): fringes with half the period, a/2. Without the 0th order the image is not a faithful copy.':
      '<b>±1. Ordnung ohne die 0.</b> e<sup>iKx</sup> + e<sup>−iKx</sup> = 2cos(Kx), also I ∝ cos²(Kx): Streifen mit der halben Periode a/2. Ohne 0. Ordnung ist das Bild keine getreue Kopie.',
    'Some of the selected orders lie outside the pupil or beyond sinθ = 1 and are missing.': 'Einige der gewählten Ordnungen liegen außerhalb der Pupille oder jenseits von sinθ = 1 und fehlen.',
    '<b>Selected orders.</b> The mask passes only small holes at the positions m/a of the chosen orders; for a non-periodic object this picks out a few isolated spatial frequencies.':
      '<b>Ausgewählte Ordnungen.</b> Die Maske lässt nur kleine Löcher an den Positionen m/a der gewählten Ordnungen durch; bei einem nichtperiodischen Objekt greift sie einige einzelne Raumfrequenzen heraus.',
    '<b>Zernike phase contrast</b> (§7.3.2). f = A e<sup>iφ</sup> ≈ A + iAφ: the diffracted part iAφ is 90° out of phase with the undiffracted background A. The phase plate shifts the 0th order by':
      '<b>Zernike-Phasenkontrast</b> (§7.3.2). f = A e<sup>iφ</sup> ≈ A + iAφ: Der gebeugte Anteil iAφ ist um 90° gegen den ungebeugten Untergrund A phasenverschoben. Die Phasenplatte verschiebt die 0. Ordnung um',
    'and passes the fraction τ =': 'und lässt den Anteil τ =',
    'of its intensity. Now both are in phase and I ≈ A²(τ ± 2√τ φ): the phase becomes brightness, linear in φ, with relative contrast 2φ/√τ, so attenuating the 0th order raises the contrast.':
      'ihrer Intensität durch. Jetzt sind beide in Phase und I ≈ A²(τ ± 2√τ φ): Aus der Phase wird Helligkeit, linear in φ, mit dem relativen Kontrast 2φ/√τ; eine abgeschwächte 0. Ordnung erhöht also den Kontrast.',
    'With +π/2 optically thicker parts look brighter (positive contrast), with −π/2 darker.': 'Mit +π/2 erscheinen optisch dickere Stellen heller (positiver Kontrast), mit −π/2 dunkler.',
    'Valid for φ ≪ 1; at larger phases the image distorts.': 'Gültig für φ ≪ 1; bei größeren Phasen wird das Bild verzerrt.',
    'This object is an amplitude object: shifting its 0th order mostly changes the background brightness. Phase contrast is designed for phase objects.':
      'Dieses Objekt ist ein Amplitudenobjekt: Die Verschiebung seiner 0. Ordnung ändert vor allem die Helligkeit des Untergrunds. Phasenkontrast ist für Phasenobjekte gedacht.',
    '<b>Schlieren method</b> (§7.3.3). The knife edge removes the half plane u < u₀. A phase gradient along x tilts the light slightly: on one flank it is deflected onto the edge and blocked, on the other it passes. Slopes become bright and dark: the relief look of Schlieren images. Only gradients along x are seen; the method works along one axis.':
      '<b>Schlierenmethode</b> (§7.3.3). Die Schneide entfernt die Halbebene u < u₀. Ein Phasengradient in x-Richtung kippt das Licht leicht: Auf der einen Flanke wird es auf die Schneide gelenkt und blockiert, auf der anderen passiert es. Flanken werden hell und dunkel: der Relief-Eindruck von Schlierenbildern. Nur Gradienten in x-Richtung werden sichtbar; die Methode arbeitet entlang einer Achse.',
    'The edge also cuts the 0th order, so the background is dark.': 'Die Schneide schneidet auch die 0. Ordnung weg, der Untergrund ist daher dunkel.',
    /* help */
    'Fourier optics (Abbe)': 'Fourier-Optik (Abbe)'
  });

  /* ---- state -------------------------------------------------------------- */
  var S = {
    obj: 'grating', a: 2, D: 6, phi: 0.4, text: 'OPTIK',
    filter: 'lowpass', NA: 0.4, stop: 0.04, slit: 0.03, orders: 'z11', zShift: 1, zAtt: 0.25, edge: 0,
    lam: 532, incoh: false, profile: true, rays: true, row: 0,
    playing: false, sweepT: 0, flow: 0
  };
  state.ab = S;

  var FOV = 40;          /* field of view (µm) */
  var NDEF = 256;        /* FFT size */
  var SMAX = 1.1;        /* the Fourier panel shows |sinθ| ≤ SMAX */
  var DEC = 5;           /* decades shown in the log spectrum */
  var DUTY = 0.4;        /* open fraction of the line grating (even orders present) */
  var WIRE = 0.22;       /* wire width of the mesh / period */
  var ORDERSETS = { p1: [1], z1: [0, 1], z11: [-1, 0, 1], pm1: [-1, 1] };
  var TGT_TOP = [4, 3, 2.2, 1.6], TGT_BOT = [1.2, 0.9, 0.7, 0.55, 0.45];

  var PRESETS = [
    { name: "Abbe's experiment", obj: 'grating', a: 2, filter: 'lowpass', NA: 0.6, lam: 532, incoh: false, play: true,
      desc: 'A line grating (a = 2 µm) behind a pupil that slowly closes and opens again (Space pauses). Whenever a pair of orders leaves the pupil the image loses a Fourier component; below NA = λ/a ≈ 0.27 only the 0th order is left and the lines vanish completely, although the object has not changed.' },
    { name: 'Abbe–Porter mesh', obj: 'mesh', a: 2.5, filter: 'slitH', NA: 0.9, slit: 0.03, incoh: false,
      desc: 'A wire mesh diffracts into a 2-D lattice of spots. The horizontal slit passes only the row of spots on the u axis, which come from the vertical wires: the horizontal wires disappear from the image. Switch to the vertical slit to remove the vertical wires instead.' },
    { name: 'dark field', obj: 'cell', phi: 0.4, filter: 'dark', NA: 0.5, stop: 0.04, incoh: false,
      desc: 'The transparent cell is a pure phase object and invisible in bright field. A central stop removes the undiffracted 0th order: the background turns black, only light scattered by the cell reaches the image, and the cell lights up, brightest where its thickness changes.' },
    { name: 'phase contrast', obj: 'cell', phi: 0.4, filter: 'zernike', NA: 0.5, zShift: 1, zAtt: 0.25, incoh: false,
      desc: "Zernike's λ/4 plate shifts the 0th order by π/2 and passes 25 % of its intensity. The diffracted light, 90° out of phase with the background before, now interferes constructively or destructively with it: optical thickness becomes brightness. Set the filter to none to see that the cell is invisible without it." },
    { name: 'Schlieren', obj: 'cell', phi: 0.4, filter: 'schlieren', NA: 0.5, edge: 0, incoh: false,
      desc: 'A knife edge in the focal plane removes half of the spectrum (u < 0). Phase gradients along x tilt the light toward or away from the edge, so slopes appear bright on one side and dark on the other: the relief look of Schlieren photographs of air flow.' },
    { name: 'low-pass: blurred text', obj: 'text', filter: 'lowpass', NA: 0.1, lam: 532, incoh: false,
      desc: 'A small pupil (NA = 0.1) keeps only spatial frequencies below NA/λ: details finer than λ/NA ≈ 5 µm are lost, and the coherent image rings at the letter edges. Drag the pupil circle in the Fourier plane outward to sharpen the text.' },
    { name: 'high-pass: edge enhancement', obj: 'text', filter: 'dark', NA: 1, stop: 0.12, incoh: false,
      desc: 'A large central stop removes the low spatial frequencies, i.e. the uniform areas. Only rapid changes survive: the letters turn into bright outlines. This is edge detection by spatial filtering.' },
    { name: 'coherent vs incoherent', obj: 'target', filter: 'lowpass', NA: 0.4, lam: 532, incoh: false,
      desc: 'Resolution target behind NA = 0.4. Coherent light: groups with periods below λ/NA ≈ 1.3 µm turn grey. Switch the illumination to incoherent: the cutoff moves to λ/(2NA) ≈ 0.67 µm and the finer groups reappear, with lower contrast.' },
    { name: 'two orders → fringes', obj: 'grating', a: 2, filter: 'orders', orders: 'z1', NA: 1, incoh: false,
      desc: 'Only the 0th and +1st orders pass. Two plane waves interfere into cos² fringes with the period a of the grating. Choose "+1 only" and the image turns uniform: a single plane wave carries no structure.' }
  ];

  /* =========================================================================
   * numerics (pure; also used by the self-tests)
   * ======================================================================= */
  function snapA(a) { var k = Math.max(1, Math.round(FOV / a)); return FOV / k; }
  function isPeriodic(kind) { return kind === 'grating' || kind === 'mesh' || kind === 'pgrating'; }
  function hasPhase(kind) { return kind === 'cell' || kind === 'pgrating'; }

  function overlap(a0, a1, b0, b1) { var l = Math.max(a0, b0), r = Math.min(a1, b1); return r > l ? r - l : 0; }
  /* exact pixel average over [x0,x1] of a periodic profile: open intervals of width w centred on m·a */
  function periodicAvg(x0, x1, a, w) {
    var s = 0, m0 = Math.floor((x0 - w / 2) / a) - 1, m1 = Math.ceil((x1 + w / 2) / a) + 1, m;
    for (m = m0; m <= m1; m++) s += overlap(x0, x1, m * a - w / 2, m * a + w / 2);
    return s / (x1 - x0);
  }

  /* resolution target: groups of 3 vertical + 3 horizontal bars (µm, y down) */
  function targetGroups() {
    var out = [], x = -17.5, i, p, tot = 0;
    for (i = 0; i < TGT_TOP.length; i++) { p = TGT_TOP[i]; out.push({ p: p, x: x, y: -17 }); x += 2.5 * p + 3; }
    for (i = 0; i < TGT_BOT.length; i++) tot += 2.5 * TGT_BOT[i] + 2.5;
    x = -(tot - 2.5) / 2;
    for (i = 0; i < TGT_BOT.length; i++) { p = TGT_BOT[i]; out.push({ p: p, x: x, y: 8.5 }); x += 2.5 * p + 2.5; }
    return out;
  }
  function targetRects() {
    var g = targetGroups(), r = [], i, b;
    for (i = 0; i < g.length; i++) {
      var p = g[i].p, x = g[i].x, y = g[i].y;
      for (b = 0; b < 3; b++) {
        r.push([x + b * p, x + b * p + p / 2, y, y + 2.5 * p]);
        r.push([x, x + 2.5 * p, y + 3 * p + b * p, y + 3 * p + b * p + p / 2]);
      }
    }
    return r;
  }

  /* phase profile of the "cell" (µm, y down), max 1 */
  function cellPhase(x, y) {
    function soft(rho, w) { return 0.5 * (1 - Math.tanh((rho - 1) / w)); }
    var c = Math.cos(0.45), s = Math.sin(0.45);
    var u = ((x + 2) * c + (y - 1) * s) / 11.5, v = (-(x + 2) * s + (y - 1) * c) / 7;
    var rho = Math.sqrt(u * u + v * v);
    var body = soft(rho, 0.05) * (0.45 + 0.55 * Math.sqrt(Math.max(0, 1 - rho * rho)));
    var nr = Math.sqrt((x - 0.5) * (x - 0.5) + (y - 0.3) * (y - 0.3)) / 3.1;
    var nuc = soft(nr, 0.08) * 0.55;
    var ves = 0, V = [[-8, 2.5, 0.8], [-6.5, -1.5, 0.6], [4.5, 3.5, 0.7], [-10.5, -0.2, 0.5], [3.8, -2.8, 0.55]], i;
    for (i = 0; i < V.length; i++) { var vr = Math.sqrt((x - V[i][0]) * (x - V[i][0]) + (y - V[i][1]) * (y - V[i][1])) / V[i][2]; ves += 0.28 * soft(vr, 0.15); }
    var r2 = Math.sqrt((x - 12) * (x - 12) + (y + 12.5) * (y + 12.5)) / 3.6;
    var small = soft(r2, 0.07) * (0.35 + 0.45 * Math.sqrt(Math.max(0, 1 - r2 * r2)));
    var nr2 = Math.sqrt((x - 12.3) * (x - 12.3) + (y + 12.2) * (y + 12.2)) / 1.3;
    small += 0.4 * soft(nr2, 0.12);
    return Math.min(1, (body + nuc + ves * body + small) / 1.25);
  }

  var textCanvas = null, CELL = {};
  /* object transmission f_O on an N×N grid, pixel centres x_i = (i − N/2)·FOV/N */
  function makeObject(P, N) {
    var n2 = N * N, re = new Float64Array(n2), im = new Float64Array(n2), dx = FOV / N, i, j, k;
    var kind = P.obj, a = P.a;
    function xc(q) { return (q - N / 2) * dx; }
    if (kind === 'grating' || kind === 'mesh') {
      /* For the computation the profile is built from its exact Fourier series
         c_m = sin(πmd)/(πm), truncated at the Nyquist frequency: the DFT then
         holds exactly c_m at the bins m·L/a, with no aliasing of harmonics that
         a sampled square wave would fold back into the pupil. The crisp
         area-sampled profile (show) is used for display only. */
      var g = new Float64Array(N), gs = new Float64Array(N), d = kind === 'grating' ? DUTY : 1 - WIRE, k0 = Math.round(FOV / a), m;
      for (i = 0; i < N; i++) {
        gs[i] = periodicAvg(xc(i) - dx / 2, xc(i) + dx / 2, a, d * a);
        var sum = d;
        for (m = 1; m * k0 < N / 2; m++) sum += 2 * Math.sin(Math.PI * m * d) / (Math.PI * m) * Math.cos(2 * Math.PI * m * xc(i) / a);
        g[i] = sum;
      }
      var sre = new Float64Array(n2);
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
        re[j * N + i] = kind === 'grating' ? g[i] : g[i] * g[j];
        sre[j * N + i] = kind === 'grating' ? gs[i] : gs[i] * gs[j];
      }
      return { re: re, im: im, N: N, kind: kind, show: { re: sre, im: im } };
    } else if (kind === 'pgrating') {
      for (i = 0; i < N; i++) {
        var ph = P.phi * Math.cos(2 * Math.PI * xc(i) / a), cr = Math.cos(ph), sr = Math.sin(ph);
        for (j = 0; j < N; j++) { re[j * N + i] = cr; im[j * N + i] = sr; }
      }
    } else if (kind === 'cell') {
      if (!CELL[N]) { CELL[N] = new Float64Array(n2); for (j = 0; j < N; j++) for (i = 0; i < N; i++) CELL[N][j * N + i] = cellPhase(xc(i), xc(j)); }
      for (k = 0; k < n2; k++) {
        var p2 = P.phi * CELL[N][k];
        re[k] = Math.cos(p2); im[k] = Math.sin(p2);
      }
    } else if (kind === 'hole') {
      var R = P.D / 2;
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
        var r = Math.sqrt(xc(i) * xc(i) + xc(j) * xc(j)), v;
        if (r < R - dx) v = 1; else if (r > R + dx) v = 0;
        else {                                         /* 8×8 supersampling on the rim */
          var cnt = 0, si, sj;
          for (sj = 0; sj < 8; sj++) for (si = 0; si < 8; si++) {
            var xs = xc(i) + ((si + 0.5) / 8 - 0.5) * dx, ys = xc(j) + ((sj + 0.5) / 8 - 0.5) * dx;
            if (xs * xs + ys * ys < R * R) cnt++;
          }
          v = cnt / 64;
        }
        re[j * N + i] = v;
      }
    } else if (kind === 'target') {
      var rects = targetRects(), q;
      for (q = 0; q < rects.length; q++) {
        var rc = rects[q];
        var i0 = Math.max(0, Math.floor(rc[0] / dx + N / 2 - 0.5)), i1 = Math.min(N - 1, Math.ceil(rc[1] / dx + N / 2 + 0.5));
        var j0 = Math.max(0, Math.floor(rc[2] / dx + N / 2 - 0.5)), j1 = Math.min(N - 1, Math.ceil(rc[3] / dx + N / 2 + 0.5));
        for (j = j0; j <= j1; j++) {
          var oy = overlap(xc(j) - dx / 2, xc(j) + dx / 2, rc[2], rc[3]) / dx;
          if (oy <= 0) continue;
          for (i = i0; i <= i1; i++) {
            var ox = overlap(xc(i) - dx / 2, xc(i) + dx / 2, rc[0], rc[1]) / dx;
            if (ox > 0) re[j * N + i] = Math.min(1, re[j * N + i] + ox * oy);
          }
        }
      }
    } else if (kind === 'text') {
      if (!textCanvas) textCanvas = document.createElement('canvas');
      textCanvas.width = N; textCanvas.height = N;
      var c2 = textCanvas.getContext('2d', { willReadFrequently: true }), txt = String(P.text || '').slice(0, 16);
      c2.fillStyle = '#000'; c2.fillRect(0, 0, N, N);
      var fs = N * 0.3;
      c2.font = 'bold ' + fs + 'px Arial, Helvetica, sans-serif';
      var tw = c2.measureText(txt).width;
      if (tw > N * 0.86) { fs *= N * 0.86 / tw; c2.font = 'bold ' + fs + 'px Arial, Helvetica, sans-serif'; }
      c2.fillStyle = '#fff'; c2.textAlign = 'center'; c2.textBaseline = 'middle';
      c2.fillText(txt, N / 2, N / 2);
      var d = c2.getImageData(0, 0, N, N).data;
      for (k = 0; k < n2; k++) re[k] = d[4 * k] / 255;
    }
    return { re: re, im: im, N: N, kind: kind };
  }

  var fft2 = O.fft2;   /* the table FFT lives in optics.js; Diffraction's aperture view shares it */

  function fwd(obj, N) {
    var re = new Float64Array(obj.re), im = new Float64Array(obj.im);
    fft2(re, im, N, false);
    return { re: re, im: im };
  }

  /* the filter T at direction (sx, sy) = λ(νx, νy); bins fx, fy for the
     discrete features (0th order, order holes). Returns [Re T, Im T]. */
  function maskAt(P, sx, sy, fx, fy) {
    var s = Math.sqrt(sx * sx + sy * sy);
    if (s > 1) return [0, 0];                          /* evanescent: never leaves the object */
    var f = P.filter;
    if (f === 'none') return [1, 0];
    if (s > P.NA + 1e-12) return [0, 0];               /* objective pupil */
    if (f === 'dark') return s < P.stop ? [0, 0] : [1, 0];
    if (f === 'slitH') return Math.abs(sy) <= P.slit ? [1, 0] : [0, 0];
    if (f === 'slitV') return Math.abs(sx) <= P.slit ? [1, 0] : [0, 0];
    if (f === 'schlieren') return sx < P.edge - 1e-12 ? [0, 0] : [1, 0];
    if (f === 'zernike') {
      if (Math.abs(fx) < 0.5 && Math.abs(fy) < 0.5) { var t = Math.sqrt(P.zAtt); return [0, P.zShift > 0 ? t : -t]; }
      return [1, 0];
    }
    if (f === 'orders') {
      var k0 = FOV / P.a, r = Math.min(1.5, 0.45 * k0), sel = ORDERSETS[P.orders] || [0], i;
      for (i = 0; i < sel.length; i++) { var dxb = fx - sel[i] * k0; if (dxb * dxb + fy * fy <= r * r) return [1, 0]; }
      return [0, 0];
    }
    return [1, 0];                                     /* lowpass: the pupil alone */
  }
  function buildMask(P, N, buf) {
    var n2 = N * N, tr = buf && buf.re.length === n2 ? buf.re : new Float64Array(n2), ti = buf && buf.im.length === n2 ? buf.im : new Float64Array(n2), lu = P.lam / 1000, i, j;
    for (j = 0; j < N; j++) {
      var fy = j < N / 2 ? j : j - N, sy = lu * fy / FOV;
      for (i = 0; i < N; i++) {
        var fx = i < N / 2 ? i : i - N, m = maskAt(P, lu * fx / FOV, sy, fx, fy);
        tr[j * N + i] = m[0]; ti[j * N + i] = m[1];
      }
    }
    return { re: tr, im: ti };
  }
  /* coherent: f_B = FT⁻¹{T·F} */
  function coherentImage(F, Tm, N, buf) {
    var n2 = N * N, k, re, im, I;
    if (buf && buf.I && buf.I.length === n2 && buf.re) { re = buf.re; im = buf.im; I = buf.I; }
    else { re = new Float64Array(n2); im = new Float64Array(n2); I = new Float64Array(n2); }
    for (k = 0; k < n2; k++) {
      re[k] = F.re[k] * Tm.re[k] - F.im[k] * Tm.im[k];
      im[k] = F.re[k] * Tm.im[k] + F.im[k] * Tm.re[k];
    }
    fft2(re, im, N, true);
    for (k = 0; k < n2; k++) I[k] = re[k] * re[k] + im[k] * im[k];
    return { re: re, im: im, I: I };
  }
  /* incoherent: OTF = FT{|h|²}/FT{|h|²}(0), h = FT⁻¹{T}; I_B = FT⁻¹{FT{|f_O|²}·OTF} */
  function makeOTF(Tm, N) {
    var n2 = N * N, hr = new Float64Array(Tm.re), hi = new Float64Array(Tm.im), k;
    fft2(hr, hi, N, true);
    var pr = new Float64Array(n2), pi = new Float64Array(n2);
    for (k = 0; k < n2; k++) pr[k] = hr[k] * hr[k] + hi[k] * hi[k];
    fft2(pr, pi, N, false);
    var n0 = pr[0] || 1;
    for (k = 0; k < n2; k++) { pr[k] /= n0; pi[k] /= n0; }
    return { re: pr, im: pi };
  }
  /* A clear circular pupil of radius NA has the closed-form OTF
     (2/π)(arccos ν̂ − ν̂√(1 − ν̂²)), ν̂ = |f|·λ/(2·NA).  It is exact where the
     N² autocorrelation above wraps around (pupil wider than N/4 bins: NA > 0.85
     at 532 nm, NA > 0.64 at 400 nm), and it saves two FFTs per mask change. */
  function circOTF(NA, lamNm, N) {
    var n2 = N * N, pr = new Float64Array(n2), pi = new Float64Array(n2), q = lamNm / 1000 / FOV / (2 * NA), i, j;
    for (j = 0; j < N; j++) {
      var fy = j < N / 2 ? j : j - N;
      for (i = 0; i < N; i++) {
        var fx = i < N / 2 ? i : i - N, nu = q * Math.sqrt(fx * fx + fy * fy);
        pr[j * N + i] = nu < 1 ? 2 / Math.PI * (Math.acos(nu) - nu * Math.sqrt(1 - nu * nu)) : 0;
      }
    }
    return { re: pr, im: pi };
  }
  function intensitySpectrum(obj, N) {
    var n2 = N * N, re = new Float64Array(n2), im = new Float64Array(n2), k;
    /* binary gratings: |f_O|² = f_O, whose exact series is obj.re; squaring the band-limited series would alias */
    var bin = obj.kind === 'grating' || obj.kind === 'mesh';
    for (k = 0; k < n2; k++) re[k] = bin ? obj.re[k] : obj.re[k] * obj.re[k] + obj.im[k] * obj.im[k];
    fft2(re, im, N, false);
    return { re: re, im: im };
  }
  function incoherentImage(F2, otf, N) {
    var n2 = N * N, re = new Float64Array(n2), im = new Float64Array(n2), k;
    for (k = 0; k < n2; k++) {
      re[k] = F2.re[k] * otf.re[k] - F2.im[k] * otf.im[k];
      im[k] = F2.re[k] * otf.im[k] + F2.im[k] * otf.re[k];
    }
    fft2(re, im, N, true);
    for (k = 0; k < n2; k++) if (re[k] < 0) re[k] = 0;   /* round-off below zero */
    return { re: null, im: null, I: re };
  }
  function contrast(I) {
    var mx = -Infinity, mn = Infinity, k;
    for (k = 0; k < I.length; k++) { if (I[k] > mx) mx = I[k]; if (I[k] < mn) mn = I[k]; }
    return { max: mx, min: mn, V: mx + mn > 1e-30 ? (mx - mn) / (mx + mn) : 0 };
  }

  /* =========================================================================
   * cached pipeline for the UI
   * ======================================================================= */
  var C = { ok: null, fk: null, ik: null };
  function objKey(N) {
    var k = S.obj + '|' + N;
    if (isPeriodic(S.obj)) k += '|' + S.a;
    if (hasPhase(S.obj)) k += '|' + S.phi;
    if (S.obj === 'hole') k += '|' + S.D;
    if (S.obj === 'text') k += '|' + S.text;
    return k;
  }
  function filtKey(N) {
    var f = S.filter, k = f + '|' + S.lam + '|' + N;
    if (f !== 'none') k += '|' + S.NA;
    if (f === 'dark') k += '|' + S.stop;
    if (f === 'slitH' || f === 'slitV') k += '|' + S.slit;
    if (f === 'orders') k += '|' + S.orders + '|' + S.a;
    if (f === 'zernike') k += '|' + S.zShift + '|' + S.zAtt;
    if (f === 'schlieren') k += '|' + S.edge;
    return k;
  }
  function pipeline() {
    var N = NDEF, ok = objKey(N), fk = filtKey(N);
    if (ok !== C.ok) {
      C.ok = ok; C.obj = makeObject(S, N); C.objS = C.obj.show || C.obj; C.F = fwd(C.obj, N); C.lv = null; C.F2 = null; C.ik = null; C.objCv = null;
      /* log power, centred with fftshift for display */
      var n2 = N * N, P = new Float64Array(n2), mx = 0, k;
      /* reference = strongest non-zero frequency, so weak scatterers (phase
         objects) still show their spectrum; the 0th order may saturate */
      for (k = 0; k < n2; k++) { P[k] = C.F.re[k] * C.F.re[k] + C.F.im[k] * C.F.im[k]; if (k > 0 && P[k] > mx) mx = P[k]; }
      if (!(mx > 0)) mx = P[0] || 1;
      O.fftshift(P, N);
      C.P = P; C.Pmax = mx;
      /* object phase range (for the tint) */
      var pm = 0; for (k = 0; k < n2; k++) { var ph = Math.abs(Math.atan2(C.obj.im[k], C.obj.re[k])); if (ph > pm) pm = ph; }
      C.phMax = pm;
    }
    if (fk !== C.fk) { C.fk = fk; C.Tm = buildMask(S, N, C.Tm); C.otf = null; C.ik = null; }
    var ik = ok + '#' + fk + '#' + S.incoh;
    if (ik !== C.ik) {
      C.ik = ik;
      if (S.incoh) {
        if (!C.F2) C.F2 = intensitySpectrum(C.obj, N);
        if (!C.otf) C.otf = S.filter === 'none' ? circOTF(1, S.lam, N) : S.filter === 'lowpass' ? circOTF(Math.min(1, S.NA), S.lam, N) : makeOTF(C.Tm, N);
        C.img = incoherentImage(C.F2, C.otf, N);
      } else C.img = coherentImage(C.F, C.Tm, N, C.img);
      C.ct = contrast(C.img.I);
      var mxI = C.ct.max;
      C.gain = mxI > 1e-12 && mxI < 0.35 ? Math.min(1e4, 1 / mxI) : (mxI > 1 ? 1 / mxI : 1);
      C.imgCv = null;
    }
    return C;
  }

  /* order bookkeeping for periodic objects (x orders) */
  function orderInfo() {
    var N = NDEF, lu = S.lam / 1000, a = S.a, k0 = Math.round(FOV / a), out = [], m;
    var F = C.F, P0 = F.re[0] * F.re[0] + F.im[0] * F.im[0];
    var mmax = Math.floor(N / 2 / k0) - (N / 2 % k0 === 0 ? 1 : 0);
    for (m = -mmax; m <= mmax; m++) {
      var fx = m * k0, idx = ((fx % N) + N) % N, p = F.re[idx] * F.re[idx] + F.im[idx] * F.im[idx];
      var s = m * lu / a, t = maskAt(S, s, 0, fx, 0);
      out.push({ m: m, s: s, rel: P0 > 0 ? p / P0 : (p > 0 ? 1 : 0), amp: Math.sqrt(p), pass: (t[0] * t[0] + t[1] * t[1]) > 1e-12, shifted: Math.abs(t[1]) > 1e-12, evan: Math.abs(s) > 1 });
    }
    return out;
  }
  function present(o) { return o.rel > 1e-7 || o.m === 0; }
  function ordersText(list, want) {
    /* compact "0, ±1, +2" from a list of {m} with flag want(o) */
    var pos = {}, i, out = [], mx = 0;
    for (i = 0; i < list.length; i++) if (want(list[i])) { pos[list[i].m] = true; mx = Math.max(mx, Math.abs(list[i].m)); }
    if (pos[0]) out.push('0');
    var run = 0, m;
    for (m = 1; m <= mx; m++) {
      if (pos[m] && pos[-m]) out.push('±' + m); else if (pos[m]) out.push('+' + m); else if (pos[-m]) out.push('−' + m);
    }
    if (out.length > 6) { run = out.length; out = out.slice(0, 3).concat(['…', out[run - 1]]); }
    return out.length ? out.join(', ') : T('none');
  }

  /* =========================================================================
   * layout
   * ======================================================================= */
  var LAY = null;
  function layout() {
    var W = OV.W, H = OV.H, top = OV.topInset(64), bot = 48, gap = 12;
    var bh = Math.max(118, Math.min(158, Math.round(H * 0.2)));
    var band = { x: 14, y: top, w: W - 28, h: bh };
    var y0 = top + bh + 10, avail = H - bot - y0;
    var colW = Math.floor((W - 28 - 2 * gap) / 3);
    var s = Math.max(110, Math.min(colW - 16, avail - 56));
    var rem = avail - (s + 56);
    var prof = null;
    if (rem >= 140) prof = { h: Math.min(230, rem - 8) };
    var cardW = s + 16, total = 3 * cardW + 2 * gap, x0 = Math.round((W - total) / 2);
    var cy = y0;
    var P = [], i;
    for (i = 0; i < 3; i++) {
      var cx = x0 + i * (cardW + gap);
      P.push({ x: cx, y: cy, w: cardW, h: s + 56, ix: cx + 8, iy: cy + 28, s: s });
    }
    if (prof) prof = { x: x0, y: cy + s + 56 + 10, w: total, h: prof.h };
    LAY = { band: band, P: P, prof: prof };
    return LAY;
  }

  /* =========================================================================
   * drawing
   * ======================================================================= */
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function paint(cv, fn) {
    var g = cv.getContext('2d'), w = cv.width, h = cv.height, img = g.createImageData(w, h), d = img.data, i, j, k = 0, rgb = [0, 0, 0];
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) {
      fn(i, j, rgb);
      d[k] = rgb[0]; d[k + 1] = rgb[1]; d[k + 2] = rgb[2]; d[k + 3] = 255; k += 4;
    }
    g.putImageData(img, 0, 0);
  }
  function lamRGB255() { var c = O.lambdaRGB(S.lam); return [c[0] * 255, c[1] * 255, c[2] * 255]; }

  /* subscript label: base + small lowered sub + rest */
  function subText(x, y, parts, color, px, align, weight) {
    var ctx = OV.ctx, i, w = 0;
    for (i = 0; i < parts.length; i++) { ctx.font = OV.font(parts[i].sub ? px * 0.72 : px, weight || '600'); w += ctx.measureText(parts[i].t).width; }
    var xx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    for (i = 0; i < parts.length; i++) {
      var p = parts[i], sz = p.sub ? px * 0.72 : px;
      ctx.font = OV.font(sz, weight || '600'); ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(p.t, xx, y + (p.sub ? px * 0.3 : 0));
      xx += ctx.measureText(p.t).width;
    }
    return w;
  }
  function fO(rest) { return [{ t: 'f' }, { t: 'O', sub: true }, { t: rest || '(x,y)' }]; }
  function fB(rest) { return [{ t: 'f' }, { t: 'B', sub: true }, { t: rest || '(X,Y)' }]; }

  /* ---- object panel ---- */
  function objCanvas() {
    if (C.objCv) return C.objCv;
    var N = NDEF, cv = canvasOf(N, N), o = C.objS, ph = hasPhase(S.obj), pm = Math.max(1e-6, C.phMax);
    paint(cv, function (i, j, out) {
      var k = j * N + i, re = o.re[k], im = o.im[k], A = Math.sqrt(re * re + im * im), base = 14 + 226 * A;
      if (!ph) { out[0] = base; out[1] = base; out[2] = base + 4 * A; return; }
      var p = Math.atan2(im, re) / pm, w = Math.min(1, Math.abs(p)) * 0.9;
      var tc = p >= 0 ? [60, 190, 255] : [255, 160, 70];
      out[0] = base * (1 - w) + tc[0] * A * w; out[1] = base * (1 - w) + tc[1] * A * w; out[2] = base * (1 - w) + tc[2] * A * w;
    });
    C.objCv = cv;
    return cv;
  }
  /* ---- image panel ---- */
  /* colour look-up tables (black → λ colour), 0..LUTN */
  var LUTN = 1023;
  function lutFor(gamma, r0, g0, b0) {
    var L = lamRGB255(), t = new Uint8ClampedArray(3 * (LUTN + 1)), q;
    for (q = 0; q <= LUTN; q++) {
      var v = Math.pow(q / LUTN, gamma);
      t[3 * q] = r0 + (L[0] - r0) * v; t[3 * q + 1] = g0 + (L[1] - g0) * v; t[3 * q + 2] = b0 + (L[2] - b0) * v;
    }
    return t;
  }
  function imgCanvas() {
    var key = C.ik + '|' + S.lam;
    if (C.imgCv && C.imgKey === key) return C.imgCv;
    var N = NDEF, cv = C.imgCv && C.imgCv.width === N ? C.imgCv : canvasOf(N, N), I = C.img.I, g = C.gain, lut = lutFor(0.8, 0, 0, 0);
    var cx = cv.getContext('2d'), img = cx.createImageData(N, N), d = img.data, k, n2 = N * N;
    for (k = 0; k < n2; k++) {
      var v = I[k] * g, o = 4 * k;
      if (v <= 1) { var q = 3 * ((v > 0 ? v : 0) * LUTN | 0); d[o] = lut[q]; d[o + 1] = lut[q + 1]; d[o + 2] = lut[q + 2]; }
      else {                                           /* over-exposed: blend toward white */
        var w = Math.min(0.6, (v - 1) * 0.5), q2 = 3 * LUTN;
        d[o] = lut[q2] + (255 - lut[q2]) * w; d[o + 1] = lut[q2 + 1] + (255 - lut[q2 + 1]) * w; d[o + 2] = lut[q2 + 2] + (255 - lut[q2 + 2]) * w;
      }
      d[o + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    C.imgCv = cv; C.imgKey = key;
    return cv;
  }
  /* ---- Fourier panel: rendered at display resolution, |sinθ| ≤ SMAX ----
     log levels are cached per object (C.lv, centred); a paint is then only
     index look-ups, which keeps a pupil drag cheap */
  function specCanvas(s) {
    var px = Math.min(640, Math.round(s * (OV.dpr || 1)));
    var key = C.fk + '|' + C.ok + '|' + px;
    if (C.specCv && C.specKey === key) return C.specCv;
    var N = NDEF, h2 = N / 2, lu = S.lam / 1000, kc = SMAX * FOV / lu, Tm = C.Tm, hatch = Math.max(5, Math.round(6 * (OV.dpr || 1))), i, j;
    if (!C.lv) {
      var n2 = N * N, lv = new Uint16Array(n2), Pm = C.Pmax || 1, k;
      for (k = 0; k < n2; k++) { var l = 1 + Math.log(C.P[k] / Pm + 1e-300) / Math.LN10 / DEC; lv[k] = (l < 0 ? 0 : l > 1 ? 1 : l) * LUTN; }
      C.lv = lv;
    }
    var lut = lutFor(1.35, 6, 6, 8), colS = new Int32Array(px), colM = new Int32Array(px), u2 = new Float64Array(px);
    for (i = 0; i < px; i++) {
      var u = (i + 0.5) / px * 2 - 1, fx = Math.round(u * kc);
      colS[i] = fx < -h2 || fx >= h2 ? -1 : fx + h2; colM[i] = ((fx % N) + N) % N; u2[i] = u * u * SMAX * SMAX;
    }
    var cv = C.specCv && C.specCv.width === px ? C.specCv : canvasOf(px, px), cx = cv.getContext('2d'), img = cx.createImageData(px, px), d = img.data, o = 0;
    for (j = 0; j < px; j++) {
      var rS = colS[j], rM = colM[j], v2 = u2[j];
      for (i = 0; i < px; i++, o += 4) {
        d[o + 3] = 255;
        if (rS < 0 || colS[i] < 0) { d[o] = d[o + 1] = d[o + 2] = 6; continue; }
        var q = 3 * C.lv[rS * N + colS[i]], r = lut[q], g = lut[q + 1], b = lut[q + 2];
        var idx = rM * N + colM[i];
        if (u2[i] + v2 > 1) { r = r * 0.35 + 10; g = g * 0.35 + 10; b = b * 0.4 + 14; }
        else if (Tm.re[idx] === 0 && Tm.im[idx] === 0) {
          if ((i + j) % hatch === 0) { r = r * 0.25 + 70; g = g * 0.25 + 70; b = b * 0.25 + 78; } else { r = r * 0.25 + 14; g = g * 0.25 + 14; b = b * 0.25 + 18; }
        }
        d[o] = r; d[o + 1] = g; d[o + 2] = b;
      }
    }
    cx.putImageData(img, 0, 0);
    C.specCv = cv; C.specKey = key;
    return cv;
  }

  /* a pill on the always-dark image panels (OV.pill follows the theme) */
  function darkPill(str, x, y, color, px, align) {
    var ctx = OV.ctx;
    ctx.font = OV.font(px, '600');
    var w = ctx.measureText(str).width + 10, h = px + 8, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.fillStyle = 'rgba(10,13,20,0.72)'; OV.rrect(x0, y - h / 2, w, h, 5); ctx.fill();
    OV.text(str, x0 + 5, y + 0.5, color, px, 'left', 'middle', '600');
    return w;
  }
  function sToPx(p, sx, sy) { var h = p.s / 2; return [p.ix + h + sx / SMAX * h, p.iy + h + sy / SMAX * h]; }
  function pxToS(p, x, y) { var h = p.s / 2; return [(x - p.ix - h) / h * SMAX, (y - p.iy - h) / h * SMAX]; }
  function rowToPx(p, yum) { return p.iy + (yum / FOV + 0.5) * p.s; }

  function drawPanels(info) {
    var c = OV.col(), ctx = OV.ctx, P = LAY.P, i;
    for (i = 0; i < 3; i++) OV.card(P[i].x, P[i].y, P[i].w, P[i].h);
    /* titles */
    var t0 = P[0].y + 15;
    var w0 = subText(P[0].x + 12, t0, [{ t: T('object') + '  ' }], c.text, 12, 'left', '700');
    subText(P[0].x + 12 + w0, t0, fO(), c.muted, 12, 'left', '600');
    var w1 = subText(P[1].x + 12, t0, [{ t: T('Fourier plane') + '  ' }], c.text, 12, 'left', '700');
    subText(P[1].x + 12 + w1, t0, [{ t: 'T(u,v) · FT{' }, { t: 'f' }, { t: 'O', sub: true }, { t: '}' }], c.muted, 12, 'left', '600');
    var w2 = subText(P[2].x + 12, t0, [{ t: T('image') + '  ' }], c.text, 12, 'left', '700');
    subText(P[2].x + 12 + w2, t0, [{ t: '|' }, { t: 'f' }, { t: 'B', sub: true }, { t: '(X,Y)|²' }], c.muted, 12, 'left', '600');
    if (S.incoh) OV.pill(T('incoherent'), P[2].x + P[2].w - 10, t0, c.orange, 10.5, 'right');

    /* object */
    var p0 = P[0], p1 = P[1], p2 = P[2];
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(objCanvas(), p0.ix, p0.iy, p0.s, p0.s);
    if (S.obj === 'target') {
      var g = targetGroups(), sc = p0.s / FOV;
      for (i = 0; i < g.length; i++) {
        var gx = p0.ix + (g[i].x + 1.25 * g[i].p + FOV / 2) * sc, gy = p0.iy + (g[i].y + FOV / 2) * sc - 7;
        if (2.5 * g[i].p * sc > 9) OV.text(fmt(g[i].p), gx, gy, c.light ? '#e0e6f0' : c.muted, 9.5, 'center', 'middle', '600');
      }
    }
    /* image */
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(imgCanvas(), p2.ix, p2.iy, p2.s, p2.s);
    /* spectrum */
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(specCanvas(p1.s), p1.ix, p1.iy, p1.s, p1.s);
    for (i = 0; i < 3; i++) { ctx.strokeStyle = c.line2; ctx.lineWidth = 1; ctx.strokeRect(P[i].ix - 0.5, P[i].iy - 0.5, P[i].s + 1, P[i].s + 1); }
    drawFourierOverlay(p1, info);

    /* captions: scale bars + sinθ ticks */
    var by = p0.iy + p0.s + 14, sb = p0.s * 10 / FOV;
    [p0, p2].forEach(function (p) {
      OV.line(p.ix + 4, by, p.ix + 4 + sb, by, c.text, 2);
      OV.text('10 µm', p.ix + 10 + sb, by, c.muted, 10.5, 'left', 'middle', '600');
    });
    var cap = hasPhase(S.obj) ? T('brightness |f_O|, colour arg f_O') : T('brightness = |f_O|');
    ctx.font = OV.font(10);
    if (ctx.measureText(cap).width < p0.s - sb - 60) OV.text(cap, p0.ix + p0.s, by, c.muted, 10, 'right', 'middle');
    ctx.font = OV.font(10);
    var showUp = ctx.measureText(T('shown upright')).width < p2.s - sb - 60;
    var tk = [-1, -0.5, 0, 0.5, 1];
    for (i = 0; i < tk.length; i++) {
      var tp = sToPx(p1, tk[i], 0)[0];
      OV.line(tp, p1.iy + p1.s, tp, p1.iy + p1.s + 4, c.muted, 1);
      OV.text(tk[i] === 0 ? '0' : fmt(tk[i]), tp, by + 1, c.muted, 10, 'center');
    }
    OV.text('sinθ = λu  →', p1.ix + 6, p1.iy + p1.s - 10, 'rgba(200,210,230,0.75)', 10, 'left', 'middle', '600');
    if (showUp) OV.text(T('shown upright'), p2.ix + p2.s, by, c.muted, 10, 'right', 'middle');
    if (C.gain > 1.01) darkPill(T('gain') + ' ×' + (C.gain >= 10 ? Math.round(C.gain) : C.gain.toFixed(C.gain < 1 ? 2 : 1)), p2.ix + p2.s - 6, p2.iy + 14, '#ffcf5c', 10.5, 'right');

    /* profile row marker */
    if (S.profile) {
      [p0, p2].forEach(function (p) {
        var ry = rowToPx(p, S.row);
        ctx.save(); ctx.globalAlpha = 0.85;
        OV.line(p.ix, ry, p.ix + p.s, ry, c.light ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.55)', 1, [4, 4]);
        ctx.restore();
        ctx.beginPath(); ctx.moveTo(p.ix - 1, ry - 5); ctx.lineTo(p.ix + 6, ry); ctx.lineTo(p.ix - 1, ry + 5); ctx.closePath(); ctx.fillStyle = c.warn; ctx.fill();
      });
      if (!LAY.prof) drawProfileOverlay(p2);
    }
  }

  function drawFourierOverlay(p, info) {
    var c = OV.col(), ctx = OV.ctx, h = p.s / 2, cx = p.ix + h, cy = p.iy + h, sc = h / SMAX, lc = O.lambdaCss(S.lam), f = S.filter;
    ctx.save(); ctx.beginPath(); ctx.rect(p.ix, p.iy, p.s, p.s); ctx.clip();
    /* glowing order spots for periodic objects */
    if (info.orders) {
      var L = O.lambdaRGB(S.lam), i, k0px = (S.lam / 1000 / S.a) * sc, mesh = S.obj === 'mesh';
      var spots = [];
      for (i = 0; i < info.orders.length; i++) {
        var o = info.orders[i];
        if (!present(o) || Math.abs(o.s) > SMAX) continue;
        if (!mesh) spots.push([o.s, 0, o.rel, o.pass]);
      }
      if (mesh) {
        var mm = Math.floor(SMAX * S.a / (S.lam / 1000)), mx, my;
        var N = NDEF, k0 = Math.round(FOV / S.a), F = C.F, D0 = F.re[0] * F.re[0] + F.im[0] * F.im[0];
        for (mx = -mm; mx <= mm; mx++) for (my = -mm; my <= mm; my++) {
          var fx = mx * k0, fy = my * k0;
          if (Math.abs(fx) >= N / 2 || Math.abs(fy) >= N / 2) continue;
          var idx = ((fy + N) % N) * N + ((fx + N) % N), pw = (F.re[idx] * F.re[idx] + F.im[idx] * F.im[idx]) / D0;
          var sx = mx * S.lam / 1000 / S.a, sy = my * S.lam / 1000 / S.a, tt = maskAt(S, sx, sy, fx, fy);
          if (pw > 1e-6) spots.push([sx, sy, pw, tt[0] * tt[0] + tt[1] * tt[1] > 1e-12]);
        }
      }
      for (i = 0; i < spots.length; i++) {
        var sp = spots[i], q = sToPx(p, sp[0], sp[1]), st = Math.sqrt(Math.min(1, sp[2]));
        var rad = 5 + 13 * Math.sqrt(st), al = (sp[3] ? 0.95 : 0.35) * Math.max(0.25, st);
        var gr = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], rad);
        gr.addColorStop(0, 'rgba(255,255,255,' + al + ')');
        gr.addColorStop(0.25, 'rgba(' + Math.round(L[0] * 255) + ',' + Math.round(L[1] * 255) + ',' + Math.round(L[2] * 255) + ',' + al * 0.8 + ')');
        gr.addColorStop(1, 'rgba(' + Math.round(L[0] * 255) + ',' + Math.round(L[1] * 255) + ',' + Math.round(L[2] * 255) + ',0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(q[0], q[1], rad, 0, 2 * Math.PI); ctx.fill();
      }
      /* order labels along u */
      if (k0px > 15) for (i = 0; i < info.orders.length; i++) {
        var od = info.orders[i];
        if (!present(od) || Math.abs(od.s) > SMAX * 0.97) continue;
        var qq = sToPx(p, od.s, 0), lab = od.m === 0 ? '0' : (od.m > 0 ? '+' : '−') + Math.abs(od.m);
        OV.text(lab, qq[0], qq[1] - 15, od.evan ? c.muted : od.pass ? c.good : c.bad, 10.5, 'center', 'middle', '700');
      }
    }
    /* sinθ = 1 circle */
    ctx.beginPath(); ctx.arc(cx, cy, sc, 0, 2 * Math.PI); ctx.strokeStyle = 'rgba(200,210,230,0.5)'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]);
    OV.text('sinθ = 1', cx + sc * 0.72 + 4, cy + sc * 0.72 + 6, 'rgba(200,210,230,0.7)', 9.5, 'left', 'middle', '600');
    /* filter outlines */
    var acc = '#7fb0ff', wc = '#ffcf5c', pk = '#ff7ad0';
    if (f !== 'none') {
      ctx.beginPath(); ctx.arc(cx, cy, S.NA * sc, 0, 2 * Math.PI); ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.stroke();
      var hx = cx + S.NA * sc * Math.cos(-0.6), hy = cy + S.NA * sc * Math.sin(-0.6);
      OV.dot(hx, hy, 4.5, acc, '#0b0e14');
      darkPill(T('pupil') + ' NA ' + S.NA.toFixed(2), Math.min(p.ix + p.s - 4, hx + 8), Math.max(p.iy + 12, hy - 12), acc, 10, hx + 90 > p.ix + p.s ? 'right' : 'left');
    }
    if (f === 'dark') { ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.5, S.stop * sc), 0, 2 * Math.PI); ctx.strokeStyle = wc; ctx.lineWidth = 1.6; ctx.stroke(); }
    if (f === 'slitH' || f === 'slitV') {
      var sw = S.slit * sc, ext = S.NA * sc;
      if (f === 'slitH') { OV.line(cx - ext, cy - sw, cx + ext, cy - sw, wc, 1.4); OV.line(cx - ext, cy + sw, cx + ext, cy + sw, wc, 1.4); }
      else { OV.line(cx - sw, cy - ext, cx - sw, cy + ext, wc, 1.4); OV.line(cx + sw, cy - ext, cx + sw, cy + ext, wc, 1.4); }
    }
    if (f === 'orders') {
      var sel = ORDERSETS[S.orders], j;
      for (j = 0; j < sel.length; j++) { var qo = sToPx(p, sel[j] * S.lam / 1000 / S.a, 0); ctx.beginPath(); ctx.arc(qo[0], qo[1], 7, 0, 2 * Math.PI); ctx.strokeStyle = c.good; ctx.lineWidth = 1.6; ctx.stroke(); }
    }
    if (f === 'zernike') {
      ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 2 * Math.PI); ctx.strokeStyle = pk; ctx.lineWidth = 2; ctx.stroke();
      darkPill((S.zShift > 0 ? '+' : '−') + 'π/2, τ = ' + fmt(S.zAtt), cx + 10, cy + 16, pk, 10, 'left');
    }
    if (f === 'schlieren') {
      var ex = cx + S.edge * sc;
      OV.line(ex, p.iy, ex, p.iy + p.s, wc, 2.2);
      darkPill(T('knife edge'), ex - 6, p.iy + p.s - 14, wc, 10, 'right');
    }
    ctx.restore();
    if (f !== 'none' && f !== 'lowpass') darkPill(T('blocked') + ' ▨', p.ix + 6, p.iy + 14, 'rgba(200,210,230,0.85)', 10, 'left');
  }

  /* profile inside the image panel (when there is no room for a separate chart) */
  function profileData() {
    var N = NDEF, j = Math.max(0, Math.min(N - 1, Math.round(S.row / FOV * N + N / 2))), i, ob = [], im = [], ph = [];
    for (i = 0; i < N; i++) {
      var k = j * N + i, x = (i - N / 2) * FOV / N;
      ob.push([x, C.objS.re[k] * C.objS.re[k] + C.objS.im[k] * C.objS.im[k]]);
      im.push([x, C.img.I[k]]);
      ph.push([x, Math.atan2(C.obj.im[k], C.obj.re[k])]);
    }
    return { ob: ob, im: im, ph: ph };
  }
  function drawProfileOverlay(p) {
    var ctx = OV.ctx, d = profileData(), h = p.s * 0.3, y1 = p.iy + p.s - 6, y0 = y1 - h, i;
    var g = C.gain >= 1 ? C.gain : 1, ymax = 1.15;
    ctx.save(); ctx.beginPath(); ctx.rect(p.ix, p.iy, p.s, p.s); ctx.clip();
    ctx.fillStyle = 'rgba(5,8,14,0.55)'; ctx.fillRect(p.ix, y0 - 6, p.s, h + 12);
    function pts(arr, sc) { var out = []; for (i = 0; i < arr.length; i++) out.push([p.ix + (i + 0.5) / arr.length * p.s, y1 - Math.min(ymax, arr[i][1] * sc) / ymax * h]); return out; }
    OV.poly(pts(d.ob, 1), 'rgba(235,240,250,0.7)', 1.2, [3, 3]);
    OV.poly(pts(d.im, g), O.lambdaCss(S.lam), 2);
    ctx.restore();
  }
  function drawProfilePlot() {
    var c = OV.col(), r = LAY.prof, d = profileData(), g = C.gain >= 1 ? C.gain : 1, i, mx = 1;
    var im = [];
    for (i = 0; i < d.im.length; i++) { im.push([d.im[i][0], d.im[i][1] * g]); mx = Math.max(mx, im[i][1]); }
    var curves = [{ pts: d.ob, color: c.muted, width: 1.4, dash: [4, 3], label: T('|f_O|² object') }];
    var ymin = 0;
    if (hasPhase(S.obj)) {
      curves.push({ pts: d.ph, color: c.violet, width: 1.4, label: T('φ(x) phase (rad)') });
      for (i = 0; i < d.ph.length; i++) ymin = Math.min(ymin, d.ph[i][1]);
    }
    curves.push({ pts: im, color: O.lambdaCss(S.lam), width: 2.2, label: T('I_B image') + (g > 1.01 ? ' ×' + (g >= 10 ? Math.round(g) : g.toFixed(1)) : ''), fill: O.lambdaCss(S.lam, 0.12) });
    OV.plot(r, { title: T('Intensity profile along the marked row') + '  (y = ' + fmt(S.row) + ' µm)', xr: [-FOV / 2, FOV / 2], yr: [ymin * 1.1, mx * 1.08], xlabel: T('x (µm)'), curves: curves, legend: false, padL: 40 });
    /* legend in the title row */
    var lx = r.x + r.w - 12, ly = r.y + 15, q;
    for (q = curves.length - 1; q >= 0; q--) {
      OV.ctx.font = OV.font(11, '600');
      var tw = OV.ctx.measureText(curves[q].label).width;
      OV.text(curves[q].label, lx, ly, c.text, 11, 'right', 'middle', '600');
      OV.line(lx - tw - 24, ly, lx - tw - 6, ly, curves[q].color, 2.4, curves[q].dash);
      lx -= tw + 40;
    }
  }

  /* ---- the 4f schematic --------------------------------------------------- */
  function drawLens(x, cy, hh, c) {
    var ctx = OV.ctx, t = 7;
    ctx.beginPath();
    ctx.moveTo(x, cy - hh);
    ctx.quadraticCurveTo(x + 2 * t, cy, x, cy + hh);
    ctx.quadraticCurveTo(x - 2 * t, cy, x, cy - hh);
    ctx.closePath();
    ctx.fillStyle = c.glass; ctx.fill(); ctx.strokeStyle = c.glassEdge; ctx.lineWidth = 1.3; ctx.stroke();
  }
  function drawBand(info) {
    var c = OV.col(), ctx = OV.ctx, b = LAY.band, lc = O.lambdaCss(S.lam), i, j;
    OV.card(b.x, b.y, b.w, b.h);
    var top = b.y + 26, bot = b.y + b.h - 20, cy = (top + bot) / 2, Hb = (bot - top) / 2;
    var xO = b.x + 86, xI = b.x + b.w - 86, f = (xI - xO) / 4, xL1 = xO + f, xF = xO + 2 * f, xL2 = xO + 3 * f;
    var Hf = 0.8 * Hb, lu = S.lam / 1000, N = NDEF;
    LAY.sch = { xO: xO, xF: xF, xI: xI, cy: cy, Hf: Hf, Hb: Hb };
    /* optical axis */
    OV.line(b.x + 10, cy, b.x + b.w - 10, cy, c.line2, 1, [2, 4]);
    /* labels */
    var ly = b.y + 13;
    subText(xO, ly, [{ t: T('object') }], c.text, 11, 'center', '700');
    subText(xL1, ly, [{ t: 'L' }, { t: '1', sub: true }], c.text, 11, 'center', '700');
    subText(xF, ly, [{ t: T('Fourier plane') + ' · ' + T('filter') }], c.text, 11, 'center', '700');
    subText(xL2, ly, [{ t: 'L' }, { t: '2', sub: true }], c.text, 11, 'center', '700');
    subText(xI, ly, [{ t: T('image') }], c.text, 11, 'center', '700');
    /* f dimension marks */
    var dy = bot + 9;
    for (i = 0; i < 4; i++) {
      var xa = xO + i * f + 4, xb = xO + (i + 1) * f - 4;
      OV.line(xa, dy, xb, dy, c.muted, 1);
      OV.line(xa, dy - 3, xa, dy + 3, c.muted, 1); OV.line(xb, dy - 3, xb, dy + 3, c.muted, 1);
      OV.pill('f', (xa + xb) / 2, dy, c.muted, 10, 'center', 0.9);
    }
    ctx.save(); ctx.beginPath(); ctx.rect(b.x + 1, top - 4, b.w - 2, bot - top + 8); ctx.clip();
    /* incident plane wave */
    var ph = (S.flow * 0.6) % 14;
    for (i = 0; i < 6; i++) {
      var wx = b.x + 14 + i * 14 + ph;
      if (wx > xO - 4) continue;
      OV.line(wx, cy - Hb * 0.55, wx, cy + Hb * 0.55, O.lambdaCss(S.lam, 0.25 + 0.1 * i), 1.6);
    }
    /* rays */
    if (S.rays) {
      var y0s = [-0.3 * Hb, 0, 0.3 * Hb];
      ctx.lineWidth = 1.3;
      if (S.playing) { ctx.setLineDash([6, 8]); ctx.lineDashOffset = -S.flow; }
      var drawn = false;
      if (info.orders) {
        for (i = 0; i < info.orders.length; i++) {
          var o = info.orders[i];
          if (!present(o) || o.evan || Math.abs(o.m) > 4) continue;
          var yF = o.s * Hf, al = 0.25 + 0.75 * Math.sqrt(Math.min(1, o.rel));
          ctx.strokeStyle = O.lambdaCss(S.lam, al);
          for (j = 0; j < y0s.length; j++) {
            var y0 = y0s[j];
            ctx.beginPath();
            ctx.moveTo(xO, cy - y0); ctx.lineTo(xL1, cy - (y0 + yF)); ctx.lineTo(xF, cy - yF);
            if (o.pass) { ctx.lineTo(xL2, cy - (yF - y0)); ctx.lineTo(xI, cy + y0); }
            ctx.stroke();
          }
          drawn = true;
        }
      }
      if (!drawn) {
        /* non-periodic: undiffracted bundle + a fan of scattered light */
        var openLo = 1, openHi = -1, s;
        for (s = -1; s <= 1.0001; s += 0.01) {
          var fxb = s * FOV / lu, tm = maskAt(S, s, 0, Math.round(fxb), 0);
          if (tm[0] * tm[0] + tm[1] * tm[1] > 1e-12) { openLo = Math.min(openLo, s); openHi = Math.max(openHi, s); }
        }
        ctx.setLineDash([]);
        ctx.fillStyle = O.lambdaCss(S.lam, 0.09);
        ctx.beginPath(); ctx.moveTo(xO, cy - 0.3 * Hb); ctx.lineTo(xL1, cy - Hb); ctx.lineTo(xF, cy - Hf); ctx.lineTo(xF, cy + Hf); ctx.lineTo(xL1, cy + Hb); ctx.lineTo(xO, cy + 0.3 * Hb); ctx.closePath(); ctx.fill();
        if (openHi >= openLo) {
          ctx.beginPath(); ctx.moveTo(xF, cy - openHi * Hf); ctx.lineTo(xL2, cy - Hb * Math.min(1, 0.3 + openHi)); ctx.lineTo(xI, cy - 0.3 * Hb); ctx.lineTo(xI, cy + 0.3 * Hb); ctx.lineTo(xL2, cy + Hb * Math.min(1, 0.3 - openLo)); ctx.lineTo(xF, cy - openLo * Hf); ctx.closePath(); ctx.fill();
        }
        if (S.playing) ctx.setLineDash([6, 8]);
        var t0 = maskAt(S, 0, 0, 0, 0), dcPass = t0[0] * t0[0] + t0[1] * t0[1] > 1e-12;
        ctx.strokeStyle = O.lambdaCss(S.lam, 0.9);
        for (j = 0; j < y0s.length; j++) {
          ctx.beginPath(); ctx.moveTo(xO, cy - y0s[j]); ctx.lineTo(xL1, cy - y0s[j]); ctx.lineTo(xF, cy);
          if (dcPass) { ctx.lineTo(xL2, cy + y0s[j]); ctx.lineTo(xI, cy + y0s[j]); }
          ctx.stroke();
        }
      }
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }
    ctx.restore();
    /* lenses */
    drawLens(xL1, cy, Hb, c); drawLens(xL2, cy, Hb, c);
    /* object strip: |f_O| along the central row, x upward */
    var o = C.objS, row = N / 2, stripH = 2 * Hb * 0.85, n = 96, k;
    for (k = 0; k < n; k++) {
      var ii = Math.floor((k + 0.5) / n * N), kk = row * N + ii, A = Math.sqrt(o.re[kk] * o.re[kk] + o.im[kk] * o.im[kk]);
      var ph2 = Math.atan2(o.im[kk], o.re[kk]), gy = cy + stripH / 2 - (k + 1) * stripH / n;
      var v = Math.round(20 + 215 * A);
      ctx.fillStyle = hasPhase(S.obj) ? 'rgb(' + Math.round(v * (1 - 0.6 * Math.max(0, ph2 / Math.max(1e-6, C.phMax)))) + ',' + v + ',' + v + ')' : 'rgb(' + v + ',' + v + ',' + v + ')';
      ctx.fillRect(xO - 3, gy, 6, stripH / n + 0.6);
    }
    ctx.strokeStyle = c.line2; ctx.lineWidth = 1; ctx.strokeRect(xO - 3.5, cy - stripH / 2 - 0.5, 7, stripH + 1);
    /* image strip (the 4f image is inverted: X → −x) */
    var I = C.img.I;
    var L = lamRGB255();
    for (k = 0; k < n; k++) {
      var i2 = Math.floor((k + 0.5) / n * N), v2 = Math.pow(Math.min(1, I[row * N + i2] * C.gain), 0.8);
      var gy2 = cy - stripH / 2 + k * stripH / n;
      ctx.fillStyle = 'rgb(' + Math.round(L[0] * v2) + ',' + Math.round(L[1] * v2) + ',' + Math.round(L[2] * v2) + ')';
      ctx.fillRect(xI - 3, gy2, 6, stripH / n + 0.6);
    }
    ctx.strokeStyle = c.line2; ctx.strokeRect(xI - 3.5, cy - stripH / 2 - 0.5, 7, stripH + 1);
    /* filter plate in the Fourier plane: opaque where T(u, 0) = 0 */
    var segTop = cy - 1.1 * Hf - 6, segBot = cy + 1.1 * Hf + 6, yy;
    ctx.fillStyle = c.light ? '#3a4152' : '#5a6273';
    for (yy = segTop; yy <= segBot; yy += 1) {
      var su = (cy - yy) / Hf, fxp = Math.round(su * FOV / lu), mt = Math.abs(su) > 1 ? [0, 0] : maskAt(S, su, 0, fxp, 0);
      var opq = S.filter !== 'none' && mt[0] * mt[0] + mt[1] * mt[1] < 1e-12;
      if (opq) ctx.fillRect(xF - 3, yy, 6, 1.05);
    }
    if (S.filter === 'zernike') { ctx.fillStyle = '#ff7ad0'; ctx.fillRect(xF - 4, cy - 3, 8, 6); }
    if (S.filter === 'dark') { var hs = Math.max(2.5, S.stop * Hf); ctx.fillStyle = c.warn; ctx.fillRect(xF - 4, cy - hs, 8, 2 * hs); }
    if (S.filter === 'slitH') { ctx.strokeStyle = c.warn; ctx.setLineDash([2, 3]); ctx.strokeRect(xF - 4, cy - S.NA * Hf, 8, 2 * S.NA * Hf); ctx.setLineDash([]); }
    /* order spots in the Fourier plane */
    if (info.orders) for (i = 0; i < info.orders.length; i++) {
      var od = info.orders[i];
      if (!present(od) || od.evan || Math.abs(od.m) > 4) continue;
      OV.dot(xF, cy - od.s * Hf, 1.8 + 2.4 * Math.sqrt(Math.min(1, od.rel)), od.pass ? lc : c.bad);
    }
    /* small captions */
    OV.text(T('illumination'), b.x + 12, bot + 9, c.muted, 10, 'left', 'middle', '600');
  }

  /* =========================================================================
   * render
   * ======================================================================= */
  function render() {
    if (state.mode !== 'abbe') return;
    OV.begin(); layout();
    pipeline();
    var info = { orders: isPeriodic(S.obj) ? orderInfo() : null };
    drawBand(info);
    drawPanels(info);
    if (LAY.prof && S.profile) drawProfilePlot();
    overlays(info);
  }

  function overlays(info) {
    var lu = S.lam / 1000, NA = S.filter === 'none' ? 1 : S.NA;
    if (S.incoh) setFormula('I<sub>B</sub> = |f<sub>O</sub>|² ⊗ |h|², &nbsp;h = FT⁻¹{T} &nbsp;·&nbsp; a<sub>min</sub> = λ/(2NA) = <b>' + fmt(lu / (2 * NA)) + ' µm</b>');
    else setFormula('f<sub>B</sub> = FT⁻¹{ T(u,v) · FT{f<sub>O</sub>} } &nbsp;·&nbsp; a<sub>min</sub> = λ/NA = <b>' + fmt(lu / NA) + ' µm</b>');
    var f = S.filter, hn = f === 'dark' ? T('pupil NA') + ' / ' + T('stop radius') : (f === 'slitH' || f === 'slitV') ? T('pupil NA') + ' / ' + T('slit width') : f === 'schlieren' ? T('knife-edge position') : T('pupil NA');
    setStats(T('drag in the Fourier plane') + ': ' + hn + ' · ' + T('drag an image: profile row') + ' · ' + T('Space: sweep NA'));
    readout(info);
  }

  /* ---- side-panel readout + contextual explanation ------------------------ */
  function readout(info) {
    if (!ctl.abReadout) return;
    var lu = S.lam / 1000, none = S.filter === 'none', NA = none ? 1 : S.NA;
    var rows = [
      [T('wavelength λ'), S.lam + ' nm'],
      ['NA', none ? T('open (sinθ ≤ 1)') : fmt(S.NA)],
      [T('coherent, normal incidence: λ/NA'), fmt(lu / NA) + ' µm', !S.incoh],
      [T('oblique or incoherent: λ/(2NA)'), fmt(lu / (2 * NA)) + ' µm', S.incoh]
    ];
    if (info.orders) {
      var os = info.orders;
      rows.push([T('period a'), fmt(S.a) + ' µm']);
      rows.push(['sinθ₁ = λ/a', fmt(lu / S.a)]);
      rows.push([T('orders passing'), ordersText(os, function (o) { return present(o) && o.pass; }) + (S.filter === 'zernike' ? ' (0: ' + T('shifted by π/2') + ')' : '')]);
      rows.push([T('orders blocked'), ordersText(os, function (o) { return present(o) && !o.pass && !o.evan; })]);
      var me = Math.floor(S.a / lu) + 1;
      rows.push([T('evanescent orders'), '|m| ≥ ' + me]);
    }
    if (S.obj === 'target') {
      var lim = S.incoh ? lu / (2 * NA) : lu / NA, best = null, all = TGT_TOP.concat(TGT_BOT), i;
      for (i = 0; i < all.length; i++) if (all[i] > lim && (best === null || all[i] < best)) best = all[i];
      rows.push([T('groups resolved'), best === null ? T('none') : 'p ≥ ' + fmt(best) + ' µm']);
    }
    rows.push([T('image contrast V'), C.ct.V < 1e-6 ? '0 (< 10⁻⁶)' : C.ct.V.toFixed(3), true]);
    if (C.gain > 1.01) rows.push([T('display gain'), '×' + (C.gain >= 10 ? Math.round(C.gain) : C.gain.toFixed(1))]);
    ctl.abReadout.innerHTML = OV.roGrid(rows) + '<div class="explain">' + explain(info) + '</div>';
  }

  function explain(info) {
    var lu = S.lam / 1000, f = S.filter, NA = f === 'none' ? 1 : S.NA, o = S.obj, per = !!info.orders;
    var pre = '';
    if (S.incoh) {
      pre = T('<b>Incoherent illumination.</b> The object points radiate independently, so intensities add: I<sub>B</sub> = |f<sub>O</sub>|² ⊗ |h|². The transfer function (OTF, the autocorrelation of the pupil) reaches out to 2NA/λ, so periods down to λ/(2NA) =') +
        ' ' + fmt(lu / (2 * NA)) + ' µm ' + T('remain visible, with reduced contrast: twice as fine as the coherent limit λ/NA. All phase information is lost, so phase objects stay invisible whatever the filter.');
      if (per && o !== 'pgrating') {
        var r = lu / S.a;
        if (r > NA && r < 2 * NA) pre += ' ' + T('Here λ/a =') + ' ' + fmt(r) + ' ' + T('lies between NA and 2NA: coherent light would show a uniform image, incoherent light still resolves the grating.');
        else if (r >= 2 * NA) pre += ' ' + T('Here λ/a =') + ' ' + fmt(r) + ' ' + T('exceeds 2NA: even incoherent light cannot resolve this period.');
      }
      return pre;
    }
    var phaseObj = hasPhase(o);
    if (f === 'none') {
      if (o === 'cell') return T('<b>Phase object in bright field.</b> f<sub>O</sub> = e<sup>iφ</sup> has |f<sub>O</sub>|² = 1 everywhere, so the cell is invisible: the light diffracted by it (≈ iφ) is 90° out of phase with the background and adds no intensity to first order in φ. Use phase contrast, dark field or Schlieren to see it.');
      if (o === 'pgrating') return T('<b>Weak phase grating in bright field.</b> f ≈ 1 + iφ: the diffracted orders are 90° out of phase with the 0th order, so they add (almost) no intensity and the image stays nearly uniform although the ±1 orders pass. Zernike phase contrast fixes exactly this.');
      return T('<b>No filter.</b> Every wave that can propagate reaches the image. Only spatial frequencies above 1/λ (sinθ > 1) are missing: they are evanescent and never leave the object. Choose a filter to manipulate the spectrum.');
    }
    if (f === 'lowpass') {
      if (o === 'cell') return T('<b>Phase object in bright field.</b> f<sub>O</sub> = e<sup>iφ</sup> has |f<sub>O</sub>|² = 1 everywhere, so the cell is invisible: the light diffracted by it (≈ iφ) is 90° out of phase with the background and adds no intensity to first order in φ. Use phase contrast, dark field or Schlieren to see it.');
      if (per) {
        var os = info.orders, p1 = false, m1 = false, hi = 0, i;
        for (i = 0; i < os.length; i++) {
          if (!os[i].pass || !present(os[i])) continue;
          if (os[i].m === 1) p1 = true; if (os[i].m === -1) m1 = true;
          if (os[i].m !== 0) hi = Math.max(hi, Math.abs(os[i].m));
        }
        if (o === 'pgrating' && (p1 || m1)) return T('<b>Weak phase grating in bright field.</b> f ≈ 1 + iφ: the diffracted orders are 90° out of phase with the 0th order, so they add (almost) no intensity and the image stays nearly uniform although the ±1 orders pass. Zernike phase contrast fixes exactly this.');
        if (!p1 && !m1) return T('<b>Only the 0th order passes.</b> sinθ₁ = λ/a =') + ' ' + fmt(lu / S.a) + ' ' + T('is larger than NA =') + ' ' + fmt(NA) +
          T(', so the ±1 orders miss the pupil. A single plane wave reaches the image plane: the image is uniform and carries no information about the period. <b>To see the grating you need the 0th and at least one 1st order</b>, i.e. a > λ/NA =') +
          ' ' + fmt(lu / NA) + ' µm ' + T('(with oblique illumination one 1st order suffices: a > λ/(2NA)).');
        if (hi <= 1) return T('<b>0th and ±1st orders pass.</b> Three plane waves interfere: the amplitude is the pure cosine c₀ + 2c₁ cos(2πx/a). The period is right, but the sharp edges, which are carried by the higher orders, are gone.');
        return T('<b>Orders up to') + ' ±' + hi + ' ' + T('pass.</b> Each extra pair of orders adds a finer Fourier component, and the image approaches the rectangular profile of the object. Shrink the pupil (drag the circle) and watch the orders drop out one by one.');
      }
      if (o === 'target') return T('<b>Resolution target.</b> A bar group of period p is resolved when its ±1 orders (sinθ = λ/p) pass the pupil, i.e. p > λ/NA =') + ' ' + fmt(lu / NA) + ' µm' + T('. Finer groups lose them and turn into uniform grey.');
      return T('<b>Low-pass.</b> The pupil NA =') + ' ' + fmt(NA) + ' ' + T('passes spatial frequencies up to NA/λ only: details finer than about λ/NA =') + ' ' + fmt(lu / NA) + ' µm ' +
        T('are lost. In coherent light the sharp pupil edge makes the image ring at edges (the amplitude point spread function is an Airy pattern).');
    }
    if (f === 'dark') {
      if (per && o !== 'mesh') return T('<b>Dark field, grating.</b> With the 0th order blocked, the ±1 orders interfere alone: |e<sup>iKx</sup> + e<sup>−iKx</sup>|² = 4cos²(Kx), fringes with HALF the period a/2. Dark field shows where light is scattered, not the true structure.');
      var s0 = T('<b>Dark field</b> (§7.3.1). The stop removes the undiffracted light, the 0th order. The background turns black; only light scattered by edges and small structures reaches the image, so outlines glow. Phase objects become visible too, but the signal |iφ|² ∝ φ² is quadratic in the phase.');
      if (S.stop > 0.07) s0 += ' ' + T('<b>High-pass.</b> A large stop also removes the low spatial frequencies of the object itself: uniform areas disappear and only rapid changes, the edges, remain bright.');
      return s0;
    }
    if (f === 'slitH' || f === 'slitV') {
      if (o === 'mesh') return f === 'slitH' ? T('<b>Horizontal slit, wire mesh</b> (Abbe–Porter). The slit passes only the spots on the u axis. They come from structure that varies along x, i.e. the vertical wires: the horizontal wires vanish from the image.')
        : T('<b>Vertical slit, wire mesh</b> (Abbe–Porter). The slit passes only the spots on the v axis. They come from structure that varies along y, i.e. the horizontal wires: the vertical wires vanish from the image.');
      if ((o === 'grating' || o === 'pgrating') && f === 'slitV' && lu / S.a > S.slit) return T('<b>Vertical slit, line grating.</b> All orders of a grating with vertical lines lie on the u axis; the vertical slit blocks every one except the 0th, so the image is uniform.');
      return T('<b>Slit.</b> Only spatial frequencies along one direction pass: structure that varies across the slit direction is kept, structure varying along the other direction is smeared out.');
    }
    if (f === 'orders') {
      var msg;
      if (!per) return T('<b>Selected orders.</b> The mask passes only small holes at the positions m/a of the chosen orders; for a non-periodic object this picks out a few isolated spatial frequencies.');
      if (S.orders === 'p1') msg = T('<b>Only the +1st order.</b> A single plane wave: |e<sup>iKx</sup>|² = 1, a uniform image however bright it is. Intensity patterns need interference of at least two orders.');
      else if (S.orders === 'z1') msg = T('<b>0th and +1st order.</b> Two plane waves interfere: I = c₀² + c₁² + 2c₀c₁ cos(2πx/a), cos² fringes with the period a of the grating. The grating is seen, though its rectangular shape is lost.');
      else if (S.orders === 'z11') msg = T('<b>0th and ±1st orders pass.</b> Three plane waves interfere: the amplitude is the pure cosine c₀ + 2c₁ cos(2πx/a). The period is right, but the sharp edges, which are carried by the higher orders, are gone.');
      else msg = T('<b>±1st orders without the 0th.</b> e<sup>iKx</sup> + e<sup>−iKx</sup> = 2cos(Kx), so I ∝ cos²(Kx): fringes with half the period, a/2. Without the 0th order the image is not a faithful copy.');
      var sel = ORDERSETS[S.orders], miss = false, j;
      for (j = 0; j < sel.length; j++) if (Math.abs(sel[j] * lu / S.a) > Math.min(1, NA)) miss = true;
      if (miss) msg += ' ' + T('Some of the selected orders lie outside the pupil or beyond sinθ = 1 and are missing.');
      return msg;
    }
    if (f === 'zernike') {
      var z = T('<b>Zernike phase contrast</b> (§7.3.2). f = A e<sup>iφ</sup> ≈ A + iAφ: the diffracted part iAφ is 90° out of phase with the undiffracted background A. The phase plate shifts the 0th order by') +
        ' ' + (S.zShift > 0 ? '+π/2' : '−π/2') + ' ' + T('and passes the fraction τ =') + ' ' + fmt(S.zAtt) + ' ' +
        T('of its intensity. Now both are in phase and I ≈ A²(τ ± 2√τ φ): the phase becomes brightness, linear in φ, with relative contrast 2φ/√τ, so attenuating the 0th order raises the contrast.') +
        ' ' + T('With +π/2 optically thicker parts look brighter (positive contrast), with −π/2 darker.');
      if (phaseObj && S.phi > 0.6) z += ' ' + T('Valid for φ ≪ 1; at larger phases the image distorts.');
      if (!phaseObj) z += ' ' + T('This object is an amplitude object: shifting its 0th order mostly changes the background brightness. Phase contrast is designed for phase objects.');
      return z;
    }
    if (f === 'schlieren') {
      var sch = T('<b>Schlieren method</b> (§7.3.3). The knife edge removes the half plane u < u₀. A phase gradient along x tilts the light slightly: on one flank it is deflected onto the edge and blocked, on the other it passes. Slopes become bright and dark: the relief look of Schlieren images. Only gradients along x are seen; the method works along one axis.');
      if (S.edge > 0) sch += ' ' + T('The edge also cuts the 0th order, so the background is dark.');
      return sch;
    }
    return '';
  }

  /* =========================================================================
   * interaction
   * ======================================================================= */
  var drag = null;
  function inImg(p, x, y) { return p && x >= p.ix && x <= p.ix + p.s && y >= p.iy && y <= p.iy + p.s; }
  function setNA(v, fromSweep) {
    S.NA = Math.round(Math.max(0.01, Math.min(1, v)) * 1000) / 1000;
    if (!fromSweep && S.filter === 'none') { S.filter = 'lowpass'; if (ctl.abFilter) ctl.abFilter.value = 'lowpass'; syncVis(); }
    if (ctl.abNA) syncSlider(ctl.abNA, S.NA);
  }
  var pointer = {
    down: function (x, y) {
      if (!LAY) return false;
      var P = LAY.P;
      if (inImg(P[1], x, y)) {
        var s = pxToS(P[1], x, y), r = Math.sqrt(s[0] * s[0] + s[1] * s[1]), f = S.filter;
        if (f === 'schlieren' && Math.abs(r - S.NA) > 0.06) drag = 'edge';
        else if (f === 'dark' && r < (S.stop + S.NA) / 2) drag = 'stop';
        else if ((f === 'slitH' || f === 'slitV') && Math.abs(r - S.NA) > 0.06) drag = 'slit';
        else drag = 'NA';
        pointer.move(x, y); return true;
      }
      if (inImg(P[0], x, y) || inImg(P[2], x, y)) { drag = inImg(P[0], x, y) ? 'row0' : 'row2'; pointer.move(x, y); return true; }
      return false;
    },
    move: function (x, y) {
      if (!drag) return;
      var P = LAY.P;
      if (drag === 'row0' || drag === 'row2') {
        var p = P[drag === 'row0' ? 0 : 2];
        S.row = Math.round(Math.max(-FOV / 2, Math.min(FOV / 2 - FOV / NDEF, ((y - p.iy) / p.s - 0.5) * FOV)) * 10) / 10;
        if (!S.profile) { S.profile = true; if (ctl.abProfile) ctl.abProfile.querySelector('input').checked = true; }
        render(); return;
      }
      var s = pxToS(P[1], x, y), r = Math.sqrt(s[0] * s[0] + s[1] * s[1]);
      if (drag === 'NA') setNA(r);
      else if (drag === 'stop') { S.stop = Math.round(Math.max(0.005, Math.min(0.5, r)) * 1000) / 1000; syncSlider(ctl.abStop, S.stop); }
      else if (drag === 'slit') { S.slit = Math.round(Math.max(0.005, Math.min(0.5, Math.abs(S.filter === 'slitH' ? s[1] : s[0]))) * 1000) / 1000; syncSlider(ctl.abSlit, S.slit); }
      else if (drag === 'edge') { S.edge = Math.round(Math.max(-0.5, Math.min(0.5, s[0])) * 1000) / 1000; syncSlider(ctl.abEdge, S.edge); }
      render();
    },
    up: function () { drag = null; },
    hover: function (x, y) {
      if (!LAY) return 'default';
      var P = LAY.P;
      if (inImg(P[1], x, y)) return S.filter === 'schlieren' ? 'ew-resize' : 'crosshair';
      if (inImg(P[0], x, y) || inImg(P[2], x, y)) return 'ns-resize';
      return 'default';
    }
  };

  /* =========================================================================
   * panel
   * ======================================================================= */
  var seg = OV.seg;
  function syncVis() {
    function show(n, on) { if (n) n.style.display = on ? '' : 'none'; }
    var o = S.obj, f = S.filter;
    show(ctl.abFa, isPeriodic(o) || f === 'orders');
    show(ctl.abFD, o === 'hole');
    show(ctl.abFphi, hasPhase(o));
    show(ctl.abFtext, o === 'text');
    show(ctl.abFNA, true);
    show(ctl.abFstop, f === 'dark');
    show(ctl.abFslit, f === 'slitH' || f === 'slitV');
    show(ctl.abFord, f === 'orders');
    show(ctl.abFzs, f === 'zernike');
    show(ctl.abFza, f === 'zernike');
    show(ctl.abFedge, f === 'schlieren');
  }
  function buildPanel() {
    var panel = mk('div', { 'class': 'panel-body' });
    panel.appendChild(mk('div', { 'class': 'note', html: T('A <b>4f imaging system</b>: lens L₁ puts the Fourier transform of the object into its focal plane, where every diffraction order is a spot; lens L₂ transforms back into the image. A mask in the Fourier plane decides which spatial frequencies take part in the image (Abbe, §7.1–7.3).') }));
    ctl.abIllum = seg([{ v: 'coh', label: 'coherent' }, { v: 'inc', label: 'incoherent' }], S.incoh ? 'inc' : 'coh', function (v) { S.incoh = v === 'inc'; render(); });
    panel.appendChild(field('Illumination', ctl.abIllum));

    panel.appendChild(sectionTitle('Presets'));
    var pb = mk('div', { 'class': 'presets' });
    PRESETS.forEach(function (p) { pb.appendChild(button(p.name, 'preset', function () { applyPreset(p); })); });
    panel.appendChild(pb);
    ctl.abDesc = mk('div', { 'class': 'preset-desc' });
    panel.appendChild(ctl.abDesc);

    panel.appendChild(sectionTitle('Object'));
    ctl.abObj = select([
      { v: 'grating', label: 'line grating' }, { v: 'mesh', label: 'cross grating (wire mesh)' }, { v: 'target', label: 'resolution target' },
      { v: 'text', label: 'text' }, { v: 'hole', label: 'circular hole' }, { v: 'cell', label: 'phase object: cell' }, { v: 'pgrating', label: 'weak phase grating' }
    ], S.obj, function (v) { S.obj = v; syncVis(); render(); });
    panel.appendChild(field('transmission f_O(x,y)', ctl.abObj));
    ctl.abA = sliderCtl(0.4, 8, 0.01, S.a, function (v) { S.a = snapA(v); ctl.abA.out.value = fmt(S.a); render(); });
    ctl.abA.out.addEventListener('change', function () { syncSlider(ctl.abA, S.a); });
    ctl.abFa = field('period a (µm)', ctl.abA.node, 'snapped to fit the 40 µm field');
    panel.appendChild(ctl.abFa);
    ctl.abD = sliderCtl(1, 20, 0.1, S.D, function (v) { S.D = v; render(); });
    ctl.abFD = field('hole diameter D (µm)', ctl.abD.node);
    panel.appendChild(ctl.abFD);
    ctl.abPhi = sliderCtl(0.02, 2, 0.01, S.phi, function (v) { S.phi = v; render(); });
    ctl.abFphi = field('phase φ₀ (rad)', ctl.abPhi.node);
    panel.appendChild(ctl.abFphi);
    ctl.abText = mk('input', { type: 'text', 'class': 'expr', value: S.text, spellcheck: 'false', maxlength: '16' });
    ctl.abText.addEventListener('input', function () { S.text = ctl.abText.value; render(); });
    ctl.abFtext = field('text', ctl.abText);
    panel.appendChild(ctl.abFtext);

    panel.appendChild(sectionTitle('Fourier-plane filter'));
    ctl.abFilter = select([
      { v: 'none', label: 'none (all propagating waves)' }, { v: 'lowpass', label: 'low-pass: circular pupil (NA)' },
      { v: 'dark', label: 'high-pass: dark field (stop on 0th order)' }, { v: 'slitH', label: 'horizontal slit' }, { v: 'slitV', label: 'vertical slit' },
      { v: 'orders', label: 'selected orders only' }, { v: 'zernike', label: 'Zernike phase contrast' }, { v: 'schlieren', label: 'Schlieren knife edge' }
    ], S.filter, function (v) { S.filter = v; if (v === 'none' && S.playing) { S.playing = false; syncPlay(); } syncVis(); render(); });
    panel.appendChild(field('Filter T(u,v)', ctl.abFilter));
    ctl.abNA = sliderCtl(0.01, 1, 0.001, S.NA, function (v) { setNA(v); render(); });
    ctl.abFNA = field('pupil NA = sin α', ctl.abNA.node, 'objective aperture');
    panel.appendChild(ctl.abFNA);
    ctl.abStop = sliderCtl(0.005, 0.5, 0.001, S.stop, function (v) { S.stop = v; render(); });
    ctl.abFstop = field('central stop radius (sinθ)', ctl.abStop.node);
    panel.appendChild(ctl.abFstop);
    ctl.abSlit = sliderCtl(0.005, 0.5, 0.001, S.slit, function (v) { S.slit = v; render(); });
    ctl.abFslit = field('slit half-width (sinθ)', ctl.abSlit.node);
    panel.appendChild(ctl.abFslit);
    ctl.abOrd = select([{ v: 'p1', label: '+1 only' }, { v: 'z1', label: '0 and +1' }, { v: 'z11', label: '0 and ±1' }, { v: 'pm1', label: '±1 (no 0th order)' }], S.orders, function (v) { S.orders = v; render(); });
    ctl.abFord = field('orders passed', ctl.abOrd);
    panel.appendChild(ctl.abFord);
    ctl.abZs = seg([{ v: 1, label: '+π/2 (positive)' }, { v: -1, label: '−π/2 (negative)' }], S.zShift, function (v) { S.zShift = v; render(); });
    ctl.abFzs = field('phase shift of the 0th order', ctl.abZs);
    panel.appendChild(ctl.abFzs);
    ctl.abZa = sliderCtl(0.01, 1, 0.01, S.zAtt, function (v) { S.zAtt = v; render(); });
    ctl.abFza = field('0th-order transmission τ', ctl.abZa.node, 'intensity; 1 = no absorber');
    panel.appendChild(ctl.abFza);
    ctl.abEdge = sliderCtl(-0.5, 0.5, 0.001, S.edge, function (v) { S.edge = v; render(); });
    ctl.abFedge = field('knife-edge position u₀ (sinθ)', ctl.abEdge.node);
    panel.appendChild(ctl.abFedge);

    panel.appendChild(sectionTitle('Light'));
    ctl.abLam = sliderCtl(400, 700, 1, S.lam, function (v) { S.lam = v; render(); });
    panel.appendChild(field('wavelength λ (nm)', ctl.abLam.node));

    panel.appendChild(sectionTitle('Display'));
    ctl.abProfile = checkbox('intensity profile along the marked row', S.profile, function (v) { S.profile = v; render(); });
    panel.appendChild(field('', ctl.abProfile));
    panel.appendChild(field('', checkbox('diffraction orders as rays', S.rays, function (v) { S.rays = v; render(); })));
    ctl.abPlay = button('▶ Sweep NA', 'wide', togglePlay);
    panel.appendChild(ctl.abPlay);
    panel.appendChild(sectionTitle('Numbers'));
    ctl.abReadout = mk('div', { 'class': 'readout' });
    panel.appendChild(ctl.abReadout);
    syncVis();
    return panel;
  }
  function syncAll() {
    syncSlider(ctl.abA, S.a); syncSlider(ctl.abD, S.D); syncSlider(ctl.abPhi, S.phi); syncSlider(ctl.abNA, S.NA);
    syncSlider(ctl.abStop, S.stop); syncSlider(ctl.abSlit, S.slit); syncSlider(ctl.abZa, S.zAtt); syncSlider(ctl.abEdge, S.edge); syncSlider(ctl.abLam, S.lam);
    if (ctl.abObj) ctl.abObj.value = S.obj;
    if (ctl.abFilter) ctl.abFilter.value = S.filter;
    if (ctl.abOrd) ctl.abOrd.value = S.orders;
    if (ctl.abZs) ctl.abZs.setVal(S.zShift);
    if (ctl.abIllum) ctl.abIllum.setVal(S.incoh ? 'inc' : 'coh');
    if (ctl.abText) ctl.abText.value = S.text;
    syncVis();
  }
  function applyPreset(p) {
    var keys = ['obj', 'a', 'D', 'phi', 'filter', 'NA', 'stop', 'slit', 'orders', 'zShift', 'zAtt', 'edge', 'lam', 'incoh'], i;
    for (i = 0; i < keys.length; i++) if (p[keys[i]] !== undefined) S[keys[i]] = p[keys[i]];
    if (p.a) S.a = snapA(p.a);
    S.row = 0;
    S.playing = !!p.play;
    if (S.playing) startSweep();
    syncAll(); syncPlay();
    ctl.abDesc.innerHTML = '<b>' + T(p.name) + '</b>: ' + T(p.desc);
    render();
  }
  /* NA sweep: NA(t) = 0.05 + 0.85·(1 + cos t)/2 */
  function startSweep() {
    var c = Math.max(-1, Math.min(1, ((S.NA - 0.05) / 0.85) * 2 - 1));
    /* resume where the sweep was paused (same direction) unless NA was changed meanwhile */
    if (Math.abs(0.05 + 0.85 * 0.5 * (1 + Math.cos(S.sweepT)) - S.NA) > 1e-3) S.sweepT = Math.acos(c);
    if (S.filter === 'none') { S.filter = 'lowpass'; syncAll(); }
  }
  function syncPlay() {
    if (!ctl.abPlay) return;
    ctl.abPlay.textContent = S.playing ? T('❚❚ Pause') : T('▶ Sweep NA');
    ctl.abPlay.classList.toggle('active', S.playing);
  }
  function togglePlay() {
    S.playing = !S.playing;
    if (S.playing) startSweep();
    syncPlay(); render();
  }

  K.lab({
    key: 'abbe', label: 'Fourier optics', flat: true, canvas: true,
    hud: 'drag the Fourier plane&nbsp;·&nbsp;filter&nbsp;&nbsp;|&nbsp;&nbsp;drag an image&nbsp;·&nbsp;profile row&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;sweep NA',
    panel: buildPanel,
    refresh: function () { if (ctl.abPlay) { syncAll(); syncPlay(); } },
    enter: function () { OV.setPointer(pointer); OV.setRender(render); syncPlay(); render(); },
    togglePlay: togglePlay,
    frame: function () {
      if (!S.playing) return;
      S.sweepT += 0.006;
      S.flow += 0.8;
      setNA(0.05 + 0.85 * 0.5 * (1 + Math.cos(S.sweepT)), true);
      render();
    }
  });

  /* ---- help --------------------------------------------------------------- */
  OV.addHelp(
    '<h3>Fourier optics (Abbe)</h3>' +
    '<p>Abbe\'s theory of image formation (Gross, chapter 7): the object f<sub>O</sub>(x,y) diffracts the illuminating plane wave; lens L₁ focuses every diffraction direction to one point of its focal plane, where the Fraunhofer pattern, i.e. the Fourier transform of f<sub>O</sub>, appears. Lens L₂ transforms back. In the 4f arrangement shown here the image is f<sub>B</sub> = FT⁻¹{T·FT{f<sub>O</sub>}}, where T(u,v) is whatever sits in the Fourier plane: the objective pupil, a stop, a slit, a phase plate.</p>' +
    '<p><b>Resolution.</b> A grating of period a sends its m-th order into sinθ = mλ/a. The image shows the grating only if the 0th and at least one 1st order pass the pupil: a<sub>min</sub> = λ/NA with NA = n sin α (coherent, normal illumination). Oblique illumination, or incoherent light, halves this to λ/(2NA). Toggle <i>incoherent</i> to compare: the image is then |f<sub>O</sub>|² ⊗ |h|², and phase information is lost.</p>' +
    '<p><b>Spatial filtering</b> (§7.3): dark field blocks the 0th order; Zernike phase contrast shifts it by π/2 so a phase object e<sup>iφ</sup> ≈ 1 + iφ gives I ≈ 1 + 2φ; the Schlieren knife edge removes half of the spectrum and turns phase gradients into brightness; slits remove all structure along one direction (Abbe–Porter).</p>' +
    '<p>Drag in the Fourier panel to resize the pupil, the stop, the slit or to move the knife edge; drag in the object or image to choose the profile row. Space sweeps the NA. The field of view is 40 µm (256² samples); the Fourier panel is labelled by sinθ = λu.</p>',
    '<h3>Fourier-Optik (Abbe)</h3>' +
    '<p>Abbes Theorie der Bildentstehung (Gross, Kapitel 7): Das Objekt f<sub>O</sub>(x,y) beugt die beleuchtende ebene Welle; die Linse L₁ bündelt jede Beugungsrichtung in einen Punkt ihrer Brennebene, in der das Fraunhofer-Beugungsbild, also die Fourier-Transformierte von f<sub>O</sub>, entsteht. Die Linse L₂ transformiert zurück. In der hier gezeigten 4f-Anordnung ist das Bild f<sub>B</sub> = FT⁻¹{T·FT{f<sub>O</sub>}}, wobei T(u,v) alles ist, was in der Fourier-Ebene steht: die Objektivpupille, eine Blende, ein Spalt, eine Phasenplatte.</p>' +
    '<p><b>Auflösung.</b> Ein Gitter der Periode a schickt seine m-te Ordnung nach sinθ = mλ/a. Das Bild zeigt das Gitter nur, wenn die 0. und mindestens eine 1. Ordnung die Pupille passieren: a<sub>min</sub> = λ/NA mit NA = n sin α (kohärent, senkrechte Beleuchtung). Schräge Beleuchtung oder inkohärentes Licht halbiert dies auf λ/(2NA). Mit <i>inkohärent</i> lässt sich vergleichen: Das Bild ist dann |f<sub>O</sub>|² ⊗ |h|², die Phaseninformation geht verloren.</p>' +
    '<p><b>Räumliche Filterung</b> (§7.3): Das Dunkelfeld blockiert die 0. Ordnung; der Zernike-Phasenkontrast verschiebt sie um π/2, so dass ein Phasenobjekt e<sup>iφ</sup> ≈ 1 + iφ die Intensität I ≈ 1 + 2φ liefert; die Schlierenschneide entfernt die Hälfte des Spektrums und macht Phasengradienten zu Helligkeit; Spalte entfernen alle Strukturen entlang einer Richtung (Abbe–Porter).</p>' +
    '<p>In der Fourier-Ebene ziehen, um Pupille, Blende oder Spalt zu verändern oder die Schneide zu verschieben; im Objekt oder Bild ziehen, um die Profilzeile zu wählen. Die Leertaste fährt die NA durch. Das Bildfeld ist 40 µm groß (256² Punkte); die Fourier-Ebene ist mit sinθ = λu beschriftet.</p>'
  );

  /* ---- self-tests ---------------------------------------------------------- */
  VF.extraTests = VF.extraTests || [];
  VF.extraTests.push(function (ok, approx) {
    var N = 128, n2 = N * N, k, i;
    function P(o) { var b = { obj: 'grating', a: 2, D: 6, phi: 0.4, text: 'A', filter: 'none', NA: 1, stop: 0.04, slit: 0.03, orders: 'z11', zShift: 1, zAtt: 1, edge: 0, lam: 532 }; for (var q in o) b[q] = o[q]; return b; }
    /* 1. FFT round trip */
    var ob = makeObject(P({ obj: 'cell' }), N), re = new Float64Array(ob.re), im = new Float64Array(ob.im), err = 0;
    O.fft2(re, im, N, false);
    /* independent reference: the plain 1-D transform on every row, then on every column */
    var qr = new Float64Array(ob.re), qi = new Float64Array(ob.im), lr = new Float64Array(N), li = new Float64Array(N), d0 = 0, x, y;
    for (y = 0; y < N; y++) { for (x = 0; x < N; x++) { lr[x] = qr[y * N + x]; li[x] = qi[y * N + x]; } O.fft(lr, li, false); for (x = 0; x < N; x++) { qr[y * N + x] = lr[x]; qi[y * N + x] = li[x]; } }
    for (x = 0; x < N; x++) { for (y = 0; y < N; y++) { lr[y] = qr[y * N + x]; li[y] = qi[y * N + x]; } O.fft(lr, li, false); for (y = 0; y < N; y++) { qr[y * N + x] = lr[y]; qi[y * N + x] = li[y]; } }
    for (k = 0; k < n2; k++) d0 = Math.max(d0, Math.abs(qr[k] - re[k]), Math.abs(qi[k] - im[k]));
    O.fft2(re, im, N, true);
    for (k = 0; k < n2; k++) err = Math.max(err, Math.abs(re[k] - ob.re[k]), Math.abs(im[k] - ob.im[k]));
    ok('Fourier optics: FFT round trip FT⁻¹{FT{f}} = f (table 2-D FFT = row/column 1-D FFT)', err < 1e-12 && d0 < 1e-9);
    /* 2. Parseval: Σ|f|² = Σ|F|²/N² */
    var tg = makeObject(P({ obj: 'target' }), N), F = fwd(tg, N), s1 = 0, s2 = 0;
    for (k = 0; k < n2; k++) { s1 += tg.re[k] * tg.re[k]; s2 += F.re[k] * F.re[k] + F.im[k] * F.im[k]; }
    ok('Fourier optics: Parseval Σ|f|² = Σ|F|²/N²', approx(s1, s2 / n2, 1e-9 * s1));
    /* 3. Abbe: a = 1 µm, λ = 532 nm → sinθ₁ = 0.532 > NA = 0.4 → uniform image; NA = 0.6 resolves */
    var gP = P({ a: 1, filter: 'lowpass', NA: 0.4 }), go = makeObject(gP, N), gF = fwd(go, N);
    var Iu = coherentImage(gF, buildMask(gP, N), N).I, Ir = coherentImage(gF, buildMask(P({ a: 1, filter: 'lowpass', NA: 0.6 }), N), N).I;
    ok('Fourier optics: a < λ/NA gives a uniform image (V < 1e-6), a > λ/NA does not', contrast(Iu).V < 1e-6 && contrast(Ir).V > 0.5);
    /* 4. 0 and ±1 orders of a square grating → cosine amplitude c₀ + 2c₁cos(2πx/a) */
    var a4 = 2.5, cP = P({ a: a4, filter: 'orders', orders: 'z11' }), co = makeObject(cP, N), cg = coherentImage(fwd(co, N), buildMask(cP, N), N);
    var c0 = 0, c1 = 0, x;
    for (i = 0; i < N; i++) { x = (i - N / 2) * FOV / N; c0 += co.re[i] / N; c1 += co.re[i] * Math.cos(2 * Math.PI * x / a4) / N; }
    var dev = 0;
    for (i = 0; i < N; i++) { x = (i - N / 2) * FOV / N; dev = Math.max(dev, Math.abs(cg.re[(N / 3 | 0) * N + i] - (c0 + 2 * c1 * Math.cos(2 * Math.PI * x / a4))), Math.abs(cg.im[i])); }
    ok('Fourier optics: orders 0, ±1 of a square grating give the cosine c₀ + 2c₁cos(2πx/a), c₁ ≈ sin(πd)/π', dev < 1e-9 && approx(c0, DUTY, 1e-9) && approx(c1, Math.sin(Math.PI * DUTY) / Math.PI, 0.02));
    /* 5. Zernike: weak phase grating, 0th order shifted by +π/2 → I ≈ 1 + 2φ(x); bright field uniform */
    var zP = P({ obj: 'pgrating', a: 2.5, phi: 0.05, filter: 'zernike', NA: 1, zShift: 1, zAtt: 1 }), zo = makeObject(zP, N), zF = fwd(zo, N);
    var zI = coherentImage(zF, buildMask(zP, N), N).I, bI = coherentImage(zF, buildMask(P({ obj: 'pgrating', a: 2.5, phi: 0.05 }), N), N).I, zd = 0;
    for (i = 0; i < N; i++) { x = (i - N / 2) * FOV / N; zd = Math.max(zd, Math.abs(zI[i] - (1 + 2 * 0.05 * Math.cos(2 * Math.PI * x / 2.5)))); }
    ok('Fourier optics: Zernike phase contrast turns φ into I ≈ 1 + 2φ (bright field stays uniform)', zd < 0.01 && contrast(bI).V < 1e-6);
    /* 6. incoherent MTF of a circular pupil at ν̂ = (λ/a)/(2NA): (2/π)(arccos ν̂ − ν̂√(1−ν̂²)) */
    var iP = P({ a: 1, filter: 'lowpass', NA: 0.4 }), io = makeObject(iP, N), F2 = intensitySpectrum(io, N), otf = makeOTF(buildMask(iP, N), N);
    var Ii = incoherentImage(F2, otf, N).I, G = new Float64Array(Ii), Gi = new Float64Array(n2);
    O.fft2(G, Gi, N, false);
    var kk = Math.round(FOV / 1), mtf = Math.sqrt(G[kk] * G[kk] + Gi[kk] * Gi[kk]) / Math.sqrt(F2.re[kk] * F2.re[kk] + F2.im[kk] * F2.im[kk]) * (F2.re[0] / G[0]);
    var nu = 0.532 / (2 * 0.4), mtf0 = 2 / Math.PI * (Math.acos(nu) - nu * Math.sqrt(1 - nu * nu));
    ok('Fourier optics: incoherent MTF matches (2/π)(arccos ν̂ − ν̂√(1−ν̂²)) beyond the coherent cutoff', approx(mtf, mtf0, 0.02) && contrast(Iu).V < 1e-6);
    var co = circOTF(0.4, 532, N), od = 0;
    for (i = 0; i < n2; i++) od = Math.max(od, Math.abs(co.re[i] - otf.re[i]));
    ok('Fourier optics: closed-form OTF of a clear pupil agrees with the pupil autocorrelation (NA = 0.4)', od < 0.02 && co.re[0] === 1);
    /* 7. binary grating, incoherent: |f_O|² = f_O, so I_B = c₀ + 2c₁·MTF·cos(2πx/a) and V = 2c₁·MTF/c₀ */
    ok('Fourier optics: incoherent grating contrast V = 2c₁·MTF/c₀ (|f_O|² = f_O)', approx(contrast(Ii).V, 2 * Math.sin(Math.PI * DUTY) / Math.PI * mtf / DUTY, 1e-3));
    /* 8. the order list reaches the last propagating order: a = 8 µm, 532 nm → ±14 (c₁₅ = 0, |m| ≥ 16 evanescent) */
    var sv = [S.obj, S.a, S.lam, S.filter], top = 0, oi;
    S.obj = 'grating'; S.a = 8; S.lam = 532; S.filter = 'none';
    pipeline(); oi = orderInfo();
    S.obj = sv[0]; S.a = sv[1]; S.lam = sv[2]; S.filter = sv[3];
    for (i = 0; i < oi.length; i++) if (present(oi[i]) && oi[i].pass) top = Math.max(top, Math.abs(oi[i].m));
    ok('Fourier optics: order list reaches the last propagating order (a = 8 µm, 532 nm: ±14)', top === 14);
  });

  VF.Abbe = { makeObject: makeObject, fwd: fwd, buildMask: buildMask, coherentImage: coherentImage, makeOTF: makeOTF, intensitySpectrum: intensitySpectrum, incoherentImage: incoherentImage, contrast: contrast };

})(window.VF = window.VF || {});
