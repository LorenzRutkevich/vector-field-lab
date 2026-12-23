/* =============================================================================
 * ui/rays.js: the Rays lab (geometric optics, Gross Physik III ch. 4)
 * -----------------------------------------------------------------------------
 *   lenses   paraxial imaging with up to three thin lenses: principal rays or
 *            a ray fan, intermediate images, system principal planes H, H',
 *            the ABCD matrix and instrument presets (magnifier, projector,
 *            camera, Kepler/Galilei telescope, microscope).
 *   mirror   spherical mirror: principal rays + the exact parallel beam with
 *            its caustic (spherical aberration); the parabola focuses perfectly.
 *   trace    exact ray tracing (Snell + Fresnel partial reflections, Sellmeier
 *            dispersion): thick lens aberrations, prism, glass slab, fibre.
 *   rainbow  a raindrop: refraction, internal reflection(s), minimum
 *            deviation; primary and secondary bow and Alexander's dark band.
 * Sign convention (Gross): object distance g > 0 left of the lens, image
 * distance b > 0 right of it (real), 1/f = 1/g + 1/b, magnification m = −b/g.
 * ========================================================================== */
(function (VF) {
  'use strict';

  var K = VF.UIKit, O = VF.Optics, OV = VF.OptView;
  var state = K.state, ctl = K.ctl;
  var mk = K.mk, fmt = K.fmt, T = K.T, sectionTitle = K.sectionTitle, field = K.field, sliderCtl = K.sliderCtl;
  var select = K.select, checkbox = K.checkbox, button = K.button, setFormula = K.setFormula, setStats = K.setStats, syncSlider = K.syncSlider;
  var DEG = Math.PI / 180;

  /* ---- German strings ------------------------------------------------------- */
  OV.i18n({
    /* lens presets */
    'real image': 'reelles Bild',
    'Object outside 2f: the image is REAL (rays really meet, you could catch it on a screen), inverted and smaller. Drag the object toward the lens and watch the image grow and run away.':
      'Gegenstand außerhalb von 2f: Das Bild ist REELL (die Strahlen treffen sich wirklich, man kann es auf einem Schirm auffangen), umgekehrt und verkleinert. Ziehe den Gegenstand zur Linse hin und sieh zu, wie das Bild wächst und davonläuft.',
    'projector': 'Projektor',
    'Object between f and 2f: a real, inverted, ENLARGED image far behind the lens: slide projector, enlarger, the objective of a microscope.':
      'Gegenstand zwischen f und 2f: ein reelles, umgekehrtes, VERGRÖSSERTES Bild weit hinter der Linse: Diaprojektor, Vergrößerungsgerät, das Objektiv eines Mikroskops.',
    'magnifier': 'Lupe',
    'Object inside f: the rays leave diverging, so they never meet. Traced backwards (dashed) they seem to come from a VIRTUAL, upright, enlarged image: the magnifying glass.':
      'Gegenstand innerhalb von f: Die Strahlen laufen divergent weiter und treffen sich nie. Rückwärts verlängert (gestrichelt) scheinen sie von einem VIRTUELLEN, aufrechten, vergrößerten Bild zu kommen: die Lupe.',
    'diverging lens': 'Zerstreuungslinse',
    'A diverging lens (f < 0) always gives a virtual, upright, reduced image between F and the lens, whatever the object distance.':
      'Eine Zerstreuungslinse (f < 0) liefert immer ein virtuelles, aufrechtes, verkleinertes Bild zwischen F und der Linse, unabhängig von der Gegenstandsweite.',
    'camera': 'Kamera',
    'A distant object focuses close to f. The sensor (screen) must sit exactly at b: drag the screen and watch the blur spot. Focusing a camera = moving lens and sensor apart (1/g + 1/b = 1/f).':
      'Ein ferner Gegenstand wird nahe bei f scharf abgebildet. Der Sensor (Schirm) muss genau bei b sitzen: Ziehe den Schirm und beobachte den Unschärfefleck. Eine Kamera scharfstellen = Abstand zwischen Linse und Sensor ändern (1/g + 1/b = 1/f).',
    'Kepler telescope': 'Kepler-Fernrohr',
    'Objective f₁ = 20, eyepiece f₂ = 5, separated by f₁ + f₂: AFOCAL. Parallel light in → parallel light out, the angle magnified by Γ = −f₁/f₂ = −4 (inverted).':
      'Objektiv f₁ = 20, Okular f₂ = 5, im Abstand f₁ + f₂: AFOKAL. Paralleles Licht hinein → paralleles Licht heraus, der Winkel vergrößert um Γ = −f₁/f₂ = −4 (umgekehrt).',
    'Galilei telescope': 'Galilei-Fernrohr',
    'Diverging eyepiece at distance f₁ + f₂ = 15: also afocal but Γ = +4, an upright image (opera glasses).':
      'Zerstreuendes Okular im Abstand f₁ + f₂ = 15: ebenfalls afokal, aber Γ = +4, ein aufrechtes Bild (Opernglas).',
    'microscope': 'Mikroskop',
    'Objective with short f₁ makes a real, enlarged intermediate image just inside the focus of the eyepiece, which acts as a magnifier: total magnification ≈ (tube length/f₁)·(25 cm/f₂).':
      'Das Objektiv mit kurzem f₁ erzeugt ein reelles, vergrößertes Zwischenbild knapp innerhalb der Brennweite des Okulars, das als Lupe wirkt: Gesamtvergrößerung ≈ (Tubuslänge/f₁)·(25 cm/f₂).',
    'two lenses: H, H\'': 'zwei Linsen: H, H\'',
    'A system of two thin lenses behaves like ONE thick lens with principal planes H and H\': measure g from H and b from H\' and 1/f = 1/g + 1/b holds again with the system focal length 1/f = 1/f₁ + 1/f₂ − d/(f₁f₂).':
      'Ein System aus zwei dünnen Linsen verhält sich wie EINE dicke Linse mit den Hauptebenen H und H\': Misst man g von H und b von H\' aus, gilt wieder 1/f = 1/g + 1/b mit der Systembrennweite 1/f = 1/f₁ + 1/f₂ − d/(f₁f₂).',
    /* trace presets */
    'spherical aberration': 'sphärische Aberration',
    'Parallel rays far from the axis are bent too strongly by a spherical surface and cross the axis BEFORE the paraxial focus: no sharp image, a caustic. The graph shows where each ray height crosses the axis.':
      'Achsenferne Parallelstrahlen werden von einer Kugelfläche zu stark gebrochen und schneiden die Achse VOR dem paraxialen Brennpunkt: kein scharfes Bild, sondern eine Kaustik. Der Graph zeigt, wo jede Strahlhöhe die Achse schneidet.',
    'chromatic aberration': 'chromatische Aberration',
    'n depends on λ (dispersion): blue is refracted more than red, so the focal length is shorter for blue. Dispersion is boosted here to make the colour fringes obvious.':
      'n hängt von λ ab (Dispersion): Blau wird stärker gebrochen als Rot, die Brennweite ist für Blau also kürzer. Die Dispersion ist hier überhöht, damit die Farbsäume deutlich werden.',
    'plano-convex, flat side first': 'plankonvex, flache Seite zuerst',
    'Same lens power, wrong orientation: with the flat side facing the parallel beam all the bending happens at one surface and the spherical aberration is about four times larger. Turn it round (next preset).':
      'Gleiche Brechkraft, falsche Orientierung: Zeigt die flache Seite zum parallelen Bündel, passiert die ganze Brechung an einer Fläche, und die sphärische Aberration ist etwa viermal so groß. Dreh die Linse um (nächste Voreinstellung).',
    'plano-convex, curved side first': 'plankonvex, gewölbte Seite zuerst',
    'Curved side toward the parallel light: the bending is shared between both surfaces, much smaller spherical aberration. Rule of thumb: the curved side faces the more parallel beam.':
      'Gewölbte Seite zum parallelen Licht: Die Brechung verteilt sich auf beide Flächen, die sphärische Aberration ist viel kleiner. Faustregel: Die gewölbte Seite zeigt zum paralleleren Bündel.',
    'prism (white light)': 'Prisma (weißes Licht)',
    'Each colour is refracted twice; the deviation depends on n(λ), so white light fans out into a spectrum (Newton). The graph shows the deviation δ vs the angle of incidence: at minimum deviation the ray passes symmetrically.':
      'Jede Farbe wird zweimal gebrochen; die Ablenkung hängt von n(λ) ab, also fächert weißes Licht zu einem Spektrum auf (Newton). Der Graph zeigt die Ablenkung δ über dem Einfallswinkel: Bei minimaler Ablenkung läuft der Strahl symmetrisch durch.',
    'glass slab': 'planparallele Platte',
    'A plane-parallel plate shifts a ray sideways but does not change its direction: both refractions cancel (n₁ sinθ₁ = n₂ sinθ₂ = n₁ sinθ₁\'). Weak partial reflections bounce back and forth.':
      'Eine planparallele Platte versetzt einen Strahl seitlich, ändert aber nicht seine Richtung: Beide Brechungen heben sich auf (n₁ sinθ₁ = n₂ sinθ₂ = n₁ sinθ₁\'). Schwache Teilreflexionen laufen hin und her.',
    'optical fibre': 'Lichtleiter',
    'Light is trapped in the core by total internal reflection as long as it enters within the acceptance cone sinθ_max = √(n₁² − n₂²) (numerical aperture). Increase the angle beyond it and the rays leak into the cladding.':
      'Das Licht wird durch Totalreflexion im Kern gefangen, solange es innerhalb des Akzeptanzkegels sinθ_max = √(n₁² − n₂²) eintritt (numerische Apertur). Vergrößere den Winkel darüber hinaus, und die Strahlen gehen in den Mantel verloren.',
    /* glasses */
    'BK7 crown (n≈1.52)': 'BK7 Kronglas (n≈1,52)',
    'F2 flint (n≈1.62)': 'F2 Flintglas (n≈1,62)',
    'SF11 dense flint (n≈1.78)': 'SF11 Schwerflint (n≈1,78)',
    'water (n≈1.33)': 'Wasser (n≈1,33)',
    'diamond (n≈2.42)': 'Diamant (n≈2,42)',
    /* canvas */
    'intermediate image': 'Zwischenbild',
    'virtual image': 'virtuelles Bild',
    'object at infinity, field angle': 'Gegenstand im Unendlichen, Feldwinkel',
    'screen': 'Schirm',
    'blur': 'Unschärfe',
    'Lens equation: b(g) = f·g/(g − f)': 'Abbildungsgleichung: b(g) = f·g/(g − f)',
    'real': 'reell',
    'virtual': 'virtuell',
    'parabola: every parallel ray meets in F (no spherical aberration)': 'Parabel: Jeder Parallelstrahl trifft F (keine sphärische Aberration)',
    'sphere: marginal rays cross the axis before F → caustic': 'Kugel: Randstrahlen schneiden die Achse vor F → Kaustik',
    'paraxial focus': 'paraxialer Brennpunkt',
    'your angle': 'dein Winkel',
    'Axis crossing vs ray height (longitudinal aberration)': 'Achsenschnittpunkt über Strahlhöhe (Längsaberration)',
    'ray height h (cm)': 'Strahlhöhe h (cm)',
    'focus x (cm)': 'Fokus x (cm)',
    'Deviation δ vs angle of incidence': 'Ablenkung δ über dem Einfallswinkel',
    'θ_in (°)': 'θ_ein (°)',
    'sunlight': 'Sonnenlicht',
    'drop (n ≈ 1.333)': 'Tropfen (n ≈ 1,333)',
    'primary bow: 1 internal reflection': 'Hauptregenbogen: 1 innere Reflexion',
    'secondary bow: 2 internal reflections': 'Nebenregenbogen: 2 innere Reflexionen',
    'Bow angle θ (from the antisolar point) vs impact b/R': 'Bogenwinkel θ (vom Sonnengegenpunkt) über b/R',
    'What you see in the sky (primary + secondary)': 'Was man am Himmel sieht (Haupt- + Nebenbogen)',
    'Alexander\'s dark band': 'Alexanders dunkles Band',
    /* overlays + readout */
    'Thin lens': 'Dünne Linse',
    'matrix': 'Matrix',
    'drag the object tip, the lenses or the screen': 'Gegenstandsspitze, Linsen oder Schirm ziehen',
    'wheel: zoom': 'Rad: Zoom',
    'object distance': 'Gegenstandsweite',
    'parallel': 'parallel',
    'inverted': 'umgekehrt',
    'upright': 'aufrecht',
    'system focal length': 'Systembrennweite',
    'afocal': 'afokal',
    'angular magnification Γ': 'Winkelvergrößerung Γ',
    'System matrix (first → last lens)': 'Systemmatrix (erste → letzte Linse)',
    'Spherical mirror': 'Kugelspiegel',
    'exact reflection of a parallel beam': 'exakte Reflexion eines parallelen Bündels',
    'drag the object; principal rays: parallel → F, through F → parallel, to the vertex → mirrored':
      'Gegenstand ziehen; Hauptstrahlen: parallel → F, durch F → parallel, zum Scheitel → gespiegelt',
    'concave': 'konkav',
    'convex': 'konvex',
    'virtual, behind the mirror': 'virtuell, hinter dem Spiegel',
    '<b>Spherical aberration.</b> Only paraxial rays meet in F = R/2. Rays further out are reflected more steeply and cross the axis closer to the mirror; together they form the bright <b>caustic</b> you also see in a coffee cup. A <b>parabolic</b> mirror focuses every parallel ray exactly in F (telescopes, satellite dishes), at the price of coma off-axis.':
      '<b>Sphärische Aberration.</b> Nur achsennahe Strahlen treffen sich in F = R/2. Weiter außen liegende Strahlen werden steiler reflektiert und schneiden die Achse näher am Spiegel; zusammen bilden sie die helle <b>Kaustik</b>, die man auch in einer Kaffeetasse sieht. Ein <b>Parabolspiegel</b> fokussiert jeden Parallelstrahl exakt in F (Teleskope, Satellitenschüsseln), um den Preis von Koma außerhalb der Achse.',
    '<b>Concave mirror</b> (Hohlspiegel): it behaves like a converging lens with f = R/2. Objects beyond F give real, inverted images in front of the mirror; inside F a virtual, upright, enlarged image appears behind it (shaving mirror).':
      '<b>Hohlspiegel</b> (konkav): Er verhält sich wie eine Sammellinse mit f = R/2. Gegenstände jenseits von F ergeben reelle, umgekehrte Bilder vor dem Spiegel; innerhalb von F erscheint ein virtuelles, aufrechtes, vergrößertes Bild dahinter (Rasierspiegel).',
    '<b>Convex mirror</b> (Wölbspiegel): like a diverging lens, always a virtual, upright, reduced image. Wide field of view: rear-view mirrors.':
      '<b>Wölbspiegel</b> (konvex): wie eine Zerstreuungslinse, immer ein virtuelles, aufrechtes, verkleinertes Bild. Großes Gesichtsfeld: Rückspiegel.',
    'Exact ray tracing': 'Exakte Strahlverfolgung',
    'at every surface': 'an jeder Fläche',
    'from Fresnel': 'aus Fresnel',
    'from Sellmeier': 'aus Sellmeier',
    'ray brightness ∝ power; partial reflections': 'Strahlhelligkeit ∝ Leistung; Teilreflexionen',
    'on': 'an',
    'off': 'aus',
    'Abbe number': 'Abbe-Zahl',
    'spread 430–660 nm': 'Auffächerung 430–660 nm',
    'marginal focus': 'Randstrahl-Fokus',
    'longitudinal aberration': 'Längsaberration',
    'core/cladding': 'Kern/Mantel',
    '<b>Chromatic aberration.</b> Glass has a larger n for blue than for red (normal dispersion), so blue focuses closer. An <b>achromat</b> cements a crown lens to a weaker flint lens of opposite power: their dispersions cancel for two colours while some net power remains.':
      '<b>Chromatische Aberration.</b> Glas hat für Blau ein größeres n als für Rot (normale Dispersion), daher liegt der Fokus für Blau näher. Ein <b>Achromat</b> kittet eine Kronglaslinse mit einer schwächeren Flintglaslinse entgegengesetzter Brechkraft zusammen: Ihre Dispersionen heben sich für zwei Farben auf, während eine Netto-Brechkraft übrig bleibt.',
    '<b>Spherical aberration.</b> The paraxial formula 1/f = (n−1)(1/R₁ − 1/R₂) only holds near the axis. Real spherical surfaces bend marginal rays too much; the graph shows the axis crossing moving toward the lens with the ray height (≈ h²). Stopping down (smaller aperture) helps, as does sharing the bending between both surfaces.':
      '<b>Sphärische Aberration.</b> Die paraxiale Formel 1/f = (n−1)(1/R₁ − 1/R₂) gilt nur nahe der Achse. Echte Kugelflächen brechen Randstrahlen zu stark; der Graph zeigt, wie der Achsenschnittpunkt mit der Strahlhöhe zur Linse wandert (≈ h²). Abblenden (kleinere Öffnung) hilft, ebenso das Verteilen der Brechung auf beide Flächen.',
    '<b>Dispersion by a prism.</b> The deviation δ depends on n(λ); violet is deviated most. At <b>minimum deviation</b> the ray passes symmetrically and n = sin((δ_min + A)/2) / sin(A/2): the classic way to measure n.':
      '<b>Dispersion am Prisma.</b> Die Ablenkung δ hängt von n(λ) ab; Violett wird am stärksten abgelenkt. Bei <b>minimaler Ablenkung</b> läuft der Strahl symmetrisch durch, und n = sin((δ_min + A)/2) / sin(A/2): die klassische Methode, n zu messen.',
    '<b>Plane-parallel plate.</b> Entering and leaving bend by equal and opposite amounts, so the ray only shifts sideways by d·sin(θ−θ′)/cosθ′. The faint rays are the Fresnel partial reflections, about 4 % per surface.':
      '<b>Planparallele Platte.</b> Ein- und Austritt knicken den Strahl um gleiche, entgegengesetzte Beträge, er wird also nur seitlich versetzt, um d·sin(θ−θ′)/cosθ′. Die schwachen Strahlen sind die Fresnelschen Teilreflexionen, etwa 4 % pro Fläche.',
    '<b>Optical fibre.</b> Inside the core, rays hit the cladding at grazing angles beyond θ_c and are totally reflected without loss. Only rays inside the acceptance cone (NA) stay guided; steeper ones refract into the cladding and are lost.':
      '<b>Lichtleiter.</b> Im Kern treffen die Strahlen streifend, jenseits von θ_c, auf den Mantel und werden verlustfrei totalreflektiert. Nur Strahlen innerhalb des Akzeptanzkegels (NA) bleiben geführt; steilere werden in den Mantel gebrochen und gehen verloren.',
    'Rainbow': 'Regenbogen',
    'deflection': 'Ablenkung',
    'minimum at': 'Minimum bei',
    'rays pile up where the deflection is stationary (dD/db = 0): that is the bow': 'Die Strahlen häufen sich dort, wo die Ablenkung stationär ist (dD/db = 0): Das ist der Bogen',
    'primary bow': 'Hauptregenbogen',
    'red / violet': 'Rot / Violett',
    'secondary bow': 'Nebenregenbogen',
    'your ray': 'dein Strahl',
    '<b>Why a bow?</b> Rays entering the drop at different heights leave at different angles, but around b/R ≈ 0.86 the angle is <b>stationary</b>: many rays leave at almost the same angle, about 42° from the antisolar point. That concentration is the bright bow, and since n depends on λ, each colour has its own angle (red outside). Two internal reflections give the fainter secondary bow at ~51° with reversed colours; no single-reflection light reaches the angles in between: <b>Alexander\'s dark band</b>.':
      '<b>Warum ein Bogen?</b> Strahlen, die in verschiedener Höhe in den Tropfen eintreten, verlassen ihn unter verschiedenen Winkeln, doch um b/R ≈ 0,86 ist der Winkel <b>stationär</b>: Viele Strahlen treten fast unter demselben Winkel aus, etwa 42° vom Gegenpunkt der Sonne. Diese Häufung ist der helle Bogen, und da n von λ abhängt, hat jede Farbe ihren eigenen Winkel (Rot außen). Zwei innere Reflexionen ergeben den schwächeren Nebenregenbogen bei ~51° mit umgekehrter Farbfolge; Licht mit einer Reflexion erreicht die Winkel dazwischen nicht: <b>Alexanders dunkles Band</b>.',
    '<b>Afocal telescope.</b> The eyepiece\'s front focus coincides with the objective\'s back focus. Parallel light from a distant object leaves parallel again, but tilted: the angle (and with it the apparent size) is multiplied by Γ = −f₁/f₂. Kepler (two converging lenses) inverts, Galilei (diverging eyepiece) does not.':
      '<b>Afokales Fernrohr.</b> Der vordere Brennpunkt des Okulars fällt mit dem hinteren Brennpunkt des Objektivs zusammen. Paralleles Licht von einem fernen Gegenstand tritt wieder parallel aus, aber geneigt: Der Winkel (und damit die scheinbare Größe) wird mit Γ = −f₁/f₂ multipliziert. Kepler (zwei Sammellinsen) kehrt das Bild um, Galilei (zerstreuendes Okular) nicht.',
    '<b>Object at infinity.</b> Parallel rays meet in the focal plane: the field angle fixes WHERE in that plane. This is how a camera or the eye images distant scenes.':
      '<b>Gegenstand im Unendlichen.</b> Parallele Strahlen treffen sich in der Brennebene: Der Feldwinkel legt fest, WO in dieser Ebene. So bilden eine Kamera oder das Auge ferne Szenen ab.',
    '<b>Lens system.</b> The image of each lens is the object of the next; a real intermediate image (grey) is just light passing through a focus. The whole system acts as one lens with focal length f measured from the principal planes H, H\' (violet). The system matrix M multiplies the single-lens matrices: its C-element is −1/f.':
      '<b>Linsensystem.</b> Das Bild jeder Linse ist der Gegenstand der nächsten; ein reelles Zwischenbild (grau) ist einfach Licht, das durch einen Fokus läuft. Das ganze System wirkt wie eine Linse mit der Brennweite f, gemessen von den Hauptebenen H, H\' (violett). Die Systemmatrix M ist das Produkt der Einzellinsen-Matrizen: Ihr C-Element ist −1/f.',
    '<b>Diverging lens.</b> Rays leave as if they came from the virtual image on the object side; it is always upright and reduced. Spectacles for short-sighted eyes use this.':
      '<b>Zerstreuungslinse.</b> Die Strahlen laufen weiter, als kämen sie vom virtuellen Bild auf der Gegenstandsseite; es ist immer aufrecht und verkleinert. Brillen für Kurzsichtige nutzen das.',
    '<b>Inside the focal length.</b> The lens cannot make the rays converge; they diverge more slowly. Your eye extends them backwards (dashed) to a virtual, upright, magnified image. Magnifying glass: angular magnification ≈ 25 cm / f.':
      '<b>Innerhalb der Brennweite.</b> Die Linse kann die Strahlen nicht zur Konvergenz bringen; sie divergieren nur langsamer. Dein Auge verlängert sie rückwärts (gestrichelt) zu einem virtuellen, aufrechten, vergrößerten Bild. Lupe: Winkelvergrößerung ≈ 25 cm / f.',
    '<b>g = 2f</b>: the image is real, inverted and exactly the same size (m = −1) at b = 2f. Objects further out shrink, closer ones grow.':
      '<b>g = 2f</b>: Das Bild ist reell, umgekehrt und genau gleich groß (m = −1), bei b = 2f. Weiter entfernte Gegenstände werden kleiner, nähere größer abgebildet.',
    '<b>Between f and 2f.</b> Real, inverted, magnified image beyond 2f: projector and microscope objective. As g → f the image runs off to infinity.':
      '<b>Zwischen f und 2f.</b> Reelles, umgekehrtes, vergrößertes Bild jenseits von 2f: Projektor und Mikroskopobjektiv. Für g → f läuft das Bild ins Unendliche.',
    '<b>Real image.</b> The three principal rays: (1) parallel → through F\', (2) through the centre undeviated, (3) through F → parallel. All meet in one point: the image of the arrow tip. Every other ray from the tip meets there too.':
      '<b>Reelles Bild.</b> Die drei Hauptstrahlen: (1) parallel → durch F\', (2) ungebrochen durch die Mitte, (3) durch F → parallel. Alle treffen sich in einem Punkt: dem Bild der Pfeilspitze. Jeder andere Strahl von der Spitze trifft sich ebenfalls dort.',
    /* panel */
    'Geometric optics: light as rays. Build imaging systems from thin lenses, look at a mirror\'s caustic, trace rays exactly through real glass (aberrations, prism, fibre) or find the rainbow angle.':
      'Geometrische Optik: Licht als Strahlen. Baue abbildende Systeme aus dünnen Linsen, betrachte die Kaustik eines Spiegels, verfolge Strahlen exakt durch echtes Glas (Abbildungsfehler, Prisma, Lichtleiter) oder finde den Regenbogenwinkel.',
    'Lenses': 'Linsen',
    'Mirror': 'Spiegel',
    'Exact': 'Exakt',
    '+ Add lens': '+ Linse hinzufügen',
    'object at infinity (parallel light)': 'Gegenstand im Unendlichen (paralleles Licht)',
    'field angle (°), for ∞': 'Feldwinkel (°), für ∞',
    'principal rays (1, 2, 3)': 'Hauptstrahlen (1, 2, 3)',
    'ray fan through the aperture': 'Strahlenfächer durch die Öffnung',
    'Rays drawn': 'Gezeichnete Strahlen',
    'screen (drag it)': 'Schirm (ziehbar)',
    'focal points F, F\'': 'Brennpunkte F, F\'',
    'b(g) graph (single lens)': 'b(g)-Graph (eine Linse)',
    'radius R (cm), > 0 concave': 'Radius R (cm), > 0 konkav',
    'exact parallel beam (caustic)': 'exaktes paralleles Bündel (Kaustik)',
    'parabolic instead of spherical': 'parabolisch statt sphärisch',
    'Drag in the picture to move the object.': 'Im Bild ziehen, um den Gegenstand zu verschieben.',
    'Glass & light': 'Glas & Licht',
    'Material': 'Material',
    'white light (8 wavelengths)': 'weißes Licht (8 Wellenlängen)',
    'wavelength λ (nm)': 'Wellenlänge λ (nm)',
    'dispersion × (exaggerate)': 'Dispersion × (überhöhen)',
    '1 = real glass': '1 = echtes Glas',
    'partial reflections (Fresnel)': 'Teilreflexionen (Fresnel)',
    'R₁ front surface (cm)': 'R₁ Vorderfläche (cm)',
    '±40 ≈ flat': '±40 ≈ eben',
    'R₂ back surface (cm)': 'R₂ Rückfläche (cm)',
    'beam half-height (aperture)': 'halbe Bündelhöhe (Öffnung)',
    'apex angle A (°)': 'brechender Winkel A (°)',
    'angle of incidence (°)': 'Einfallswinkel (°)',
    'or drag vertically': 'oder vertikal ziehen',
    'n₁ core': 'n₁ Kern',
    'n₂ cladding': 'n₂ Mantel',
    'half-angle of the light cone (°)': 'halber Öffnungswinkel des Lichtkegels (°)',
    'Raindrop': 'Regentropfen',
    'primary (1 refl.)': 'Hauptbogen (1 Refl.)',
    'secondary (2 refl.)': 'Nebenbogen (2 Refl.)',
    'Bow': 'Bogen',
    'impact parameter b/R of the bright ray': 'Stoßparameter b/R des hellen Strahls',
    'or drag': 'oder ziehen',
    'white light': 'weißes Licht',
    'Lens': 'Linse',
    '< 0 diverging': '< 0 zerstreuend',
    'position x (cm)': 'Position x (cm)',
    'remove': 'entfernen',
    'drag&nbsp;·&nbsp;object, lenses, screen&nbsp;&nbsp;|&nbsp;&nbsp;wheel&nbsp;·&nbsp;zoom&nbsp;&nbsp;|&nbsp;&nbsp;drag empty space&nbsp;·&nbsp;pan':
      'ziehen&nbsp;·&nbsp;Gegenstand, Linsen, Schirm&nbsp;&nbsp;|&nbsp;&nbsp;Rad&nbsp;·&nbsp;Zoom&nbsp;&nbsp;|&nbsp;&nbsp;freie Fläche ziehen&nbsp;·&nbsp;verschieben'
  });

  OV.addHelp(
    '<h3>Rays (geometric optics)</h3>' +
    '<p>Four views. <b>Lenses</b>: a paraxial bench with up to three thin lenses, the principal rays or a ray fan, intermediate images, the ' +
    'principal planes H, H\' of the system and its ABCD matrix, plus instrument presets (magnifier, projector, camera, Kepler and Galilei ' +
    'telescope, microscope). <b>Mirror</b>: a spherical mirror with principal rays, or the exact parallel beam and its caustic; switch to a ' +
    'parabola and the aberration disappears. <b>Exact</b>: true ray tracing with Snell\'s law, Fresnel partial reflections and Sellmeier ' +
    'dispersion, for a thick lens (spherical and chromatic aberration), a prism, a glass slab and an optical fibre. <b>Rainbow</b>: rays through ' +
    'a water drop, the bow angle vs impact parameter and the sky as you see it, with Alexander\'s dark band.</p>' +
    '<p><b>Interact:</b> drag the object tip, the lenses or the screen; drag empty space to pan and use the wheel to zoom. In the mirror ' +
    'and rainbow views drag in the picture (object position, impact parameter); for the prism drag vertically to change the angle of incidence.</p>' +
    '<p><b>Sign convention</b> (Gross): object distance g &gt; 0 to the left of the lens, image distance b &gt; 0 to the right (real image), ' +
    '<code>1/f = 1/g + 1/b</code>, magnification <code>m = −b/g</code>; f &lt; 0 for a diverging lens. A virtual image (b &lt; 0) is drawn dashed. ' +
    'For the mirror the slider radius R &gt; 0 means concave, f = R/2.</p>' +
    '<p><b>Try this:</b> load <i>real image</i> and drag the object toward F: the image grows, runs off to infinity and reappears as a virtual image. ' +
    'In <b>Exact</b>, compare the two <i>plano-convex</i> presets: same lens, four times less aberration when the curved side faces the parallel light.</p>',

    '<h3>Strahlenoptik (geometrische Optik)</h3>' +
    '<p>Vier Ansichten. <b>Linsen</b>: eine paraxiale optische Bank mit bis zu drei dünnen Linsen, den Hauptstrahlen oder einem Strahlenfächer, ' +
    'Zwischenbildern, den Hauptebenen H, H\' des Systems und seiner ABCD-Matrix, dazu Voreinstellungen für Instrumente (Lupe, Projektor, Kamera, ' +
    'Kepler- und Galilei-Fernrohr, Mikroskop). <b>Spiegel</b>: ein Kugelspiegel mit Hauptstrahlen oder das exakte parallele Bündel mit seiner Kaustik; ' +
    'als Parabolspiegel verschwindet die Aberration. <b>Exakt</b>: echte Strahlverfolgung mit Brechungsgesetz, Fresnelschen Teilreflexionen und ' +
    'Sellmeier-Dispersion, für eine dicke Linse (sphärische und chromatische Aberration), ein Prisma, eine planparallele Platte und einen Lichtleiter. ' +
    '<b>Regenbogen</b>: Strahlen durch einen Wassertropfen, der Bogenwinkel über dem Stoßparameter und der Himmel, wie man ihn sieht, mit Alexanders dunklem Band.</p>' +
    '<p><b>Bedienung:</b> Gegenstandsspitze, Linsen oder Schirm ziehen; freie Fläche ziehen verschiebt, das Mausrad zoomt. In der Spiegel- und ' +
    'Regenbogen-Ansicht im Bild ziehen (Gegenstandsposition, Stoßparameter); beim Prisma vertikal ziehen, um den Einfallswinkel zu ändern.</p>' +
    '<p><b>Vorzeichenkonvention</b> (Gross): Gegenstandsweite g &gt; 0 links der Linse, Bildweite b &gt; 0 rechts davon (reelles Bild), ' +
    '<code>1/f = 1/g + 1/b</code>, Abbildungsmaßstab <code>m = −b/g</code>; f &lt; 0 für eine Zerstreuungslinse. Ein virtuelles Bild (b &lt; 0) ist ' +
    'gestrichelt. Beim Spiegel bedeutet Radius R &gt; 0 (Schieberegler) Hohlspiegel, f = R/2.</p>' +
    '<p><b>Probiere:</b> Lade <i>reelles Bild</i> und ziehe den Gegenstand auf F zu: Das Bild wächst, läuft ins Unendliche und taucht als ' +
    'virtuelles Bild wieder auf. Vergleiche unter <b>Exakt</b> die beiden <i>plankonvex</i>-Voreinstellungen: dieselbe Linse, viermal weniger ' +
    'Aberration, wenn die gewölbte Seite zum parallelen Licht zeigt.</p>'
  );

  /* ---- state ---------------------------------------------------------------- */
  var S = {
    view: 'lenses',
    /* paraxial bench (units: cm) */
    lenses: [{ x: 0, f: 10 }], obj: { x: -25, h: 4, inf: false, ang: 5 }, screen: { on: false, x: 20 },
    rayMode: 'principal', span: 80, cx: 0, showF: true, showGraph: true,
    /* mirror */
    mR: -30, mObjX: -45, mObjH: 5, mExact: false, mParab: false,
    /* exact tracing (units: cm, scene ±) */
    scene: 'lens', glass: 'BK7', white: false, lam: 550, boost: 1, partial: false,
    lR1: 12, lR2: -12, lD: 3.5, lAp: 4.5, beamH: 4.2, beamAng: 0, nRays: 15,
    prA: 60, prIn: 48,
    fbN1: 1.6, fbN2: 1.45, fbAng: 12,
    /* rainbow */
    rbOrder: 1, rbB: 0.86, rbWhite: true
  };
  state.ry = S;

  var LENS_PRESETS = [
    { name: 'real image', lenses: [[0, 10]], obj: [-25, 4], span: 80, cx: 5, desc: 'Object outside 2f: the image is REAL (rays really meet, you could catch it on a screen), inverted and smaller. Drag the object toward the lens and watch the image grow and run away.' },
    { name: 'projector', lenses: [[0, 10]], obj: [-14, 3], span: 110, cx: 15, desc: 'Object between f and 2f: a real, inverted, ENLARGED image far behind the lens: slide projector, enlarger, the objective of a microscope.' },
    { name: 'magnifier', lenses: [[0, 10]], obj: [-6, 2], span: 70, cx: -6, desc: 'Object inside f: the rays leave diverging, so they never meet. Traced backwards (dashed) they seem to come from a VIRTUAL, upright, enlarged image: the magnifying glass.' },
    { name: 'diverging lens', lenses: [[0, -10]], obj: [-20, 4], span: 70, cx: -5, desc: 'A diverging lens (f < 0) always gives a virtual, upright, reduced image between F and the lens, whatever the object distance.' },
    { name: 'camera', lenses: [[0, 5]], obj: [-60, 6], span: 90, cx: -15, screen: 5.5, desc: 'A distant object focuses close to f. The sensor (screen) must sit exactly at b: drag the screen and watch the blur spot. Focusing a camera = moving lens and sensor apart (1/g + 1/b = 1/f).' },
    { name: 'Kepler telescope', lenses: [[-12, 20], [13, 5]], inf: 3, span: 80, cx: 0, desc: 'Objective f₁ = 20, eyepiece f₂ = 5, separated by f₁ + f₂: AFOCAL. Parallel light in → parallel light out, the angle magnified by Γ = −f₁/f₂ = −4 (inverted).' },
    { name: 'Galilei telescope', lenses: [[-8, 20], [7, -5]], inf: 3, span: 70, cx: 0, desc: 'Diverging eyepiece at distance f₁ + f₂ = 15: also afocal but Γ = +4, an upright image (opera glasses).' },
    { name: 'microscope', lenses: [[-12, 2.5], [6.5, 5]], obj: [-15, 0.6], span: 50, cx: 0, desc: 'Objective with short f₁ makes a real, enlarged intermediate image just inside the focus of the eyepiece, which acts as a magnifier: total magnification ≈ (tube length/f₁)·(25 cm/f₂).' },
    { name: 'two lenses: H, H\'', lenses: [[-5, 12], [5, 18]], obj: [-35, 4], span: 100, cx: 5, desc: 'A system of two thin lenses behaves like ONE thick lens with principal planes H and H\': measure g from H and b from H\' and 1/f = 1/g + 1/b holds again with the system focal length 1/f = 1/f₁ + 1/f₂ − d/(f₁f₂).' }
  ];
  var TRACE_PRESETS = [
    { name: 'spherical aberration', scene: 'lens', partial: false, white: false, lR1: 12, lR2: -12, lD: 3.5, lAp: 4.5, beamH: 4.3, beamAng: 0, desc: 'Parallel rays far from the axis are bent too strongly by a spherical surface and cross the axis BEFORE the paraxial focus: no sharp image, a caustic. The graph shows where each ray height crosses the axis.' },
    { name: 'chromatic aberration', scene: 'lens', partial: false, white: true, boost: 3, lR1: 14, lR2: -14, lD: 3, lAp: 3, beamH: 2, beamAng: 0, desc: 'n depends on λ (dispersion): blue is refracted more than red, so the focal length is shorter for blue. Dispersion is boosted here to make the colour fringes obvious.' },
    { name: 'plano-convex, flat side first', scene: 'lens', partial: false, white: false, lR1: 1e6, lR2: -10, lD: 3, lAp: 4.5, beamH: 4.3, beamAng: 0, desc: 'Same lens power, wrong orientation: with the flat side facing the parallel beam all the bending happens at one surface and the spherical aberration is about four times larger. Turn it round (next preset).' },
    { name: 'plano-convex, curved side first', scene: 'lens', partial: false, white: false, lR1: 10, lR2: 1e6, lD: 3, lAp: 4.5, beamH: 4.3, beamAng: 0, desc: 'Curved side toward the parallel light: the bending is shared between both surfaces, much smaller spherical aberration. Rule of thumb: the curved side faces the more parallel beam.' },
    { name: 'prism (white light)', scene: 'prism', partial: true, white: true, boost: 1, glass: 'SF11', prA: 60, prIn: 63.7, desc: 'Each colour is refracted twice; the deviation depends on n(λ), so white light fans out into a spectrum (Newton). The graph shows the deviation δ vs the angle of incidence: at minimum deviation the ray passes symmetrically.' },
    { name: 'glass slab', scene: 'slab', partial: true, white: false, glass: 'BK7', beamAng: 35, desc: 'A plane-parallel plate shifts a ray sideways but does not change its direction: both refractions cancel (n₁ sinθ₁ = n₂ sinθ₂ = n₁ sinθ₁\'). Weak partial reflections bounce back and forth.' },
    { name: 'optical fibre', scene: 'fiber', partial: true, white: false, fbN1: 1.6, fbN2: 1.45, fbAng: 12, desc: 'Light is trapped in the core by total internal reflection as long as it enters within the acceptance cone sinθ_max = √(n₁² − n₂²) (numerical aperture). Increase the angle beyond it and the rays leak into the cladding.' }
  ];

  /* ---- glasses: n(λ) (λ in nm), boost exaggerates the dispersion ---------- */
  function sellmeier(B1, B2, B3, C1, C2, C3) {
    return function (l) { var x = Math.pow(l / 1000, 2); return Math.sqrt(1 + B1 * x / (x - C1) + B2 * x / (x - C2) + B3 * x / (x - C3)); };
  }
  var GLASS = {
    BK7: { label: 'BK7 crown (n≈1.52)', n: O.nBK7 },
    F2: { label: 'F2 flint (n≈1.62)', n: sellmeier(1.34533359, 0.209073176, 0.937357162, 0.00997743871, 0.0470450767, 111.886764) },
    SF11: { label: 'SF11 dense flint (n≈1.78)', n: sellmeier(1.73759695, 0.313747346, 1.89878101, 0.013188707, 0.0623068142, 155.23629) },
    water: { label: 'water (n≈1.33)', n: O.nWater },
    diamond: { label: 'diamond (n≈2.42)', n: function (l) { var x = Math.pow(l / 1000, 2); return Math.sqrt(1 + 4.3356 * x / (x - 0.01124) + 0.3306 * x / (x - 0.030625)); } }
  };
  function nGlass(lam) { var g = GLASS[S.glass] || GLASS.BK7, n0 = g.n(587.6), n = g.n(lam); return n0 + (n - n0) * S.boost; }
  var WHITE = [405, 440, 475, 510, 545, 580, 615, 650, 690];
  function lams() { return S.white ? WHITE : [S.lam]; }

  /* ---- layout helpers ------------------------------------------------------- */
  var LAY = null;
  function layout() {
    var W = OV.W, H = OV.H, top = OV.topInset(64), bot = 48;
    var sc = { x: 14, y: top, w: W - 28, h: H - top - bot };
    var gw = Math.min(330, W * 0.3), gh = Math.min(220, sc.h * 0.36);
    LAY = { sc: sc, gr: { x: sc.x + sc.w - gw - 10, y: sc.y + sc.h - gh - 10, w: gw, h: gh } };
    return LAY;
  }
  /* world <-> pixels for a given view (span = world width, centre cx, cy=0) */
  function mapper(span, cx, cy) {
    var sc = LAY.sc, s = sc.w / span, ox = sc.x + sc.w / 2, oy = sc.y + sc.h / 2;
    return { s: s, X: function (x) { return ox + (x - cx) * s; }, Y: function (y) { return oy - (y - (cy || 0)) * s; },
             iX: function (px) { return cx + (px - ox) / s; }, iY: function (py) { return (cy || 0) + (oy - py) / s; },
             x0: cx - span / 2, x1: cx + span / 2, yh: sc.h / 2 / s };
  }
  function rayColor(lam, a) {
    var c = OV.col();
    if (!S.white && S.view !== 'rainbow') return c.light ? 'rgba(200,120,0,' + a + ')' : 'rgba(255,214,102,' + a + ')';
    return O.lambdaCss(lam, a);
  }

  /* ======================================================================== */
  /*  1. PARAXIAL BENCH                                                       */
  /* ======================================================================== */
  function sortedLenses() { return S.lenses.slice().sort(function (a, b) { return a.x - b.x; }); }
  /* trace a paraxial ray (start x0,y0, slope u) through the lenses; returns
     the polyline points (lens planes + end) */
  function traceParax(x0, y0, u, lens, xEnd) {
    var pts = [[x0, y0]], x = x0, y = y0, i;
    for (i = 0; i < lens.length; i++) {
      var L = lens[i]; if (L.x <= x + 1e-9) continue;
      y += u * (L.x - x); x = L.x; pts.push([x, y]);
      u -= y / L.f;
    }
    pts.push([xEnd, y + u * (xEnd - x)]);
    return { pts: pts, u: u, y: y, x: x };
  }
  /* image of the object tip after each lens (ABCD from object plane) */
  function images(lens) {
    var M = [[1, 0], [0, 1]], xprev = S.obj.inf ? lens[0].x : S.obj.x, out = [], i;
    for (i = 0; i < lens.length; i++) {
      M = O.mMul(O.mProp(lens[i].x - xprev), M); M = O.mMul(O.mThin(lens[i].f), M); xprev = lens[i].x;
      var A = M[0][0], B = M[0][1], Cc = M[1][0], D = M[1][1];
      if (S.obj.inf) {                /* parallel bundle of slope u₀ (M from the first lens): it meets where y′ no longer depends on y, b = −A/C */
        if (Math.abs(Cc) < 1e-9) { out.push({ inf: true, after: i }); continue; }
        var bi = -A / Cc;
        out.push({ x: lens[i].x + bi, b: bi, m: 0, h: (B + bi * D) * Math.tan(S.obj.ang * DEG), after: i, inf: false });
        continue;
      }
      if (Math.abs(D) < 1e-9) { out.push({ inf: true, after: i }); continue; }
      var b = -B / D, m = A + b * Cc;
      out.push({ x: lens[i].x + b, b: b, m: m, h: m * S.obj.h, after: i, inf: false });
    }
    return out;
  }
  function systemMatrix(lens) {
    var M = [[1, 0], [0, 1]], i;
    for (i = 0; i < lens.length; i++) { if (i) M = O.mMul(O.mProp(lens[i].x - lens[i - 1].x), M); M = O.mMul(O.mThin(lens[i].f), M); }
    return M;
  }

  function drawArrow(map, x, h, color, dashed, label) {
    var X = map.X(x), Y0 = map.Y(0), Y1 = map.Y(h), c = OV.col();
    if (dashed) { OV.line(X, Y0, X, Y1, color, 3, [6, 4]); var d = h > 0 ? 1 : -1; OV.line(X, Y1, X - 6, Y1 + 9 * d, color, 3); OV.line(X, Y1, X + 6, Y1 + 9 * d, color, 3); }
    else OV.arrow(X, Y0, X, Y1, color, 3.4, 12);
    if (label) OV.pill(label, X + 6, Y1 + (h > 0 ? -12 : 12), color, 12, 'left');
  }
  function drawLens(map, L, idx, hl) {
    var c = OV.col(), ctx = OV.ctx, X = map.X(L.x), hh = Math.min(map.yh * 0.78, 9.5) * map.s, Y0 = map.Y(0);
    /* the lens body: a thin biconvex / biconcave silhouette */
    var w = Math.max(6, Math.min(18, 300 / Math.abs(L.f)));
    ctx.beginPath();
    if (L.f > 0) { ctx.moveTo(X, Y0 - hh); ctx.quadraticCurveTo(X + w, Y0, X, Y0 + hh); ctx.quadraticCurveTo(X - w, Y0, X, Y0 - hh); }
    else { ctx.moveTo(X - w * 0.7, Y0 - hh); ctx.lineTo(X + w * 0.7, Y0 - hh); ctx.quadraticCurveTo(X, Y0, X + w * 0.7, Y0 + hh); ctx.lineTo(X - w * 0.7, Y0 + hh); ctx.quadraticCurveTo(X, Y0, X - w * 0.7, Y0 - hh); }
    ctx.fillStyle = c.glass; ctx.fill(); ctx.strokeStyle = hl ? c.accent : c.glassEdge; ctx.lineWidth = hl ? 2.2 : 1.4; ctx.stroke();
    /* plane extension (construction rays may pass outside the glass) */
    OV.line(X, map.Y(map.yh), X, Y0 - hh, c.line2, 1, [3, 5]); OV.line(X, Y0 + hh, X, map.Y(-map.yh), c.line2, 1, [3, 5]);
    OV.pill((S.lenses.length > 1 ? 'L' + (idx + 1) + ': ' : '') + 'f = ' + fmt(L.f), X, Y0 - hh - 14, c.text, 12, 'center');
    if (S.showF) {
      [[-L.f, 'F'], [L.f, "F'"]].forEach(function (q) {
        var fx = map.X(L.x + q[0]);
        OV.dot(fx, Y0, 3.5, c.muted); OV.text(q[1] + (S.lenses.length > 1 ? (idx + 1) : ''), fx, Y0 + 14, c.muted, 11, 'center', 'middle', '700');
      });
    }
  }
  var BENCH = null;
  function drawLenses() {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc;
    var map = mapper(S.span, S.cx, 0), lens = sortedLenses(), i, k;
    BENCH = { map: map, lens: lens };
    /* optical axis */
    OV.line(sc.x, map.Y(0), sc.x + sc.w, map.Y(0), c.line2, 1.2, [10, 6]);
    var xEnd = map.x1 + 5, xStart = map.x0 - 5, imgs = images(lens), last = imgs[imgs.length - 1];
    ctx.save(); ctx.beginPath(); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip();
    /* principal planes of the system */
    if (lens.length > 1) {
      var Ms = systemMatrix(lens), cd = O.cardinal(Ms), x1 = lens[0].x, x2 = lens[lens.length - 1].x;
      if (!cd.afocal) {
        var hx1 = x1 + cd.H1, hx2 = x2 + cd.H2;
        OV.line(map.X(hx1), sc.y + 30, map.X(hx1), sc.y + sc.h - 30, c.violet, 1.6, [8, 5]);
        OV.line(map.X(hx2), sc.y + 30, map.X(hx2), sc.y + sc.h - 30, c.violet, 1.6, [8, 5]);
        OV.pill('H', map.X(hx1), sc.y + 22, c.violet, 12, 'center'); OV.pill("H'", map.X(hx2), sc.y + 22, c.violet, 12, 'center');
        OV.dot(map.X(x1 + cd.ffl), map.Y(0), 5, c.violet); OV.text('F', map.X(x1 + cd.ffl), map.Y(0) - 13, c.violet, 12, 'center', 'middle', '700');
        OV.dot(map.X(x2 + cd.bfl), map.Y(0), 5, c.violet); OV.text("F'", map.X(x2 + cd.bfl), map.Y(0) - 13, c.violet, 12, 'center', 'middle', '700');
      }
    }
    /* rays */
    var rays = [];
    var cols = [c.warn, c.accent2, c.pink, c.good, c.orange, c.violet, c.accent];
    if (S.obj.inf) {
      var u0 = Math.tan(S.obj.ang * DEG), L0 = lens[0], hh = Math.min(map.yh * 0.6, 7);
      for (k = 0; k < 7; k++) { var yL = -hh + 2 * hh * k / 6; rays.push({ x0: xStart, y0: yL - u0 * (L0.x - xStart), u: u0, col: c.warn }); }
    } else if (S.rayMode === 'principal' || lens.length === 1 && S.rayMode === 'principal') {
      var L1 = lens[0], ox = S.obj.x, oh = S.obj.h;
      rays.push({ x0: ox, y0: oh, u: 0, col: cols[0], name: '1' });                                   /* parallel → F' */
      rays.push({ x0: ox, y0: oh, u: -oh / (L1.x - ox), col: cols[1], name: '2' });                   /* through centre */
      if (Math.abs(L1.x - L1.f - ox) > 1e-6) rays.push({ x0: ox, y0: oh, u: -oh / (L1.x - L1.f - ox), col: cols[2], name: '3' });   /* through F → parallel */
    } else {
      var Lf = lens[0], ap = Math.min(map.yh * 0.75, 9.5);
      for (k = 0; k < 9; k++) { var yt = -ap * 0.85 + 1.7 * ap * k / 8; rays.push({ x0: S.obj.x, y0: S.obj.h, u: (yt - S.obj.h) / (Lf.x - S.obj.x), col: c.warn }); }
    }
    var screenHits = [];
    for (k = 0; k < rays.length; k++) {
      var r = rays[k], tr = traceParax(r.x0, r.y0, r.u, lens, xEnd), P = [];
      var stopX = S.screen.on && S.screen.x > lens[lens.length - 1].x ? S.screen.x : xEnd;
      for (i = 0; i < tr.pts.length; i++) {
        var p = tr.pts[i];
        if (p[0] > stopX) { var pp = tr.pts[i - 1], tt = (stopX - pp[0]) / (p[0] - pp[0]); P.push([map.X(stopX), map.Y(pp[1] + tt * (p[1] - pp[1]))]); screenHits.push(pp[1] + tt * (p[1] - pp[1])); break; }
        P.push([map.X(p[0]), map.Y(p[1])]);
      }
      ctx.globalAlpha = 0.95; OV.poly(P, r.col, 2); ctx.globalAlpha = 1;
      /* arrowheads in the middle of each segment */
      for (i = 0; i + 1 < P.length; i++) { var mx = (P[i][0] + P[i + 1][0]) / 2, my = (P[i][1] + P[i + 1][1]) / 2, dx = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], dl = Math.hypot(dx, dy); if (dl > 40) OV.arrow(mx - dx / dl * 6, my - dy / dl * 6, mx + dx / dl * 4, my + dy / dl * 4, r.col, 2, 9); }
      /* virtual extension backwards for a virtual final image */
      if (last && !last.inf && last.b < 0 && !S.obj.inf) {
        var xl = tr.x, yl = tr.y;
        OV.line(map.X(xl), map.Y(yl), map.X(last.x), map.Y(yl + tr.u * (last.x - xl)), r.col, 1.3, [5, 5]);
      }
    }
    /* intermediate + final images */
    if (!S.obj.inf) {
      for (i = 0; i < imgs.length; i++) {
        var im = imgs[i]; if (im.inf) continue;
        var isLast = i === imgs.length - 1, real = im.b > 0;
        if (!isLast) {
          var nextX = lens[i + 1].x;
          if (real && im.x < nextX) drawArrow(map, im.x, im.h, c.muted, false, T('intermediate image'));
          continue;
        }
        if (Math.abs(im.x) < 1e5 && Math.abs(im.h) < 1e4) drawArrow(map, im.x, im.h, real ? c.good : c.pink, !real, (real ? T('real image') : T('virtual image')) + '  m = ' + fmt(im.m));
      }
    }
    ctx.restore();
    /* lenses on top, then the object and the screen */
    for (i = 0; i < lens.length; i++) drawLens(map, lens[i], S.lenses.indexOf(lens[i]), drag && drag.lens === lens[i]);
    if (!S.obj.inf) drawArrow(map, S.obj.x, S.obj.h, c.accent, false, T('object'));
    else OV.pill(T('object at infinity, field angle') + ' ' + fmt(S.obj.ang) + '°', sc.x + 12, sc.y + sc.h - 18, c.accent, 12, 'left');
    if (S.screen.on) {
      var SX = map.X(S.screen.x);
      OV.line(SX, sc.y + 24, SX, sc.y + sc.h - 24, c.text, 4);
      var spread = 0; if (screenHits.length > 1) { var mn = Math.min.apply(null, screenHits), mxv = Math.max.apply(null, screenHits); spread = mxv - mn; }
      OV.pill(T('screen') + (screenHits.length > 1 ? ' · ' + T('blur') + ' ' + fmt(spread) + ' cm' : ''), SX + 8, sc.y + 30, screenHits.length > 1 && spread < 0.05 ? c.good : c.text, 12, 'left');
    }
    if (S.showGraph && lens.length === 1 && !S.obj.inf) drawLensGraph(lens[0]);
  }
  /* b(g) hyperbola for a single lens */
  function drawLensGraph(L) {
    var c = OV.col(), f = L.f, g = L.x - S.obj.x, b = O.thinImage(f, g).b, gr = LAY.gr;
    var gmax = Math.max(4 * Math.abs(f), g * 1.3, 10);
    var P = OV.plot(gr, {
      title: T('Lens equation: b(g) = f·g/(g − f)'), xr: [0, gmax], yr: [-3 * Math.abs(f), 5 * Math.abs(f)], xlabel: 'g', ylabel: 'b',
      curves: [{ fn: function (x) { var v = f * x / (x - f); return Math.abs(x - f) < 1e-3 * Math.abs(f) ? NaN : v; }, color: c.accent2, width: 2, n: 500 }],
      vlines: f > 0 ? [{ x: f, color: c.muted, label: 'f' }, { x: 2 * f, color: c.muted, label: '2f', row: 1 }] : [],
      hlines: [{ y: f, color: c.muted }],
      markers: [{ x: g, y: b, color: b > 0 ? c.good : c.pink, label: b > 0 ? T('real') : T('virtual') }],
      bands: f > 0 ? [{ x0: 0, x1: f, color: c.light ? 'rgba(194,24,155,0.06)' : 'rgba(255,92,200,0.07)' }] : null,
      legend: false
    });
  }

  /* ======================================================================== */
  /*  2. SPHERICAL MIRROR                                                     */
  /* ======================================================================== */
  var MIR = null;
  function drawMirror() {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc, R = S.mR, f = R / 2;   /* R < 0: concave facing the light (centre left) */
    var span = Math.max(90, Math.abs(R) * 2.6), map = mapper(span, -span * 0.28, 0), i, k;
    MIR = { map: map };
    var ap = Math.min(Math.abs(R) * (S.mExact ? 0.62 : 0.75), map.yh * 0.85);
    OV.line(sc.x, map.Y(0), sc.x + sc.w, map.Y(0), c.line2, 1.2, [10, 6]);
    /* mirror surface: vertex at x = 0, centre at x = R */
    var Cx = R, pts = [];
    for (k = -40; k <= 40; k++) {
      var y = ap * k / 40, x;
      /* parabola x = y²/(4f) has its focus exactly at F; the sphere only near the axis */
      x = S.mParab ? y * y / (4 * f) : Cx - (R < 0 ? -1 : 1) * Math.sqrt(Math.max(0, R * R - y * y));
      pts.push([map.X(x), map.Y(y)]);
    }
    OV.poly(pts, c.text, 4);
    for (k = 0; k < pts.length; k += 3) OV.line(pts[k][0], pts[k][1], pts[k][0] + 7, pts[k][1] + 7, c.muted, 1);   /* hatching */
    OV.dot(map.X(Cx), map.Y(0), 4.5, c.muted); OV.text('C', map.X(Cx), map.Y(0) + 14, c.muted, 12, 'center', 'middle', '700');
    OV.dot(map.X(f), map.Y(0), 4.5, c.warn); OV.text('F', map.X(f), map.Y(0) + 14, c.warn, 12, 'center', 'middle', '700');
    ctx.save(); ctx.beginPath(); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip();
    if (S.mExact) {
      /* exact reflection of a parallel beam: caustic */
      var nr = 41, xl = map.x0 - 5;
      ctx.globalCompositeOperation = c.light ? 'multiply' : 'lighter';
      for (k = 0; k < nr; k++) {
        var yy = -ap * 0.98 + 1.96 * ap * k / (nr - 1);
        var xs, nx, ny;
        if (S.mParab) { xs = yy * yy / (4 * f); var dxdy = yy / (2 * f); var nl = Math.hypot(1, dxdy); nx = -1 / nl; ny = dxdy / nl; }
        else { xs = Cx - (R < 0 ? -1 : 1) * Math.sqrt(R * R - yy * yy); nx = (xs - Cx) / Math.abs(R); ny = yy / Math.abs(R); }
        /* incoming direction (1, 0); reflect: d' = d − 2(d·n)n */
        var dn = nx, rx = 1 - 2 * dn * nx, ryy = -2 * dn * ny, L = span * 0.75;
        OV.line(map.X(xl), map.Y(yy), map.X(xs), map.Y(yy), rayColor(S.lam, 0.5), 1.2);
        OV.line(map.X(xs), map.Y(yy), map.X(xs + rx * L), map.Y(yy + ryy * L), rayColor(S.lam, 0.55), 1.2);
      }
      ctx.globalCompositeOperation = 'source-over';
      OV.pill(S.mParab ? T('parabola: every parallel ray meets in F (no spherical aberration)') : T('sphere: marginal rays cross the axis before F → caustic'), sc.x + sc.w / 2, sc.y + sc.h - 20, S.mParab ? c.good : c.pink, 12, 'center');
    } else {
      /* principal rays (paraxial: reflection at the vertex plane x = 0).
         A reflected ray runs back to the left: (x, y) = (−s, y_v + w·s), s > 0,
         with w = u − y_v/f_m (f_m = −R/2 > 0 for a concave mirror). */
      var ox = S.mObjX, oh = S.mObjH, g = -ox, fm = -f;
      var bb = Math.abs(g - fm) < 1e-9 ? Infinity : fm * g / (g - fm), mm = -bb / g, ix = -bb, ih = mm * oh;
      var sEnd = -map.x0 + 5;
      function ray(u, colr) {
        var yv = oh + u * (0 - ox), w = u - yv / fm;
        OV.line(map.X(ox), map.Y(oh), map.X(0), map.Y(yv), colr, 2);
        OV.line(map.X(0), map.Y(yv), map.X(-sEnd), map.Y(yv + w * sEnd), colr, 2);
        if (bb < 0) OV.line(map.X(0), map.Y(yv), map.X(-bb), map.Y(yv + w * bb), colr, 1.3, [5, 5]);   /* virtual: behind the mirror */
      }
      ray(0, c.warn);                                                        /* parallel → through F */
      if (Math.abs(ox - f) > 1e-6) ray((0 - oh) / (f - ox), c.accent2);     /* toward F → parallel */
      ray(oh / ox, c.pink);                                                  /* to the vertex → mirrored */
      if (Math.abs(ox - Cx) > 1e-6) ray((0 - oh) / (Cx - ox), c.good);      /* through C → back on itself */
      if (isFinite(bb)) drawArrow(map, ix, ih, bb > 0 ? c.good : c.pink, bb < 0, (bb > 0 ? T('real image') : T('virtual image')) + '  m = ' + fmt(mm));
    }
    ctx.restore();
    if (!S.mExact) drawArrow(map, S.mObjX, S.mObjH, c.accent, false, T('object'));
  }

  /* ======================================================================== */
  /*  3. EXACT RAY TRACING                                                    */
  /* ======================================================================== */
  /* objects: { n(λ), inside(p), hit(p, d) → {t, nx, ny} (outward normal) } */
  function polyObj(P, nfn) {
    return {
      n: nfn, P: P,
      inside: function (p) {
        var i, sgn = 0;
        for (i = 0; i < P.length; i++) {
          var a = P[i], b = P[(i + 1) % P.length], cr = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
          if (cr === 0) continue; var s = cr > 0 ? 1 : -1; if (!sgn) sgn = s; else if (s !== sgn) return false;
        }
        return true;
      },
      hit: function (p, d) {
        var best = null, i;
        for (i = 0; i < P.length; i++) {
          var a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1];
          var den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-14) continue;
          var t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / den, s = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / den;
          if (t > 1e-7 && s >= 0 && s <= 1 && (!best || t < best.t)) { var L = Math.hypot(ex, ey); best = { t: t, nx: ey / L, ny: -ex / L }; }
        }
        return best;
      }
    };
  }
  /* thick spherical lens centred at x = 0: front vertex −d/2 (radius R1), back +d/2 (R2), half-aperture h */
  function lensObj(R1, R2, d, h, nfn) {
    var v1 = -d / 2, v2 = d / 2;
    function sx(R, v, y) { if (Math.abs(R) > 1e5) return v; var c = v + R; return c - (R > 0 ? 1 : -1) * Math.sqrt(Math.max(0, R * R - y * y)); }
    if (sx(R1, v1, h) > sx(R2, v2, h)) {          /* strongly curved surfaces meet inside the aperture: the lens ends at that sharp edge */
      var lo = 0, hi = h, it;
      for (it = 0; it < 40; it++) { var mid = (lo + hi) / 2; if (sx(R1, v1, mid) > sx(R2, v2, mid)) hi = mid; else lo = mid; }
      h = lo;
    }
    function surfHit(R, v, p, d2, front) {
      if (Math.abs(R) > 1e5) {
        if (Math.abs(d2[0]) < 1e-14) return null;
        var t0 = (v - p[0]) / d2[0], y0 = p[1] + t0 * d2[1];
        return (t0 > 1e-7 && Math.abs(y0) <= h) ? { t: t0, nx: front ? -1 : 1, ny: 0 } : null;
      }
      var cx = v + R, ox = p[0] - cx, oy = p[1], bq = ox * d2[0] + oy * d2[1], cq = ox * ox + oy * oy - R * R, disc = bq * bq - cq;
      if (disc < 0) return null;
      var sq = Math.sqrt(disc), ts = [-bq - sq, -bq + sq], best = null, i;
      for (i = 0; i < 2; i++) {
        var t = ts[i]; if (t <= 1e-7) continue;
        var x = p[0] + t * d2[0], y = p[1] + t * d2[1];
        if (Math.abs(y) > h) continue;
        if (Math.abs(x - sx(R, v, y)) > 1e-6 * Math.max(1, Math.abs(R))) continue;        /* the cap near the vertex only */
        var nx = (x - cx) / Math.abs(R), ny = y / Math.abs(R);
        /* outward normal: front surface points to −x, back to +x */
        if ((front && nx > 0) || (!front && nx < 0)) { nx = -nx; ny = -ny; }
        if (!best || t < best.t) best = { t: t, nx: nx, ny: ny };
      }
      return best;
    }
    return {
      n: nfn, edge: h,
      inside: function (p) { return Math.abs(p[1]) <= h && p[0] >= sx(R1, v1, p[1]) - 1e-9 && p[0] <= sx(R2, v2, p[1]) + 1e-9; },
      hit: function (p, d2) {
        var a = surfHit(R1, v1, p, d2, true), b = surfHit(R2, v2, p, d2, false), best = a;
        if (b && (!best || b.t < best.t)) best = b;
        /* rim (flat edges at y = ±h between the two surfaces) */
        var k;
        for (k = -1; k <= 1; k += 2) {
          if (Math.abs(d2[1]) < 1e-14) continue;
          var t = (k * h - p[1]) / d2[1]; if (t <= 1e-7) continue;
          var x = p[0] + t * d2[0];
          if (x >= sx(R1, v1, k * h) && x <= sx(R2, v2, k * h) && (!best || t < best.t)) best = { t: t, nx: 0, ny: k };
        }
        return best;
      },
      outline: function () {
        var pts = [], k;
        for (k = -30; k <= 30; k++) { var y = h * k / 30; pts.push([sx(R1, v1, y), y]); }
        for (k = 30; k >= -30; k--) { var y2 = h * k / 30; pts.push([sx(R2, v2, y2), y2]); }
        return pts;
      }
    };
  }
  function buildScene() {
    var objs = [], src = null;
    if (S.scene === 'lens') {
      var Lo = lensObj(S.lR1, S.lR2, S.lD, S.lAp, nGlass); objs.push(Lo);
      src = { type: 'beam', x: -16, h: Math.min(S.beamH, Lo.edge * 0.98), ang: S.beamAng };
    } else if (S.scene === 'prism') {
      var a = S.prA * DEG, side = 9, hgt = side * Math.cos(a / 2), half = side * Math.sin(a / 2);
      var P = [[0, hgt * 0.62], [half, -hgt * 0.38], [-half, -hgt * 0.38]];
      objs.push(polyObj(P, nGlass));
      /* a narrow beam aimed at the left face, incidence angle prIn relative to the face normal */
      var A = P[0], B = P[2], mx = A[0] + (B[0] - A[0]) * 0.55, my = A[1] + (B[1] - A[1]) * 0.55;
      var ex = A[0] - B[0], ey = A[1] - B[1], el = Math.hypot(ex, ey), nx = -ey / el, ny = ex / el;   /* outward normal of the left face */
      var inn = [-nx, -ny], th = S.prIn * DEG;
      /* rotate the inward normal by +θ (ray comes from below-left) */
      var dx = inn[0] * Math.cos(th) - inn[1] * Math.sin(th), dy = inn[0] * Math.sin(th) + inn[1] * Math.cos(th);
      src = { type: 'pencil', x: mx - dx * 14, y: my - dy * 14, d: [dx, dy], w: 0.25 };
      objs.prismFace = { P: P };
    } else if (S.scene === 'slab') {
      objs.push(polyObj([[-3, -7], [3, -7], [3, 7], [-3, 7]], nGlass));
      var tb = S.beamAng * DEG;
      src = { type: 'pencil', x: -14, y: 3 + 11 * Math.tan(tb), d: [Math.cos(tb), -Math.sin(tb)], w: 0.25 };
    } else {
      /* fibre: cladding slab with a core inside, entry face at x = −12 */
      var n1 = S.fbN1, n2 = S.fbN2;
      objs.push(polyObj([[-12, -2.6], [30, -2.6], [30, 2.6], [-12, 2.6]], function () { return n2; }));
      objs.push(polyObj([[-12, -1.4], [30, -1.4], [30, 1.4], [-12, 1.4]], function () { return n1; }));
      var fa = S.fbAng * DEG;
      src = { type: 'cone', x: -12, y: 0, ang: fa };
    }
    return { objs: objs, src: src };
  }
  function nAt(objs, p, lam) {
    /* innermost (last listed) object containing p wins */
    for (var i = objs.length - 1; i >= 0; i--) if (objs[i].inside(p)) return objs[i].n(lam);
    return 1.0;
  }
  /* trace one ray tree; returns segments [{a, b, power}] */
  function traceExact(objs, p, d, lam, power, segs, depth, bound) {
    var guard = 0;
    while (guard++ < 60 && power > 0.004) {
      var best = null, i;
      for (i = 0; i < objs.length; i++) { var h = objs[i].hit(p, d); if (h && (!best || h.t < best.t)) best = h; }
      if (!best) { segs.push({ a: p, b: [p[0] + d[0] * bound, p[1] + d[1] * bound], p: power, lam: lam }); return; }
      var q = [p[0] + d[0] * best.t, p[1] + d[1] * best.t];
      segs.push({ a: p, b: q, p: power, lam: lam });
      var nxo = best.nx, nyo = best.ny;
      var cosi = -(d[0] * nxo + d[1] * nyo), nnx = nxo, nny = nyo;
      if (cosi < 0) { cosi = -cosi; nnx = -nxo; nny = -nyo; }                     /* normal against the ray */
      var eps = 1e-6, n1 = nAt(objs, [q[0] - d[0] * eps, q[1] - d[1] * eps], lam), n2 = nAt(objs, [q[0] + d[0] * eps, q[1] + d[1] * eps], lam);
      var eta = n1 / n2, k = 1 - eta * eta * (1 - cosi * cosi);
      var rd = [d[0] + 2 * cosi * nnx, d[1] + 2 * cosi * nny];
      if (k < 0) { d = rd; p = q; continue; }                                      /* total internal reflection */
      var f = O.fresnel(n1, n2, Math.acos(Math.min(1, cosi))), R = 0.5 * (f.Rs + f.Rp);
      var cost = Math.sqrt(k), td = [eta * d[0] + (eta * cosi - cost) * nnx, eta * d[1] + (eta * cosi - cost) * nny];
      if (S.partial && depth < 6 && power * R > 0.012) traceExact(objs, q, rd, lam, power * R, segs, depth + 1, bound);
      d = td; p = q; power *= (1 - R);
    }
  }
  var TRACE_CACHE = { key: '', segs: null, extra: null };
  function traceAll() {
    var key = JSON.stringify([S.scene, S.glass, S.white, S.lam, S.boost, S.partial, S.lR1, S.lR2, S.lD, S.lAp, S.beamH, S.beamAng, S.nRays, S.prA, S.prIn, S.fbN1, S.fbN2, S.fbAng]);
    if (TRACE_CACHE.key === key) return TRACE_CACHE;
    var sc = buildScene(), segs = [], L = lams(), k, j, src = sc.src, nr = S.nRays;
    for (j = 0; j < L.length; j++) {
      var lam = L[j], pw = 1;
      if (src.type === 'beam') {
        var ta = src.ang * DEG, dir = [Math.cos(ta), Math.sin(ta)];
        for (k = 0; k < nr; k++) { var yy = -src.h + 2 * src.h * k / (nr - 1); traceExact(sc.objs, [src.x, yy], dir, lam, pw, segs, 0, 60); }
      } else if (src.type === 'pencil') {
        for (k = 0; k < 3; k++) { var off = (k - 1) * src.w; traceExact(sc.objs, [src.x - src.d[1] * off, src.y + src.d[0] * off], src.d, lam, pw, segs, 0, 60); }
      } else {
        for (k = 0; k < nr; k++) {
          var a = -src.ang * DEG + 2 * src.ang * DEG * k / (nr - 1);
          traceExact(sc.objs, [src.x - 6 * Math.cos(a), src.y - 6 * Math.sin(a)], [Math.cos(a), Math.sin(a)], lam, pw, segs, 0, 60);
        }
      }
    }
    TRACE_CACHE = { key: key, segs: segs, scene: sc };
    return TRACE_CACHE;
  }
  /* where a parallel ray at height h crosses the axis behind the lens (exact) */
  function axisCrossing(h, lam) {
    var Lo = lensObj(S.lR1, S.lR2, S.lD, S.lAp, function () { return nGlass(lam); });
    var segs = [], save = S.partial; S.partial = false;
    traceExact([Lo], [-20, h], [1, 0], lam, 1, segs, 0, 200);
    S.partial = save;
    var s = segs[segs.length - 1]; if (!s) return NaN;
    var dy = s.b[1] - s.a[1]; if (Math.abs(dy) < 1e-12) return NaN;
    var t = -s.a[1] / dy; return s.a[0] + t * (s.b[0] - s.a[0]);
  }
  function drawTrace() {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc;
    var span = S.scene === 'fiber' ? 46 : S.scene === 'prism' ? 34 : 40, cx = S.scene === 'fiber' ? 8 : S.scene === 'lens' ? 4 : 0;
    var map = mapper(span, cx, 0), TR = traceAll(), i;
    OV.line(sc.x, map.Y(0), sc.x + sc.w, map.Y(0), c.line2, 1, [10, 6]);
    drawShapes(map, TR.scene);
    ctx.save(); ctx.beginPath(); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip();
    ctx.globalCompositeOperation = c.light ? 'multiply' : 'lighter';
    var segs = TR.segs;
    for (i = 0; i < segs.length; i++) {
      /* opacity ∝ power^0.6 so weak Fresnel reflections stay faint (white light adds up 8 colours) */
      var s = segs[i], a = Math.min(1, 0.06 + 0.94 * Math.pow(s.p, 0.6)) * (S.white ? 0.62 : 0.9);
      OV.line(map.X(s.a[0]), map.Y(s.a[1]), map.X(s.b[0]), map.Y(s.b[1]), rayColor(s.lam, a), S.white ? 1.6 : 1.4);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
    /* annotations */
    if (S.scene === 'lens') {
      var lamR = S.white ? 587.6 : S.lam, n = nGlass(lamR), P1 = 1 / S.lR1, P2 = 1 / S.lR2;
      if (Math.abs(S.lR1) > 1e5) P1 = 0; if (Math.abs(S.lR2) > 1e5) P2 = 0;
      var invf = (n - 1) * (P1 - P2 + (n - 1) * S.lD / (n * (Math.abs(S.lR1) > 1e5 || Math.abs(S.lR2) > 1e5 ? 1e12 : S.lR1 * S.lR2)));
      var xpar = axisCrossing(0.02, lamR);
      if (isFinite(xpar)) { OV.line(map.X(xpar), map.Y(-1.5), map.X(xpar), map.Y(1.5), c.good, 2); OV.pill(T('paraxial focus'), map.X(xpar), map.Y(1.5) - 12, c.good, 11, 'center'); }
      drawAberrationGraph(lamR);
    } else if (S.scene === 'prism') drawPrismGraph();
    else if (S.scene === 'fiber') {
      var na = Math.sqrt(Math.max(0, S.fbN1 * S.fbN1 - S.fbN2 * S.fbN2)), th = na >= 1 ? 90 : Math.asin(na) / DEG;
      OV.pill('NA = √(n₁² − n₂²) = ' + na.toFixed(3) + '   θ_max = ' + fmt(th) + '°   ' + T('your angle') + ' ' + fmt(S.fbAng) + '°', sc.x + sc.w / 2, sc.y + sc.h - 22, S.fbAng <= th ? c.good : c.pink, 12, 'center');
    }
  }
  function drawShapes(map, scn) {
    var c = OV.col(), ctx = OV.ctx, objs = scn.objs, i, k;
    for (i = 0; i < objs.length; i++) {
      var o = objs[i], pts;
      pts = o.outline ? o.outline() : (o.P || []);
      if (!pts.length) continue;
      ctx.beginPath();
      for (k = 0; k < pts.length; k++) { var X = map.X(pts[k][0]), Y = map.Y(pts[k][1]); if (k) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }
      ctx.closePath();
      ctx.fillStyle = S.scene === 'fiber' && i === 0 ? (c.light ? 'rgba(80,140,220,0.08)' : 'rgba(120,170,255,0.06)') : c.glass;
      ctx.fill(); ctx.strokeStyle = c.glassEdge; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }
  function drawAberrationGraph(lamRef) {
    var c = OV.col(), L = S.white ? [440, 545, 650] : [S.lam], curves = [], j, k, xmin = Infinity, xmax = -Infinity;
    for (j = 0; j < L.length; j++) {
      var pts = [];
      for (k = 1; k <= 30; k++) { var h = S.lAp * 0.98 * k / 30, xc = axisCrossing(h, L[j]); if (isFinite(xc)) { pts.push([h, xc]); xmin = Math.min(xmin, xc); xmax = Math.max(xmax, xc); } }
      curves.push({ pts: pts, color: S.white ? O.lambdaCss(L[j]) : c.warn, width: 2.2, label: S.white ? L[j] + ' nm' : null });
    }
    if (!isFinite(xmin)) return;
    var pad = Math.max(0.2, (xmax - xmin) * 0.15);
    OV.plot(LAY.gr, { title: T('Axis crossing vs ray height (longitudinal aberration)'), xr: [0, S.lAp], yr: [xmin - pad, xmax + pad], xlabel: T('ray height h (cm)'), ylabel: T('focus x (cm)'), curves: curves, legendAt: [0.02, 0.98] });
  }
  /* deviation vs incidence for the prism (analytic, three colours) */
  function prismDeviation(thIn, n, A) {
    var t1 = Math.asin(Math.sin(thIn) / n), t2 = A - t1, s = n * Math.sin(t2);
    if (Math.abs(s) > 1) return NaN;
    return thIn + Math.asin(s) - A;
  }
  function drawPrismGraph() {
    var c = OV.col(), A = S.prA * DEG, L = [430, 545, 660], curves = [], j, ymin = Infinity, ymax = -Infinity;
    for (j = 0; j < L.length; j++) {
      var n = nGlass(L[j]), pts = [], k;
      for (k = 0; k <= 180; k++) { var th = 90 * k / 180, dv = prismDeviation(th * DEG, n, A) / DEG; pts.push([th, dv]); if (isFinite(dv)) { ymin = Math.min(ymin, dv); ymax = Math.max(ymax, dv); } }
      curves.push({ pts: pts, color: O.lambdaCss(L[j]), width: 2, label: L[j] + ' nm' });
    }
    var n0 = nGlass(545), dmin = 2 * Math.asin(n0 * Math.sin(A / 2)) - A, cur = prismDeviation(S.prIn * DEG, n0, A);
    if (!isFinite(ymin)) return;
    /* top right: the spectrum leaves towards the lower right, where the other scenes keep their graph */
    var gr = { x: LAY.gr.x, y: LAY.sc.y + 10, w: LAY.gr.w, h: LAY.gr.h };
    OV.plot(gr, { title: T('Deviation δ vs angle of incidence'), xr: [0, 90], yr: [ymin - 2, Math.min(ymax, ymin + 45)], xlabel: T('θ_in (°)'), ylabel: 'δ (°)', curves: curves,
      vlines: [{ x: S.prIn, color: c.warn, label: 'θ_in', dash: [1, 0] }], hlines: [{ y: dmin / DEG, color: c.muted }],
      markers: [{ x: S.prIn, y: cur / DEG, color: c.warn, label: isFinite(cur) ? 'δ = ' + fmt(cur / DEG) + '°' : '' }], legendAt: [0.02, 0.02] });   /* small angles are totally reflected: that corner is always empty */
  }

  /* ======================================================================== */
  /*  4. RAINBOW                                                              */
  /* ======================================================================== */
  /* deflection D (rad) of a ray with impact b (units of R) after k internal reflections */
  function rbD(b, n, k) { var i = Math.asin(b), r = Math.asin(b / n); return 2 * (i - r) + k * (Math.PI - 2 * r); }
  /* bow angle measured from the antisolar point: θ = |π − D| folded into [0, π] */
  function rbTheta(b, n, k) { var D = rbD(b, n, k), th = Math.PI - (D % (2 * Math.PI)); return Math.abs(Math.atan2(Math.sin(th), Math.cos(th))); }
  function drawRainbow() {
    var c = OV.col(), ctx = OV.ctx, sc = LAY.sc, i, j, k;
    var R = Math.min(sc.h * 0.36, sc.w * 0.22), cx = sc.x + sc.w * 0.36, cy = sc.y + sc.h * 0.5;
    /* the drop */
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.fillStyle = c.light ? 'rgba(60,140,220,0.10)' : 'rgba(110,170,255,0.08)'; ctx.fill(); ctx.strokeStyle = c.glassEdge; ctx.lineWidth = 1.5; ctx.stroke();
    OV.line(sc.x + 10, cy, cx + R * 1.8, cy, c.line2, 1, [6, 6]);
    var L = S.rbWhite ? [410, 450, 490, 530, 570, 610, 650, 690] : [S.lam], kk = S.rbOrder;
    ctx.save(); ctx.beginPath(); ctx.rect(sc.x, sc.y, sc.w, sc.h); ctx.clip();
    ctx.globalCompositeOperation = c.light ? 'multiply' : 'lighter';
    /* a fan of rays at impact heights b (upper half of the drop) + the highlighted one */
    var bs = []; for (j = 1; j <= 18; j++) bs.push(j / 19);
    bs.push(S.rbB);
    for (i = 0; i < L.length; i++) {
      var n = O.nWater(L[i]);
      for (j = 0; j < bs.length; j++) {
        var b = bs[j], hl = j === bs.length - 1, a = hl ? 0.9 : 0.22;
        var col = S.rbWhite ? O.lambdaCss(L[i], a) : rayColor(L[i], a);
        var ii = Math.asin(b), rr = Math.asin(b / n);
        /* entry point on the circle at polar angle φ0 = π − i (ray from the left at height b) */
        var phi = Math.PI - ii, pts = [[sc.x - 10, cy - b * R], [cx + R * Math.cos(phi), cy - R * Math.sin(phi)]];
        /* each chord advances the polar angle by −(π − 2r) (clockwise) */
        for (k = 0; k <= kk; k++) { phi -= (Math.PI - 2 * rr); pts.push([cx + R * Math.cos(phi), cy - R * Math.sin(phi)]); }
        /* exit direction: incoming (1,0) rotated by the total deflection D (clockwise for the upper half) */
        var D = rbD(b, n, kk), dx = Math.cos(-D), dy = -Math.sin(-D), E = pts[pts.length - 1];
        pts.push([E[0] + dx * sc.w, E[1] + dy * sc.w]);
        OV.poly(pts, col, hl ? 2.4 : 1.2);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
    OV.pill(T('sunlight'), sc.x + 12, cy - R * 1.12, c.muted, 12, 'left');
    var nm = O.nWater(589), bmin = Math.sqrt((4 - nm * nm) / 3), thMin = rbTheta(kk === 1 ? bmin : Math.sqrt((9 - nm * nm) / 8), nm, kk);
    OV.pill(T('drop (n ≈ 1.333)') + ' · ' + (kk === 1 ? T('primary bow: 1 internal reflection') : T('secondary bow: 2 internal reflections')), cx, cy + R + 22, c.text, 12, 'center');
    drawRainbowGraph();
  }
  function drawRainbowGraph() {
    var c = OV.col(), sc = LAY.sc, gr = { x: sc.x + sc.w * 0.66, y: sc.y + 6, w: sc.w * 0.34 - 6, h: sc.h * 0.5 };
    var curves = [], L = [410, 530, 690], j, k;
    for (j = 0; j < L.length; j++) {
      var n = O.nWater(L[j]), pts = [];
      for (k = 1; k < 200; k++) { var b = k / 200; pts.push([b, rbTheta(b, n, S.rbOrder) / DEG]); }
      curves.push({ pts: pts, color: O.lambdaCss(L[j]), width: 2, label: L[j] + ' nm' });
    }
    var thb = rbTheta(S.rbB, O.nWater(589), S.rbOrder) / DEG;
    OV.plot(gr, { title: T('Bow angle θ (from the antisolar point) vs impact b/R'), xr: [0, 1], yr: S.rbOrder === 1 ? [0, 60] : [30, 90], xlabel: 'b / R', ylabel: 'θ (°)', curves: curves,
      vlines: [{ x: S.rbB, color: c.warn, dash: [1, 0] }], markers: [{ x: S.rbB, y: thb, color: c.warn, label: fmt(thb) + '°' }], legendAt: [0.02, 0.98] });
    /* the sky as seen: intensity vs angle, coloured (rays pile up at the extremum) */
    var g2 = { x: gr.x, y: gr.y + gr.h + 10, w: gr.w, h: sc.h - gr.h - 22 };
    OV.card(g2.x, g2.y, g2.w, g2.h, T('What you see in the sky (primary + secondary)'));
    var a0 = 30, a1 = 60, nb = Math.max(60, Math.round(g2.w - 24)), i;
    if (!SKY || SKY.nb !== nb) SKY = { nb: nb, bins: skyBins(a0, a1, nb) };
    var bins = SKY.bins, mx = 1e-9;
    for (i = 0; i < nb; i++) mx = Math.max(mx, bins[i][1]);
    var bx = g2.x + 12, bw = g2.w - 24, by = g2.y + 44, bh = g2.h - 74, sky = c.light ? [0.55, 0.68, 0.85] : [0.06, 0.08, 0.14];
    for (i = 0; i < nb; i++) {
      var rgb = O.xyzToRGB(bins[i], 2.2 / mx);
      OV.ctx.fillStyle = O.rgbCss([Math.min(1, sky[0] * 0.6 + rgb[0]), Math.min(1, sky[1] * 0.6 + rgb[1]), Math.min(1, sky[2] * 0.6 + rgb[2])]);
      OV.ctx.fillRect(bx + bw * i / nb, by, bw / nb + 0.6, bh);
    }
    for (i = a0; i <= a1; i += 5) { var xx = bx + bw * (i - a0) / (a1 - a0); OV.text(i + '°', xx, by + bh + 11, c.muted, 10.5, 'center'); }
    OV.text('42°', bx + bw * (42 - a0) / (a1 - a0), by - 9, c.text, 10.5, 'center', 'middle', '700');
    OV.text('51°', bx + bw * (51 - a0) / (a1 - a0), by - 9, c.text, 10.5, 'center', 'middle', '700');
    OV.pill(T('Alexander\'s dark band'), bx + bw * (46.5 - a0) / (a1 - a0), by + bh / 2, c.text, 10.5, 'center');
  }
  var SKY = null;
  /* colour × intensity of single-scattered sunlight vs bow angle (primary + secondary), smoothed */
  function skyBins(a0, a1, nb) {
    var bins = [], i, k, lam, ord;
    for (i = 0; i < nb; i++) bins.push([0, 0, 0]);
    for (lam = 400; lam <= 700; lam += 6) {
      var nn = O.nWater(lam), cie = O.cie(lam);
      for (ord = 1; ord <= 2; ord++) {
        var w = ord === 1 ? 1 : 0.43;                       /* one more internal reflection: fainter */
        for (k = 1; k < 6000; k++) {
          var th = rbTheta(k / 6000, nn, ord) / DEG;
          if (th < a0 || th >= a1) continue;
          var bi = Math.floor((th - a0) / (a1 - a0) * nb);
          bins[bi][0] += w * cie[0]; bins[bi][1] += w * cie[1]; bins[bi][2] += w * cie[2];
        }
      }
    }
    /* smooth over the sun's angular diameter (≈ 0.5°) */
    var out = [], r = Math.max(1, Math.round(nb * 0.5 / (a1 - a0)));
    for (i = 0; i < nb; i++) {
      var acc = [0, 0, 0], ws = 0;
      for (k = -r; k <= r; k++) { var j = i + k; if (j < 0 || j >= nb) continue; acc[0] += bins[j][0]; acc[1] += bins[j][1]; acc[2] += bins[j][2]; ws++; }
      out.push([acc[0] / ws, acc[1] / ws, acc[2] / ws]);
    }
    return out;
  }

  /* ======================================================================== */
  /*  render / overlays / readout                                             */
  /* ======================================================================== */
  function render() {
    if (state.mode !== 'rays') return;
    overlays();                       /* first: the formula's height fixes the layout's top edge */
    OV.begin(); layout();
    if (S.view === 'lenses') drawLenses();
    else if (S.view === 'mirror') drawMirror();
    else if (S.view === 'trace') drawTrace();
    else drawRainbow();
  }
  function overlays() {
    var html = '', rows = [], ex = '';
    if (S.view === 'lenses') {
      var lens = sortedLenses(), imgs = images(lens), last = imgs[imgs.length - 1];
      setFormula(T('Thin lens') + ': <b>1/f = 1/g + 1/b</b> &nbsp;·&nbsp; m = −b/g &nbsp;·&nbsp; ' + T('matrix') + ': (y, u)′ = M·(y, u)');
      setStats(T('drag the object tip, the lenses or the screen') + ' · ' + T('wheel: zoom'));
      if (!S.obj.inf) rows.push(['g (' + T('object distance') + ')', fmt(lens[0].x - S.obj.x) + ' cm']);
      for (var i = 0; i < imgs.length; i++) {
        var im = imgs[i];
        rows.push([(lens.length > 1 ? 'L' + (i + 1) + ' → ' : '') + 'b', im.inf ? '∞ (' + T('parallel') + ')' : fmt(im.b) + ' cm' + (im.b > 0 ? '' : ' (' + T('virtual') + ')'), i === imgs.length - 1]);
      }
      if (last && !last.inf && !S.obj.inf) rows.push(['m = y′/y', fmt(last.m) + (last.m < 0 ? ' (' + T('inverted') + ')' : ' (' + T('upright') + ')')]);
      var M = systemMatrix(lens), cd = O.cardinal(M);
      if (lens.length > 1) {
        rows.push([T('system focal length'), cd.afocal ? '∞ (' + T('afocal') + ')' : fmt(cd.f) + ' cm']);
        if (cd.afocal) rows.push([T('angular magnification Γ'), fmt(M[1][1])]);
      }
      html = OV.roGrid(rows) + '<div class="ro-sub">' + T('System matrix (first → last lens)') + '</div>' + K.matHtml([[M[0][0], M[0][1]], [M[1][0], M[1][1]]]);
      html += '<div class="muted small">A = ' + fmt(M[0][0]) + ', C = −1/f = ' + fmt(M[1][0]) + ' · det M = ' + fmt(M[0][0] * M[1][1] - M[0][1] * M[1][0]) + '</div>';
      ex = explainLens(lens, imgs, cd);
    } else if (S.view === 'mirror') {
      var f = -S.mR / 2, g = -S.mObjX, b = Math.abs(g - f) < 1e-9 ? Infinity : f * g / (g - f);
      setFormula(T('Spherical mirror') + ': <b>1/g + 1/b = 2/R = 1/f</b> &nbsp;·&nbsp; f = R/2');
      setStats(S.mExact ? T('exact reflection of a parallel beam') : T('drag the object; principal rays: parallel → F, through F → parallel, to the vertex → mirrored'));
      html = S.mExact ? OV.roGrid([['R', fmt(-S.mR) + ' cm (' + (S.mR < 0 ? T('concave') : T('convex')) + ')'], ['f = R/2', fmt(f) + ' cm', true]]) : OV.roGrid([['R', fmt(-S.mR) + ' cm (' + (S.mR < 0 ? T('concave') : T('convex')) + ')'], ['f = R/2', fmt(f) + ' cm'], ['g', fmt(g) + ' cm'], ['b', isFinite(b) ? fmt(b) + ' cm' + (b < 0 ? ' (' + T('virtual, behind the mirror') + ')' : '') : '∞', true], ['m = −b/g', isFinite(b) ? fmt(-b / g) : '∞']]);
      ex = S.mExact ? T('<b>Spherical aberration.</b> Only paraxial rays meet in F = R/2. Rays further out are reflected more steeply and cross the axis closer to the mirror; together they form the bright <b>caustic</b> you also see in a coffee cup. A <b>parabolic</b> mirror focuses every parallel ray exactly in F (telescopes, satellite dishes), at the price of coma off-axis.')
        : (S.mR < 0 ? T('<b>Concave mirror</b> (Hohlspiegel): it behaves like a converging lens with f = R/2. Objects beyond F give real, inverted images in front of the mirror; inside F a virtual, upright, enlarged image appears behind it (shaving mirror).') : T('<b>Convex mirror</b> (Wölbspiegel): like a diverging lens, always a virtual, upright, reduced image. Wide field of view: rear-view mirrors.'));
    } else if (S.view === 'trace') {
      var n0 = nGlass(S.white ? 587.6 : S.lam);
      setFormula(T('Exact ray tracing') + ': <b>n₁ sinθ₁ = n₂ sinθ₂</b> ' + T('at every surface') + ' &nbsp;·&nbsp; R ' + T('from Fresnel') + ' &nbsp;·&nbsp; n(λ) ' + T('from Sellmeier'));
      setStats(T('ray brightness ∝ power; partial reflections') + (S.partial ? ' ' + T('on') : ' ' + T('off')));
      rows.push(['n(' + (S.white ? '587.6' : S.lam) + ' nm)', n0.toFixed(4)]);
      rows.push(['n_F − n_C', (nGlass(486.1) - nGlass(656.3)).toFixed(4)]);
      rows.push([T('Abbe number') + ' ν_d', ((nGlass(587.6) - 1) / (nGlass(486.1) - nGlass(656.3))).toFixed(1)]);
      if (S.scene === 'prism') {
        var A = S.prA * DEG, dmin = 2 * Math.asin(nGlass(545) * Math.sin(A / 2)) - A;
        var spr = (prismDeviation(S.prIn * DEG, nGlass(430), A) - prismDeviation(S.prIn * DEG, nGlass(660), A)) / DEG;   /* NaN: totally reflected at the second face */
        rows.push(['δ_min (545 nm)', isFinite(dmin) ? fmt(dmin / DEG) + '°' : '—', true]);
        rows.push([T('spread 430–660 nm'), isFinite(spr) ? fmt(spr) + '°' : '—']);
      }
      if (S.scene === 'lens') {
        var xp = axisCrossing(0.02, S.white ? 587.6 : S.lam), xm = axisCrossing(lensObj(S.lR1, S.lR2, S.lD, S.lAp, nGlass).edge * 0.95, S.white ? 587.6 : S.lam);
        rows.push([T('paraxial focus'), fmt(xp) + ' cm', true]); rows.push([T('marginal focus'), fmt(xm) + ' cm']); rows.push([T('longitudinal aberration'), fmt(xp - xm) + ' cm']);
      }
      if (S.scene === 'fiber') { var na = Math.sqrt(Math.max(0, S.fbN1 * S.fbN1 - S.fbN2 * S.fbN2)); rows.push(['NA', na.toFixed(3), true]); rows.push(['θ_c ' + T('core/cladding'), fmt(Math.asin(Math.min(1, S.fbN2 / S.fbN1)) / DEG) + '°']); }
      html = OV.roGrid(rows);
      ex = S.scene === 'lens' ? (S.white ? T('<b>Chromatic aberration.</b> Glass has a larger n for blue than for red (normal dispersion), so blue focuses closer. An <b>achromat</b> cements a crown lens to a weaker flint lens of opposite power: their dispersions cancel for two colours while some net power remains.') : T('<b>Spherical aberration.</b> The paraxial formula 1/f = (n−1)(1/R₁ − 1/R₂) only holds near the axis. Real spherical surfaces bend marginal rays too much; the graph shows the axis crossing moving toward the lens with the ray height (≈ h²). Stopping down (smaller aperture) helps, as does sharing the bending between both surfaces.'))
        : S.scene === 'prism' ? T('<b>Dispersion by a prism.</b> The deviation δ depends on n(λ); violet is deviated most. At <b>minimum deviation</b> the ray passes symmetrically and n = sin((δ_min + A)/2) / sin(A/2): the classic way to measure n.')
        : S.scene === 'slab' ? T('<b>Plane-parallel plate.</b> Entering and leaving bend by equal and opposite amounts, so the ray only shifts sideways by d·sin(θ−θ′)/cosθ′. The faint rays are the Fresnel partial reflections, about 4 % per surface.')
        : T('<b>Optical fibre.</b> Inside the core, rays hit the cladding at grazing angles beyond θ_c and are totally reflected without loss. Only rays inside the acceptance cone (NA) stay guided; steeper ones refract into the cladding and are lost.');
    } else {
      var nw = O.nWater(589), bm = Math.sqrt((4 - nw * nw) / 3);
      setFormula(T('Rainbow') + ': ' + T('deflection') + ' <b>D = 2(i − r) + k(π − 2r)</b> &nbsp;·&nbsp; ' + T('minimum at') + ' cos²i = (n² − 1)/(k² + 2k)');
      setStats(T('rays pile up where the deflection is stationary (dD/db = 0): that is the bow'));
      html = OV.roGrid([
        [T('primary bow') + ' (589 nm)', fmt(rbTheta(bm, nw, 1) / DEG) + '°', true],
        [T('red / violet'), fmt(rbTheta(Math.sqrt((4 - Math.pow(O.nWater(690), 2)) / 3), O.nWater(690), 1) / DEG) + '° / ' + fmt(rbTheta(Math.sqrt((4 - Math.pow(O.nWater(410), 2)) / 3), O.nWater(410), 1) / DEG) + '°'],
        [T('secondary bow'), fmt(rbTheta(Math.sqrt((9 - nw * nw) / 8), nw, 2) / DEG) + '°'],
        [T('your ray') + ' b/R = ' + fmt(S.rbB), 'θ = ' + fmt(rbTheta(S.rbB, nw, S.rbOrder) / DEG) + '°']
      ]);
      ex = T('<b>Why a bow?</b> Rays entering the drop at different heights leave at different angles, but around b/R ≈ 0.86 the angle is <b>stationary</b>: many rays leave at almost the same angle, about 42° from the antisolar point. That concentration is the bright bow, and since n depends on λ, each colour has its own angle (red outside). Two internal reflections give the fainter secondary bow at ~51° with reversed colours; no single-reflection light reaches the angles in between: <b>Alexander\'s dark band</b>.');
    }
    if (ctl.ryReadout) ctl.ryReadout.innerHTML = html + (ex ? '<div class="explain">' + ex + '</div>' : '');
  }
  function explainLens(lens, imgs, cd) {
    var last = imgs[imgs.length - 1];
    if (S.obj.inf) {
      if (lens.length > 1 && cd.afocal) return T('<b>Afocal telescope.</b> The eyepiece\'s front focus coincides with the objective\'s back focus. Parallel light from a distant object leaves parallel again, but tilted: the angle (and with it the apparent size) is multiplied by Γ = −f₁/f₂. Kepler (two converging lenses) inverts, Galilei (diverging eyepiece) does not.');
      return T('<b>Object at infinity.</b> Parallel rays meet in the focal plane: the field angle fixes WHERE in that plane. This is how a camera or the eye images distant scenes.');
    }
    if (lens.length > 1) return T('<b>Lens system.</b> The image of each lens is the object of the next; a real intermediate image (grey) is just light passing through a focus. The whole system acts as one lens with focal length f measured from the principal planes H, H\' (violet). The system matrix M multiplies the single-lens matrices: its C-element is −1/f.');
    var L = lens[0], g = L.x - S.obj.x;
    if (L.f < 0) return T('<b>Diverging lens.</b> Rays leave as if they came from the virtual image on the object side; it is always upright and reduced. Spectacles for short-sighted eyes use this.');
    if (g < L.f) return T('<b>Inside the focal length.</b> The lens cannot make the rays converge; they diverge more slowly. Your eye extends them backwards (dashed) to a virtual, upright, magnified image. Magnifying glass: angular magnification ≈ 25 cm / f.');
    if (Math.abs(g - 2 * L.f) < 0.05 * L.f) return T('<b>g = 2f</b>: the image is real, inverted and exactly the same size (m = −1) at b = 2f. Objects further out shrink, closer ones grow.');
    if (g < 2 * L.f) return T('<b>Between f and 2f.</b> Real, inverted, magnified image beyond 2f: projector and microscope objective. As g → f the image runs off to infinity.');
    return T('<b>Real image.</b> The three principal rays: (1) parallel → through F\', (2) through the centre undeviated, (3) through F → parallel. All meet in one point: the image of the arrow tip. Every other ray from the tip meets there too.');
  }

  /* ---- pointer -------------------------------------------------------------- */
  var drag = null;
  var pointer = {
    down: function (x, y) {
      if (!LAY) return false;
      if (S.view === 'lenses' && BENCH) {
        var m = BENCH.map, i;
        if (!S.obj.inf && Math.hypot(x - m.X(S.obj.x), y - m.Y(S.obj.h)) < 16) { drag = { kind: 'tip' }; return true; }
        if (S.screen.on && Math.abs(x - m.X(S.screen.x)) < 10) { drag = { kind: 'screen' }; return true; }
        for (i = 0; i < S.lenses.length; i++) if (Math.abs(x - m.X(S.lenses[i].x)) < 14) { drag = { kind: 'lens', lens: S.lenses[i] }; return true; }
        if (!S.obj.inf && Math.abs(x - m.X(S.obj.x)) < 12) { drag = { kind: 'tip' }; return true; }
        drag = { kind: 'pan', x0: x, cx0: S.cx }; return true;
      }
      if (S.view === 'mirror' && MIR) { drag = { kind: 'mobj' }; pointer.move(x, y); return true; }
      if (S.view === 'rainbow') { drag = { kind: 'rb' }; pointer.move(x, y); return true; }
      if (S.view === 'trace' && S.scene === 'prism') { drag = { kind: 'prism', y0: y, v0: S.prIn }; return true; }
      return false;
    },
    move: function (x, y) {
      if (!drag) return;
      if (S.view === 'lenses' && BENCH) {
        var m = BENCH.map;
        if (drag.kind === 'tip') { S.obj.x = Math.min(S.lenses.length ? sortedLenses()[0].x - 0.2 : 0, Math.round(m.iX(x) * 10) / 10); S.obj.h = Math.round(m.iY(y) * 10) / 10; }
        else if (drag.kind === 'lens') { drag.lens.x = Math.round(m.iX(x) * 10) / 10; objLeft(); syncLensCtl(); }
        else if (drag.kind === 'screen') S.screen.x = Math.round(m.iX(x) * 10) / 10;
        else if (drag.kind === 'pan') S.cx = drag.cx0 - (x - drag.x0) / m.s;
      } else if (S.view === 'mirror') {
        var mm = MIR.map; S.mObjX = Math.min(-1, Math.round(mm.iX(x) * 10) / 10); S.mObjH = Math.round(mm.iY(y) * 10) / 10;
      } else if (S.view === 'rainbow') {
        var sc = LAY.sc, R = Math.min(sc.h * 0.36, sc.w * 0.22), cy = sc.y + sc.h * 0.5;
        S.rbB = Math.max(0.01, Math.min(0.99, (cy - y) / R)); if (ctl.ryB) syncSlider(ctl.ryB, Math.round(S.rbB * 1000) / 1000);
      } else if (drag.kind === 'prism') {
        S.prIn = Math.max(0, Math.min(89, drag.v0 + (drag.y0 - y) * 0.25)); if (ctl.ryPrIn) syncSlider(ctl.ryPrIn, Math.round(S.prIn * 10) / 10);
      }
      render();
    },
    up: function () { drag = null; },
    hover: function (x, y) {
      if (S.view === 'lenses' && BENCH) {
        var m = BENCH.map, i;
        if (!S.obj.inf && Math.hypot(x - m.X(S.obj.x), y - m.Y(S.obj.h)) < 16) return 'move';
        for (i = 0; i < S.lenses.length; i++) if (Math.abs(x - m.X(S.lenses[i].x)) < 14) return 'ew-resize';
        if (S.screen.on && Math.abs(x - m.X(S.screen.x)) < 10) return 'ew-resize';
        return 'grab';
      }
      return S.view === 'trace' && S.scene !== 'prism' ? 'default' : 'crosshair';
    },
    wheel: function (x, y, dy) {
      if (S.view !== 'lenses') return;
      S.span = Math.max(10, Math.min(400, S.span * (dy > 0 ? 1.1 : 1 / 1.1))); render();
    }
  };

  /* ---- panel ---------------------------------------------------------------- */
  var lensBox = null, lensCtls = [];
  function buildPanel() {
    var panel = mk('div', { 'class': 'panel-body' });
    panel.appendChild(mk('div', { 'class': 'note', html: T('Geometric optics: light as rays. Build imaging systems from thin lenses, look at a mirror\'s caustic, trace rays exactly through real glass (aberrations, prism, fibre) or find the rainbow angle.') }));
    ctl.ryView = OV.seg([{ v: 'lenses', label: 'Lenses' }, { v: 'mirror', label: 'Mirror' }, { v: 'trace', label: 'Exact' }, { v: 'rainbow', label: 'Rainbow' }], S.view, function (v) { S.view = v; syncVisibility(); render(); if (VF.UI.refreshHud) VF.UI.refreshHud(); });
    panel.appendChild(field('View', ctl.ryView));

    /* --- lenses --- */
    var bLens = mk('div'); ctl.ryBoxLens = bLens;
    bLens.appendChild(sectionTitle('Presets'));
    var pb = mk('div', { 'class': 'presets' });
    LENS_PRESETS.forEach(function (p) { pb.appendChild(button(p.name, 'preset', function () { applyLensPreset(p); })); });
    bLens.appendChild(pb);
    ctl.ryDescL = mk('div', { 'class': 'preset-desc' }); bLens.appendChild(ctl.ryDescL);
    bLens.appendChild(sectionTitle('Lenses'));
    lensBox = mk('div'); bLens.appendChild(lensBox);
    bLens.appendChild(button('+ Add lens', 'wide', function () { if (S.lenses.length < 3) { var xs = sortedLenses(); S.lenses.push({ x: xs[xs.length - 1].x + 15, f: 10 }); rebuildLensCtls(); render(); } }));
    bLens.appendChild(sectionTitle('Object'));
    bLens.appendChild(field('', checkbox('object at infinity (parallel light)', S.obj.inf, function (v) { S.obj.inf = v; render(); })));
    ctl.ryAng = sliderCtl(-15, 15, 0.5, S.obj.ang, function (v) { S.obj.ang = v; render(); });
    bLens.appendChild(field('field angle (°), for ∞', ctl.ryAng.node));
    ctl.ryMode = select([{ v: 'principal', label: 'principal rays (1, 2, 3)' }, { v: 'fan', label: 'ray fan through the aperture' }], S.rayMode, function (v) { S.rayMode = v; render(); });
    bLens.appendChild(field('Rays drawn', ctl.ryMode));
    bLens.appendChild(field('', checkbox('screen (drag it)', S.screen.on, function (v) { S.screen.on = v; render(); })));
    bLens.appendChild(field('', checkbox('focal points F, F\'', S.showF, function (v) { S.showF = v; render(); })));
    bLens.appendChild(field('', checkbox('b(g) graph (single lens)', S.showGraph, function (v) { S.showGraph = v; render(); })));
    panel.appendChild(bLens);

    /* --- mirror --- */
    var bMir = mk('div'); ctl.ryBoxMir = bMir;
    bMir.appendChild(sectionTitle('Mirror'));
    ctl.ryMR = sliderCtl(-60, 60, 1, -S.mR, function (v) { if (Math.abs(v) < 4) v = v < 0 ? -4 : 4; S.mR = -v; render(); return v; });
    bMir.appendChild(field('radius R (cm), > 0 concave', ctl.ryMR.node));
    bMir.appendChild(field('', checkbox('exact parallel beam (caustic)', S.mExact, function (v) { S.mExact = v; render(); if (VF.UI.refreshHud) VF.UI.refreshHud(); })));
    bMir.appendChild(field('', checkbox('parabolic instead of spherical', S.mParab, function (v) { S.mParab = v; render(); })));
    bMir.appendChild(mk('div', { 'class': 'muted small', text: T('Drag in the picture to move the object.') }));
    panel.appendChild(bMir);

    /* --- exact --- */
    var bTr = mk('div'); ctl.ryBoxTr = bTr;
    bTr.appendChild(sectionTitle('Presets'));
    var pt = mk('div', { 'class': 'presets' });
    TRACE_PRESETS.forEach(function (p) { pt.appendChild(button(p.name, 'preset', function () { applyTracePreset(p); })); });
    bTr.appendChild(pt);
    ctl.ryDescT = mk('div', { 'class': 'preset-desc' }); bTr.appendChild(ctl.ryDescT);
    bTr.appendChild(sectionTitle('Glass & light'));
    ctl.ryGlass = select(Object.keys(GLASS).map(function (k) { return { v: k, label: GLASS[k].label }; }), S.glass, function (v) { S.glass = v; render(); });
    bTr.appendChild(field('Material', ctl.ryGlass));
    ctl.ryWhite = checkbox('white light (8 wavelengths)', S.white, function (v) { S.white = v; render(); });
    bTr.appendChild(field('', ctl.ryWhite));
    ctl.ryLam = sliderCtl(400, 700, 1, S.lam, function (v) { S.lam = v; render(); });
    bTr.appendChild(field('wavelength λ (nm)', ctl.ryLam.node));
    ctl.ryBoost = sliderCtl(1, 6, 0.1, S.boost, function (v) { S.boost = v; render(); });
    bTr.appendChild(field('dispersion × (exaggerate)', ctl.ryBoost.node, '1 = real glass'));
    ctl.ryPartial = checkbox('partial reflections (Fresnel)', S.partial, function (v) { S.partial = v; render(); });
    bTr.appendChild(field('', ctl.ryPartial));
    ctl.ryLensBox = mk('div');
    ctl.ryR1 = sliderCtl(-40, 40, 0.5, S.lR1, function (v) { S.lR1 = Math.abs(v) < 4.6 ? (v < 0 ? -4.6 : 4.6) : v; render(); return S.lR1; });
    ctl.ryR2 = sliderCtl(-40, 40, 0.5, S.lR2, function (v) { S.lR2 = Math.abs(v) < 4.6 ? (v < 0 ? -4.6 : 4.6) : v; render(); return S.lR2; });
    ctl.ryAp = sliderCtl(1, 4.5, 0.1, S.beamH, function (v) { S.beamH = v; render(); });
    ctl.ryLensBox.appendChild(field('R₁ front surface (cm)', ctl.ryR1.node, '±40 ≈ flat'));
    ctl.ryLensBox.appendChild(field('R₂ back surface (cm)', ctl.ryR2.node));
    ctl.ryLensBox.appendChild(field('beam half-height (aperture)', ctl.ryAp.node));
    bTr.appendChild(ctl.ryLensBox);
    ctl.ryPrBox = mk('div');
    ctl.ryPrA = sliderCtl(20, 75, 1, S.prA, function (v) { S.prA = v; render(); });
    ctl.ryPrIn = sliderCtl(0, 89, 0.1, S.prIn, function (v) { S.prIn = v; render(); });
    ctl.ryPrBox.appendChild(field('apex angle A (°)', ctl.ryPrA.node));
    ctl.ryPrBox.appendChild(field('angle of incidence (°)', ctl.ryPrIn.node, 'or drag vertically'));
    bTr.appendChild(ctl.ryPrBox);
    ctl.rySlBox = mk('div');
    ctl.rySlA = sliderCtl(0, 80, 1, S.beamAng, function (v) { S.beamAng = v; render(); });
    ctl.rySlBox.appendChild(field('angle of incidence (°)', ctl.rySlA.node));
    bTr.appendChild(ctl.rySlBox);
    ctl.ryFbBox = mk('div');
    ctl.ryFbN1 = sliderCtl(1.3, 2, 0.01, S.fbN1, function (v) { S.fbN1 = v; render(); });
    ctl.ryFbN2 = sliderCtl(1, 1.9, 0.01, S.fbN2, function (v) { S.fbN2 = v; render(); });
    ctl.ryFbA = sliderCtl(0, 60, 0.5, S.fbAng, function (v) { S.fbAng = v; render(); });
    ctl.ryFbBox.appendChild(field('n₁ core', ctl.ryFbN1.node)); ctl.ryFbBox.appendChild(field('n₂ cladding', ctl.ryFbN2.node));
    ctl.ryFbBox.appendChild(field('half-angle of the light cone (°)', ctl.ryFbA.node));
    bTr.appendChild(ctl.ryFbBox);
    panel.appendChild(bTr);

    /* --- rainbow --- */
    var bRb = mk('div'); ctl.ryBoxRb = bRb;
    bRb.appendChild(sectionTitle('Raindrop'));
    ctl.ryOrd = OV.seg([{ v: 1, label: 'primary (1 refl.)' }, { v: 2, label: 'secondary (2 refl.)' }], S.rbOrder, function (v) { S.rbOrder = v; render(); });
    bRb.appendChild(field('Bow', ctl.ryOrd));
    ctl.ryB = sliderCtl(0.01, 0.99, 0.001, S.rbB, function (v) { S.rbB = v; render(); });
    bRb.appendChild(field('impact parameter b/R of the bright ray', ctl.ryB.node, 'or drag'));
    bRb.appendChild(field('', checkbox('white light', S.rbWhite, function (v) { S.rbWhite = v; render(); })));
    panel.appendChild(bRb);

    panel.appendChild(sectionTitle('Numbers'));
    ctl.ryReadout = mk('div', { 'class': 'readout' });
    panel.appendChild(ctl.ryReadout);
    rebuildLensCtls(); syncVisibility();
    return panel;
  }
  function rebuildLensCtls() {
    if (!lensBox) return;
    lensBox.innerHTML = ''; lensCtls = [];
    S.lenses.forEach(function (L, i) {
      var row = mk('div', { 'class': 'part-row' });
      var fS = sliderCtl(-40, 40, 0.5, L.f, function (v) { if (Math.abs(v) < 1) v = v < 0 ? -1 : 1; L.f = v; render(); return v; });
      var xS = sliderCtl(-60, 60, 0.5, L.x, function (v) { L.x = v; objLeft(); render(); });
      row.appendChild(field(T('Lens') + ' ' + (i + 1) + ': f (cm)', fS.node, '< 0 diverging'));
      row.appendChild(field('position x (cm)', xS.node));
      if (S.lenses.length > 1) row.appendChild(button('remove', '', function () { S.lenses.splice(i, 1); rebuildLensCtls(); render(); }));
      lensBox.appendChild(row); lensCtls.push({ f: fS, x: xS });
    });
  }
  /* a lens moved past the object pushes it along: the object stays in front of the first lens (as when dragging its tip) */
  function objLeft() { S.obj.x = Math.min(S.obj.x, sortedLenses()[0].x - 0.2); }
  function syncLensCtl() { S.lenses.forEach(function (L, i) { if (lensCtls[i]) { syncSlider(lensCtls[i].f, L.f); syncSlider(lensCtls[i].x, L.x); } }); }
  function syncVisibility() {
    if (!ctl.ryBoxLens) return;
    ctl.ryBoxLens.style.display = S.view === 'lenses' ? '' : 'none';
    ctl.ryBoxMir.style.display = S.view === 'mirror' ? '' : 'none';
    ctl.ryBoxTr.style.display = S.view === 'trace' ? '' : 'none';
    ctl.ryBoxRb.style.display = S.view === 'rainbow' ? '' : 'none';
    ctl.ryLensBox.style.display = S.scene === 'lens' ? '' : 'none';
    ctl.ryPrBox.style.display = S.scene === 'prism' ? '' : 'none';
    ctl.rySlBox.style.display = S.scene === 'slab' ? '' : 'none';
    ctl.ryFbBox.style.display = S.scene === 'fiber' ? '' : 'none';
    ctl.ryView.setVal(S.view);
    if (VF.UI && VF.UI.refreshHud && state.mode === 'rays') VF.UI.refreshHud();
  }
  function applyLensPreset(p) {
    S.lenses = p.lenses.map(function (l) { return { x: l[0], f: l[1] }; });
    if (p.obj) { S.obj.x = p.obj[0]; S.obj.h = p.obj[1]; S.obj.inf = false; }
    if (p.inf != null) { S.obj.inf = true; S.obj.ang = p.inf; syncSlider(ctl.ryAng, p.inf); }
    S.span = p.span; S.cx = p.cx;
    S.screen.on = p.screen != null; if (p.screen != null) S.screen.x = p.screen;
    S.rayMode = p.lenses.length > 1 ? 'fan' : 'principal'; ctl.ryMode.value = S.rayMode;
    ctl.ryDescL.innerHTML = '<b>' + T(p.name) + '</b>: ' + T(p.desc);
    rebuildLensCtls();
    /* rebuild the checkboxes' state: rebuilding the panel is overkill, sync the two that presets change */
    var cbs = ctl.ryBoxLens.querySelectorAll('input[type=checkbox]'); if (cbs[0]) cbs[0].checked = S.obj.inf; if (cbs[1]) cbs[1].checked = S.screen.on;
    render();
  }
  function applyTracePreset(p) {
    ['scene', 'partial', 'white', 'boost', 'glass', 'lR1', 'lR2', 'lD', 'lAp', 'beamH', 'beamAng', 'prA', 'prIn', 'fbN1', 'fbN2', 'fbAng'].forEach(function (k) { if (p[k] != null) S[k] = p[k]; });
    if (p.boost == null) S.boost = 1;
    if (p.glass == null && p.scene === 'lens') S.glass = 'BK7';
    ctl.ryGlass.value = S.glass; ctl.ryWhite.querySelector('input').checked = S.white; ctl.ryPartial.querySelector('input').checked = S.partial;
    syncSlider(ctl.ryBoost, S.boost); syncSlider(ctl.ryR1, Math.max(-40, Math.min(40, S.lR1))); syncSlider(ctl.ryR2, Math.max(-40, Math.min(40, S.lR2))); syncSlider(ctl.ryAp, S.beamH);
    syncSlider(ctl.ryPrA, S.prA); syncSlider(ctl.ryPrIn, S.prIn); syncSlider(ctl.rySlA, S.beamAng);
    syncSlider(ctl.ryFbN1, S.fbN1); syncSlider(ctl.ryFbN2, S.fbN2); syncSlider(ctl.ryFbA, S.fbAng);
    ctl.ryDescT.innerHTML = '<b>' + T(p.name) + '</b>: ' + T(p.desc);
    syncVisibility(); render();
  }

  K.lab({
    key: 'rays', label: 'Rays', flat: true, canvas: true,
    hud: function () {
      if (S.view === 'lenses') return 'drag&nbsp;·&nbsp;object, lenses, screen&nbsp;&nbsp;|&nbsp;&nbsp;wheel&nbsp;·&nbsp;zoom&nbsp;&nbsp;|&nbsp;&nbsp;drag empty space&nbsp;·&nbsp;pan';
      if (S.view === 'mirror') return S.mExact ? 'exact reflection of a parallel beam' : 'drag&nbsp;·&nbsp;move the object';
      if (S.view === 'rainbow') return 'drag&nbsp;·&nbsp;choose the bright ray';
      return S.scene === 'prism' ? 'drag up / down&nbsp;·&nbsp;angle of incidence' : 'presets and sliders on the left';
    },
    panel: buildPanel,
    refresh: function () { syncVisibility(); },
    enter: function () { OV.setPointer(pointer); OV.setRender(render); render(); },
    resetView: function () { S.span = 80; S.cx = 0; render(); }
  });

  /* ---- self-tests -------------------------------------------------------------- */
  VF.extraTests = VF.extraTests || [];
  VF.extraTests.push(function (ok, approx) {
    /* thin lens: g = 30, f = 10 → b = 15, m = −0.5 */
    var keep = { l: S.lenses, o: S.obj };          /* the very objects: the panel's controls are bound to them */
    S.lenses = [{ x: 0, f: 10 }]; S.obj = { x: -30, h: 2, inf: false, ang: 0 };
    var im = images(sortedLenses())[0];
    ok('Rays: thin lens g = 30, f = 10 → b = 15, m = −½', approx(im.b, 15, 1e-9) && approx(im.m, -0.5, 1e-9));
    /* two lenses: system focal length 1/f = 1/f1 + 1/f2 − d/(f1 f2) */
    var M = systemMatrix([{ x: 0, f: 12 }, { x: 10, f: 18 }]), cd = O.cardinal(M);
    ok('Rays: two-lens system focal length', approx(cd.f, 1 / (1 / 12 + 1 / 18 - 10 / (12 * 18)), 1e-9));
    /* Kepler telescope is afocal with Γ = −f1/f2 */
    var Mk = systemMatrix([{ x: 0, f: 20 }, { x: 25, f: 5 }]);
    ok('Rays: Kepler telescope afocal, Γ = −4', approx(Mk[1][0], 0, 1e-12) && approx(Mk[1][1], -4, 1e-12));
    /* object at infinity: the image lies in the focal plane; an afocal pair sends it back to infinity */
    S.obj = { x: -30, h: 2, inf: true, ang: 5 };
    var imInf = images(sortedLenses())[0];
    ok('Rays: object at infinity → b = f, y′ = f·tan(field angle)', approx(imInf.b, 10, 1e-9) && approx(imInf.h, 10 * Math.tan(5 * DEG), 1e-9));
    S.lenses = [{ x: -12, f: 20 }, { x: 13, f: 5 }];
    var imK = images(sortedLenses());
    ok('Rays: Kepler telescope images infinity to b₁ = f₁, then to infinity', approx(imK[0].b, 20, 1e-9) && imK[1].inf === true);
    S.lenses = keep.l; S.obj = keep.o;
    /* exact tracer: a paraxial ray through a thin-ish BK7 lens focuses at the lensmaker f */
    var save = { R1: S.lR1, R2: S.lR2, D: S.lD, Ap: S.lAp, glass: S.glass, boost: S.boost };
    S.lR1 = 50; S.lR2 = -50; S.lD = 0.2; S.lAp = 4; S.glass = 'BK7'; S.boost = 1;
    var n = O.nBK7(550), fl = 1 / ((n - 1) * (2 / 50)), xc = axisCrossing(0.01, 550);
    ok('Rays: exact trace reproduces the lensmaker focal length', approx(xc, fl, 0.15));
    S.lR1 = save.R1; S.lR2 = save.R2; S.lD = save.D; S.lAp = save.Ap; S.glass = save.glass; S.boost = save.boost;
    /* prism minimum deviation formula vs numeric minimum */
    var A = 60 * DEG, n2 = 1.5, best = 1e9, k;
    for (k = 0; k <= 9000; k++) { var dv = prismDeviation(k / 100 * DEG, n2, A); if (isFinite(dv) && dv < best) best = dv; }
    ok('Rays: prism minimum deviation 2asin(n sin(A/2)) − A', approx(best, 2 * Math.asin(n2 * Math.sin(A / 2)) - A, 1e-6));
    /* rainbow: primary bow at ≈ 42° for n = 1.333 */
    var nw = 1.333, bmin = Math.sqrt((4 - nw * nw) / 3);
    ok('Rays: primary rainbow angle ≈ 42.1°', approx(rbTheta(bmin, nw, 1) / DEG, 42.1, 0.2));
    ok('Rays: water n_D = 1.333, n_F − n_C = 0.0060', approx(O.nWater(589.3), 1.333, 5e-4) && approx(O.nWater(486.1) - O.nWater(656.3), 0.006, 2e-4));
    /* a lens whose surfaces meet inside the nominal aperture ends at that edge */
    var Le = lensObj(5, -5, 3.5, 4.5, function () { return 1.5; });
    ok('Rays: strongly curved lens ends where its surfaces meet', approx(Le.edge, Math.sqrt(25 - 3.25 * 3.25), 1e-6) && lensObj(12, -12, 3.5, 4.5, function () { return 1.5; }).edge === 4.5);
  });

})(window.VF = window.VF || {});
