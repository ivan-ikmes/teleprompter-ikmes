// Port de PrompterScreen.kt y PrompterSidebar.kt.
import { SpeechMatcher } from './matcher.js';
import { VoiceListener, voiceSupported, isIOS } from './voice.js';
import { store, prompterSettings } from './store.js';
import { el, button, icon } from './ui.js';

const MIN_SIZE = 16, MAX_SIZE = 110;

/** Monta el teleprompter en root y devuelve la función que lo cierra. */
export function mountPrompter(root, script, { isDark, toggleTheme, close }) {
  const settings = prompterSettings();
  const matcher = new SpeechMatcher(script.content);
  let fontSize = store.get('fontSize', 34);
  let barHidden = store.get('barHidden', false);
  let largestFit = MAX_SIZE;
  let anchor = 0;          // palabra en la línea de lectura: se conserva al hacer zoom o girar
  let userScroll = false;  // solo el dedo cambia ese punto
  let listening = false;

  // Un tramo por palabra (con los signos y espacios que la siguen)
  const text = el('div', { class: `script font-${settings.font}` });
  text.style.fontWeight = settings.shownWeight;
  const { words } = matcher;
  if (words.length && words[0].start > 0) text.append(el('span', {}, script.content.slice(0, words[0].start)));
  const spans = words.map((word, i) =>
    el('span', { 'data-i': String(i) }, script.content.slice(word.start, words[i + 1]?.start)));
  const intro = text.firstChild;
  text.append(...spans);
  if (!words.length) text.append(script.content);

  const scroller = el('div', { class: 'scroller' }, text);
  const marker = el('div', { class: 'marker', 'aria-hidden': 'true' }, '▶');
  const area = el('div', { class: 'text-area' + (settings.mirror ? ' mirror' : '') }, scroller, marker);

  // ---------- Barra lateral ----------
  const sideButton = (name, label, onclick) => {
    const node = button({ class: 'side-btn', onclick }, icon(name), el('span', {}, label));
    return { slot: el('div', { class: 'side-slot' }, node), node };
  };
  const eye = button({ class: 'eye', onclick: () => setBarHidden(!barHidden) });
  const themeItem = sideButton('sun', '', () => { toggleTheme(); paintTheme(); });
  const voiceItem = sideButton('mic', 'Voz', () => (listening ? pauseVoice() : startVoice()));
  const side = el('nav', { class: 'side', 'aria-label': 'Controles' },
    sideButton('back', 'Volver', close).slot,
    sideButton('top', 'Inicio', restart).slot,
    eye, themeItem.slot, voiceItem.slot);

  const screen = el('div', { class: 'screen prompter' }, area, side);
  root.replaceChildren(screen);

  function paintTheme() {
    themeItem.node.replaceChildren(icon(isDark() ? 'sun' : 'moon'), el('span', {}, isDark() ? 'Claro' : 'Oscuro'));
  }
  function paintVoice() {
    voiceItem.node.classList.toggle('on', listening);
    voiceItem.node.replaceChildren(icon(listening ? 'pause' : 'mic'), el('span', {}, listening ? 'Pausar' : 'Voz'));
  }
  function setBarHidden(hidden) {
    barHidden = hidden;
    store.set('barHidden', hidden);
    screen.classList.toggle('bar-hidden', hidden);
    eye.replaceChildren(icon(hidden ? 'eyeClosed' : 'eye'));
    eye.setAttribute('aria-label', hidden ? 'Mostrar controles' : 'Ocultar controles');
    userScroll = false;
    relayout();
  }

  /** Mide el espacio visible y, solo si la barra se cortaría, la compacta o la reduce. */
  function fitSide() {
    const height = Math.min(screen.clientHeight, window.visualViewport?.height ?? Infinity);
    const room = height - 12;
    side.classList.remove('compact');
    if (side.offsetHeight > room) side.classList.add('compact');
    side.style.setProperty('--scale', String(Math.min(1, room / side.offsetHeight)));
    side.style.top = height / 2 + 'px';
  }

  // ---------- Maquetación y zoom ----------
  const readingLine = () => area.clientHeight / (innerWidth > innerHeight ? 5 : 4);

  /** Mayor tamaño con el que ninguna palabra queda partida. */
  function measureFit() {
    const chunks = [...new Set(script.content.split(/\s+/))].sort((a, b) => b.length - a.length).slice(0, 150);
    const probe = el('div', { class: `font-${settings.font}` });
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font-size:100px;font-weight:${settings.shownWeight}`;
    probe.append(...chunks.map((chunk) => el('span', { style: 'display:table' }, chunk)));
    screen.append(probe);
    const widest = Math.max(0, ...[...probe.children].map((c) => c.getBoundingClientRect().width));
    probe.remove();
    const width = area.clientWidth - 42;
    return widest ? Math.min(MAX_SIZE, Math.floor((100 * width / widest) * 10) / 10) : MAX_SIZE;
  }

  function applySize() {
    const shown = Math.min(fontSize, largestFit);
    const line = readingLine();
    text.style.fontSize = shown + 'px';
    text.style.paddingTop = line + 'px';
    text.style.paddingBottom = area.clientHeight - line + 'px';
    marker.style.top = Math.max(0, line + shown * 0.675 - 9) + 'px';
    scrollToWord(anchor, false);
  }

  function relayout() {
    userScroll = false;
    largestFit = measureFit();
    applySize();
  }

  const topOfWord = (i) => {
    if (i <= 0) return 0;
    const span = spans[Math.min(i, spans.length - 1)];
    const first = span.getClientRects()[0];
    // Se mide respecto al propio texto para que no influya el modo espejo ni el desplazamiento
    const halfLeading = (parseFloat(text.style.fontSize) * 1.35 - first.height) / 2;
    return Math.max(0, first.top - text.getBoundingClientRect().top - parseFloat(text.style.paddingTop) - halfLeading);
  };

  function scrollToWord(i, smooth) {
    if (!spans.length) return;
    scroller.scrollTo({ top: topOfWord(i), behavior: smooth ? 'smooth' : 'instant' });
  }

  function wordAtReadingLine() {
    const target = scroller.scrollTop + parseFloat(text.style.fontSize) * 0.675;
    let low = 0, high = spans.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (topOfWord(mid) + parseFloat(text.style.fontSize) * 1.35 <= target) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  scroller.addEventListener('scroll', () => {
    if (userScroll && spans.length) anchor = wordAtReadingLine();
  }, { passive: true });
  scroller.addEventListener('wheel', () => { userScroll = true; }, { passive: true });

  // Pellizco con dos dedos; con un dedo el desplazamiento sigue normal
  let pinch = null, pinchedAt = 0;
  const distance = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  scroller.addEventListener('touchstart', (e) => {
    if (e.touches.length >= 2) {
      userScroll = false;
      pinch = distance(e.touches);
      e.preventDefault();
    } else userScroll = true;
  }, { passive: false });
  scroller.addEventListener('touchmove', (e) => {
    if (!pinch) return;
    e.preventDefault();
    if (e.touches.length < 2) return;
    const now = distance(e.touches);
    const largest = Math.min(MAX_SIZE, largestFit);
    fontSize = Math.max(Math.min(MIN_SIZE, largest), Math.min(largest, Math.min(fontSize, largest) * (now / pinch)));
    pinch = now;
    applySize();
  }, { passive: false });
  const endPinch = (e) => {
    if (pinch && e.touches.length === 0) {
      pinch = null;
      pinchedAt = Date.now();
      store.set('fontSize', fontSize);
    }
  };
  scroller.addEventListener('touchend', endPinch);
  scroller.addEventListener('touchcancel', endPinch);
  // iPhone: evita que el pellizco amplíe la página entera
  const noGesture = (e) => e.preventDefault();
  document.addEventListener('gesturestart', noGesture);

  // ---------- Posición de lectura ----------
  let position = 0;
  function paintRead() {
    const read = position > 0;
    if (intro && intro !== spans[0]) intro.classList.toggle('read', read);
    spans.forEach((span, i) => span.classList.toggle('read', i < position));
  }
  function setPosition(next) {
    if (next === position) return;
    position = next;
    paintRead();
    if (position > 0 && spans.length) {
      userScroll = false;
      anchor = Math.min(position, spans.length - 1);
      scrollToWord(anchor, true);
    }
  }
  // Tocar una palabra mueve ahí la lectura
  text.addEventListener('click', (e) => {
    const i = e.target.dataset?.i;
    if (i === undefined || Date.now() - pinchedAt < 400) return;
    matcher.jumpTo(Number(i));
    position = -1;
    setPosition(matcher.position);
    if (matcher.position === 0) { anchor = 0; scrollToWord(0, true); }
  });
  function restart() {
    matcher.jumpTo(0);
    position = 0;
    anchor = 0;
    userScroll = false;
    paintRead();
    scroller.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- Voz ----------
  let notice = null;
  const hideNotice = () => { notice?.remove(); notice = null; };
  /** Aviso cuando la voz no funciona, con el avance automático como alternativa. */
  function showNotice(message) {
    hideNotice();
    notice = el('div', { class: 'notice', role: 'alert' }, message,
      el('div', { class: 'actions' },
        button({ class: 'text-btn', onclick: hideNotice }, 'Cerrar'),
        button({ class: 'filled-btn', onclick: () => { hideNotice(); stopVoice(); startAuto(); } }, 'Avance automático')));
    screen.append(notice);
  }

  const listener = new VoiceListener({
    onTranscript: (heard) => setPosition(matcher.onSpeech(heard)),
    onFailure: (message) => { listening = false; paintVoice(); showNotice(message); },
    onSilence: () => showNotice(isIOS()
      ? 'No estoy oyendo palabras. Si estás hablando, cierra Safari por completo y vuelve a abrirlo.'
      : 'No estoy oyendo palabras. Si estás hablando, pausa y vuelve a activar la voz, o cierra y abre el navegador.'),
    onHeard: hideNotice,
  });
  function startVoice() {
    hideNotice();
    stopAuto();
    if (!voiceSupported()) {
      showNotice('Este navegador no tiene reconocimiento de voz. Usa Chrome en Android o Safari en iPhone.');
      return;
    }
    listening = true;
    paintVoice();
    listener.start();
  }
  function pauseVoice() {
    listener.pause();
    listening = false;
    hideNotice();
    paintVoice();
  }
  /** Cierra el micrófono del todo: al salir del guion o de la página. */
  function stopVoice() {
    listener.stop();
    listening = false;
    hideNotice();
    paintVoice();
  }

  // ---------- Avance automático (alternativa sin voz) ----------
  let auto = null;
  let speed = store.get('speed', 4);
  function startAuto() {
    stopAuto();
    const output = el('output', {}, String(speed));
    const change = (delta) => {
      speed = Math.max(1, Math.min(10, speed + delta));
      store.set('speed', speed);
      output.textContent = speed;
    };
    const pill = el('div', { class: 'auto-pill' },
      button({ 'aria-label': 'Más lento', onclick: () => change(-1) }, '−'),
      output,
      button({ 'aria-label': 'Más rápido', onclick: () => change(1) }, '+'),
      button({ class: 'stop', onclick: stopAuto }, 'Detener'));
    screen.append(pill);
    let last = performance.now(), offset = scroller.scrollTop;
    const step = (now) => {
      // Si el dedo movió el texto, se continúa desde donde quedó
      if (Math.abs(scroller.scrollTop - offset) > 3) offset = scroller.scrollTop;
      offset += parseFloat(text.style.fontSize) * 1.35 * speed * 0.1 * Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!pinch) {
        scroller.scrollTop = offset;
        userScroll = true;
      }
      auto.frame = requestAnimationFrame(step);
    };
    auto = { pill, frame: requestAnimationFrame(step) };
  }
  function stopAuto() {
    if (!auto) return;
    cancelAnimationFrame(auto.frame);
    auto.pill.remove();
    auto = null;
  }

  // ---------- Pantalla encendida y ciclo de vida ----------
  let wakeLock = null, closed = false;
  async function keepAwake() {
    try {
      const lock = await navigator.wakeLock?.request('screen');
      if (closed) lock?.release();
      else wakeLock = lock;
    } catch { /* ahorro de batería o navegador sin soporte */ }
  }
  const onVisibility = () => {
    if (document.hidden) { stopVoice(); stopAuto(); } else keepAwake();
  };
  document.addEventListener('visibilitychange', onVisibility);
  let lastSize = '';
  const observer = new ResizeObserver(() => {
    const size = `${area.clientWidth}x${area.clientHeight}`;
    if (size !== lastSize) { lastSize = size; relayout(); }
  });

  paintTheme();
  paintVoice();
  setBarHidden(barHidden);
  observer.observe(area);
  // Safari cambia la altura visible al mostrar u ocultar sus barras
  const sideObserver = new ResizeObserver(fitSide);
  sideObserver.observe(screen);
  window.visualViewport?.addEventListener('resize', fitSide);
  fitSide();
  document.fonts?.ready.then(() => !closed && relayout());
  keepAwake();

  return () => {
    closed = true;
    stopVoice();
    stopAuto();
    observer.disconnect();
    sideObserver.disconnect();
    window.visualViewport?.removeEventListener('resize', fitSide);
    wakeLock?.release().catch(() => {});
    document.removeEventListener('visibilitychange', onVisibility);
    document.removeEventListener('gesturestart', noGesture);
    store.set('fontSize', fontSize);
  };
}
