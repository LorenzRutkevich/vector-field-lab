/* =============================================================================
 * i18n-optics.js: German strings for the Optics tab group (tab labels).
 * The labs merge their own strings and help sections via VF.OptView.i18n /
 * VF.OptView.addHelp (English source strings are the keys).
 * ========================================================================== */
(function (VF) {
  'use strict';
  if (!VF.I18n || !VF.I18n.extend) return;
  VF.I18n.extend({
    'Optics': 'Optik',
    'Refraction': 'Brechung',
    'Polarization': 'Polarisation',
    'Rays': 'Strahlenoptik',
    'Diffraction': 'Beugung',
    'Interference': 'Interferenz',
    'Fourier optics': 'Fourier-Optik',
    'Dispersion': 'Dispersion',
    'Light quanta': 'Lichtquanten',
    /* per-view HUD hints of the Rays lab */
    'exact reflection of a parallel beam': 'exakte Reflexion eines Parallelbündels',
    'drag&nbsp;·&nbsp;move the object': 'ziehen&nbsp;·&nbsp;Gegenstand verschieben',
    'drag&nbsp;·&nbsp;choose the bright ray': 'ziehen&nbsp;·&nbsp;hellen Strahl wählen',
    'drag up / down&nbsp;·&nbsp;angle of incidence': 'hoch / runter ziehen&nbsp;·&nbsp;Einfallswinkel',
    'presets and sliders on the left': 'Voreinstellungen und Regler links'
  });
})(window.VF = window.VF || {});
