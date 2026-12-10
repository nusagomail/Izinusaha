// Penanda istilah: istilah perizinan (KKPR, PKKPR, NIB, ...) di isi halaman diberi garis bawah titik-titik; bila diketuk,
// muncul kotak penjelasan singkat dengan pasalnya (Popover API, tanpa pustaka). Hanya kemunculan pertama per bagian
// yang ditandai agar tidak ramai. Tanpa JavaScript teksnya tetap biasa; tanpa dukungan popover, tautan membuka /istilah/.
import { buatPencari, daftarIstilah, labelPeraturan, type Istilah } from '../lib/istilah';

const LEWATI = 'a, button, input, textarea, select, label, summary, h1, h2, h3, h4, code, pre, svg, script, nav, [data-tanpa-istilah]';
const BAGIAN = 'section, article, details, [data-bagian]';
const peta = new Map(daftarIstilah.map((x) => [x.id, x]));
const dukungPopover = typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype;

function tandai(akar: HTMLElement) {
  const cari = buatPencari();
  const sudah = new WeakMap<Element, Set<string>>();
  const simpul: Text[] = [];
  const jalan = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeValue && n.nodeValue.trim().length > 2 && !n.parentElement?.closest(LEWATI) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  while (jalan.nextNode()) simpul.push(jalan.currentNode as Text);

  for (const t of simpul) {
    const teks = t.nodeValue!;
    const temuan = cari(teks);
    if (!temuan.length) continue;
    const lingkup = t.parentElement!.closest(BAGIAN) ?? akar;
    const ada = sudah.get(lingkup) ?? new Set<string>();
    sudah.set(lingkup, ada);
    const pilih = temuan.filter((m) => !ada.has(m.id) && (ada.add(m.id), true));
    if (!pilih.length) continue;
    const frag = document.createDocumentFragment();
    let pos = 0;
    for (const m of pilih) {
      frag.append(teks.slice(pos, m.mulai));
      const a = document.createElement('a');
      a.href = `/istilah/#${m.id}`;
      a.className = 'istilah';
      a.dataset.istilah = m.id;
      a.setAttribute('aria-haspopup', 'dialog');
      a.textContent = teks.slice(m.mulai, m.akhir);
      frag.append(a);
      pos = m.akhir;
    }
    frag.append(teks.slice(pos));
    t.replaceWith(frag);
  }
}

let kotak: HTMLDivElement | undefined;
function buatKotak(): HTMLDivElement {
  const k = document.createElement('div');
  k.id = 'istilah-kotak';
  k.popover = 'auto';
  k.setAttribute('role', 'dialog');
  k.className = 'kotak-istilah';
  document.body.append(k);
  return k;
}

function isi(k: HTMLElement, x: Istilah) {
  k.replaceChildren();
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, kelas: string, teks?: string) => {
    const e = document.createElement(tag);
    e.className = kelas;
    if (teks) e.textContent = teks;
    return e;
  };
  const kepala = el('div', 'flex items-start justify-between gap-3');
  const judul = el('p', 'font-bold text-tinta', x.istilah);
  judul.id = 'istilah-judul';
  const tutup = el('button', '-m-1 rounded p-1 text-tinta-3 hover:text-tinta', '✕');
  tutup.type = 'button';
  tutup.setAttribute('aria-label', 'Tutup penjelasan');
  tutup.addEventListener('click', () => k.hidePopover());
  kepala.append(judul, tutup);
  k.append(kepala);
  if (x.kepanjangan) k.append(el('p', 'text-sm text-tinta-3', x.kepanjangan));
  k.append(el('p', 'mt-2 text-[0.95rem] leading-6 text-tinta-2', x.teks));
  const sumber = el('p', 'mt-2 text-sm text-tinta-3');
  x.dasar.forEach((d, i) => {
    const p = labelPeraturan(d.peraturan);
    if (i) sumber.append('; ');
    const a = el('a', 'tautan', p.singkat);
    a.href = p.url;
    a.rel = 'noopener';
    sumber.append(a, ` ${d.pasal}`);
  });
  k.append(sumber);
  const bawah = el('p', 'mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium');
  if (x.tautan) {
    const a = el('a', 'tautan', `${x.tautan.label} →`);
    a.href = x.tautan.href;
    bawah.append(a);
  }
  const semua = el('a', 'tautan', 'Semua istilah');
  semua.href = `/istilah/#${x.id}`;
  bawah.append(semua);
  k.append(bawah);
  k.setAttribute('aria-labelledby', 'istilah-judul');
}

/** Di layar lebar kotak muncul di dekat istilah; di ponsel tampil sebagai lembar di bawah layar (lewat CSS). */
function letakkan(k: HTMLElement, a: HTMLElement) {
  if (!matchMedia('(min-width: 640px)').matches) {
    k.style.removeProperty('top');
    k.style.removeProperty('left');
    return;
  }
  const r = a.getBoundingClientRect();
  const lebar = k.offsetWidth;
  const tinggi = k.offsetHeight;
  const left = Math.min(Math.max(12, r.left), innerWidth - lebar - 12);
  const top = r.bottom + 8 + tinggi > innerHeight - 12 ? Math.max(12, r.top - tinggi - 8) : r.bottom + 8;
  k.style.left = `${left}px`;
  k.style.top = `${top}px`;
}

function mulai() {
  if (location.pathname === '/istilah/') return;
  const akar = document.querySelector<HTMLElement>('main');
  if (!akar) return;
  const jalankan = () => tandai(akar);
  if ('requestIdleCallback' in window) requestIdleCallback(jalankan, { timeout: 1500 });
  else setTimeout(jalankan, 200);

  if (!dukungPopover) return;
  let pemicu: HTMLElement | null = null;
  akar.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a.istilah');
    const x = a && peta.get(a.dataset.istilah ?? '');
    if (!a || !x) return;
    e.preventDefault();
    kotak ??= buatKotak();
    isi(kotak, x);
    pemicu = a;
    kotak.showPopover();
    letakkan(kotak, a);
    kotak.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  });
  document.addEventListener('toggle', (e) => {
    if (e.target === kotak && (e as ToggleEvent).newState === 'closed') pemicu?.focus({ preventScroll: true });
  }, true);
}

mulai();
