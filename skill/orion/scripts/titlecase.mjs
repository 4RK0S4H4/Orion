/* Title Case in Orion (writing.md, decision 0120): the one list of small words and the one test, shared by the page checker
   (check.mjs) and the repo's own word check (scripts/check-words.mjs, which also proves SMALL matches writing.md word for word).
     SMALL           stay lowercase in the middle of a label: a, an, the; and, but, or, nor; the short prepositions
     PARTICLES       a small word that belongs to the verb before it is capitalised (Sign In, Set Up, Log Out, Catch Up)
     PARTICLE_VERBS  the verbs that take one
     UNITS           a unit right after a number keeps its own case (250 g, 1 kg)
     caseProblems(text, { lower, max })  the reasons a label is not Title Case ([] when it is). A label of one word, of more
                     than max words (9), or ending in . ? ! : … is a sentence or a question (sentence case) and is left alone.
                     A small word capitalised in the middle is always a problem; with lower, so is a lowercase word that is
                     not a small word (a label in sentence case; a name with a capital inside, iPhone, is a name). A capital
                     letter standing for a letter ("A to Z", "Plan A") is not the article. */
export const SMALL = Object.freeze('a an the and but or nor as at by for from in into of off on out over per to up via with vs'.split(' '));
export const PARTICLES = Object.freeze('in up out off on over by'.split(' '));
export const PARTICLE_VERBS = Object.freeze('sign log set check move back look pick turn opt zoom roll fill top follow hold plug start carry catch sort tune clear call come get go hand hang let give take put show cross drop fade phase print read round run shut speak stand switch wake walk warm work write cut break pull push sit slow speed sum add count'.split(' '));

/* the units people measure in, written as their standard has them (250 g, 1 kg, 12 px): after a number they are never capitalised (round 152) */
export const UNITS = Object.freeze('g kg mg t lb lbs oz m km cm mm mi ft yd l ml cl s ms min h hr hrs px pt em rem ch vw vh dp fps kb mb gb tb kbit mbit gbit bit b hz khz mhz ghz w kw kwh v mv a ma ah mah k c f bpm rpm db pp x'.split(' '));
const units = new Set(UNITS);
const small = new Set(SMALL), particles = new Set(PARTICLES), verbs = new Set(PARTICLE_VERBS);
export function caseProblems(text, { lower = false, max = 9 } = {}) {
  const words = String(text).trim().replace(/\s+/g, ' ').split(' ');
  if (words.length < 2 || words.length > max || /[.?!:…]$/.test(words.at(-1))) return [];
  const bare = words.map((w) => w.replace(/^[("“‘]+|[)"”’,;:]+$/g, ''));
  const letter = (i) => /^[A-Z]$/.test(bare[i] || '');
  const bad = [];
  bare.forEach((b, i) => {
    if (!b || /\d/.test(b)) return;
    const lw = b.toLowerCase(), prev = (bare[i - 1] || '').toLowerCase().replace(/[^a-z]/g, '');
    if (/^[a-z]+$/.test(b) && units.has(b) && /^[~≈+−-]?[\d.,/½¼¾]+$/.test(bare[i - 1] || '')) return;
    const asLetter = b === 'A' && ((bare[i + 1] === 'to' && letter(i + 2)) || (bare[i - 1] === 'to' && letter(i - 2)));   /* A to Z, Z to A */
    if (i > 0 && i < words.length - 1 && small.has(lw) && /^[A-Z][a-z]*$/.test(b) && !asLetter && !(particles.has(lw) && verbs.has(prev))) bad.push(`"${b}" stays lowercase in the middle of a label`);
    if (lower && i > 0 && !small.has(lw) && /^[a-z][a-z'’-]*$/.test(b)) bad.push(`"${b}" is not capitalised`);
  });
  return bad;
}
