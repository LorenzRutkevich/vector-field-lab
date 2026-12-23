/* =============================================================================
 * ui/dispersion.js: the Dispersion lab (waves in media, v_ph vs v_gr,
 * the classical Lorentz atom, why light slows down, second harmonic)
 * -----------------------------------------------------------------------------
 * Four views:
 *   packet   a 1-D wave packet ψ = Σ A(k) e^{i(kx − ω(k)t)}, summed exactly for
 *            seven dispersion relations; a red dot rides one crest (v_ph), a
 *            marker the envelope peak (v_gr); x–t diagram and ω(k) graph with
 *            secant (v_ph) and tangent (v_gr); packet broadening (GVD).
 *   atom     the classical atom (Gross §2.4): a charge on a spring driven by
 *            the light field, its amplitude and phase lag, n(ω) and κ(ω) from
 *            O.lorentzN, single line / glass (IR + UV) / free electrons.
 *   layers   why light slows down: a slab = many thin sheets of charges; each
 *            sheet adds a small wave lagging by 90°, E_{j+1} = E_j (1 + iα).
 *            The accumulated phase gives n_eff, compared with the Lorentz n.
 *   shg      second harmonic generation (Gross §8.2): P = ε₀(χ₁E + χ₂E²),
 *            I_2ω(L) ∝ L² sinc²(ΔkL/2), coherence length, phase matching and
 *            quasi-phase-matching, with the phasor sum of all contributions.
 * Frequencies in the atom view are in 10¹⁵ s⁻¹, so λ[nm] = 1883.65/ω.
 * ========================================================================== */
