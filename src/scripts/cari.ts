// Pencarian KBLI di peramban. Indeks (/cari.json) baru diunduh saat kolom pencarian dipakai.
import { bersihkan, cari, dariKodeLama, normal, type Entri } from '../lib/cari-skor';

function pasang(wadah: HTMLElement) {
  const input = wadah.querySelector<HTMLInputElement>('input')!;
  const daftar = wadah.querySelector<HTMLUListElement>('[role=listbox]')!;
  const status = wadah.querySelector<HTMLElement>('[role=status]')!;
  const kosong = wadah.querySelector<HTMLElement>('[data-kosong]')!;
  let indeks: Entri[] | null = null;
  let aktif = -1;
  const panduan = wadah.dataset.tujuan === 'panduan';
  let tujuan: Record<string, string> | null = null;

  const muat = async () => {
    if (indeks) return indeks;
    const semua = (await (await fetch('/cari.json')).json()) as Entri[];
    if (panduan) {
      tujuan = (await (await fetch('/panduan/daftar.json')).json()) as Record<string, string>;
      indeks = semua.filter((e) => e[0] in tujuan!);
    } else indeks = semua;
    return indeks;
  };

  const pilih = (i: number) => {
    const opsi = [...daftar.querySelectorAll<HTMLElement>('[role=option]')];
    aktif = Math.max(-1, Math.min(i, opsi.length - 1));
    opsi.forEach((o, j) => o.setAttribute('aria-selected', String(j === aktif)));
    input.setAttribute('aria-activedescendant', aktif >= 0 ? opsi[aktif].id : '');
  };

  const tampil = async () => {
    const q = normal(input.value).trim();
    if (!q) {
      daftar.hidden = true;
      daftar.replaceChildren();
      input.setAttribute('aria-expanded', 'false');
      status.textContent = '';
      kosong.hidden = true;
      return;
    }
    const data = await muat();
    const hasil = cari(data, q);
    daftar.replaceChildren(
      ...hasil.map((e, i) => {
        const [kode, judul, rl, sin] = e;
        const li = document.createElement('li');
        li.id = `${daftar.id}-${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        const a = document.createElement('a');
        a.href = tujuan?.[kode] ?? `/kbli/${kode}/`;
        a.tabIndex = -1;
        a.className = 'flex gap-4 px-4 py-3';
        const k = document.createElement('span');
        k.className = 'kode w-14 shrink-0 font-bold text-utama';
        k.textContent = kode;
        const t = document.createElement('span');
        t.className = 'min-w-0';
        t.textContent = judul;
        // tampilkan istilah sehari-hari yang cocok, bila ada; selain itu ruang lingkupnya
        const inti = bersihkan(q);
        const cocok = sin.split('; ').find((x) => normal(x).includes(inti));
        const ket = dariKodeLama(e, q) ? `Padanan kode lama ${q} (KBLI 2020)` : cocok ? `Termasuk: ${cocok}` : rl;
        if (ket) {
          const r = document.createElement('span');
          r.className = 'block text-sm text-tinta-3';
          r.textContent = ket;
          t.append(r);
        }
        a.append(k, t);
        li.append(a);
        return li;
      }),
    );
    daftar.hidden = hasil.length === 0;
    input.setAttribute('aria-expanded', String(hasil.length > 0));
    const pesan = panduan
      ? 'Tidak ada panduan yang cocok. Coba kata lain, atau cari di daftar KBLI: tidak semua KBLI punya data perizinan di OSS.'
      : 'Tidak ada KBLI yang cocok. Coba kata lain, atau ketik kode KBLI 2025 atau kode lama KBLI 2020.';
    status.textContent = hasil.length ? `${hasil.length} hasil teratas` : pesan;
    kosong.textContent = pesan;
    kosong.hidden = hasil.length > 0;
    pilih(-1);
  };

  input.addEventListener('focus', () => void muat(), { once: true });
  input.addEventListener('input', () => void tampil());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); pilih(aktif + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); pilih(aktif - 1); }
    else if (e.key === 'Enter') {
      const a = daftar.querySelectorAll<HTMLAnchorElement>('a')[Math.max(aktif, 0)];
      if (a) { e.preventDefault(); location.href = a.href; }
    } else if (e.key === 'Escape') { input.value = ''; void tampil(); }
  });
}

document.querySelectorAll<HTMLElement>('[data-cari]').forEach(pasang);
