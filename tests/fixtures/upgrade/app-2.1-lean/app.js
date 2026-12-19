/* Pantry: written against Orion 2.1.0. The view is drawn here, so the page's own markup names no ring or slider. */
import { week } from './draw.js';
const box = document.getElementById('week');
box.innerHTML = week({ done: 3, of: 5, portions: 4 });
window.S4.init(box);
