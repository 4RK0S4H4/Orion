/* Known-bad (decision 0098): the picker core.js had in 1.3.0's first build. `follow` is Orion's own spring, but the list of own
   springs did not name it, so S4.motion.spring('follow') read a Material-named token, found none and answered 0ms. scripts/check-springs.mjs
   --self-test runs this and expects it to fail. Never "fix" it. */
  var S4_SPRINGS = /-calm$|-lively$|^(ink|rise|settle|tip|reveal|bend)$/;
  var SPRING_TOKEN = function (name) { return S4_SPRINGS.test(name) ? '--s4-motion-spring-' + name : '--md-sys-motion-spring-' + name; };
