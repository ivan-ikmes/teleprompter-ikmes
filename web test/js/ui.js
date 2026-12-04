// Iconos (los mismos trazos que en Android) y piezas comunes de interfaz.
const PATHS = {
  add: 'M10.5,4h3v6.5H20v3h-6.5V20h-3v-6.5H4v-3h6.5z',
  back: 'M20,11H7.8l5.6,-5.6L12,4l-8,8 8,8 1.4,-1.4L7.8,13H20z',
  eye: 'M12,4.5C7,4.5 2.7,7.6 1,12c1.7,4.4 6,7.5 11,7.5s9.3,-3.1 11,-7.5c-1.7,-4.4 -6,-7.5 -11,-7.5zM12,17a5,5 0,1 1,0 -10a5,5 0,0 1,0 10zM12,9a3,3 0,1 0,0 6a3,3 0,0 0,0 -6z',
  folder: 'M10,4H4C2.9,4 2,4.9 2,6v12c0,1.1 0.9,2 2,2h16c1.1,0 2,-0.9 2,-2V8c0,-1.1 -0.9,-2 -2,-2h-8l-2,-2z',
  folderAdd: 'M20,6h-8l-2,-2H4C2.9,4 2,4.9 2,6v12c0,1.1 0.9,2 2,2h16c1.1,0 2,-0.9 2,-2V8c0,-1.1 -0.9,-2 -2,-2zM19,14h-3v3h-2v-3h-3v-2h3V9h2v3h3v2z',
  mic: 'M12,14a3,3 0,0 0,3 -3V5a3,3 0,0 0,-6 0v6a3,3 0,0 0,3 3z M17.3,11c0,3 -2.5,5.1 -5.3,5.1S6.7,14 6.7,11H5c0,3.4 2.7,6.2 6,6.7V21h2v-3.3c3.3,-0.5 6,-3.3 6,-6.7z',
  moon: 'M12,3a9,9 0,1 0,9 9c0,-0.5 0,-0.9 -0.1,-1.4a5.4,5.4 0,0 1,-9.5 -3.5c0,-1.4 0.5,-2.7 1.4,-3.7c-0.3,-0.3 -0.5,-0.4 -0.8,-0.4z',
  more: 'M12,7.5a2,2 0,1 0,0 -4a2,2 0,0 0,0 4z M12,14a2,2 0,1 0,0 -4a2,2 0,0 0,0 4z M12,20.5a2,2 0,1 0,0 -4a2,2 0,0 0,0 4z',
  pause: 'M6,5h4v14H6z M14,5h4v14h-4z',
  settings: 'M19.14,12.94c0.04,-0.3 0.06,-0.61 0.06,-0.94 0,-0.32 -0.02,-0.64 -0.07,-0.94l2.03,-1.58c0.18,-0.14 0.23,-0.41 0.12,-0.61l-1.92,-3.32c-0.12,-0.22 -0.37,-0.29 -0.59,-0.22l-2.39,0.96c-0.5,-0.38 -1.03,-0.7 -1.62,-0.94L14.4,2.81c-0.04,-0.24 -0.24,-0.41 -0.48,-0.41h-3.84c-0.24,0 -0.43,0.17 -0.47,0.41L9.25,5.35C8.66,5.59 8.12,5.92 7.63,6.29L5.24,5.33c-0.22,-0.08 -0.47,0 -0.59,0.22L2.74,8.87c-0.12,0.21 -0.08,0.47 0.12,0.61l2.03,1.58C4.84,11.36 4.8,11.69 4.8,12s0.02,0.64 0.07,0.94l-2.03,1.58c-0.18,0.14 -0.23,0.41 -0.12,0.61l1.92,3.32c0.12,0.22 0.37,0.29 0.59,0.22l2.39,-0.96c0.5,0.38 1.03,0.7 1.62,0.94l0.36,2.54c0.05,0.24 0.24,0.41 0.48,0.41h3.84c0.24,0 0.44,-0.17 0.47,-0.41l0.36,-2.54c0.59,-0.24 1.13,-0.56 1.62,-0.94l2.39,0.96c0.22,0.08 0.47,0 0.59,-0.22l1.92,-3.32c0.12,-0.22 0.07,-0.47 -0.12,-0.61L19.14,12.94zM12,15.6c-1.98,0 -3.6,-1.62 -3.6,-3.6s1.62,-3.6 3.6,-3.6 3.6,1.62 3.6,3.6 -1.62,3.6 -3.6,3.6z',
  sun: 'M12,7a5,5 0,1 0,0 10a5,5 0,1 0,0 -10z M11,1h2v4h-2z M11,19h2v4h-2z M1,11h4v2h-4z M19,11h4v2h-4z M3.5,4.9l1.4,-1.4l2.8,2.8l-1.4,1.4z M16.3,17.7l1.4,-1.4l2.8,2.8l-1.4,1.4z M3.5,19.1l2.8,-2.8l1.4,1.4l-2.8,2.8z M16.3,6.3l2.8,-2.8l1.4,1.4l-2.8,2.8z',
  top: 'M5,3h14v2H5z M12,7l-6,6h4v8h4v-8h4z',
};
const EYE_CLOSED = 'M2.5,9.5C5,13 8.3,14.8 12,14.8S19,13 21.5,9.5 M12,15v3.5 M7,13.8l-1.5,3 M17,13.8l1.5,3 M3.8,11.2L2,13.5 M20.2,11.2L22,13.5';

export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', name === 'eyeClosed' ? EYE_CLOSED : PATHS[name]);
  if (name === 'eyeClosed') {
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2');
  }
  svg.append(path);
  return svg;
}

/** Crea un elemento. El texto siempre entra como texto, nunca como HTML. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'class') node.className = value;
    else if (key in node && typeof value !== 'string') node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

export const button = (props, ...children) => el('button', { type: 'button', ...props }, ...children);

export function toast(message) {
  document.querySelector('.toast')?.remove();
  const node = el('div', { class: 'toast', role: 'status' }, message);
  document.body.append(node);
  setTimeout(() => node.remove(), 4500);
}

export const closeOverlays = () => document.querySelectorAll('.overlay').forEach((n) => n.remove());

/** Menú desplegable junto al botón que lo abre. */
export function menu(anchor, items) {
  closeOverlays();
  const box = el('div', { class: 'menu', role: 'menu' });
  const overlay = el('div', { class: 'overlay', onclick: (e) => e.target === overlay && overlay.remove() }, box);
  for (const [label, action] of items) {
    box.append(button({ role: 'menuitem', onclick: () => { overlay.remove(); action(); } }, label));
  }
  document.body.append(overlay);
  const rect = anchor.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = box;
  box.style.left = Math.max(8, Math.min(rect.right - width, innerWidth - width - 8)) + 'px';
  const below = rect.bottom + 4;
  box.style.top = (below + height <= innerHeight - 8 ? below : Math.max(8, rect.top - height - 4)) + 'px';
}

/** Diálogo modal. Cada acción es {label, run, primary}; run puede devolver false para no cerrar. */
export function dialog(title, body, actions) {
  closeOverlays();
  const row = el('div', { class: 'actions' });
  const overlay = el('div', { class: 'overlay dim', onclick: (e) => e.target === overlay && overlay.remove() },
    el('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      el('h2', {}, title), body, row));
  for (const action of actions) {
    row.append(button({
      class: 'text-btn',
      onclick: () => { if (action.run?.() !== false) overlay.remove(); },
    }, action.label));
  }
  document.body.append(overlay);
  return overlay;
}
