// Asisten /tanya/: baca pertanyaan, cari KBLI, lalu susun langkah perizinan dari data panduan dan ringkasan OSS.
import { cariRinci, normal, type Entri } from '../lib/cari-skor';
import { baca, type Bacaan } from '../lib/tanya';
import { cocok, type Jawaban } from '../lib/panduan';
import { LABEL_SKALA, RISIKO, type Risiko, type Skala } from '../lib/risiko';

interface Rujukan { label: string; url: string }
interface Butir { jika: string; teks: string; rinci: string; dasar: Rujukan[] }
interface Pertanyaan { kunci: string; label: string; pilihan: { nilai: string; label: string }[] }
interface Dasar {
  pertanyaan: Pertanyaan[];
  bentuk: Butir[]; nib: Butir[]; lokasi: Butir[]; lingkungan: Butir[]; bangunan: Butir[];
  risiko: Record<Risiko, string> & { dasar: Rujukan[] };
  skala: { teks: string; dasar: Rujukan[] };
}
interface Grup { skala: Skala[]; risiko: Risiko; perizinan: string; persyaratan: string[]; kewajiban: string[] }
interface DataKbli { kode: string; judul: string; kbli: string; panduan: string; oss: string; rl: { nama: string; grup: Grup[] }[] }

const form = document.querySelector<HTMLFormElement>('[data-tanya]');
const hasil = document.querySelector<HTMLElement>('[data-hasil]');

/** Buat elemen: el('p', 'kelas', 'teks atau anak') */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, kelas = '', ...isi: (Node | string | null | false)[]) {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  for (const x of isi) if (x) e.append(x);
  return e;
}
const tautan = (href: string, teks: string, kelas = 'tautan') => Object.assign(el('a', kelas, teks), { href });

let indeks: Entri[] | null = null;
let dasar: Dasar | null = null;
const json = async <T,>(u: string): Promise<T> => (await fetch(u)).json() as Promise<T>;

async function muat() {
  if (!indeks) {
    const [semua, peta, d] = await Promise.all([
      json<Entri[]>('/cari.json'),
      json<Record<string, string>>('/panduan/daftar.json'),
      json<Dasar>('/tanya/dasar.json'),
    ]);
    indeks = semua.filter((e) => e[0] in peta);
    dasar = d;
  }
  return { indeks, dasar: dasar! };
}

/** Butir yang berlaku. Butir yang bergantung pada kondisi yang belum dijawab tidak ditampilkan. */
function berlaku(l: Butir[], j: Jawaban) {
  const kurang = new Set<string>();
  const ada = l.filter((b) => {
    const kunci = b.jika ? b.jika.split(';').map((s) => s.split('=')[0]) : [];
    const belum = kunci.filter((k) => !j[k]);
    belum.forEach((k) => kurang.add(k));
    return !belum.length && cocok(b.jika, j);
  });
  return { ada, kurang: [...kurang] };
}

function daftarButir(l: Butir[]) {
  return el('ul', 'divide-y divide-garis', ...l.map((b) => el('li', 'py-3 first:pt-0 last:pb-0',
    el('p', '', b.teks),
    el('p', 'mt-1 text-sm text-tinta-3', ...b.dasar.flatMap((r, i) => [i ? '; ' : '', tautan(r.url, r.label)]),
      b.rinci ? ' · ' : '', b.rinci ? tautan(b.rinci, 'Rincian di halaman persyaratan dasar') : ''),
  )));
}

function langkah(no: number, judul: string, ...isi: (Node | string | null | false)[]) {
  return el('section', 'overflow-hidden rounded-2xl bg-putih ring-1 ring-garis',
    el('h3', 'flex items-center gap-3 border-b border-garis bg-utama-muda/60 px-5 py-3.5 font-bold',
      el('span', 'grid size-7 shrink-0 place-items-center rounded-full bg-utama text-sm text-white', String(no)), judul),
    el('div', 'space-y-4 px-5 py-4', ...isi));
}

function catatanKurang(kurang: string[], d: Dasar) {
  if (!kurang.length) return null;
  const label = kurang.map((k) => d.pertanyaan.find((p) => p.kunci === k)?.label.replace(/\?$/, '').toLowerCase() ?? k);
  return el('p', 'rounded-lg bg-kertas px-4 py-3 text-sm text-tinta-2', `Pilih kondisi di atas (${label.join('; ')}) untuk melihat butir lainnya.`);
}

const skalaTeks = (s: Skala[]) => `Usaha ${s.map((x) => LABEL_SKALA[x].toLowerCase()).join(', ')}`;

