/* Charts (decision 0118). Shared by the page checker (check.mjs) and the checker proofs (tests/checker.mjs). Runs in Node
   with a Playwright page:

     const problems = await chartAudit(page);

   A chart is read by people who cannot see every color or hover every point, so:
   - every chart Orion draws (.s4-chart) has its numbers as a table: the chart's Table button, or the table a spark or a
     meter of the charts pack keeps for screen readers. data-no-table drops the table, so a chart with it fails unless it
     names, in data-no-table="#id", the table elsewhere on the page that holds the same numbers. (A spark of the data pack,
     with no data-chart, sits beside its own number and is left alone, decision 0051.)
   - a chart drawn by hand (an svg, not Orion's, with three marks or more and two numbers or more in its text, so an axis or
     values) that paints its marks in fixed colors (#hex, rgb(), hsl() or a color name, in an attribute or its style) fails:
     its colors do not follow the seed, are not proven 3:1 on the surface or apart for color-blind readers. Draw it with
     .s4-chart and data-chart. */
export async function chartAudit(page) {
  return page.evaluate(() => {
    const out = [];
    const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 2).map((c) => '.' + c).join('');
    const titleOf = (f) => (f.getAttribute('aria-label') || (f.querySelector('.s4-chart-title, figcaption') || {}).textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    for (const f of document.querySelectorAll('.s4-chart')) {
      if (!f.querySelector(':scope > .s4-chart-plot > svg')) continue;   /* not drawn: no script ran */
      if (f.getAttribute('data-type') === 'spark' && !f.hasAttribute('data-chart')) continue;
      if (f.querySelector('table')) continue;
      const ref = f.getAttribute('data-no-table'), elsewhere = ref && /^#[\w-]+$/.test(ref) && document.querySelector(ref);
      if (elsewhere && (elsewhere.matches('table') || elsewhere.querySelector('table'))) continue;
      out.push(`the chart "${titleOf(f)}" (${name(f)}) has no table with its numbers${f.hasAttribute('data-no-table') ? ' (data-no-table names no table on the page: give it data-no-table="#id" of the table that holds the same numbers, or drop it)' : ''}: every chart has a data table equivalent, for screen readers and anyone who prefers rows (decision 0118) (no table)`);
    }
    const NAMED = /^(black|white|red|green|blue|orange|yellow|purple|pink|gray|grey|teal|navy|maroon|olive|lime|aqua|fuchsia|silver|gold|brown|tomato|crimson|coral|salmon|indigo|violet|cyan|magenta|steelblue|seagreen|slategray|darkblue|darkgreen|darkred|lightblue|lightgreen|skyblue|royalblue|orchid|tan|khaki)$/i;
    const literal = (v) => !!v && !/var\(|currentcolor|none|transparent|inherit|url\(/i.test(v) && (/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|lab|lch|hwb)\(/i.test(v) || NAMED.test(v.trim()));
    for (const svg of document.querySelectorAll('svg')) {
      if (svg.closest('.s4-chart, .s4-icon, [data-s4-skip]') || svg.closest('svg') !== svg) continue;
      const r = svg.getBoundingClientRect(); if (r.width < 96 || r.height < 48) continue;
      const marks = [...svg.querySelectorAll('rect, path, circle, ellipse, polyline, polygon, line')];
      const nums = [...svg.querySelectorAll('text')].filter((t) => /\d/.test(t.textContent));
      if (marks.length < 3 || nums.length < 2) continue;   /* no numbers to read: a picture, not a chart */
      const colors = new Set();
      for (const m of marks) for (const k of ['fill', 'stroke']) for (const v of [m.getAttribute(k), m.style.getPropertyValue(k)]) if (literal(v)) colors.add(v.trim().toLowerCase());
      if (colors.size) out.push(`${name(svg)} is a chart drawn by hand (${marks.length} marks, ${nums.length} numbers) in fixed colors (${[...colors].slice(0, 4).join(', ')}): its series do not follow the seed and are not proven 3:1 on the surface or apart for color-blind readers; draw it with .s4-chart and data-chart (the charts pack), which also gives it a table and the keyboard (decision 0118) (hand-made chart)`);
    }
    return out;
  });
}
