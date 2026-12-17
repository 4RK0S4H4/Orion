/* Larder: written against Orion 2.0.2, with the four old motion names (removed in 2.1.0: the upgrade renames them) */
const S4 = window.S4;
const show = (id, how) => document.getElementById('show-' + id).addEventListener('click', () => {
  const card = document.getElementById(id);
  card.hidden = false;
  how(card).then((done) => { card.dataset.shown = String(done); });
});
show('sort', (el) => S4.transition.follow(el, { open: true }));    // an old motion name: renamed
show('details', (el) => S4.transition.pop(el, { open: true }));    // an old motion name: renamed
show('notice', (el) => S4.transition.rise(el, { open: true }));    // an old motion name: renamed
show('hint', (el) => S4.transition.tip(el, { open: true }));       // an old motion name: renamed
const notes = { popover: 'S4.transition.popover is not an Orion name', text: 'transition.tip in a sentence' };   // look-alikes: never touched
window.larder = { notes, mine: { transition: { rise: () => 0 } } };
