// Port de TextCleaners.kt e Importer.kt. Los archivos se leen en el teléfono; no se suben a ningún sitio.

// pdf.js se carga solo al importar un PDF (versión fija; "legacy" para teléfonos algo antiguos)
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';

export function markdown(source) {
  let text = source.replace(/\r\n/g, '\n');
  text = text.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/<!--[\s\S]*?-->/g, '');
  const lines = [];
  for (let line of text.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) continue;
    if (/^([-*_]\s*){3,}$/.test(trimmed)) { lines.push(''); continue; }
    if (trimmed.includes('-') && trimmed.includes('|') && /^[|:\-\s]+$/.test(trimmed)) continue;
    line = line
      .replace(/^\s{0,3}#{1,6}\s+/, '')
      .replace(/^\s*(>\s?)+/, '')
      .replace(/^(\s*)[-*+]\s+(\[[ xX]\]\s+)?/, '$1• ');
    if (trimmed.startsWith('|')) {
      line = trimmed.replace(/^\|+|\|+$/g, '').split('|').map((c) => c.trim()).join('  ');
    }
    lines.push(inline(line));
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function inline(line) {
  return line
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__)(?=\S)(.*?\S)\1/g, '$2')
    .replace(/~~(.+?)~~/g, '$1')
    // Sin "lookbehind" para que funcione también en iPhone antiguos
    .replace(/(^|[^\p{L}\p{N}*])\*(?=\S)(.*?\S)\*(?![\p{L}\p{N}*])/gu, '$1$2')
    .replace(/(^|[^\p{L}\p{N}_])_(?=\S)(.*?\S)_(?![\p{L}\p{N}_])/gu, '$1$2')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '');
}

/** Un .docx es un ZIP; devuelve el contenido de la entrada pedida. */
async function unzipEntry(buffer, wanted) {
  const view = new DataView(buffer);
  const decoder = new TextDecoder();
  const invalid = () => new Error('El archivo no es un documento Word (.docx) válido');
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw invalid();
  let offset = view.getUint32(end + 16, true);
  for (let i = 0, count = view.getUint16(end + 10, true); i < count; i++) {
    const method = view.getUint16(offset + 10, true);
    const size = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const local = view.getUint32(offset + 42, true);
    const name = decoder.decode(new Uint8Array(buffer, offset + 46, nameLength));
    if (name === wanted) {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = new Uint8Array(buffer, start, size);
      if (method === 0) return decoder.decode(data);
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Este navegador es muy antiguo para abrir Word. Actualízalo.');
      }
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Response(stream).text();
    }
    offset += 46 + nameLength + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
  }
  throw invalid();
}

export async function docx(buffer) {
  const xml = await unzipEntry(buffer, 'word/document.xml');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  let out = '';
  const walk = (node) => {
    for (const child of node.children) {
      // mc:Fallback repite el contenido de los cuadros de texto
      if (child.localName === 'Fallback') continue;
      const word = (child.namespaceURI || '').includes('wordprocessingml');
      if (word && child.localName === 't') out += child.textContent;
      else {
        if (word && (child.localName === 'br' || child.localName === 'cr')) out += '\n';
        if (word && child.localName === 'tab' && child.attributes.length === 0) out += ' ';
        walk(child);
        if (word && child.localName === 'p') out += '\n';
      }
    }
  };
  walk(doc);
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

export function reflowPdf(raw) {
  const lines = raw.replace(/\r/g, '').split('\n').map((l) => l.trim());
  const widest = lines.reduce((max, l) => Math.max(max, l.length), 0);
  let out = '', newParagraph = true;
  for (const line of lines) {
    if (!line) { newParagraph = true; continue; }
    if (out) {
      const hyphenated = !newParagraph && /\p{L}-$/u.test(out) && /^\p{Ll}/u.test(line);
      if (newParagraph) out += '\n\n';
      else if (hyphenated) out = out.slice(0, -1);
      else out += ' ';
    }
    out += line;
    // Una línea corta que cierra frase suele ser final de párrafo
    newParagraph = line.length < widest * 0.7 && '.!?:…'.includes(line.at(-1));
  }
  return out;
}

async function pdf(buffer) {
  let lib;
  try {
    lib = await import(PDFJS + 'pdf.min.mjs');
  } catch {
    throw new Error('Para importar PDF la primera vez se necesita internet.');
  }
  lib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  const doc = await lib.getDocument({ data: buffer }).promise;
  let raw = '';
  for (let number = 1; number <= doc.numPages; number++) {
    const content = await (await doc.getPage(number)).getTextContent();
    let lastY = null;
    for (const item of content.items) {
      const y = item.transform?.[5];
      // Un salto vertical grande separa párrafos
      if (item.str && lastY !== null && Math.abs(lastY - y) > item.height * 1.9) raw += '\n';
      raw += item.str;
      if (item.str) lastY = y;
      if (item.hasEOL) raw += '\n';
    }
    raw += '\n';
  }
  return reflowPdf(raw);
}

export const importTypes = [
  { id: 'md', label: 'Importar Markdown', accept: '.md,.markdown,.txt,text/markdown,text/plain' },
  { id: 'docx', label: 'Importar Word', accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  { id: 'pdf', label: 'Importar PDF', accept: '.pdf,application/pdf' },
];

export async function readFile(type, file) {
  let text;
  if (type === 'md') text = markdown(await file.text());
  else if (type === 'docx') text = await docx(await file.arrayBuffer());
  else text = await pdf(await file.arrayBuffer());
  if (!text.trim()) throw new Error('El archivo no contiene texto legible');
  return { name: file.name.replace(/\.[^.]+$/, ''), text };
}
