// Reconocimiento de voz del navegador (Web Speech API), reiniciado mientras esté activo.
const engine = () => window.SpeechRecognition || window.webkitSpeechRecognition;

export const voiceSupported = () => Boolean(engine());

export const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Segundos sin oír ninguna palabra antes de avisar (hay iPhone en los que el micrófono se queda "sordo")
const SILENCE = 10000;

function errorMessage(code) {
  if (code === 'not-allowed' || code === 'service-not-allowed') {
    return isIOS()
      ? 'iPhone no permitió usar la voz. Abre la página en Safari, permite el micrófono y activa el Dictado en Ajustes › General › Teclado.'
      : 'No se permitió usar el micrófono. Actívalo en los permisos del sitio.';
  }
  if (code === 'audio-capture') return 'No se encontró el micrófono.';
  if (code === 'network') return 'El reconocimiento de voz necesita internet.';
  if (code === 'language-not-supported') return 'El idioma del teléfono no está disponible para voz.';
  return 'El reconocimiento de voz dejó de responder.';
}

export class VoiceListener {
  constructor({ onTranscript, onFailure, onSilence, onHeard }) {
    Object.assign(this, { onTranscript, onFailure, onSilence, onHeard });
    this.active = false;
  }

  start() {
    const resume = this.paused && this.recognition;
    this.paused = false;
    this.active = true;
    this.failures = 0;
    this.#armSilence();
    if (resume) {
      // Lo dicho durante la pausa no cuenta
      this.from = this.count;
      return;
    }
    this.recognition = null;
    this.#open();
  }

  /**
   * En iPhone una segunda sesión de voz puede quedarse sorda (WebKit 321436), así que al pausar
   * no se cierra: se sigue abierta y se ignora lo que oiga. En el resto se cierra normalmente.
   */
  pause() {
    if (!isIOS()) return this.stop();
    this.paused = true;
    clearTimeout(this.restart);
    clearTimeout(this.silence);
  }

  stop() {
    this.active = false;
    this.paused = false;
    clearTimeout(this.restart);
    clearTimeout(this.silence);
    const current = this.recognition;
    this.recognition = null;
    try { current?.abort(); } catch { /* ya estaba cerrado */ }
  }

  #armSilence() {
    clearTimeout(this.silence);
    this.silence = setTimeout(() => this.active && this.onSilence(), SILENCE);
  }

  #open() {
    if (!this.active) return;
    const recognition = new (engine())();
    this.recognition = recognition;
    this.from = this.count = 0;
    recognition.lang = navigator.language || 'es-ES';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      if (this.recognition !== recognition) return;
      const { results } = event;
      this.count = results.length;
      if (this.paused) return;
      this.failures = 0;
      let transcript = results[results.length - 1][0].transcript;
      // Una frase recién empezada se completa con la anterior para dar contexto
      if (results.length - 1 > this.from && transcript.trim().split(/\s+/).length < 3) {
        transcript = results[results.length - 2][0].transcript + ' ' + transcript;
      }
      this.#armSilence();
      this.onHeard();
      this.onTranscript(transcript);
    };
    recognition.onerror = (event) => {
      if (this.recognition !== recognition) return;
      const code = event.error;
      if (this.paused || code === 'no-speech' || code === 'aborted') return;
      const fatal = ['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(code);
      if (fatal || ++this.failures > 5) {
        this.stop();
        this.onFailure(errorMessage(code));
      }
    };
    recognition.onend = () => {
      if (this.recognition !== recognition) return;
      this.recognition = null;
      // En pausa no se abre otra: se abrirá al reanudar
      if (this.paused) return;
      this.restart = setTimeout(() => this.#open(), 300);
    };

    try {
      recognition.start();
    } catch {
      if (++this.failures > 5) {
        this.stop();
        this.onFailure(errorMessage());
      } else this.restart = setTimeout(() => this.#open(), 600);
    }
  }
}