(function (VF) {
  'use strict';

  var K = VF.UIKit, O = VF.Optics, OV = VF.OptView;
  var state = K.state, ctl = K.ctl;
  var mk = K.mk, fmt = K.fmt, T = K.T, sectionTitle = K.sectionTitle, field = K.field, sliderCtl = K.sliderCtl;
  var select = K.select, checkbox = K.checkbox, button = K.button, setFormula = K.setFormula, setStats = K.setStats, syncSlider = K.syncSlider;
  var TAU = 2 * Math.PI, LAMW = 1883.652;          /* λ[nm] = LAMW / ω[10¹⁵ s⁻¹] */
  var XW = 48;                                      /* packet window [0, XW] */

  /* ---- German strings ------------------------------------------------------ */
  OV.i18n({
    'Dispersion': 'Dispersion',
    'Packet': 'Paket', 'Atom': 'Atom', 'Layers': 'Schichten', 'SHG': 'SHG',
    'View': 'Ansicht', 'Presets': 'Voreinstellungen', 'Numbers': 'Zahlenwerte', 'Animation': 'Animation',
    '❚❚ Pause': '❚❚ Pause', '▶ Animate': '▶ Animieren', '↺ Restart': '↺ Neustart',
    'animation speed': 'Animationsgeschwindigkeit',
    /* intros */
    'A wave packet is a sum of many plane waves. Each crest moves with the <b>phase velocity</b> v_ph = ω/k, the envelope (energy, information) with the <b>group velocity</b> v_gr = dω/dk. Pick a dispersion relation and watch the red crest and the yellow envelope peak.':
      'Ein Wellenpaket ist eine Summe vieler ebener Wellen. Jeder Wellenberg läuft mit der <b>Phasengeschwindigkeit</b> v_ph = ω/k, die Einhüllende (Energie, Information) mit der <b>Gruppengeschwindigkeit</b> v_gr = dω/dk. Wähle eine Dispersionsrelation und beobachte den roten Wellenberg und das gelbe Maximum der Einhüllenden.',
    'The <b>classical atom</b> (Gross §2.4): a charge bound by a spring and driven by the light field. Its amplitude and phase lag decide the refractive index n(ω) and the absorption κ(ω). Drag ω on the graphs.':
      'Das <b>klassische Atom</b> (Gross §2.4): eine Ladung, an einer Feder gebunden und vom Lichtfeld getrieben. Ihre Amplitude und Phasenverschiebung bestimmen Brechungsindex n(ω) und Absorption κ(ω). Ziehe ω in den Graphen.',
    '<b>Why does light slow down in glass?</b> Every thin layer of charges is shaken by the field and re-radiates a small wave that lags by 90°. Adding up all these waves delays the total wave: that delay <i>is</i> the refractive index.':
      '<b>Warum wird Licht in Glas langsamer?</b> Jede dünne Schicht von Ladungen wird vom Feld geschüttelt und strahlt eine kleine, um 90° verzögerte Welle ab. Die Summe all dieser Wellen verzögert die Gesamtwelle: genau diese Verzögerung <i>ist</i> der Brechungsindex.',
    '<b>Second harmonic generation</b> (Gross §8.2): in a strong field the polarisation P = ε₀(χ₁E + χ₂E²) contains 2ω. Whether the generated 2ω light builds up along the crystal depends on <b>phase matching</b> Δk = k(2ω) − 2k(ω).':
      '<b>Frequenzverdopplung</b> (Gross §8.2): in starken Feldern enthält die Polarisation P = ε₀(χ₁E + χ₂E²) einen Anteil bei 2ω. Ob sich das erzeugte 2ω-Licht entlang des Kristalls aufbaut, hängt von der <b>Phasenanpassung</b> Δk = k(2ω) − 2k(ω) ab.',
    /* sections + controls */
    'Wave packet': 'Wellenpaket', 'dispersion relation': 'Dispersionsrelation',
    'non-dispersive  ω = ck': 'dispersionsfrei  ω = ck', 'normal (glass-like)': 'normal (wie Glas)', 'anomalous': 'anomal',
    'plasma / waveguide  ω² = ω_p² + c²k²': 'Plasma / Wellenleiter  ω² = ω_p² + c²k²', 'deep water  ω = √(gk)': 'tiefes Wasser  ω = √(gk)',
    'Schrödinger  ω ∝ k²': 'Schrödinger  ω ∝ k²', 'capillary  ω ∝ k^3/2': 'Kapillarwellen  ω ∝ k^3/2',
    'central wave number k₀': 'zentrale Wellenzahl k₀', 'spectral width σ_k': 'spektrale Breite σ_k',
    'two waves only (beats)': 'nur zwei Wellen (Schwebung)',
    'Oscillator': 'Oszillator', 'medium': 'Medium', 'one resonance': 'eine Resonanz', 'glass (IR + UV resonance)': 'Glas (IR- + UV-Resonanz)',
    'metal (free electrons, ω₀ = 0)': 'Metall (freie Elektronen, ω₀ = 0)',
    'driving frequency ω (10¹⁵ s⁻¹)': 'Anregungsfrequenz ω (10¹⁵ s⁻¹)', 'resonance ω₀ (10¹⁵ s⁻¹)': 'Resonanz ω₀ (10¹⁵ s⁻¹)',
    'damping γ (10¹⁵ s⁻¹)': 'Dämpfung γ (10¹⁵ s⁻¹)', 'plasma frequency ω_p ∝ √N (10¹⁵ s⁻¹)': 'Plasmafrequenz ω_p ∝ √N (10¹⁵ s⁻¹)',
    'UV resonance': 'UV-Resonanz',
    'Slab of layers': 'Schicht-Stapel', 'frequency ω/ω₀': 'Frequenz ω/ω₀', 'damping γ/ω₀': 'Dämpfung γ/ω₀',
    'strength χ(0) (density)': 'Stärke χ(0) (Dichte)', 'slab thickness D (λ)': 'Dicke D (λ)', 'highlighted layer': 'hervorgehobene Schicht',
    'Crystal': 'Kristall', 'phase matching': 'Phasenanpassung', 'none': 'keine', 'perfect': 'perfekt', 'quasi (poled)': 'quasi (gepolt)',
    'mismatch Δk (µm⁻¹)': 'Fehlanpassung Δk (µm⁻¹)', 'crystal length L (µm)': 'Kristalllänge L (µm)', 'nonlinearity χ₂E₀ (relative)': 'Nichtlinearität χ₂E₀ (relativ)',
    /* presets */
    'light in vacuum': 'Licht im Vakuum', 'glass (normal)': 'Glas (normal)', 'plasma': 'Plasma', 'deep water': 'tiefes Wasser',
    'Schrödinger': 'Schrödinger', 'capillary ripples': 'Kapillarwellen', 'beats': 'Schwebung',
    'ω = ck: every component travels at c, so crests and envelope move together (v_ph = v_gr) and the packet never changes shape.':
      'ω = ck: alle Komponenten laufen mit c, Wellenberge und Einhüllende bewegen sich gemeinsam (v_ph = v_gr) und das Paket behält seine Form.',
    'n rises with frequency, so v_gr < v_ph: crests are born at the back of the packet, run through it and die at the front. The packet slowly broadens (group velocity dispersion).':
      'n steigt mit der Frequenz, also v_gr < v_ph: Wellenberge entstehen am hinteren Ende des Pakets, laufen hindurch und verschwinden vorne. Das Paket verbreitert sich langsam (Gruppengeschwindigkeitsdispersion).',
    'Near an absorption line n falls with frequency: v_gr > v_ph, crests slide backwards through the envelope. (In a real medium this region absorbs strongly.)':
      'Nahe einer Absorptionslinie fällt n mit der Frequenz: v_gr > v_ph, die Wellenberge gleiten rückwärts durch die Einhüllende. (In einem realen Medium absorbiert dieser Bereich stark.)',
    'ω² = ω_p² + c²k²: crests run faster than light (v_ph > c), but the envelope, which carries energy and information, is slower: v_ph·v_gr = c².':
      'ω² = ω_p² + c²k²: die Wellenberge sind schneller als Licht (v_ph > c), die Einhüllende, die Energie und Information trägt, ist langsamer: v_ph·v_gr = c².',
    'ω = √(gk): v_gr = v_ph/2. Follow one crest: it appears at the back of the wave group, moves forward through it and disappears at the front, exactly as at sea.':
      'ω = √(gk): v_gr = v_ph/2. Folge einem Wellenberg: er taucht am Ende der Wellengruppe auf, wandert nach vorne und verschwindet an der Spitze, genau wie auf dem Meer.',
    'A free matter wave, ω = ħk²/2m: the packet (the particle) moves at v_gr = 2v_ph = p/m and spreads quickly.':
      'Eine freie Materiewelle, ω = ħk²/2m: das Paket (das Teilchen) bewegt sich mit v_gr = 2v_ph = p/m und zerfließt schnell.',
    'Short surface waves held by surface tension, ω ∝ k^3/2: v_gr = 1.5 v_ph, crests move backwards through the group.':
      'Kurze, von der Oberflächenspannung getragene Wellen, ω ∝ k^3/2: v_gr = 1,5 v_ph, die Wellenberge laufen rückwärts durch die Gruppe.',
    'Just two waves k₁, k₂: their sum is a carrier inside a beat envelope that moves at Δω/Δk, the simplest picture of group velocity.':
      'Nur zwei Wellen k₁, k₂: ihre Summe ist eine Trägerwelle in einer Schwebungs-Einhüllenden, die mit Δω/Δk läuft: das einfachste Bild der Gruppengeschwindigkeit.',
    'at resonance': 'in Resonanz', 'above resonance': 'oberhalb der Resonanz', 'glass': 'Glas', 'metal (sodium)': 'Metall (Natrium)',
    'Drive below ω₀: the charge follows in phase (φ ≈ 0) and n > 1. Drag ω through the resonance and watch the phase lag swing through 90° to 180° while n dips below 1 and κ peaks.':
      'Anregung unterhalb von ω₀: die Ladung folgt in Phase (φ ≈ 0) und n > 1. Ziehe ω durch die Resonanz: die Phasenverschiebung schwingt über 90° auf 180°, n fällt unter 1 und κ hat ein Maximum.',
    'Driven exactly at ω₀ the charge lags by 90°: velocity and force are in phase, the field does maximal work and the energy is absorbed. κ peaks: an absorption line.':
      'Genau bei ω₀ hinkt die Ladung um 90° hinterher: Geschwindigkeit und Kraft sind in Phase, das Feld verrichtet maximale Arbeit und die Energie wird absorbiert. κ ist maximal: eine Absorptionslinie.',
    'Far above ω₀ the charge cannot keep up: it oscillates 180° out of phase and n < 1 (phase velocity above c).':
      'Weit oberhalb von ω₀ kommt die Ladung nicht mehr mit: sie schwingt um 180° phasenverschoben und n < 1 (Phasengeschwindigkeit über c).',
    'An IR (lattice) and a UV (electronic) resonance. In between lies the transparent window with normal dispersion: n rises from red to blue, as in a prism (n ≈ 1.51–1.54).':
      'Eine IR- (Gitter-) und eine UV- (Elektronen-) Resonanz. Dazwischen liegt das durchsichtige Fenster mit normaler Dispersion: n steigt von Rot nach Blau, wie im Prisma (n ≈ 1,51–1,54).',
    'Free electrons (ω₀ = 0) with ω_p ≈ 8.7·10¹⁵ s⁻¹: below ω_p, ε < 0, n is almost imaginary and the metal reflects; above the plasma edge (λ < 217 nm) alkali metals become transparent in the UV.':
      'Freie Elektronen (ω₀ = 0) mit ω_p ≈ 8,7·10¹⁵ s⁻¹: unterhalb von ω_p ist ε < 0, n fast rein imaginär und das Metall reflektiert; oberhalb der Plasmakante (λ < 217 nm) werden Alkalimetalle im UV durchsichtig.',
    'below resonance': 'unterhalb der Resonanz', 'near resonance': 'nahe der Resonanz', 'dense medium': 'dichtes Medium',
    'Each layer\'s re-radiated wave lags the driving field by 90°. Adding many such small lagging waves delays the total wave: inside the slab its crests fall behind the vacuum wave, n > 1.':
      'Die von jeder Schicht abgestrahlte Welle hinkt dem treibenden Feld um 90° hinterher. Viele solche kleinen verzögerten Wellen verzögern die Gesamtwelle: im Block fallen ihre Wellenberge hinter die Vakuumwelle zurück, n > 1.',
    'The charges swing hard and with a large phase lag: the layers\' waves now partly cancel the incoming wave and it dies out inside the slab (absorption). The phasor spirals inwards.':
      'Die Ladungen schwingen stark und mit großer Phasenverschiebung: die Wellen der Schichten löschen die einfallende Welle teilweise aus, sie stirbt im Block ab (Absorption). Der Zeiger läuft spiralförmig nach innen.',
    'Above ω₀ the charges move against the field (180°), so the re-radiated wave LEADS: the total wave\'s crests run ahead of the vacuum wave, n < 1.':
      'Oberhalb von ω₀ bewegen sich die Ladungen gegen das Feld (180°), die abgestrahlte Welle EILT VORAUS: die Wellenberge der Gesamtwelle laufen der Vakuumwelle davon, n < 1.',
    'A strong response: the simple forward-scattering picture gives n ≈ 1 + χ/2 and overestimates n; the exact Lorentz result √(1 + χ) also contains the multiply scattered waves.':
      'Starke Antwort: das einfache Vorwärtsstreu-Bild liefert n ≈ 1 + χ/2 und überschätzt n; das exakte Lorentz-Ergebnis √(1 + χ) enthält auch die mehrfach gestreuten Wellen.',
    'not phase-matched': 'nicht phasenangepasst', 'phase-matched': 'phasenangepasst', 'quasi-phase-matched': 'quasi-phasenangepasst', 'strong mismatch': 'starke Fehlanpassung',
    'n(2ω) ≠ n(ω): the driving polarisation and the generated 2ω wave drift out of step. After one coherence length l_c = π/Δk they are 180° apart and new light starts to cancel the old: I_2ω oscillates.':
      'n(2ω) ≠ n(ω): treibende Polarisation und erzeugte 2ω-Welle laufen auseinander. Nach einer Kohärenzlänge l_c = π/Δk sind sie um 180° versetzt und neues Licht löscht das alte aus: I_2ω oszilliert.',
    'With n(ω) = n(2ω) (e.g. a birefringent crystal cut at the right angle) all contributions add in phase: the phasors line up and I_2ω ∝ L².':
      'Mit n(ω) = n(2ω) (z. B. ein doppelbrechender Kristall im richtigen Winkel) addieren sich alle Beiträge in Phase: die Zeiger liegen auf einer Linie und I_2ω ∝ L².',
    'Periodic poling flips the sign of χ₂ every l_c, just when the contributions would start to cancel: the phasor walks in half circles and I_2ω grows stepwise, (2/π)² of perfect phase matching.':
      'Periodische Polung kehrt das Vorzeichen von χ₂ nach jeder Länge l_c um, genau wenn sich die Beiträge auszulöschen beginnen: der Zeiger läuft in Halbkreisen und I_2ω wächst stufenweise, (2/π)² der perfekten Phasenanpassung.',
    'A large Δk gives a coherence length of only a few µm: the 2ω light never builds up beyond a tiny value, however long the crystal.':
      'Ein großes Δk ergibt eine Kohärenzlänge von nur wenigen µm: das 2ω-Licht wächst nie über einen winzigen Wert hinaus, egal wie lang der Kristall ist.',
    /* canvas: packet */
    'Wave packet ψ(x,t): carrier Re ψ and envelope |ψ|': 'Wellenpaket ψ(x,t): Träger Re ψ und Einhüllende |ψ|',
    'Space–time diagram: crests travel at v_ph, the envelope at v_gr': 'Raum-Zeit-Diagramm: Wellenberge laufen mit v_ph, die Einhüllende mit v_gr',
    'Dispersion relation ω(k)': 'Dispersionsrelation ω(k)', 'slope = v_ph': 'Steigung = v_ph', 'slope = v_gr': 'Steigung = v_gr',
    'light line ω = ck': 'Lichtgerade ω = ck', 'spectrum |A(k)|²': 'Spektrum |A(k)|²', 'Speeds and width': 'Geschwindigkeiten und Breite',
    'crest': 'Wellenberg', 'envelope': 'Einhüllende', 'width σ(t)': 'Breite σ(t)', 'theory': 'Theorie', 'start': 'Start',
    'light': 'Licht', 'crest (v_ph)': 'Wellenberg (v_ph)', 'envelope (v_gr)': 'Einhüllende (v_gr)',
    'x (position)': 'x (Ort)', 'wave number k': 'Wellenzahl k',
    /* canvas: atom */
    'Classical atom: a charge on a spring, driven by the light field': 'Klassisches Atom: eine Ladung an einer Feder, getrieben vom Lichtfeld',
    'nucleus (fixed)': 'Kern (fest)', 'rest position': 'Ruhelage', 'charge q': 'Ladung q', 'light wave': 'Lichtwelle',
    'phasors': 'Zeiger', 'force F': 'Kraft F', 'displacement x': 'Auslenkung x', 'phase lag φ': 'Phasenverschiebung φ',
    'displacement ×': 'Auslenkung ×', 'Refractive index n(ω) and extinction κ(ω)': 'Brechungsindex n(ω) und Extinktion κ(ω)',
    'Response of the bound charge: amplitude |x| and phase lag φ': 'Antwort der gebundenen Ladung: Amplitude |x| und Phasenverschiebung φ',
    'Reflectance R and transmission T (slab d = 0.5 µm)': 'Reflexionsgrad R und Transmission T (Schicht d = 0,5 µm)',
    'ω (10¹⁵ s⁻¹)': 'ω (10¹⁵ s⁻¹)', 'anomalous': 'anomal', 'absorption': 'Absorption', 'reflecting (ε < 0)': 'reflektierend (ε < 0)',
    'visible': 'sichtbar', '|x| (norm.)': '|x| (norm.)', 'φ (right axis)': 'φ (rechte Achse)', 'R (normal incidence)': 'R (senkrechter Einfall)',
    'T (through d)': 'T (durch d)', 'IR': 'IR', 'UV': 'UV', 'plasma edge ω_p': 'Plasmakante ω_p',
    'force F = qE and displacement x': 'Kraft F = qE und Auslenkung x', 'time': 'Zeit', 'norm.': 'norm.',
    /* canvas: layers */
    'Total wave = incoming wave + the waves re-radiated by every layer': 'Gesamtwelle = einfallende Welle + die von allen Schichten abgestrahlten Wellen',
    'vacuum wave': 'Vakuumwelle', 'total wave': 'Gesamtwelle', 'slab': 'Block',
    'One layer: driving field and its re-radiated wave': 'Eine Schicht: treibendes Feld und abgestrahlte Welle',
    'field at this layer': 'Feld an dieser Schicht', 're-radiated': 'abgestrahlt', 'lags': 'hinkt', 'leads': 'eilt voraus', 'by': 'um',
    'Accumulated phase lag and amplitude along x': 'Aufgesammelte Phasenverzögerung und Amplitude entlang x',
    'phase lag (λ)': 'Phasenverzögerung (λ)', 'amplitude |E|': 'Amplitude |E|',
    'Phasor of the field, layer by layer': 'Zeiger des Felds, Schicht für Schicht', 'each layer adds iα·E (⊥ to E)': 'jede Schicht addiert iα·E (⊥ zu E)',
    'vacuum': 'Vakuum', 'after the slab': 'nach dem Block', 'delay': 'Verzögerung', 'ahead': 'voraus',
    'Lorentz n(ω) and the layer model': 'Lorentz-n(ω) und das Schichtmodell', 'n = Re √(1+χ)': 'n = Re √(1+χ)', '1 + Re χ/2 (dilute)': '1 + Re χ/2 (verdünnt)',
    'κ = Im √(1+χ)': 'κ = Im √(1+χ)', 'layer model n_eff': 'Schichtmodell n_eff', 'ω / ω₀': 'ω / ω₀',
    'click a layer to inspect it': 'Schicht anklicken zum Untersuchen',
    /* canvas: shg */
    'Driving field E(t) and polarisation P(t) = χ₁E + χ₂E²': 'Treibendes Feld E(t) und Polarisation P(t) = χ₁E + χ₂E²',
    'P(E)': 'P(E)', 'linear': 'linear', 'P₂ (2ω)': 'P₂ (2ω)', 'P₀ (rectification)': 'P₀ (Gleichrichtung)',
    'Inside the crystal: fundamental ω and second harmonic 2ω': 'Im Kristall: Grundwelle ω und zweite Harmonische 2ω',
    'domains: χ₂ flips sign every l_c': 'Domänen: χ₂ wechselt alle l_c das Vorzeichen', 'carrier wavelengths not to scale': 'Trägerwellenlängen nicht maßstäblich',
    'amplitude auto-scaled': 'Amplitude automatisch skaliert',
    'Second-harmonic intensity I_2ω(L)': 'Intensität der zweiten Harmonischen I_2ω(L)',
    'perfect: ∝ L²': 'perfekt: ∝ L²', 'quasi (poled)': 'quasi (gepolt)', 'Δk ≠ 0: ∝ L² sinc²(ΔkL/2)': 'Δk ≠ 0: ∝ L² sinc²(ΔkL/2)',
    'Phasor sum of the 2ω contributions along the crystal': 'Zeigersumme der 2ω-Beiträge entlang des Kristalls',
    'result ∝ E_2ω': 'Ergebnis ∝ E_2ω', 'n(ω) and κ(ω)': 'n(ω) und κ(ω)', 'R and T (slab d = 0.5 µm)': 'R und T (Schicht d = 0,5 µm)',
    'Phasor sum of the 2ω contributions': 'Zeigersumme der 2ω-Beiträge',
    'L (µm)': 'L (µm)', 'I_2ω (arb.)': 'I_2ω (willk. Einh.)', 'time (periods of ω)': 'Zeit (Perioden von ω)',
    /* formula / stats */
    'drag the ω(k) graph to change k₀': 'ω(k)-Graph ziehen ändert k₀',
    'drag on the graphs to tune ω': 'in den Graphen ziehen stimmt ω ab', 'drag on the n(ω) graph to tune ω · click a layer': 'im n(ω)-Graph ziehen stimmt ω ab · Schicht anklicken',
    'drag on the I(L) graph or the crystal to change L': 'im I(L)-Graph oder Kristall ziehen ändert L',
    /* readouts */
    'peak position': 'Lage des Maximums', 'expected x₀ + v_gr t': 'erwartet x₀ + v_gr t',
    'phase lag φ of x': 'Phasenverschiebung φ von x', 'decay length 1/a': 'Abklinglänge 1/a', 'λ in vacuum': 'λ im Vakuum',
    'sublayers N': 'Teilschichten N', 'α per sublayer': 'α je Teilschicht', 'n_eff (layer model)': 'n_eff (Schichtmodell)',
    'n Lorentz √(1+χ)': 'n Lorentz √(1+χ)', 'delay after slab': 'Verzögerung nach dem Block', 'transmitted |E|²': 'transmittiert |E|²',
    'coherence length l_c': 'Kohärenzlänge l_c', 'Δn at 1064 nm': 'Δn bei 1064 nm', 'poling period Λ': 'Polungsperiode Λ',
    'I_2ω relative to perfect PM': 'I_2ω relativ zu perfekter PA', '(phase-matched)': '(phasenangepasst)', 'infinite': 'unendlich',
    /* explain texts */
    '<b>No dispersion.</b> All components share v = c, so crests and envelope move together and the shape is preserved. On the ω(k) graph the secant (v_ph) and the tangent (v_gr) coincide.':
      '<b>Keine Dispersion.</b> Alle Komponenten laufen mit v = c, Wellenberge und Einhüllende bewegen sich gemeinsam und die Form bleibt erhalten. Im ω(k)-Graphen fallen Sekante (v_ph) und Tangente (v_gr) zusammen.',
    '<b>v_gr < v_ph.</b> The red crest is faster than the envelope: crests are born at the back of the group, run through it and vanish at the front. On the ω(k) graph the tangent (v_gr) is flatter than the secant (v_ph).':
      '<b>v_gr < v_ph.</b> Der rote Wellenberg ist schneller als die Einhüllende: Wellenberge entstehen am Ende der Gruppe, laufen hindurch und verschwinden vorne. Im ω(k)-Graphen ist die Tangente (v_gr) flacher als die Sekante (v_ph).',
    '<b>v_gr > v_ph.</b> The envelope overtakes its own crests: crests appear at the front and slide backwards through the group. The tangent on the ω(k) graph is steeper than the secant.':
      '<b>v_gr > v_ph.</b> Die Einhüllende überholt ihre eigenen Wellenberge: diese entstehen vorne und gleiten rückwärts durch die Gruppe. Im ω(k)-Graphen ist die Tangente steiler als die Sekante.',
    'Here v_ph > c, yet nothing outruns light: energy and information travel with the envelope, and v_ph·v_gr = c².':
      'Hier ist v_ph > c, und doch überholt nichts das Licht: Energie und Information reisen mit der Einhüllenden, und v_ph·v_gr = c².',
    'Deep water: v_gr is exactly half of v_ph.': 'Tiefes Wasser: v_gr ist genau die Hälfte von v_ph.',
    'For a matter wave v_gr = 2v_ph = p/m is the particle velocity; the phase velocity has no direct physical meaning.':
      'Bei einer Materiewelle ist v_gr = 2v_ph = p/m die Teilchengeschwindigkeit; die Phasengeschwindigkeit hat keine direkte physikalische Bedeutung.',
    'In optics this happens inside an absorption band (anomalous dispersion), where the packet is strongly damped; v_gr can then even exceed c without violating causality.':
      'In der Optik geschieht das innerhalb einer Absorptionsbande (anomale Dispersion), wo das Paket stark gedämpft wird; v_gr kann dann sogar c übersteigen, ohne die Kausalität zu verletzen.',
    'Because d²ω/dk² ≠ 0 the packet spreads: σ(t) = √(σ₀² + (σ_k ω″ t)²) (group velocity dispersion).':
      'Wegen d²ω/dk² ≠ 0 zerfließt das Paket: σ(t) = √(σ₀² + (σ_k ω″ t)²) (Gruppengeschwindigkeitsdispersion).',
    '<b>Beats.</b> Two waves with slightly different k and ω: the carrier moves at ω̄/k̄, the beat envelope at Δω/Δk, which becomes dω/dk as Δk → 0.':
      '<b>Schwebung.</b> Zwei Wellen mit leicht verschiedenem k und ω: der Träger läuft mit ω̄/k̄, die Schwebungs-Einhüllende mit Δω/Δk, was für Δk → 0 zu dω/dk wird.',
    '<b>Below resonance (ω < ω₀).</b> The spring dominates: the charge follows the field almost in phase. The induced dipoles re-radiate a wave that lags the incoming one, so the light slows down: n > 1, and n grows with ω (normal dispersion).':
      '<b>Unterhalb der Resonanz (ω < ω₀).</b> Die Feder dominiert: die Ladung folgt dem Feld fast in Phase. Die induzierten Dipole strahlen eine verzögerte Welle ab, das Licht wird langsamer: n > 1, und n wächst mit ω (normale Dispersion).',
    '<b>At resonance.</b> The phase lag is 90°: velocity and force are in phase, the field does maximal work on the charge and the energy is absorbed (κ peaks). Across the line width γ, n falls with ω: anomalous dispersion.':
      '<b>In Resonanz.</b> Die Phasenverschiebung ist 90°: Geschwindigkeit und Kraft sind in Phase, das Feld verrichtet maximale Arbeit an der Ladung und die Energie wird absorbiert (κ maximal). Über die Linienbreite γ fällt n mit ω: anomale Dispersion.',
    '<b>Above resonance (ω > ω₀).</b> Inertia dominates: the charge moves against the force (φ → 180°), the polarisation weakens the field and n < 1. The phase velocity exceeds c; signals still travel slower (v_gr < c).':
      '<b>Oberhalb der Resonanz (ω > ω₀).</b> Die Trägheit dominiert: die Ladung bewegt sich gegen die Kraft (φ → 180°), die Polarisation schwächt das Feld und n < 1. Die Phasengeschwindigkeit übersteigt c; Signale sind dennoch langsamer (v_gr < c).',
    '<b>Transparent window.</b> Between the IR lattice resonance and the UV electronic resonance glass absorbs almost nothing. The UV resonance makes n > 1 and rising with frequency, so blue is refracted more than red.':
      '<b>Durchsichtiges Fenster.</b> Zwischen der IR-Gitterresonanz und der UV-Elektronenresonanz absorbiert Glas fast nichts. Die UV-Resonanz macht n > 1 und mit der Frequenz steigend, deshalb wird Blau stärker gebrochen als Rot.',
    '<b>Below the plasma frequency.</b> Free electrons (no spring, ω₀ = 0) move 180° out of phase and over-screen the field: ε = 1 − ω_p²/ω² < 0, so n is almost purely imaginary. The wave cannot propagate and is reflected: metals shine.':
      '<b>Unterhalb der Plasmafrequenz.</b> Freie Elektronen (keine Feder, ω₀ = 0) schwingen um 180° phasenverschoben und schirmen das Feld über: ε = 1 − ω_p²/ω² < 0, n ist fast rein imaginär. Die Welle kann sich nicht ausbreiten und wird reflektiert: Metalle glänzen.',
    '<b>Above the plasma frequency.</b> ε > 0 and n = √(1 − ω_p²/ω²) < 1 is real: the metal turns transparent. Alkali metals show this UV transparency.':
      '<b>Oberhalb der Plasmafrequenz.</b> ε > 0 und n = √(1 − ω_p²/ω²) < 1 ist reell: das Metall wird durchsichtig. Alkalimetalle zeigen diese UV-Durchlässigkeit.',
    '<b>Below resonance.</b> The charges move in phase with the field, and a sheet of oscillating charges radiates a wave that lags its own motion by 90°. Each layer therefore adds a small vector iα·E at right angles to E: the phasor turns, the total wave falls behind. The accumulated phase per length is (n − 1)k₀, here n_eff =':
      '<b>Unterhalb der Resonanz.</b> Die Ladungen schwingen in Phase mit dem Feld, und eine Schicht schwingender Ladungen strahlt eine Welle ab, die ihrer eigenen Bewegung um 90° hinterherhinkt. Jede Schicht addiert daher einen kleinen Vektor iα·E senkrecht zu E: der Zeiger dreht sich, die Gesamtwelle fällt zurück. Die aufgesammelte Phase pro Länge ist (n − 1)k₀, hier n_eff =',
    '<b>Near resonance.</b> The charges lag the field by almost 90°, so their re-radiated waves are almost opposite to E: they cancel the incoming wave. The phasor spirals inwards and the light is absorbed within the slab.':
      '<b>Nahe der Resonanz.</b> Die Ladungen hinken dem Feld um fast 90° hinterher, ihre abgestrahlten Wellen sind daher fast entgegengesetzt zu E: sie löschen die einfallende Welle aus. Der Zeiger läuft spiralförmig nach innen, das Licht wird im Block absorbiert.',
    '<b>Above resonance.</b> The charges move opposite to the field, so the re-radiated waves lead by 90°: the phasor turns the other way, the crests inside run AHEAD of the vacuum wave and n < 1. No paradox: this steady-state pattern carries no signal; a pulse travels at v_gr < c.':
      '<b>Oberhalb der Resonanz.</b> Die Ladungen bewegen sich gegen das Feld, die abgestrahlten Wellen eilen um 90° voraus: der Zeiger dreht sich andersherum, die Wellenberge im Block laufen der Vakuumwelle VORAUS und n < 1. Kein Paradoxon: dieses stationäre Muster trägt kein Signal; ein Puls läuft mit v_gr < c.',
    'Dense medium: the forward-only layer model gives 1 + χ/2, while the full Lorentz result is √(1 + χ) (it includes backward and multiply scattered waves).':
      'Dichtes Medium: das reine Vorwärts-Schichtmodell liefert 1 + χ/2, das volle Lorentz-Ergebnis ist √(1 + χ) (es enthält rückwärts und mehrfach gestreute Wellen).',
    '<b>Not phase-matched.</b> The polarisation wave P₂ ∝ e^{i·2k(ω)z} and the free 2ω wave ∝ e^{ik(2ω)z} drift apart by Δk·z. The contributions are phasors turning with Δk·z: they go round in a circle, so I_2ω only oscillates with period 2l_c and never exceeds (2/Δk)².':
      '<b>Nicht phasenangepasst.</b> Die Polarisationswelle P₂ ∝ e^{i·2k(ω)z} und die freie 2ω-Welle ∝ e^{ik(2ω)z} laufen um Δk·z auseinander. Die Beiträge sind Zeiger, die sich mit Δk·z drehen: sie laufen im Kreis, I_2ω oszilliert mit Periode 2l_c und übersteigt nie (2/Δk)².',
    '<b>Phase-matched.</b> Δk = 0: every slice of the crystal adds its 2ω wave in phase with what is already there. The phasors form a straight line, E_2ω ∝ L and I_2ω ∝ L², until the fundamental is depleted.':
      '<b>Phasenangepasst.</b> Δk = 0: jede Scheibe des Kristalls addiert ihre 2ω-Welle in Phase mit dem schon Vorhandenen. Die Zeiger bilden eine Gerade, E_2ω ∝ L und I_2ω ∝ L², bis die Grundwelle erschöpft ist.',
    '<b>Quasi-phase-matching.</b> The sign of χ₂ is flipped every coherence length, exactly when the contributions would start to cancel. The phasor walks in half circles that all bend the same way, so I_2ω grows (stepwise) like (2/π)²·L².':
      '<b>Quasi-Phasenanpassung.</b> Das Vorzeichen von χ₂ wird nach jeder Kohärenzlänge umgekehrt, genau wenn sich die Beiträge auszulöschen beginnen. Der Zeiger läuft in Halbkreisen, die alle in dieselbe Richtung biegen, und I_2ω wächst (stufenweise) wie (2/π)²·L².',
    'The polarisation contains a constant part P₀ (optical rectification) and a part P₂ at 2ω: the distorted sine. Increase χ₂E₀ to see the asymmetry grow.':
      'Die Polarisation enthält einen konstanten Anteil P₀ (optische Gleichrichtung) und einen Anteil P₂ bei 2ω: der verzerrte Sinus. Erhöhe χ₂E₀, um die Asymmetrie wachsen zu sehen.',
    'drag&nbsp;·&nbsp;graphs&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;play&nbsp;&nbsp;|&nbsp;&nbsp;R&nbsp;·&nbsp;restart':
      'ziehen&nbsp;·&nbsp;Graphen&nbsp;&nbsp;|&nbsp;&nbsp;Leertaste&nbsp;·&nbsp;Start&nbsp;&nbsp;|&nbsp;&nbsp;R&nbsp;·&nbsp;Neustart'
  });

  /* ---- state -------------------------------------------------------------- */
  var S = {
    view: 'packet', playing: true, speed: 1,
    /* packet */
    rel: 'normal', k0: 4, sk: 0.35, beats: false, t: 0,
    /* atom (frequencies in 10¹⁵ s⁻¹) */
    model: 'single', w0: 4, g: 0.3, wp: 1.4, w: 3, at: 0,
    /* layers (ω in units of ω₀, x in vacuum wavelengths) */
    lr: 0.55, lg: 0.06, ls: 0.12, lD: 6, lsel: 2, lt: 0,
    /* SHG (z in µm) */
    pm: 'nopm', dk: 0.6, L: 24, chi2: 0.4, st: 0
  };
  state.dsp = S;
  var LMAX = 40;                                    /* SHG crystal window (µm) */
  var MODEL_DEF = {
    single: { w0: 4, g: 0.3, wp: 1.4, w: 3 },
    glass: { w0: 17, g: 1, wp: 19, w: 3.5 },
    metal: { w0: 0, g: 0.1, wp: 8.7, w: 3.5 }
  };

  var PRESETS = {
    packet: [
      { name: 'light in vacuum', rel: 'vac', k0: 4, sk: 0.35, beats: false, desc: 'ω = ck: every component travels at c, so crests and envelope move together (v_ph = v_gr) and the packet never changes shape.' },
      { name: 'glass (normal)', rel: 'normal', k0: 4, sk: 0.35, beats: false, desc: 'n rises with frequency, so v_gr < v_ph: crests are born at the back of the packet, run through it and die at the front. The packet slowly broadens (group velocity dispersion).' },
      { name: 'anomalous', rel: 'anomal', k0: 4, sk: 0.35, beats: false, desc: 'Near an absorption line n falls with frequency: v_gr > v_ph, crests slide backwards through the envelope. (In a real medium this region absorbs strongly.)' },
      { name: 'plasma', rel: 'plasma', k0: 4, sk: 0.3, beats: false, desc: 'ω² = ω_p² + c²k²: crests run faster than light (v_ph > c), but the envelope, which carries energy and information, is slower: v_ph·v_gr = c².' },
      { name: 'deep water', rel: 'water', k0: 4, sk: 0.35, beats: false, desc: 'ω = √(gk): v_gr = v_ph/2. Follow one crest: it appears at the back of the wave group, moves forward through it and disappears at the front, exactly as at sea.' },
      { name: 'Schrödinger', rel: 'schr', k0: 4, sk: 0.35, beats: false, desc: 'A free matter wave, ω = ħk²/2m: the packet (the particle) moves at v_gr = 2v_ph = p/m and spreads quickly.' },
      { name: 'capillary ripples', rel: 'cap', k0: 4, sk: 0.35, beats: false, desc: 'Short surface waves held by surface tension, ω ∝ k^3/2: v_gr = 1.5 v_ph, crests move backwards through the group.' },
      { name: 'beats', rel: 'water', k0: 4, sk: 0.25, beats: true, desc: 'Just two waves k₁, k₂: their sum is a carrier inside a beat envelope that moves at Δω/Δk, the simplest picture of group velocity.' }
    ],
    atom: [
      { name: 'one resonance', model: 'single', w: 3, desc: 'Drive below ω₀: the charge follows in phase (φ ≈ 0) and n > 1. Drag ω through the resonance and watch the phase lag swing through 90° to 180° while n dips below 1 and κ peaks.' },
      { name: 'at resonance', model: 'single', w: 4, desc: 'Driven exactly at ω₀ the charge lags by 90°: velocity and force are in phase, the field does maximal work and the energy is absorbed. κ peaks: an absorption line.' },
      { name: 'above resonance', model: 'single', w: 6.5, desc: 'Far above ω₀ the charge cannot keep up: it oscillates 180° out of phase and n < 1 (phase velocity above c).' },
      { name: 'glass', model: 'glass', w: 3.5, desc: 'An IR (lattice) and a UV (electronic) resonance. In between lies the transparent window with normal dispersion: n rises from red to blue, as in a prism (n ≈ 1.51–1.54).' },
      { name: 'metal (sodium)', model: 'metal', w: 3.5, desc: 'Free electrons (ω₀ = 0) with ω_p ≈ 8.7·10¹⁵ s⁻¹: below ω_p, ε < 0, n is almost imaginary and the metal reflects; above the plasma edge (λ < 217 nm) alkali metals become transparent in the UV.' }
    ],
    layers: [
      { name: 'below resonance', lr: 0.55, lg: 0.06, ls: 0.12, desc: 'Each layer\'s re-radiated wave lags the driving field by 90°. Adding many such small lagging waves delays the total wave: inside the slab its crests fall behind the vacuum wave, n > 1.' },
      { name: 'near resonance', lr: 0.97, lg: 0.1, ls: 0.02, desc: 'The charges swing hard and with a large phase lag: the layers\' waves now partly cancel the incoming wave and it dies out inside the slab (absorption). The phasor spirals inwards.' },
      { name: 'above resonance', lr: 1.6, lg: 0.06, ls: 0.12, desc: 'Above ω₀ the charges move against the field (180°), so the re-radiated wave LEADS: the total wave\'s crests run ahead of the vacuum wave, n < 1.' },
      { name: 'dense medium', lr: 0.55, lg: 0.06, ls: 0.6, desc: 'A strong response: the simple forward-scattering picture gives n ≈ 1 + χ/2 and overestimates n; the exact Lorentz result √(1 + χ) also contains the multiply scattered waves.' }
    ],
    shg: [
      { name: 'not phase-matched', pm: 'nopm', dk: 0.6, L: 24, desc: 'n(2ω) ≠ n(ω): the driving polarisation and the generated 2ω wave drift out of step. After one coherence length l_c = π/Δk they are 180° apart and new light starts to cancel the old: I_2ω oscillates.' },
      { name: 'phase-matched', pm: 'pm', dk: 0.6, L: 24, desc: 'With n(ω) = n(2ω) (e.g. a birefringent crystal cut at the right angle) all contributions add in phase: the phasors line up and I_2ω ∝ L².' },
      { name: 'quasi-phase-matched', pm: 'qpm', dk: 0.6, L: 24, desc: 'Periodic poling flips the sign of χ₂ every l_c, just when the contributions would start to cancel: the phasor walks in half circles and I_2ω grows stepwise, (2/π)² of perfect phase matching.' },
      { name: 'strong mismatch', pm: 'nopm', dk: 1.6, L: 24, desc: 'A large Δk gives a coherence length of only a few µm: the 2ω light never builds up beyond a tiny value, however long the crystal.' }
    ]
  };

  /* ---- small helpers ------------------------------------------------------ */
  function rgbOf(css) {
    if (css.charAt(0) === '#') {
      var h = css.slice(1);
      if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    var m = css.match(/(\d+)\D+(\d+)\D+(\d+)/);
    return m ? [+m[1], +m[2], +m[3]] : [128, 128, 128];
  }
  /* wavelength colour, darkened on the light theme so thin lines stay readable */
  function waveCss(lam, light) {
    var r = O.lambdaRGB(lam), f = light ? 0.72 : 1;
    return O.rgbCss([r[0] * f, r[1] * f, r[2] * f]);
  }
  function rgba(css, a) { var r = rgbOf(css); return 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',' + a + ')'; }
  function ttl(r, full, short) { return T(r.w < 400 ? short : full); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function inRect(r, x, y) { return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function f3(v) { return (Math.round(v * 1000) / 1000).toFixed(3); }
  function deg(v) { return Math.round(v * 180 / Math.PI) + '°'; }
  /* a zig-zag spring between two points */
  function spring(x0, y0, x1, y1, coils, wid, color, lw) {
    var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L, pts = [], i;
    var lead = Math.min(10, L * 0.12), n = coils * 2;
    pts.push([x0, y0]); pts.push([x0 + ux * lead, y0 + uy * lead]);
    for (i = 1; i < n; i++) {
      var s = lead + (L - 2 * lead) * i / n, side = (i % 2 ? 1 : -1) * wid;
      pts.push([x0 + ux * s - uy * side, y0 + uy * s + ux * side]);
    }
    pts.push([x1 - ux * lead, y1 - uy * lead]); pts.push([x1, y1]);
    OV.poly(pts, color, lw || 1.6);
  }
  /* visible-spectrum strip along a frequency axis (ω in 10¹⁵ s⁻¹) */
  function specAxis(G, h, alpha) {
    var ctx = OV.ctx, px;
    for (px = Math.floor(G.x0); px < G.x1; px++) {
      var w = G.iX(px + 0.5), lam = LAMW / w;
      if (!(lam >= 380 && lam <= 780)) continue;
      ctx.fillStyle = O.lambdaCss(lam, alpha == null ? 0.9 : alpha);
      ctx.fillRect(px, G.y1 - h, 1.2, h);
    }
  }
  /* own cached image (the shared OV.raster scratch is redrawn every call) */
  var IMG = { cv: null, key: '' };
  function cachedImage(key, nx, ny, fill) {
    if (!IMG.cv) IMG.cv = document.createElement('canvas');
    if (IMG.key === key) return IMG.cv;
    IMG.cv.width = nx; IMG.cv.height = ny;
    var sc = IMG.cv.getContext('2d', { willReadFrequently: true }), img = sc.createImageData(nx, ny);   /* CPU-backed: cheap putImageData */
    fill(img.data);
    sc.putImageData(img, 0, 0);
    IMG.key = key;
    return IMG.cv;
  }

  /* ======================================================================== */
  /* ---- 1. wave packet: dispersion relations ------------------------------- */
  var REL = {
    vac: { name: 'non-dispersive  ω = ck', light: true, w: function (k) { return k; } },
    normal: { name: 'normal (glass-like)', light: true, w: function (k) { return k / (1.3 + 0.012 * k * k); } },
    anomal: { name: 'anomalous', light: true, w: function (k) { return k / (1.8 - 0.012 * k * k); } },
    plasma: { name: 'plasma / waveguide  ω² = ω_p² + c²k²', light: true, w: function (k) { return Math.sqrt(9 + k * k); } },
    water: { name: 'deep water  ω = √(gk)', w: function (k) { return Math.sqrt(4 * Math.abs(k)); } },
    schr: { name: 'Schrödinger  ω ∝ k²', w: function (k) { return k * k / 8; } },
    cap: { name: 'capillary  ω ∝ k^3/2', w: function (k) { return 0.25 * Math.pow(Math.abs(k), 1.5); } }
  };
  var REL_ORDER = ['vac', 'normal', 'anomal', 'plasma', 'water', 'schr', 'cap'];
  var REL_FORMULA = { vac: 'ω = ck', normal: 'ω = ck/n(k),  n = 1.3 + 0.012k²', anomal: 'ω = ck/n(k),  n = 1.8 − 0.012k²', plasma: 'ω² = ω_p² + c²k²', water: 'ω = √(gk)', schr: 'ω = ħk²/2m', cap: 'ω = √(σ/ρ)·k^{3/2}' };
  function relW(rel, k) { return REL[rel].w(k); }
  function relVp(rel, k) { return relW(rel, k) / k; }
  function relVg(rel, k) { var h = 1e-4; return (relW(rel, k + h) - relW(rel, k - h)) / (2 * h); }
  function relW2(rel, k) { var h = 1e-3; return (relW(rel, k + h) - 2 * relW(rel, k) + relW(rel, k - h)) / (h * h); }

  /* the packet: Gaussian amplitudes A(k) ∝ exp(−(k−k₀)²/4σ_k²) on a k grid with
     period 2π/dk = 120 ≫ window, so the sum is an exact periodic solution */
  function makePacket(rel, k0, sk, beats) {
    var comps = [], j, cut = false;
    if (beats) {
      comps.push({ k: k0 - sk, a: 0.5 }); comps.push({ k: k0 + sk, a: 0.5 });
    } else {
      var dk = TAU / 120, J = Math.ceil(5 * sk / dk), sum = 0;
      for (j = -J; j <= J; j++) {
        var k = k0 + j * dk, a = Math.exp(-(j * dk) * (j * dk) / (4 * sk * sk));
        if (k <= 0.05) { if (a > 0.02) cut = true; continue; }   /* no waves with k ≤ 0: a wide spectrum at small k₀ loses its lower flank */
        comps.push({ k: k, a: a }); sum += a;
      }
      for (j = 0; j < comps.length; j++) comps[j].a /= sum;
    }
    for (j = 0; j < comps.length; j++) comps[j].w = relW(rel, comps[j].k);
    var P = { comps: comps, rel: rel, k0: k0, sk: sk, beats: beats, X0: 8 };
    if (beats) {
      P.vp = (comps[0].w + comps[1].w) / (comps[0].k + comps[1].k);
      P.vg = (comps[1].w - comps[0].w) / (comps[1].k - comps[0].k);
      P.halfW = Math.PI / (2 * sk);
    } else {
      P.vp = relVp(rel, k0); P.vg = relVg(rel, k0);
      P.halfW = 2.5 / (2 * sk);
    }
    P.w0 = relW(rel, k0); P.gvd = relW2(rel, k0); P.sx0 = 1 / (2 * sk);
    P.cut = cut;                       /* the spectrum is not a full Gaussian: σ = 1/(2σ_k) and its spreading law do not describe this packet */
    P.tEnd = (XW - 8 - P.X0) / Math.max(0.2, P.vg);
    return P;
  }
  var PK = null, pkKey = '';
  function packet() {
    var key = [S.rel, S.k0, S.sk, S.beats].join('|');
    if (!PK || key !== pkKey) { PK = makePacket(S.rel, S.k0, S.sk, S.beats); pkKey = key; }
    return PK;
  }
  /* ψ on a uniform grid x = xa + i·dx (phasor recurrence per component) */
  function psiLine(P, t, xa, dx, n, re, im) {
    var i, j;
    for (i = 0; i < n; i++) { re[i] = 0; im[i] = 0; }
    for (j = 0; j < P.comps.length; j++) {
      var cp = P.comps[j], ph = cp.k * (xa - P.X0) - cp.w * t;
      var cr = Math.cos(ph) * cp.a, ci = Math.sin(ph) * cp.a, sr = Math.cos(cp.k * dx), si = Math.sin(cp.k * dx), tmp;
      for (i = 0; i < n; i++) { re[i] += cr; im[i] += ci; tmp = cr * sr - ci * si; ci = cr * si + ci * sr; cr = tmp; }
    }
  }
  function psiAt(P, t, x) {
    var re = 0, im = 0, j;
    for (j = 0; j < P.comps.length; j++) { var cp = P.comps[j], ph = cp.k * (x - P.X0) - cp.w * t; re += cp.a * Math.cos(ph); im += cp.a * Math.sin(ph); }
    return [re, im];
  }
  /* the tracked crest: crest m sits at X0 + v_ph t + mλ; m is chosen so the crest
     stays inside the envelope (sawtooth), then snapped onto the true crest of ψ */
  function crestM(P, t) {
    var lam = TAU / P.k0, Pn = Math.max(1, Math.round(2 * P.halfW / lam));
    var s = (P.vp - P.vg) * t / lam;
    return -Pn * Math.floor((s + Pn / 2) / Pn);
  }
  function crestX(P, t) {
    var lam = TAU / P.k0, m = crestM(P, t), x = P.X0 + P.vp * t + m * lam, it;
    for (it = 0; it < 3; it++) { var z = psiAt(P, t, x); x -= Math.atan2(z[1], z[0]) / P.k0; }
    return x;
  }
  /* measured envelope peak and rms width of |ψ|²: over one full period (120) of
     the sum, centred on the window, which alone would cut the tails of a wide packet */
  function packetStats(P, t, n) {
    n = n || 900;
    var xa = XW / 2 - 60, dx = 120 / n, re = new Float64Array(n), im = new Float64Array(n), i, best = 0, bi = 0, s0 = 0, s1 = 0, s2 = 0;
    psiLine(P, t, xa, dx, n, re, im);
    var m2 = new Float64Array(n);
    for (i = 0; i < n; i++) { m2[i] = re[i] * re[i] + im[i] * im[i]; if (m2[i] > best) { best = m2[i]; bi = i; } s0 += m2[i]; s1 += m2[i] * i * dx; }
    var mean = s1 / s0;
    for (i = 0; i < n; i++) s2 += m2[i] * (i * dx - mean) * (i * dx - mean);
    var xp = xa + bi * dx;
    if (bi > 0 && bi < n - 1) {                       /* parabolic refinement of the peak */
      var a = m2[bi - 1], b = m2[bi], c = m2[bi + 1], den = a - 2 * b + c;
      if (Math.abs(den) > 1e-14) xp += 0.5 * (a - c) / den * dx;
    }
    return { peak: xp, amp: Math.sqrt(best), width: Math.sqrt(s2 / s0), mean: xa + mean };
  }
  function widthTheory(P, t) { return Math.sqrt(P.sx0 * P.sx0 + Math.pow(P.sk * P.gvd * t, 2)); }

  /* ---- 2. Lorentz oscillator ---------------------------------------------- */
  function oscList() {
    if (S.model === 'glass') return [{ w0: 0.2, g: 0.02, f: 0.08 }, { w0: S.w0, g: S.g, f: S.wp * S.wp }];
    if (S.model === 'metal') return [{ w0: 0, g: S.g, f: S.wp * S.wp }];
    return [{ w0: S.w0, g: S.g, f: S.wp * S.wp }];
  }
  function nAt(w) { return O.lorentzN(w, oscList()); }
  function mainW0() { return S.model === 'metal' ? 0 : S.w0; }
  function xhat(w) { var w0 = mainW0(); return O.cdiv(O.C(1, 0), O.C(w0 * w0 - w * w, -S.g * w)); }
  function reflN(n) { var a = O.cdiv(O.C(n.re - 1, n.im), O.C(n.re + 1, n.im)); return O.cabs2(a); }
  function atomRange() {
    if (S.model === 'glass') return { xr: [0.05, 60], log: true };
    if (S.model === 'metal') return { xr: [0, Math.max(16, S.wp * 1.8)], log: false };
    return { xr: [0, Math.max(10, S.w0 * 2.2)], log: false };
  }
  /* sampled n, κ over the axis (cached) */
  var NC = null, ncKey = '';
  function nCurve() {
    var R = atomRange(), key = [S.model, S.w0, S.g, S.wp, R.xr[1]].join('|');
    if (NC && key === ncKey) return NC;
    var M = 700, i, ws = [], ns = [], ks = [], Rs = [], Ts = [];
    for (i = 0; i <= M; i++) {
      var w = R.log ? R.xr[0] * Math.pow(R.xr[1] / R.xr[0], i / M) : R.xr[0] + (R.xr[1] - R.xr[0]) * i / M;
      if (w <= 0) w = 1e-3;
      var n = nAt(w), a = 6.671 * n.im * w;        /* a = 2κω/c in µm⁻¹ (ω in 10¹⁵ s⁻¹) */
      var Rr = reflN(n);
      ws.push(w); ns.push(n.re); ks.push(n.im); Rs.push(Rr); Ts.push((1 - Rr) * (1 - Rr) * Math.exp(-a * 0.5));
    }
    /* anomalous bands: dn/dω < 0 */
    var bands = [], b0 = null;
    for (i = 1; i <= M; i++) {
      var neg = ns[i] < ns[i - 1] && (ks[i] > 0.004 || ks[i - 1] > 0.004);
      if (neg && b0 === null) b0 = ws[i - 1];
      if ((!neg || i === M) && b0 !== null) { bands.push([b0, ws[i - 1]]); b0 = null; }
    }
    /* absorption peaks: local maxima of κ */
    var peaks = [];
    for (i = 1; i < M; i++) if (ks[i] > ks[i - 1] && ks[i] >= ks[i + 1] && ks[i] > 0.01) peaks.push([ws[i], ks[i]]);
    var nmin = Infinity, nmax = -Infinity;
    for (i = 0; i <= M; i++) { nmin = Math.min(nmin, ns[i], ks[i]); nmax = Math.max(nmax, ns[i], ks[i]); }
    NC = { ws: ws, ns: ns, ks: ks, Rs: Rs, Ts: Ts, bands: bands, peaks: peaks, nmin: nmin, nmax: nmax, R: R };
    ncKey = key;
    return NC;
  }

  /* ---- 3. layer model ------------------------------------------------------ */
  /* single resonance in reduced units: χ(r) = χ(0) / (1 − r² − i γ r), r = ω/ω₀ */
  function chiL(r, s, g) { return O.cdiv(O.C(s, 0), O.C(1 - r * r, -g * r)); }
  /* N sublayers of thickness d = D/N; each multiplies the slowly varying amplitude
     by (1 + iα), α = (k₀d/2)·χ (field of a thin polarised sheet, forward wave) */
  function layerSolve(r, s, g, D, N) {
    var chi = chiL(r, s, g), d = D / N, k0 = TAU;
    var a = O.cscale(chi, k0 * d / 2), step = O.C(1 - a.im, a.re);      /* 1 + iα */
    var arg = O.carg(step), mag = O.cabs(step);
    return {
      chi: chi, alpha: a, step: step, N: N, d: d, D: D,
      nEff: 1 + N * arg / (k0 * D),
      ampOut: Math.pow(mag, N),
      nLor: O.csqrt(O.C(1 + chi.re, chi.im)),
      nDil: 1 + chi.re / 2
    };
  }
  var LY = null, lyKey = '';
  function layers() {
    var key = [S.lr, S.lg, S.ls, S.lD].join('|');
    if (LY && key === lyKey) return LY;
    var N = 2400, L = layerSolve(S.lr, S.ls, S.lg, S.lD, N), j;
    var er = new Float64Array(N + 1), ei = new Float64Array(N + 1);
    er[0] = 1; ei[0] = 0;
    for (j = 0; j < N; j++) {                          /* E_{j+1} = E_j (1 + iα) */
      er[j + 1] = er[j] * L.step.re - ei[j] * L.step.im;
      ei[j + 1] = er[j] * L.step.im + ei[j] * L.step.re;
    }
    L.er = er; L.ei = ei; L.Kv = 10;
    L.aVis = O.cscale(L.chi, TAU * (S.lD / L.Kv) / 2);   /* α of one drawn layer */
    LY = L; lyKey = key;
    return L;
  }
  /* slowly varying amplitude at x (relative to e^{ik₀x}) */
  function envAt(L, x) {
    if (x <= 0) return [1, 0];
    var u = x / L.d;
    if (u >= L.N) return [L.er[L.N], L.ei[L.N]];
    var j = Math.floor(u), f = u - j;
    return [L.er[j] + f * (L.er[j + 1] - L.er[j]), L.ei[j] + f * (L.ei[j + 1] - L.ei[j])];
  }
  function lamColor(r) {
    var lam = 300 / r;                              /* resonance placed at 300 nm (UV) */
    return lam >= 385 && lam <= 760 ? waveCss(lam, OV.col().light) : null;
  }

  /* ---- 4. second harmonic --------------------------------------------------- */
  /* E_2ω(L) ∝ ∫₀ᴸ d(z) e^{iΔk z} dz with d = ±1 (sign flips every l_c for QPM) */
  function seg2(a, b, dk) {                          /* ∫_a^b e^{iΔk z} dz */
    if (Math.abs(dk) < 1e-12) return O.C(b - a, 0);
    return O.C((Math.sin(dk * b) - Math.sin(dk * a)) / dk, -(Math.cos(dk * b) - Math.cos(dk * a)) / dk);
  }
  function e2(L, dk, mode) {
    if (mode === 'pm' || dk < 1e-9) return O.C(L, 0);
    if (mode === 'nopm') return seg2(0, L, dk);
    var lc = Math.PI / dk, q = 0, re = 0, im = 0;
    for (q = 0; q * lc < L; q++) {
      var a = q * lc, b = Math.min((q + 1) * lc, L), s = seg2(a, b, dk), sg = q % 2 ? -1 : 1;
      re += sg * s.re; im += sg * s.im;
    }
    return O.C(re, im);
  }
  function I2(L, dk, mode) { return O.cabs2(e2(L, dk, mode)); }
  function shgDk() { return S.pm === 'pm' ? 0 : S.dk; }

  /* ======================================================================== */
  /* ---- layout -------------------------------------------------------------- */
  var LAY = null;
  function layout() {
    var W = OV.W, H = OV.H, top = OV.topInset(64), bot = 48, g = 12, wide = W >= 900;
    /* a long formula wraps on narrow screens: keep the cards below it */
    var fe = document.getElementById('ov-formula');
    if (fe && fe.offsetHeight && OV.canvas) {
      var fb = fe.getBoundingClientRect().bottom - OV.canvas.getBoundingClientRect().top + 8;
      if (fb > top && fb < H * 0.3) top = Math.round(fb);
    }
    var hh = H - top - bot;
    var rA = { packet: 0.5, atom: 0.56, layers: 0.62, shg: 0.42 }[S.view];
    var rC = { packet: 0.6, atom: 0.55, layers: 0.52, shg: 0.55 }[S.view];
    var A, B, C, D;
    if (wide) {
      var gw = Math.round(Math.max(320, Math.min(450, W * 0.36))), lw = W - gw - 28 - g;
      A = { x: 14, y: top, w: lw, h: Math.round((hh - g) * rA) };
      B = { x: 14, y: top + A.h + g, w: lw, h: hh - A.h - g };
      C = { x: 14 + lw + g, y: top, w: gw, h: Math.round((hh - g) * rC) };
      D = { x: C.x, y: top + C.h + g, w: gw, h: hh - C.h - g };
    } else {
      var nr = { packet: [0.3, 0.27], atom: [0.34, 0.22], layers: [0.36, 0.2], shg: [0.3, 0.24] }[S.view];
      var w = W - 28, hA = Math.round(hh * nr[0]), hB = Math.round(hh * nr[1]), rest = hh - hA - hB - 2 * g, hw = Math.floor((w - g) / 2);
      A = { x: 14, y: top, w: w, h: hA };
      B = { x: 14, y: top + hA + g, w: w, h: hB };
      C = { x: 14, y: B.y + hB + g, w: hw, h: rest };
      D = { x: 14 + hw + g, y: C.y, w: w - hw - g, h: rest };
    }
    LAY = { A: A, B: B, C: C, D: D, wide: wide };
    return LAY;
  }

  /* ======================================================================== */
  /* ---- view 1: packet -------------------------------------------------------- */
  var GR = null, GR2 = null;
  function drawPacket() {
    var c = OV.col(), ctx = OV.ctx, P = packet(), A = LAY.A, t = S.t;
    OV.card(A.x, A.y, A.w, A.h, T('Wave packet ψ(x,t): carrier Re ψ and envelope |ψ|'));
    var x0 = A.x + 14, x1 = A.x + A.w - 14, y0 = A.y + 36, y1 = A.y + A.h - 14, cy = (y0 + y1) / 2, amp = (y1 - y0) * 0.4;
    function X(x) { return x0 + x / XW * (x1 - x0); }
    var n = Math.max(240, Math.round((x1 - x0) / 1.6)), dx = XW / (n - 1), i;
    var re = new Float64Array(n), im = new Float64Array(n);
    psiLine(P, t, 0, dx, n, re, im);
    var up = [], dn = [], car = [];
    for (i = 0; i < n; i++) {
      var m = Math.sqrt(re[i] * re[i] + im[i] * im[i]), px = X(i * dx);
      up.push([px, cy - amp * m]); dn.push([px, cy + amp * m]); car.push([px, cy - amp * re[i]]);
    }
    OV.line(x0, cy, x1, cy, c.line2, 1);
    /* envelope band */
    ctx.beginPath(); ctx.moveTo(up[0][0], up[0][1]);
    for (i = 1; i < n; i++) ctx.lineTo(up[i][0], up[i][1]);
    for (i = n - 1; i >= 0; i--) ctx.lineTo(dn[i][0], dn[i][1]);
    ctx.closePath(); ctx.fillStyle = rgba(c.warn, c.light ? 0.13 : 0.1); ctx.fill();
    OV.poly(up, c.warn, 1.6); OV.poly(dn, c.warn, 1.6, [5, 4]);
    OV.poly(car, c.accent2, 2.2);
    /* light flash reference (light-like media only) */
    if (REL[S.rel].light && S.rel !== 'vac') {
      var xl = P.X0 + t;
      if (xl < XW) { OV.line(X(xl), y0 + 4, X(xl), y1 - 4, rgba(c.muted, 0.55), 1, [2, 4]); OV.text(T('light') + ' (c)', X(xl) + 4, y1 - 8, c.muted, 10.5, 'left'); }
    }
    /* envelope peak (v_gr) */
    var xg = S.beats ? P.X0 + P.vg * t : packetStats(P, t, 600).peak;
    var zg = psiAt(P, t, xg), ag = Math.sqrt(zg[0] * zg[0] + zg[1] * zg[1]);
    OV.line(X(xg), cy - amp * ag - 10, X(xg), cy + amp * ag + 4, c.warn, 1.4, [3, 3]);
    ctx.beginPath(); ctx.moveTo(X(xg), cy - amp * ag - 3); ctx.lineTo(X(xg) - 7, cy - amp * ag - 14); ctx.lineTo(X(xg) + 7, cy - amp * ag - 14); ctx.closePath();
    ctx.fillStyle = c.warn; ctx.fill();
    /* crest (v_ph) */
    var xc = crestX(P, t), zc = psiAt(P, t, xc), ac = zc[0];
    if (xc > 0 && xc < XW) {
      OV.dot(X(xc), cy - amp * ac, 6.5, c.bad, c.bg);
      OV.pill(T('crest') + '  v_ph = ' + f2(P.vp), X(xc), Math.max(y0 + 2, cy - amp * Math.max(ac, ag) - 32), c.bad, 11.5, 'center');
    }
    OV.pill(T('envelope') + '  v_gr = ' + f2(P.vg), X(xg), Math.min(y1 - 8, cy + amp * ag + 20), c.warn, 11.5, 'center');
    OV.pill('t = ' + t.toFixed(1), x1 - 4, A.y + 15, c.muted, 11, 'right', 0.5);
  }
  function drawXT() {
    var c = OV.col(), ctx = OV.ctx, P = packet(), B = LAY.B;
    OV.card(B.x, B.y, B.w, B.h, T('Space–time diagram: crests travel at v_ph, the envelope at v_gr'));
    var x0 = B.x + 34, x1 = B.x + B.w - 14, y0 = B.y + 30, y1 = B.y + B.h - 26;
    if (y1 - y0 < 30) return;
    var nx = Math.min(320, Math.round((x1 - x0) / 2.1)), nt = Math.min(150, Math.round((y1 - y0) / 2.4));
    var bg = c.bgRGB, pc = rgbOf(c.accent2), nc = c.light ? [70, 90, 150] : [55, 70, 130];
    var key = [pkKey, nx, nt, c.light].join('|');
    var cv = cachedImage(key, nx, nt, function (d) {
      var re = new Float64Array(nx), im = new Float64Array(nx), dx = XW / (nx - 1), i, j, k = 0;
      for (j = 0; j < nt; j++) {
        var tt = P.tEnd * (nt - 1 - j) / (nt - 1);
        psiLine(P, tt, 0, dx, nx, re, im);
        for (i = 0; i < nx; i++) {
          var v = clamp(re[i] * 1.15, -1, 1), col = v >= 0 ? pc : nc, a = Math.abs(v) * (v >= 0 ? 1 : 0.8);
          d[k] = bg[0] + a * (col[0] - bg[0]); d[k + 1] = bg[1] + a * (col[1] - bg[1]); d[k + 2] = bg[2] + a * (col[2] - bg[2]); d[k + 3] = 255; k += 4;
        }
      }
    });
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(cv, x0, y0, x1 - x0, y1 - y0);
    ctx.strokeStyle = c.line2; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    function X(x) { return x0 + x / XW * (x1 - x0); }
    function Y(t) { return y1 - t / P.tEnd * (y1 - y0); }
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
    if (REL[S.rel].light && S.rel !== 'vac') OV.line(X(P.X0), Y(0), X(P.X0 + P.tEnd), Y(P.tEnd), rgba(c.text, 0.45), 1.2, [2, 4]);
    OV.line(X(P.X0), Y(0), X(P.X0 + P.vg * P.tEnd), Y(P.tEnd), c.warn, 1.6, [6, 4]);
    /* the tracked crest's world line (breaks where it hands over to the next crest) */
    var pts = [], k, lastM = null, M = 220;
    for (k = 0; k <= M; k++) {
      var tt = S.t * k / M, m = crestM(P, tt);
      if (lastM !== null && m !== lastM) { OV.poly(pts, c.bad, 2.4); pts = []; }
      lastM = m;
      pts.push([X(P.X0 + P.vp * tt + m * TAU / P.k0), Y(tt)]);
    }
    OV.poly(pts, c.bad, 2.4);
    OV.line(x0, Y(S.t), x1, Y(S.t), rgba(c.text, 0.6), 1);
    ctx.restore();
    OV.text('t', x0 - 14, y0 + 8, c.muted, 11, 'center', 'middle', '700');
    OV.text('↑', x0 - 14, y0 + 22, c.muted, 11, 'center');
    OV.text(T('x (position)') + ' →', (x0 + x1) / 2, y1 + 13, c.muted, 11, 'center', 'middle', '600');
    var lx = x1 - 6;
    lx -= OV.pill(T('envelope (v_gr)'), lx, y0 + 14, c.warn, 11, 'right') + 6;
    OV.pill(T('crest (v_ph)'), lx, y0 + 14, c.bad, 11, 'right');
  }
  function drawOmegaK() {
    var c = OV.col(), P = packet(), C = LAY.C, kmax = 10, ymax = 0, k;
    for (k = 0.05; k <= kmax; k += 0.05) ymax = Math.max(ymax, relW(S.rel, k));
    ymax *= 1.08;
    var curves = [];
    var sw = ymax * 0.2;
    if (!S.beats) curves.push({ fn: function (q) { return sw * Math.exp(-(q - P.k0) * (q - P.k0) / (2 * P.sk * P.sk)); }, color: rgba(c.accent2, 0.5), fill: rgba(c.accent2, 0.14), width: 1, n: 300 });
    if (REL[S.rel].light && S.rel !== 'vac') curves.push({ fn: function (q) { return q; }, color: c.muted, dash: [2, 4], width: 1.2, label: T('light line ω = ck') });
    curves.push({ fn: function (q) { return q > 0.02 ? relW(S.rel, q) : NaN; }, color: c.accent2, width: 2.6, label: 'ω(k)', n: 400 });
    curves.push({ pts: [[0, 0], [kmax, P.vp * kmax]], color: c.bad, width: 1.8, dash: [7, 4], label: T('slope = v_ph') });
    curves.push({ pts: [[0, P.w0 - P.vg * P.k0], [kmax, P.w0 + P.vg * (kmax - P.k0)]], color: c.warn, width: 1.8, label: T('slope = v_gr') });
    var vl = [];
    if (S.beats) { vl.push({ x: P.comps[0].k, color: c.accent2, dash: [3, 3] }); vl.push({ x: P.comps[1].k, color: c.accent2, dash: [3, 3] }); }
    GR = OV.plot(C, {
      title: T('Dispersion relation ω(k)'), xr: [0, kmax], yr: [0, ymax], xlabel: T('wave number k'), ylabel: 'ω',
      curves: curves, vlines: vl, markers: [{ x: P.k0, y: P.w0, color: c.text, r: 5 }], legendAt: [0.02, 0.02], legendLeft: true
    });
    OV.text('k₀', GR.X(P.k0), GR.y1 - 8, c.text, 11, 'center', 'middle', '700');
  }
  function drawSpeeds() {
    var c = OV.col(), ctx = OV.ctx, P = packet(), D = LAY.D;
    OV.card(D.x, D.y, D.w, D.h, T('Speeds and width'));
    if (D.h < 80) return;
    var bx = D.x + 52, bw = D.w - 70, vmax = Math.max(P.vp, P.vg, 1) * 1.12, y = D.y + 36;
    function bar(lbl, v, col) {
      OV.text(lbl, D.x + 12, y + 7, col, 12, 'left', 'middle', '700');
      ctx.fillStyle = c.panel2; OV.rrect(bx, y, bw, 14, 4); ctx.fill();
      ctx.fillStyle = col; OV.rrect(bx, y, Math.max(2, bw * Math.min(1, v / vmax)), 14, 4); ctx.fill();
      var xe = bx + bw * Math.min(1, v / vmax), inside = xe > bx + bw - 50;
      OV.text(f3(v), inside ? xe - 6 : xe + 6, y + 7, inside ? (c.light ? '#fff' : '#0b0e14') : c.text, 11, inside ? 'right' : 'left', 'middle', '700', true);
      y += 24;
    }
    bar('v_ph', P.vp, c.bad); bar('v_gr', P.vg, c.warn);
    if (REL[S.rel].light) { var xc = bx + bw / vmax; OV.line(xc, D.y + 30, xc, y - 6, c.text, 1.2, [3, 3]); OV.text('c', xc, D.y + 27, c.text, 11, 'center', 'middle', '700'); }
    var lines = [];
    lines.push(['v_gr / v_ph = ' + f3(P.vg / P.vp), c.text]);
    if (S.rel === 'plasma') lines.push(['v_ph · v_gr = ' + f3(P.vp * P.vg) + ' c²', c.good]);
    if (!S.beats) {
      var st = packetStats(P, S.t, 700);
      lines.push([T('width σ(t)') + ' = ' + f2(st.width) + (P.cut ? '' : '   (' + T('theory') + ' ' + f2(widthTheory(P, S.t)) + ', ' + T('start') + ' ' + f2(P.sx0) + ')'), c.accent2]);
      lines.push(['d²ω/dk² = ' + f3(P.gvd), c.muted]);
    }
    for (var i = 0; i < lines.length && y + 14 < D.y + D.h; i++) { OV.text(lines[i][0], D.x + 12, y + 8, lines[i][1], 12, 'left', 'middle', '600'); y += 20; }
    /* width history: theory curve and the measured rms width of |ψ|² */
    if (!S.beats && D.y + D.h - y > 100) {
      var W = widthSamples(P), smax = widthTheory(P, P.tEnd) * 1.2 + 0.2, mks = [];
      for (i = 0; i < W.length; i++) { mks.push({ x: W[i][0], y: W[i][1], color: rgba(c.accent2, 0.9), r: 3 }); if (P.cut) smax = Math.max(smax, W[i][1] * 1.2); }
      if (!P.cut) mks.push({ x: S.t, y: widthTheory(P, S.t), color: c.warn, r: 5 });
      OV.plot({ x: D.x + 4, y: y + 2, w: D.w - 8, h: D.y + D.h - y - 6 }, {
        noCard: true, xr: [0, P.tEnd], yr: [0, smax], xlabel: 't', ylabel: 'σ', padL: 40,
        curves: P.cut ? [] : [{ fn: function (tt) { return widthTheory(P, tt); }, color: c.accent2, width: 2, label: '√(σ₀² + (σ_k ω″ t)²)' }],
        vlines: [{ x: S.t, color: rgba(c.warn, 0.7), dash: [2, 3] }], markers: mks, legendAt: [0.02, 0.02], legendLeft: true
      });
    }
  }
  var WS = null, wsKey = '';
  function widthSamples(P) {
    if (WS && wsKey === pkKey) return WS;
    WS = []; var i;
    for (i = 0; i <= 10; i++) { var tt = P.tEnd * i / 10; WS.push([tt, packetStats(P, tt, 600).width]); }
    wsKey = pkKey;
    return WS;
  }

  /* ---- view 2: Lorentz atom -------------------------------------------------- */
  function drawAtom() {
    var c = OV.col(), ctx = OV.ctx, A = LAY.A;
    OV.card(A.x, A.y, A.w, A.h, T('Classical atom: a charge on a spring, driven by the light field'));
    var th = TAU * 0.6 * S.at, xh = xhat(S.w), phi = O.carg(xh), mag = O.cabs(xh);
    var sceneH = (A.h - 34) * 0.62, sy0 = A.y + 30, sy1 = sy0 + sceneH;
    var ax = A.x + A.w * 0.36, ay = sy0 + sceneH * 0.6;
    /* reference amplitude: the resonance peak (or ω = ω_p for free electrons) */
    var w0 = mainW0(), ref = w0 > 0 ? 1 / (S.g * w0) : 1 / (S.wp * S.wp);
    var Amax = Math.min(sceneH * 0.24, 46), A0 = Amax * mag / ref, gain = 1;
    if (A0 < 12) { var want = 12 / Math.max(A0, 1e-9), nice = [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 1e4], q; for (q = 0; q < nice.length; q++) { gain = nice[q]; if (gain >= want) break; } }
    var Ad = Math.min(Amax * 1.15, A0 * gain);
    var xs = Math.cos(th - phi), Fs = Math.cos(th);        /* x(t) = |x| cos(ωt − φ), F ∝ cos ωt */
    /* incoming light wave (left), colour of λ if visible */
    var lam = LAMW / S.w, wcol = lam >= 380 && lam <= 780 ? waveCss(lam, c.light) : c.muted;
    var wx0 = A.x + 18, wx1 = ax - 70, wpts = [], i;
    for (i = 0; i <= 120; i++) { var xx = wx0 + (wx1 - wx0) * i / 120, ph = (xx - wx1) / 26 - th; wpts.push([xx, ay - Math.cos(ph) * Amax * 0.7]); }
    OV.poly(wpts, wcol, 2);
    OV.arrow(wx1 - 4, ay + Amax * 0.7 + 16, wx1 + 26, ay + Amax * 0.7 + 16, wcol, 1.6, 8);
    OV.text(T('light wave') + (lam >= 380 && lam <= 780 ? '' : (lam < 380 ? ' (UV)' : ' (IR)')), (wx0 + wx1) / 2, ay + Amax * 0.7 + 16, c.muted, 11, 'center', 'middle', '600');
    /* E arrow at the atom */
    OV.arrow(ax - 46, ay, ax - 46, ay - Fs * Amax, c.warn, 2.6, 10);
    OV.text('E', ax - 58, ay - Fs * Amax * 0.5, c.warn, 13, 'center', 'middle', '700');
    /* anchor (nucleus), spring, charge */
    var anY = sy0 + 14, restY = ay, qy = restY - xs * Ad;
    ctx.fillStyle = c.light ? 'rgba(60,70,90,0.18)' : 'rgba(200,210,230,0.12)';
    ctx.fillRect(ax - 40, anY - 6, 80, 8);
    OV.line(ax - 40, anY + 2, ax + 40, anY + 2, c.muted, 2);
    OV.dot(ax, anY + 2, 7, c.bad, c.bg); OV.text('+', ax, anY + 2.5, '#fff', 11, 'center', 'middle', '800');
    OV.text(T('nucleus (fixed)'), ax + 48, anY + 2, c.muted, 11, 'left', 'middle', '600');
    OV.line(ax - 26, restY, ax + 26, restY, c.muted, 1, [3, 3]);
    OV.text(T('rest position'), ax + 30, restY, c.muted, 10.5, 'left');
    spring(ax, anY + 9, ax, qy - 13, 7, 7, c.text, 1.6);
    var grd = ctx.createRadialGradient(ax - 4, qy - 4, 2, ax, qy, 15);
    grd.addColorStop(0, c.light ? '#8fb3ff' : '#a9c4ff'); grd.addColorStop(1, c.accent);
    ctx.beginPath(); ctx.arc(ax, qy, 13, 0, TAU); ctx.fillStyle = grd; ctx.fill();
    OV.text('q', ax, qy + 0.5, '#fff', 12, 'center', 'middle', '800');
    /* force on the charge and its displacement arrow */
    OV.arrow(ax + 24, qy, ax + 24, qy - Fs * Amax * 0.6, c.warn, 2, 8);
    OV.text('F', ax + 34, qy - Fs * Amax * 0.3, c.warn, 12, 'left', 'middle', '700');
    if (gain > 1) OV.pill(T('displacement ×') + gain, ax + 44, anY + 20, c.muted, 10.5, 'left', 0.6);
    /* phasors */
    var pR = Math.min(sceneH * 0.36, (A.x + A.w - ax) * 0.26), pcx = A.x + A.w - pR - 30, pcy = sy0 + sceneH * 0.52;
    ctx.beginPath(); ctx.arc(pcx, pcy, pR, 0, TAU); ctx.strokeStyle = c.grid; ctx.lineWidth = 1; ctx.stroke();
    OV.line(pcx - pR - 6, pcy, pcx + pR + 6, pcy, c.line2, 1);
    var aF = th, aX = th - phi;                            /* angle measured clockwise on canvas: Re = projection on x */
    OV.arrow(pcx, pcy, pcx + pR * Math.cos(aF), pcy + pR * Math.sin(aF), c.warn, 2.4, 9);
    OV.arrow(pcx, pcy, pcx + pR * 0.82 * Math.cos(aX), pcy + pR * 0.82 * Math.sin(aX), c.pink, 2.4, 9);
    ctx.beginPath(); ctx.arc(pcx, pcy, pR * 0.38, aX, aF); ctx.strokeStyle = c.text; ctx.lineWidth = 1.4; ctx.stroke();
    if (A.w > 600) OV.text('φ = ' + deg(phi), pcx, pcy + pR + 16, c.text, 12, 'center', 'middle', '700');
    OV.text(T('phasors'), pcx, sy0 + 2, c.muted, 11, 'center', 'middle', '700');
    OV.text('F', pcx + (pR + 10) * Math.cos(aF), pcy + (pR + 10) * Math.sin(aF), c.warn, 12, 'center', 'middle', '700');
    OV.text('x', pcx + (pR * 0.82 + 10) * Math.cos(aX), pcy + (pR * 0.82 + 10) * Math.sin(aX), c.pink, 12, 'center', 'middle', '700');
    /* time traces: F(t) and x(t) over the last 3 periods */
    var ty0 = sy1 + 18, ty1 = A.y + A.h - 14, tx0 = A.x + 40, tx1 = A.x + A.w - 16, tcy = (ty0 + ty1) / 2, ta = (ty1 - ty0) * 0.42;
    if (ty1 - ty0 > 30) {
      OV.line(tx0, tcy, tx1, tcy, c.line2, 1);
      var pF = [], pX = [], M = 260;
      for (i = 0; i <= M; i++) {
        var u = i / M, tt = th - (1 - u) * 3 * TAU, px = tx0 + (tx1 - tx0) * u;
        pF.push([px, tcy - ta * Math.cos(tt)]); pX.push([px, tcy - ta * Math.cos(tt - phi)]);
      }
      OV.poly(pF, c.warn, 2); OV.poly(pX, c.pink, 2.2);
      OV.dot(tx1, tcy - ta * Fs, 4, c.warn, c.bg); OV.dot(tx1, tcy - ta * xs, 4, c.pink, c.bg);
      OV.text(T('time') + ' →', tx0 + 4, ty1 - 2, c.muted, 10.5, 'left');
      var lx = tx0 + 2;
      lx += OV.pill(T('force F'), lx, ty0 - 4, c.warn, 11, 'left') + 6;
      lx += OV.pill(T('displacement x') + ' (' + T('norm.') + ')', lx, ty0 - 4, c.pink, 11, 'left') + 6;
      OV.pill(T('phase lag φ') + ' = ' + deg(phi), tx1, ty0 - 4, c.text, 11, 'right');
    }
  }
  function atomBands(c, nc) {
    var bands = [], i;
    if (S.model === 'metal') {
      var wpe = Math.sqrt(Math.max(0, S.wp * S.wp - S.g * S.g));
      bands.push({ x0: nc.R.xr[0], x1: wpe, color: c.light ? 'rgba(90,100,120,0.13)' : 'rgba(170,180,200,0.09)' });
    }
    for (i = 0; i < nc.bands.length && S.model !== 'metal'; i++) bands.push({ x0: nc.bands[i][0], x1: nc.bands[i][1], color: c.light ? 'rgba(194,24,155,0.09)' : 'rgba(255,92,200,0.1)' });
    return bands;
  }
  function drawNK() {
    var c = OV.col(), C = LAY.C, nc = nCurve(), R = nc.R, i;
    var pn = [], pk = [];
    for (i = 0; i < nc.ws.length; i++) { pn.push([nc.ws[i], nc.ns[i]]); pk.push([nc.ws[i], nc.ks[i]]); }
    var ymax = Math.min(nc.nmax * 1.1 + 0.1, 8), ymin = Math.min(0, nc.nmin) - 0.1;
    var n = nAt(S.w), vl = [{ x: S.w, color: c.warn, dash: [1, 0], width: 2, label: 'ω = ' + fmt(S.w) }];
    if (S.model === 'metal') vl.push({ x: S.wp, color: c.muted, label: T('plasma edge ω_p'), row: 1 });
    var mks = [{ x: S.w, y: n.re, color: c.accent2 }, { x: S.w, y: n.im, color: c.pink }];
    for (i = 0; i < nc.peaks.length; i++) mks.push({ x: nc.peaks[i][0], y: nc.peaks[i][1], color: c.pink, r: 3, label: i === nc.peaks.length - 1 ? T('absorption') : '' });
    GR = OV.plot(C, {
      title: ttl(C, 'Refractive index n(ω) and extinction κ(ω)', 'n(ω) and κ(ω)'), xr: R.xr, yr: [ymin, ymax], logx: R.log, xlabel: T('ω (10¹⁵ s⁻¹)'), ylabel: 'n, κ',
      curves: [{ pts: pn, color: c.accent2, width: 2.4, label: 'n(ω)' }, { pts: pk, color: c.pink, width: 2, label: 'κ(ω)' }],
      hlines: [{ y: 1, color: c.muted, dash: [4, 4] }], vlines: vl, markers: mks, bands: atomBands(c, nc),
      legendAt: S.model === 'metal' ? [0.98, 0.3] : S.model === 'glass' ? [0.55, 0.02] : [0.98, 0.02]
    });
    specAxis(GR, 7);
    labelBands(GR, c, nc);
  }
  function labelBands(G, c, nc) {
    var i;
    for (i = 0; i < nc.bands.length && S.model !== 'metal'; i++) {
      var xm = nc.R.log ? G.X(Math.sqrt(Math.max(1e-6, nc.bands[i][0] * nc.bands[i][1]))) : G.X((nc.bands[i][0] + nc.bands[i][1]) / 2);
      if (xm > G.x0 + 10 && xm < G.x1 - 10) OV.text(T('anomalous'), xm, G.y1 - 16, c.pink, 10, 'center', 'middle', '700');
    }
    if (S.model === 'metal') { var xr = G.X(Math.min(S.wp, nc.R.xr[1]) * 0.5); OV.text(T('reflecting (ε < 0)'), xr, G.y0 + 44, c.muted, 10.5, 'center', 'middle', '700'); }
  }
  function drawResponse() {
    var c = OV.col(), B = LAY.B, nc = nCurve(), R = nc.R, i;
    var amps = [], phs = [], amax = 0, wlo = R.log ? R.xr[0] : R.xr[0] + 0.04 * (R.xr[1] - R.xr[0]);
    for (i = 0; i < nc.ws.length; i++) { var z = xhat(nc.ws[i]), a = O.cabs(z); amps.push(a); if (nc.ws[i] >= wlo) amax = Math.max(amax, a); }
    var pa = [], pp = [];
    for (i = 0; i < nc.ws.length; i++) { pa.push([nc.ws[i], Math.min(1.15, amps[i] / amax)]); pp.push([nc.ws[i], O.carg(xhat(nc.ws[i])) / Math.PI]); }
    var zc = xhat(S.w);
    GR2 = OV.plot(B, {
      title: T('Response of the bound charge: amplitude |x| and phase lag φ') + (S.model === 'glass' ? ' (' + T('UV resonance') + ')' : ''),
      xr: R.xr, yr: [0, 1.1], logx: R.log, xlabel: T('ω (10¹⁵ s⁻¹)'), ylabel: '|x| (norm.)', padR: 44,
      curves: [{ pts: pa, color: c.accent2, width: 2.2, fill: rgba(c.accent2, 0.12), label: '|x| (norm.)' }, { pts: pp, color: c.pink, width: 2, dash: [6, 3], label: T('φ (right axis)') }],
      vlines: [{ x: S.w, color: c.warn, dash: [1, 0], width: 2 }],
      markers: [{ x: S.w, y: Math.min(1.15, O.cabs(zc) / amax), color: c.accent2 }, { x: S.w, y: O.carg(zc) / Math.PI, color: c.pink }],
      yticks: [0, 0.5, 1], legendAt: [0.98, 0.5]
    });
    var labs = [[0, '0°'], [0.5, '90°'], [1, '180°']];
    for (i = 0; i < 3; i++) OV.text(labs[i][1], GR2.x1 + 6, GR2.Y(labs[i][0]), c.pink, 10.5, 'left');
    specAxis(GR2, 6);
  }
  function drawRT() {
    var c = OV.col(), D = LAY.D, nc = nCurve(), R = nc.R, i, pr = [], pt = [];
    for (i = 0; i < nc.ws.length; i++) { pr.push([nc.ws[i], nc.Rs[i]]); pt.push([nc.ws[i], nc.Ts[i]]); }
    var n = nAt(S.w), Rr = reflN(n);
    var GD = OV.plot(D, {
      title: ttl(D, 'Reflectance R and transmission T (slab d = 0.5 µm)', 'R and T (slab d = 0.5 µm)'), xr: R.xr, yr: [0, 1.05], logx: R.log, xlabel: T('ω (10¹⁵ s⁻¹)'), ylabel: 'R, T',
      curves: [{ pts: pr, color: c.orange, width: 2.2, label: T('R (normal incidence)') }, { pts: pt, color: c.accent2, width: 2, label: T('T (through d)') }],
      vlines: [{ x: S.w, color: c.warn, dash: [1, 0], width: 2 }], bands: atomBands(c, nc),
      markers: [{ x: S.w, y: Rr, color: c.orange }], yticks: [0, 0.5, 1], legendAt: [0.98, 0.45]
    });
    specAxis(GD, 6);
    GR2.rt = GD;
  }

  /* ---- view 3: layers ------------------------------------------------------- */
  function drawLayers() {
    var c = OV.col(), ctx = OV.ctx, A = LAY.A, L = layers(), D = S.lD, wt = TAU * S.lt, i, k;
    OV.card(A.x, A.y, A.w, A.h, T('Total wave = incoming wave + the waves re-radiated by every layer'));
    var xa = -1.5, xb = D + 2.5, x0 = A.x + 14, x1 = A.x + A.w - 14;
    function X(x) { return x0 + (x - xa) / (xb - xa) * (x1 - x0); }
    var top = A.y + 30, h = A.h - 38, h1 = h * 0.6, l1 = top + h1 / 2 + 4, l2y0 = top + h1 + 6, l2 = l2y0 + (A.y + A.h - 8 - l2y0) / 2;
    var amp1 = h1 * 0.33, amp2 = (A.y + A.h - 8 - l2y0) * 0.36;
    var wcol = lamColor(S.lr) || c.accent2;
    /* slab */
    ctx.fillStyle = c.glass; ctx.fillRect(X(0), top - 2, X(D) - X(0), A.y + A.h - 6 - top);
    OV.line(X(0), top - 2, X(0), A.y + A.h - 6, c.glassEdge, 1.2); OV.line(X(D), top - 2, X(D), A.y + A.h - 6, c.glassEdge, 1.2);
    OV.line(x0, l1, x1, l1, c.line2, 1); OV.line(x0, l2, x1, l2, c.line2, 1);
    OV.line(x0, l2y0 - 2, x1, l2y0 - 2, c.line, 1);
    /* lane 1: vacuum wave (faint) and total wave */
    var n = Math.round((x1 - x0) / 2), pv = [], pt = [];
    for (i = 0; i <= n; i++) {
      var x = xa + (xb - xa) * i / n, ph = TAU * x - wt, e = envAt(L, x);
      pv.push([X(x), l1 - amp1 * Math.cos(ph)]);
      pt.push([X(x), l1 - amp1 * (e[0] * Math.cos(ph) - e[1] * Math.sin(ph))]);
    }
    OV.poly(pv, rgba(c.muted, 0.7), 1.4, [5, 4]);
    OV.poly(pt, wcol, 2.6);
    /* the drawn layers with bobbing charges: displacement ∝ Re(χ̂ E e^{i(k₀x − ωt)}) */
    var chiHat = O.cscale(L.chi, 1 / (O.cabs(L.chi) || 1));
    for (k = 0; k < L.Kv; k++) {
      var xk = (k + 0.5) * D / L.Kv, ek = envAt(L, xk), sel = k === S.lsel;
      var pz = O.cmul(chiHat, O.cmul(O.C(ek[0], ek[1]), O.cexpi(TAU * xk - wt)));
      var dy = 9 * pz.re, px = X(xk);
      OV.line(px, top + 2, px, l1 + amp1 + 10, sel ? rgba(c.pink, 0.8) : rgba(c.glassEdge, 0.45), sel ? 2 : 1);
      for (i = 0; i < 4; i++) {
        var yy = top + 14 + i * (h1 - 40) / 3;
        OV.dot(px, yy - dy, sel ? 4 : 3.2, sel ? c.pink : c.accent, c.bg);
      }
    }
    OV.pill(T('slab') + '  n_eff = ' + f3(L.nEff), X(D / 2), top + 8, c.text, 11, 'center', 0.6);
    /* delay marker at the exit: crest of the vacuum wave vs crest of the total wave */
    var lagLam = L.N * O.carg(L.step) / TAU;              /* in vacuum wavelengths */
    var xr = D + 1.2, xv = Math.floor(xr - wt / TAU) + wt / TAU;   /* a vacuum crest: 2π x − ωt = 2πm */
    if (xv < D + 0.4) xv += 1;
    var fr = lagLam - Math.floor(lagLam), xt = lagLam >= 0 ? xv - fr : xv + (1 - fr);   /* nearest total crest behind (n>1) / ahead (n<1) */
    if (lagLam >= 0 && fr > 0.92) xt = xv + (1 - fr);
    if (xv < xb - 0.1 && xt < xb - 0.1 && Math.abs(lagLam) > 0.01 && L.ampOut > 0.08) {
      var yc = l1 - amp1 - 10, behind = xt < xv;
      OV.line(X(xv), yc - 4, X(xv), l1 - amp1, rgba(c.muted, 0.9), 1);
      OV.line(X(xt), yc - 4, X(xt), l1 - amp1 * L.ampOut, wcol, 1.4);
      OV.arrow(X(xv), yc, X(xt), yc, c.text, 1.4, 7);
      OV.text((behind ? T('delay') : T('ahead')) + ' ' + f2(Math.abs(xt - xv)) + ' λ', (X(xv) + X(xt)) / 2, yc - 9, c.text, 10.5, 'center', 'middle', '700');
    }
    var lx = x0 + 4;
    lx += OV.pill(T('vacuum wave'), lx, l1 + amp1 + 4, c.muted, 10.5, 'left', 0.7) + 6;
    OV.pill(T('total wave'), lx, l1 + amp1 + 4, wcol, 10.5, 'left', 0.7);
    /* lane 2: the highlighted layer, its driving field and its re-radiated wave */
    var xs = (S.lsel + 0.5) * D / L.Kv, es = envAt(L, xs), Es = O.C(es[0], es[1]);
    var rad = O.cmul(O.C(0, 1), O.cmul(L.aVis, Es)), G = 0.75 / (O.cabs(L.aVis) || 1);
    var pd = [], pr = [];
    for (i = 0; i <= n; i++) {
      var x2 = xa + (xb - xa) * i / n; if (x2 < xs) continue;
      var e2c = O.cexpi(TAU * x2 - wt);
      var drv = O.cmul(Es, e2c), rr = O.cmul(rad, e2c);
      pd.push([X(x2), l2 - amp2 * drv.re]); pr.push([X(x2), l2 - amp2 * G * rr.re]);
    }
    OV.poly(pd, rgba(c.text, 0.45), 1.4, [5, 4]);
    OV.poly(pr, c.pink, 2.4);
    var dphi = O.carg(O.cdiv(rad, Es)) * 180 / Math.PI;
    var lab = T('re-radiated') + ' (×' + (G >= 3 ? Math.round(G) : G.toFixed(1)) + ') ' + (dphi >= 0 ? T('lags') : T('leads')) + ' ' + T('by') + ' ' + Math.round(Math.abs(dphi)) + '°';
    OV.text(T('One layer: driving field and its re-radiated wave'), x0 + 2, l2y0 + 9, c.muted, 11, 'left', 'middle', '700');
    var px2 = X(xs);
    OV.dot(px2, l2, 4, c.pink, c.bg);
    var lx2 = Math.min(x1 - 330, px2 + 10);
    lx2 = Math.max(x0 + 4, lx2);
    lx2 += OV.pill(T('field at this layer'), lx2, A.y + A.h - 14, c.muted, 10.5, 'left', 0.7) + 6;
    OV.pill(lab, lx2, A.y + A.h - 14, c.pink, 10.5, 'left', 0.7);
  }
  function drawLagPlot() {
    var c = OV.col(), B = LAY.B, L = layers(), D = S.lD, xa = -1.5, xb = D + 2.5, i;
    var argS = O.carg(L.step), magS = O.cabs(L.step), pl = [], pa = [], M = 300, ymax = 1.1, ymin = 0;
    for (i = 0; i <= M; i++) {
      var x = xa + (xb - xa) * i / M, j = clamp(x / L.d, 0, L.N);
      var lag = j * argS / TAU, a = Math.pow(magS, j);
      pl.push([x, lag]); pa.push([x, a]);
      ymax = Math.max(ymax, lag + 0.1); ymin = Math.min(ymin, lag - 0.1);
    }
    OV.plot(B, {
      title: T('Accumulated phase lag and amplitude along x'), xr: [xa, xb], yr: [ymin, ymax], xlabel: 'x (λ)', ylabel: '',
      curves: [{ pts: pl, color: c.accent2, width: 2.4, label: T('phase lag (λ)') }, { pts: pa, color: c.good, width: 2, dash: [6, 3], label: T('amplitude |E|') }],
      vlines: [{ x: 0, color: c.glassEdge, dash: [2, 3] }, { x: D, color: c.glassEdge, dash: [2, 3] }],
      bands: [{ x0: 0, x1: D, color: c.glass }], legendAt: [0.02, 0.05], legendLeft: true, padL: 36
    });
  }
  function drawPhasor() {
    var c = OV.col(), ctx = OV.ctx, C = LAY.C, L = layers(), i, k;
    OV.card(C.x, C.y, C.w, C.h, T('Phasor of the field, layer by layer'));
    var cx = C.x + C.w / 2, cy = C.y + 26 + (C.h - 50) / 2, R0 = Math.min(C.w - 40, C.h - 70) / 2.7;
    function P(z) { return [cx + R0 * z[0], cy - R0 * z[1]]; }
    ctx.beginPath(); ctx.arc(cx, cy, R0, 0, TAU); ctx.strokeStyle = c.grid; ctx.lineWidth = 1.2; ctx.stroke();
    OV.line(cx - R0 * 1.3, cy, cx + R0 * 1.3, cy, c.line2, 1); OV.line(cx, cy - R0 * 1.3, cx, cy + R0 * 1.3, c.line2, 1);
    OV.text('Re', cx + R0 * 1.3 + 2, cy - 8, c.muted, 10, 'right'); OV.text('Im', cx + 6, cy - R0 * 1.3 + 4, c.muted, 10, 'left');
    var pts = [], st = Math.max(1, Math.round(L.N / 300));
    for (i = 0; i <= L.N; i += st) pts.push(P([L.er[i], L.ei[i]]));
    pts.push(P([L.er[L.N], L.ei[L.N]]));
    var wcol = lamColor(S.lr) || c.accent2;
    OV.poly(pts, rgba(wcol, 0.85), 2.2);
    /* start and end vectors */
    OV.arrow(cx, cy, cx + R0, cy, c.muted, 2, 10);
    var pe = P([L.er[L.N], L.ei[L.N]]);
    OV.arrow(cx, cy, pe[0], pe[1], wcol, 2.6, 10);
    /* each drawn layer adds iα·E: a small step at right angles to E */
    for (k = 0; k < L.Kv; k++) {
      var j = Math.round((k + 0.5) * L.N / L.Kv), Ej = O.C(L.er[j], L.ei[j]), dE = O.cmul(O.C(0, 1), O.cmul(L.aVis, Ej));
      var dl = O.cabs(dE) / Math.max(O.cabs(Ej), 1e-9), cap = dl > 0.35 ? 0.35 / dl : 1;     /* long steps drawn shortened (direction exact) */
      var p0 = P([Ej.re, Ej.im]), p1 = P([Ej.re + cap * dE.re, Ej.im + cap * dE.im]), sel = k === S.lsel;
      OV.arrow(p0[0], p0[1], p1[0], p1[1], sel ? c.pink : rgba(c.pink, 0.55), sel ? 2.4 : 1.4, sel ? 8 : 6);
      if (sel) OV.dot(p0[0], p0[1], 3, c.pink);
    }
    var tot = L.N * O.carg(L.step);
    if (Math.abs(tot) > 0.05) {
      var a0 = 0, a1 = -tot;                        /* canvas angles (y down) */
      ctx.beginPath(); ctx.arc(cx, cy, R0 * 0.28, Math.min(a0, a1), Math.max(a0, a1)); ctx.strokeStyle = c.text; ctx.lineWidth = 1.3; ctx.stroke();
    }
    OV.text(T('vacuum'), cx + R0 + 6, cy + 12, c.muted, 10.5, 'left', 'middle', '600');
    OV.text(T('after the slab'), pe[0] + (pe[0] >= cx ? 8 : -8), pe[1] + (pe[1] >= cy ? 10 : -10), wcol, 10.5, pe[0] >= cx ? 'left' : 'right', 'middle', '700');
    OV.text(T('each layer adds iα·E (⊥ to E)'), C.x + 12, C.y + C.h - 14, c.pink, 11, 'left', 'middle', '600');
    OV.text('Δφ = ' + Math.round(tot * 180 / Math.PI) + '°', C.x + C.w - 12, C.y + C.h - 14, c.text, 11, 'right', 'middle', '700');
  }
  function drawLayerN() {
    var c = OV.col(), D = LAY.D, L = layers(), i;
    var pn = [], pd = [], pk = [], ymin = 0.4, ymax = 1.6, mks = [];
    for (i = 0; i <= 400; i++) {
      var r = 0.01 + 2.49 * i / 400, chi = chiL(r, S.ls, S.lg), nl = O.csqrt(O.C(1 + chi.re, chi.im));
      pn.push([r, nl.re]); pd.push([r, 1 + chi.re / 2]); pk.push([r, nl.im]);
      ymin = Math.min(ymin, nl.re, 1 + chi.re / 2); ymax = Math.max(ymax, nl.re, 1 + chi.re / 2, nl.im);
    }
    for (i = 1; i <= 24; i++) {
      var rr = i * 2.5 / 25, sol = layerSolve(rr, S.ls, S.lg, S.lD, 2400);
      mks.push({ x: rr, y: sol.nEff, color: rgba(c.warn, 0.75), r: 2.6 });
    }
    mks.push({ x: S.lr, y: L.nEff, color: c.warn, r: 5.5 });
    ymin = Math.max(-1, ymin - 0.1); ymax = Math.min(4, ymax + 0.1);
    GR = OV.plot(D, {
      title: T('Lorentz n(ω) and the layer model'), xr: [0, 2.5], yr: [ymin, ymax], xlabel: T('ω / ω₀'), ylabel: 'n',
      curves: [{ pts: pn, color: c.accent2, width: 2.4, label: T('n = Re √(1+χ)') }, { pts: pd, color: c.muted, width: 1.4, dash: [5, 4], label: T('1 + Re χ/2 (dilute)') },
        { pts: pk, color: c.pink, width: 1.4, label: T('κ = Im √(1+χ)') }, { pts: [[-1, -9], [-1, -9]], color: c.warn, width: 3, label: T('layer model n_eff') }],
      hlines: [{ y: 1, color: c.muted, dash: [3, 4] }], vlines: [{ x: S.lr, color: c.warn, dash: [1, 0], width: 1.6 }],
      markers: mks, legendAt: [0.98, 0.98]
    });
  }

  /* ---- view 4: SHG ------------------------------------------------------------ */
  function shgColors(c) { return { w: c.light ? '#c0262d' : '#ff4b4b', w2: c.light ? '#14a046' : O.lambdaCss(532) }; }
  function drawShgTraces() {
    var c = OV.col(), A = LAY.A, cc = shgColors(c), ch = S.chi2, sh = S.st, i;
    OV.card(A.x, A.y, A.w, A.h, T('Driving field E(t) and polarisation P(t) = χ₁E + χ₂E²'));
    var iw = Math.min(A.h - 30, A.w * 0.3), mainR = { x: A.x + 4, y: A.y + 22, w: A.w - iw - 16, h: A.h - 24 };
    var pE = [], pP = [], p2 = [], M = 400;
    for (i = 0; i <= M; i++) {
      var tau = 2 * i / M, E = Math.cos(TAU * (tau - sh));
      pE.push([tau, E]); pP.push([tau, E + ch * E * E]); p2.push([tau, 0.5 * ch * Math.cos(2 * TAU * (tau - sh))]);
    }
    var G = OV.plot(mainR, {
      noCard: true, xr: [0, 2], yr: [-1.25, 1.25 + ch * 1.1], xlabel: T('time (periods of ω)'), ylabel: '',
      curves: [{ pts: pE, color: cc.w, width: 2, label: 'E = E₀ cos ωt' }, { pts: pP, color: c.accent2, width: 2.6, label: 'P/ε₀' },
        { pts: p2, color: cc.w2, width: 1.8, dash: [6, 3], label: T('P₂ (2ω)') }],
      hlines: [{ y: 0.5 * ch, color: c.muted, dash: [3, 3] }], vlines: [{ x: 1, color: rgba(c.text, 0.5), dash: [2, 3] }],
      legendAt: [0.99, 0.02], padL: 34
    });
    OV.text(T('P₀ (rectification)'), G.x0 + 6, G.Y(0.5 * ch) - 8, c.muted, 10.5, 'left', 'middle', '600');
    var Ec = Math.cos(TAU * (1 - sh));
    OV.dot(G.X(1), G.Y(Ec), 4, cc.w, c.bg); OV.dot(G.X(1), G.Y(Ec + ch * Ec * Ec), 4, c.accent2, c.bg);
    /* inset: the nonlinear response curve P(E) */
    var ir = { x: A.x + A.w - iw - 8, y: A.y + 24, w: iw, h: A.h - 30 };
    var GI = OV.plot(ir, {
      noCard: true, xr: [-1.2, 1.2], yr: [-1.25, 1.25 + ch * 1.2], xlabel: 'E', ylabel: '', padL: 30, xticks: [-1, 0, 1], yticks: [-1, 0, 1],
      curves: [{ fn: function (e) { return e; }, color: c.muted, width: 1.2, dash: [4, 4] }, { fn: function (e) { return e + ch * e * e; }, color: c.accent2, width: 2.4 }],
      markers: [{ x: Ec, y: Ec + ch * Ec * Ec, color: c.accent2, r: 5 }]
    });
    OV.text('P(E)', GI.x0 + 6, GI.y0 + 8, c.accent2, 11, 'left', 'middle', '700');
    OV.text(T('linear'), GI.X(-1.05), GI.Y(-1.05) - 12, c.muted, 10, 'left');
  }
  function drawCrystal() {
    var c = OV.col(), ctx = OV.ctx, B = LAY.B, cc = shgColors(c), dk = shgDk(), i;
    OV.card(B.x, B.y, B.w, B.h, T('Inside the crystal: fundamental ω and second harmonic 2ω'));
    var x0 = B.x + 14, x1 = B.x + B.w - 14, top = B.y + 28, bot = B.y + B.h - 24;
    function X(z) { return x0 + z / LMAX * (x1 - x0); }
    var hl = (bot - top) / 2, y1 = top + hl / 2, y2 = top + hl * 1.5, a1 = hl * 0.3, a2 = hl * 0.38;
    /* crystal + domains */
    var xL = X(S.L);
    ctx.fillStyle = c.glass; ctx.fillRect(x0, top - 2, xL - x0, bot - top + 4);
    if (S.pm === 'qpm' && dk > 0) {
      var lc = Math.PI / dk, q;
      for (q = 0; q * lc < S.L; q++) {
        var za = q * lc, zb = Math.min(S.L, (q + 1) * lc);
        if (q % 2) { ctx.fillStyle = c.light ? 'rgba(40,90,170,0.12)' : 'rgba(160,200,255,0.1)'; ctx.fillRect(X(za), top - 2, X(zb) - X(za), bot - top + 4); }
        if (X(zb) - X(za) > 14) OV.text(q % 2 ? '↓' : '↑', (X(za) + X(zb)) / 2, bot - 2, c.glassEdge, 11, 'center', 'middle', '700');
      }
    }
    OV.line(xL, top - 2, xL, bot + 2, c.glassEdge, 1.6);
    OV.line(x0, y1, x1, y1, c.line2, 1); OV.line(x0, y2, x1, y2, c.line2, 1);
    /* waves (display wave numbers: 12 periods of ω across the window) */
    var k1 = TAU * 12 / LMAX, k2 = 2 * k1 + dk, wt = TAU * S.st * 1.2, n = Math.round((x1 - x0) / 2), p1 = [], p2 = [], pe = [], pe2 = [], amax = 1e-9;
    var zs = [], Az = [];
    for (i = 0; i <= n; i++) {
      var z = LMAX * i / n, e = e2(Math.min(z, S.L), dk, S.pm), A2 = O.C(e.re, -e.im);   /* A₂ = conj(∫ d e^{iΔk z}) */
      zs.push(z); Az.push(A2); amax = Math.max(amax, O.cabs(A2));
    }
    for (i = 0; i <= n; i++) {
      var zz = zs[i], f = O.cmul(Az[i], O.cexpi(k2 * zz - 2 * wt)), m = O.cabs(Az[i]) / amax;
      p1.push([X(zz), y1 - a1 * Math.cos(k1 * zz - wt)]);
      p2.push([X(zz), y2 - a2 * f.re / amax]); pe.push([X(zz), y2 - a2 * m]); pe2.push([X(zz), y2 + a2 * m]);
    }
    OV.poly(p1, cc.w, 2);
    OV.poly(pe, rgba(cc.w2, 0.6), 1.2, [4, 3]); OV.poly(pe2, rgba(cc.w2, 0.6), 1.2, [4, 3]);
    OV.poly(p2, cc.w2, 2.2);
    OV.pill('ω  (1064 nm, IR)', x0 + 4, top + 8, cc.w, 10.5, 'left', 0.7);
    OV.pill('2ω  (532 nm)', x0 + 4, top + hl + 6, cc.w2, 10.5, 'left', 0.7);
    OV.text('L = ' + fmt(S.L) + ' µm', xL + 5, top + 6, c.glassEdge, 11, 'left', 'middle', '700');
    var note = T('carrier wavelengths not to scale') + ' · ' + T('amplitude auto-scaled');
    if (S.pm === 'qpm') note = T('domains: χ₂ flips sign every l_c') + ' · ' + note;
    OV.text(note, x1, bot + 13, c.muted, 10.5, 'right');
  }
  function drawIL() {
    var c = OV.col(), C = LAY.C, dk = S.dk, i, ymax;
    var lc = Math.PI / dk;
    if (S.pm === 'pm') ymax = LMAX * LMAX * 1.05;
    else if (S.pm === 'qpm') ymax = 4 / (Math.PI * Math.PI) * LMAX * LMAX * 1.25;
    else ymax = 4 / (dk * dk) * 1.35;
    var cur = [];
    function act(m) { return S.pm === m; }
    cur.push({ fn: function (L) { return L * L; }, color: act('pm') ? c.good : rgba(c.good, 0.6), width: act('pm') ? 2.6 : 1.4, dash: act('pm') ? null : [5, 4], label: T('perfect: ∝ L²'), n: 200 });
    cur.push({ fn: function (L) { return I2(L, dk, 'qpm'); }, color: act('qpm') ? c.pink : rgba(c.pink, 0.6), width: act('qpm') ? 2.6 : 1.4, dash: act('qpm') ? null : [5, 4], label: T('quasi (poled)'), n: 320 });
    cur.push({ fn: function (L) { return I2(L, dk, 'nopm'); }, color: act('nopm') ? c.accent2 : rgba(c.accent2, 0.6), width: act('nopm') ? 2.6 : 1.4, label: T('Δk ≠ 0: ∝ L² sinc²(ΔkL/2)'), n: 320 });
    var vl = [{ x: S.L, color: c.warn, dash: [1, 0], width: 2, label: 'L' }];
    if (S.pm !== 'pm') for (i = 1; i * lc < LMAX && i < 30; i++) vl.push({ x: i * lc, color: rgba(c.muted, 0.6), dash: [2, 4], width: 1, label: i === 1 ? 'l_c' : '', row: 1 });
    var Iv = I2(S.L, shgDk(), S.pm);
    GR = OV.plot(C, {
      title: T('Second-harmonic intensity I_2ω(L)'), xr: [0, LMAX], yr: [0, ymax], xlabel: T('L (µm)'), ylabel: T('I_2ω (arb.)'),
      curves: cur, vlines: vl, markers: [{ x: S.L, y: Iv, color: c.warn, r: 5 }], legendAt: [0.02, 0.02], legendLeft: true,
      yfmt: function (v) { return v === 0 ? '0' : v >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10); }
    });
  }
  function drawShgPhasor() {
    var c = OV.col(), ctx = OV.ctx, D = LAY.D, dk = shgDk(), i, M = 360;
    OV.card(D.x, D.y, D.w, D.h, ttl(D, 'Phasor sum of the 2ω contributions along the crystal', 'Phasor sum of the 2ω contributions'));
    var pts = [], xmin = 0, xmax = 0, ymin = 0, ymax = 0;
    for (i = 0; i <= M; i++) {
      var e = e2(S.L * i / M, dk, S.pm); pts.push([e.re, e.im]);
      xmin = Math.min(xmin, e.re); xmax = Math.max(xmax, e.re); ymin = Math.min(ymin, e.im); ymax = Math.max(ymax, e.im);
    }
    var ax0 = D.x + 18, ax1 = D.x + D.w - 18, ay0 = D.y + 30, ay1 = D.y + D.h - 26;
    var span = Math.max(xmax - xmin, ymax - ymin, 1e-6), sc = Math.min((ax1 - ax0) / span, (ay1 - ay0) / span) * 0.9;
    var mx = (xmin + xmax) / 2, my = (ymin + ymax) / 2, cx = (ax0 + ax1) / 2, cy = (ay0 + ay1) / 2;
    function P(z) { return [cx + (z[0] - mx) * sc, cy - (z[1] - my) * sc]; }
    var pp = [];
    for (i = 0; i <= M; i++) pp.push(P(pts[i]));
    var col = S.pm === 'pm' ? c.good : S.pm === 'qpm' ? c.pink : c.accent2;
    OV.poly(pp, col, 2);
    /* small arrowheads along the chain */
    for (i = 18; i <= M; i += 24) {
      var a = pp[i - 2], b = pp[i];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.5) OV.arrow(a[0], a[1], b[0], b[1], col, 1.5, 7);
    }
    var o = P([0, 0]), e = pp[M];
    OV.arrow(o[0], o[1], e[0], e[1], shgColors(c).w2, 2.6, 10);
    OV.dot(o[0], o[1], 3.5, c.text);
    OV.text(T('result ∝ E_2ω'), D.x + D.w - 12, D.y + D.h - 13, shgColors(c).w2, 11, 'right', 'middle', '700');
    OV.text('|E_2ω| ∝ ' + f2(Math.sqrt(I2(S.L, dk, S.pm))), D.x + 12, D.y + D.h - 13, c.text, 11, 'left', 'middle', '600');
  }

  /* ======================================================================== */
  /* ---- main render ------------------------------------------------------------ */
  function render() {
    if (state.mode !== 'dispersion') return;
    formulaStats();
    OV.begin(); layout();
    if (S.view === 'packet') { drawPacket(); drawXT(); drawOmegaK(); drawSpeeds(); }
    else if (S.view === 'atom') { drawAtom(); drawResponse(); drawNK(); drawRT(); }
    else if (S.view === 'layers') { drawLayers(); drawLagPlot(); drawPhasor(); drawLayerN(); }
    else { drawShgTraces(); drawCrystal(); drawIL(); drawShgPhasor(); }
    readout();
  }
  function formulaStats() {
    if (S.view === 'packet') {
      setFormula('v_ph = ω/k = c/n &nbsp;·&nbsp; <b>v_gr = dω/dk = v_ph − λ dv_ph/dλ</b> &nbsp;·&nbsp; ' + REL_FORMULA[S.rel]);
      setStats(T('drag the ω(k) graph to change k₀'));
    } else if (S.view === 'atom') {
      setFormula('m(ẍ + γẋ + ω₀²x) = qE &nbsp;·&nbsp; <b>ε(ω) = n² = 1 + Σ ω_p² f_j / (ω₀ⱼ² − ω² − iγⱼω)</b>');
      setStats(T('drag on the graphs to tune ω'));
    } else if (S.view === 'layers') {
      setFormula('<b>E_{j+1} = E_j (1 + iα)</b>, α = (k₀d/2)·χ(ω) &nbsp;⇒&nbsp; E ∝ e^{i n k₀ x}, n ≈ 1 + χ/2');
      setStats(T('drag on the n(ω) graph to tune ω · click a layer'));
    } else {
      setFormula('P = ε₀(χ₁E + χ₂E² + …) &nbsp;·&nbsp; <b>I_2ω(L) ∝ L² sinc²(ΔkL/2)</b> &nbsp;·&nbsp; Δk = k(2ω) − 2k(ω), l_c = π/Δk');
      setStats(T('drag on the I(L) graph or the crystal to change L'));
    }
  }

  /* ---- readout + explanation ------------------------------------------------- */
  function readout() {
    if (!ctl.dsReadout) return;
    var rows = [], ex = '';
    if (S.view === 'packet') {
      var P = packet();
      rows.push(['k₀ , ω₀', fmt(P.k0) + ' , ' + f3(P.w0)]);
      rows.push(['v_ph = ω/k', f3(P.vp), true]);
      rows.push(['v_gr = dω/dk', f3(P.vg), true]);
      rows.push(['v_gr / v_ph', f3(P.vg / P.vp)]);
      if (S.rel === 'plasma') rows.push(['v_ph · v_gr', f3(P.vp * P.vg) + ' c²']);
      if (!S.beats) {
        var st = packetStats(P, S.t, 700);
        rows.push(['d²ω/dk²', f3(P.gvd)]);
        rows.push([T('width σ(t)'), f2(st.width) + (P.cut ? '' : ' (' + T('theory') + ' ' + f2(widthTheory(P, S.t)) + ')')]);
        rows.push([T('peak position'), f2(st.peak)]);
        rows.push([T('expected x₀ + v_gr t'), f2(P.X0 + P.vg * S.t)]);
      }
      ex = explainPacket(P);
    } else if (S.view === 'atom') {
      var n = nAt(S.w), eps = O.cmul(n, n), z = xhat(S.w), lam = LAMW / S.w, a = 6.671 * n.im * S.w;
      rows.push(['ω', fmt(S.w) + ' ·10¹⁵ s⁻¹']);
      rows.push([T('λ in vacuum'), lam > 1e4 ? fmt(lam / 1000) + ' µm' : Math.round(lam) + ' nm']);
      rows.push(['n', f3(n.re), true]);
      rows.push(['κ', f3(n.im), true]);
      rows.push(['ε = ε′ + iε″', f3(eps.re) + ' + ' + f3(eps.im) + 'i']);
      rows.push([T('phase lag φ of x'), deg(O.carg(z))]);
      rows.push(['R (⊥)', (100 * reflN(n)).toFixed(1) + ' %']);
      rows.push([T('decay length 1/a'), a > 1e-6 ? (1000 / a > 1e5 ? '> 0.1 mm' : a < 1 ? f2(1 / a) + ' µm' : Math.round(1000 / a) + ' nm') : '∞']);
      ex = explainAtom(n);
    } else if (S.view === 'layers') {
      var L = layers();
      rows.push(['ω/ω₀ , λ', fmt(S.lr) + ' , ' + Math.round(300 / S.lr) + ' nm']);
      rows.push(['χ(ω)', f3(L.chi.re) + ' + ' + f3(L.chi.im) + 'i']);
      rows.push([T('sublayers N'), String(L.N)]);
      rows.push([T('α per sublayer'), L.alpha.re.toExponential(2) + ' + ' + L.alpha.im.toExponential(2) + 'i']);
      rows.push([T('n_eff (layer model)'), (L.nEff).toFixed(4), true]);
      rows.push(['1 + Re χ/2', (L.nDil).toFixed(4)]);
      rows.push([T('n Lorentz √(1+χ)'), (L.nLor.re).toFixed(4), true]);
      rows.push([T('delay after slab'), f3((L.nEff - 1) * S.lD) + ' λ']);
      rows.push([T('transmitted |E|²'), (100 * L.ampOut * L.ampOut).toFixed(1) + ' %']);
      ex = explainLayers(L);
    } else {
      var dk = shgDk(), lc = dk > 0 ? Math.PI / dk : Infinity;
      rows.push(['Δk', dk > 0 ? fmt(dk) + ' µm⁻¹' : '0 ' + T('(phase-matched)')]);
      rows.push([T('coherence length l_c'), isFinite(lc) ? f2(lc) + ' µm' : T('infinite'), true]);
      rows.push([T('Δn at 1064 nm'), (dk * 1.064 / (4 * Math.PI)).toExponential(2)]);
      if (S.pm === 'qpm') rows.push([T('poling period Λ'), f2(2 * lc) + ' µm']);
      rows.push(['L', fmt(S.L) + ' µm']);
      rows.push([T('I_2ω relative to perfect PM'), (100 * I2(S.L, dk, S.pm) / Math.max(1e-12, S.L * S.L)).toFixed(1) + ' %', true]);
      ex = explainShg();
    }
    ctl.dsReadout.innerHTML = OV.roGrid(rows) + '<div class="explain">' + ex + '</div>';
  }
  function explainPacket(P) {
    if (S.beats) return T('<b>Beats.</b> Two waves with slightly different k and ω: the carrier moves at ω̄/k̄, the beat envelope at Δω/Δk, which becomes dω/dk as Δk → 0.');
    var s;
    if (S.rel === 'vac') return T('<b>No dispersion.</b> All components share v = c, so crests and envelope move together and the shape is preserved. On the ω(k) graph the secant (v_ph) and the tangent (v_gr) coincide.');
    if (P.vg < P.vp) {
      s = T('<b>v_gr < v_ph.</b> The red crest is faster than the envelope: crests are born at the back of the group, run through it and vanish at the front. On the ω(k) graph the tangent (v_gr) is flatter than the secant (v_ph).');
      if (S.rel === 'plasma') s += ' ' + T('Here v_ph > c, yet nothing outruns light: energy and information travel with the envelope, and v_ph·v_gr = c².');
      if (S.rel === 'water') s += ' ' + T('Deep water: v_gr is exactly half of v_ph.');
    } else {
      s = T('<b>v_gr > v_ph.</b> The envelope overtakes its own crests: crests appear at the front and slide backwards through the group. The tangent on the ω(k) graph is steeper than the secant.');
      if (S.rel === 'schr') s += ' ' + T('For a matter wave v_gr = 2v_ph = p/m is the particle velocity; the phase velocity has no direct physical meaning.');
      if (S.rel === 'anomal') s += ' ' + T('In optics this happens inside an absorption band (anomalous dispersion), where the packet is strongly damped; v_gr can then even exceed c without violating causality.');
    }
    if (Math.abs(P.gvd) > 1e-3) s += ' ' + T('Because d²ω/dk² ≠ 0 the packet spreads: σ(t) = √(σ₀² + (σ_k ω″ t)²) (group velocity dispersion).');
    return s;
  }
  function explainAtom(n) {
    if (S.model === 'metal') return S.w < S.wp ? T('<b>Below the plasma frequency.</b> Free electrons (no spring, ω₀ = 0) move 180° out of phase and over-screen the field: ε = 1 − ω_p²/ω² < 0, so n is almost purely imaginary. The wave cannot propagate and is reflected: metals shine.')
      : T('<b>Above the plasma frequency.</b> ε > 0 and n = √(1 − ω_p²/ω²) < 1 is real: the metal turns transparent. Alkali metals show this UV transparency.');
    var w0 = S.w0;
    if (S.model === 'glass' && S.w > 0.6 && S.w < w0 - 2 * S.g) return T('<b>Transparent window.</b> Between the IR lattice resonance and the UV electronic resonance glass absorbs almost nothing. The UV resonance makes n > 1 and rising with frequency, so blue is refracted more than red.');
    if (Math.abs(S.w - w0) < Math.max(0.6 * S.g, 0.03 * w0)) return T('<b>At resonance.</b> The phase lag is 90°: velocity and force are in phase, the field does maximal work on the charge and the energy is absorbed (κ peaks). Across the line width γ, n falls with ω: anomalous dispersion.');
    if (S.w < w0) return T('<b>Below resonance (ω < ω₀).</b> The spring dominates: the charge follows the field almost in phase. The induced dipoles re-radiate a wave that lags the incoming one, so the light slows down: n > 1, and n grows with ω (normal dispersion).');
    return T('<b>Above resonance (ω > ω₀).</b> Inertia dominates: the charge moves against the force (φ → 180°), the polarisation weakens the field and n < 1. The phase velocity exceeds c; signals still travel slower (v_gr < c).');
  }
  function explainLayers(L) {
    var s;
    if (Math.abs(S.lr - 1) < Math.max(1.5 * S.lg, 0.04) || L.ampOut < 0.5) s = T('<b>Near resonance.</b> The charges lag the field by almost 90°, so their re-radiated waves are almost opposite to E: they cancel the incoming wave. The phasor spirals inwards and the light is absorbed within the slab.');
    else if (S.lr < 1) s = T('<b>Below resonance.</b> The charges move in phase with the field, and a sheet of oscillating charges radiates a wave that lags its own motion by 90°. Each layer therefore adds a small vector iα·E at right angles to E: the phasor turns, the total wave falls behind. The accumulated phase per length is (n − 1)k₀, here n_eff =') + ' ' + L.nEff.toFixed(4) + '.';
    else s = T('<b>Above resonance.</b> The charges move opposite to the field, so the re-radiated waves lead by 90°: the phasor turns the other way, the crests inside run AHEAD of the vacuum wave and n < 1. No paradox: this steady-state pattern carries no signal; a pulse travels at v_gr < c.');
    if (O.cabs(L.chi) > 0.35) s += ' ' + T('Dense medium: the forward-only layer model gives 1 + χ/2, while the full Lorentz result is √(1 + χ) (it includes backward and multiply scattered waves).');
    return s;
  }
  function explainShg() {
    var s = S.pm === 'pm' ? T('<b>Phase-matched.</b> Δk = 0: every slice of the crystal adds its 2ω wave in phase with what is already there. The phasors form a straight line, E_2ω ∝ L and I_2ω ∝ L², until the fundamental is depleted.')
      : S.pm === 'qpm' ? T('<b>Quasi-phase-matching.</b> The sign of χ₂ is flipped every coherence length, exactly when the contributions would start to cancel. The phasor walks in half circles that all bend the same way, so I_2ω grows (stepwise) like (2/π)²·L².')
      : T('<b>Not phase-matched.</b> The polarisation wave P₂ ∝ e^{i·2k(ω)z} and the free 2ω wave ∝ e^{ik(2ω)z} drift apart by Δk·z. The contributions are phasors turning with Δk·z: they go round in a circle, so I_2ω only oscillates with period 2l_c and never exceeds (2/Δk)².');
    return s + ' ' + T('The polarisation contains a constant part P₀ (optical rectification) and a part P₂ at 2ω: the distorted sine. Increase χ₂E₀ to see the asymmetry grow.');
  }

  /* ---- pointer --------------------------------------------------------------- */
  var drag = null;
  function setW(v) { S.w = clamp(Math.round(v * 100) / 100, 0.05, 60); syncSlider(ctl.dsW, S.w); render(); }
  var pointer = {
    down: function (x, y) {
      if (!LAY) return false;
      if (S.view === 'packet' && inRect(LAY.C, x, y) && GR) { drag = 'k0'; pointer.move(x, y); return true; }
      if (S.view === 'atom' && (inRect(LAY.C, x, y) || inRect(LAY.B, x, y) || inRect(LAY.D, x, y))) { drag = inRect(LAY.C, x, y) ? 'wC' : inRect(LAY.B, x, y) ? 'wB' : 'wD'; pointer.move(x, y); return true; }
      if (S.view === 'layers') {
        if (inRect(LAY.D, x, y)) { drag = 'lr'; pointer.move(x, y); return true; }
        if (inRect(LAY.A, x, y)) {
          var D = S.lD, xa = -1.5, xb = D + 2.5, xw = xa + (x - LAY.A.x - 14) / (LAY.A.w - 28) * (xb - xa);
          if (xw > 0 && xw < D) { S.lsel = clamp(Math.floor(xw / D * 10), 0, 9); syncSlider(ctl.dsSel, S.lsel + 1); render(); }
          return false;
        }
      }
      if (S.view === 'shg' && (inRect(LAY.C, x, y) || inRect(LAY.B, x, y))) { drag = inRect(LAY.C, x, y) ? 'LC' : 'LB'; pointer.move(x, y); return true; }
      return false;
    },
    move: function (x, y) {
      if (!drag) return;
      if (drag === 'k0') { S.k0 = clamp(Math.round(GR.iX(x) * 20) / 20, 2, 8); syncSlider(ctl.dsK0, S.k0); S.t = 0; render(); }
      else if (drag === 'wC') setW(GR.iX(x));
      else if (drag === 'wB') setW(GR2.iX(x));
      else if (drag === 'wD') setW(GR2.rt.iX(x));
      else if (drag === 'lr') { S.lr = clamp(Math.round(GR.iX(x) * 100) / 100, 0.05, 2.5); syncSlider(ctl.dsLr, S.lr); render(); }
      else if (drag === 'LC') { S.L = clamp(Math.round(GR.iX(x) * 10) / 10, 0.5, LMAX); syncSlider(ctl.dsL, S.L); render(); }
      else if (drag === 'LB') { var B = LAY.B; S.L = clamp(Math.round((x - B.x - 14) / (B.w - 28) * LMAX * 10) / 10, 0.5, LMAX); syncSlider(ctl.dsL, S.L); render(); }
    },
    up: function () { drag = null; },
    hover: function (x, y) {
      if (!LAY) return 'default';
      if (S.view === 'packet' && inRect(LAY.C, x, y)) return 'ew-resize';
      if (S.view === 'atom' && (inRect(LAY.B, x, y) || inRect(LAY.C, x, y) || inRect(LAY.D, x, y))) return 'ew-resize';
      if (S.view === 'layers' && inRect(LAY.D, x, y)) return 'ew-resize';
      if (S.view === 'layers' && inRect(LAY.A, x, y)) return 'pointer';
      if (S.view === 'shg' && (inRect(LAY.C, x, y) || inRect(LAY.B, x, y))) return 'ew-resize';
      return 'default';
    }
  };

  /* ---- panel ------------------------------------------------------------------- */
  var seg = OV.seg;
  var INTRO = {
    packet: 'A wave packet is a sum of many plane waves. Each crest moves with the <b>phase velocity</b> v_ph = ω/k, the envelope (energy, information) with the <b>group velocity</b> v_gr = dω/dk. Pick a dispersion relation and watch the red crest and the yellow envelope peak.',
    atom: 'The <b>classical atom</b> (Gross §2.4): a charge bound by a spring and driven by the light field. Its amplitude and phase lag decide the refractive index n(ω) and the absorption κ(ω). Drag ω on the graphs.',
    layers: '<b>Why does light slow down in glass?</b> Every thin layer of charges is shaken by the field and re-radiates a small wave that lags by 90°. Adding up all these waves delays the total wave: that delay <i>is</i> the refractive index.',
    shg: '<b>Second harmonic generation</b> (Gross §8.2): in a strong field the polarisation P = ε₀(χ₁E + χ₂E²) contains 2ω. Whether the generated 2ω light builds up along the crystal depends on <b>phase matching</b> Δk = k(2ω) − 2k(ω).'
  };
  var SEC = {};
  function buildPanel() {
    var panel = mk('div', { 'class': 'panel-body' });
    ctl.dsNote = mk('div', { 'class': 'note', html: T(INTRO[S.view]) });
    panel.appendChild(ctl.dsNote);
    ctl.dsView = seg([{ v: 'packet', label: 'Packet' }, { v: 'atom', label: 'Atom' }, { v: 'layers', label: 'Layers' }, { v: 'shg', label: 'SHG' }], S.view, function (v) { setView(v); });
    panel.appendChild(field('View', ctl.dsView));
    panel.appendChild(sectionTitle('Presets'));
    ctl.dsPresets = mk('div', { 'class': 'presets' });
    panel.appendChild(ctl.dsPresets);
    ctl.dsDesc = mk('div', { 'class': 'preset-desc' });
    panel.appendChild(ctl.dsDesc);

    /* packet */
    var sp = SEC.packet = mk('div');
    sp.appendChild(sectionTitle('Wave packet'));
    ctl.dsRel = select(REL_ORDER.map(function (k) { return { v: k, label: REL[k].name }; }), S.rel, function (v) { S.rel = v; S.t = 0; render(); });
    sp.appendChild(field('dispersion relation', ctl.dsRel));
    ctl.dsK0 = sliderCtl(2, 8, 0.05, S.k0, function (v) { S.k0 = v; S.t = 0; render(); });
    sp.appendChild(field('central wave number k₀', ctl.dsK0.node));
    ctl.dsSk = sliderCtl(0.1, 0.8, 0.01, S.sk, function (v) { S.sk = v; S.t = 0; render(); });
    sp.appendChild(field('spectral width σ_k', ctl.dsSk.node));
    ctl.dsBeats = checkbox('two waves only (beats)', S.beats, function (v) { S.beats = v; S.t = 0; render(); });
    sp.appendChild(field('', ctl.dsBeats));
    panel.appendChild(sp);

    /* atom */
    var sa = SEC.atom = mk('div');
    sa.appendChild(sectionTitle('Oscillator'));
    ctl.dsModel = select([{ v: 'single', label: 'one resonance' }, { v: 'glass', label: 'glass (IR + UV resonance)' }, { v: 'metal', label: 'metal (free electrons, ω₀ = 0)' }], S.model, function (v) { setModel(v); render(); });
    sa.appendChild(field('medium', ctl.dsModel));
    ctl.dsW = sliderCtl(0.05, 60, 0.01, S.w, function (v) { S.w = v; render(); });
    sa.appendChild(field('driving frequency ω (10¹⁵ s⁻¹)', ctl.dsW.node));
    ctl.dsW0 = sliderCtl(0.5, 25, 0.01, S.w0, function (v) { S.w0 = v; render(); });
    ctl.dsW0f = field('resonance ω₀ (10¹⁵ s⁻¹)', ctl.dsW0.node);
    sa.appendChild(ctl.dsW0f);
    ctl.dsG = sliderCtl(0.01, 3, 0.01, S.g, function (v) { S.g = v; render(); });
    sa.appendChild(field('damping γ (10¹⁵ s⁻¹)', ctl.dsG.node));
    ctl.dsWp = sliderCtl(0, 25, 0.01, S.wp, function (v) { S.wp = v; render(); });
    sa.appendChild(field('plasma frequency ω_p ∝ √N (10¹⁵ s⁻¹)', ctl.dsWp.node));
    panel.appendChild(sa);

    /* layers */
    var sl = SEC.layers = mk('div');
    sl.appendChild(sectionTitle('Slab of layers'));
    ctl.dsLr = sliderCtl(0.05, 2.5, 0.01, S.lr, function (v) { S.lr = v; render(); });
    sl.appendChild(field('frequency ω/ω₀', ctl.dsLr.node));
    ctl.dsLg = sliderCtl(0.01, 0.5, 0.01, S.lg, function (v) { S.lg = v; render(); });
    sl.appendChild(field('damping γ/ω₀', ctl.dsLg.node));
    ctl.dsLs = sliderCtl(0.005, 1, 0.005, S.ls, function (v) { S.ls = v; render(); });
    sl.appendChild(field('strength χ(0) (density)', ctl.dsLs.node));
    ctl.dsLD = sliderCtl(1, 10, 0.5, S.lD, function (v) { S.lD = v; render(); });
    sl.appendChild(field('slab thickness D (λ)', ctl.dsLD.node));
    ctl.dsSel = sliderCtl(1, 10, 1, S.lsel + 1, function (v) { S.lsel = Math.round(v) - 1; render(); });
    sl.appendChild(field('highlighted layer', ctl.dsSel.node));
    panel.appendChild(sl);

    /* shg */
    var ss = SEC.shg = mk('div');
    ss.appendChild(sectionTitle('Crystal'));
    ctl.dsPm = seg([{ v: 'nopm', label: 'none' }, { v: 'pm', label: 'perfect' }, { v: 'qpm', label: 'quasi (poled)' }], S.pm, function (v) { S.pm = v; syncShg(); render(); });
    ss.appendChild(field('phase matching', ctl.dsPm));
    ctl.dsDk = sliderCtl(0.1, 2, 0.01, S.dk, function (v) { S.dk = v; render(); });
    ctl.dsDkf = field('mismatch Δk (µm⁻¹)', ctl.dsDk.node);
    ss.appendChild(ctl.dsDkf);
    ctl.dsL = sliderCtl(0.5, LMAX, 0.1, S.L, function (v) { S.L = v; render(); });
    ss.appendChild(field('crystal length L (µm)', ctl.dsL.node));
    ctl.dsChi = sliderCtl(0, 0.8, 0.01, S.chi2, function (v) { S.chi2 = v; render(); });
    ss.appendChild(field('nonlinearity χ₂E₀ (relative)', ctl.dsChi.node));
    panel.appendChild(ss);

    panel.appendChild(sectionTitle('Animation'));
    ctl.dsSpeed = sliderCtl(0.1, 3, 0.05, S.speed, function (v) { S.speed = v; });
    panel.appendChild(field('animation speed', ctl.dsSpeed.node));
    var row = mk('div', { style: 'display:flex; gap:6px' });
    ctl.dsPlay = button('❚❚ Pause', 'wide active', togglePlay);
    ctl.dsPlay.style.flex = '1';
    var rb = button('↺ Restart', '', resetView);
    row.appendChild(ctl.dsPlay); row.appendChild(rb);
    panel.appendChild(row);
    panel.appendChild(sectionTitle('Numbers'));
    ctl.dsReadout = mk('div', { 'class': 'readout' });
    panel.appendChild(ctl.dsReadout);
    syncView();
    return panel;
  }
  function setModel(v) {
    S.model = v;
    var d = MODEL_DEF[v];
    S.w0 = d.w0 || S.w0; S.g = d.g; S.wp = d.wp; S.w = d.w;
    if (v !== 'metal') S.w0 = d.w0;
    syncAtom();
  }
  function syncAtom() {
    if (!ctl.dsW) return;
    syncSlider(ctl.dsW, S.w); syncSlider(ctl.dsW0, S.w0); syncSlider(ctl.dsG, S.g); syncSlider(ctl.dsWp, S.wp);
    ctl.dsModel.value = S.model;
    ctl.dsW0f.style.display = S.model === 'metal' ? 'none' : '';
  }
  function syncShg() { if (ctl.dsDkf) ctl.dsDkf.style.display = S.pm === 'pm' ? 'none' : ''; if (ctl.dsPm) ctl.dsPm.setVal(S.pm); }
  function syncView() {
    var k;
    for (k in SEC) if (SEC.hasOwnProperty(k)) SEC[k].style.display = k === S.view ? '' : 'none';
    ctl.dsNote.innerHTML = T(INTRO[S.view]);
    ctl.dsView.setVal(S.view);
    ctl.dsPresets.innerHTML = '';
    PRESETS[S.view].forEach(function (p) { ctl.dsPresets.appendChild(button(p.name, 'preset', function () { applyPreset(p); })); });
    ctl.dsDesc.innerHTML = '';
    syncAtom(); syncShg(); syncPlay();
  }
  function setView(v) { S.view = v; drag = null; syncView(); render(); }
  function applyPreset(p) {
    if (S.view === 'packet') {
      S.rel = p.rel; S.k0 = p.k0; S.sk = p.sk; S.beats = p.beats; S.t = 0;
      ctl.dsRel.value = S.rel; syncSlider(ctl.dsK0, S.k0); syncSlider(ctl.dsSk, S.sk);
      ctl.dsBeats.querySelector('input').checked = S.beats;
    } else if (S.view === 'atom') {
      setModel(p.model);
      S.w = p.w; syncAtom();
    } else if (S.view === 'layers') {
      S.lr = p.lr; S.lg = p.lg; S.ls = p.ls;
      syncSlider(ctl.dsLr, S.lr); syncSlider(ctl.dsLg, S.lg); syncSlider(ctl.dsLs, S.ls);
    } else {
      S.pm = p.pm; S.dk = p.dk; S.L = p.L;
      syncSlider(ctl.dsDk, S.dk); syncSlider(ctl.dsL, S.L); syncShg();
    }
    ctl.dsDesc.innerHTML = '<b>' + T(p.name) + '</b>: ' + T(p.desc);
    render();
  }
  function syncPlay() {
    if (!ctl.dsPlay) return;
    ctl.dsPlay.textContent = S.playing ? T('❚❚ Pause') : T('▶ Animate');
    ctl.dsPlay.classList.toggle('active', S.playing);
  }
  function togglePlay() { S.playing = !S.playing; syncPlay(); render(); }
  function resetView() { S.t = 0; S.at = 0; S.lt = 0; S.st = 0; render(); }

  K.lab({
    key: 'dispersion', label: 'Dispersion', flat: true, canvas: true,
    hud: 'drag&nbsp;·&nbsp;graphs&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;play&nbsp;&nbsp;|&nbsp;&nbsp;R&nbsp;·&nbsp;restart',
    panel: buildPanel,
    refresh: function () { if (ctl.dsPlay) { syncView(); } },
    enter: function () { OV.setPointer(pointer); OV.setRender(render); syncPlay(); render(); },
    togglePlay: togglePlay,
    resetView: resetView,
    frame: function () {
      if (!S.playing) return;
      if (S.view === 'packet') { var P = packet(); S.t += 0.09 * S.speed; if (S.t > P.tEnd) S.t = 0; }
      else if (S.view === 'atom') S.at += 0.016 * S.speed;
      else if (S.view === 'layers') S.lt += 0.008 * S.speed;
      else S.st += 0.006 * S.speed;
      render();
    }
  });

  /* ---- help -------------------------------------------------------------------- */
  OV.addHelp(
    '<h3>Dispersion</h3>' +
    '<p><b>Packet.</b> A wave packet ψ(x,t) = Σ A(k) e^{i(kx − ω(k)t)} is summed exactly from ~70 plane waves. The red dot rides one crest (phase velocity v_ph = ω/k), the yellow marker the envelope maximum (group velocity v_gr = dω/dk). The ω(k) graph shows both as slopes: the secant through the origin (v_ph) and the tangent at k₀ (v_gr). The space–time diagram below shows the whole history: crest lines have slope v_ph, the envelope ridge v_gr. With d²ω/dk² ≠ 0 the packet broadens (GVD); the width readout compares the measured σ(t) with √(σ₀² + (σ_k ω″ t)²).</p>' +
    '<p><b>Atom.</b> The classical atom of Gross §2.4: m(ẍ + γẋ + ω₀²x) = qE. Below resonance the charge follows in phase, at ω₀ it lags by 90° and absorbs, above it moves in antiphase. The resulting ε(ω) = 1 + Σ ω_p² f_j/(ω₀ⱼ² − ω² − iγⱼω) gives n and κ; anomalous dispersion (dn/dω < 0) is shaded. Glass: IR + UV resonance with the visible window in between. Metal: ω₀ = 0, reflecting below ω_p, transparent above (UV transparency of the alkali metals). Frequencies are in 10¹⁵ s⁻¹; the visible band is drawn on the axis.</p>' +
    '<p><b>Layers.</b> Why light slows down: a slab is cut into thin sheets of charges. Each sheet, driven by the local field E_j, radiates a forward wave i·(k₀d/2)·χ·E_j that lags by 90°, so E_{j+1} = E_j(1 + iα). The accumulated phase N·arg(1 + iα) = (n_eff − 1)k₀D defines n_eff, which matches the dilute Lorentz result 1 + χ/2 (and √(1 + χ) for small χ). Click a sheet to see its own contribution; the phasor card shows each sheet adding a small step at right angles.</p>' +
    '<p><b>SHG.</b> P = ε₀(χ₁E + χ₂E²) contains a DC part and a part at 2ω. Along the crystal the 2ω field is the sum of all local contributions e^{iΔk z}: without phase matching they turn in a circle (I ∝ L² sinc²(ΔkL/2), coherence length l_c = π/Δk), with Δk = 0 they add in a line (I ∝ L²), with periodic poling (quasi-phase-matching) in half circles (I → (2/π)²L²).</p>',
    '<h3>Dispersion</h3>' +
    '<p><b>Paket.</b> Ein Wellenpaket ψ(x,t) = Σ A(k) e^{i(kx − ω(k)t)} wird exakt aus ~70 ebenen Wellen summiert. Der rote Punkt reitet auf einem Wellenberg (Phasengeschwindigkeit v_ph = ω/k), die gelbe Marke auf dem Maximum der Einhüllenden (Gruppengeschwindigkeit v_gr = dω/dk). Im ω(k)-Graphen erscheinen beide als Steigungen: die Sekante durch den Ursprung (v_ph) und die Tangente bei k₀ (v_gr). Das Raum-Zeit-Diagramm zeigt die ganze Geschichte: Wellenberg-Linien haben Steigung v_ph, der Kamm der Einhüllenden v_gr. Mit d²ω/dk² ≠ 0 verbreitert sich das Paket (GVD); die Anzeige vergleicht die gemessene Breite σ(t) mit √(σ₀² + (σ_k ω″ t)²).</p>' +
    '<p><b>Atom.</b> Das klassische Atom aus Gross §2.4: m(ẍ + γẋ + ω₀²x) = qE. Unterhalb der Resonanz folgt die Ladung in Phase, bei ω₀ hinkt sie um 90° hinterher und absorbiert, oberhalb schwingt sie gegenphasig. Das resultierende ε(ω) = 1 + Σ ω_p² f_j/(ω₀ⱼ² − ω² − iγⱼω) liefert n und κ; anomale Dispersion (dn/dω < 0) ist hinterlegt. Glas: IR- und UV-Resonanz mit dem sichtbaren Fenster dazwischen. Metall: ω₀ = 0, reflektierend unterhalb ω_p, durchsichtig oberhalb (UV-Durchlässigkeit der Alkalimetalle). Frequenzen in 10¹⁵ s⁻¹; das sichtbare Band ist auf der Achse eingezeichnet.</p>' +
    '<p><b>Schichten.</b> Warum Licht langsamer wird: ein Block wird in dünne Schichten von Ladungen zerlegt. Jede Schicht, getrieben vom lokalen Feld E_j, strahlt eine Vorwärtswelle i·(k₀d/2)·χ·E_j ab, die um 90° hinterherhinkt: E_{j+1} = E_j(1 + iα). Die aufgesammelte Phase N·arg(1 + iα) = (n_eff − 1)k₀D definiert n_eff, das mit dem Lorentz-Ergebnis für verdünnte Medien 1 + χ/2 übereinstimmt (und für kleines χ mit √(1 + χ)). Klicke eine Schicht an, um ihren eigenen Beitrag zu sehen; die Zeigerkarte zeigt, wie jede Schicht einen kleinen Schritt senkrecht zu E addiert.</p>' +
    '<p><b>SHG.</b> P = ε₀(χ₁E + χ₂E²) enthält einen Gleichanteil und einen Anteil bei 2ω. Entlang des Kristalls ist das 2ω-Feld die Summe aller lokalen Beiträge e^{iΔk z}: ohne Phasenanpassung drehen sie sich im Kreis (I ∝ L² sinc²(ΔkL/2), Kohärenzlänge l_c = π/Δk), mit Δk = 0 addieren sie sich auf einer Geraden (I ∝ L²), mit periodischer Polung (Quasi-Phasenanpassung) in Halbkreisen (I → (2/π)²L²).</p>'
  );

  /* ---- tests ---------------------------------------------------------------------- */
  VF.extraTests = VF.extraTests || [];
  VF.extraTests.push(function (ok, approx) {
    var k, good = true;
    for (k = 1; k <= 8; k += 1.5) good = good && approx(relVp('plasma', k) * relVg('plasma', k), 1, 1e-6);
    ok('Dispersion: plasma ω² = ω_p² + c²k² gives v_ph·v_gr = c²', good);
    ok('Dispersion: deep water v_gr = v_ph/2 at k₀', approx(relVg('water', 4) / relVp('water', 4), 0.5, 1e-6) && approx(relVg('water', 7.3) / relVp('water', 7.3), 0.5, 1e-6));
    var P = makePacket('normal', 4, 0.35, false), t = 40, sStat = packetStats(P, t, 1600);
    var Ps = makePacket('schr', 4, 0.35, false), s2 = packetStats(Ps, 30, 1600);
    ok('Dispersion: packet peak moves to x₀ + v_gr·t, width follows √(σ₀² + (σ_k ω″ t)²)', approx(sStat.peak, P.X0 + P.vg * t, 0.08) &&
      approx(s2.width, widthTheory(Ps, 30), 0.02 * widthTheory(Ps, 30)));
    var Pv = makePacket('vac', 4, 0.1, false);
    ok('Dispersion: a wide non-dispersive packet keeps σ = 1/(2σ_k) from start to end (tails not clipped)', approx(packetStats(Pv, 0, 700).width, 5, 0.01) && approx(packetStats(Pv, Pv.tEnd, 700).width, 5, 0.01));
    var nL = O.lorentzN(1e-4, [{ w0: 4, g: 0.3, f: 2 }]);
    ok('Dispersion: Lorentz n(ω ≪ ω₀) → √(1 + f/ω₀²)', approx(nL.re, Math.sqrt(1 + 2 / 16), 1e-6) && nL.im < 1e-5);
    var sol = layerSolve(0.5, 0.02, 0.05, 6, 4000), nLor = O.csqrt(O.C(1 + sol.chi.re, sol.chi.im)).re;
    ok('Dispersion: layer model n_eff within 1 % of Lorentz n (and of 1 + χ/2 to 1e-3)', Math.abs(sol.nEff - nLor) / nLor < 0.01 && Math.abs(sol.nEff - sol.nDil) < 1e-3);
    var Lq = 10 * Math.PI / 0.7;
    ok('Dispersion: SHG sinc² law and QPM → (2/π)²L²', approx(I2(13.7, 0.7, 'nopm'), 13.7 * 13.7 * Math.pow(O.sinc(0.7 * 13.7 / 2), 2), 1e-9) &&
      approx(I2(Lq, 0.7, 'qpm') / (Lq * Lq), 4 / (Math.PI * Math.PI), 1e-9));
  });

})(window.VF = window.VF || {});
