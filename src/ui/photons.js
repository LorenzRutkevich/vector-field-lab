/* =============================================================================
 * ui/photons.js: the Light-quanta lab (Lichtquanten), Gross Physik III ch. 9–11
 * -----------------------------------------------------------------------------
 * Four views, one idea: light is exchanged in quanta E = hν, p = h/λ.
 *   bb       black-body radiation: Planck B_λ or B_ν, Rayleigh–Jeans and Wien
 *            laws, Wien's displacement locus, the visible band, the perceived
 *            colour of the glowing body, Stefan–Boltzmann.
 *   photo    the photoelectric effect: an animated vacuum photocell (photons in,
 *            electrons out against the anode voltage U), the I(U) curve with the
 *            stopping voltage U₀, and Millikan's plot e·U₀ = hν − W_A.
 *   compton  photon momentum: Compton scattering off a free electron, momentum
 *            triangle p = p′ + p_e, and λ′(θ) = λ + λ_C(1 − cosθ).
 *   laser    three- and four-level lasers: populations, pump, stimulated
 *            emission, rate equations integrated live, threshold and clamping.
 * Notation as in the script: W_A work function, n_i populations, N photon
 * number, B Einstein coefficient, t₀ photon lifetime in the resonator.
 * ========================================================================== */
(function (VF) {
  'use strict';

  var K = VF.UIKit, O = VF.Optics, OV = VF.OptView;
  var state = K.state, ctl = K.ctl;
  var mk = K.mk, fmt = K.fmt, T = K.T, sectionTitle = K.sectionTitle, field = K.field, sliderCtl = K.sliderCtl;
  var select = K.select, checkbox = K.checkbox, button = K.button, setFormula = K.setFormula, setStats = K.setStats, syncSlider = K.syncSlider;
  var DEG = Math.PI / 180;

  OV.i18n({
    'Light quanta': 'Lichtquanten',
    /* views + panel */
    'Black body': 'Schwarzer Strahler', 'Photoeffect': 'Photoeffekt', 'Compton': 'Compton', 'Laser': 'Laser',
    'Light is emitted, absorbed and scattered in quanta of energy <b>E = hν</b> and momentum <b>p = h/λ</b>. Four experiments that forced this conclusion: the <b>black-body spectrum</b>, the <b>photoelectric effect</b>, <b>Compton scattering</b>, and, as the payoff, the <b>laser</b>.':
      'Licht wird in Quanten der Energie <b>E = hν</b> und des Impulses <b>p = h/λ</b> emittiert, absorbiert und gestreut. Vier Experimente, die dazu zwangen: das <b>Spektrum des schwarzen Strahlers</b>, der <b>Photoeffekt</b>, die <b>Compton-Streuung</b> und, als Ertrag, der <b>Laser</b>.',
    'A hot body glows with a spectrum that depends only on its temperature. Planck could explain it only by assuming that the cavity modes exchange energy in quanta hν; the classical Rayleigh–Jeans law diverges in the UV.':
      'Ein heißer Körper leuchtet mit einem Spektrum, das nur von seiner Temperatur abhängt. Planck konnte es nur erklären, indem er annahm, dass die Hohlraummoden Energie in Quanten hν austauschen; das klassische Rayleigh-Jeans-Gesetz divergiert im UV.',
    'Light falling on a metal knocks out electrons. Their maximum energy is set by the frequency of the light, their number by its intensity: each photon hands its whole energy hν to one electron.':
      'Licht, das auf ein Metall fällt, schlägt Elektronen heraus. Ihre maximale Energie wird durch die Frequenz des Lichts bestimmt, ihre Anzahl durch die Intensität: Jedes Photon gibt seine ganze Energie hν an ein Elektron ab.',
    'An X-ray photon bounces off a free electron like a billiard ball. Energy and momentum conservation fix the wavelength shift, which depends only on the scattering angle.':
      'Ein Röntgenphoton stößt wie eine Billardkugel an ein freies Elektron. Energie- und Impulserhaltung legen die Wellenlängenverschiebung fest, die nur vom Streuwinkel abhängt.',
    'Pump atoms into an upper level faster than they decay, and one photon clones itself by stimulated emission into an avalanche. Rate equations for populations and photon number, integrated live.':
      'Pumpt man Atome schneller in ein oberes Niveau, als sie zerfallen, so vervielfältigt sich ein Photon durch stimulierte Emission zu einer Lawine. Ratengleichungen für Besetzungen und Photonenzahl, live integriert.',
    'View': 'Ansicht', 'Presets': 'Voreinstellungen', 'Numbers': 'Zahlen', 'Spectrum': 'Spektrum', 'Display': 'Darstellung',
    'Light': 'Licht', 'Cell': 'Photozelle', 'Scattering': 'Streuung', 'Pump': 'Pumpe', 'System': 'System',
    'temperature T (K)': 'Temperatur T (K)', 'log scale': 'log. Skala',
    'per wavelength B_λ': 'pro Wellenlänge B_λ', 'per frequency B_ν': 'pro Frequenz B_ν',
    'linear': 'linear', 'log–log': 'log–log', 'Axes': 'Achsen', 'Spectral density': 'Spektrale Dichte',
    'Rayleigh–Jeans law (classical)': 'Rayleigh-Jeans-Gesetz (klassisch)', 'Wien approximation': 'Wien\'sche Näherung',
    'Wien locus λ_max·T = b': 'Wien-Kurve λ_max·T = b', 'Pin this T': 'Dieses T merken', 'Clear pins': 'Gemerkte löschen',
    'wavelength λ (nm)': 'Wellenlänge λ (nm)', 'intensity (%)': 'Intensität (%)', 'number of photons per second': 'Zahl der Photonen pro Sekunde',
    'anode voltage U (V)': 'Anodenspannung U (V)', '< 0: retarding': '< 0: Gegenspannung', 'cathode metal': 'Kathodenmetall',
    'compare: half intensity': 'Vergleich: halbe Intensität', 'Set U = −U₀ (stopping voltage)': 'U = −U₀ setzen (Gegenspannung)',
    'scattering angle θ (°)': 'Streuwinkel θ (°)', 'incident wavelength λ (pm)': 'einfallende Wellenlänge λ (pm)',
    'three-level (ruby)': 'Drei-Niveau (Rubin)', 'four-level (He–Ne)': 'Vier-Niveau (He–Ne)',
    'pump rate W_p (units of 1/τ₂₁)': 'Pumprate W_p (in Einheiten 1/τ₂₁)', 'show the resonator': 'Resonator zeigen',
    '⟲ Switch on again': '⟲ Neu einschalten', '❚❚ Pause': '❚❚ Pause', '▶ Animate': '▶ Animieren',
    'Caesium': 'Cäsium', 'Potassium': 'Kalium', 'Sodium': 'Natrium', 'Zinc': 'Zink', 'Copper': 'Kupfer', 'Platinum': 'Platin',
    /* presets: black body */
    'CMB 2.725 K': 'CMB 2,725 K', 'human body': 'menschlicher Körper', 'candle': 'Kerze', 'light bulb': 'Glühbirne', 'Sun': 'Sonne', 'Rigel (blue star)': 'Rigel (blauer Stern)',
    'The cosmic microwave background: the afterglow of the Big Bang is the most perfect black body ever measured (COBE/FIRAS). Peak near 1 mm, microwave radiation. Log–log axes: Planck curves for all temperatures are the same shape, shifted along the dashed Wien line.':
      'Der kosmische Mikrowellenhintergrund: das Nachglühen des Urknalls ist der perfekteste je gemessene schwarze Strahler (COBE/FIRAS). Maximum nahe 1 mm, Mikrowellenstrahlung. Log–log-Achsen: Die Planck-Kurven aller Temperaturen haben dieselbe Form und sind nur entlang der gestrichelten Wien-Geraden verschoben.',
    'At 310 K you radiate about 500 W/m², peaked near 9 µm in the thermal infrared (net loss is smaller because the room radiates back, M = σ(T⁴ − T_U⁴)). Nothing reaches the visible: you need a thermal camera to see it.':
      'Bei 310 K strahlt man etwa 500 W/m² ab, mit dem Maximum bei etwa 9 µm im thermischen Infrarot (netto weniger, da die Umgebung zurückstrahlt, M = σ(T⁴ − T_U⁴)). Nichts davon ist sichtbar: Man braucht eine Wärmebildkamera.',
    'Soot particles in a flame at about 1850 K: only the short-wavelength tail of the curve reaches the visible, from the red end. The flame looks yellow-orange, but more than 99 % of its radiation is infrared.':
      'Rußteilchen in der Flamme bei etwa 1850 K: Nur der kurzwellige Ausläufer der Kurve reicht ins Sichtbare, vom roten Ende her. Die Flamme sieht gelb-orange aus, aber über 99 % ihrer Strahlung ist infrarot.',
    'A tungsten filament at 2700 K ("warm white"). The peak is at about 1.07 µm, in the infrared; only about 8 % of the power is visible light, which is why incandescent bulbs were banned as inefficient.':
      'Ein Wolframdraht bei 2700 K („warmweiß“). Das Maximum liegt bei etwa 1,07 µm im Infraroten; nur etwa 8 % der Leistung sind sichtbares Licht, deshalb wurden Glühbirnen als ineffizient verboten.',
    'The solar photosphere, T_eff = 5772 K: the peak sits in the visible (about 500 nm) and the colour is almost white. About 45 % of the power falls in the visible band (380–780 nm), and our eyes are tuned to exactly this window.':
      'Die Photosphäre der Sonne, T_eff = 5772 K: Das Maximum liegt im Sichtbaren (etwa 500 nm), die Farbe ist fast weiß. Etwa 45 % der Leistung liegen im sichtbaren Band (380–780 nm), und unsere Augen sind genau auf dieses Fenster abgestimmt.',
    'A blue supergiant at about 12 000 K: the peak moves into the UV and the visible part is the long-wavelength tail, falling toward red. The colour is blue-white; even an infinitely hot body would look pale blue, never violet.':
      'Ein blauer Überriese bei etwa 12 000 K: Das Maximum wandert ins UV, sichtbar ist der langwellige Ausläufer, der zum Roten hin abfällt. Die Farbe ist blau-weiß; selbst ein unendlich heißer Körper sähe hellblau aus, nie violett.',
    /* presets: photo */
    'Caesium, violet light': 'Cäsium, violettes Licht', 'below threshold': 'unter der Schwelle', 'stopping voltage': 'Gegenspannung',
    'UV on zinc': 'UV auf Zink', 'dim but blue': 'schwach, aber blau',
    'hν = 3.10 eV against W_A = 2.14 eV: every electron leaves with up to 0.96 eV. Drag U below zero on the I(U) curve: the current vanishes at U = −U₀ = −0.96 V.':
      'hν = 3,10 eV gegen W_A = 2,14 eV: Jedes Elektron verlässt die Kathode mit bis zu 0,96 eV. Ziehe U in der I(U)-Kurve unter null: Der Strom verschwindet bei U = −U₀ = −0,96 V.',
    'Copper (W_A = 4.65 eV) under bright green light (2.38 eV per photon): not a single electron, however high the intensity. The threshold is a frequency, not an intensity. Slide λ below 267 nm.':
      'Kupfer (W_A = 4,65 eV) unter hellem grünem Licht (2,38 eV pro Photon): kein einziges Elektron, egal wie hoch die Intensität ist. Die Schwelle ist eine Frequenz, keine Intensität. Schiebe λ unter 267 nm.',
    'Sodium at 400 nm with exactly U = −U₀: the fastest electrons just fail to reach the anode and turn back. Measuring U₀ for several frequencies gives Millikan\'s straight line with slope h.':
      'Natrium bei 400 nm mit genau U = −U₀: Die schnellsten Elektronen erreichen die Anode gerade nicht mehr und kehren um. Misst man U₀ für mehrere Frequenzen, erhält man Millikans Gerade mit der Steigung h.',
    'Zinc needs ultraviolet: 200 nm photons carry 6.2 eV, leaving up to 1.9 eV of kinetic energy. This is Hallwachs\' original 1888 experiment: a charged zinc plate discharges under UV light.':
      'Zink braucht Ultraviolett: 200-nm-Photonen tragen 6,2 eV und lassen bis zu 1,9 eV kinetische Energie übrig. Das ist der ursprüngliche Versuch von Hallwachs (1888): Eine geladene Zinkplatte entlädt sich unter UV-Licht.',
    'Very weak violet light on potassium: few photons, so few electrons, but each one is just as fast as with bright light, and the first one appears immediately. Classically, a weak wave would need a long time to accumulate the work function.':
      'Sehr schwaches violettes Licht auf Kalium: wenige Photonen, also wenige Elektronen, aber jedes ist genauso schnell wie bei hellem Licht, und das erste erscheint sofort. Klassisch bräuchte eine schwache Welle lange, um die Austrittsarbeit anzusammeln.',
    /* presets: compton */
    'X-rays (Mo-Kα, 71 pm)': 'Röntgen (Mo-Kα, 71 pm)', 'back-scattering': 'Rückstreuung', 'γ-rays (Cs-137, 662 keV)': 'γ-Strahlung (Cs-137, 662 keV)', 'E = m_e c²': 'E = m_e c²', 'grazing (10°)': 'streifend (10°)',
    'Compton\'s own experiment (1923): Mo-Kα X-rays on graphite, observed at 90°. The shift is λ_C = 2.43 pm, only 3.4 % of λ, but clearly resolved by a crystal spectrometer next to the unshifted line.':
      'Comptons eigenes Experiment (1923): Mo-Kα-Röntgenstrahlung an Graphit, beobachtet unter 90°. Die Verschiebung ist λ_C = 2,43 pm, nur 3,4 % von λ, aber mit einem Kristallspektrometer neben der unverschobenen Linie klar aufgelöst.',
    'At θ = 180° the photon bounces straight back: Δλ = 2λ_C = 4.85 pm, the largest possible shift, and the electron recoils forward with the maximum energy (the Compton edge in γ spectra).':
      'Bei θ = 180° prallt das Photon direkt zurück: Δλ = 2λ_C = 4,85 pm, die größtmögliche Verschiebung, und das Elektron fliegt mit der maximalen Energie nach vorn (die Compton-Kante in γ-Spektren).',
    'A 662 keV γ photon from Cs-137 has λ = 1.87 pm < λ_C: now the shift is larger than λ itself and the electron takes most of the energy. Compton scattering dominates γ absorption in matter.':
      'Ein 662-keV-γ-Photon aus Cs-137 hat λ = 1,87 pm < λ_C: Jetzt ist die Verschiebung größer als λ selbst, und das Elektron übernimmt den Großteil der Energie. Compton-Streuung dominiert die γ-Absorption in Materie.',
    'A photon whose energy equals the electron rest energy (511 keV, λ = λ_C, as from e⁺e⁻ annihilation). At 90° it keeps exactly half its energy: E′ = E/2.':
      'Ein Photon, dessen Energie gleich der Ruheenergie des Elektrons ist (511 keV, λ = λ_C, wie bei der e⁺e⁻-Annihilation). Unter 90° behält es genau die Hälfte seiner Energie: E′ = E/2.',
    'Small angles barely change the photon: Δλ ∝ θ²/2. The electron is kicked almost sideways (φ close to 90°) with little energy.':
      'Kleine Winkel ändern das Photon kaum: Δλ ∝ θ²/2. Das Elektron wird fast seitwärts gestoßen (φ nahe 90°) und erhält wenig Energie.',
    /* presets: laser */
    'four-level, 4× threshold': 'Vier-Niveau, 4× Schwelle', 'four-level, below threshold': 'Vier-Niveau, unter der Schwelle',
    'ruby (three-level)': 'Rubin (Drei-Niveau)', 'ruby, weak pump': 'Rubin, schwaches Pumpen', 'far above threshold': 'weit über der Schwelle',
    'The laser has just been switched on: the inversion overshoots, the photon number explodes in a spike, the inversion collapses, and after a few damped relaxation oscillations it clamps exactly at the threshold value.':
      'Der Laser wurde gerade eingeschaltet: Die Inversion schießt über, die Photonenzahl explodiert in einer Spitze, die Inversion bricht ein, und nach einigen gedämpften Relaxationsschwingungen bleibt sie genau beim Schwellwert stehen.',
    'Below threshold the gain cannot beat the resonator losses: only spontaneous emission, in all directions, and a tiny output. The inversion grows in proportion to the pump.':
      'Unter der Schwelle kann die Verstärkung die Resonatorverluste nicht ausgleichen: nur spontane Emission in alle Richtungen und eine winzige Ausgangsleistung. Die Inversion wächst proportional zur Pumprate.',
    'Maiman\'s ruby laser (1960): the lower laser level is the ground state, so more than half of all atoms must be pumped up before there is any inversion. The threshold is about 20 times higher than for the four-level system.':
      'Maimans Rubinlaser (1960): Das untere Laserniveau ist der Grundzustand, also muss mehr als die Hälfte aller Atome hochgepumpt werden, bevor es überhaupt eine Inversion gibt. Die Schwelle ist etwa 20-mal höher als beim Vier-Niveau-System.',
    'The same weak pump that drives a four-level laser far above threshold leaves ruby with a negative inversion: most atoms still sit in the ground state and absorb the laser light.':
      'Dieselbe schwache Pumprate, die einen Vier-Niveau-Laser weit über die Schwelle treibt, lässt beim Rubin eine negative Inversion: Die meisten Atome sitzen noch im Grundzustand und absorbieren das Laserlicht.',
    'Ten times threshold: the inversion is still clamped at the same value, and every additional pumped atom ends up as a laser photon. Output rises linearly with the pump above the kink (slope efficiency).':
      'Zehnfache Schwelle: Die Inversion bleibt beim selben Wert festgehalten, und jedes zusätzlich gepumpte Atom wird zu einem Laserphoton. Oberhalb des Knicks steigt die Ausgangsleistung linear mit der Pumprate (differentieller Wirkungsgrad).',
    /* canvas: black body */
    'wavelength λ': 'Wellenlänge λ', 'frequency ν': 'Frequenz ν', 'visible': 'sichtbar',
    'Planck': 'Planck', 'Rayleigh–Jeans': 'Rayleigh-Jeans', 'Wien': 'Wien',
    'Rayleigh–Jeans → ∞: ultraviolet catastrophe': 'Rayleigh-Jeans → ∞: Ultraviolett-Katastrophe',
    'Planck spectrum of a black body': 'Planck-Spektrum eines schwarzen Strahlers',
    'Colour of the glowing body': 'Farbe des glühenden Körpers', 'colour temperature': 'Farbtemperatur',
    'invisible: radiates in the infrared': 'unsichtbar: strahlt im Infraroten', 'invisible: radiates microwaves': 'unsichtbar: strahlt Mikrowellen',
    'dull red glow (Draper point ≈ 800 K)': 'schwache Rotglut (Draper-Punkt ≈ 800 K)',
    'peak in the UV': 'Maximum im UV', 'peak in the visible': 'Maximum im Sichtbaren', 'peak in the infrared': 'Maximum im Infraroten', 'peak in the microwave range': 'Maximum im Mikrowellenbereich',
    'Where does the power go?': 'Wohin geht die Leistung?', 'UV': 'UV', 'IR': 'IR',
    'photon at the peak': 'Photon im Maximum', 'per m² of surface': 'pro m² Oberfläche',
    /* canvas: photo */
    'cathode': 'Kathode', 'anode': 'Anode', 'vacuum': 'Vakuum', 'lamp': 'Lampe', 'no emission: hν < W_A': 'keine Emission: hν < W_A',
    'Energy balance': 'Energiebilanz', 'photon': 'Photon', 'work function': 'Austrittsarbeit', 'retarding': 'Gegenfeld',
    'turns back': 'kehrt um',
    'Photocurrent I(U)': 'Photostrom I(U)', 'I (rel.)': 'I (rel.)',
    'saturation': 'Sättigung', 'intensity': 'Intensität', 'half intensity': 'halbe Intensität', 'this intensity': 'diese Intensität',
    'Millikan: e·U₀ = hν − W_A': 'Millikan: e·U₀ = hν − W_A', 'frequency ν (10¹⁴ Hz)': 'Frequenz ν (10¹⁴ Hz)',
    'slope h = 4.14·10⁻¹⁵ eV·s for every metal': 'Steigung h = 4,14·10⁻¹⁵ eV·s für jedes Metall',
    'F on e⁻': 'F auf e⁻',
    /* canvas: compton */
    'electron at rest': 'ruhendes Elektron', 'incident photon': 'einfallendes Photon', 'scattered photon': 'gestreutes Photon', 'recoil electron': 'Rückstoßelektron',
    'Momentum conservation  p = p′ + p_e': 'Impulserhaltung  p = p′ + p_e', 'Energy': 'Energie',
    'Scattered wavelength λ′(θ)': 'Gestreute Wellenlänge λ′(θ)', 
    'drawn wavelength ∝ true λ′/λ': 'gezeichnete Wellenlänge ∝ wahres λ′/λ', 'Spectrum at the detector (angle θ)': 'Spektrum am Detektor (Winkel θ)',
    /* canvas: laser */
    'Four-level system': 'Vier-Niveau-System', 'Three-level system': 'Drei-Niveau-System',
    'ground state': 'Grundzustand', 'lower laser level': 'unteres Laserniveau', 'upper laser level': 'oberes Laserniveau', 'pump band': 'Pumpniveau',
    'ground = lower laser level': 'Grundzustand = unteres Laserniveau',
    'pump': 'Pumpe', 'fast': 'schnell', 'laser': 'Laser', 'stimulated': 'stimuliert', 'spontaneous': 'spontan',
    'inversion': 'Inversion', 'threshold': 'Schwelle',
    'Resonator: photons bounce between the mirrors': 'Resonator: Photonen laufen zwischen den Spiegeln hin und her', 'Resonator': 'Resonator',
    'output': 'Auskopplung', 'mirror R = 100 %': 'Spiegel R = 100 %', 'output coupler': 'Auskoppelspiegel',
    'excited atoms': 'angeregte Atome', 'photons': 'Photonen',
    'Switch-on: inversion and photon number': 'Einschalten: Inversion und Photonenzahl', 'Switch-on': 'Einschalten',
    'time t (τ₂₁)': 'Zeit t (τ₂₁)', 'inversion / threshold': 'Inversion / Schwelle', 'photon number N (rel.)': 'Photonenzahl N (rel.)',
    'Output power vs pump rate': 'Ausgangsleistung über Pumprate', 'pump rate W_p·τ₂₁': 'Pumprate W_p·τ₂₁', 'P_out (rel.)': 'P_aus (rel.)',
    'Inversion n₂ − n₁ vs pump rate': 'Inversion n₂ − n₁ über Pumprate', 'n₂ − n₁ (%)': 'n₂ − n₁ (%)',
    'with laser': 'mit Laserbetrieb', 'without laser (N = 0)': 'ohne Laserbetrieb (N = 0)', 'three-level': 'Drei-Niveau', 'four-level': 'Vier-Niveau',
    'clamped': 'festgehalten', 'now': 'jetzt',
    /* readouts */
    'temperature T': 'Temperatur T', 'peak photon energy hc/λ_max': 'Photonenenergie im Maximum hc/λ_max', 'visible fraction': 'sichtbarer Anteil', 'UV / IR fraction': 'Anteil UV / IR',
    'photon energy hν': 'Photonenenergie hν', 'frequency ν': 'Frequenz ν', 'work function W_A': 'Austrittsarbeit W_A', 'threshold ν₀ = W_A/h': 'Grenzfrequenz ν₀ = W_A/h',
    'stopping voltage U₀': 'Gegenspannung U₀', 'current I / I_sat': 'Strom I / I_Sätt', 'fastest electron v_max': 'schnellstes Elektron v_max', 'none': 'keine', 'no emission': 'keine Emission',
    'electron energy': 'Elektronenenergie', 'electron angle φ': 'Elektronenwinkel φ', 'electron momentum p_e': 'Elektronenimpuls p_e',
    'threshold W_th (analytic)': 'Schwelle W_th (analytisch)', 'populations n₀ n₁ n₂ n₃': 'Besetzungen n₀ n₁ n₂ n₃', 'populations n₁ n₂ n₃': 'Besetzungen n₁ n₂ n₃',
    'inversion n₂ − n₁': 'Inversion n₂ − n₁', 'threshold inversion 1/(B t₀)': 'Schwelleninversion 1/(B t₀)', 'output P (steady state)': 'Ausgangsleistung P (stationär)',
    'stimulated share of E₂ decays': 'stimulierter Anteil der E₂-Zerfälle', 'time since switch-on': 'Zeit seit Einschalten',
    /* formula + stats */
    'Planck': 'Planck', 'Einstein': 'Einstein', 'threshold': 'Schwelle',
    'drag in the graph to move the peak (sets T) · wheel: change T': 'im Graphen ziehen verschiebt das Maximum (setzt T) · Mausrad: T ändern',
    'drag the I(U) curve to set U · drag the Millikan plot to set ν': 'in der I(U)-Kurve ziehen setzt U · im Millikan-Diagramm ziehen setzt ν',
    'drag in the picture or the graph to set the scattering angle θ': 'im Bild oder Graphen ziehen setzt den Streuwinkel θ',
    'drag the pump curves to set W_p · R: switch on again': 'in den Pumpkurven ziehen setzt W_p · R: neu einschalten',
    'drag&nbsp;·&nbsp;set T, U, θ or pump&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;play&nbsp;&nbsp;|&nbsp;&nbsp;R&nbsp;·&nbsp;restart':
      'ziehen&nbsp;·&nbsp;T, U, θ oder Pumpe setzen&nbsp;&nbsp;|&nbsp;&nbsp;Leertaste&nbsp;·&nbsp;Abspielen&nbsp;&nbsp;|&nbsp;&nbsp;R&nbsp;·&nbsp;Neustart',
    /* explain: black body */
    '<b>Cosmic microwave background.</b> Space is filled with black-body radiation at 2.725 K, peaked near 1 mm. It is the cooled afterglow of the hot early universe, stretched by cosmic expansion: stretching every wavelength by the same factor keeps a Planck spectrum Planckian, only with a lower T.':
      '<b>Kosmischer Mikrowellenhintergrund.</b> Der Raum ist mit Hohlraumstrahlung von 2,725 K gefüllt, Maximum nahe 1 mm. Sie ist das abgekühlte Nachglühen des heißen frühen Universums, gedehnt durch die kosmische Expansion: Dehnt man jede Wellenlänge um denselben Faktor, bleibt ein Planck-Spektrum ein Planck-Spektrum, nur mit kleinerem T.',
    '<b>Thermal infrared.</b> The whole spectrum lies far beyond the red: the body does not glow at all, yet it radiates σT⁴ continuously. This is how thermal cameras, night vision and the greenhouse effect work.':
      '<b>Thermisches Infrarot.</b> Das ganze Spektrum liegt weit jenseits des Roten: Der Körper leuchtet überhaupt nicht, strahlt aber ständig σT⁴ ab. Darauf beruhen Wärmebildkameras, Nachtsicht und der Treibhauseffekt.',
    '<b>Red heat.</b> Only the steep short-wavelength flank of the curve reaches into the visible, from the red end. Because that flank is exponential (Wien regime, hν ≫ k_BT), a little hotter makes it dramatically brighter and whiter, which is how a smith judges the temperature of iron.':
      '<b>Rotglut.</b> Nur die steile kurzwellige Flanke der Kurve reicht vom roten Ende her ins Sichtbare. Weil diese Flanke exponentiell ist (Wien-Bereich, hν ≫ k_BT), wird der Körper bei etwas höherer Temperatur dramatisch heller und weißer: So schätzt der Schmied die Temperatur des Eisens.',
    '<b>Incandescent light.</b> The peak is still in the near infrared; the visible band catches only the rising flank. Most of the electrical power leaves as heat.':
      '<b>Glühlicht.</b> Das Maximum liegt noch im nahen Infrarot; das sichtbare Band erfasst nur die ansteigende Flanke. Der größte Teil der elektrischen Leistung geht als Wärme verloren.',
    '<b>Sunlight.</b> The peak lies inside the visible band and the colour is nearly white: daylight white is, by definition, roughly this spectrum. Pin this temperature and compare: doubling T moves the peak to half the wavelength (Wien) and multiplies the emitted power by 16 (Stefan–Boltzmann).':
      '<b>Sonnenlicht.</b> Das Maximum liegt im sichtbaren Band, die Farbe ist fast weiß: Tageslichtweiß ist per Definition ungefähr dieses Spektrum. Merke dir diese Temperatur und vergleiche: Doppeltes T verschiebt das Maximum zur halben Wellenlänge (Wien) und vervielfacht die abgestrahlte Leistung um 16 (Stefan-Boltzmann).',
    '<b>Hot star.</b> The peak has moved into the ultraviolet; in the visible we see the long-wavelength tail, which approaches the Rayleigh–Jeans form ∝ T/λ⁴. That is why very hot stars all look the same pale blue: the colour saturates while the brightness keeps growing.':
      '<b>Heißer Stern.</b> Das Maximum ist ins Ultraviolette gewandert; im Sichtbaren sehen wir den langwelligen Ausläufer, der sich der Rayleigh-Jeans-Form ∝ T/λ⁴ nähert. Deshalb sehen sehr heiße Sterne alle gleich hellblau aus: Die Farbe sättigt, während die Helligkeit weiter wächst.',
    'Classically every cavity mode carries k_BT, and the number of modes grows like ν², so the <b>Rayleigh–Jeans</b> law (pink) diverges at short wavelengths: the ultraviolet catastrophe. Planck: a mode of frequency ν can only hold energies nhν, so modes with hν ≫ k_BT are frozen out and the spectrum turns over.':
      'Klassisch trägt jede Hohlraummode k_BT, und die Zahl der Moden wächst wie ν², also divergiert das <b>Rayleigh-Jeans</b>-Gesetz (rosa) bei kurzen Wellenlängen: die Ultraviolett-Katastrophe. Planck: Eine Mode der Frequenz ν kann nur Energien nhν aufnehmen, also sind Moden mit hν ≫ k_BT eingefroren und das Spektrum knickt ab.',
    '<b>Per frequency</b> the peak sits at ν_max = 2.821 k_BT/h, and c/ν_max is about 1.76 times λ_max: the "peak wavelength" depends on whether you count per nm or per Hz, because dν = (c/λ²) dλ stretches the axis non-uniformly.':
      '<b>Pro Frequenz</b> liegt das Maximum bei ν_max = 2,821 k_BT/h, und c/ν_max ist etwa 1,76-mal λ_max: Die „Wellenlänge des Maximums“ hängt davon ab, ob man pro nm oder pro Hz zählt, weil dν = (c/λ²) dλ die Achse ungleichmäßig streckt.',
    /* explain: photo */
    '<b>No electrons.</b> Each photon carries hν =': '<b>Keine Elektronen.</b> Jedes Photon trägt hν =',
    'less than the work function W_A =': 'weniger als die Austrittsarbeit W_A =',
    'No electron can escape, however bright the lamp: the threshold is a frequency, ν₀ = W_A/h, i.e. λ₀ =':
      'Kein Elektron kann austreten, egal wie hell die Lampe ist: Die Schwelle ist eine Frequenz, ν₀ = W_A/h, d. h. λ₀ =',
    '<b>Current blocked.</b> The retarding energy e|U| exceeds E_kin,max = hν − W_A: every electron turns back before the anode. The current first vanishes at U = −U₀, independent of the intensity.':
      '<b>Strom gesperrt.</b> Die Gegenfeld-Energie e|U| übersteigt E_kin,max = hν − W_A: Jedes Elektron kehrt vor der Anode um. Der Strom verschwindet erstmals bei U = −U₀, unabhängig von der Intensität.',
    '<b>Retarding field.</b> Only electrons whose kinetic energy (toward the anode) exceeds e|U| make it across; the slower ones turn back. The current falls to zero at U = −U₀ = −(hν − W_A)/e.':
      '<b>Gegenfeld.</b> Nur Elektronen, deren kinetische Energie (in Richtung Anode) e|U| übersteigt, kommen an; die langsameren kehren um. Der Strom fällt bei U = −U₀ = −(hν − W_A)/e auf null.',
    '<b>Saturation.</b> Every emitted electron reaches the anode, so the current counts photons: I_sat ∝ intensity. Raising the intensity adds electrons, not speed; raising the frequency adds speed.':
      '<b>Sättigung.</b> Jedes emittierte Elektron erreicht die Anode, der Strom zählt also Photonen: I_Sätt ∝ Intensität. Höhere Intensität bringt mehr Elektronen, nicht mehr Geschwindigkeit; höhere Frequenz bringt mehr Geschwindigkeit.',
    '<b>Wave picture expects:</b> electron energy growing with intensity, emission at any frequency if the light is bright enough, and a delay while a weak wave pumps energy into an electron. <b>Observed:</b> a sharp threshold frequency, E_kin,max = hν − W_A independent of intensity, and no measurable delay (&lt; 10⁻⁹ s).':
      '<b>Wellenbild erwartet:</b> Elektronenenergie wächst mit der Intensität, Emission bei jeder Frequenz, wenn das Licht hell genug ist, und eine Verzögerung, während eine schwache Welle Energie in ein Elektron pumpt. <b>Beobachtet:</b> eine scharfe Grenzfrequenz, E_kin,max = hν − W_A unabhängig von der Intensität und keine messbare Verzögerung (&lt; 10⁻⁹ s).',
    /* explain: compton */
    '<b>Forward scattering.</b> The photon is barely deflected and keeps almost all its energy; Δλ grows like θ²/2. The recoil electron leaves nearly sideways.':
      '<b>Vorwärtsstreuung.</b> Das Photon wird kaum abgelenkt und behält fast seine ganze Energie; Δλ wächst wie θ²/2. Das Rückstoßelektron fliegt fast seitwärts weg.',
    '<b>Back-scattering.</b> The photon reverses its momentum, so the electron receives the largest possible momentum ≈ 2p and the largest kinetic energy (the Compton edge). Δλ = 2λ_C.':
      '<b>Rückstreuung.</b> Das Photon kehrt seinen Impuls um, das Elektron erhält also den größtmöglichen Impuls ≈ 2p und die größte kinetische Energie (die Compton-Kante). Δλ = 2λ_C.',
    '<b>Billiard with light.</b> Treat the photon as a particle with E = hc/λ and p = h/λ, the electron as a free particle at rest, and conserve energy (relativistically) and momentum: Δλ = λ_C(1 − cosθ) follows, with λ_C = h/(m_e c) = 2.426 pm.':
      '<b>Billard mit Licht.</b> Behandle das Photon als Teilchen mit E = hc/λ und p = h/λ, das Elektron als freies, ruhendes Teilchen, und erhalte Energie (relativistisch) und Impuls: Daraus folgt Δλ = λ_C(1 − cosθ) mit λ_C = h/(m_e c) = 2,426 pm.',
    'The shift does not depend on λ, only its relative size does: for these X-rays Δλ/λ is a few percent; for visible light (500 nm) it would be 10⁻⁵, which is why Compton needed X-rays. A wave picture predicts no shift at all (the electron would re-radiate at the incident frequency).':
      'Die Verschiebung hängt nicht von λ ab, nur ihre relative Größe: Für diese Röntgenstrahlung ist Δλ/λ einige Prozent, für sichtbares Licht (500 nm) wäre sie 10⁻⁵, deshalb brauchte Compton Röntgenstrahlung. Das Wellenbild sagt gar keine Verschiebung voraus (das Elektron würde mit der einfallenden Frequenz zurückstrahlen).',
    'For γ-rays λ is comparable to λ_C and the photon can lose most of its energy in one collision; the electron becomes relativistic.':
      'Bei γ-Strahlung ist λ vergleichbar mit λ_C, und das Photon kann in einem Stoß den Großteil seiner Energie verlieren; das Elektron wird relativistisch.',
    /* explain: laser */
    '<b>Below threshold.</b> Gain B·(n₂ − n₁) is smaller than the loss rate 1/t₀ of the resonator, so photons die faster than they are cloned. The atoms decay spontaneously, in random directions and phases: the device is just a lamp. Inversion rises in proportion to the pump.':
      '<b>Unter der Schwelle.</b> Die Verstärkung B·(n₂ − n₁) ist kleiner als die Verlustrate 1/t₀ des Resonators, Photonen sterben also schneller, als sie geklont werden. Die Atome zerfallen spontan, in zufällige Richtungen und Phasen: Das Gerät ist nur eine Lampe. Die Inversion steigt proportional zur Pumprate.',
    '<b>Switching on.</b> The pump builds the inversion past threshold before any photons exist; then the photon number explodes, eats the inversion, and overshoots. These damped <b>relaxation oscillations</b> (spiking) settle within a few τ₂₁.':
      '<b>Einschalten.</b> Die Pumpe baut die Inversion über die Schwelle hinaus auf, bevor es Photonen gibt; dann explodiert die Photonenzahl, verbraucht die Inversion und schießt über. Diese gedämpften <b>Relaxationsschwingungen</b> (Spiking) klingen innerhalb weniger τ₂₁ ab.',
    '<b>Lasing.</b> The inversion is <b>clamped</b> at its threshold value n₂ − n₁ = 1/(B t₀): if it were larger, the photon number would grow without bound, if smaller, it would decay. Every extra pumped atom is converted into a laser photon, so the output rises linearly above the kink.':
      '<b>Laserbetrieb.</b> Die Inversion ist bei ihrem Schwellwert n₂ − n₁ = 1/(B t₀) <b>festgehalten</b>: Wäre sie größer, wüchse die Photonenzahl unbegrenzt, wäre sie kleiner, nähme sie ab. Jedes zusätzlich gepumpte Atom wird in ein Laserphoton umgewandelt, also steigt die Leistung oberhalb des Knicks linear an.',
    'In the <b>three-level</b> system the lower laser level is the ground state: more than half of all atoms must be lifted before n₂ > n₁, so the threshold pump is huge (ruby needs a flash lamp).':
      'Im <b>Drei-Niveau</b>-System ist das untere Laserniveau der Grundzustand: Mehr als die Hälfte aller Atome muss angehoben werden, bevor n₂ > n₁ gilt, also ist die Schwellpumprate riesig (Rubin braucht eine Blitzlampe).',
    'In the <b>four-level</b> system the lower laser level E₁ empties within nanoseconds, so a few percent of atoms in E₂ already give inversion: the threshold is low and continuous operation is easy.':
      'Im <b>Vier-Niveau</b>-System entleert sich das untere Laserniveau E₁ innerhalb von Nanosekunden, schon wenige Prozent der Atome in E₂ ergeben Inversion: Die Schwelle ist niedrig, Dauerbetrieb ist leicht.'
  });

  OV.addHelp(
    '<h3>Light quanta</h3>' +
    '<p><b>Black body</b>: Planck\'s law B<sub>λ</sub>(λ,T) (or per frequency B<sub>ν</sub>) for the temperature on the log slider; drag in the graph to move the peak. Pinned temperatures stay as faint curves; the dashed line through all peaks is Wien\'s law λ<sub>max</sub>T = b. Compare with the classical Rayleigh–Jeans law (UV catastrophe) and the Wien approximation. The disc shows the colour the eye perceives (CIE colour matching of the Planck spectrum); the bar shows how σT⁴ splits into UV, visible and IR. Use log–log axes for the CMB.</p>' +
    '<p><b>Photoeffect</b>: an animated photocell. Each photon of energy hν can free one electron with E<sub>kin</sub> ≤ hν − W<sub>A</sub>; the anode voltage U turns slow electrons back. Drag on the I(U) curve to set U, on the Millikan plot to set the frequency. Intensity changes the number of electrons, frequency changes their energy.</p>' +
    '<p><b>Compton</b>: a photon scatters off a free electron; drag to set θ. The vector triangle shows p = p′ + p<sub>e</sub>, and the graph λ′(θ) = λ + λ<sub>C</sub>(1 − cosθ). The drawn wave packets keep the true ratio λ′/λ.</p>' +
    '<p><b>Laser</b>: rate equations for the level populations n<sub>i</sub> and the photon number N, integrated live (time in units of the upper-level lifetime τ₂₁). Watch the switch-on spikes, the threshold kink in P(W<sub>p</sub>) and the clamping of the inversion at 1/(B t₀). Compare three-level (ruby) and four-level systems. R restarts.</p>',
    '<h3>Lichtquanten</h3>' +
    '<p><b>Schwarzer Strahler</b>: Planck\'sches Gesetz B<sub>λ</sub>(λ,T) (oder pro Frequenz B<sub>ν</sub>) für die Temperatur am logarithmischen Regler; im Graphen ziehen verschiebt das Maximum. Gemerkte Temperaturen bleiben als blasse Kurven stehen; die gestrichelte Linie durch alle Maxima ist das Wien\'sche Verschiebungsgesetz λ<sub>max</sub>T = b. Vergleich mit dem klassischen Rayleigh-Jeans-Gesetz (UV-Katastrophe) und der Wien\'schen Näherung. Die Scheibe zeigt die vom Auge wahrgenommene Farbe (CIE-Farbabgleich des Planck-Spektrums); der Balken zeigt, wie sich σT⁴ auf UV, Sichtbares und IR verteilt. Für den CMB log–log-Achsen verwenden.</p>' +
    '<p><b>Photoeffekt</b>: eine animierte Photozelle. Jedes Photon der Energie hν kann ein Elektron mit E<sub>kin</sub> ≤ hν − W<sub>A</sub> befreien; die Anodenspannung U lässt langsame Elektronen umkehren. In der I(U)-Kurve ziehen setzt U, im Millikan-Diagramm die Frequenz. Die Intensität ändert die Zahl der Elektronen, die Frequenz ihre Energie.</p>' +
    '<p><b>Compton</b>: Ein Photon streut an einem freien Elektron; ziehen setzt θ. Das Vektordreieck zeigt p = p′ + p<sub>e</sub>, der Graph λ′(θ) = λ + λ<sub>C</sub>(1 − cosθ). Die gezeichneten Wellenpakete haben das wahre Verhältnis λ′/λ.</p>' +
    '<p><b>Laser</b>: Ratengleichungen für die Besetzungen n<sub>i</sub> und die Photonenzahl N, live integriert (Zeit in Einheiten der Lebensdauer τ₂₁ des oberen Niveaus). Zu sehen: die Spitzen beim Einschalten, der Schwellknick in P(W<sub>p</sub>) und das Festhalten der Inversion bei 1/(B t₀). Vergleich Drei-Niveau (Rubin) und Vier-Niveau. R startet neu.</p>'
  );

  /* ---- constants ---------------------------------------------------------- */
  var HP = O.h, C0 = O.c, KB = O.kB, QE = O.eV, SIG = O.sigmaSB, BW = O.WIEN_B;
  var ME = 9.1093837015e-31;
  var LAMC = HP / (ME * C0);                    /* Compton wavelength 2.426 pm */
  var MEC2 = ME * C0 * C0 / QE;                 /* 510 999 eV */
  var HC_EVNM = HP * C0 / QE * 1e9;             /* 1239.84 eV·nm */
  var NU_W = 2.821439372122079 * KB / HP;       /* ν_max / T = 5.879e10 Hz/K */
  var H_EVS = HP / QE;                          /* 4.1357e-15 eV·s */

  /* ---- state -------------------------------------------------------------- */
  var S = {
    view: 'bb', playing: true, speed: 1,
    /* black body */
    T: 5772, freq: false, axes: 'lin', rj: true, wien: false, locus: true, pins: [3000, 4500],
    /* photoeffect */
    lam: 400, inten: 60, U: 0, metal: 'Cs', half: true,
    /* compton */
    th: 90, cLam: 71e-12, cT: 0,
    /* laser */
    sys: 'four', pump: 0.2155, cavity: true,
    /* animation internals */
    phot: [], el: [], fl: [], acc: 0, wt: 0, at: 0, lt: 0, y: null, hist: []
  };
  state.lq = S;

  var METALS = [
    { k: 'Cs', name: 'Caesium', W: 2.14 }, { k: 'K', name: 'Potassium', W: 2.29 }, { k: 'Na', name: 'Sodium', W: 2.36 },
    { k: 'Zn', name: 'Zinc', W: 4.3 }, { k: 'Cu', name: 'Copper', W: 4.65 }, { k: 'Pt', name: 'Platinum', W: 5.65 }
  ];
  function metal(k) { k = k || S.metal; for (var i = 0; i < METALS.length; i++) if (METALS[i].k === k) return METALS[i]; return METALS[0]; }

  var PRESETS = {
    bb: [
      { name: 'CMB 2.725 K', T: 2.725, axes: 'log', desc: 'The cosmic microwave background: the afterglow of the Big Bang is the most perfect black body ever measured (COBE/FIRAS). Peak near 1 mm, microwave radiation. Log–log axes: Planck curves for all temperatures are the same shape, shifted along the dashed Wien line.' },
      { name: 'human body', T: 310, axes: 'lin', desc: 'At 310 K you radiate about 500 W/m², peaked near 9 µm in the thermal infrared (net loss is smaller because the room radiates back, M = σ(T⁴ − T_U⁴)). Nothing reaches the visible: you need a thermal camera to see it.' },
      { name: 'candle', T: 1850, axes: 'lin', desc: 'Soot particles in a flame at about 1850 K: only the short-wavelength tail of the curve reaches the visible, from the red end. The flame looks yellow-orange, but more than 99 % of its radiation is infrared.' },
      { name: 'light bulb', T: 2700, axes: 'lin', desc: 'A tungsten filament at 2700 K ("warm white"). The peak is at about 1.07 µm, in the infrared; only about 8 % of the power is visible light, which is why incandescent bulbs were banned as inefficient.' },
      { name: 'Sun', T: 5772, axes: 'lin', desc: 'The solar photosphere, T_eff = 5772 K: the peak sits in the visible (about 500 nm) and the colour is almost white. About 45 % of the power falls in the visible band (380–780 nm), and our eyes are tuned to exactly this window.' },
      { name: 'Rigel (blue star)', T: 12000, axes: 'lin', desc: 'A blue supergiant at about 12 000 K: the peak moves into the UV and the visible part is the long-wavelength tail, falling toward red. The colour is blue-white; even an infinitely hot body would look pale blue, never violet.' }
    ],
    photo: [
      { name: 'Caesium, violet light', metal: 'Cs', lam: 400, inten: 60, U: 0, desc: 'hν = 3.10 eV against W_A = 2.14 eV: every electron leaves with up to 0.96 eV. Drag U below zero on the I(U) curve: the current vanishes at U = −U₀ = −0.96 V.' },
      { name: 'below threshold', metal: 'Cu', lam: 520, inten: 100, U: 1, desc: 'Copper (W_A = 4.65 eV) under bright green light (2.38 eV per photon): not a single electron, however high the intensity. The threshold is a frequency, not an intensity. Slide λ below 267 nm.' },
      { name: 'stopping voltage', metal: 'Na', lam: 400, inten: 70, U: -(HC_EVNM / 400 - 2.36), desc: 'Sodium at 400 nm with exactly U = −U₀: the fastest electrons just fail to reach the anode and turn back. Measuring U₀ for several frequencies gives Millikan\'s straight line with slope h.' },
      { name: 'UV on zinc', metal: 'Zn', lam: 200, inten: 60, U: 0.5, desc: 'Zinc needs ultraviolet: 200 nm photons carry 6.2 eV, leaving up to 1.9 eV of kinetic energy. This is Hallwachs\' original 1888 experiment: a charged zinc plate discharges under UV light.' },
      { name: 'dim but blue', metal: 'K', lam: 405, inten: 8, U: 0, desc: 'Very weak violet light on potassium: few photons, so few electrons, but each one is just as fast as with bright light, and the first one appears immediately. Classically, a weak wave would need a long time to accumulate the work function.' }
    ],
    compton: [
      { name: 'X-rays (Mo-Kα, 71 pm)', lam: 71e-12, th: 90, desc: 'Compton\'s own experiment (1923): Mo-Kα X-rays on graphite, observed at 90°. The shift is λ_C = 2.43 pm, only 3.4 % of λ, but clearly resolved by a crystal spectrometer next to the unshifted line.' },
      { name: 'back-scattering', lam: 71e-12, th: 180, desc: 'At θ = 180° the photon bounces straight back: Δλ = 2λ_C = 4.85 pm, the largest possible shift, and the electron recoils forward with the maximum energy (the Compton edge in γ spectra).' },
      { name: 'γ-rays (Cs-137, 662 keV)', lam: HC_EVNM / 661657 * 1e-9, th: 120, desc: 'A 662 keV γ photon from Cs-137 has λ = 1.87 pm < λ_C: now the shift is larger than λ itself and the electron takes most of the energy. Compton scattering dominates γ absorption in matter.' },
      { name: 'E = m_e c²', lam: LAMC, th: 90, desc: 'A photon whose energy equals the electron rest energy (511 keV, λ = λ_C, as from e⁺e⁻ annihilation). At 90° it keeps exactly half its energy: E′ = E/2.' },
      { name: 'grazing (10°)', lam: 71e-12, th: 10, desc: 'Small angles barely change the photon: Δλ ∝ θ²/2. The electron is kicked almost sideways (φ close to 90°) with little energy.' }
    ],
    laser: [
      { name: 'four-level, 4× threshold', sys: 'four', f: 4, desc: 'The laser has just been switched on: the inversion overshoots, the photon number explodes in a spike, the inversion collapses, and after a few damped relaxation oscillations it clamps exactly at the threshold value.' },
      { name: 'four-level, below threshold', sys: 'four', f: 0.7, desc: 'Below threshold the gain cannot beat the resonator losses: only spontaneous emission, in all directions, and a tiny output. The inversion grows in proportion to the pump.' },
      { name: 'ruby (three-level)', sys: 'three', f: 2, desc: 'Maiman\'s ruby laser (1960): the lower laser level is the ground state, so more than half of all atoms must be pumped up before there is any inversion. The threshold is about 20 times higher than for the four-level system.' },
      { name: 'ruby, weak pump', sys: 'three', w: 0.2155, desc: 'The same weak pump that drives a four-level laser far above threshold leaves ruby with a negative inversion: most atoms still sit in the ground state and absorb the laser light.' },
      { name: 'far above threshold', sys: 'four', f: 10, desc: 'Ten times threshold: the inversion is still clamped at the same value, and every additional pumped atom ends up as a laser photon. Output rises linearly with the pump above the kink (slope efficiency).' }
    ]
  };
  var INTRO = {
    bb: 'A hot body glows with a spectrum that depends only on its temperature. Planck could explain it only by assuming that the cavity modes exchange energy in quanta hν; the classical Rayleigh–Jeans law diverges in the UV.',
    photo: 'Light falling on a metal knocks out electrons. Their maximum energy is set by the frequency of the light, their number by its intensity: each photon hands its whole energy hν to one electron.',
    compton: 'An X-ray photon bounces off a free electron like a billiard ball. Energy and momentum conservation fix the wavelength shift, which depends only on the scattering angle.',
    laser: 'Pump atoms into an upper level faster than they decay, and one photon clones itself by stimulated emission into an avalanche. Rate equations for populations and photon number, integrated live.'
  };

  /* ---- small helpers ------------------------------------------------------ */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sig(v, n) { return String(Number(v.toPrecision(n || 3))); }
  function expm1(x) { return Math.expm1 ? Math.expm1(x) : Math.exp(x) - 1; }
  var PREF = [['E', 1e18], ['P', 1e15], ['T', 1e12], ['G', 1e9], ['M', 1e6], ['k', 1e3], ['', 1], ['m', 1e-3], ['µ', 1e-6], ['n', 1e-9], ['p', 1e-12], ['f', 1e-15]];
  /* value with an SI prefix: si(5.02e-7, 'm') -> "502 nm" */
  function si(v, unit, d) {
    if (!isFinite(v)) return '—';
    if (v === 0) return '0 ' + unit;
    var a = Math.abs(v), i;
    for (i = 0; i < PREF.length; i++) if (a >= PREF[i][1] * 0.99995) return sig(v / PREF[i][1], d || 3) + ' ' + PREF[i][0] + unit;
    return v.toExponential(2) + ' ' + unit;
  }
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  function pow10(e) { var s = String(e), o = '10', i; for (i = 0; i < s.length; i++) o += SUP[s[i]] || s[i]; return o; }
  function niceUp(v) {
    var e = Math.floor(Math.log(v) / Math.LN10), p = Math.pow(10, e), m = v / p, st = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10], i;
    for (i = 0; i < st.length; i++) if (m <= st[i] * 1.0001) return st[i] * p;
    return 10 * p;
  }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function rgba(rgb, a) { return O.rgbCss(rgb, a); }
  /* spectral colour: O.lambdaRGB, except beyond 650 nm where its CIE fit drifts
     toward orange/olive (x̄ decays too fast in the far red); there we fade the
     650 nm colour into pure red and dim it toward the end of the visible */
  function lamRGB(lam) {
    if (lam <= 650) return O.lambdaRGB(lam);
    var a = O.lambdaRGB(650), t = clamp((lam - 650) / 35, 0, 1), f = lam > 700 ? Math.max(0.3, 0.3 + 0.7 * (780 - lam) / 80) : 1;
    return [(a[0] + (1 - a[0]) * t) * f, a[1] * (1 - t) * f, (a[2] + (0.04 - a[2]) * t) * f];
  }
  function lamCss(lam, a) { return O.rgbCss(lamRGB(lam), a); }
  /* colour of light of wavelength lam (nm), also outside the visible */
  function lightRGB(lam) {
    if (lam < 380) return [0.62, 0.38, 1];
    if (lam > 780) return [0.62, 0.08, 0.08];
    return lamRGB(lam);
  }
  /* the same colour, made readable as text / thin lines on the current theme */
  function lightText(lam) {
    var c = OV.col(), r = lightRGB(lam), m = Math.max(r[0], r[1], r[2]) || 1;
    r = [r[0] / m, r[1] / m, r[2] / m];
    if (c.light) return rgba([r[0] * 0.72, r[1] * 0.72, r[2] * 0.72], 1);
    return rgba([0.25 + 0.75 * r[0], 0.25 + 0.75 * r[1], 0.25 + 0.75 * r[2]], 1);
  }
  /* sine wave packet centred at (x, y) travelling along angle ang (canvas radians) */
  function packet(x, y, ang, L, half, amp, color, width, phase) {
    var ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux, pts = [], s;
    var step = Math.max(0.8, Math.min(2, L / 8));
    for (s = -half; s <= half; s += step) {
      var e = s / (half * 0.62), a = amp * Math.exp(-e * e) * Math.sin(2 * Math.PI * s / L + (phase || 0));
      pts.push([x + ux * s + nx * a, y + uy * s + ny * a]);
    }
    OV.poly(pts, color, width || 2);
  }
  function inRect(r, x, y) { return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function insideClip(r) { var ctx = OV.ctx; ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); }

  /* =========================================================================
   * physics
   * ====================================================================== */
  /* ---- black body --------------------------------------------------------- */
  function bNu(nu, Tk) { var x = HP * nu / (KB * Tk); if (x > 700) return 0; return 2 * HP * nu * nu * nu / (C0 * C0) / expm1(x); }
  function rjNu(nu, Tk) { return 2 * nu * nu * KB * Tk / (C0 * C0); }
  function wienNu(nu, Tk) { return 2 * HP * nu * nu * nu / (C0 * C0) * Math.exp(-HP * nu / (KB * Tk)); }
  /* fraction of σT⁴ emitted below wavelength lam (m): 15/π⁴ ∫_x^∞ t³/(eᵗ − 1) dt, x = hc/(λk_BT) */
  function fracBelow(lam, Tk) {
    var x = HP * C0 / (lam * KB * Tk);
    if (x > 200) return 0;
    var a = x, n = 600, h = 60 / n, s = 0, i;
    for (i = 0; i <= n; i++) {
      var t = a + i * h, f = t < 1e-12 ? 0 : t * t * t / expm1(t);
      s += f * (i === 0 || i === n ? 1 : (i % 2 ? 4 : 2));
    }
    return clamp(15 / Math.pow(Math.PI, 4) * s * h / 3, 0, 1);
  }
  var bandCache = {};
  function bands(Tk) {
    var key = Tk.toPrecision(5);
    if (bandCache[key]) return bandCache[key];
    var uv = fracBelow(380e-9, Tk), vis = Math.max(0, fracBelow(780e-9, Tk) - uv);
    return (bandCache[key] = { uv: uv, vis: vis, ir: Math.max(0, 1 - uv - vis) });
  }
  /* π ∫ B_λ dλ by Simpson in ln λ (used by the self-test against σT⁴) */
  function sbIntegral(Tk) {
    var lm = BW / Tk, a = Math.log(lm * 0.02), b = Math.log(lm * 400), n = 2000, h = (b - a) / n, s = 0, i;
    for (i = 0; i <= n; i++) {
      var l = Math.exp(a + i * h), f = O.planckLam(l, Tk) * l;
      s += f * (i === 0 || i === n ? 1 : (i % 2 ? 4 : 2));
    }
    return Math.PI * s * h / 3;
  }
  /* perceived colour: chromaticity of the Planck spectrum at full brightness,
     plus a glow factor from the absolute luminance (red heat starts ≈ 800 K) */
  var colCache = {}, Y750 = null, Y1500 = null;
  function lumY(Tk) { return O.spectrumXYZ(function (l) { return O.planckLam(l * 1e-9, Tk); }, 5)[1]; }
  function bodyColour(Tk) {
    var key = Tk.toPrecision(4);
    if (colCache[key]) return colCache[key];
    if (Y750 === null) { Y750 = Math.log(lumY(720)) / Math.LN10; Y1500 = Math.log(lumY(1500)) / Math.LN10; }
    var xyz = O.spectrumXYZ(function (l) { return O.planckLam(l * 1e-9, Tk); }, 5), Y = xyz[1];
    var rgb = Y > 0 ? O.xyzToRGB([xyz[0] / Y, 1, xyz[2] / Y], 1) : [0, 0, 0];
    var g = Y > 0 ? clamp((Math.log(Y) / Math.LN10 - Y750) / (Y1500 - Y750), 0, 1) : 0;
    g = g * g * (3 - 2 * g);
    return (colCache[key] = { rgb: rgb, glow: g });
  }

  /* ---- photoeffect --------------------------------------------------------- */
  function photonE(lamNm) { return HC_EVNM / lamNm; }            /* eV */
  function eMax(lamNm, W) { return photonE(lamNm) - W; }          /* E_kin,max = hν − W_A (eV), < 0: no emission */
  /* Emission model: E uniform on [0, E_max], direction Lambert (pdf ∝ cos α).
     An electron reaches the anode (plane-parallel field) when its normal
     energy E cos²α exceeds the retarding energy −eU. */
  var ANG = (function () {
    var n = 64, c2 = [], w = [], ws = 0, i;
    for (i = 0; i < n; i++) { var a = -Math.PI / 2 + Math.PI * (i + 0.5) / n, c = Math.cos(a); c2.push(c * c); w.push(c); ws += c; }
    for (i = 0; i < n; i++) w[i] /= ws;
    return { c2: c2, w: w };
  })();
  function collected(U, Em) {
    if (!(Em > 0)) return 0;
    if (U >= 0) return 1;
    var u = -U, s = 0, i;
    for (i = 0; i < ANG.c2.length; i++) { var ex = Em * ANG.c2[i]; if (ex > u) s += ANG.w[i] * (1 - u / ex); }
    return s;
  }
  function current(U, lamNm, W, inten) { return (inten / 100) * collected(U, eMax(lamNm, W)); }

  /* ---- Compton -------------------------------------------------------------- */
  function compton(lam, th) {
    var dl = LAMC * (1 - Math.cos(th)), lp = lam + dl;
    var E = HC_EVNM / (lam * 1e9), Ep = HC_EVNM / (lp * 1e9);
    var p = 1, pp = lam / lp;                                    /* momenta in units of the incident p */
    var pex = p - pp * Math.cos(th), pey = -pp * Math.sin(th);
    return { dl: dl, lp: lp, E: E, Ep: Ep, Te: E - Ep, pp: pp, pex: pex, pey: pey, pe: Math.sqrt(pex * pex + pey * pey),
      phi: Math.atan2(-pey, pex), pc: E };                       /* p·c in eV */
  }

  /* ---- laser rate equations -----------------------------------------------
     Time unit τ₂₁ = 1 (upper-level lifetime). Populations are fractions of all
     atoms, N is the photon number per atom in the lasing mode.
       four-level: E₀ ground, E₁ lower laser, E₂ upper laser, E₃ pump band
       three-level: E₁ ground = lower laser, E₂ upper laser, E₃ pump band
       dN/dt = B N (n₂ − n₁) − N/t₀ + β n₂/τ₂₁                              */
  var LP = { t32: 0.02, t21: 1, t10: 0.02, t0: 0.02, B: 1000, beta: 1e-4 };
  var DTH = 1 / (LP.B * LP.t0);                                   /* threshold inversion 1/(B t₀) = 0.05 */
  function wTh(sys) {
    if (sys === 'four') return DTH / ((LP.t21 - LP.t10) - DTH * (LP.t32 + LP.t21 + LP.t10));
    return (1 + DTH) / (LP.t21 - DTH * (LP.t21 + LP.t32));
  }
  function ground(sys) { return sys === 'four' ? [1, 0, 0, 0, 0] : [0, 1, 0, 0, 0]; }
  function deriv(sys, W, y, d, beta) {
    var stim = LP.B * y[4] * (y[2] - y[1]);
    if (sys === 'four') {
      d[3] = W * y[0] - y[3] / LP.t32;
      d[2] = y[3] / LP.t32 - y[2] / LP.t21 - stim;
      d[1] = y[2] / LP.t21 + stim - y[1] / LP.t10;
      d[0] = y[1] / LP.t10 - W * y[0];
    } else {
      d[0] = 0;
      d[3] = W * y[1] - y[3] / LP.t32;
      d[2] = y[3] / LP.t32 - y[2] / LP.t21 - stim;
      d[1] = -W * y[1] + y[2] / LP.t21 + stim;
    }
    d[4] = stim - y[4] / LP.t0 + beta * y[2] / LP.t21;
  }
  var K1 = [0, 0, 0, 0, 0], K2 = [0, 0, 0, 0, 0], K3 = [0, 0, 0, 0, 0], K4 = [0, 0, 0, 0, 0], YT = [0, 0, 0, 0, 0];
  function rk4(sys, W, y, dt, beta) {
    var i;
    deriv(sys, W, y, K1, beta);
    for (i = 0; i < 5; i++) YT[i] = y[i] + 0.5 * dt * K1[i];
    deriv(sys, W, YT, K2, beta);
    for (i = 0; i < 5; i++) YT[i] = y[i] + 0.5 * dt * K2[i];
    deriv(sys, W, YT, K3, beta);
    for (i = 0; i < 5; i++) YT[i] = y[i] + dt * K3[i];
    deriv(sys, W, YT, K4, beta);
    for (i = 0; i < 5; i++) y[i] += dt / 6 * (K1[i] + 2 * K2[i] + 2 * K3[i] + K4[i]);
    if (y[4] < 0) y[4] = 0;
  }
  function integrate(sys, W, y, tEnd, dt, beta) { var n = Math.ceil(tEnd / dt), i; for (i = 0; i < n; i++) rk4(sys, W, y, tEnd / n, beta); return y; }
  /* steady-state populations for a given stimulated rate s = B·N */
  function atoms(sys, W, s) {
    if (sys === 'four') {
      var a = (1 + s * LP.t10) / (1 / LP.t21 + s), n0 = 1 / (1 + W * LP.t32 + W * LP.t10 + W * a);
      return [n0, W * n0 * LP.t10, W * n0 * a, W * n0 * LP.t32];
    }
    var b = (W + s) / (1 / LP.t21 + s), n1 = 1 / (1 + W * LP.t32 + b);
    return [0, n1, n1 * b, W * n1 * LP.t32];
  }
  /* exact stationary solution: bisection on log N of the photon balance */
  function steady(sys, W) {
    function f(N) { var n = atoms(sys, W, LP.B * N); return LP.B * N * (n[2] - n[1]) - N / LP.t0 + LP.beta * n[2] / LP.t21; }
    var lo = -16, hi = 2, i;
    for (i = 0; i < 64; i++) { var mid = 0.5 * (lo + hi); if (f(Math.pow(10, mid)) > 0) lo = mid; else hi = mid; }
    var N = Math.pow(10, 0.5 * (lo + hi)), n = atoms(sys, W, LP.B * N);
    return { N: N, n: n, inv: n[2] - n[1], P: N / LP.t0 };
  }
  var PREF_P = {};
  function pRef(sys) { if (!PREF_P[sys]) PREF_P[sys] = steady(sys, 3 * wTh(sys)).P; return PREF_P[sys]; }
  var curveCache = {};
  function pumpCurves(sys, xmax) {
    var key = sys + '|' + xmax;
    if (curveCache[key]) return curveCache[key];
    var P = [], I = [], I0 = [], n = 160, i;
    for (i = 0; i <= n; i++) {
      var W = xmax * i / n, st = steady(sys, Math.max(W, 1e-9)), a0 = atoms(sys, W, 0);
      P.push([W, st.P / pRef(sys)]); I.push([W, 100 * st.inv]); I0.push([W, 100 * (a0[2] - a0[1])]);
    }
    return (curveCache[key] = { P: P, I: I, I0: I0 });
  }
  function laserRestart() { S.y = ground(S.sys); S.lt = 0; S.hist = []; }

  /* =========================================================================
   * layout
   * ====================================================================== */
  var LAY = null, GR1 = null, GR2 = null, GRS = null;
  function layout() {
    var W = OV.W, H = OV.H, top = OV.topInset(64), bot = 48, wide = W >= 940;
    var sc, g1, g2, f = S.view === 'bb' ? 0.56 : 0.5;
    if (wide) {
      var gw = Math.max(300, Math.min(420, W * 0.33)), avail = H - top - bot - 12;
      sc = { x: 14, y: top, w: W - gw - 40, h: H - top - bot };
      g1 = { x: W - gw - 14, y: top, w: gw, h: Math.round(avail * f) };
      g2 = { x: g1.x, y: g1.y + g1.h + 12, w: gw, h: avail - g1.h };
    } else {
      var gh = Math.max(210, (H - top - bot) * 0.4);
      sc = { x: 14, y: top, w: W - 28, h: H - top - bot - gh - 10 };
      g1 = { x: 14, y: sc.y + sc.h + 10, w: (W - 40) / 2, h: gh };
      g2 = { x: g1.x + g1.w + 12, y: g1.y, w: W - 28 - g1.w - 12, h: gh };
    }
    LAY = { sc: sc, g1: g1, g2: g2, wide: wide };
    return LAY;
  }

  /* =========================================================================
   * view 1: black body
   * ====================================================================== */
  var frozenAx = null;
  function bbAxes() {
    if (frozenAx) return frozenAx;
    var Tk = S.T, u, pk;
    if (!S.freq) {
      if (S.axes === 'log') return { log: true, xs: 1e-6, ys: 1e-6, xr: [0.01, 1e5], yr: [1e-14, 1e13], xl: T('wavelength λ'), yl: 'B_λ (W·m⁻²·sr⁻¹·µm⁻¹)' };
      var lm = BW / Tk, xhi = niceUp(4.2 * lm);
      u = xhi <= 4.01e-6 ? ['nm', 1e-9] : xhi <= 4.01e-3 ? ['µm', 1e-6] : ['mm', 1e-3];
      pk = O.planckLam(lm, Tk) * u[1];
      var pf = wPrefix(pk);
      return { log: false, xs: u[1], ys: u[1] / pf[1], xr: [0, xhi / u[1]], yr: [0, niceUp(1.12 * pk / pf[1])], xl: T('wavelength λ') + ' (' + u[0] + ')', yl: 'B_λ (' + pf[0] + 'W·m⁻²·sr⁻¹·' + u[0] + '⁻¹)' };
    }
    if (S.axes === 'log') return { log: true, xs: 1, ys: 1e12, xr: [1e9, 3e16], yr: [1e-12, 1e10], xl: T('frequency ν'), yl: 'B_ν (W·m⁻²·sr⁻¹·THz⁻¹)' };
    var nm = NU_W * Tk, xh = niceUp(3.3 * nm / 1e12);
    pk = bNu(nm, Tk) * 1e12;
    var pf2 = wPrefix(pk);
    return { log: false, xs: 1e12, ys: 1e12 / pf2[1], xr: [0, xh], yr: [0, niceUp(1.12 * pk / pf2[1])], xl: T('frequency ν') + ' (THz)', yl: 'B_ν (' + pf2[0] + 'W·m⁻²·sr⁻¹·THz⁻¹)' };
  }
  /* SI prefix that keeps the peak value between 1 and 1000 */
  function wPrefix(v) { var i; for (i = 0; i < PREF.length; i++) if (v >= PREF[i][1] * 0.999) return PREF[i]; return PREF[PREF.length - 1]; }
  function bbVal(kind, x, Tk, ax) {
    var v;
    if (!S.freq) {
      var l = x * ax.xs; if (!(l > 0)) return NaN;
      v = kind === 'p' ? O.planckLam(l, Tk) : kind === 'rj' ? O.rayleighJeans(l, Tk) : O.wienApprox(l, Tk);
    } else {
      var nu = x * ax.xs; if (!(nu > 0)) return NaN;
      v = kind === 'p' ? bNu(nu, Tk) : kind === 'rj' ? rjNu(nu, Tk) : wienNu(nu, Tk);
    }
    return Math.min(v * ax.ys, ax.yr[1] * 50);
  }
  function bbPeak(Tk, ax) {
    if (!S.freq) { var lm = BW / Tk; return [lm / ax.xs, O.planckLam(lm, Tk) * ax.ys]; }
    var nm = NU_W * Tk; return [nm / ax.xs, bNu(nm, Tk) * ax.ys];
  }
  function lamFmtLog(v) {                                   /* tick label for µm on log axes */
    var m = v * 1e-6;
    return m < 1e-6 ? sig(m * 1e9) + ' nm' : m < 1e-3 ? sig(m * 1e6) + ' µm' : m < 1e-2 ? sig(m * 1e3) + ' mm' : sig(m * 1e2) + ' cm';
  }
  function nuFmtLog(v) { return si(v, 'Hz', 2); }
  function tempCol(Tk, a) {
    var c = OV.col(), bc = bodyColour(Tk);
    if (bc.glow < 0.25) return c.light ? 'rgba(90,100,120,' + a + ')' : 'rgba(150,160,180,' + a + ')';
    var r = bc.rgb;
    if (c.light) r = [r[0] * 0.6, r[1] * 0.6, r[2] * 0.6];
    return rgba(r, a);
  }
  function drawBB() {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc, ax = bbAxes(), Tk = S.T, i, j;
    var curves = [];
    curves.push({ fn: function () { return NaN; }, width: 0, color: c.text, label: T('Planck') + '  T = ' + sig(Tk, 4) + ' K' });
    var pins = S.pins.slice(0, 8);
    for (i = 0; i < pins.length; i++) (function (Tp) {
      curves.push({ fn: function (x) { return bbVal('p', x, Tp, ax); }, color: tempCol(Tp, 0.8), width: 1.5, n: ax.log ? 500 : 360 });
    })(pins[i]);
    if (S.rj) curves.push({ fn: function (x) { return bbVal('rj', x, Tk, ax); }, color: c.pink, dash: [7, 5], width: 1.8, label: T('Rayleigh–Jeans'), n: ax.log ? 500 : 400 });
    if (S.wien) curves.push({ fn: function (x) { return bbVal('w', x, Tk, ax); }, color: c.accent2, dash: [2, 4], width: 2, label: T('Wien approximation'), n: ax.log ? 500 : 400 });
    if (S.locus) {
      var lp = [];
      for (j = -0.6; j <= 5.6; j += 0.02) { var pk = bbPeak(Math.pow(10, j), ax); if (pk[1] <= ax.yr[1] * 20) lp.push(pk); }
      curves.push({ pts: lp, color: c.warn, dash: [6, 5], width: 1.3, label: S.freq ? 'ν_max = 2.821 k_BT/h' : 'λ_max·T = b' });
    }
    var yt = null;
    if (ax.log) { yt = []; for (j = Math.ceil(Math.log(ax.yr[0]) / Math.LN10); j <= Math.log(ax.yr[1]) / Math.LN10; j++) if (j % 3 === 0) yt.push(Math.pow(10, j)); }
    var P = GRS = OV.plot(sc, {
      title: T('Planck spectrum of a black body'), xr: ax.xr, yr: ax.yr, logx: ax.log, logy: ax.log, xlabel: ax.xl, ylabel: ax.yl,
      curves: curves, yticks: yt, padL: ax.log ? 52 : 50,
      xfmt: ax.log ? (S.freq ? nuFmtLog : lamFmtLog) : null,
      yfmt: ax.log ? function (v) { return pow10(Math.round(Math.log(v) / Math.LN10)); } : null,
      legendAt: S.freq ? [0.99, 0.02] : [0.99, 0.02]
    });
    /* rainbow fill under the visible part of the current curve */
    insideClip({ x: P.x0, y: P.y0, w: P.x1 - P.x0, h: P.y1 - P.y0 });
    var px, ybot = P.y1;
    for (px = Math.floor(P.x0); px < P.x1; px++) {
      var xv = P.iX(px + 0.5), lam = (S.freq ? C0 / (xv * ax.xs) : xv * ax.xs) * 1e9;
      if (!(lam >= 380 && lam <= 780)) continue;
      var yv = bbVal('p', xv, Tk, ax), py = P.Y(yv);
      ctx.fillStyle = lamCss(lam, c.light ? 0.5 : 0.42);
      if (isFinite(py) && py < ybot) ctx.fillRect(px, py, 1.15, ybot - py);
      ctx.fillStyle = lamCss(lam, 1);
      ctx.fillRect(px, ybot - 7, 1.15, 7);
    }
    /* the current Planck curve, drawn on top with a soft glow */
    var pts = [], n = 600;
    for (i = 0; i <= n; i++) {
      var xx = ax.log ? Math.pow(10, Math.log(ax.xr[0]) / Math.LN10 + (Math.log(ax.xr[1] / ax.xr[0]) / Math.LN10) * i / n) : ax.xr[0] + (ax.xr[1] - ax.xr[0]) * i / n;
      var yy = bbVal('p', xx, Tk, ax);
      pts.push(isFinite(yy) && (!ax.log || yy > 0) ? [P.X(xx), P.Y(yy)] : null);
    }
    OV.poly(pts, tempCol(Tk, c.light ? 0.35 : 0.3), 8);
    OV.poly(pts, c.text, 2.6);
    /* pinned peaks and labels */
    for (i = 0; i < pins.length; i++) {
      var pp = bbPeak(pins[i], ax), ppx = P.X(pp[0]), ppy = P.Y(pp[1]);
      if (ppx > P.x0 && ppx < P.x1 && ppy > P.y0 + 6) { OV.dot(ppx, ppy, 3, tempCol(pins[i], 1)); OV.text(sig(pins[i], 4) + ' K', ppx + 6, ppy - 9, tempCol(pins[i], 1), 11, 'left', 'middle', '700'); }
    }
    ctx.restore();
    /* visible label above the strip */
    var xa = S.freq ? P.X(C0 / 780e-9 / ax.xs) : P.X(380e-9 / ax.xs), xb = S.freq ? P.X(C0 / 380e-9 / ax.xs) : P.X(780e-9 / ax.xs);
    if (Math.max(xa, xb) > P.x0 + 10 && Math.min(xa, xb) < P.x1 - 10) {
      var xm = clamp((xa + xb) / 2, P.x0 + 30, P.x1 - 30);
      OV.pill(T('visible'), xm, ybot - 17, c.text, 10.5, 'center', 0.7);
    }
    /* Wien peak marker */
    var pkc = bbPeak(Tk, ax), pX = P.X(pkc[0]), pY = P.Y(pkc[1]);
    if (pX >= P.x0 && pX <= P.x1) {
      OV.line(pX, Math.max(pY, P.y0), pX, P.y1, c.warn, 1.2, [3, 3]);
      OV.dot(pX, pY, 5, c.warn, c.bg);
      var plab = S.freq ? 'ν_max = ' + si(NU_W * Tk, 'Hz') : 'λ_max = ' + si(BW / Tk, 'm');
      OV.pill(plab, pX + (pX > P.x1 - 150 ? -10 : 10), Math.max(P.y0 + 14, pY - 16), c.warn, 12, pX > P.x1 - 150 ? 'right' : 'left');
    }
    /* UV catastrophe label where Rayleigh–Jeans leaves the frame */
    if (S.rj) {
      var yh = ax.yr[1], xc;
      if (!S.freq) xc = Math.pow(2 * C0 * KB * Tk * ax.ys / yh, 0.25) / ax.xs;
      else xc = Math.sqrt(yh * C0 * C0 / (2 * KB * Tk * ax.ys)) / ax.xs;
      var xpx = P.X(xc);
      if (xpx > P.x0 && xpx < P.x1) {
        var right = xpx > P.x0 + 300;
        OV.pill(T('Rayleigh–Jeans → ∞: ultraviolet catastrophe'), xpx + (right ? -8 : 8), P.y0 + (right ? 16 : 84), c.pink, 11.5, right ? 'right' : 'left');
      }
    }
    drawBody(LAY.g1);
    drawPower(LAY.g2);
  }
  function drawBody(r) {
    var c = OV.col(), ctx = OV.ctx, Tk = S.T, bc = bodyColour(Tk), rgb = bc.rgb, g = bc.glow;
    OV.card(r.x, r.y, r.w, r.h, T('Colour of the glowing body'));
    var sky = { x: r.x + 12, y: r.y + 28, w: r.w - 24, h: r.h - 40 };
    ctx.fillStyle = '#05070b'; OV.rrect(sky.x, sky.y, sky.w, sky.h, 7); ctx.fill();
    ctx.save(); OV.rrect(sky.x, sky.y, sky.w, sky.h, 7); ctx.clip();
    var cx = sky.x + sky.w / 2, cy = sky.y + sky.h * 0.42, R = Math.max(16, Math.min(sky.w * 0.2, sky.h * 0.24));
    /* faint background stars */
    for (var k = 0; k < 40; k++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.35 * hash(k + 7)) + ')'; ctx.fillRect(sky.x + hash(k) * sky.w, sky.y + hash(k + 99) * sky.h, 1.2, 1.2); }
    if (g > 0.01) {
      var halo = ctx.createRadialGradient(cx, cy, R * 0.7, cx, cy, R * 3.2);
      halo.addColorStop(0, rgba(rgb, 0.55 * g)); halo.addColorStop(0.35, rgba(rgb, 0.18 * g)); halo.addColorStop(1, rgba(rgb, 0));
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 3.2, 0, 2 * Math.PI); ctx.fill();
    }
    /* the disc: dark body colour blended into the glow colour, with limb darkening */
    var dark = [0.13, 0.12, 0.13], mid = [dark[0] + (rgb[0] - dark[0]) * g, dark[1] + (rgb[1] - dark[1]) * g, dark[2] + (rgb[2] - dark[2]) * g];
    var core = [Math.min(1, mid[0] + 0.25 * g), Math.min(1, mid[1] + 0.25 * g), Math.min(1, mid[2] + 0.25 * g)];
    var disc = ctx.createRadialGradient(cx - R * 0.15, cy - R * 0.15, R * 0.1, cx, cy, R);
    disc.addColorStop(0, rgba(core, 1)); disc.addColorStop(0.75, rgba(mid, 1)); disc.addColorStop(1, rgba([mid[0] * 0.7, mid[1] * 0.7, mid[2] * 0.7], 1));
    ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.fill();
    if (g < 0.3) {                                      /* invisible to the eye: a thermal-camera ring */
      ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,120,80,' + (0.5 * (1 - g)) + ')'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, R + 7, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
    var lm = BW / Tk, cls = lm < 380e-9 ? 'peak in the UV' : lm < 780e-9 ? 'peak in the visible' : lm < 1e-3 ? 'peak in the infrared' : 'peak in the microwave range';
    var ty = Math.min(sky.y + sky.h - 44, cy + R * 1.25 + 26);
    OV.text('T = ' + sig(Tk, 4) + ' K', cx, ty, '#f2f4f8', 18, 'center', 'middle', '700');
    var sub = g < 0.02 ? (lm > 1e-3 ? T('invisible: radiates microwaves') : T('invisible: radiates in the infrared')) : g < 0.35 ? T('dull red glow (Draper point ≈ 800 K)') : T('colour temperature') + ' · ' + T(cls);
    OV.text(sub, cx, ty + 22, '#aab3c5', 11.5, 'center', 'middle', '600');
    if (g >= 0.02 && g < 0.35) OV.text(T(cls), cx, ty + 38, '#7f8aa0', 11, 'center', 'middle', '600');
  }
  function drawPower(r) {
    var c = OV.col(), ctx = OV.ctx, Tk = S.T, b = bands(Tk);
    if (r.h < 90) return;
    OV.card(r.x, r.y, r.w, r.h, T('Where does the power go?'));
    var bx = r.x + 14, bw = r.w - 28, by = r.y + 34, bh = 20, x = bx;
    ctx.save(); OV.rrect(bx, by, bw, bh, 5); ctx.clip();
    ctx.fillStyle = c.panel2; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = c.violet; ctx.fillRect(x, by, bw * b.uv, bh); x += bw * b.uv;
    var wv = bw * b.vis;
    if (wv > 0.3) { var gr = ctx.createLinearGradient(x, 0, x + wv, 0), s; for (s = 0; s <= 8; s++) gr.addColorStop(s / 8, lamCss(390 + 50 * s)); ctx.fillStyle = gr; ctx.fillRect(x, by, wv, bh); }
    x += wv;
    ctx.fillStyle = c.light ? '#b0412e' : '#c4553f'; ctx.fillRect(x, by, bw * b.ir, bh);
    ctx.restore();
    function pc(v) { return v < 1e-4 ? (v > 0 ? '< 0.01 %' : '0 %') : (100 * v < 1 ? (100 * v).toFixed(2) : (100 * v).toFixed(1)) + ' %'; }
    var ly = by + bh + 14;
    OV.text('UV ' + pc(b.uv), bx, ly, c.violet, 11.5, 'left', 'middle', '700');
    OV.text(T('visible') + ' ' + pc(b.vis), bx + bw / 2, ly, c.good, 11.5, 'center', 'middle', '700');
    OV.text('IR ' + pc(b.ir), bx + bw, ly, c.light ? '#b0412e' : '#ff8a6b', 11.5, 'right', 'middle', '700');
    var lines = [
      ['M = σT⁴ = ' + si(SIG * Math.pow(Tk, 4), 'W/m²'), T('per m² of surface'), c.text],
      ['λ_max = b/T = ' + si(BW / Tk, 'm'), 'b = 2.898 mm·K', c.warn],
      ['hc/λ_max = ' + si(HC_EVNM / (BW / Tk * 1e9), 'eV') + ' = 4.97 k_BT', T('photon at the peak'), c.accent2]
    ];
    var yy = ly + 26, k;
    for (k = 0; k < lines.length && yy < r.y + r.h - 12; k++) {
      OV.text(lines[k][0], bx, yy, lines[k][2], 12.5, 'left', 'middle', '700', true);
      if (yy + 15 < r.y + r.h - 6) OV.text(lines[k][1], bx, yy + 15, c.muted, 10.5, 'left', 'middle', '600');
      yy += 36;
    }
  }

  /* =========================================================================
   * view 2: photoelectric effect
   * ====================================================================== */
  function photoGeo() {
    var sc = LAY.sc, ew = Math.max(140, Math.min(185, sc.w * 0.24));
    var m = { x: sc.x, y: sc.y, w: sc.w - ew - 10, h: sc.h };
    var en = { x: sc.x + sc.w - ew, y: sc.y, w: ew, h: sc.h };
    var tw = Math.min(m.w * 0.8, 520), th = Math.min(m.h * 0.42, 230);
    var cx = m.x + m.w * 0.5, cy = m.y + Math.max(th / 2 + 96, m.h * 0.43);
    var catX = cx - tw * 0.3, anX = cx + tw * 0.3, half = th * 0.32;
    var lamp = [catX + (anX - catX) * 0.62, cy - th / 2 - 52];
    return { m: m, en: en, tw: tw, th: th, cx: cx, cy: cy, catX: catX, anX: anX, half: half, gap: anX - catX, lamp: lamp, wireY: Math.min(m.y + m.h - 34, cy + th / 2 + 62) };
  }
  var KAPPA = 1.15;                                               /* gap widths per second at 1 eV */
  function photoStep(dt) {
    var G = photoGeo(), Mt = metal(), Em = eMax(S.lam, Mt.W), i;
    /* new photons: rate ∝ intensity */
    S.acc += dt * 26 * S.inten / 100;
    while (S.acc >= 1) {
      S.acc -= 1;
      S.phot.push({ f: 0, sx: (Math.random() - 0.5) * 14, ty: (Math.random() * 2 - 1) * G.half * 0.78, ph: Math.random() * 6 });
    }
    for (i = S.phot.length - 1; i >= 0; i--) {
      var p = S.phot[i]; p.f += dt / 0.55;
      if (p.f >= 1) {
        S.phot.splice(i, 1);
        if (Em > 0 && Math.random() < 0.85) {
          var E = Em * Math.random(), a = Math.asin(2 * Math.random() - 1), v = KAPPA * Math.sqrt(E);
          S.el.push({ u: 0.001, v: p.ty / G.gap, vu: v * Math.cos(a), vv: 0.3 * v * Math.sin(a) });
        } else S.fl.push({ x: G.catX, y: G.cy + p.ty, age: 0, kind: 'abs' });
      }
    }
    var au = KAPPA * KAPPA * S.U / 2, sub = 4, k;
    for (i = S.el.length - 1; i >= 0; i--) {
      var e = S.el[i], gone = false;
      for (k = 0; k < sub; k++) { var h = dt / sub; e.vu += au * h; e.u += e.vu * h; e.v += e.vv * h; }
      if (e.u >= 1) { S.fl.push({ x: G.anX, y: G.cy + e.v * G.gap, age: 0, kind: 'hit' }); gone = true; }
      else if (e.u < 0) gone = true;
      else if (Math.abs(e.v * G.gap) > G.th * 0.46) gone = true;
      if (gone) S.el.splice(i, 1);
    }
    for (i = S.fl.length - 1; i >= 0; i--) { S.fl[i].age += dt; if (S.fl[i].age > 0.35) S.fl.splice(i, 1); }
    S.wt += dt;
  }
  function drawPhoto() {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc, G = photoGeo(), Mt = metal(), Em = eMax(S.lam, Mt.W), i;
    var lrgb = lightRGB(S.lam), lcol = lightText(S.lam);
    OV.card(sc.x, sc.y, sc.w, sc.h, '');
    /* tube (capsule) */
    var tx = G.cx - G.tw / 2, ty = G.cy - G.th / 2;
    ctx.fillStyle = c.glass; OV.rrect(tx, ty, G.tw, G.th, G.th / 2); ctx.fill();
    ctx.strokeStyle = c.glassEdge; ctx.lineWidth = 2; ctx.stroke();
    OV.text(T('vacuum'), G.cx, ty + G.th - 14, c.muted, 11, 'center', 'middle', '600');
    /* light beam cone from the lamp to the cathode face */
    var Lx = G.lamp[0], Ly = G.lamp[1], ia = S.inten / 100;
    if (ia > 0) {
      ctx.fillStyle = rgba(lrgb, 0.05 + 0.16 * ia);
      ctx.beginPath(); ctx.moveTo(Lx - 8, Ly); ctx.lineTo(Lx + 8, Ly); ctx.lineTo(G.catX, G.cy + G.half * 0.8); ctx.lineTo(G.catX, G.cy - G.half * 0.8); ctx.closePath(); ctx.fill();
    }
    /* force on the electrons between the plates */
    if (Math.abs(S.U) > 0.02) {
      var na = Math.min(5, 1 + Math.round(Math.abs(S.U) * 1.5)), dir = S.U > 0 ? 1 : -1, ac = c.light ? 'rgba(40,60,100,0.28)' : 'rgba(170,190,230,0.22)';
      for (i = 0; i < na; i++) {
        var yy = G.cy - G.half * 0.9 + G.half * 1.8 * (i + 0.5) / na, x0 = G.catX + G.gap * 0.3, x1 = G.catX + G.gap * 0.7;
        if (dir > 0) OV.arrow(x0, yy, x1, yy, ac, 1.5, 8); else OV.arrow(x1, yy, x0, yy, ac, 1.5, 8);
      }
      OV.text(T('F on e⁻'), G.catX + G.gap * 0.5, G.cy + G.half + 8, c.muted, 10.5, 'center', 'middle', '600');
    }
    /* cathode (metal plate) and anode */
    var mg = ctx.createLinearGradient(G.catX - 14, 0, G.catX, 0);
    mg.addColorStop(0, c.light ? '#8a929e' : '#5c6470'); mg.addColorStop(1, c.light ? '#d5dbe4' : '#c7ced8');
    ctx.fillStyle = mg; OV.rrect(G.catX - 14, G.cy - G.half, 14, 2 * G.half, 3); ctx.fill();
    ctx.fillStyle = c.light ? '#7b8494' : '#9aa3b2'; OV.rrect(G.anX, G.cy - G.half, 7, 2 * G.half, 2); ctx.fill();
    OV.text(T('cathode') + ' (' + Mt.k + ')', G.catX - 7, G.cy - G.half - 12, c.text, 11.5, 'center', 'middle', '700');
    OV.text(T('anode'), G.anX + 3, G.cy - G.half - 12, c.text, 11.5, 'center', 'middle', '700');
    /* lamp */
    var glow = ctx.createRadialGradient(Lx, Ly, 2, Lx, Ly, 34);
    glow.addColorStop(0, rgba(lrgb, 0.25 + 0.6 * ia)); glow.addColorStop(1, rgba(lrgb, 0));
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(Lx, Ly, 34, 0, 2 * Math.PI); ctx.fill();
    OV.dot(Lx, Ly, 9, lcol, c.bg);
    var ltag = T('lamp') + '  λ = ' + Math.round(S.lam) + ' nm' + (S.lam < 380 ? ' (UV)' : S.lam > 780 ? ' (IR)' : '');
    OV.pill(ltag, Lx + 16, Ly - 4, lcol, 12, 'left');
    /* photons */
    insideClip(G.m);
    var tx1 = G.catX;
    for (i = 0; i < S.phot.length; i++) {
      var p = S.phot[i], sx = Lx + p.sx, sy = Ly, ex = tx1 + 4, ey = G.cy + p.ty;
      var px = sx + (ex - sx) * p.f, py = sy + (ey - sy) * p.f, ang = Math.atan2(ey - sy, ex - sx);
      packet(px, py, ang, 6, 9, 3.2, lcol, 1.8, p.ph - S.wt * 30);
    }
    /* electrons */
    for (i = 0; i < S.el.length; i++) {
      var e = S.el[i], exx = G.catX + e.u * G.gap, eyy = G.cy + e.v * G.gap;
      OV.line(exx, eyy, exx - e.vu * G.gap * 0.05, eyy - e.vv * G.gap * 0.05, c.accent2, 1.4);
      OV.dot(exx, eyy, 3.4, c.accent2, c.bg);
    }
    for (i = 0; i < S.fl.length; i++) {
      var fl = S.fl[i], a = 1 - fl.age / 0.35;
      ctx.beginPath(); ctx.arc(fl.x, fl.y, 3 + 9 * (1 - a), 0, 2 * Math.PI);
      ctx.strokeStyle = fl.kind === 'hit' ? 'rgba(76,201,240,' + a + ')' : rgba(lrgb, 0.7 * a); ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.restore();
    if (!(Em > 0) && ia > 0) OV.pill(T('no emission: hν < W_A'), G.catX + G.gap / 2, G.cy, c.bad, 12.5, 'center');
    /* external circuit: wires, source U, ammeter, and the flowing current */
    var wy = G.wireY, wc = c.light ? '#55606f' : '#8792a5';
    OV.poly([[G.catX - 7, G.cy + G.half], [G.catX - 7, wy], [G.anX + 3, wy], [G.anX + 3, G.cy + G.half]], wc, 1.8);
    var bxs = G.cx - G.tw * 0.16, axm = G.cx + G.tw * 0.16;
    ctx.fillStyle = c.panel; ctx.fillRect(bxs - 10, wy - 16, 20, 32);
    var plusLeft = S.U < 0;                                     /* U < 0: anode negative, + on the cathode side */
    OV.line(bxs - 5, wy - (plusLeft ? 15 : 8), bxs - 5, wy + (plusLeft ? 15 : 8), c.text, plusLeft ? 2 : 4);
    OV.line(bxs + 5, wy - (plusLeft ? 8 : 15), bxs + 5, wy + (plusLeft ? 8 : 15), c.text, plusLeft ? 4 : 2);
    OV.arrow(bxs - 14, wy + 14, bxs + 16, wy - 16, c.muted, 1.2, 7);
    OV.text('+', plusLeft ? bxs - 14 : bxs + 14, wy - 20, c.text, 12, 'center', 'middle', '700');
    OV.pill('U = ' + (S.U >= 0 ? '+' : '−') + Math.abs(S.U).toFixed(2) + ' V', bxs, wy + 30, S.U < 0 ? c.orange : c.good, 12, 'center');
    var I = current(S.U, S.lam, Mt.W, S.inten);
    ctx.fillStyle = c.panel; ctx.beginPath(); ctx.arc(axm, wy, 17, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = c.text; ctx.lineWidth = 1.6; ctx.stroke();
    var na2 = -Math.PI * 0.8 + Math.PI * 0.6 * Math.min(1, I);
    OV.line(axm, wy + 6, axm + Math.cos(na2) * 13, wy + 6 + Math.sin(na2) * 13, c.bad, 1.8);
    OV.text('A', axm, wy + 7, c.muted, 9, 'center', 'middle', '700');
    OV.pill('I = ' + I.toFixed(3), axm, wy + 30, c.accent2, 12, 'center');
    /* conduction electrons drifting through the wire (anode → cathode outside) */
    var nd = Math.round(16 * I), Lw1 = wy - (G.cy + G.half), Lw2 = G.anX + 3 - (G.catX - 7), Ltot = 2 * Lw1 + Lw2;
    for (i = 0; i < nd; i++) {
      var s = ((i / nd + S.wt * 0.25) % 1) * Ltot, qx, qy;
      if (s < Lw1) { qx = G.anX + 3; qy = G.cy + G.half + s; }
      else if (s < Lw1 + Lw2) { qx = G.anX + 3 - (s - Lw1); qy = wy; }
      else { qx = G.catX - 7; qy = wy - (s - Lw1 - Lw2); }
      OV.dot(qx, qy, 2.2, c.accent2);
    }
    drawEnergy(G.en, Mt, Em);
    drawIU(LAY.g1, Mt);
    drawMillikan(LAY.g2, Mt);
  }
  function drawEnergy(r, Mt, Em) {
    var c = OV.col(), ctx = OV.ctx, hv = photonE(S.lam);
    OV.card(r.x, r.y, r.w, r.h, T('Energy balance'));
    var top = r.y + 44, bot = r.y + r.h - 120, Emx = 7.2;
    function EY(e) { return bot - (bot - top) * Math.min(e, Emx) / Emx; }
    var x1 = r.x + 26, x2 = r.x + r.w * 0.5, bw = r.w * 0.3;
    OV.line(r.x + 12, bot, r.x + r.w - 12, bot, c.line2, 1.2);
    /* photon energy */
    OV.arrow(x1, bot, x1, EY(hv), lightText(S.lam), 4, 12);
    OV.text('hν', x1 + 10, EY(hv) + 6, c.text, 12, 'left', 'middle', '700');
    /* work function + kinetic energy, stacked */
    ctx.fillStyle = c.light ? 'rgba(90,100,120,0.35)' : 'rgba(150,160,180,0.3)';
    ctx.fillRect(x2, EY(Mt.W), bw, bot - EY(Mt.W));
    OV.text('W_A', x2 + bw / 2, (EY(Mt.W) + bot) / 2, c.text, 11.5, 'center', 'middle', '700');
    if (Em > 0) {
      ctx.fillStyle = c.light ? 'rgba(20,150,100,0.45)' : 'rgba(70,209,158,0.45)';
      ctx.fillRect(x2, EY(hv), bw, EY(Mt.W) - EY(hv));
      if (EY(Mt.W) - EY(hv) > 14) OV.text('E_kin', x2 + bw / 2, (EY(hv) + EY(Mt.W)) / 2, c.text, 11, 'center', 'middle', '700');
      OV.line(x1 + 4, EY(hv), x2 + bw, EY(hv), c.muted, 1, [3, 3]);
    } else {
      OV.line(x1 + 4, EY(hv), x2 + bw, EY(hv), c.bad, 1.2, [3, 3]);
    }
    /* retarding barrier: electrons need E_kin > e|U| */
    if (S.U < 0) {
      var yb = EY(Mt.W - S.U);
      OV.line(x2 - 6, yb, x2 + bw + 6, yb, c.orange, 2, [5, 3]);
      OV.text('e|U|', x2 + bw + 8, yb, c.orange, 11, 'left', 'middle', '700');
    }
    var ly = bot + 18, rows = [
      ['hν = ' + hv.toFixed(2) + ' eV', lightText(S.lam)],
      ['W_A = ' + Mt.W.toFixed(2) + ' eV', c.muted],
      ['E_kin,max = ' + (Em > 0 ? Em.toFixed(2) + ' eV' : '—'), c.good]
    ];
    if (S.U < 0) rows.push(['e|U| = ' + (-S.U).toFixed(2) + ' eV', c.orange]);
    for (var i = 0; i < rows.length; i++) OV.text(rows[i][0], r.x + 12, ly + 18 * i, rows[i][1] === c.muted ? c.text : rows[i][1], 11.5, 'left', 'middle', '700', true);
    if (S.U < 0 && Em > 0 && r.h > 360) OV.text('E_kin < e|U|: ' + T('turns back'), r.x + 12, ly + 18 * rows.length + 4, c.muted, 10.5, 'left', 'middle', '600');
  }
  function drawIU(r, Mt) {
    var c = OV.col(), Em = eMax(S.lam, Mt.W), U0 = Em > 0 ? Em : NaN;
    var curves = [{ fn: function (U) { return current(U, S.lam, Mt.W, S.inten); }, color: c.accent2, width: 2.4, label: T('this intensity'), n: 400 }];
    if (S.half) curves.push({ fn: function (U) { return current(U, S.lam, Mt.W, S.inten / 2); }, color: c.accent2, width: 1.4, dash: [5, 4], label: T('half intensity'), n: 400 });
    var vl = [{ x: S.U, color: c.warn, dash: [1, 0], width: 2 }];
    if (isFinite(U0) && U0 < 5) vl.push({ x: -U0, color: c.pink });
    var I = current(S.U, S.lam, Mt.W, S.inten);
    GR1 = OV.plot(r, {
      title: T('Photocurrent I(U)'), xr: [-5, 3], yr: [0, 1.12], xlabel: T('anode voltage U (V)'), ylabel: T('I (rel.)'),
      curves: curves, vlines: vl, markers: [{ x: S.U, y: I, color: c.warn }], legendAt: [0.02, 0.05],
      hlines: S.inten > 0 && Em > 0 ? [{ y: S.inten / 100, color: c.muted, dash: [2, 4] }] : null
    });
    if (S.inten > 0 && Em > 0) OV.text(T('saturation') + ' I_sat ∝ ' + T('intensity'), GR1.x1 - 6, GR1.Y(S.inten / 100) - 9, c.muted, 10.5, 'right', 'middle', '600');
    if (isFinite(U0) && U0 < 5) OV.pill('−U₀ = −' + U0.toFixed(2) + ' V', GR1.X(-U0) - 4, GR1.y1 - 14, c.pink, 11, 'right');
    var ux = clamp(GR1.X(S.U) + 6, GR1.x0, GR1.x1 - 80);
    OV.pill('U = ' + S.U.toFixed(2) + ' V', ux, GR1.y0 + (ux < GR1.x0 + 130 ? 56 : 12), c.warn, 11, 'left');
  }
  var MCOL = null;
  function metalCol(i) { var c = OV.col(); return [c.accent2, c.good, c.warn, c.orange, c.pink, c.violet][i]; }
  function drawMillikan(r, Mt) {
    var c = OV.col(), ctx = OV.ctx, i;
    var curves = [];
    for (i = 0; i < METALS.length; i++) (function (m, i) {
      var cur = m.k === Mt.k, nu0 = m.W / H_EVS / 1e14;
      curves.push({ pts: [[0, -m.W], [nu0, 0]], color: metalCol(i), width: cur ? 1.6 : 1, dash: [3, 4] });
      curves.push({ pts: [[nu0, 0], [16, 16e14 * H_EVS - m.W]], color: metalCol(i), width: cur ? 3 : 1.3 });
    })(METALS[i], i);
    var nu = C0 / (S.lam * 1e-9) / 1e14, Em = eMax(S.lam, Mt.W);
    GR2 = OV.plot(r, {
      title: T('Millikan: e·U₀ = hν − W_A'), xr: [0, 16], yr: [-6, 5], xlabel: T('frequency ν (10¹⁴ Hz)'), ylabel: 'e·U₀ (eV)',
      curves: curves, legend: false, xticks: [0, 2, 4, 6, 8, 10, 12, 14, 16],
      bands: [{ x0: C0 / 780e-9 / 1e14, x1: C0 / 380e-9 / 1e14, color: c.light ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.035)' }],
      vlines: [{ x: nu, color: c.warn, dash: [1, 0], width: 1.5 }]
    });
    /* spectrum strip on the frequency axis */
    var x0 = GR2.X(C0 / 780e-9 / 1e14), x1 = GR2.X(C0 / 380e-9 / 1e14), px;
    for (px = Math.floor(x0); px < x1; px++) { var lam = C0 / (GR2.iX(px + 0.5) * 1e14) * 1e9; ctx.fillStyle = lamCss(lam); ctx.fillRect(px, GR2.y1 - 5, 1.2, 5); }
    /* current point */
    if (Em > 0) OV.dot(GR2.X(nu), GR2.Y(Em), 5.5, c.warn, c.bg);
    else { OV.dot(GR2.X(nu), GR2.Y(0), 5, c.bg, c.warn); }
    OV.pill(Em > 0 ? 'eU₀ = ' + Em.toFixed(2) + ' eV' : T('no emission'), GR2.X(nu) + (GR2.X(nu) > GR2.x1 - 110 ? -9 : 9), GR2.Y(Math.max(0, Em)) - 14, c.warn, 11.5, GR2.X(nu) > GR2.x1 - 110 ? 'right' : 'left');
    /* compact legend: two columns of metals, bottom right (empty region) */
    var lw = 112, lh = 3 * 15 + 8, lx = GR2.x1 - lw - 6, lyy = GR2.y1 - lh - 10;
    ctx.fillStyle = c.light ? 'rgba(255,255,255,0.88)' : 'rgba(14,18,26,0.82)'; OV.rrect(lx, lyy, lw, lh, 6); ctx.fill();
    for (i = 0; i < METALS.length; i++) {
      var col = i % 2, row = Math.floor(i / 2), xx = lx + 8 + col * 56, yy = lyy + 11 + row * 15, cur = METALS[i].k === Mt.k;
      OV.line(xx, yy, xx + 12, yy, metalCol(i), cur ? 3 : 1.6);
      OV.text(METALS[i].k + ' ' + METALS[i].W, xx + 16, yy, cur ? c.text : c.muted, 10.5, 'left', 'middle', cur ? '700' : '600');
    }
    /* slope note */
    if (r.h > 200) OV.text(T('slope h = 4.14·10⁻¹⁵ eV·s for every metal'), GR2.x0 + 8, GR2.y0 + 10, c.muted, 10.5, 'left', 'middle', '600');
  }

  /* =========================================================================
   * view 3: Compton scattering
   * ====================================================================== */
  var CYC = 2.4;
  function comptonGeo() {
    var sc = LAY.sc;
    var R = Math.min(sc.w * 0.4, sc.h * 0.42);
    return { cx: sc.x + sc.w * 0.5, cy: sc.y + sc.h * 0.5 + 6, R: R };
  }
  function drawCompton() {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc, G = comptonGeo(), th = S.th * DEG, r = compton(S.cLam, th);
    OV.card(sc.x, sc.y, sc.w, sc.h, '');
    var cx = G.cx, cy = G.cy, R = G.R, phi = r.phi;
    var cIn = c.accent2, cOut = c.orange, cE = c.good;
    /* guide lines */
    OV.line(sc.x + 20, cy, cx, cy, c.line2, 1.2, [6, 5]);
    OV.line(cx, cy, cx + R * 1.05, cy, c.line2, 1, [2, 5]);
    var sx = Math.cos(-th), sy = Math.sin(-th);
    OV.line(cx, cy, cx + sx * R, cy + sy * R, rgba([1, 0.7, 0.33], 0.35), 1.4, [6, 5]);
    if (S.th > 0.2) OV.line(cx, cy, cx + Math.cos(phi) * R * 0.8, cy + Math.sin(phi) * R * 0.8, c.light ? 'rgba(20,150,100,0.35)' : 'rgba(70,209,158,0.35)', 1.4, [6, 5]);
    if (S.th > 1) OV.angleArc(cx, cy, 52, -th, 0, cOut, 'θ');
    if (S.th > 0.2 && S.th < 179.8) OV.angleArc(cx, cy, 70, 0, phi, cE, 'φ');
    /* animation */
    var tau = S.cT % CYC, Lin = 22, Lout = Lin * r.lp / S.cLam, amp = 13;
    var half = 3.2 * Lin, halfO = Math.max(3.2 * Lin, 2.6 * Lout);
    var startX = sc.x + 20 + half;
    insideClip(sc);                                    /* long wave packets must not run out of the card */
    if (tau < 1) {
      var hx = startX + (cx - half * 0.2 - startX) * tau;
      packet(hx, cy, 0, Lin, half, amp + 5, rgba([0.3, 0.8, 0.95], 0.18), 7, -tau * 30);
      packet(hx, cy, 0, Lin, half, amp, cIn, 2.6, -tau * 30);
      OV.dot(cx, cy, 8, c.light ? '#2f855a' : '#46d19e', c.bg);
      OV.text('e⁻', cx - 12, cy + 18, cE, 13, 'right', 'middle', '700');
    } else {
      var f = Math.min(1, tau - 1), fade = tau > 2 ? clamp(1 - (tau - 2) / (CYC - 2), 0, 1) : 1;
      var dOut = 20 + f * (R - 20), dEl = 10 + f * R * (0.25 + 0.6 * Math.min(1, r.pe / 2));
      ctx.globalAlpha = fade;
      packet(cx + sx * dOut, cy + sy * dOut, -th, Lout, halfO, amp + 5, rgba([1, 0.7, 0.33], 0.18), 7, -tau * 30);
      packet(cx + sx * dOut, cy + sy * dOut, -th, Lout, halfO, amp, cOut, 2.6, -tau * 30);
      var ex = cx + Math.cos(phi) * dEl, ey = cy + Math.sin(phi) * dEl;
      OV.line(cx, cy, ex, ey, c.light ? 'rgba(20,150,100,0.5)' : 'rgba(70,209,158,0.45)', 2);
      OV.dot(ex, ey, 8, c.light ? '#2f855a' : '#46d19e', c.bg);
      OV.text('e⁻', ex + 12, ey + 12, cE, 13, 'left', 'middle', '700');
      ctx.globalAlpha = 1;
      if (f < 0.25) { ctx.beginPath(); ctx.arc(cx, cy, 6 + 40 * f, 0, 2 * Math.PI); ctx.strokeStyle = rgba(c.light ? [0.2, 0.25, 0.35] : [1, 1, 1], (0.25 - f) * 2.4); ctx.lineWidth = 2; ctx.stroke(); }
    }
    ctx.restore();
    /* drag handle at the end of the scattered direction */
    OV.dot(cx + sx * R, cy + sy * R, 7, cOut, c.bg);
    /* labels */
    OV.pill(T('incident photon') + '  λ = ' + si(S.cLam, 'm') + ',  E = ' + si(r.E, 'eV'), sc.x + 16, sc.y + 20, cIn, 12, 'left');
    var lx = cx + sx * R, ly = cy + sy * R, right = sx > 0.2;
    OV.pill(T('scattered photon') + '  λ′ = ' + si(r.lp, 'm'), lx + (right ? -12 : 12), ly + (sy < -0.6 ? 0 : -20) + (sy > -0.3 ? -10 : 0), cOut, 12, right ? 'right' : 'left');
    OV.pill(T('recoil electron') + '  E_kin = ' + si(r.Te, 'eV'), sc.x + sc.w - 16, sc.y + sc.h - 22, cE, 12, 'right');
    OV.pill(T('drawn wavelength ∝ true λ′/λ'), sc.x + 16, sc.y + sc.h - 22, c.muted, 11, 'left', 0.6);
    drawDetector({ x: sc.x + 14, y: sc.y + sc.h - 40 - Math.min(150, sc.h * 0.26), w: Math.min(290, sc.w * 0.36), h: Math.min(150, sc.h * 0.26) }, r);
    drawMomentum(LAY.g1, r);
    drawLamPlot(LAY.g2, r);
  }
  /* what Compton measured: the spectrum at angle θ shows the unshifted line
     (photons scattered by tightly bound electrons, whole atom recoils) and the
     shifted line at λ′ */
  function drawDetector(r, cr) {
    var c = OV.col(), lpm = S.cLam * 1e12, lc = LAMC * 1e12, w = 0.09 * lc, lp = cr.lp * 1e12;
    var xa = Math.max(0, lpm - 0.8 * lc), xb = lpm + 2.8 * lc;
    function line(x, x0, a) { var u = (x - x0) / w; return a * Math.exp(-0.5 * u * u); }
    var P = OV.plot(r, {
      title: T('Spectrum at the detector (angle θ)') + ' · λ (pm)', xr: [xa, xb], yr: [0, 1.25], ylabel: '', padL: 14, padB: 26,
      yticks: [], legend: false,
      curves: [{ fn: function (x) { return line(x, lpm, 0.45) + line(x, lp, 1); }, color: c.orange, width: 2, n: 500, fill: c.light ? 'rgba(194,94,0,0.15)' : 'rgba(255,180,84,0.15)' }],
      vlines: [{ x: lpm, color: c.accent2, dash: [3, 3] }]
    });
    if (P.X(lp) - P.X(lpm) > 26) OV.text('λ', P.X(lpm), P.Y(0.45) - 10, c.accent2, 12, 'center', 'middle', '700');
    OV.text(P.X(lp) - P.X(lpm) > 26 ? 'λ′' : 'λ′ ≈ λ', P.X(lp), P.Y(1) - 10, c.orange, 12, 'center', 'middle', '700');
  }
  function drawMomentum(r, cr) {
    var c = OV.col(), ctx = OV.ctx, th = S.th * DEG;
    OV.card(r.x, r.y, r.w, r.h, T('Momentum conservation  p = p′ + p_e'));
    var eb = 58, box = { x: r.x + 22, y: r.y + 40, w: r.w - 44, h: r.h - 40 - eb - 14 };
    /* points in units of p: O = (0,0), P = (1,0), P′ = pp (cosθ, sinθ) (y up) */
    var P1 = [1, 0], P2 = [cr.pp * Math.cos(th), cr.pp * Math.sin(th)];
    var xs = [0, P1[0], P2[0]], ys = [0, P1[1], P2[1]];
    var xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs), ymin = Math.min.apply(null, ys), ymax = Math.max.apply(null, ys);
    var sc = Math.min(box.w / Math.max(0.3, xmax - xmin), box.h / Math.max(0.3, ymax - ymin));
    var ox = box.x + (box.w - (xmax - xmin) * sc) / 2 - xmin * sc, oy = box.y + box.h - (box.h - (ymax - ymin) * sc) / 2 + ymin * sc;
    function Pp(p) { return [ox + p[0] * sc, oy - p[1] * sc]; }
    var o = Pp([0, 0]), a = Pp(P1), b = Pp(P2);
    OV.arrow(o[0], o[1], a[0], a[1], c.accent2, 3, 13);
    OV.arrow(o[0], o[1], b[0], b[1], c.orange, 3, 13);
    OV.arrow(b[0], b[1], a[0], a[1], c.good, 3, 13);
    OV.dot(o[0], o[1], 3, c.text);
    OV.text('p', (o[0] + a[0]) / 2, o[1] + 14, c.accent2, 13, 'center', 'middle', '700');
    var mbx = (o[0] + b[0]) / 2, mby = (o[1] + b[1]) / 2;
    OV.text('p′', mbx - 12, mby - 4, c.orange, 13, 'right', 'middle', '700');
    OV.text('p_e', (b[0] + a[0]) / 2 + 10, (b[1] + a[1]) / 2 - 4, c.good, 13, 'left', 'middle', '700');
    /* energy bar: E = E′ + E_kin */
    var by = r.y + r.h - eb + 4, bx = r.x + 14, bw = r.w - 28, f = cr.Ep / cr.E;
    OV.text(T('Energy') + ':  E = E′ + E_kin,e', bx, by, c.muted, 11, 'left', 'middle', '700');
    ctx.fillStyle = c.orange; ctx.fillRect(bx, by + 10, bw * f, 14);
    ctx.fillStyle = c.good; ctx.fillRect(bx + bw * f, by + 10, bw * (1 - f), 14);
    OV.text('E′ ' + (100 * f).toFixed(1) + ' %', bx, by + 36, c.orange, 11, 'left', 'middle', '700');
    OV.text('E_kin ' + (100 * (1 - f)).toFixed(1) + ' %', bx + bw, by + 36, c.good, 11, 'right', 'middle', '700');
  }
  function drawLamPlot(r, cr) {
    var c = OV.col(), lpm = S.cLam * 1e12, lc = LAMC * 1e12;
    GR2 = OV.plot(r, {
      title: T('Scattered wavelength λ′(θ)'), xr: [0, 180], yr: [Math.max(0, lpm - 0.5 * lc), lpm + 2.5 * lc],
      xlabel: T('scattering angle θ (°)'), ylabel: 'λ′ (pm)', xticks: [0, 30, 60, 90, 120, 150, 180],
      curves: [{ fn: function (t) { return lpm + lc * (1 - Math.cos(t * DEG)); }, color: c.orange, width: 2.4 }],
      hlines: [{ y: lpm, color: c.accent2, dash: [5, 4] }, { y: lpm + 2 * lc, color: c.muted, dash: [2, 4] }],
      vlines: [{ x: S.th, color: c.warn, dash: [1, 0], width: 1.5 }],
      markers: [{ x: S.th, y: cr.lp * 1e12, color: c.warn }]
    });
    OV.text('λ = ' + sig(lpm, 4) + ' pm', GR2.x1 - 6, GR2.Y(lpm) + 10, c.accent2, 11, 'right', 'middle', '700');
    OV.text('λ + 2λ_C', GR2.x0 + 6, GR2.Y(lpm + 2 * lc) - 9, c.muted, 11, 'left', 'middle', '700');
    /* Δλ bracket at the current angle */
    var X = GR2.X(S.th), y0 = GR2.Y(lpm), y1 = GR2.Y(cr.lp * 1e12);
    if (y0 - y1 > 12) {
      var bxp = X + (S.th > 140 ? -16 : 16);
      OV.arrow(bxp, y0, bxp, y1, c.warn, 1.5, 7); OV.arrow(bxp, y1, bxp, y0, c.warn, 1.5, 7);
      OV.text('Δλ = ' + sig(cr.dl * 1e12, 4) + ' pm', bxp + (S.th > 140 ? -6 : 6), (y0 + y1) / 2, c.warn, 11.5, S.th > 140 ? 'right' : 'left', 'middle', '700');
    }
  }

  /* =========================================================================
   * view 4: laser
   * ====================================================================== */
  function laserStep(dtTau) {
    if (!S.y) laserRestart();
    var n = Math.max(1, Math.ceil(dtTau / 0.002)), i;
    for (i = 0; i < n; i++) rk4(S.sys, S.pump, S.y, dtTau / n, LP.beta);
    S.lt += dtTau;
    S.hist.push([S.lt, (S.y[2] - S.y[1]) / DTH, S.y[4] / LP.t0 / pRef(S.sys)]);
    while (S.hist.length && S.hist[0][0] < S.lt - 8.5) S.hist.shift();
  }
  function laserCol(a) { return lamCss(S.sys === 'four' ? 633 : 694, a); }
  function drawLaser() {
    var c = OV.col(), sc = LAY.sc;
    if (!S.y) laserRestart();
    var narrow = sc.w < 620;
    var lw = Math.round(narrow ? Math.min(sc.w, Math.max(sc.w * 0.56, 300)) : sc.w * 0.46), lv = { x: sc.x, y: sc.y, w: lw, h: sc.h };
    var rx = sc.x + lw + 10, rw = sc.w - lw - 10;
    drawLevels(lv);
    if (rw < 160) { drawPumpPlots(); return; }
    if (S.cavity && sc.h > 420 && rw > 260) {
      var ch = Math.round(sc.h * 0.42);
      drawCavity({ x: rx, y: sc.y, w: rw, h: ch });
      drawTrace({ x: rx, y: sc.y + ch + 10, w: rw, h: sc.h - ch - 10 });
    } else drawTrace({ x: rx, y: sc.y, w: rw, h: sc.h });
    drawPumpPlots();
  }
  function largestRemainder(fr, N) {
    var out = [], rem = [], s = 0, i;
    for (i = 0; i < fr.length; i++) { var v = Math.max(0, fr[i]) * N, f = Math.floor(v); out.push(f); rem.push([v - f, i]); s += f; }
    rem.sort(function (a, b) { return b[0] - a[0]; });
    for (i = 0; s < N && i < rem.length; i++, s++) out[rem[i][1]]++;
    return out;
  }
  function drawLevels(r) {
    var c = OV.col(), ctx = OV.ctx, four = S.sys === 'four', y = S.y, i, k;
    OV.card(r.x, r.y, r.w, r.h, T(four ? 'Four-level system' : 'Three-level system'));
    var lv = four
      ? [{ lab: 'E₀', f: 0, n: y[0], role: 'ground state' }, { lab: 'E₁', f: 0.2, n: y[1], role: 'lower laser level' }, { lab: 'E₂', f: 0.64, n: y[2], role: 'upper laser level' }, { lab: 'E₃', f: 0.93, n: y[3], role: 'pump band' }]
      : [{ lab: 'E₁', f: 0, n: y[1], role: 'ground = lower laser level' }, { lab: 'E₂', f: 0.64, n: y[2], role: 'upper laser level' }, { lab: 'E₃', f: 0.93, n: y[3], role: 'pump band' }];
    var tight = r.w < 360, top = r.y + 76, bot = r.y + r.h - 48, lx0 = r.x + (tight ? 64 : 76), lx1 = r.x + r.w - (tight ? 74 : 92);
    function LY(f) { return bot - f * (bot - top); }
    var NAT = 60, cnt = largestRemainder(lv.map(function (l) { return l.n; }), NAT);
    var inv = y[2] - y[1], stimR = LP.B * y[4] * Math.max(0, inv), spR = y[2] / LP.t21, stimFrac = stimR / (stimR + spR + 1e-12);
    var lc = laserCol(1), dotW = (lx1 - lx0) * 0.6, cap = Math.max(6, Math.floor(dotW / 8));
    var upper = four ? 2 : 1, lower = four ? 1 : 0, xt = lx0 + (lx1 - lx0) * 0.8;
    for (i = 0; i < lv.length; i++) {
      var L = lv[i], yy = LY(L.f), isUp = i === upper, isPump = i === lv.length - 1;
      OV.line(lx0, yy, lx1, yy, isUp ? lc : c.text, isUp ? 2.4 : 1.8);
      OV.text(L.lab, r.x + 14, yy, c.text, 14, 'left', 'middle', '700');
      OV.text(T(L.role), xt - 14, yy + 11, c.muted, 10.5, 'right', 'middle', '600');
      /* atoms as dots */
      var dc = isUp ? lc : isPump ? c.violet : (c.light ? '#56627a' : '#9aa6bd');
      for (k = 0; k < cnt[i]; k++) {
        var row = Math.floor(k / cap), col = k % cap;
        var dx = lx0 + 6 + col * 8 + (row % 2) * 4, dy = yy - 5 - row * 7.5;
        OV.dot(dx, dy, 3, dc);
      }
      /* population bar */
      var bx = lx1 + 8, bwid = r.x + r.w - 12 - bx;
      ctx.fillStyle = c.panel2; ctx.fillRect(bx, yy - 5, bwid, 10);
      ctx.fillStyle = dc; ctx.fillRect(bx, yy - 5, bwid * clamp(L.n, 0, 1), 10);
      OV.text((100 * L.n).toFixed(L.n < 0.1 ? 1 : 0) + ' %', bx + bwid, yy + 13, c.text, 10.5, 'right', 'middle', '700');
    }
    /* pump arrow (from the ground state to the pump band) */
    var xp = r.x + 50, y0 = LY(0), y3 = LY(0.93), pw = 1.5 + 4 * clamp(Math.log(S.pump / 0.005) / Math.log(2000), 0, 1);
    OV.arrow(xp, y0 - 4, xp, y3 + 3, c.violet, pw, 12);
    ctx.save(); ctx.translate(xp - 12, (y0 + y3) / 2); ctx.rotate(-Math.PI / 2);
    OV.text(T('pump') + ' W_p = ' + sig(S.pump, 3), 0, 0, c.violet, 11, 'center', 'middle', '700'); ctx.restore();
    /* transitions on the right */
    function wavyDown(x, ya, yb, col) {
      var pts = [], s, n = Math.max(6, Math.floor((yb - ya) / 3));
      for (s = 0; s <= n; s++) { var t = s / n; pts.push([x + 4 * Math.sin(t * 6 * Math.PI), ya + (yb - ya) * t]); }
      OV.poly(pts.slice(0, -2), col, 1.6); OV.arrow(pts[n - 3][0], pts[n - 3][1], x, yb, col, 1.6, 8);
    }
    var gcol = c.light ? '#6b7280' : '#9aa6bd';
    wavyDown(xt, LY(0.93) + 4, LY(0.64) - 4, gcol);
    OV.text(T('fast'), xt + 9, (LY(0.93) + LY(0.64)) / 2, c.muted, 10.5, 'left', 'middle', '600');
    if (four) { wavyDown(xt, LY(0.2) + 4, LY(0) - 4, gcol); OV.text(T('fast'), xt + 9, (LY(0.2) + LY(0)) / 2, c.muted, 10.5, 'left', 'middle', '600'); }
    var ylo = LY(lv[lower].f), yhi = LY(0.64);
    OV.arrow(xt, yhi + 4, xt, ylo - 4, lc, 3.2, 12);
    OV.text(T('laser') + ' ' + (four ? '633' : '694') + ' nm', xt + 9, (yhi + ylo) / 2 - 22, lc, 11, 'left', 'middle', '700');
    /* stimulated emission: one photon in, two identical out */
    var a = clamp(stimFrac * 1.2, 0, 1), cyc = (S.at * 0.9) % 1, ym = (yhi + ylo) / 2;
    if (a > 0.03) {
      ctx.globalAlpha = a;
      var xin = xt - 72 + 60 * Math.min(1, cyc * 2);
      if (cyc < 0.5) packet(xin, ym, 0, 9, 16, 5, lc, 2, -S.at * 20);
      else { var xo = xt + 6 + 60 * (cyc - 0.5) * 2; packet(xo, ym - 8, 0, 9, 16, 5, lc, 2, -S.at * 20); packet(xo, ym + 8, 0, 9, 16, 5, lc, 2, -S.at * 20); }
      ctx.globalAlpha = 1;
    }
    /* spontaneous emission: photons in random directions from E₂ */
    var sa = clamp((1 - stimFrac) * y[2] * 6, 0, 0.9);
    if (sa > 0.03) {
      ctx.globalAlpha = sa;
      var slot = Math.floor(S.at * 1.5);
      for (k = 0; k < 3; k++) {
        var hk = hash(slot * 7 + k), ang = hash(slot * 13 + k * 3) * 2 * Math.PI, ph = (S.at * 1.5) % 1;
        var sx0 = lx0 + 10 + hk * dotW * 0.9, sy0 = LY(0.64) - 6;
        packet(sx0 + Math.cos(ang) * (8 + 30 * ph), sy0 + Math.sin(ang) * (8 + 30 * ph), ang, 6, 9, 3, lc, 1.4, 0);
      }
      ctx.globalAlpha = 1;
    }
    var sl = T('stimulated') + ' ' + (100 * stimFrac).toFixed(0) + ' %  ·  ' + T('spontaneous') + ' ' + (100 * (1 - stimFrac)).toFixed(0) + ' %';
    OV.text(sl, r.x + 14, r.y + r.h - 18, c.muted, 11, 'left', 'middle', '600');
    var ipill = T('inversion') + ' n₂ − n₁ = ' + (inv >= 0 ? '+' : '−') + Math.abs(100 * inv).toFixed(1) + ' %   (' + T('threshold') + ' ' + (100 * DTH).toFixed(0) + ' %)';
    OV.pill(ipill, r.x + 12, r.y + 42, inv >= DTH * 0.98 ? c.good : inv > 0 ? c.warn : c.bad, 12, 'left');
  }
  var ATOMS = null;
  function drawCavity(r) {
    var c = OV.col(), ctx = OV.ctx, y = S.y, i;
    OV.card(r.x, r.y, r.w, r.h, r.w < 420 ? T('Resonator') : T('Resonator: photons bounce between the mirrors'));
    var mx0 = r.x + 26, mx1 = r.x + r.w - 64, cy = r.y + r.h / 2 + 10, hh = Math.max(16, Math.min(46, (r.h - 60) / 2));
    var lc = laserCol(1), P = y[4] / LP.t0 / pRef(S.sys);
    /* output beam */
    var oa = clamp(0.85 * P, 0, 0.9);
    if (oa > 0.01) {
      var gr = ctx.createLinearGradient(mx1, 0, r.x + r.w - 6, 0);
      gr.addColorStop(0, laserCol(oa)); gr.addColorStop(1, laserCol(0));
      ctx.fillStyle = gr; ctx.fillRect(mx1 + 3, cy - hh * 0.22, r.x + r.w - 9 - mx1, hh * 0.44);
    }
    /* gain medium */
    ctx.fillStyle = c.glass; OV.rrect(mx0 + 14, cy - hh * 0.62, mx1 - mx0 - 28, hh * 1.24, 6); ctx.fill();
    ctx.strokeStyle = c.glassEdge; ctx.lineWidth = 1; ctx.stroke();
    if (!ATOMS) { ATOMS = []; for (i = 0; i < 80; i++) ATOMS.push([hash(i * 3 + 1), hash(i * 5 + 2) - 0.5, hash(i * 7 + 3)]); }
    var nUp = S.sys === 'four' ? y[2] : y[2];
    for (i = 0; i < ATOMS.length; i++) {
      var A = ATOMS[i], ax = mx0 + 20 + A[0] * (mx1 - mx0 - 40), ay = cy + A[1] * hh * 1.05, ex = A[2] < nUp;
      if (ex) { OV.dot(ax, ay, 6, laserCol(0.25)); OV.dot(ax, ay, 2.6, lc); }
      else OV.dot(ax, ay, 2, c.light ? 'rgba(80,90,110,0.45)' : 'rgba(160,170,190,0.35)');
    }
    /* photons in the cavity */
    var Nshow = Math.min(130, Math.round(45 * y[4] / LP.t0 / pRef(S.sys)));
    for (i = 0; i < Nshow; i++) {
      var ph = ((S.at * 0.55 + i * 0.6180339887) % 1) * 2, fwd = ph < 1, xx = fwd ? ph : 2 - ph;
      var px = mx0 + 8 + xx * (mx1 - mx0 - 16), py = cy + ((i * 0.7548776662) % 1 - 0.5) * hh * 1.5;
      packet(px, py, fwd ? 0 : Math.PI, 5, 7, 2.4, lc, 1.5, 0);
    }
    /* mirrors */
    ctx.strokeStyle = c.text; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(mx0 + hh * 3, cy, hh * 3, Math.PI - 0.36, Math.PI + 0.36); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.setLineDash([3, 2]);
    ctx.beginPath(); ctx.arc(mx1 - hh * 3, cy, hh * 3, -0.36, 0.36); ctx.stroke(); ctx.setLineDash([]);
    OV.text(T('mirror R = 100 %'), mx0 - 4, cy + hh + 14, c.muted, 10, 'left', 'middle', '600');
    OV.text(T('output coupler'), mx1 + 8, cy + hh + 14, c.muted, 10, 'right', 'middle', '600');
    OV.text(T('output'), r.x + r.w - 10, cy - hh - 4, lc, 10.5, 'right', 'middle', '700');
    OV.text(T('excited atoms') + ' ' + (100 * nUp).toFixed(0) + ' %   ·   ' + T('photons') + ' N ∝ ' + sig(Math.max(P, 0), 2), r.x + 12, r.y + r.h - 12, c.muted, 10.5, 'left', 'middle', '600');
  }
  function drawTrace(r) {
    var c = OV.col(), h = S.hist, t1 = Math.max(S.lt, 6), t0 = t1 - 6, i;
    var inv = [], ph = [], mx = 2.2, mn = -0.4;
    for (i = 0; i < h.length; i++) if (h[i][0] >= t0 - 0.05) {
      inv.push([h[i][0], h[i][1]]); ph.push([h[i][0], h[i][2]]);
      if (h[i][2] > mx) mx = h[i][2];
      if (h[i][1] < mn) mn = h[i][1];
    }
    mx = Math.min(mx * 1.08, 8); mn = Math.max(mn * 1.05, -4);
    OV.plot(r, {
      title: r.w < 330 ? T('Switch-on') : T('Switch-on: inversion and photon number'), xr: [t0, t1], yr: [mn, mx], xlabel: T('time t (τ₂₁)'),
      curves: [{ pts: inv, color: c.good, width: 2, label: T('inversion / threshold') }, { pts: ph, color: laserCol(1), width: 2, label: T('photon number N (rel.)') }],
      hlines: [{ y: 1, color: c.good, dash: [4, 4] }], legendAt: [0.98, 0.04], padL: 38
    });
  }
  var pumpAx = 0;                                    /* W axis range held while the pump is dragged (cf. frozenAx) */
  function drawPumpPlots() {
    var c = OV.col(), wt = wTh(S.sys), xmax = pumpAx || niceUp(Math.max(4.5 * wt, 1.12 * S.pump)), other = S.sys === 'four' ? 'three' : 'four';
    var cv = pumpCurves(S.sys, xmax), co = pumpCurves(other, xmax), st = steady(S.sys, S.pump), lc = laserCol(1);
    var Pnow = S.y[4] / LP.t0 / pRef(S.sys);
    var pmax = 0, i; for (i = 0; i < cv.P.length; i++) pmax = Math.max(pmax, cv.P[i][1]);
    GR1 = OV.plot(LAY.g1, {
      title: T('Output power vs pump rate'), xr: [0, xmax], yr: [0, niceUp(Math.max(1.12 * pmax, 0.5))], xlabel: T('pump rate W_p·τ₂₁'), ylabel: T('P_out (rel.)'),
      curves: [{ pts: cv.P, color: lc, width: 2.6, label: T(S.sys === 'four' ? 'four-level' : 'three-level') }, { pts: co.P, color: c.muted, width: 1.4, dash: [5, 4], label: T(other === 'four' ? 'four-level' : 'three-level') }],
      vlines: [{ x: wt, color: c.pink, label: 'W_th = ' + sig(wt, 3) }, { x: S.pump, color: c.warn, dash: [1, 0], width: 1.4 }],
      markers: [{ x: S.pump, y: st.P / pRef(S.sys), color: c.warn }], legendAt: [0.02, 0.2]
    });
    if (S.pump <= xmax) OV.dot(GR1.X(S.pump), GR1.Y(Math.min(Pnow, GR1.iY(GR1.y0))), 4, c.bg, c.text);
    var four = S.sys === 'four', yr = four ? [0, 100 * DTH * 2.6] : [-100, 22];
    GR2 = OV.plot(LAY.g2, {
      title: T('Inversion n₂ − n₁ vs pump rate'), xr: [0, xmax], yr: yr, xlabel: T('pump rate W_p·τ₂₁'), ylabel: T('n₂ − n₁ (%)'),
      curves: [{ pts: cv.I0, color: c.muted, width: 1.4, dash: [5, 4], label: T('without laser (N = 0)') }, { pts: cv.I, color: c.good, width: 2.6, label: T('with laser') }],
      hlines: [{ y: 100 * DTH, color: c.pink, dash: [4, 4] }],
      vlines: [{ x: S.pump, color: c.warn, dash: [1, 0], width: 1.4 }],
      markers: [{ x: S.pump, y: 100 * st.inv, color: c.warn }], legendAt: four ? [0.02, 0.02] : [0.98, 0.98]
    });
    OV.text('1/(B t₀) = ' + (100 * DTH).toFixed(0) + ' %  ' + T('clamped'), GR2.x1 - 6, GR2.Y(100 * DTH) + (four ? 11 : -10), c.pink, 10.5, 'right', 'middle', '700');
  }

  /* =========================================================================
   * render + overlays + readout
   * ====================================================================== */
  function render() {
    if (state.mode !== 'photons') return;
    OV.begin(); layout();
    if (S.view === 'bb') drawBB();
    else if (S.view === 'photo') drawPhoto();
    else if (S.view === 'compton') drawCompton();
    else drawLaser();
    overlays();
  }
  function overlays() {
    var v = S.view;
    if (v === 'bb') {
      setFormula(T('Planck') + ': <b>B<sub>λ</sub>(λ,T) = (2hc²/λ⁵) · 1/(e<sup>hc/λk<sub>B</sub>T</sup> − 1)</b> &nbsp;·&nbsp; λ<sub>max</sub>·T = b &nbsp;·&nbsp; M = σT⁴');
      setStats(T('drag in the graph to move the peak (sets T) · wheel: change T'));
    } else if (v === 'photo') {
      setFormula(T('Einstein') + ': <b>E<sub>kin,max</sub> = hν − W<sub>A</sub> = e·U₀</b> &nbsp;·&nbsp; hν = ' + photonE(S.lam).toFixed(2) + ' eV, W<sub>A</sub> = ' + metal().W.toFixed(2) + ' eV');
      setStats(T('drag the I(U) curve to set U · drag the Millikan plot to set ν'));
    } else if (v === 'compton') {
      setFormula('Compton: <b>Δλ = λ′ − λ = (h/m<sub>e</sub>c)(1 − cos θ)</b> &nbsp;·&nbsp; λ<sub>C</sub> = h/m<sub>e</sub>c = 2.426 pm &nbsp;·&nbsp; p = h/λ');
      setStats(T('drag in the picture or the graph to set the scattering angle θ'));
    } else {
      setFormula('<b>dN/dt = B N (n₂ − n₁) − N/t₀</b> &nbsp;·&nbsp; ' + T('threshold') + ': <b>n₂ − n₁ = 1/(B t₀)</b>');
      setStats(T('drag the pump curves to set W_p · R: switch on again'));
    }
    readout();
  }
  function readout() {
    if (!ctl.lqReadout) return;
    var rows = [], ex = '', v = S.view, i;
    if (v === 'bb') {
      var Tk = S.T, b = bands(Tk), lm = BW / Tk;
      rows = [
        [T('temperature T'), sig(Tk, 4) + ' K'],
        ['M = σT⁴', si(SIG * Math.pow(Tk, 4), 'W/m²'), true],
        ['λ_max = b/T', si(lm, 'm'), true],
        ['ν_max = 2.821 k_BT/h', si(NU_W * Tk, 'Hz')],
        ['c/ν_max', si(C0 / (NU_W * Tk), 'm')],
        [T('peak photon energy hc/λ_max'), si(HC_EVNM / (lm * 1e9), 'eV')],
        ['k_BT', si(KB * Tk / QE, 'eV')],
        [T('visible fraction'), (100 * b.vis).toFixed(b.vis < 0.01 ? 3 : 1) + ' %'],
        [T('UV / IR fraction'), (100 * b.uv).toFixed(1) + ' % / ' + (100 * b.ir).toFixed(1) + ' %']
      ];
      ex = explainBB();
    } else if (v === 'photo') {
      var Mt = metal(), hv = photonE(S.lam), Em = hv - Mt.W, nu0 = Mt.W / H_EVS;
      rows = [
        [T('photon energy hν'), hv.toFixed(3) + ' eV'],
        [T('frequency ν'), si(C0 / (S.lam * 1e-9), 'Hz')],
        [T('work function W_A'), Mt.W.toFixed(2) + ' eV'],
        [T('threshold ν₀ = W_A/h'), si(nu0, 'Hz') + ' (λ₀ = ' + Math.round(HC_EVNM / Mt.W) + ' nm)'],
        ['E_kin,max = hν − W_A', Em > 0 ? Em.toFixed(3) + ' eV' : T('no emission'), true],
        [T('stopping voltage U₀'), Em > 0 ? Em.toFixed(3) + ' V' : T('none'), true],
        [T('fastest electron v_max'), Em > 0 ? si(Math.sqrt(2 * Em * QE / ME), 'm/s') : '—'],
        [T('current I / I_sat'), (Em > 0 ? collected(S.U, Em) : 0).toFixed(3)]
      ];
      ex = explainPhoto(Mt, Em);
    } else if (v === 'compton') {
      var cr = compton(S.cLam, S.th * DEG);
      rows = [
        ['λ', si(S.cLam, 'm', 4)], ['λ′', si(cr.lp, 'm', 4)],
        ['Δλ = λ_C(1 − cosθ)', si(cr.dl, 'm', 4), true], ['Δλ/λ', (100 * cr.dl / S.cLam).toPrecision(3) + ' %'],
        ['E = hc/λ', si(cr.E, 'eV', 4)], ['E′', si(cr.Ep, 'eV', 4)],
        [T('electron energy') + ' E_kin', si(cr.Te, 'eV', 4), true],
        [T('electron angle φ'), (cr.phi / DEG).toFixed(1) + '°'],
        [T('electron momentum p_e'), si(cr.pe * cr.E, 'eV') + '/c']
      ];
      ex = explainCompton(cr);
    } else {
      var y = S.y || ground(S.sys), wt = wTh(S.sys), st = steady(S.sys, S.pump), inv = y[2] - y[1];
      var stim = LP.B * y[4] * Math.max(0, inv), sp = y[2] / LP.t21;
      rows = [
        ['W_p·τ₂₁', sig(S.pump, 3)],
        [T('threshold W_th (analytic)'), sig(wt, 4)],
        ['W_p / W_th', sig(S.pump / wt, 3), true],
        [S.sys === 'four' ? T('populations n₀ n₁ n₂ n₃') : T('populations n₁ n₂ n₃'), (S.sys === 'four' ? [y[0], y[1], y[2], y[3]] : [y[1], y[2], y[3]]).map(function (q) { return (100 * q).toFixed(1); }).join(' ') + ' %'],
        [T('inversion n₂ − n₁'), (100 * inv).toFixed(2) + ' %', true],
        [T('threshold inversion 1/(B t₀)'), (100 * DTH).toFixed(2) + ' %'],
        [T('output P (steady state)'), sig(st.P / pRef(S.sys), 3)],
        [T('stimulated share of E₂ decays'), (100 * stim / (stim + sp + 1e-12)).toFixed(1) + ' %'],
        [T('time since switch-on'), S.lt.toFixed(2) + ' τ₂₁']
      ];
      ex = explainLaser(wt, inv);
    }
    ctl.lqReadout.innerHTML = OV.roGrid(rows) + '<div class="explain">' + ex + '</div>';
  }
  function explainBB() {
    var Tk = S.T, s;
    if (Tk < 60) s = T('<b>Cosmic microwave background.</b> Space is filled with black-body radiation at 2.725 K, peaked near 1 mm. It is the cooled afterglow of the hot early universe, stretched by cosmic expansion: stretching every wavelength by the same factor keeps a Planck spectrum Planckian, only with a lower T.');
    else if (Tk < 750) s = T('<b>Thermal infrared.</b> The whole spectrum lies far beyond the red: the body does not glow at all, yet it radiates σT⁴ continuously. This is how thermal cameras, night vision and the greenhouse effect work.');
    else if (Tk < 2300) s = T('<b>Red heat.</b> Only the steep short-wavelength flank of the curve reaches into the visible, from the red end. Because that flank is exponential (Wien regime, hν ≫ k_BT), a little hotter makes it dramatically brighter and whiter, which is how a smith judges the temperature of iron.');
    else if (Tk < 4200) s = T('<b>Incandescent light.</b> The peak is still in the near infrared; the visible band catches only the rising flank. Most of the electrical power leaves as heat.');
    else if (Tk < 7600) s = T('<b>Sunlight.</b> The peak lies inside the visible band and the colour is nearly white: daylight white is, by definition, roughly this spectrum. Pin this temperature and compare: doubling T moves the peak to half the wavelength (Wien) and multiplies the emitted power by 16 (Stefan–Boltzmann).');
    else s = T('<b>Hot star.</b> The peak has moved into the ultraviolet; in the visible we see the long-wavelength tail, which approaches the Rayleigh–Jeans form ∝ T/λ⁴. That is why very hot stars all look the same pale blue: the colour saturates while the brightness keeps growing.');
    s += '<br><br>' + (S.freq ? T('<b>Per frequency</b> the peak sits at ν_max = 2.821 k_BT/h, and c/ν_max is about 1.76 times λ_max: the "peak wavelength" depends on whether you count per nm or per Hz, because dν = (c/λ²) dλ stretches the axis non-uniformly.')
      : T('Classically every cavity mode carries k_BT, and the number of modes grows like ν², so the <b>Rayleigh–Jeans</b> law (pink) diverges at short wavelengths: the ultraviolet catastrophe. Planck: a mode of frequency ν can only hold energies nhν, so modes with hν ≫ k_BT are frozen out and the spectrum turns over.'));
    return s;
  }
  function explainPhoto(Mt, Em) {
    var s, hv = photonE(S.lam);
    if (!(Em > 0)) s = T('<b>No electrons.</b> Each photon carries hν =') + ' ' + hv.toFixed(2) + ' eV, ' + T('less than the work function W_A =') + ' ' + Mt.W.toFixed(2) + ' eV. ' + T('No electron can escape, however bright the lamp: the threshold is a frequency, ν₀ = W_A/h, i.e. λ₀ =') + ' ' + Math.round(HC_EVNM / Mt.W) + ' nm.';
    else if (S.U <= -Em) s = T('<b>Current blocked.</b> The retarding energy e|U| exceeds E_kin,max = hν − W_A: every electron turns back before the anode. The current first vanishes at U = −U₀, independent of the intensity.');
    else if (S.U < 0) s = T('<b>Retarding field.</b> Only electrons whose kinetic energy (toward the anode) exceeds e|U| make it across; the slower ones turn back. The current falls to zero at U = −U₀ = −(hν − W_A)/e.');
    else s = T('<b>Saturation.</b> Every emitted electron reaches the anode, so the current counts photons: I_sat ∝ intensity. Raising the intensity adds electrons, not speed; raising the frequency adds speed.');
    return s + '<br><br>' + T('<b>Wave picture expects:</b> electron energy growing with intensity, emission at any frequency if the light is bright enough, and a delay while a weak wave pumps energy into an electron. <b>Observed:</b> a sharp threshold frequency, E_kin,max = hν − W_A independent of intensity, and no measurable delay (&lt; 10⁻⁹ s).');
  }
  function explainCompton(cr) {
    var s;
    if (S.th < 25) s = T('<b>Forward scattering.</b> The photon is barely deflected and keeps almost all its energy; Δλ grows like θ²/2. The recoil electron leaves nearly sideways.');
    else if (S.th > 160) s = T('<b>Back-scattering.</b> The photon reverses its momentum, so the electron receives the largest possible momentum ≈ 2p and the largest kinetic energy (the Compton edge). Δλ = 2λ_C.');
    else s = T('<b>Billiard with light.</b> Treat the photon as a particle with E = hc/λ and p = h/λ, the electron as a free particle at rest, and conserve energy (relativistically) and momentum: Δλ = λ_C(1 − cosθ) follows, with λ_C = h/(m_e c) = 2.426 pm.');
    s += '<br><br>' + (S.cLam > 8e-12 ? T('The shift does not depend on λ, only its relative size does: for these X-rays Δλ/λ is a few percent; for visible light (500 nm) it would be 10⁻⁵, which is why Compton needed X-rays. A wave picture predicts no shift at all (the electron would re-radiate at the incident frequency).')
      : T('For γ-rays λ is comparable to λ_C and the photon can lose most of its energy in one collision; the electron becomes relativistic.'));
    return s;
  }
  function explainLaser(wt, inv) {
    var s;
    if (S.pump < wt) s = T('<b>Below threshold.</b> Gain B·(n₂ − n₁) is smaller than the loss rate 1/t₀ of the resonator, so photons die faster than they are cloned. The atoms decay spontaneously, in random directions and phases: the device is just a lamp. Inversion rises in proportion to the pump.');
    else if (S.lt < 3.5) s = T('<b>Switching on.</b> The pump builds the inversion past threshold before any photons exist; then the photon number explodes, eats the inversion, and overshoots. These damped <b>relaxation oscillations</b> (spiking) settle within a few τ₂₁.');
    else s = T('<b>Lasing.</b> The inversion is <b>clamped</b> at its threshold value n₂ − n₁ = 1/(B t₀): if it were larger, the photon number would grow without bound, if smaller, it would decay. Every extra pumped atom is converted into a laser photon, so the output rises linearly above the kink.');
    s += '<br><br>' + (S.sys === 'three' ? T('In the <b>three-level</b> system the lower laser level is the ground state: more than half of all atoms must be lifted before n₂ > n₁, so the threshold pump is huge (ruby needs a flash lamp).')
      : T('In the <b>four-level</b> system the lower laser level E₁ empties within nanoseconds, so a few percent of atoms in E₂ already give inversion: the threshold is low and continuous operation is easy.'));
    return s;
  }

  /* ---- pointer interaction ------------------------------------------------ */
  var drag = null;
  function setT(v) { S.T = clamp(Number(v.toPrecision(4)), 2.5, 30000); if (ctl.lqT) ctl.lqT.set(S.T); render(); }
  function setU(v) { S.U = Math.round(clamp(v, -5, 3) * 100) / 100; syncSlider(ctl.lqU, S.U); render(); }
  function setLam(v) { S.lam = Math.round(clamp(v, 200, 800)); syncSlider(ctl.lqLam, S.lam); render(); }
  function setTh(v) { S.th = Math.round(clamp(v, 0, 180) * 10) / 10; syncSlider(ctl.lqTh, S.th); render(); }
  function setPump(v) { S.pump = clamp(Number(v.toPrecision(3)), 0.005, 10); if (ctl.lqPump) ctl.lqPump.set(S.pump); render(); }
  var pointer = {
    down: function (x, y) {
      if (!LAY) return false;
      var v = S.view;
      if (v === 'bb' && inRect(LAY.sc, x, y) && GRS) { frozenAx = bbAxes(); drag = 'bb'; pointer.move(x, y); return true; }
      if (v === 'photo') {
        if (inRect(LAY.g1, x, y)) { drag = 'U'; pointer.move(x, y); return true; }
        if (inRect(LAY.g2, x, y)) { drag = 'nu'; pointer.move(x, y); return true; }
      }
      if (v === 'compton') {
        if (inRect(LAY.g2, x, y)) { drag = 'thg'; pointer.move(x, y); return true; }
        if (inRect(LAY.sc, x, y)) { drag = 'th'; pointer.move(x, y); return true; }
      }
      if (v === 'laser' && (inRect(LAY.g1, x, y) || inRect(LAY.g2, x, y))) { drag = inRect(LAY.g1, x, y) ? 'pump' : 'pump2'; pumpAx = GR1.iX(GR1.x1); pointer.move(x, y); return true; }
      return false;
    },
    move: function (x, y) {
      if (!drag) return;
      if (drag === 'bb') {
        var xv = GRS.iX(x), ax = frozenAx;
        if (!(xv > 0)) return;
        if (!S.freq) setT(BW / (xv * ax.xs)); else setT(xv * ax.xs / NU_W);
      } else if (drag === 'U') setU(GR1.iX(x));
      else if (drag === 'nu') { var nu = GR2.iX(x) * 1e14; if (nu > 0) setLam(C0 / nu * 1e9); }
      else if (drag === 'th') { var G = comptonGeo(); setTh(Math.abs(Math.atan2(-(y - G.cy), x - G.cx)) / DEG); }
      else if (drag === 'thg') setTh(GR2.iX(x));
      else if (drag === 'pump' || drag === 'pump2') { var w = (drag === 'pump2' ? GR2 : GR1).iX(x); if (w > 0) setPump(w); }
    },
    up: function () { drag = null; if (frozenAx || pumpAx) { frozenAx = null; pumpAx = 0; render(); } },
    hover: function (x, y) {
      if (!LAY) return 'default';
      var v = S.view;
      if (v === 'bb' && inRect(LAY.sc, x, y)) return 'ew-resize';
      if (v === 'photo' && (inRect(LAY.g1, x, y) || inRect(LAY.g2, x, y))) return 'ew-resize';
      if (v === 'compton' && inRect(LAY.sc, x, y)) return 'crosshair';
      if (v === 'compton' && inRect(LAY.g2, x, y)) return 'ew-resize';
      if (v === 'laser' && (inRect(LAY.g1, x, y) || inRect(LAY.g2, x, y))) return 'ew-resize';
      return 'default';
    },
    wheel: function (x, y, dy) {
      if (S.view === 'bb' && LAY && inRect(LAY.sc, x, y)) setT(S.T * Math.exp(-dy * 0.0012));
    }
  };

  /* ---- panel -------------------------------------------------------------- */
  var seg = OV.seg;
  /* a slider on a logarithmic scale with an editable value box */
  function logSlider(min, max, val, on, digits) {
    var lmin = Math.log(min), lmax = Math.log(max), N = 1000;
    function pos(v) { return Math.round((Math.log(v) - lmin) / (lmax - lmin) * N); }
    function from(p) { return Math.exp(lmin + (lmax - lmin) * p / N); }
    function show(v) { return String(Number(v.toPrecision(digits || 4))); }
    var out = mk('input', { type: 'text', 'class': 'sl-val', value: show(val), inputmode: 'decimal', spellcheck: 'false' });
    var s = mk('input', { type: 'range', min: 0, max: N, step: 1, value: pos(val), 'class': 'sl' });
    s.addEventListener('input', function () { var v = Number(from(+s.value).toPrecision(digits || 4)); out.value = show(v); on(v); });
    function commit() {
      var t = out.value.trim().replace(',', '.'), v = Number(t);
      if (!isFinite(v)) v = K.evalNum(t);
      if (isFinite(v) && v > 0) { v = clamp(v, min, max); s.value = pos(v); out.value = show(v); on(v); }
      else out.value = show(from(+s.value));
    }
    out.addEventListener('change', commit);
    out.addEventListener('keydown', function (e) { if (e.key === 'Enter') out.blur(); });
    return { node: mk('div', { 'class': 'slider' }, [s, out]), input: s, out: out, set: function (v) { s.value = pos(v); if (document.activeElement !== out) out.value = show(v); } };
  }
  function buildPanel() {
    var panel = mk('div', { 'class': 'panel-body' });
    panel.appendChild(mk('div', { 'class': 'note', html: T('Light is emitted, absorbed and scattered in quanta of energy <b>E = hν</b> and momentum <b>p = h/λ</b>. Four experiments that forced this conclusion: the <b>black-body spectrum</b>, the <b>photoelectric effect</b>, <b>Compton scattering</b>, and, as the payoff, the <b>laser</b>.') }));
    ctl.lqView = seg([{ v: 'bb', label: 'Black body' }, { v: 'photo', label: 'Photoeffect' }, { v: 'compton', label: 'Compton' }, { v: 'laser', label: 'Laser' }], S.view, function (v) { setView(v); });
    panel.appendChild(field('View', ctl.lqView));
    ctl.lqIntro = mk('div', { 'class': 'preset-desc' });
    panel.appendChild(ctl.lqIntro);
    panel.appendChild(sectionTitle('Presets'));
    ctl.lqPresets = mk('div', { 'class': 'presets' });
    panel.appendChild(ctl.lqPresets);
    ctl.lqDesc = mk('div', { 'class': 'preset-desc' });
    panel.appendChild(ctl.lqDesc);
    ctl.lqBox = {};

    /* black body */
    var b = ctl.lqBox.bb = mk('div');
    b.appendChild(sectionTitle('Spectrum'));
    ctl.lqT = logSlider(2.5, 30000, S.T, function (v) { S.T = v; render(); }, 4);
    b.appendChild(field('temperature T (K)', ctl.lqT.node, 'log scale'));
    ctl.lqFreq = seg([{ v: false, label: 'per wavelength B_λ' }, { v: true, label: 'per frequency B_ν' }], S.freq, function (v) { S.freq = v; render(); });
    b.appendChild(field('Spectral density', ctl.lqFreq));
    ctl.lqAxes = seg([{ v: 'lin', label: 'linear' }, { v: 'log', label: 'log–log' }], S.axes, function (v) { S.axes = v; render(); });
    b.appendChild(field('Axes', ctl.lqAxes));
    b.appendChild(sectionTitle('Display'));
    b.appendChild(field('', checkbox('Rayleigh–Jeans law (classical)', S.rj, function (v) { S.rj = v; render(); })));
    b.appendChild(field('', checkbox('Wien approximation', S.wien, function (v) { S.wien = v; render(); })));
    b.appendChild(field('', checkbox('Wien locus λ_max·T = b', S.locus, function (v) { S.locus = v; render(); })));
    var pr = mk('div', { 'class': 'presets' });
    pr.appendChild(button('Pin this T', 'preset', function () { if (S.pins.indexOf(S.T) < 0) S.pins.push(S.T); if (S.pins.length > 8) S.pins.shift(); render(); }));
    pr.appendChild(button('Clear pins', 'preset', function () { S.pins = []; render(); }));
    b.appendChild(pr);

    /* photoeffect */
    var p = ctl.lqBox.photo = mk('div');
    p.appendChild(sectionTitle('Light'));
    ctl.lqLam = sliderCtl(200, 800, 1, S.lam, function (v) { S.lam = v; render(); });
    p.appendChild(field('wavelength λ (nm)', ctl.lqLam.node));
    ctl.lqInt = sliderCtl(0, 100, 1, S.inten, function (v) { S.inten = v; render(); });
    p.appendChild(field('intensity (%)', ctl.lqInt.node, 'number of photons per second'));
    p.appendChild(sectionTitle('Cell'));
    ctl.lqMetal = select(METALS.map(function (m) { return { v: m.k, label: m.name }; }), S.metal, function (v) { S.metal = v; render(); });
    /* the option labels carry W_A: append it after translation */
    Array.prototype.forEach.call(ctl.lqMetal.options, function (o, i) { o.textContent = T(METALS[i].name) + ' (' + METALS[i].k + '), W_A = ' + METALS[i].W + ' eV'; });
    p.appendChild(field('cathode metal', ctl.lqMetal));
    ctl.lqU = sliderCtl(-5, 3, 0.01, S.U, function (v) { S.U = v; render(); });
    p.appendChild(field('anode voltage U (V)', ctl.lqU.node, '< 0: retarding'));
    p.appendChild(button('Set U = −U₀ (stopping voltage)', 'wide', function () { var e = eMax(S.lam, metal().W); setU(e > 0 ? -e : 0); }));
    p.appendChild(field('', checkbox('compare: half intensity', S.half, function (v) { S.half = v; render(); })));

    /* compton */
    var cm = ctl.lqBox.compton = mk('div');
    cm.appendChild(sectionTitle('Scattering'));
    ctl.lqTh = sliderCtl(0, 180, 0.5, S.th, function (v) { S.th = v; render(); });
    cm.appendChild(field('scattering angle θ (°)', ctl.lqTh.node));
    ctl.lqCL = logSlider(0.5, 1000, S.cLam * 1e12, function (v) { S.cLam = v * 1e-12; render(); }, 4);
    cm.appendChild(field('incident wavelength λ (pm)', ctl.lqCL.node, 'log scale'));

    /* laser */
    var l = ctl.lqBox.laser = mk('div');
    l.appendChild(sectionTitle('System'));
    ctl.lqSys = seg([{ v: 'three', label: 'three-level (ruby)' }, { v: 'four', label: 'four-level (He–Ne)' }], S.sys, function (v) { S.sys = v; laserRestart(); render(); });
    l.appendChild(field('', ctl.lqSys));
    l.appendChild(sectionTitle('Pump'));
    ctl.lqPump = logSlider(0.005, 10, S.pump, function (v) { S.pump = v; render(); }, 3);
    l.appendChild(field('pump rate W_p (units of 1/τ₂₁)', ctl.lqPump.node, 'log scale'));
    l.appendChild(button('⟲ Switch on again', 'wide', function () { laserRestart(); render(); }));
    l.appendChild(field('', checkbox('show the resonator', S.cavity, function (v) { S.cavity = v; render(); })));

    panel.appendChild(b); panel.appendChild(p); panel.appendChild(cm); panel.appendChild(l);
    ctl.lqPlay = button('❚❚ Pause', 'wide active', togglePlay);
    panel.appendChild(ctl.lqPlay);
    panel.appendChild(sectionTitle('Numbers'));
    ctl.lqReadout = mk('div', { 'class': 'readout' });
    panel.appendChild(ctl.lqReadout);
    syncViewPanel();
    return panel;
  }
  function syncViewPanel() {
    if (!ctl.lqBox) return;
    var k;
    for (k in ctl.lqBox) if (ctl.lqBox.hasOwnProperty(k)) ctl.lqBox[k].style.display = k === S.view ? '' : 'none';
    ctl.lqIntro.innerHTML = T(INTRO[S.view]);
    ctl.lqPresets.innerHTML = '';
    PRESETS[S.view].forEach(function (pp) { ctl.lqPresets.appendChild(button(pp.name, 'preset', function () { applyPreset(pp); })); });
    ctl.lqDesc.innerHTML = '';
    ctl.lqPlay.style.display = S.view === 'bb' ? 'none' : '';
    syncPlay();
  }
  function setView(v) {
    S.view = v; frozenAx = null;
    if (ctl.lqView) ctl.lqView.setVal(v);
    syncViewPanel(); render();
  }
  function applyPreset(p) {
    var v = S.view;
    if (v === 'bb') { setT(p.T); S.axes = p.axes; ctl.lqAxes.setVal(p.axes); }
    else if (v === 'photo') {
      S.metal = p.metal; S.lam = p.lam; S.inten = p.inten; S.U = Math.round(p.U * 100) / 100;
      ctl.lqMetal.value = p.metal; syncSlider(ctl.lqLam, p.lam); syncSlider(ctl.lqInt, p.inten); syncSlider(ctl.lqU, S.U);
      S.el = []; S.phot = [];
    } else if (v === 'compton') { S.cLam = p.lam; S.th = p.th; ctl.lqCL.set(p.lam * 1e12); syncSlider(ctl.lqTh, p.th); S.cT = 0; }
    else {
      S.sys = p.sys; ctl.lqSys.setVal(p.sys);
      S.pump = p.w || Number((p.f * wTh(p.sys)).toPrecision(3)); ctl.lqPump.set(S.pump);
      laserRestart();
    }
    ctl.lqDesc.innerHTML = '<b>' + T(p.name) + '</b>: ' + T(p.desc);
    render();
  }
  function syncPlay() {
    if (!ctl.lqPlay) return;
    ctl.lqPlay.textContent = S.playing ? T('❚❚ Pause') : T('▶ Animate');
    ctl.lqPlay.classList.toggle('active', S.playing);
  }
  function togglePlay() {
    if (S.view === 'bb') return;       /* nothing moves in the black-body view (its button is hidden): Space must not pause the next view unseen */
    S.playing = !S.playing; syncPlay(); render();
  }

  K.lab({
    key: 'photons', label: 'Light quanta', flat: true, canvas: true,
    hud: 'drag&nbsp;·&nbsp;set T, U, θ or pump&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;play&nbsp;&nbsp;|&nbsp;&nbsp;R&nbsp;·&nbsp;restart',
    panel: buildPanel,
    refresh: function () { syncPlay(); },
    enter: function () { OV.setPointer(pointer); OV.setRender(render); syncPlay(); render(); },
    togglePlay: togglePlay,
    resetView: function () {
      if (S.view === 'laser') laserRestart();
      else if (S.view === 'photo') { S.el = []; S.phot = []; S.fl = []; }
      else if (S.view === 'compton') S.cT = 0;
      render();
    },
    frame: function () {
      if (!S.playing || S.view === 'bb') return;
      var dt = S.speed / 60;
      if (S.view === 'photo') photoStep(dt);
      else if (S.view === 'compton') S.cT += dt * 0.75;
      else { S.at += dt; laserStep(0.012 * S.speed); }
      render();
    }
  });

  /* ---- self-tests --------------------------------------------------------- */
  VF.extraTests = VF.extraTests || [];
  VF.extraTests.push(function (ok, approx) {
    /* Wien: maximise planckLam numerically (golden section) at the solar temperature */
    var Tk = 5772, a = 200e-9, b = 2000e-9, gr = (Math.sqrt(5) - 1) / 2, i;
    var x1 = b - gr * (b - a), x2 = a + gr * (b - a), f1 = O.planckLam(x1, Tk), f2 = O.planckLam(x2, Tk);
    for (i = 0; i < 120; i++) { if (f1 > f2) { b = x2; x2 = x1; f2 = f1; x1 = b - gr * (b - a); f1 = O.planckLam(x1, Tk); } else { a = x1; x1 = x2; f1 = f2; x2 = a + gr * (b - a); f2 = O.planckLam(x2, Tk); } }
    ok('Light quanta: Wien peak of B_λ at 5772 K = b/T (0.5 %)', Math.abs((a + b) / 2 / (BW / Tk) - 1) < 0.005);
    ok('Light quanta: π∫B_λ dλ = σT⁴ (0.5 %)', Math.abs(sbIntegral(Tk) / (SIG * Math.pow(Tk, 4)) - 1) < 0.005 && Math.abs(sbIntegral(300) / (SIG * Math.pow(300, 4)) - 1) < 0.005);
    /* visible fraction (series in x = hc/λk_BT) vs direct Simpson of planckLam over 380–780 nm */
    var sv = 0, nv = 400, hv = 400e-9 / nv;
    for (i = 0; i <= nv; i++) sv += O.planckLam(380e-9 + i * hv, Tk) * (i === 0 || i === nv ? 1 : (i % 2 ? 4 : 2));
    sv = Math.PI * sv * hv / 3 / (SIG * Math.pow(Tk, 4));
    var bs = bands(Tk);
    ok('Light quanta: visible fraction of σT⁴ (Sun) = π∫₃₈₀⁷⁸⁰B_λ dλ / σT⁴, bands sum to 1', Math.abs(bs.vis / sv - 1) < 1e-3 && approx(bs.uv + bs.vis + bs.ir, 1, 1e-9));
    ok('Light quanta: stopping voltage 400 nm on Cs = 0.96 V ± 0.02', Math.abs(eMax(400, 2.14) - 0.96) < 0.02 && collected(-eMax(400, 2.14) - 1e-6, eMax(400, 2.14)) === 0 && collected(0, 1) === 1);
    ok('Light quanta: Compton Δλ(90°) = 2.426 pm, E′(90°) = E/2 for E = m_e c²', approx(compton(71e-12, Math.PI / 2).dl * 1e12, 2.426, 0.001) && approx(compton(LAMC, Math.PI / 2).Ep / compton(LAMC, Math.PI / 2).E, 0.5, 1e-9));
    var cs = PRESETS.compton[2], cc = compton(cs.lam, cs.th * DEG);
    ok('Light quanta: Cs-137 preset agrees with its text (Δλ > λ, the electron takes more than half of E)', cc.dl > cs.lam && cc.Ep < 0.5 * cc.E);
    /* four-level laser: threshold from the time-integrated rate equations (small-signal
       gain B(n₂ − n₁) − 1/t₀ of the non-lasing state, bisection in W) vs the closed form,
       and clamping of the inversion at 1/(B t₀) above threshold */
    function gain(W) { var y = integrate('four', W, ground('four'), 30, 0.005, 0); return LP.B * (y[2] - y[1]) - 1 / LP.t0; }
    var lo = 0.001, hi = 1;
    for (i = 0; i < 26; i++) { var mid = Math.sqrt(lo * hi); if (gain(mid) > 0) hi = mid; else lo = mid; }
    var wNum = Math.sqrt(lo * hi), wAn = wTh('four');
    var yc = integrate('four', 3 * wAn, ground('four'), 40, 0.002, LP.beta);
    ok('Light quanta: four-level threshold (rate equations) = analytic, inversion clamps', Math.abs(wNum / wAn - 1) < 0.005 && Math.abs((yc[2] - yc[1]) / DTH - 1) < 0.01 && Math.abs(yc[4] / steady('four', 3 * wAn).N - 1) < 0.01);
  });

})(window.VF = window.VF || {});
