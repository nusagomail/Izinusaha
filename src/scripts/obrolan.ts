// Bubble chat "Tanya izin" (src/components/Obrolan.astro). Pertanyaan bebas dikirim dulu ke /api/tanya
// (worker/index.ts: Workers AI yang hanya menjawab dari data situs, lalu diperiksa src/lib/ai-tanya.ts).
// Bila AI nonaktif, kuota habis, ditolak pemeriksa, atau gagal, dipakai jawaban tanpa AI: kalimat dibaca dengan
// src/lib/tanya.ts, KBLI dicari dengan cariRinci(), jawaban disusun dari data asisten /tanya/.
// Percakapan disimpan di sessionStorage agar tetap ada saat pindah halaman.
import { cariRinci, normal, type Entri } from '../lib/cari-skor';
import { baca, type Bacaan } from '../lib/tanya';
import type { Jawaban } from '../lib/panduan';
import { RISIKO, type Skala } from '../lib/risiko';
import { berlaku, dataKbli, muat, type Butir, type Dasar } from '../lib/tanya-klien';

interface Keadaan { kode: string; j: Jawaban; rupiah?: number; kueri: string; lain: [string, string][] }
const SIMPAN = 'izinusaha-obrolan';
const URUT_TANYA = ['skala', 'lokasi', 'bangun', 'modal'] as const;

const dialog = document.querySelector<HTMLDialogElement>('#obrolan')!;
const log = dialog.querySelector<HTMLElement>('[data-obrolan-log]')!;
const form = dialog.querySelector<HTMLFormElement>('[data-obrolan-form]')!;
const input = form.querySelector<HTMLInputElement>('input')!;
let keadaan: Keadaan | null = null;
let riwayat: { peran: 'saya' | 'asisten'; teks: string }[] = [];
let aiMati = false;
let siap = false;
let pemicu: HTMLElement | null = null;

type Isi = Node | string | null | false | undefined;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, kelas = '', ...isi: Isi[]) {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  for (const x of isi) if (x) e.append(x);
  return e;
}
const tautan = (href: string, teks: string, kelas = 'tautan') => Object.assign(el('a', kelas, teks), { href });
const KELAS_CHIP = 'rounded-full bg-putih px-3 py-1.5 text-left text-sm ring-1 ring-garis hover:ring-utama';
function chip(teks: string, data: Record<string, string>) {
  const b = el('button', KELAS_CHIP, teks);
  b.type = 'button';
  Object.assign(b.dataset, data);
  return b;
}
const deretChip = (...c: HTMLElement[]) => el('div', 'mt-2 flex flex-wrap gap-2', ...c);

function simpan() {
  try { sessionStorage.setItem(SIMPAN, JSON.stringify({ log: log.innerHTML, keadaan, riwayat, aiMati })); } catch { /* penyimpanan penuh atau ditolak */ }
}
function gulir(dari?: HTMLElement | null) {
  const akhir = dari ?? log.lastElementChild as HTMLElement | null;
  // gulir ke awal jawaban terakhir agar jawaban panjang terbaca dari atas
  if (akhir) log.scrollTop = akhir.offsetTop - log.offsetTop - 8;
}
function bubble(dari: 'saya' | 'asisten', ...isi: Isi[]) {
  const b = dari === 'saya'
    ? el('div', 'ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-utama px-3.5 py-2.5 text-di-utama', ...isi)
    : el('div', 'w-full max-w-[94%] space-y-3 rounded-2xl rounded-bl-md bg-putih px-4 py-3 ring-1 ring-garis', ...isi);
  log.append(b);
  gulir();
  simpan();
  return b;
}

