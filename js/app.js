// Navegación y pantallas (port de MainActivity, LibraryScreen, EditorScreen y SettingsScreen).
import { store, newId, FONTS, WEIGHTS, prompterSettings } from './store.js';
import { importTypes, readFile } from './importer.js';
import { mountPrompter } from './prompter.js';
import { el, button, icon, menu, dialog, toast, closeOverlays } from './ui.js';

const VERSION = '1.4.2 · web';
const root = document.getElementById('app');

// ---------- Tema único para menú y teleprompter ----------
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => store.get('theme', null) ?? systemDark.matches;
function applyTheme() {
  document.documentElement.dataset.theme = isDark() ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = isDark() ? '#101010' : '#ffffff';
}
function toggleTheme() {
  store.set('theme', !isDark());
  applyTheme();
}
systemDark.addEventListener('change', applyTheme);

// ---------- Navegación (el botón "atrás" del teléfono funciona) ----------
let view = { name: 'library', folder: null };
let depth = 0;
let cleanup = null;
let leaveGuard = null;

function render() {
  cleanup?.();
  cleanup = null;
  leaveGuard = null;
  closeOverlays();
  if (view.name === 'prompt') {
    const script = store.scripts.find((s) => s.id === view.id);
    if (script) {
      cleanup = mountPrompter(root, script, { isDark, toggleTheme, close: () => history.back() });
      return;
    }
    view = { name: 'library', folder: null };
  }
  if (view.name === 'edit') renderEditor();
  else if (view.name === 'settings') renderSettings();
  else renderLibrary();
}

function go(next) {
  view = next;
  history.pushState({ view, depth: ++depth }, '');
  render();
}

/** Sustituye la pantalla actual (p. ej. al guardar desde el editor). */
function replace(next) {
  view = next;
  history.replaceState({ view, depth }, '');
  render();
}

addEventListener('popstate', (event) => {
  if (leaveGuard) {
    // Hay cambios sin guardar: se vuelve a poner la entrada y se pregunta
    history.pushState({ view, depth }, '');
    leaveGuard();
    return;
  }
  view = event.state?.view ?? { name: 'library', folder: null };
  depth = event.state?.depth ?? 0;
  render();
});

function back() {
  if (depth > 0) history.back();
  else replace({ name: 'library', folder: null });
}

// ---------- Datos ----------
function save(scripts, folders) {
  const ok = (!scripts || store.saveScripts(scripts)) && (!folders || store.saveFolders(folders));
  if (!ok) toast('No se pudo guardar: el navegador no tiene espacio o está en modo privado.');
  else store.persist();
  return ok;
}

// ---------- Menú principal ----------
function libraryBar({ title, subtitle, iconName, open, actions }) {
  const more = button({ class: 'more', 'aria-label': `Opciones de ${title}`, onclick: () => menu(more, actions) }, icon('more'));
  const main = button({ class: 'bar-open', onclick: open },
    iconName ? icon(iconName) : null,
    el('span', { class: 'bar-text' },
      el('span', { class: 'bar-title' }, title),
      subtitle ? el('span', { class: 'bar-sub' }, subtitle) : null));
  // Pulsación larga: abre las opciones
  main.addEventListener('contextmenu', (e) => { e.preventDefault(); menu(more, actions); });
  return el('div', { class: 'bar-item' }, main, more);
}

function folderDialog(folder) {
  const isNew = !folder;
  const input = el('input', { type: 'text', maxlength: '80', autocapitalize: 'sentences' });
  input.value = folder?.name ?? '';
  const accept = () => {
    const name = input.value.trim();
    if (!name) return false;
    const folders = store.folders;
    save(null, isNew ? [...folders, { id: newId(), name }]
      : folders.map((f) => (f.id === folder.id ? { ...f, name } : f)));
    render();
  };
  const overlay = dialog(isNew ? 'Nueva carpeta' : 'Renombrar carpeta',
    el('label', { class: 'field' }, el('span', {}, 'Nombre'), input),
    [{ label: 'Cancelar' }, { label: isNew ? 'Crear' : 'Guardar', run: accept }]);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && accept() !== false) overlay.remove(); });
  input.focus();
}

function moveDialog(script) {
  const folders = store.folders;
  const targets = [...folders.map((f) => [f.id, f.name, 'folder']), [null, 'Sin carpeta', 'back']]
    .filter(([id]) => id !== script.folderId);
  const body = el('div', {}, ...targets.map(([id, name, iconName]) =>
    button({
      class: 'target',
      onclick: () => {
        save(store.scripts.map((s) => (s.id === script.id ? { ...s, folderId: id } : s)));
        render();
      },
    }, icon(iconName), name)),
    folders.length ? null : el('p', {}, 'Primero crea una carpeta con «Nueva carpeta».'));
  dialog('Mover a carpeta', body, [{ label: 'Cancelar' }]);
}

