// Los guiones se guardan en este navegador (localStorage). No hay servidor ni cuentas.
const KEY = 'ikmes.';

function read(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem(KEY + name)) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(name, value) {
  try {
    localStorage.setItem(KEY + name, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const store = {
  get scripts() { return read('scripts', []); },
  get folders() { return read('folders', []); },
  saveScripts: (list) => write('scripts', list),
  saveFolders: (list) => write('folders', list),
  get: read,
  set: write,
  /** Pide al navegador que no borre los datos cuando falte espacio. */
  persist: () => navigator.storage?.persist?.().catch(() => {}),
};

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const FONTS = [
  { id: 'sans', label: 'Estándar', weights: [400, 500, 600, 700] },
  { id: 'condensed', label: 'Condensada', weights: [400, 500, 600, 700] },
  { id: 'serif', label: 'Serif', weights: [400, 700] },
  { id: 'mono', label: 'Monoespaciada', weights: [400, 700] },
];
export const WEIGHTS = { 400: 'Normal', 500: 'Media', 600: 'Seminegrita', 700: 'Negrita' };

export function prompterSettings() {
  const saved = read('settings', {});
  const font = FONTS.find((f) => f.id === saved.font) ?? FONTS[0];
  const weight = saved.weight ?? 400;
  return {
    font: font.id,
    weight,
    // El grosor disponible más parecido al elegido
    shownWeight: font.weights.includes(weight) ? weight : weight >= 600 ? 700 : 400,
    mirror: Boolean(saved.mirror),
  };
}