function sapa() {
  bubble('asisten',
    el('p', '', 'Halo! Tulis usaha yang ingin Anda buka. Sebutkan juga modal, lokasi, dan tempat usahanya bila sudah tahu.'),
    el('p', 'text-sm text-tinta-3', 'Jawaban disusun dari data OSS dan teks peraturan di situs ini, dibantu AI. Bukan nasihat hukum.'),
    deretChip(
      chip('Buka restoran di mal, modal 500 juta, sewa', { isi: 'Buka restoran di mal, modal 500 juta, tempatnya sewa' }),
      chip('Laundry di ruko sendiri', { isi: 'Usaha laundry di ruko sendiri' }),
      chip('Apa KBLI untuk toko kelontong?', { isi: 'Toko kelontong' }),
    ));
}

const labelPilihan = (d: Dasar, kunci: string, nilai?: string) =>
  d.pertanyaan.find((p) => p.kunci === kunci)?.pilihan.find((o) => o.nilai === nilai)?.label;

function daftarButir(l: Butir[]) {
  return el('ul', 'space-y-2.5', ...l.map((b) => el('li', '',
    el('p', '', b.teks),
    el('p', 'mt-0.5 text-xs text-tinta-3', ...b.dasar.flatMap((r, i) => [i ? '; ' : '', tautan(r.url, r.label)])))));
}
function langkah(no: number, judul: string, buka: boolean, ...isi: Isi[]) {
  const d = el('details', 'group rounded-xl bg-kertas',
    el('summary', 'flex cursor-pointer list-none items-center gap-2.5 px-3 py-2.5 font-semibold [&::-webkit-details-marker]:hidden',
      el('span', 'grid size-6 shrink-0 place-items-center rounded-full bg-utama text-xs text-di-utama', String(no)),
      el('span', 'min-w-0 flex-1', judul),
      el('span', 'text-tinta-3 transition-transform group-open:rotate-180', '▾')),
    el('div', 'space-y-3 px-3 pb-3 text-[0.9375rem]', ...isi));
  d.open = buka;
  return d;
}

