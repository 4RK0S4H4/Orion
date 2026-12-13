/* Reference-page pictures: a few token-colored SVG scenes to lay glass over (reference pages only; apps use real photos). */
window.exScene = function (v) {
  var sky = ['--md-sys-color-tertiary-container', '--md-sys-color-secondary-container', '--md-sys-color-primary-container'][v % 3];
  return '<svg viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="360" height="220" fill="var(' + sky + ')"/>' +
    '<circle cx="' + (80 + v * 90) + '" cy="56" r="24" fill="var(--md-sys-color-surface-bright)"/>' +
    '<path d="M0 150 L60 90 L110 130 L170 60 L240 140 L300 96 L360 130 V220 H0Z" fill="var(--s4-chart-' + (1 + v % 6) + ')"/>' +
    '<path d="M0 180 Q90 140 190 172 T360 160 V220 H0Z" fill="var(--s4-chart-' + (3 + v % 3) + ')"/></svg>';
};
