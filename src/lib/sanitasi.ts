import { parse, HTMLElement, TextNode, type Node } from 'node-html-parser';

/**
 * Saring HTML dari OSS sebelum ditampilkan: hanya tag teks dasar yang dipertahankan, semua atribut
 * dibuang (termasuk `style`, yang dilarang CSP). Tag lain dibuka: isinya tetap, tagnya hilang.
 */
const BOLEH = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ol', 'ul', 'li', 'sup', 'sub',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
]);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function render(node: Node): string {
  if (node instanceof TextNode) return esc(node.text);
  if (!(node instanceof HTMLElement)) return '';
  const isi = node.childNodes.map(render).join('');
  const tag = node.tagName?.toLowerCase();
  if (!tag || !BOLEH.has(tag)) return isi;
  if (tag === 'br') return '<br>';
  return `<${tag}>${isi}</${tag}>`;
}

export function saringHtml(html: string): string {
  return render(parse(html)).trim();
}

/** Teks polos (tanpa tag), untuk deteksi teks pendek dan deskripsi. */
export function teksPolos(html: string): string {
  return parse(html).text.replace(/\s+/g, ' ').trim();
}