async function jawab(s: Keadaan, setelahAi = false) {
  const [{ dasar: d }, k] = await Promise.all([muat(), dataKbli(s.kode)]);
  const j = s.j;
  // ruang lingkup yang namanya disebut di pertanyaan, mis. "restoran"
  if (j.rl === undefined && k.rl.length > 1) {
    const kata = s.kueri.split(' ').filter((x) => x.length >= 4);
    const i = k.rl.findIndex((r) => kata.some((x) => ` ${normal(r.nama)} `.includes(` ${x}`)));
    if (i >= 0) j.rl = String(i);
  }
  keadaan = s;
  const q = new URLSearchParams(Object.entries(j).filter(([, v]) => v) as [string, string][]);
  const panduan = `${k.panduan}${q.size ? `?${q}` : ''}`;
  const rlI = Number(j.rl ?? 0);
  const rl = k.rl[rlI] ?? k.rl[0];

  const kondisi = URUT_TANYA.map((x) => labelPilihan(d, x, j[x])).filter(Boolean) as string[];
  const bentuk = berlaku(d.bentuk, j);
  const lok = berlaku([...d.lokasi, ...d.lingkungan, ...d.bangunan], j);
  const grup = j.skala ? rl.grup.filter((g) => g.skala.includes(j.skala as Skala)) : [];

  const kbliIsi: Isi[] = grup.length
    ? grup.flatMap((g) => [
      el('p', 'flex flex-wrap items-center gap-2',
        el('span', `rounded-full px-2.5 py-0.5 text-sm font-semibold ${RISIKO[g.risiko].kelasMuda}`, `Risiko ${RISIKO[g.risiko].label.toLowerCase()}`),
        el('span', 'text-sm', `Perizinan: ${g.perizinan}`)),
      el('p', 'text-sm text-tinta-2', d.risiko[g.risiko]),
      g.persyaratan.length
        ? el('div', '', el('p', 'font-semibold', 'Persyaratan yang harus dipenuhi'), el('ul', 'mt-1 list-disc space-y-1 pl-5', ...g.persyaratan.map((t) => el('li', '', t))))
        : el('p', '', 'OSS tidak mencantumkan persyaratan tambahan untuk skala ini.'),
      g.kewajiban.length ? el('p', 'text-sm text-tinta-2', `Ada ${g.kewajiban.length} kewajiban setelah izin terbit; rinciannya di panduan.`) : null,
    ])
    : [el('p', 'text-tinta-2', 'Tingkat risiko dan persyaratannya bergantung pada skala usaha. Jawab pertanyaan di bawah dulu.')];

  const tanya = URUT_TANYA.find((x) => !j[x]);
  const p = tanya && d.pertanyaan.find((x) => x.kunci === tanya);
  const lain = s.lain.filter(([kode]) => kode !== k.kode).slice(0, 3);

  bubble('asisten',
    el('p', '', setelahAi ? 'Rincian dari data situs untuk ' : 'KBLI yang paling sesuai: ', el('strong', '', el('span', 'kode text-utama', k.kode), ' ', k.judul), '.'),
    k.rl.length > 1 ? el('div', 'text-sm',
      el('p', 'text-tinta-2', `KBLI ini punya ${k.rl.length} kegiatan. Jawaban memakai: `, el('strong', 'text-tinta', rl.nama), '.'),
      deretChip(...k.rl.map((r, i) => i === rlI ? null : chip(r.nama, { set: `rl=${i}`, label: r.nama })).filter((x): x is HTMLButtonElement => !!x).slice(0, 4))) : null,
    kondisi.length ? el('p', 'text-sm text-tinta-2', 'Yang saya tangkap: ',
      s.rupiah && j.skala ? `modal Rp${s.rupiah.toLocaleString('id-ID')}, ` : '', kondisi.map((x) => x[0].toLowerCase() + x.slice(1)).join('; '), '.') : null,
    el('div', 'space-y-2',
      langkah(1, 'Tentukan bentuk usaha', false, bentuk.ada.length ? daftarButir(bentuk.ada) : el('p', 'text-sm text-tinta-2', 'Butirnya bergantung pada asal modal dan skala usaha.')),
      langkah(2, 'Daftarkan usaha untuk mendapat NIB', false, daftarButir(d.nib)),
      langkah(3, 'Penuhi persyaratan dasar', false, lok.ada.length ? daftarButir(lok.ada) : el('p', 'text-sm text-tinta-2', 'Butirnya bergantung pada lokasi dan bangunan tempat usaha.')),
      langkah(4, `Penuhi persyaratan KBLI ${k.kode}`, !setelahAi, ...kbliIsi)),
    el('p', 'flex flex-wrap gap-x-4 gap-y-1 text-sm',
      tautan(panduan, `Panduan lengkap KBLI ${k.kode}`), tautan(k.kbli, `Halaman KBLI ${k.kode}`)),
    p ? el('div', 'border-t border-garis pt-3',
      el('p', 'font-semibold', p.label),
      deretChip(...p.pilihan.map((o) => chip(o.label, { set: `${p.kunci}=${o.nilai}`, label: o.label })))) : null,
    lain.length ? el('div', 'border-t border-garis pt-3',
      el('p', 'text-sm text-tinta-3', 'Bukan ini? Pilih KBLI lain:'),
      deretChip(...lain.map(([kode, judul]) => chip(`${kode} ${judul}`, { kode, label: `${kode} ${judul}` })))) : null,
  );
}

const kondisiDari = (b: Bacaan): Jawaban =>
  Object.fromEntries(Object.entries({ modal: b.modal, skala: b.skala, lokasi: b.lokasi, bangun: b.bangun }).filter(([, v]) => v));