const confirmDelete = (title, text, run) =>
  dialog(title, el('p', {}, text), [{ label: 'Cancelar' }, { label: 'Eliminar', run }]);

function pickFile(type, folderId) {
  const input = el('input', { type: 'file', accept: type.accept });
  input.hidden = true;
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.remove();
    if (!file) return;
    const busy = el('div', { class: 'busy', role: 'status' }, 'Importando…');
    document.body.append(busy);
    try {
      const { name, text } = await readFile(type.id, file);
      go({ name: 'edit', isNew: true, script: { id: newId(), title: name, description: '', content: text, folderId } });
    } catch (error) {
      toast(`No se pudo importar: ${error.message}`);
    } finally {
      busy.remove();
    }
  });
  document.body.append(input);
  input.click();
}

function about() {
  return el('footer', { class: 'about' },
    el('h2', {}, 'Ikmes Teleprompter'),
    el('div', { class: 'version' }, `Versión ${VERSION}`),
    el('p', { class: 'desc' }, '¡Gracias por usar esta aplicación! Esta fue creada para solucionar un problema que tuve con mis clientes. Traté de grabar videos con ellos de manera ágil, pero ellos no terminaban de aprenderse los guiones debido a que no tenían experiencia frente a cámara. Esta aplicación fue creada a través de vibecoding. La mantengo sin ningún tipo de costo, ya que busco soluciones a personas como yo.'),
    el('div', { class: 'made' }, 'Made with love by ikmes'));
}

function renderLibrary() {
  const scripts = store.scripts;
  const folders = store.folders;
  const folder = folders.find((f) => f.id === view.folder) ?? null;
  const folderId = folder?.id ?? null;
  const visible = scripts.filter((s) => (s.folderId ?? null) === folderId)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const header = el('header', { class: 'header' });
  if (folder) {
    header.append(
      button({ class: 'round', 'aria-label': 'Volver al menú principal', onclick: back }, icon('back')),
      el('h1', {}, folder.name));
  } else {
    header.append(
      button({ class: 'round', 'aria-label': 'Configuración', onclick: () => go({ name: 'settings' }) }, icon('settings')),
      button({
        class: 'round', 'aria-label': isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro',
        onclick: () => { toggleTheme(); renderLibrary(); },
      }, icon(isDark() ? 'sun' : 'moon')));
  }

  const inner = el('div', { class: 'list-inner' });
  if (!folder) {
    inner.append(button({ class: 'new-folder', onclick: () => folderDialog(null) }, icon('folderAdd'), 'Nueva carpeta'));
    for (const item of folders) {
      const count = scripts.filter((s) => s.folderId === item.id).length;
      inner.append(libraryBar({
        title: item.name,
        subtitle: count === 1 ? '1 guion' : `${count} guiones`,
        iconName: 'folder',
        open: () => go({ name: 'library', folder: item.id }),
        actions: [
          ['Renombrar', () => folderDialog(item)],
          ['Eliminar', () => confirmDelete('Eliminar carpeta',
            `¿Eliminar «${item.name}»? Sus guiones no se borran: vuelven al menú principal.`, () => {
              save(store.scripts.map((s) => (s.folderId === item.id ? { ...s, folderId: null } : s)),
                store.folders.filter((f) => f.id !== item.id));
              render();
            })],
        ],
      }));
    }
  }
  for (const script of visible) {
    inner.append(libraryBar({
      title: script.title,
      subtitle: script.description,
      open: () => go({ name: 'prompt', id: script.id }),
      actions: [
        ['Editar', () => go({ name: 'edit', isNew: false, script })],
        ['Mover a carpeta', () => moveDialog(script)],
        ['Eliminar', () => confirmDelete('Eliminar guion', `¿Eliminar «${script.title}»? No se puede deshacer.`, () => {
          save(store.scripts.filter((s) => s.id !== script.id));
          render();
        })],
      ],
    }));
  }
  if (!visible.length && (folder || !folders.length)) {
    inner.append(el('p', { class: 'empty' },
      folder ? 'Carpeta vacía. Pulsa + para añadir un guion.' : 'Pulsa + para añadir tu primer guion'));
  }
  if (!folder) inner.append(about());

  const fab = button({ class: 'fab', 'aria-label': 'Añadir guion' }, icon('add'));
  fab.addEventListener('click', () => menu(fab, [
    ['Escribir guion', () => go({ name: 'edit', isNew: true, script: { id: newId(), title: '', description: '', content: '', folderId } })],
    ...importTypes.map((type) => [type.label, () => pickFile(type, folderId)]),
  ]));

  const previous = root.querySelector('.list')?.scrollTop ?? 0;
  const list = el('div', { class: 'list' }, inner);
  root.replaceChildren(el('main', { class: 'screen library' }, header, list, fab));
  list.scrollTop = previous;
}

