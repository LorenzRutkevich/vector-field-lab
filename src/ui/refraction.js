/* =============================================================================
 * ui/refraction.js: the Refraction lab (Brechung, Reflexion, Brewster, TIR)
 * -----------------------------------------------------------------------------
 * Three views of one interface between n₁ (top) and n₂ (bottom):
 *   wave     the exact Maxwell solution, animated: a light beam (built as an
 *            angular spectrum of plane waves, each with its own Fresnel
 *            coefficients) splits into a reflected and a refracted beam;
 *            beyond θc the refracted beam becomes an evanescent wave.
 *   huygens  wavefronts + secondary wavelets: their common tangent IS the
 *            refracted front, which is why sinθ₁/v₁ = sinθ₂/v₂.
 *   fermat   light takes the path of least time: drag A, B or the crossing
 *            point; photons racing along every path show who arrives first.
 * The Fresnel curves (R, T, r, t or the phase of r) sit beside the scene and
 * follow the angle live. Conventions as in Gross, Physik III, §2.6.
 * ========================================================================== */
(function (VF) {
  'use strict';

  var K = VF.UIKit, O = VF.Optics, OV = VF.OptView;
  var state = K.state, ctl = K.ctl;
  var mk = K.mk, fmt = K.fmt, T = K.T, sectionTitle = K.sectionTitle, field = K.field, sliderCtl = K.sliderCtl;
  var select = K.select, checkbox = K.checkbox, button = K.button, setFormula = K.setFormula, setStats = K.setStats, syncSlider = K.syncSlider;
  var DEG = Math.PI / 180;

  /* ---- German strings ----------------------------------------------------- */
  OV.i18n({
    /* presets */
    'air → glass': 'Luft → Glas',
    'Light enters the denser medium and bends TOWARD the normal (θ₂ < θ₁). The wavelength inside is shorter by n₂, so the wavefronts crowd together. About 5–10 % is reflected.':
      'Das Licht tritt ins optisch dichtere Medium und wird ZUM Lot hin gebrochen (θ₂ < θ₁). Die Wellenlänge darin ist um n₂ kürzer, die Wellenfronten rücken zusammen. Etwa 5–10 % werden reflektiert.',
    'Brewster angle': 'Brewster-Winkel',
    'At θ_B = arctan(n₂/n₁) the reflected and refracted rays are perpendicular. A p-polarised wave (E in the plane of incidence) is then NOT reflected at all: the dipoles in the glass would have to radiate along their own axis, which they cannot. Switch to s to see the reflection come back.':
      'Bei θ_B = arctan(n₂/n₁) stehen reflektierter und gebrochener Strahl senkrecht aufeinander. Eine p-polarisierte Welle (E in der Einfallsebene) wird dann ÜBERHAUPT NICHT reflektiert: Die Dipole im Glas müssten entlang ihrer eigenen Achse abstrahlen, und das können sie nicht. Schalte auf s um, und die Reflexion ist wieder da.',
    'total reflection': 'Totalreflexion',
    'From glass into air beyond the critical angle θc = arcsin(n₂/n₁) ≈ 41.8°: nothing is transmitted, R = 1. The field still leaks across as an EVANESCENT wave that travels along the surface and decays within about a wavelength.':
      'Von Glas in Luft jenseits des Grenzwinkels θc = arcsin(n₂/n₁) ≈ 41,8°: Nichts wird transmittiert, R = 1. Das Feld reicht trotzdem über die Grenzfläche hinüber, als EVANESZENTE Welle, die entlang der Oberfläche läuft und innerhalb etwa einer Wellenlänge abklingt.',
    'critical angle': 'Grenzwinkel',
    'Just below θc the refracted ray skims along the surface (θ₂ → 90°) and the transmitted power drops to zero. Nudge θ₁ past θc and watch the beam below the interface turn into an evanescent field.':
      'Knapp unterhalb von θc streift der gebrochene Strahl an der Oberfläche entlang (θ₂ → 90°), und die transmittierte Leistung geht gegen null. Schiebe θ₁ über θc hinaus und sieh zu, wie der Strahl unter der Grenzfläche zu einem evaneszenten Feld wird.',
    'water → air': 'Wasser → Luft',
    'A fish looks up: from water every direction above the surface is squeezed into a cone of half-angle θc ≈ 48.6° (Snell\'s window). Beyond it the surface acts as a perfect mirror.':
      'Ein Fisch blickt nach oben: Vom Wasser aus wird jede Richtung über der Oberfläche in einen Kegel mit halbem Öffnungswinkel θc ≈ 48,6° gestaucht (Snellius-Fenster). Außerhalb davon wirkt die Oberfläche als perfekter Spiegel.',
    'air → diamond': 'Luft → Diamant',
    'Diamond has a huge index: strong bending, R ≈ 17 % at normal incidence, and a tiny critical angle (24.4°) inside: light that enters gets trapped by total reflection, which is the sparkle.':
      'Diamant hat einen riesigen Brechungsindex: starke Brechung, R ≈ 17 % bei senkrechtem Einfall und innen ein winziger Grenzwinkel (24,4°): Eintretendes Licht wird durch Totalreflexion gefangen, und das ist das Funkeln.',
    'metal (silver)': 'Metall (Silber)',
    'A metal has a complex index n + iκ with large κ: the wave dies within a few nanometres (skin depth) and almost everything is reflected (silver R ≈ 96 %). The tiny remainder is absorbed, not transmitted.':
      'Ein Metall hat einen komplexen Brechungsindex n + iκ mit großem κ: Die Welle stirbt innerhalb weniger Nanometer ab (Skintiefe), und fast alles wird reflektiert (Silber R ≈ 96 %). Der winzige Rest wird absorbiert, nicht transmittiert.',
    /* canvas labels */
    'normal': 'Lot',
    'evanescent': 'evaneszent',
    'No common tangent below: the wavelets outrun the point sweeping along the surface → no refracted wave (total reflection).':
      'Unten keine gemeinsame Tangente: Die Elementarwellen laufen dem Auftreffpunkt davon → keine gebrochene Welle (Totalreflexion).',
    'The common tangent (envelope) of the wavelets is the refracted wavefront.': 'Die gemeinsame Tangente (Einhüllende) der Elementarwellen ist die gebrochene Wellenfront.',
    'wavelets: radius v·Δt, v = c/n': 'Elementarwellen: Radius v·Δt, v = c/n',
    'Reflectance R and transmittance T': 'Reflexionsgrad R und Transmissionsgrad T',
    'Amplitude coefficients (Gross convention)': 'Amplitudenkoeffizienten (Konvention nach Gross)',
    'Phase jump of the reflected wave': 'Phasensprung der reflektierten Welle',
    'phase (°)': 'Phase (°)',
    '|r| (complex)': '|r| (komplex)',
    'angle of incidence θ₁ (°)': 'Einfallswinkel θ₁ (°)',
    'Where does the light go?': 'Wohin geht das Licht?',
    'absorbed': 'absorbiert',
    'Metal: the rest is absorbed within the skin depth.': 'Metall: Der Rest wird innerhalb der Skintiefe absorbiert.',
    'Total internal reflection: R = 1 for both polarisations.': 'Totalreflexion: R = 1 für beide Polarisationen.',
    'R + T = 1: energy is conserved at the interface.': 'R + T = 1: Die Energie bleibt an der Grenzfläche erhalten.',
    'Optical path length L(x) = n₁·|AP| + n₂·|PB|': 'Optische Weglänge L(x) = n₁·|AP| + n₂·|PB|',
    'crossing point x on the interface (λ)': 'Durchtrittspunkt x auf der Grenzfläche (λ)',
    'minimum': 'Minimum',
    'Least time ⇔ Snell': 'Kürzeste Zeit ⇔ Snellius',
    'your path P is longer by': 'dein Weg über P ist länger um',
    'dL/dx = n₁ sinθ₁ − n₂ sinθ₂ = 0 at the minimum': 'dL/dx = n₁ sinθ₁ − n₂ sinθ₂ = 0 im Minimum',
    'Near the minimum L is flat: neighbouring paths': 'Nahe dem Minimum ist L flach: Benachbarte Wege',
    'arrive in phase and reinforce each other.': 'kommen gleichphasig an und verstärken sich.',
    /* formula / stats overlay */
    'none (total reflection)': 'keiner (Totalreflexion)',
    'Fermat: light travels the path of least time': 'Fermat: Licht nimmt den Weg kürzester Laufzeit',
    'drag A, B or the yellow point P': 'A, B oder den gelben Punkt P ziehen',
    'race photons': 'Photonen-Wettlauf',
    'Space': 'Leertaste',
    'Snell': 'Snellius',
    's-pol: E ⊥ plane of incidence': 's-Pol.: E ⊥ Einfallsebene',
    'p-pol: E ∥ plane of incidence': 'p-Pol.: E ∥ Einfallsebene',
    'drag in the upper medium to aim the beam': 'im oberen Medium ziehen, um den Strahl auszurichten',
    'colour = E_z(x,y,t)': 'Farbe = E_z(x,y,t)',
    'colour = H_z(x,y,t)': 'Farbe = H_z(x,y,t)',
    'colour = time-averaged intensity': 'Farbe = zeitlich gemittelte Intensität',
    'Huygens: every point the front touches emits a wavelet': 'Huygens: Jeder Punkt, den die Front erreicht, sendet eine Elementarwelle aus',
    /* readout + explanations */
    'none (n₂ ≥ n₁)': 'keiner (n₂ ≥ n₁)',
    'penetration depth': 'Eindringtiefe',
    'Drag P along the surface: the optical path n₁|AP| + n₂|PB| is smallest exactly where <b>n₁ sinθ₁ = n₂ sinθ₂</b>. Like a lifeguard who runs further on the beach to swim less, light spends less time in the slower medium. Press <b>Space</b> to race photons along all paths at speed c/n.':
      'Ziehe P entlang der Oberfläche: Der optische Weg n₁|AP| + n₂|PB| ist genau dort am kleinsten, wo <b>n₁ sinθ₁ = n₂ sinθ₂</b> gilt. Wie ein Rettungsschwimmer, der am Strand weiter läuft, um weniger zu schwimmen, verbringt das Licht weniger Zeit im langsameren Medium. Drücke die <b>Leertaste</b>, und Photonen laufen mit Geschwindigkeit c/n auf allen Wegen um die Wette.',
    '<b>Absorbing medium.</b> With n₂ = n + iκ the wave inside decays as e^(−2πκ·depth/λ): for κ ≈ 4 that is a few percent of a wavelength. The light has nowhere to go, so a metal reflects strongly at every angle; the small rest is absorbed (Joule heating), never transmitted.':
      '<b>Absorbierendes Medium.</b> Mit n₂ = n + iκ klingt die Welle im Inneren wie e^(−2πκ·Tiefe/λ) ab: Für κ ≈ 4 sind das wenige Prozent einer Wellenlänge. Das Licht kann nirgendwohin, daher reflektiert ein Metall unter jedem Winkel stark; der kleine Rest wird absorbiert (Joulesche Wärme), nie transmittiert.',
    '<b>Normal incidence.</b> Both polarisations behave alike: r = (n₁ − n₂)/(n₁ + n₂), so R = ((n₁ − n₂)/(n₁ + n₂))². For glass that is about 4 % per surface, which is why uncoated lenses lose light at every surface.':
      '<b>Senkrechter Einfall.</b> Beide Polarisationen verhalten sich gleich: r = (n₁ − n₂)/(n₁ + n₂), also R = ((n₁ − n₂)/(n₁ + n₂))². Für Glas sind das etwa 4 % pro Fläche; deshalb verlieren unvergütete Linsen an jeder Fläche Licht.',
    '<b>Total internal reflection.</b> Beyond θc Snell would need sinθ₂ > 1. Nothing propagates into medium 2 and R = 1, but the field still crosses the boundary as an <b>evanescent wave</b> running along the surface and decaying over':
      '<b>Totalreflexion.</b> Jenseits von θc bräuchte Snellius sinθ₂ > 1. Nichts breitet sich in Medium 2 aus und R = 1, aber das Feld reicht trotzdem über die Grenze hinweg, als <b>evaneszente Welle</b>, die entlang der Oberfläche läuft und abklingt über',
    'The reflected wave picks up a phase jump that differs for s and p: this is how a Fresnel rhomb turns linear into circular light.':
      'Die reflektierte Welle erhält einen Phasensprung, der für s und p verschieden ist: So macht ein Fresnel-Rhombus aus linearem zirkulares Licht.',
    '<b>Brewster angle.</b> Reflected and refracted rays are perpendicular (θ₁ + θ₂ = 90°). The oscillating dipoles in medium 2 would have to emit the p-reflected wave along their own axis, and a dipole does not radiate along its axis: <b>R∥ = 0</b>. Unpolarised light reflected here comes out purely s-polarised; this is how polarising sunglasses kill glare.':
      '<b>Brewster-Winkel.</b> Reflektierter und gebrochener Strahl stehen senkrecht aufeinander (θ₁ + θ₂ = 90°). Die schwingenden Dipole in Medium 2 müssten die p-reflektierte Welle entlang ihrer eigenen Achse abstrahlen, und ein Dipol strahlt nicht in Richtung seiner Achse: <b>R∥ = 0</b>. Unpolarisiertes Licht, das hier reflektiert wird, ist rein s-polarisiert; so unterdrücken Polarisations-Sonnenbrillen Blendung.',
    '<b>Close to the critical angle.</b> The refracted ray bends almost parallel to the surface and carries less and less power; at θc it grazes the surface and T → 0.':
      '<b>Nahe am Grenzwinkel.</b> Der gebrochene Strahl verläuft fast parallel zur Oberfläche und trägt immer weniger Leistung; bei θc streift er die Oberfläche und T → 0.',
    '<b>Into a denser medium.</b> The wave slows to c/n₂, so its wavelength shrinks to λ/n₂ while the frequency stays fixed. The wavefronts must stay continuous along the surface, and that alone forces the ray to bend toward the normal: <b>n₁ sinθ₁ = n₂ sinθ₂</b>. Watch the crests line up across the boundary.':
      '<b>Ins optisch dichtere Medium.</b> Die Welle wird auf c/n₂ langsamer, ihre Wellenlänge schrumpft auf λ/n₂, während die Frequenz gleich bleibt. Die Wellenfronten müssen entlang der Oberfläche stetig bleiben, und allein das zwingt den Strahl, zum Lot hin abzuknicken: <b>n₁ sinθ₁ = n₂ sinθ₂</b>. Sieh, wie die Wellenberge über die Grenze hinweg aneinander anschließen.',
    '<b>Into a less dense medium.</b> The ray bends away from the normal. Increase θ₁: at θc = arcsin(n₂/n₁) the refracted ray reaches 90° and beyond it all light is reflected.':
      '<b>Ins optisch dünnere Medium.</b> Der Strahl wird vom Lot weg gebrochen. Erhöhe θ₁: Bei θc = arcsin(n₂/n₁) erreicht der gebrochene Strahl 90°, und darüber hinaus wird alles Licht reflektiert.',
    /* panel */
    'Light meets the boundary between two media. Watch the <b>exact wave solution</b>, the <b>Huygens construction</b> or <b>Fermat\'s least-time path</b>, and read reflection and transmission off the Fresnel curves. Drag in the picture to change the angle.':
      'Licht trifft auf die Grenzfläche zweier Medien. Sieh dir die <b>exakte Wellenlösung</b>, die <b>Huygens-Konstruktion</b> oder <b>Fermats Weg kürzester Zeit</b> an und lies Reflexion und Transmission an den Fresnel-Kurven ab. Ziehe im Bild, um den Winkel zu ändern.',
    'Wave': 'Welle',
    'Huygens': 'Huygens',
    'Fermat': 'Fermat',
    'Media': 'Medien',
    'n₁ (upper medium)': 'n₁ (oberes Medium)',
    'n₂ (lower medium)': 'n₂ (unteres Medium)',
    'κ₂ absorption (n₂ + iκ₂)': 'κ₂ Absorption (n₂ + iκ₂)',
    '0 = transparent': '0 = durchsichtig',
    's  (E ⊥ plane)': 's  (E ⊥ Ebene)',
    'p  (E ∥ plane)': 'p  (E ∥ Ebene)',
    'Polarisation': 'Polarisation',
    'wavelength λ (nm), sets the colour': 'Wellenlänge λ (nm), bestimmt die Farbe',
    'field (snapshot, animated)': 'Feld (Momentaufnahme, animiert)',
    'intensity (time average)': 'Intensität (zeitliches Mittel)',
    'Wave view shows': 'Wellenansicht zeigt',
    'R and T (energy)': 'R und T (Energie)',
    'r and t (amplitudes)': 'r und t (Amplituden)',
    'phase of r': 'Phase von r',
    'Graph': 'Graph',
    'finite beam (off: plane wave)': 'endlicher Strahl (aus: ebene Welle)',
    'rays with power ∝ thickness': 'Strahlen, Dicke ∝ Leistung',
    'angles': 'Winkel',
    '▶ Race photons': '▶ Photonen-Wettlauf',
    '▶ Animate': '▶ Animieren',
    'drag&nbsp;·&nbsp;aim the beam&nbsp;&nbsp;|&nbsp;&nbsp;drag the graph&nbsp;·&nbsp;scan θ&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;play':
      'ziehen&nbsp;·&nbsp;Strahl ausrichten&nbsp;&nbsp;|&nbsp;&nbsp;im Graphen ziehen&nbsp;·&nbsp;θ abfahren&nbsp;&nbsp;|&nbsp;&nbsp;Leertaste&nbsp;·&nbsp;abspielen'
  });

  OV.addHelp(
    '<h3>Optics</h3>' +
    '<p>Eight labs that follow a Physik III course (conventions as in Gross). Most draw on a flat 2-D canvas; drag directly in the picture.</p>' +
    '<ul>' +
    '<li><b>Refraction</b>: one interface, as an exact wave, a Huygens construction or Fermat\'s least-time path, with the Fresnel curves.</li>' +
    '<li><b>Polarization</b>: a light wave in 3-D through polarisers and wave plates (Jones calculus, Poincaré sphere, Malus\' law).</li>' +
    '<li><b>Rays</b>: geometric optics: thin-lens instruments, mirrors, exact ray tracing with aberrations, prism, fibre and rainbow.</li>' +
    '<li><b>Diffraction</b>: light bending around slits, apertures and gratings.</li>' +
    '<li><b>Interference</b>: superposing coherent waves: double slit, thin films, interferometers.</li>' +
    '<li><b>Fourier optics</b>: Abbe\'s theory of image formation in a 4f system with filters in the Fourier plane.</li>' +
    '<li><b>Dispersion</b>: phase vs group velocity, the Lorentz atom, why light slows down in matter.</li>' +
    '<li><b>Light quanta</b>: light as photons.</li>' +
    '</ul>' +
    '<h3>Refraction (Brechung &amp; Reflexion)</h3>' +
    '<p>Light meets the plane boundary between n₁ (top) and n₂ (bottom). Three views: <b>Wave</b> is the exact Maxwell solution for a ' +
    'finite beam (colour = the field E_z for s, H_z for p; or the time-averaged intensity), <b>Huygens</b> builds the refracted front as the ' +
    'envelope of secondary wavelets, and <b>Fermat</b> shows that the real path is the one of least optical path length. Beside the scene sit the ' +
    'Fresnel curves (R and T, the amplitudes r and t, or the phase of r) and a bar showing where the power goes.</p>' +
    '<p><b>Interact:</b> drag in the scene to aim the beam, drag across the graph to scan θ₁, or pick a preset (Brewster angle, total reflection, ' +
    'metal…). In the Fermat view drag A, B or the crossing point P; <b>Space</b> starts the photon race (elsewhere it pauses the animation). ' +
    'Set κ₂ &gt; 0 for an absorbing medium (n₂ + iκ₂).</p>' +
    '<p><b>Conventions</b> (Gross): s = E ⊥ plane of incidence, p = E ∥ plane of incidence; ' +
    '<code>r⊥ = (cosθe − n cosθt)/(cosθe + n cosθt)</code>, <code>r∥ = −tan(θe−θt)/tan(θe+θt)</code> with n = n₂/n₁. ' +
    'So at normal incidence r⊥ = r∥ and both are negative going into a denser medium (phase jump π).</p>' +
    '<p><b>Try this:</b> load <i>Brewster angle</i> and switch between s and p: the p reflection vanishes. Then load <i>total reflection</i> ' +
    'and watch the evanescent field below the interface shrink as θ₁ grows; the readout gives its penetration depth.</p>',

    '<h3>Optik</h3>' +
    '<p>Acht Labore entlang einer Physik-III-Vorlesung (Konventionen wie bei Gross). Die meisten zeichnen auf eine flache 2-D-Fläche; ziehe direkt im Bild.</p>' +
    '<ul>' +
    '<li><b>Brechung</b>: eine Grenzfläche, als exakte Welle, Huygens-Konstruktion oder Fermats Weg kürzester Zeit, dazu die Fresnel-Kurven.</li>' +
    '<li><b>Polarisation</b>: eine Lichtwelle in 3-D durch Polarisatoren und Verzögerungsplatten (Jones-Formalismus, Poincaré-Kugel, Gesetz von Malus).</li>' +
    '<li><b>Strahlenoptik</b>: Instrumente aus dünnen Linsen, Spiegel, exakte Strahlverfolgung mit Abbildungsfehlern, Prisma, Lichtleiter und Regenbogen.</li>' +
    '<li><b>Beugung</b>: Licht hinter Spalten, Blenden und Gittern.</li>' +
    '<li><b>Interferenz</b>: Überlagerung kohärenter Wellen: Doppelspalt, dünne Schichten, Interferometer.</li>' +
    '<li><b>Fourier-Optik</b>: Abbesche Theorie der Bildentstehung im 4f-Aufbau mit Filtern in der Fourier-Ebene.</li>' +
    '<li><b>Dispersion</b>: Phasen- und Gruppengeschwindigkeit, das Lorentz-Atom, warum Licht in Materie langsamer wird.</li>' +
    '<li><b>Lichtquanten</b>: Licht als Photonen.</li>' +
    '</ul>' +
    '<h3>Brechung (Brechung, Reflexion, Totalreflexion)</h3>' +
    '<p>Licht trifft auf die ebene Grenzfläche zwischen n₁ (oben) und n₂ (unten). Drei Ansichten: <b>Welle</b> ist die exakte Maxwell-Lösung ' +
    'für einen endlichen Strahl (Farbe = Feld E_z bei s, H_z bei p; oder die zeitlich gemittelte Intensität), <b>Huygens</b> konstruiert die gebrochene ' +
    'Front als Einhüllende der Elementarwellen, und <b>Fermat</b> zeigt, dass der tatsächliche Weg der mit der kürzesten optischen Weglänge ist. ' +
    'Neben der Szene stehen die Fresnel-Kurven (R und T, die Amplituden r und t oder die Phase von r) und ein Balken, der zeigt, wohin die Leistung geht.</p>' +
    '<p><b>Bedienung:</b> in der Szene ziehen, um den Strahl auszurichten; über den Graphen ziehen, um θ₁ abzufahren; oder eine Voreinstellung wählen ' +
    '(Brewster-Winkel, Totalreflexion, Metall …). In der Fermat-Ansicht A, B oder den Durchtrittspunkt P ziehen; die <b>Leertaste</b> startet den ' +
    'Photonen-Wettlauf (sonst pausiert sie die Animation). κ₂ &gt; 0 ergibt ein absorbierendes Medium (n₂ + iκ₂).</p>' +
    '<p><b>Konventionen</b> (Gross): s = E ⊥ Einfallsebene, p = E ∥ Einfallsebene; ' +
    '<code>r⊥ = (cosθe − n cosθt)/(cosθe + n cosθt)</code>, <code>r∥ = −tan(θe−θt)/tan(θe+θt)</code> mit n = n₂/n₁. ' +
    'Bei senkrechtem Einfall ist also r⊥ = r∥, und beim Übergang ins dichtere Medium sind beide negativ (Phasensprung π).</p>' +
    '<p><b>Probiere:</b> Lade <i>Brewster-Winkel</i> und schalte zwischen s und p um: Die p-Reflexion verschwindet. Lade dann <i>Totalreflexion</i> ' +
    'und sieh zu, wie das evaneszente Feld unter der Grenzfläche mit wachsendem θ₁ schrumpft; die Auswertung nennt seine Eindringtiefe.</p>'
  );

  /* ---- state -------------------------------------------------------------- */
  var S = {
    view: 'wave', n1: 1.0, n2: 1.5, k2: 0, th: 45, pol: 's', lam: 532,
    beam: true, rays: true, angles: true, show: 'field', graph: 'R',
    playing: true, t: 0, speed: 1,
    /* Huygens */
    hT: 0,
    /* Fermat: A in medium 1, B in medium 2, crossing point P (scene units = λ) */
    fA: [-4.5, 4], fB: [4, -4], fP: 0.5, fRace: 0, fRacing: false
  };
  state.rf = S;

  var PRESETS = [
    { name: 'air → glass', n1: 1, n2: 1.5, k2: 0, th: 45, pol: 's', desc: 'Light enters the denser medium and bends TOWARD the normal (θ₂ < θ₁). The wavelength inside is shorter by n₂, so the wavefronts crowd together. About 5–10 % is reflected.' },
    { name: 'Brewster angle', n1: 1, n2: 1.5, k2: 0, th: 56.31, pol: 'p', desc: 'At θ_B = arctan(n₂/n₁) the reflected and refracted rays are perpendicular. A p-polarised wave (E in the plane of incidence) is then NOT reflected at all: the dipoles in the glass would have to radiate along their own axis, which they cannot. Switch to s to see the reflection come back.' },
    { name: 'total reflection', n1: 1.5, n2: 1, k2: 0, th: 55, pol: 's', desc: 'From glass into air beyond the critical angle θc = arcsin(n₂/n₁) ≈ 41.8°: nothing is transmitted, R = 1. The field still leaks across as an EVANESCENT wave that travels along the surface and decays within about a wavelength.' },
    { name: 'critical angle', n1: 1.5, n2: 1, k2: 0, th: 41.5, pol: 's', desc: 'Just below θc the refracted ray skims along the surface (θ₂ → 90°) and the transmitted power drops to zero. Nudge θ₁ past θc and watch the beam below the interface turn into an evanescent field.' },
    { name: 'water → air', n1: 1.333, n2: 1, k2: 0, th: 30, pol: 's', desc: 'A fish looks up: from water every direction above the surface is squeezed into a cone of half-angle θc ≈ 48.6° (Snell\'s window). Beyond it the surface acts as a perfect mirror.' },
    { name: 'air → diamond', n1: 1, n2: 2.42, k2: 0, th: 30, pol: 's', desc: 'Diamond has a huge index: strong bending, R ≈ 17 % at normal incidence, and a tiny critical angle (24.4°) inside: light that enters gets trapped by total reflection, which is the sparkle.' },
    { name: 'metal (silver)', n1: 1, n2: 0.13, k2: 3.99, th: 30, pol: 's', desc: 'A metal has a complex index n + iκ with large κ: the wave dies within a few nanometres (skin depth) and almost everything is reflected (silver R ≈ 96 %). The tiny remainder is absorbed, not transmitted.' }
  ];

  /* ---- layout ------------------------------------------------------------- */
  var LAY = null;
  function layout() {
    var W = OV.W, H = OV.H, top = OV.topInset(64), bot = 48, wide = W >= 940;
    var sc, gr, en;
    if (wide) {
      var gw = Math.max(300, Math.min(420, W * 0.34));
      sc = { x: 14, y: top, w: W - gw - 40, h: H - top - bot };
      gr = { x: W - gw - 14, y: top, w: gw, h: Math.min(310, (H - top - bot) * 0.6) };
      en = { x: gr.x, y: gr.y + gr.h + 12, w: gw, h: Math.min(150, H - bot - (gr.y + gr.h + 12)) };
    } else {
      var gh = Math.max(200, (H - top - bot) * 0.36);
      sc = { x: 14, y: top, w: W - 28, h: H - top - bot - gh - 10 };
      gr = { x: 14, y: sc.y + sc.h + 10, w: (W - 40) * 0.62, h: gh };
      en = { x: gr.x + gr.w + 12, y: gr.y, w: W - 28 - gr.w - 12, h: gh };
    }
    /* scene: square-ish window in units of the vacuum wavelength λ */
    var span = S.view === 'fermat' ? 12 : 11;                      /* λ across the shorter side */
    var ppl = Math.min(sc.w, sc.h) / span;                          /* pixels per λ */
    LAY = { sc: sc, gr: gr, en: en, ppl: ppl, cx: sc.x + sc.w / 2, cy: sc.y + sc.h / 2 };
    return LAY;
  }
  function toPx(x, y) { return [LAY.cx + x * LAY.ppl, LAY.cy - y * LAY.ppl]; }
  function toW(px, py) { return [(px - LAY.cx) / LAY.ppl, (LAY.cy - py) / LAY.ppl]; }

  /* ---- physics ------------------------------------------------------------ */
  function n2c() { return O.C(S.n2, S.k2); }
  function fres(thDeg) { return O.fresnel(S.n1, n2c(), thDeg * DEG); }

  /* complex field on the raster: E_z (s) or H_z (p), units of λ, k₀ = 2π */
  var FIELD = null, fieldKey = '';
  function computeField(force) {
    var sc = LAY.sc, step = 3;
    var nx = Math.max(40, Math.round(sc.w / step)), ny = Math.max(40, Math.round(sc.h / step));
    var key = [S.n1, S.n2, S.k2, S.th, S.pol, S.beam, nx, ny, LAY.ppl.toFixed(3)].join('|');
    if (!force && key === fieldKey && FIELD) return FIELD;
    fieldKey = key;
    var re = new Float32Array(nx * ny), im = new Float32Array(nx * ny);
    var k0 = 2 * Math.PI, th = S.th * DEG;
    /* angular spectrum of a Gaussian beam (waist w0 at the origin) */
    var comps = [];
    if (S.beam) {
      var w0 = 2.2, M = 27, sig = 2 / (k0 * S.n1 * w0), j;      /* angular 1/e half-width */
      for (j = 0; j < M; j++) {
        var a = -3 * sig + 6 * sig * j / (M - 1), tj = th + a;
        if (tj <= -89.5 * DEG || tj >= 89.5 * DEG) continue;
        comps.push({ th: tj, w: Math.exp(-(a / sig) * (a / sig)) });
      }
      var ws = 0; for (j = 0; j < comps.length; j++) ws += comps[j].w;
      for (j = 0; j < comps.length; j++) comps[j].w /= ws * 0.5;   /* peak field ≈ 1-2 at the waist */
      var pk = 0; for (j = 0; j < comps.length; j++) pk += comps[j].w;
      for (j = 0; j < comps.length; j++) comps[j].w /= pk;          /* incident peak = 1 */
    } else comps.push({ th: th, w: 1 });
    var nc = n2c(), ci, i, yy;
    var xs = new Float32Array(nx), ys = new Float32Array(ny);
    for (i = 0; i < nx; i++) xs[i] = ((sc.x + (i + 0.5) * sc.w / nx) - LAY.cx) / LAY.ppl;
    for (i = 0; i < ny; i++) ys[i] = (LAY.cy - (sc.y + (i + 0.5) * sc.h / ny)) / LAY.ppl;
    for (ci = 0; ci < comps.length; ci++) {
      var cp = comps[ci], f = O.fresnel(S.n1, nc, cp.th);
      var kx = k0 * f.kx, k1 = k0 * f.k1y, k2r = k0 * f.k2y.re, k2i = k0 * f.k2y.im;
      var r, t;
      if (S.pol === 's') { r = f.rs; t = f.ts; }
      else { r = O.cscale(f.rp, -1); t = O.C(1 + r.re, r.im); }       /* H_z: ρ = −r_∥, τ = 1 + ρ */
      var w = cp.w;
      for (yy = 0; yy < ny; yy++) {
        var y = ys[yy], row = yy * nx;
        if (y >= 0) {
          var ci1 = Math.cos(-k1 * y), si1 = Math.sin(-k1 * y), cr1 = Math.cos(k1 * y), sr1 = Math.sin(k1 * y);
          /* incident e^{i(kx x − k1 y)} + r e^{i(kx x + k1 y)} = e^{ikx x}[e^{-ik1y} + r e^{ik1y}] */
          var Ar = ci1 + r.re * cr1 - r.im * sr1, Ai = si1 + r.re * sr1 + r.im * cr1;
          for (i = 0; i < nx; i++) {
            var px = kx * xs[i], cx = Math.cos(px), sx = Math.sin(px);
            re[row + i] += w * (cx * Ar - sx * Ai); im[row + i] += w * (cx * Ai + sx * Ar);
          }
        } else {
          /* t e^{i(kx x − k2 y)}, k2 complex: e^{-i k2r y} e^{k2i y} (y < 0 → decays) */
          var dec = Math.exp(k2i * y), c2 = Math.cos(-k2r * y) * dec, s2 = Math.sin(-k2r * y) * dec;
          var Br = t.re * c2 - t.im * s2, Bi = t.re * s2 + t.im * c2;
          for (i = 0; i < nx; i++) {
            var qx = kx * xs[i], ccx = Math.cos(qx), ssx = Math.sin(qx);
            re[row + i] += w * (ccx * Br - ssx * Bi); im[row + i] += w * (ccx * Bi + ssx * Br);
          }
        }
      }
    }
    /* normalisation: p-waves carry H = nE, so scale medium 2 back for display */
    var amax = 0.0001;
    for (i = 0; i < re.length; i++) { var m2 = re[i] * re[i] + im[i] * im[i]; if (m2 > amax) amax = m2; }
    FIELD = { re: re, im: im, nx: nx, ny: ny, amax: Math.sqrt(amax) };
    return FIELD;
  }

  /* ---- drawing: the wave view --------------------------------------------- */
  function drawWave() {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc;
    var F = computeField(false);
    var lamRGB = O.lambdaRGB(S.lam), P = [lamRGB[0] * 255, lamRGB[1] * 255, lamRGB[2] * 255];
    var bg = c.bgRGB, N = c.light ? [70, 90, 140] : [40, 60, 110];
    var wt = 2 * Math.PI * S.t, cw = Math.cos(wt), sw = Math.sin(wt);
    var norm = S.show === 'intensity' ? 1 / (F.amax * F.amax) : 1 / Math.max(0.6, Math.min(F.amax, 2.2));
    var re = F.re, im = F.im, nx = F.nx, show = S.show;
    var gamma = S.show === 'intensity' ? 0.75 : 1;
    OV.raster(nx, F.ny, function (i, j, out) {
      var k = j * nx + i, v;
      if (show === 'intensity') {
        v = Math.pow((re[k] * re[k] + im[k] * im[k]) * norm, gamma);
        if (v > 1) v = 1;
        out[0] = bg[0] + v * (P[0] - bg[0]); out[1] = bg[1] + v * (P[1] - bg[1]); out[2] = bg[2] + v * (P[2] - bg[2]);
      } else {
        v = (re[k] * cw + im[k] * sw) * norm;          /* Re(A e^{-iωt}) */
        if (v > 1) v = 1; else if (v < -1) v = -1;
        if (v >= 0) { out[0] = bg[0] + v * (P[0] - bg[0]); out[1] = bg[1] + v * (P[1] - bg[1]); out[2] = bg[2] + v * (P[2] - bg[2]); }
        else { v = -v * 0.75; out[0] = bg[0] + v * (N[0] - bg[0]); out[1] = bg[1] + v * (N[1] - bg[1]); out[2] = bg[2] + v * (N[2] - bg[2]); }
      }
    }, sc.x, sc.y, sc.w, sc.h, true);
    drawMedia(true);
    if (S.rays) drawRays();
  }

  /* media tint, interface, normal, n labels */
  function drawMedia(overField) {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc, y0 = LAY.cy;
    ctx.save(); ctx.beginPath(); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip();
    /* the denser medium gets the glass tint; a metal is tinted grey */
    var dense2 = S.n2 >= S.n1 || S.k2 > 0;
    ctx.fillStyle = S.k2 > 0 ? (c.light ? 'rgba(120,130,150,0.22)' : 'rgba(170,180,200,0.13)') : c.glass;
    if (dense2) ctx.fillRect(sc.x, y0, sc.w, sc.y + sc.h - y0);
    else ctx.fillRect(sc.x, sc.y, sc.w, y0 - sc.y);
    OV.line(sc.x, y0, sc.x + sc.w, y0, c.glassEdge, 2);
    OV.line(LAY.cx, sc.y + 8, LAY.cx, sc.y + sc.h - 8, c.muted, 1.2, [6, 6]);
    ctx.restore();
    ctx.strokeStyle = c.line2; ctx.lineWidth = 1; ctx.strokeRect(sc.x + 0.5, sc.y + 0.5, sc.w - 1, sc.h - 1);
    var lbl1 = 'n₁ = ' + fmt(S.n1), lbl2 = 'n₂ = ' + fmt(S.n2) + (S.k2 > 0 ? ' + ' + fmt(S.k2) + 'i' : '');
    OV.pill(lbl1, sc.x + 10, sc.y + 18, c.text, 13, 'left');
    OV.pill(lbl2, sc.x + 10, sc.y + sc.h - 18, c.text, 13, 'left');
    OV.pill(T('normal'), LAY.cx + 6, sc.y + 18, c.muted, 11, 'left', 0.6);
  }

  /* ray arrows with thickness ∝ power, polarisation symbols and angle arcs */
  function drawRays() {
    var c = OV.col(), ctx = OV.ctx, f = fres(S.th), th = S.th * DEG;
    var L = Math.min(LAY.sc.w, LAY.sc.h) * 0.42, ox = LAY.cx, oy = LAY.cy;
    var R = S.pol === 's' ? f.Rs : f.Rp, Tt = S.pol === 's' ? f.Ts : f.Tp;
    var rayCol = c.light ? '#1b2330' : '#ffffff';
    function ray(x0, y0, x1, y1, power, dashed) {
      if (power < 0.002) return;
      ctx.globalAlpha = 0.25 + 0.75 * Math.min(1, Math.sqrt(power));
      ctx.shadowColor = c.light ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4;
      OV.arrow(x0, y0, x1, y1, rayCol, 1.2 + 3.6 * Math.sqrt(power), 13);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      /* polarisation glyphs: dots (s, out of the page) or bars (p, in the plane) */
      var dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy), ux = dx / l, uy = dy / l, k;
      for (k = 1; k <= 3; k++) {
        var px = x0 + dx * (k / 4.4), py = y0 + dy * (k / 4.4);
        if (S.pol === 's') { OV.dot(px, py, 3.2, c.bg, rayCol); OV.dot(px, py, 1.3, rayCol); }
        else OV.line(px - uy * 7, py + ux * 7, px + uy * 7, py - ux * 7, rayCol, 2);
      }
    }
    /* incident: from the upper left toward the origin */
    ray(ox - Math.sin(th) * L, oy - Math.cos(th) * L, ox, oy, 1);
    ray(ox, oy, ox + Math.sin(th) * L, oy - Math.cos(th) * L, R);
    var th2 = f.thetaT;
    if (isFinite(th2)) ray(ox, oy, ox + Math.sin(th2) * L, oy + Math.cos(th2) * L, Tt);
    if (S.angles) {
      var ar = 46;
      OV.angleArc(ox, oy, ar, -Math.PI / 2 - th, -Math.PI / 2, c.warn, 'θ₁');
      OV.angleArc(ox, oy, ar + 12, -Math.PI / 2, -Math.PI / 2 + th, c.warn, "θ₁'");
      if (isFinite(th2)) OV.angleArc(ox, oy, ar, Math.PI / 2 - th2, Math.PI / 2, c.accent2, 'θ₂');
    }
    if (f.tir) {
      var dpx = f.depth * LAY.ppl, by = S.n2 < S.n1 ? oy + dpx : oy - dpx;
      OV.line(ox + 40, oy, ox + 40, by, c.pink, 2);
      OV.line(ox + 34, by, ox + 46, by, c.pink, 2);
      OV.pill(T('evanescent') + ': d = ' + fmt(f.depth) + ' λ', ox + 52, (oy + by) / 2 + 12, c.pink, 12, 'left');
    }
  }

  /* ---- Huygens view ------------------------------------------------------- */
  function drawHuygens() {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc, th = S.th * DEG;
    drawMedia(false);
    var v1 = 1 / S.n1, v2 = 1 / S.n2, lam1 = v1, lam2 = v2;   /* λ in each medium (vacuum λ = 1, c = 1) */
    var s1 = Math.sin(th), c1 = Math.cos(th), f = fres(S.th), th2 = f.thetaT, tir = !isFinite(th2) || S.k2 > 0;
    var half = (Math.max(sc.w, sc.h) / LAY.ppl) * 0.75;
    /* the "current" front reaches the interface at x_hit = X0 + v1·t/sinθ; loop over the scene */
    var X0 = -half, period = (2 * half) * s1 / v1 + 6;
    var tt = ((S.hT % period) + period) % period;
    /* p·d on the current front (d = direction of propagation); it stays finite at normal incidence, x_hit = d0/sinθ does not */
    var d0 = X0 * s1 + v1 * tt, xHit = d0 / s1;
    var lamCol = O.lambdaCss(S.lam), lamDim = O.lambdaCss(S.lam, 0.45), k;
    /* the piece of the front p·(nx, ny) = D on one side of the interface (up: y ≥ 0) */
    function front(nx, ny, D, up, color, width, dash) {
      var L = 2 * half, a = [D * nx - ny * L, D * ny + nx * L], b = [D * nx + ny * L, D * ny - nx * L], sg = up ? 1 : -1, t;
      if (a[1] * sg < 0 && b[1] * sg < 0) return;
      if (a[1] * sg < 0) { t = a[1] / (a[1] - b[1]); a = [a[0] + t * (b[0] - a[0]), 0]; }
      else if (b[1] * sg < 0) { t = b[1] / (b[1] - a[1]); b = [b[0] + t * (a[0] - b[0]), 0]; }
      a = toPx(a[0], a[1]); b = toPx(b[0], b[1]);
      OV.line(a[0], a[1], b[0], b[1], color, width, dash);
    }
    ctx.save(); ctx.beginPath(); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip();
    /* incident fronts: p·d = const with d = (s1, −c1); draw several, spaced λ₁, behind the current one */
    for (k = 0; k <= 14; k++) front(s1, -c1, d0 - k * lam1, true, k === 0 ? lamCol : lamDim, k === 0 ? 3 : 1.5);
    /* wavelets: from interface points already hit, radius v2·(t − t_hit) below, v1·(…) above */
    var nW = 9, xs = [];
    for (k = 0; k < nW; k++) xs.push(-half * 0.55 + k * (half * 1.1) / (nW - 1));
    for (k = 0; k < xs.length; k++) {
      var xk = xs[k], dt = (d0 - xk * s1) / v1, pc = toPx(xk, 0); if (dt < 0) continue;
      var r2 = v2 * dt * LAY.ppl, r1 = v1 * dt * LAY.ppl;
      ctx.beginPath(); ctx.arc(pc[0], pc[1], r2, 0, Math.PI); ctx.strokeStyle = c.accent2; ctx.globalAlpha = 0.7; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(pc[0], pc[1], r1, Math.PI, 2 * Math.PI); ctx.strokeStyle = c.warn; ctx.globalAlpha = 0.45; ctx.stroke();
      ctx.globalAlpha = 1;
      OV.dot(pc[0], pc[1], 3, c.text);
    }
    /* envelopes = refracted and reflected fronts: p·d2 = v2·(t − t0), p·dr = v1·(t − t0) */
    if (!tir) {
      var s2 = Math.sin(th2), c2 = Math.cos(th2);
      for (k = 0; k <= 14; k++) front(s2, -c2, d0 * v2 / v1 - k * lam2, false, k === 0 ? c.accent2 : O.lambdaCss(S.lam, 0.4), k === 0 ? 3 : 1.5);
    }
    front(s1, c1, d0, true, c.warn, 2.4, [7, 5]);
    if (isFinite(xHit)) { var pH = toPx(xHit, 0); OV.dot(pH[0], pH[1], 5, c.pink, c.bg); }
    ctx.restore();
    var msg = tir ? T('No common tangent below: the wavelets outrun the point sweeping along the surface → no refracted wave (total reflection).')
                  : T('The common tangent (envelope) of the wavelets is the refracted wavefront.');
    OV.note(msg, sc.x + sc.w / 2, sc.y + sc.h - 40, tir ? c.pink : c.accent2, 12, sc.w - 40);
    /* explain the geometry: in the time Δt the front sweeps λ₁ in medium 1, λ₂ in medium 2 */
    OV.pill(T('wavelets: radius v·Δt, v = c/n'), sc.x + sc.w - 12, sc.y + 18, c.muted, 11, 'right');
  }

  /* ---- Fermat view -------------------------------------------------------- */
  function optPath(x) {
    var A = S.fA, B = S.fB;
    return S.n1 * Math.hypot(x - A[0], A[1]) + S.n2 * Math.hypot(B[0] - x, B[1]);
  }
  function fermatMin() {
    var A = S.fA, B = S.fB, lo = Math.min(A[0], B[0]) - 1, hi = Math.max(A[0], B[0]) + 1, i;
    /* golden-section on a convex function */
    var gr = (Math.sqrt(5) - 1) / 2, a = lo, b = hi, x1 = b - gr * (b - a), x2 = a + gr * (b - a), f1 = optPath(x1), f2 = optPath(x2);
    for (i = 0; i < 80; i++) { if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = b - gr * (b - a); f1 = optPath(x1); } else { a = x1; x1 = x2; f1 = f2; x2 = a + gr * (b - a); f2 = optPath(x2); } }
    return (a + b) / 2;
  }
  function drawFermat() {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc;
    drawMedia(false);
    var A = S.fA, B = S.fB, xm = fermatMin(), i;
    var pA = toPx(A[0], A[1]), pB = toPx(B[0], B[1]);
    /* candidate paths, coloured by optical path length (relative to the minimum) */
    var Lmin = optPath(xm), cands = [];
    for (i = -10; i <= 10; i++) cands.push(xm + i * 0.6);
    ctx.save(); ctx.beginPath(); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip();
    for (i = 0; i < cands.length; i++) {
      var xc = cands[i], pp = toPx(xc, 0), ex = Math.min(1, (optPath(xc) - Lmin) / 3);
      ctx.globalAlpha = 0.18 + 0.25 * (1 - ex);
      OV.poly([pA, pp, pB], c.muted, 1.2);
    }
    ctx.globalAlpha = 1;
    /* user's path and the least-time path */
    var pP = toPx(S.fP, 0), pM = toPx(xm, 0);
    OV.poly([pA, pM, pB], c.good, 3.2);
    OV.poly([pA, pP, pB], c.warn, 2.2, [7, 5]);
    /* photon race: dots leave A together, speed c/n */
    if (S.fRacing || S.fRace > 0) {
      var tau = S.fRace;
      for (i = 0; i < cands.length; i++) {
        var x = cands[i], l1 = Math.hypot(x - A[0], A[1]), l2 = Math.hypot(B[0] - x, B[1]), pos;
        var d1 = tau / S.n1;                                  /* distance covered in medium 1 at time τ */
        if (d1 <= l1) pos = [A[0] + (x - A[0]) * d1 / l1, A[1] - A[1] * d1 / l1];
        else {
          var d2 = (tau - S.n1 * l1) / S.n2;
          if (d2 >= l2) pos = [B[0], B[1]];
          else pos = [x + (B[0] - x) * d2 / l2, B[1] * d2 / l2];
        }
        var pp2 = toPx(pos[0], pos[1]), win = Math.abs(x - xm) < 0.31;
        OV.dot(pp2[0], pp2[1], win ? 5 : 3.5, win ? c.good : O.lambdaCss(S.lam), c.bg);
      }
    }
    ctx.restore();
    OV.dot(pA[0], pA[1], 7, c.accent, c.bg); OV.pill('A', pA[0] + 10, pA[1] - 12, c.accent, 13);
    OV.dot(pB[0], pB[1], 7, c.accent, c.bg); OV.pill('B', pB[0] + 10, pB[1] + 12, c.accent, 13);
    OV.dot(pP[0], pP[1], 6, c.warn, c.bg);
    OV.dot(pM[0], pM[1], 4, c.good);
    /* the angles of the least-time path obey Snell */
    var s1 = (xm - A[0]) / Math.hypot(xm - A[0], A[1]), s2 = (B[0] - xm) / Math.hypot(B[0] - xm, B[1]);
    OV.pill('n₁ sinθ₁ = ' + (S.n1 * s1).toFixed(4) + '   n₂ sinθ₂ = ' + (S.n2 * s2).toFixed(4), sc.x + sc.w / 2, sc.y + sc.h - 46, c.good, 12, 'center');
  }

  /* ---- graph + energy card ------------------------------------------------ */
  var GRAPH = null;
  function drawGraph() {
    var c = OV.col(), g = LAY.gr, i;
    var cs = c.accent2, cp = c.pink;
    var curves = [], yr, ylabel, title;
    function fn(sel) { return function (a) { var f = fres(Math.min(a, 89.99)); return sel(f); }; }
    if (S.graph === 'R') {
      title = T('Reflectance R and transmittance T');
      yr = [0, 1]; ylabel = 'R, T';
      curves.push({ fn: fn(function (f) { return f.Rs; }), color: cs, label: 'R⊥ (s)', width: 2.2 });
      curves.push({ fn: fn(function (f) { return f.Rp; }), color: cp, label: 'R∥ (p)', width: 2.2 });
      if (!(S.k2 > 0)) {
        curves.push({ fn: fn(function (f) { return f.Ts; }), color: cs, label: 'T⊥', dash: [6, 4], width: 1.6 });
        curves.push({ fn: fn(function (f) { return f.Tp; }), color: cp, label: 'T∥', dash: [6, 4], width: 1.6 });
      }
    } else if (S.graph === 'r') {
      title = T('Amplitude coefficients (Gross convention)');
      var tmax = 2 * S.n1 / (S.n1 + Math.min(S.n2, S.n1)) + 0.1;
      yr = [-1, Math.max(1.05, Math.min(3, tmax + 0.2))]; ylabel = 'r, t';
      var re = function (z) { return Math.abs(z.im) > 1e-9 ? NaN : z.re; };
      curves.push({ fn: fn(function (f) { return re(f.rs); }), color: cs, label: 'r⊥', width: 2.2 });
      curves.push({ fn: fn(function (f) { return re(f.rp); }), color: cp, label: 'r∥', width: 2.2 });
      curves.push({ fn: fn(function (f) { return re(f.ts); }), color: cs, label: 't⊥', dash: [6, 4], width: 1.6 });
      curves.push({ fn: fn(function (f) { return re(f.tp); }), color: cp, label: 't∥', dash: [6, 4], width: 1.6 });
      if (S.k2 > 0 || S.n2 < S.n1) curves.push({ fn: fn(function (f) { return Math.sqrt(f.Rs); }), color: c.muted, label: T('|r| (complex)'), dash: [2, 3], width: 1.2 });
    } else {
      title = T('Phase jump of the reflected wave');
      yr = [-180, 180]; ylabel = T('phase (°)');
      curves.push({ fn: fn(function (f) { return f.Rs < 1e-12 ? NaN : O.carg(f.rs) / DEG; }), color: cs, label: 'δ⊥ = arg r⊥', width: 2.2, n: 600 });
      curves.push({ fn: fn(function (f) { return f.Rp < 1e-12 ? NaN : O.carg(f.rp) / DEG; }), color: cp, label: 'δ∥ = arg r∥', width: 2.2, n: 600 });
    }
    var vl = [{ x: S.th, color: c.warn, label: 'θ₁ = ' + fmt(S.th) + '°', dash: [1, 0], width: 2 }];
    var tb = O.brewster(S.n1, S.n2) / DEG, tc = O.critical(S.n1, S.n2) / DEG;
    if (!(S.k2 > 0)) vl.push({ x: tb, color: c.good, label: 'θ_B', row: 1 });
    if (isFinite(tc) && !(S.k2 > 0)) vl.push({ x: tc, color: c.orange, label: 'θc', row: 2 });
    var bands = (isFinite(tc) && !(S.k2 > 0)) ? [{ x0: tc, x1: 90, color: c.light ? 'rgba(194,24,155,0.06)' : 'rgba(255,92,200,0.07)' }] : null;
    GRAPH = OV.plot(g, { title: title, xr: [0, 90], yr: yr, xlabel: T('angle of incidence θ₁ (°)'), ylabel: ylabel, curves: curves, vlines: vl, bands: bands, xticks: [0, 15, 30, 45, 60, 75, 90],
      legendAt: S.graph === 'R' ? [0.02, 0.45] : S.graph === 'r' ? [0.02, 0.62] : [0.02, 0.98] });
    /* markers at the current angle */
    var f = fres(S.th);
    if (S.graph === 'R') { OV.dot(GRAPH.X(S.th), GRAPH.Y(f.Rs), 4, cs, c.bg); OV.dot(GRAPH.X(S.th), GRAPH.Y(f.Rp), 4, cp, c.bg); }
    drawEnergy(f);
  }
  function drawEnergy(f) {
    var c = OV.col(), e = LAY.en, ctx = OV.ctx;
    if (e.h < 90) return;
    OV.card(e.x, e.y, e.w, e.h, T('Where does the light go?'));
    var rows = [['s', f.Rs, f.Ts], ['p', f.Rp, f.Tp]], bx = e.x + 44, bw = e.w - 58, i;
    for (i = 0; i < 2; i++) {
      var y = e.y + 34 + i * 44, R = rows[i][1], Tt = S.k2 > 0 ? 0 : rows[i][2], A = Math.max(0, 1 - R - Tt);   /* a metal absorbs what it does not reflect */
      OV.text(rows[i][0] === 's' ? '⊥ s' : '∥ p', e.x + 12, y + 9, rows[i][0] === S.pol ? c.text : c.muted, 12, 'left', 'middle', '700');
      ctx.fillStyle = c.panel2; OV.rrect(bx, y, bw, 18, 5); ctx.fill();
      ctx.fillStyle = c.warn; ctx.fillRect(bx, y, bw * R, 18);
      ctx.fillStyle = c.accent2; ctx.fillRect(bx + bw * R, y, bw * Tt, 18);
      if (A > 0.001) { ctx.fillStyle = c.muted; ctx.fillRect(bx + bw * (R + Tt), y, bw * A, 18); }
      /* labels under the bar, coloured like their segment (never overlap) */
      var lab = 'R ' + (100 * R).toFixed(1) + '%', lx = bx;
      OV.text(lab, lx, y + 27, c.warn, 11, 'left', 'middle', '700');
      if (!(S.k2 > 0)) OV.text('T ' + (100 * Tt).toFixed(1) + '%', lx + 78, y + 27, c.accent2, 11, 'left', 'middle', '700');
      if (A > 0.0005) OV.text(T('absorbed') + ' ' + (100 * A).toFixed(1) + '%', lx + 78, y + 27, c.muted, 11, 'left', 'middle', '700');
    }
    if (e.h > 130) {
      var msg = S.k2 > 0 ? T('Metal: the rest is absorbed within the skin depth.')
              : f.tir ? T('Total internal reflection: R = 1 for both polarisations.')
              : T('R + T = 1: energy is conserved at the interface.');
      OV.textFit(msg, e.x + 12, e.y + e.h - 16, c.muted, 11.5, e.w - 24, 'left');
    }
  }

  /* ---- main render -------------------------------------------------------- */
  function render() {
    if (state.mode !== 'refraction') return;
    overlays();                       /* first: the formula's height fixes the layout's top edge */
    OV.begin(); layout();
    if (S.view === 'wave') drawWave();
    else if (S.view === 'huygens') drawHuygens();
    else drawFermat();
    if (S.view !== 'fermat') drawGraph();
    else drawFermatGraph();
  }
  function drawFermatGraph() {
    var c = OV.col(), g = LAY.gr, A = S.fA, B = S.fB, xm = fermatMin();
    var lo = Math.min(A[0], B[0]) - 2, hi = Math.max(A[0], B[0]) + 2, Lm = optPath(xm);
    GRAPH = OV.plot(g, {
      title: T('Optical path length L(x) = n₁·|AP| + n₂·|PB|'), xr: [lo, hi], yr: [Lm * 0.97, Lm + Math.max(2, (optPath(lo) - Lm) * 0.8)],
      xlabel: T('crossing point x on the interface (λ)'), ylabel: 'L / λ',
      curves: [{ fn: optPath, color: c.accent2, width: 2.4 }],
      vlines: [{ x: xm, color: c.good, label: T('minimum'), dash: [1, 0] }, { x: S.fP, color: c.warn, label: 'P', row: 1 }],
      markers: [{ x: xm, y: Lm, color: c.good }, { x: S.fP, y: optPath(S.fP), color: c.warn }]
    });
    var e = LAY.en;
    if (e.h > 90) {
      OV.card(e.x, e.y, e.w, e.h, T('Least time ⇔ Snell'));
      var dL = optPath(S.fP) - Lm;
      OV.text(T('your path P is longer by') + ' ΔL = ' + dL.toFixed(3) + ' λ', e.x + 12, e.y + 42, c.warn, 12, 'left', 'middle', '600');
      OV.text(T('dL/dx = n₁ sinθ₁ − n₂ sinθ₂ = 0 at the minimum'), e.x + 12, e.y + 66, c.text, 12, 'left');
      OV.text(T('Near the minimum L is flat: neighbouring paths'), e.x + 12, e.y + 92, c.muted, 11.5, 'left');
      OV.text(T('arrive in phase and reinforce each other.'), e.x + 12, e.y + 108, c.muted, 11.5, 'left');
    }
  }
  /* the overlays are rebuilt every animation frame: only touch the DOM when their text changed */
  var shown = {};
  function show(key, html, put) { if (shown[key] !== html) { shown[key] = html; put(html); } }
  function overlays() {
    var f = fres(S.th);
    var th2 = isFinite(f.thetaT) ? fmt(f.thetaT / DEG) + '°' : (f.tir ? T('none (total reflection)') : '—');
    if (S.view === 'fermat') {
      show('f', T('Fermat: light travels the path of least time') + ' &nbsp;·&nbsp; <b>δ∫n ds = 0</b> &nbsp;⇒&nbsp; n₁ sinθ₁ = n₂ sinθ₂', setFormula);
      show('s', T('drag A, B or the yellow point P') + ' · ' + T('Space') + ': ' + T('race photons'), setStats);
    } else {
      show('f', T('Snell') + ': <b>n₁ sinθ₁ = n₂ sinθ₂</b> &nbsp;·&nbsp; θ₁ = ' + fmt(S.th) + '°, θ₂ = ' + th2 +
        ' &nbsp;·&nbsp; ' + (S.pol === 's' ? T('s-pol: E ⊥ plane of incidence') : T('p-pol: E ∥ plane of incidence')), setFormula);
      show('s', S.view === 'wave' ? (T('drag in the upper medium to aim the beam') + ' · ' + (S.show === 'field' ? (S.pol === 's' ? T('colour = E_z(x,y,t)') : T('colour = H_z(x,y,t)')) : T('colour = time-averaged intensity'))) : T('Huygens: every point the front touches emits a wavelet'), setStats);
    }
    readout(f);
  }

  /* ---- side-panel readout + contextual explanation ------------------------ */
  function readout(f) {
    if (!ctl.rfReadout) return;
    var tb = O.brewster(S.n1, S.n2) / DEG, tc = O.critical(S.n1, S.n2) / DEG;
    function cf(z) { return Math.abs(z.im) < 5e-4 ? fmt(z.re) : fmt(O.cabs(z)) + '∠' + fmt(O.carg(z) / DEG) + '°'; }
    var rows = [
      ['θ₂', isFinite(f.thetaT) ? fmt(f.thetaT / DEG) + '°' : '—'],
      ['θ_B = arctan(n₂/n₁)', S.k2 > 0 ? '—' : fmt(tb) + '°'],
      ['θc = arcsin(n₂/n₁)', S.k2 > 0 ? '—' : isFinite(tc) ? fmt(tc) + '°' : T('none (n₂ ≥ n₁)')],
      ['r⊥ , r∥', cf(f.rs) + ' , ' + cf(f.rp)],
      ['R⊥ , R∥', (100 * f.Rs).toFixed(2) + '% , ' + (100 * f.Rp).toFixed(2) + '%'],
      ['T⊥ , T∥', S.k2 > 0 ? '—' : (100 * f.Ts).toFixed(2) + '% , ' + (100 * f.Tp).toFixed(2) + '%']
    ];
    if (f.tir) rows.push([T('penetration depth'), fmt(f.depth) + ' λ']);
    if (f.tir) rows.push(['δ⊥ − δ∥', fmt((O.carg(f.rs) - O.carg(f.rp)) / DEG) + '°']);
    var html = '<div class="ro-grid">';
    for (var i = 0; i < rows.length; i++) html += '<span class="k">' + rows[i][0] + '</span><span class="v' + (i === 4 ? ' hl' : '') + '">' + rows[i][1] + '</span>';
    html += '</div>';
    html += '<div class="explain">' + explain(f, tb, tc) + '</div>';
    show('r', html, function (h) { ctl.rfReadout.innerHTML = h; });
  }
  function explain(f, tb, tc) {
    var th = S.th;
    if (S.view === 'fermat') return T('Drag P along the surface: the optical path n₁|AP| + n₂|PB| is smallest exactly where <b>n₁ sinθ₁ = n₂ sinθ₂</b>. Like a lifeguard who runs further on the beach to swim less, light spends less time in the slower medium. Press <b>Space</b> to race photons along all paths at speed c/n.');
    if (S.k2 > 0) return T('<b>Absorbing medium.</b> With n₂ = n + iκ the wave inside decays as e^(−2πκ·depth/λ): for κ ≈ 4 that is a few percent of a wavelength. The light has nowhere to go, so a metal reflects strongly at every angle; the small rest is absorbed (Joule heating), never transmitted.');
    if (Math.abs(th) < 0.5) return T('<b>Normal incidence.</b> Both polarisations behave alike: r = (n₁ − n₂)/(n₁ + n₂), so R = ((n₁ − n₂)/(n₁ + n₂))². For glass that is about 4 % per surface, which is why uncoated lenses lose light at every surface.');
    if (f.tir) return T('<b>Total internal reflection.</b> Beyond θc Snell would need sinθ₂ > 1. Nothing propagates into medium 2 and R = 1, but the field still crosses the boundary as an <b>evanescent wave</b> running along the surface and decaying over') + ' ' + fmt(f.depth) + ' λ. ' + T('The reflected wave picks up a phase jump that differs for s and p: this is how a Fresnel rhomb turns linear into circular light.');
    if (!(S.k2 > 0) && Math.abs(th - tb) < 1.0) return T('<b>Brewster angle.</b> Reflected and refracted rays are perpendicular (θ₁ + θ₂ = 90°). The oscillating dipoles in medium 2 would have to emit the p-reflected wave along their own axis, and a dipole does not radiate along its axis: <b>R∥ = 0</b>. Unpolarised light reflected here comes out purely s-polarised; this is how polarising sunglasses kill glare.');
    if (isFinite(tc) && th > tc - 4) return T('<b>Close to the critical angle.</b> The refracted ray bends almost parallel to the surface and carries less and less power; at θc it grazes the surface and T → 0.');
    if (S.n2 > S.n1) return T('<b>Into a denser medium.</b> The wave slows to c/n₂, so its wavelength shrinks to λ/n₂ while the frequency stays fixed. The wavefronts must stay continuous along the surface, and that alone forces the ray to bend toward the normal: <b>n₁ sinθ₁ = n₂ sinθ₂</b>. Watch the crests line up across the boundary.');
    return T('<b>Into a less dense medium.</b> The ray bends away from the normal. Increase θ₁: at θc = arcsin(n₂/n₁) the refracted ray reaches 90° and beyond it all light is reflected.');
  }

  /* ---- pointer interaction ------------------------------------------------ */
  var drag = null;
  function inRect(r, x, y) { return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function setTheta(v) {
    v = Math.max(0, Math.min(89.9, v));
    S.th = Math.round(v * 100) / 100;
    if (ctl.rfTh) syncSlider(ctl.rfTh, S.th);
    render();
  }
  var pointer = {
    down: function (x, y) {
      if (!LAY) return false;
      if (inRect(LAY.gr, x, y) && GRAPH && S.view !== 'fermat') { drag = 'graph'; pointer.move(x, y); return true; }
      if (inRect(LAY.sc, x, y)) {
        if (S.view === 'fermat') {
          var pA = toPx(S.fA[0], S.fA[1]), pB = toPx(S.fB[0], S.fB[1]), pP = toPx(S.fP, 0);
          if (Math.hypot(x - pA[0], y - pA[1]) < 16) drag = 'A';
          else if (Math.hypot(x - pB[0], y - pB[1]) < 16) drag = 'B';
          else drag = 'P';
          pointer.move(x, y); return true;
        }
        drag = 'aim'; pointer.move(x, y); return true;
      }
      return false;
    },
    move: function (x, y) {
      if (!drag) return;
      if (drag === 'graph') { setTheta(GRAPH.iX(x)); return; }
      var w = toW(x, y);
      if (drag === 'aim') {
        /* the beam comes from the pointer toward the origin; either half aims */
        var ax = Math.abs(w[0]), ay = Math.abs(w[1]);
        setTheta(Math.atan2(ax, Math.max(ay, 1e-6)) / DEG);
      } else if (drag === 'A') { S.fA = [w[0], Math.max(0.3, w[1])]; render(); }
      else if (drag === 'B') { S.fB = [w[0], Math.min(-0.3, w[1])]; render(); }
      else if (drag === 'P') { S.fP = w[0]; render(); }
    },
    up: function () { drag = null; },
    hover: function (x, y) {
      if (!LAY) return 'default';
      if (inRect(LAY.gr, x, y) && S.view !== 'fermat') return 'ew-resize';
      if (inRect(LAY.sc, x, y)) return S.view === 'fermat' ? 'grab' : 'crosshair';
      return 'default';
    }
  };

  /* ---- panel -------------------------------------------------------------- */
  var seg = OV.seg;
  function buildPanel() {
    var panel = mk('div', { 'class': 'panel-body' });
    panel.appendChild(mk('div', { 'class': 'note', html: T('Light meets the boundary between two media. Watch the <b>exact wave solution</b>, the <b>Huygens construction</b> or <b>Fermat\'s least-time path</b>, and read reflection and transmission off the Fresnel curves. Drag in the picture to change the angle.') }));
    ctl.rfView = seg([{ v: 'wave', label: 'Wave' }, { v: 'huygens', label: 'Huygens' }, { v: 'fermat', label: 'Fermat' }], S.view, function (v) { S.view = v; S.fRace = 0; S.fRacing = false; syncPlay(); render(); });
    panel.appendChild(field('View', ctl.rfView));
    panel.appendChild(sectionTitle('Presets'));
    var pb = mk('div', { 'class': 'presets' });
    PRESETS.forEach(function (p) { pb.appendChild(button(p.name, 'preset', function () { applyPreset(p); })); });
    panel.appendChild(pb);
    ctl.rfDesc = mk('div', { 'class': 'preset-desc' });
    panel.appendChild(ctl.rfDesc);

    panel.appendChild(sectionTitle('Media'));
    ctl.rfN1 = sliderCtl(1, 3, 0.001, S.n1, function (v) { S.n1 = v; render(); });
    panel.appendChild(field('n₁ (upper medium)', ctl.rfN1.node));
    ctl.rfN2 = sliderCtl(0.05, 3, 0.001, S.n2, function (v) { S.n2 = v; render(); });
    panel.appendChild(field('n₂ (lower medium)', ctl.rfN2.node));
    ctl.rfK2 = sliderCtl(0, 6, 0.01, S.k2, function (v) { S.k2 = v; render(); });
    panel.appendChild(field('κ₂ absorption (n₂ + iκ₂)', ctl.rfK2.node, '0 = transparent'));

    panel.appendChild(sectionTitle('Light'));
    ctl.rfTh = sliderCtl(0, 89.9, 0.01, S.th, function (v) { S.th = v; render(); });
    panel.appendChild(field('angle of incidence θ₁ (°)', ctl.rfTh.node));
    ctl.rfPol = seg([{ v: 's', label: 's  (E ⊥ plane)' }, { v: 'p', label: 'p  (E ∥ plane)' }], S.pol, function (v) { S.pol = v; render(); });
    panel.appendChild(field('Polarisation', ctl.rfPol));
    ctl.rfLam = sliderCtl(380, 750, 1, S.lam, function (v) { S.lam = v; render(); });
    panel.appendChild(field('wavelength λ (nm), sets the colour', ctl.rfLam.node));

    panel.appendChild(sectionTitle('Display'));
    ctl.rfShow = select([{ v: 'field', label: 'field (snapshot, animated)' }, { v: 'intensity', label: 'intensity (time average)' }], S.show, function (v) { S.show = v; render(); });
    panel.appendChild(field('Wave view shows', ctl.rfShow));
    ctl.rfGraph = select([{ v: 'R', label: 'R and T (energy)' }, { v: 'r', label: 'r and t (amplitudes)' }, { v: 'phase', label: 'phase of r' }], S.graph, function (v) { S.graph = v; render(); });
    panel.appendChild(field('Graph', ctl.rfGraph));
    panel.appendChild(field('', checkbox('finite beam (off: plane wave)', S.beam, function (v) { S.beam = v; render(); })));
    panel.appendChild(field('', checkbox('rays with power ∝ thickness', S.rays, function (v) { S.rays = v; render(); })));
    panel.appendChild(field('', checkbox('angles', S.angles, function (v) { S.angles = v; render(); })));
    ctl.rfPlay = button('❚❚ Pause', 'wide active', togglePlay);
    panel.appendChild(ctl.rfPlay);
    panel.appendChild(sectionTitle('Numbers'));
    ctl.rfReadout = mk('div', { 'class': 'readout' });
    panel.appendChild(ctl.rfReadout);
    return panel;
  }
  function applyPreset(p) {
    S.n1 = p.n1; S.n2 = p.n2; S.k2 = p.k2; S.th = p.th; S.pol = p.pol;
    syncSlider(ctl.rfN1, p.n1); syncSlider(ctl.rfN2, p.n2); syncSlider(ctl.rfK2, p.k2); syncSlider(ctl.rfTh, p.th);
    ctl.rfPol.setVal(p.pol);
    if (S.view === 'fermat') { S.view = 'wave'; ctl.rfView.setVal('wave'); syncPlay(); }
    ctl.rfDesc.innerHTML = '<b>' + T(p.name) + '</b>: ' + T(p.desc);
    render();
  }
  function syncPlay() {
    var on = S.view === 'fermat' ? S.fRacing : S.playing;
    ctl.rfPlay.textContent = on ? T('❚❚ Pause') : (S.view === 'fermat' ? T('▶ Race photons') : T('▶ Animate'));
    ctl.rfPlay.classList.toggle('active', on);
  }
  function togglePlay() {
    if (S.view === 'fermat') { S.fRacing = !S.fRacing; if (S.fRacing && S.fRace > 30) S.fRace = 0; }
    else S.playing = !S.playing;
    syncPlay(); render();
  }

  K.lab({
    key: 'refraction', label: 'Refraction', flat: true, canvas: true,
    hud: 'drag&nbsp;·&nbsp;aim the beam&nbsp;&nbsp;|&nbsp;&nbsp;drag the graph&nbsp;·&nbsp;scan θ&nbsp;&nbsp;|&nbsp;&nbsp;Space&nbsp;·&nbsp;play',
    panel: buildPanel,
    refresh: function () { if (ctl.rfPlay) syncPlay(); },
    enter: function () { OV.setPointer(pointer); OV.setRender(render); shown = {}; syncPlay(); render(); },
    togglePlay: togglePlay,
    frame: function () {
      if (S.view === 'fermat') {
        if (!S.fRacing) return;
        S.fRace += 0.12 * S.speed;
        if (S.fRace > 40) S.fRace = 0;
        render(); return;
      }
      if (!S.playing) return;
      if (S.view === 'wave') { if (S.show === 'intensity') return; S.t += 0.012 * S.speed; }   /* the time average is static */
      else S.hT += 0.035 * S.speed;
      render();
    }
  });

})(window.VF = window.VF || {});