async function proses(teks: string) {
  const { indeks } = await muat();
  const b = baca(teks);
  const baru = kondisiDari(b);
  const { hasil, longgar } = b.kueri ? cariRinci(indeks, b.kueri, 5) : { hasil: [] as Entri[], longgar: true };
  const adaKondisi = Object.keys(baru).length > 0;
  // pertanyaan lanjutan ("kalau modalnya 2 miliar?"): perbarui kondisi usaha yang sedang dibahas
  if (keadaan && adaKondisi && (!hasil.length || longgar)) {
    await jawab({ ...keadaan, j: { ...keadaan.j, ...baru }, rupiah: b.rupiah ?? keadaan.rupiah });
    return;
  }
  const lain = hasil.map((e) => [e[0], e[1]] as [string, string]);
  if (!hasil.length || longgar) {
    keadaan = keadaan && { ...keadaan, lain };
    bubble('asisten',
      el('p', '', 'Jenis usahanya belum saya kenali dengan pasti. Tulis dengan kata lain, misalnya "warung makan", "toko bangunan", atau "bengkel motor".'),
      lain.length ? el('div', '', el('p', 'text-sm text-tinta-3', 'Mungkin salah satu ini:'),
        deretChip(...lain.map(([kode, judul]) => chip(`${kode} ${judul}`, { kode, label: `${kode} ${judul}`, kondisi: JSON.stringify(baru), kueri: b.kueri })))) : null,
      el('p', 'text-sm', 'Atau cari di ', tautan('/panduan/', 'daftar panduan izin usaha per KBLI'), '.'));
    return;
  }
  await jawab({ kode: hasil[0][0], j: baru, rupiah: b.rupiah, kueri: b.kueri, lain });
}

/** Teks AI ditampilkan sebagai teks biasa (tanpa HTML): baris "- " menjadi daftar, sisanya paragraf. */
function teksAi(t: string) {
  const isi: HTMLElement[] = [];
  let ul: HTMLElement | null = null;
  for (const baris of t.split('\n').map((x) => x.trim()).filter(Boolean)) {
    if (/^[-•*] /.test(baris)) {
      if (!ul) { ul = el('ul', 'list-disc space-y-1 pl-5'); isi.push(ul); }
      ul.append(el('li', '', baris.slice(2)));
    } else { ul = null; isi.push(el('p', '', baris)); }
  }
  return el('div', 'space-y-2', ...isi);
}

interface JawabanAi { teks: string | null; kode?: string; j?: Jawaban; rupiah?: number; kueri?: string; lain?: [string, string][] }

/** Tanya AI. Mengembalikan gelembung jawaban AI, atau null bila harus memakai jawaban tanpa AI. */
async function tanyaAi(t: string): Promise<HTMLElement | null> {
  if (aiMati) return null;
  const henti = new AbortController();
  const waktu = setTimeout(() => henti.abort(), 40000);
  try {
    const r = await fetch('/api/tanya', {
      method: 'POST', signal: henti.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pesan: t, riwayat, kode: keadaan?.kode, j: keadaan?.j, rupiah: keadaan?.rupiah }),
    });
    if (r.status === 503 || r.status === 404) aiMati = true; // AI dimatikan atau endpoint tidak ada (situs statis)
    if (!r.ok) return null;
    const x = await r.json() as JawabanAi;
    if (!x.teks) return null;
    const b = bubble('asisten', teksAi(x.teks),
      el('p', 'text-xs text-tinta-3', 'Dijawab AI hanya dari data situs ini. AI bisa keliru: cocokkan dengan sumber dan panduan lengkapnya.'));
    riwayat = [...riwayat, { peran: 'saya' as const, teks: t }, { peran: 'asisten' as const, teks: x.teks }].slice(-4);
    if (x.kode) await jawab({ kode: x.kode, j: x.j ?? {}, rupiah: x.rupiah, kueri: x.kueri ?? t, lain: x.lain ?? [] }, true);
    else {
      // jenis usaha belum dikenali: topik baru, jadi KBLI yang tadi dibahas tidak dipakai lagi
      keadaan = null;
      const lain = (x.lain ?? []).slice(0, 5);
      if (lain.length) bubble('asisten', el('p', 'text-sm text-tinta-3', 'Pilih KBLI yang paling sesuai dengan kegiatan Anda:'),
        deretChip(...lain.map(([kode, judul]) => chip(`${kode} ${judul}`, { kode, label: `${kode} ${judul}`, kondisi: JSON.stringify(x.j ?? {}), kueri: x.kueri ?? t }))));
      bubble('asisten', el('p', 'flex flex-wrap gap-x-4 gap-y-1 text-sm',
      tautan('/panduan/', 'Cari di daftar panduan izin usaha'), tautan('/alur-perizinan/', 'Alur perizinan'), tautan('/badan-usaha/', 'Jenis badan usaha')));
    }
    return b;
  } catch {
    return null;
  } finally {
    clearTimeout(waktu);
  }
}

