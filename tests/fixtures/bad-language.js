/* Known-bad (decision 0150): a component script that writes its own words. Every line marked BAD holds a string a person sees, hears or hovers that is
   not asked for (or is asked for in a way that can't work); the lines marked fine must stay silent. scripts/check-language.mjs reads this file on every run and fails
   if a BAD line goes by, or a fine one is stopped. Never "fix" it. */
(function () {
  var S4 = window.S4, FORMATS = { lines: 'One per Line' };   /* BAD */
  var TONES = /* words */ { deep: 'Deep {name}', light: 'Light {name}' }, KEYS = { js: 'keep' };   /* fine */
  S4.register('bad', '.s4-bad', function (el) {
    var W = S4.util.words(el), b = document.createElement('button'), n = 3, name = 'x', ok = el.hidden;
    b.textContent = 'close';   /* BAD */
    b.textContent = W('Close');   /* fine */
    b.textContent = ok ? 'Copied' : W('Copy');   /* BAD */
    b.textContent = n + ' selected';   /* BAD */
    b.setAttribute('aria-label', 'dismiss');   /* BAD */
    b.setAttribute('aria-label', W(ok ? 'Pin Column' : 'Unpin Column'));   /* fine */
    b.words.to(b, 'aria-label', 'deep');   /* fine */
    b.setAttribute('aria-live', 'polite');   /* fine */
    b.title = 'more';   /* BAD */
    b.dataset.tooltip = 'more';   /* BAD */
    b.placeholder = name || 'search';   /* BAD */
    b.setCustomValidity('enter a number');   /* BAD */
    b.innerHTML = '<span class="s4-icon" data-icon="close"></span><span>of</span>';   /* BAD */
    b.innerHTML = '<button aria-label="remove" type="button"></button>';   /* BAD */
    b.innerHTML = '<button class="s4-button" aria-label="' + S4.util.esc(W('Remove')) + '"></button>';   /* fine */
    el.insertAdjacentHTML('beforeend', '<p>none</p>');   /* BAD */
    S4.util.say(name + ' moved');   /* BAD */
    var undo = '{name} moved';   /* BAD */
    b.innerHTML += '<i aria-label="' + S4.util.esc('changed') + '"></i>';   /* BAD */
    var place = n + ' of ' + name;   /* BAD */
    el.style.translate = n + 'px ' + n + 'px'; el.className += ' s4-moved';   /* fine */
    S4.util.say(W('{name} moved', { name: name }));   /* fine */
    S4.snackbar('saved');   /* BAD */
    S4.snackbar({ text: W('Saved'), action: 'Undo' });   /* BAD */
    el.append('or');   /* BAD */
    var later = 'Something went wrong';   /* BAD */
    return later && undo && place && W('{name} is {n} wide', { name: name });   /* BAD */
  });
  S4.register('counted', '.s4-counted', function (el) {
    var W = S4.util.words(el), t = S4.util.words(el);   /* BAD */
    el.textContent = W(['{n} Row', '{n} Rows', '{n} of Rows'], { n: 3 });   /* BAD */
    el.textContent = W(['{n} Row', '{n} Rows'], { count: 3 });   /* BAD */
    el.textContent = W(['{n} Row', '{n} Rows'], { n: 3 }) + W(TONES.deep, { name: W('Blue') });   /* fine */
    if (el.key === 'Escape' || el.matches('input, textarea')) console.warn('S4: this is for whoever builds the app');   /* fine */
    el.dataset.lang = KEYS.js + FORMATS.lines + t;   /* fine */
  });
})();
