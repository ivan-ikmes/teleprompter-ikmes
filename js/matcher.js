// Port de SpeechMatcher.kt: sigue la lectura comparando las últimas palabras
// reconocidas con las del guion cercanas a la posición actual.
const TAIL = 6, BACK = 15, AHEAD = 30;
const WORD = /[\p{L}\p{M}\p{N}]+/gu;

const normalize = (word) => word.toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '');

function editDistance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost);
    }
    previous = current;
  }
  return previous[b.length];
}

function similar(a, b) {
  if (a === b) return true;
  const shortest = Math.min(a.length, b.length);
  if (shortest < 4) return false;
  return editDistance(a, b) <= (shortest >= 7 ? 2 : 1);
}

export class SpeechMatcher {
  constructor(text) {
    this.words = Array.from(text.matchAll(WORD), (m) => ({
      key: normalize(m[0]), start: m.index, end: m.index + m[0].length,
    }));
    /** Índice de la siguiente palabra por leer. */
    this.position = 0;
  }

  jumpTo(index) {
    this.position = Math.max(0, Math.min(index, this.words.length));
  }

  onSpeech(transcript) {
    const spoken = Array.from(transcript.matchAll(WORD), (m) => normalize(m[0]));
    // Si la última palabra llega mal reconocida, se intenta sin ella
    for (let drop = 0; drop <= 1; drop++) {
      const found = this.#find(spoken.slice(0, spoken.length - drop).slice(-TAIL));
      if (found !== null) {
        this.position = found;
        break;
      }
    }
    return this.position;
  }

  #find(tail) {
    if (!tail.length) return null;
    let best = null, bestScore = 0, bestDistance = Infinity;
    const from = Math.max(0, this.position - BACK);
    const to = Math.min(this.words.length - 1, this.position + AHEAD);
    for (let end = from; end <= to; end++) {
      if (!similar(tail[tail.length - 1], this.words[end].key)) continue;
      const score = this.#align(tail, end);
      const next = end + 1;
      const distance = Math.abs(end - this.position);
      let accepted;
      // Retroceder o saltar lejos exige más coincidencias
      if (next < this.position) accepted = score >= 4;
      else if (end - this.position > 10) accepted = score >= 3;
      else if (score >= 2) accepted = true;
      else accepted = end - this.position <= 1 && tail[tail.length - 1].length >= 3;
      if (accepted && (score > bestScore || (score === bestScore && distance < bestDistance))) {
        best = next;
        bestScore = score;
        bestDistance = distance;
      }
    }
    return best;
  }

  #align(tail, end) {
    let i = tail.length - 2, j = end - 1, score = 1;
    while (i >= 0 && j >= 0 && end - j <= TAIL + 2) {
      if (similar(tail[i], this.words[j].key)) { score++; i--; j--; }
      else if (j > 0 && similar(tail[i], this.words[j - 1].key)) j--;
      else i--;
    }
    return score;
  }
}
