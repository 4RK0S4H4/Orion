/* Title Case in Orion (writing.md, decision 0120): the one list of small words and the one test, shared by the page checker
   (check.mjs) and the repo's own word check (scripts/check-words.mjs, which also proves SMALL matches writing.md word for word).
     SMALL           stay lowercase in the middle of a label: a, an, the; and, but, or, nor; the short prepositions
     PARTICLES       a small word that belongs to the verb before it is capitalised (Sign In, Set Up, Log Out, Catch Up)
     PARTICLE_VERBS  the verbs that take one
     UNITS           a unit right after a number keeps its own case (250 g, 1 kg)
     lang             Title Case is an English habit, and a label follows the case of its own
                     language (the nearest lang; none written is English). German keeps its nouns' capitals, so there only a small word
                     with a capital in the middle is a problem ("Konto Und Zahlung"). Every other language with capitals writes a label
                     as a sentence. A label whose every longer word has a capital is English Title Case when one of them is a plain word of
                     that language, which stands in no name ("Marquer Comme Payé", "Guardar Cambios"); without one it may be the name of a person, a
                     place or a product (Ana García, Buenos Aires, Microsoft Teams) and is left alone, as is every such label in a
                     language whose plain words are not listed here (PLAIN), and what the page marks translate="no". A script without capitals
                     (Arabic, Bengali, Japanese) has none to get wrong
     caseProblems(text, { lower, max, lang })  the reasons a label is not Title Case ([] when it is). A label of one word, of more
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
/* German words that are never a noun: in the middle of a label a capital on one is a habit from English (decision 0150) */
const SMALL_DE = new Set('der die das den dem des ein eine einen einem einer und oder aber als am an auf aus bei bis für im in ins mit nach nicht ohne über um unter vom von vor zu zum zur'.split(' '));
/* plain words of labels, small ones and the ones software uses most, that are in no name: a capital on one after the first word says the label was written
   the English way. No article and no de, of or and: names have those (Charles De Gaulle) */
const PLAIN = Object.fromEntries(Object.entries({
  fr: 'comme avec sans pour dans sur vers par tout tous toute toutes ce cette ces mon ma mes votre vos nouveau nouvelle nouveaux nouvelles autre autres fichier fichiers dossier dossiers facture factures compte comptes paiement paiements payé payée payés client clients message messages modification modifications paramètre paramètres option options filtre filtres ligne lignes colonne colonnes tableau rapport rapports mot passe adresse mail numéro nom prénom téléphone recherche résultat résultats page photo image lien suivant suivante précédent précédente plus moins maintenant détails liste brouillon connexion inscription commande commandes panier',
  es: 'como con sin para por sobre todo todos toda todas este esta estos estas mi mis tu su sus nuevo nueva nuevos nuevas otro otra otros otras archivo archivos carpeta carpetas factura facturas cuenta cuentas pago pagos pagado pagada pagados pagadas cliente clientes mensaje mensajes cambio cambios configuración ajustes opción opciones filtro filtros fila filas columna columnas tabla informe informes contraseña correo electrónico dirección número nombre apellido apellidos teléfono búsqueda resultado resultados página foto imagen enlace siguiente anterior más menos ahora tarde detalles lista borrador sesión pedido pedidos carrito',
  pt: 'como com sem para por sobre tudo todos todas este esta seu sua novo nova novos novas outro outra arquivo arquivos ficheiro ficheiros pasta pastas fatura faturas conta contas pagamento pagamentos pago paga cliente clientes mensagem mensagens alterações configurações opção opções filtro filtros linha linhas coluna colunas tabela relatório relatórios senha endereço número nome telefone pesquisa resultado resultados página foto imagem link seguinte anterior próximo próxima mais menos agora detalhes lista rascunho pedido pedidos carrinho',
  it: 'come con senza per su tutto tutti tutte questo questa tuo nuovo nuova nuovi nuove altro altra altri file cartella cartelle fattura fatture conto pagamento pagamenti pagato pagata cliente clienti messaggio messaggi modifica modifiche impostazioni opzione opzioni filtro filtri riga righe colonna colonne tabella rapporto rapporti password indirizzo numero nome cognome telefono ricerca risultato risultati pagina foto immagine link successivo precedente più meno adesso dettagli elenco bozza ordine ordini carrello'
}).map(([k, v]) => [k, new Set(v.split(' '))]));
const cased = (w) => w.toLowerCase() !== w.toUpperCase(), capital = (w) => /^\p{Lu}[\p{Ll}'’-]+$/u.test(w);   /* Payé, not PDF, iPhone or H2 */
const CASELESS = /^(ar|bn|ckb|fa|gu|he|hi|ja|ka|kn|ko|ml|mr|ne|pa|ps|sd|si|ta|te|th|ur|yi|yue|zh)\b/i;
function otherCase(words, lang) {
  if (CASELESS.test(lang)) return [];
  const bare = words.map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''));
  if (/^(de|lb)\b/i.test(lang)) return bare.slice(1, -1).filter((w) => capital(w) && SMALL_DE.has(w.toLowerCase())).map((w) => `"${w}" stays lowercase in the middle of a label`);
  const rest = bare.slice(1).filter((w) => cased(w) && w.length > 2 && !/\d/.test(w));   /* the first word has its capital in any case */
  const plain = PLAIN[lang.toLowerCase().split('-')[0]];
  return rest.length && rest.every(capital) && plain && rest.some((w) => plain.has(w.toLowerCase())) ? [`${rest.map((w) => `"${w}"`).join(', ')}: a label in this language is written as a sentence, only its first word and names have a capital`] : [];
}
const small = new Set(SMALL), particles = new Set(PARTICLES), verbs = new Set(PARTICLE_VERBS);
export function caseProblems(text, { lower = false, max = 9, lang = 'en' } = {}) {
  const words = String(text).trim().replace(/\s+/g, ' ').split(' ');
  if (words.length < 2 || words.length > max || /[.?!:…]$/.test(words.at(-1))) return [];
  if (lang && !/^en\b/i.test(lang)) return otherCase(words, lang);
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
