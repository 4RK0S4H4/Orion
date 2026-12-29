/* The four things a React app needs beside Orion's markup (decision 0151). Copy this file into your own app.
   Importing Orion touches nothing, so these files are safe where a server renders; everything below runs in effects. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { S4 } from 'orion/core';
import 'orion/packs/data';
import 'orion/packs/charts';
import 'orion/icons/app';

/* 1. Start Orion once React has the page: in the component at the top, never while it renders. Until then the page is exactly what the
      server or React wrote, so nothing differs when React takes it over (hydration). */
export function useOrion() {
  useEffect(() => { S4.start(); }, []);
}

/* 2. Hear an event of Orion's: const ref = useS4('s4-change', (detail) => setSize(detail.value)). One listener for as long as the element
      is there, also when it is drawn only sometimes, and it always calls the newest handler. */
export function useS4(event, handler) {
  const latest = useRef(handler), off = useRef(null);
  useEffect(() => { latest.current = handler; });
  return useCallback((el) => {
    off.current?.(); off.current = null;
    if (!el) return;
    const hear = (e) => { if (e.target === el) latest.current(e.detail, e); };
    el.addEventListener(event, hear); off.current = () => el.removeEventListener(event, hear);
  }, [event]);
}

/* 3. Something that Orion draws from data: useDraw((el) => S4.chart(el, data), [data]) runs when the element comes and after each change of data. */
export function useDraw(draw, deps) {
  const [el, ref] = useState(null);
  useEffect(() => { if (el) draw(el); }, [el, ...deps]);
  return ref;
}

/* 4. What stands inside <Suspense> (a lazy import, a part the server streams) is React's only after Orion has started: <section {...later}>
      on its outermost element. Orion leaves an element with data-s4-skip alone, and sets it up when the attribute goes, which is when React has it. */
export const later = { 'data-s4-skip': '', ref: (el) => { el?.removeAttribute('data-s4-skip'); } };
export { S4 };