function susun(k: DataKbli, j: Jawaban, b: Bacaan, lain: Entri[], d: Dasar, ulang: (j: Jawaban, kode?: string) => void) {
  const q = new URLSearchParams(Object.entries(j).filter(([, v]) => v) as [string, string][]);
  const panduan = `${k.panduan}${q.size ? `?${q}` : ''}`;

  // Kondisi: dibaca dari pertanyaan, bisa diubah lewat pilihan.
  const pertanyaan: Pertanyaan[] = [
    ...(k.rl.length > 1 ? [{ kunci: 'rl', label: 'Kegiatan usaha', pilihan: k.rl.map((r, i) => ({ nilai: String(i), label: r.nama })) }] : []),
    ...d.pertanyaan,
  ];
  const kondisi = el('div', 'grid gap-3 sm:grid-cols-2', ...pertanyaan.map((p) => {
    const s = el('select', 'mt-1 min-h-11 w-full rounded-lg border border-garis bg-putih px-3 text-sm');
    s.append(el('option', '', 'Belum dipilih'));
    (s.firstChild as HTMLOptionElement).value = '';
    for (const o of p.pilihan) s.append(Object.assign(el('option', '', o.label), { value: o.nilai, selected: j[p.kunci] === o.nilai }));
    s.addEventListener('change', () => ulang({ ...j, [p.kunci]: s.value || undefined }, k.kode));
    const id = `kondisi-${p.kunci}`;
    s.id = id;
    return el('div', '', Object.assign(el('label', 'text-sm font-semibold', p.label), { htmlFor: id }), s);
  }));
  const terbaca = b.rupiah ? el('p', 'text-sm text-tinta-2', `Modal yang terbaca: Rp${b.rupiah.toLocaleString('id-ID')}. ${d.skala.teks}`) : null;

  const bentuk = berlaku(d.bentuk, j);
  const lok = berlaku([...d.lokasi, ...d.lingkungan, ...d.bangunan], j);

  // Persyaratan KBLI untuk ruang lingkup dan skala yang dipilih.
  const rl = k.rl[Number(j.rl ?? 0)] ?? k.rl[0];
  const grup = rl.grup.filter((g) => !j.skala || g.skala.includes(j.skala as Skala));
  const blokKbli = grup.map((g) => el('div', 'space-y-3',
    el('div', 'flex flex-wrap items-center gap-2',
      el('span', 'font-semibold', skalaTeks(g.skala)),
      el('span', `rounded-full px-2.5 py-0.5 text-sm font-semibold ${RISIKO[g.risiko].kelasMuda}`, `Risiko ${RISIKO[g.risiko].label.toLowerCase()}`)),
    el('p', '', `Perizinan: ${g.perizinan}. ${d.risiko[g.risiko]}`),
    g.persyaratan.length ? el('div', '', el('p', 'font-semibold', 'Persyaratan yang harus dipenuhi'), el('ul', 'mt-1 list-disc space-y-1 pl-5', ...g.persyaratan.map((t) => el('li', '', t)))) : null,
    g.kewajiban.length ? el('div', '', el('p', 'font-semibold', 'Kewajiban setelah izin terbit'), el('ul', 'mt-1 list-disc space-y-1 pl-5', ...g.kewajiban.map((t) => el('li', '', t)))) : null,
  ));

  const hasilBaru = el('div', 'space-y-5',
    el('div', 'rounded-2xl bg-putih p-5 ring-1 ring-garis',
      el('p', 'text-sm text-tinta-3', 'KBLI yang paling sesuai'),
      el('h2', 'mt-1 text-xl font-bold', el('span', 'kode text-utama', k.kode), ' ', k.judul),
      el('p', 'mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm',
        tautan(panduan, `Panduan lengkap KBLI ${k.kode}`), tautan(k.kbli, `Halaman KBLI ${k.kode}`), Object.assign(tautan(k.oss, `KBLI ${k.kode} di OSS`), { rel: 'noopener' })),
      lain.length ? el('div', 'mt-4', el('p', 'text-sm text-tinta-3', 'Bukan ini? Pilih KBLI lain:'),
        el('div', 'mt-2 flex flex-wrap gap-2', ...lain.map((e) => {
          const t = el('button', 'rounded-full bg-kertas px-3 py-1.5 text-left text-sm ring-1 ring-garis hover:ring-utama', `${e[0]} ${e[1]}`);
          t.type = 'button';
          t.addEventListener('click', () => ulang({ ...j, rl: undefined }, e[0]));
          return t;
        }))) : null),
    el('div', 'rounded-2xl bg-putih p-5 ring-1 ring-garis',
      el('h2', 'font-bold', 'Kondisi usaha Anda'),
      el('p', 'mt-1 mb-4 text-sm text-tinta-2', 'Terbaca dari pertanyaan Anda. Ubah bila belum tepat; jawaban di bawah ikut menyesuaikan.'),
      kondisi, terbaca),
    el('h2', 'pt-2 text-xl font-bold', 'Langkah perizinannya'),
    langkah(1, 'Tentukan bentuk usaha', bentuk.ada.length ? daftarButir(bentuk.ada) : null, catatanKurang(bentuk.kurang, d)),
    langkah(2, 'Daftarkan usaha untuk mendapat NIB', daftarButir(d.nib)),
    langkah(3, 'Penuhi persyaratan dasar (lokasi, lingkungan, bangunan)', lok.ada.length ? daftarButir(lok.ada) : null, catatanKurang(lok.kurang, d)),
    langkah(4, `Penuhi persyaratan KBLI ${k.kode}`,
      k.rl.length > 1 ? el('p', 'text-sm text-tinta-2', `Kegiatan: ${rl.nama}`) : null,
      ...blokKbli,
      !j.skala ? catatanKurang(['skala'], d) : null,
      el('p', 'text-sm text-tinta-3', 'Ringkasan dari OSS. Teks lengkap dan teks asli OSS ada di ', tautan(panduan, `panduan KBLI ${k.kode}`), '. ',
        ...d.risiko.dasar.flatMap((r) => [tautan(r.url, r.label)]))),
  );
  hasil!.replaceChildren(hasilBaru);
}

