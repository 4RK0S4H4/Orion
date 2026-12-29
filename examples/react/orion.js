/* The three things a React app needs beside Orion's markup (decision 0151). Copy this file into your own app.
   Importing Orion touches nothing, so these files are safe where a server renders; everything below runs in effects. */
import { useEffect, useRef } from 'react';
import { S4 } from 'orion/core';
import 'orion/packs/data';
import 'orion/packs/charts';
import 'orion/icons/app';

/* 1. Start Orion once React has the page: in the component at the top, never while it renders. Until then the page is exactly what the
      server or React wrote, so nothing differs when React takes it over (hydration). */
export function useOrion() {
  useEffect(() => { S4.start(); }, []);
}

/* 2. Hear an event of Orion's: const ref = useS4('s4-change', (detail) => setSize(detail.value)). One listener for the element's life,
      and it always calls the newest handler. */
export function useS4(event, handler) {
  const ref = useRef(null), latest = useRef(handler);
  useEffect(() => { latest.current = handler; });
  useEffect(() => {
    const el = ref.current, hear = (e) => { if (e.target === el) latest.current(e.detail, e); };
    el.addEventListener(event, hear);
    return () => el.removeEventListener(event, hear);
  }, [event]);
  return ref;
}

/* 3. Something that Orion draws from data, or opens: useDraw((el) => S4.chart(el, data), [data]) runs after each change of data. */
export function useDraw(draw, deps) {
  const ref = useRef(null);
  useEffect(() => { draw(ref.current); }, deps);
  return ref;
}
export { S4 };