// ---------- Editor ----------
function renderEditor() {
  const { script, isNew } = view;
  const input = (value, attrs = {}) => {
    const node = el('input', { type: 'text', autocapitalize: 'sentences', ...attrs });
    node.value = value;
    return node;
  };
  const title = input(script.title);
  const description = input(script.description);
  const content = el('textarea', { autocapitalize: 'sentences' });
  content.value = script.content;

  const changed = () => title.value !== script.title || description.value !== script.description ||
    content.value !== script.content || (isNew && content.value.trim() !== '');
  const discard = () => dialog('¿Descartar los cambios?', el('span'), [
    { label: 'Seguir editando' },
    { label: 'Descartar', run: () => { leaveGuard = null; back(); } },
  ]);
  const guard = () => { leaveGuard = changed() ? discard : null; };

  const saveButton = button({
    class: 'filled-btn',
    onclick: () => {
      const saved = {
        ...script,
        title: title.value.trim() || 'Sin título',
        description: description.value.trim(),
        content: content.value,
        updatedAt: Date.now(),
      };
      if (save([saved, ...store.scripts.filter((s) => s.id !== saved.id)])) {
        leaveGuard = null;
        back();
      }
    },
  }, 'Guardar');
  const update = () => { saveButton.disabled = content.value.trim() === ''; guard(); };

  const field = (label, node, cls = '') => el('label', { class: `field ${cls}` }, el('span', {}, label), node);
  root.replaceChildren(el('main', { class: 'screen editor' },
    el('div', { class: 'editor-side' },
      el('div', { class: 'editor-buttons' },
        button({ class: 'text-btn', onclick: () => (changed() ? discard() : back()) }, 'Cancelar'),
        saveButton),
      field('Nombre', title),
      field('Descripción (opcional)', description)),
    field('Texto del guion', content, 'editor-body')));
  root.querySelector('.editor').addEventListener('input', update);
  update();
}

// ---------- Configuración ----------
function renderSettings() {
  const settings = prompterSettings();
  const font = FONTS.find((f) => f.id === settings.font);
  const update = (change) => {
    store.set('settings', { font: settings.font, weight: settings.weight, mirror: settings.mirror, ...change });
    renderSettings();
  };

  const preview = el('div', { class: `preview font-${settings.font}${settings.mirror ? ' mirror' : ''}` },
    'Así se verá tu guion en el teleprompter.');
  preview.style.fontWeight = settings.shownWeight;

  const previous = root.querySelector('.settings')?.scrollTop ?? 0;
  const screen = el('main', { class: 'screen settings' }, el('div', { class: 'settings-inner' },
    el('div', { class: 'settings-head' },
      button({ class: 'icon-btn', 'aria-label': 'Volver', onclick: back }, icon('back')),
      el('h1', {}, 'Configuración')),
    preview,
    el('h2', {}, 'Fuente'),
    el('div', { class: 'chips' }, ...FONTS.map((f) => button({
      class: `chip font-${f.id}`, 'aria-pressed': String(f.id === settings.font), onclick: () => update({ font: f.id }),
    }, f.label))),
    el('h2', {}, 'Grosor'),
    el('div', { class: 'chips' }, ...font.weights.map((weight) => {
      const chip = button({
        class: 'chip', 'aria-pressed': String(weight === settings.shownWeight), onclick: () => update({ weight }),
      }, WEIGHTS[weight]);
      chip.style.fontWeight = weight;
      return chip;
    })),
    el('div', { class: 'switch-row' },
      el('div', {},
        el('h2', {}, 'Modo espejo'),
        el('p', {}, 'Invierte el texto para usarlo en un teleprompter físico con cristal. La barra de controles no se invierte.')),
      button({
        class: 'switch', role: 'switch', 'aria-label': 'Modo espejo', 'aria-checked': String(settings.mirror),
        onclick: () => update({ mirror: !settings.mirror }),
      }))));
  root.replaceChildren(screen);
  screen.scrollTop = previous;
}

// ---------- Arranque ----------
applyTheme();
history.replaceState({ view, depth: 0 }, '');
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