if (form && hasil) {
  const input = form.querySelector<HTMLInputElement>('input')!;
  let terakhir: { b: Bacaan; daftar: Entri[] } | null = null;

  const tampilKbli = async (j: Jawaban, kode: string) => {
    const { dasar: d } = await muat();
    const k = await json<DataKbli>(`/tanya/kbli/${kode}.json`);
    // Ruang lingkup yang namanya disebut di pertanyaan, mis. "restoran" -> ruang lingkup "Restoran".
    if (j.rl === undefined && k.rl.length > 1) {
      const kata = terakhir!.b.kueri.split(' ').filter((x) => x.length >= 4);
      const i = k.rl.findIndex((r) => kata.some((x) => ` ${normal(r.nama)} `.includes(` ${x}`)));
      if (i >= 0) j = { ...j, rl: String(i) };
    }
    const lain = terakhir!.daftar.filter((e) => e[0] !== kode).slice(0, 4);
    susun(k, j, terakhir!.b, lain, d, (j2, kode2) => tampilKbli(j2, kode2 ?? kode));
  };

  const jalankan = async (pertanyaan: string, gulir = true) => {
    const teks = pertanyaan.trim();
    if (!teks) return;
    hasil.replaceChildren(el('p', 'text-tinta-2', 'Menyusun jawaban…'));
    const { indeks: ind } = await muat();
    const b = baca(teks);
    const { hasil: daftar, longgar } = cariRinci(ind, b.kueri || teks, 5);
    history.replaceState(null, '', `?q=${encodeURIComponent(teks)}`);
    terakhir = { b, daftar };
    const j: Jawaban = { modal: b.modal, skala: b.skala, lokasi: b.lokasi, bangun: b.bangun };
    if (!daftar.length || longgar) {
      // Hanya sebagian kata yang cocok: jangan menebak, tawarkan pilihan.
      hasil.replaceChildren(el('div', 'rounded-2xl bg-putih p-5 ring-1 ring-garis',
        el('p', 'font-semibold', 'Jenis usahanya belum dikenali dengan pasti.'),
        el('p', 'mt-1 text-tinta-2', 'Tulis jenis usahanya dengan kata lain, misalnya "warung makan", "toko bangunan", atau "bengkel motor". Anda juga bisa mencarinya di ',
          tautan('/panduan/', 'daftar panduan izin usaha per KBLI'), '.'),
        daftar.length ? el('div', 'mt-4', el('p', 'text-sm text-tinta-3', 'Mungkin salah satu ini:'),
          el('div', 'mt-2 flex flex-wrap gap-2', ...daftar.map((e) => {
            const t = el('button', 'rounded-full bg-kertas px-3 py-1.5 text-left text-sm ring-1 ring-garis hover:ring-utama', `${e[0]} ${e[1]}`);
            t.type = 'button';
            t.addEventListener('click', () => tampilKbli(j, e[0]));
            return t;
          }))) : null));
      return;
    }
    await tampilKbli(j, daftar[0][0]);
    if (gulir) hasil.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };

  form.addEventListener('submit', (e) => { e.preventDefault(); jalankan(input.value); });
  document.querySelectorAll<HTMLButtonElement>('[data-isi]').forEach((t) => t.addEventListener('click', () => {
    input.value = t.dataset.isi!;
    jalankan(input.value);
  }));
  const awal = new URLSearchParams(location.search).get('q');
  if (awal) { input.value = awal; jalankan(awal, false); }
}