async function kirim(teks: string, tampil = teks) {
  const t = teks.trim();
  if (!t) return;
  bubble('saya', tampil);
  const keterangan = el('p', 'text-tinta-3', 'Mencari KBLI yang sesuai…');
  const tunggu = bubble('asisten', keterangan);
  const lambat = setTimeout(() => { keterangan.textContent = 'Menyusun jawaban dari data situs… biasanya 10 sampai 20 detik.'; }, 4000);
  let awal: HTMLElement | null = null;
  try {
    awal = await tanyaAi(t);
    if (!awal) await proses(t);
  } catch {
    bubble('asisten', el('p', '', 'Jawaban gagal dimuat. Periksa koneksi lalu coba lagi.'));
  }
  clearTimeout(lambat);
  tunggu.remove();
  gulir(awal); // jawaban AI dibaca dari atas, rincian data situs di bawahnya
  simpan();
}

function pasang() {
  try {
    const s = JSON.parse(sessionStorage.getItem(SIMPAN) ?? 'null') as { log: string; keadaan: Keadaan | null; riwayat?: typeof riwayat; aiMati?: boolean } | null;
    if (s?.log) { log.innerHTML = s.log; keadaan = s.keadaan; riwayat = s.riwayat ?? []; aiMati = !!s.aiMati; }
  } catch { /* abaikan data rusak */ }
  if (!log.childElementCount) sapa();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = '';
    kirim(v);
  });
  log.addEventListener('toggle', simpan, true);
  log.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-isi], button[data-set], button[data-kode]');
    if (!t) return;
    const { isi, set, kode, label = '' } = t.dataset;
    if (isi) { kirim(isi); return; }
    if (set && keadaan) {
      const [k, v] = set.split('=');
      const s = { ...keadaan, j: { ...keadaan.j, [k]: v } };
      bubble('saya', label);
      jawab(s).then(simpan);
      return;
    }
    if (kode) {
      const kondisi = t.dataset.kondisi ? JSON.parse(t.dataset.kondisi) as Jawaban : keadaan?.j ?? {};
      const s: Keadaan = { kode, j: { ...kondisi, rl: undefined }, kueri: t.dataset.kueri ?? keadaan?.kueri ?? '', lain: keadaan?.lain ?? [], rupiah: keadaan?.rupiah };
      bubble('saya', label);
      jawab(s).then(simpan);
    }
  });
  dialog.querySelector('[data-obrolan-tutup]')!.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-obrolan-ulang]')!.addEventListener('click', () => {
    keadaan = null;
    riwayat = [];
    log.replaceChildren();
    sapa();
    input.focus();
  });
  dialog.addEventListener('close', () => pemicu?.focus());
  // ketuk di luar panel (layar lebar) menutupnya
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}

export function buka(dari: HTMLElement) {
  pemicu = dari;
  if (!siap) { pasang(); siap = true; }
  dialog.showModal();
  gulir();
  if (matchMedia('(pointer: fine)').matches) input.focus();
  muat(); // muat data selagi pengguna mengetik
}
