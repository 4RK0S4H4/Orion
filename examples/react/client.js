/* in the page: drawn here, or taken over from the server's markup (/server) */
import { createElement as h, StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './app.js';

const box = document.getElementById('app'), page = h(StrictMode, null, h(App));
if (box.firstElementChild) hydrateRoot(box, page, { onRecoverableError: (e) => console.error('hydration: ' + e.message) });
else createRoot(box).render(page);
