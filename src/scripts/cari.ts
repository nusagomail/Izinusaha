// Pencarian KBLI di peramban. Indeks (/cari.json) baru diunduh saat kolom pencarian dipakai.
type Entri = [kode: string, judul: string, ruangLingkup: string];

const normal = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ');

function skor(e: Entri, kata: string[], q: string): number {
  const [kode, judul, rl] = e;
  if (/^\d+$/.test(q)) return kode.startsWith(q) ? 100 - kode.length : -1;
  const teks = normal(`${judul} ${rl}`);
  if (!kata.every((k) => teks.includes(k))) return -1;
  let s = kode.length * 2; // utamakan tingkat kelompok (5 digit)
  if (normal(rl).includes(kata.join(' '))) s += 20;
  if (normal(judul).startsWith(kata[0])) s += 10;
  return s;
}

function pasang(wadah: HTMLElement) {
  const input = wadah.querySelector<HTMLInputElement>('input')!;
  const daftar = wadah.querySelector<HTMLUListElement>('[role=listbox]')!;
  const status = wadah.querySelector<HTMLElement>('[role=status]')!;
  const kosong = wadah.querySelector<HTMLElement>('[data-kosong]')!;
  let indeks: Entri[] | null = null;
  let aktif = -1;

  const muat = async () => {
    if (indeks) return indeks;
    indeks = (await (await fetch('/cari.json')).json()) as Entri[];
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
    const kata = q.split(/\s+/);
    const hasil = data
      .map((e) => [e, skor(e, kata, q)] as const)
      .filter(([, s]) => s >= 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
    daftar.replaceChildren(
      ...hasil.map(([[kode, judul, rl]], i) => {
        const li = document.createElement('li');
        li.id = `hasil-${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        const a = document.createElement('a');
        a.href = `/kbli/${kode}/`;
        a.tabIndex = -1;
        a.className = 'flex gap-4 px-4 py-3';
        const k = document.createElement('span');
        k.className = 'kode w-14 shrink-0 font-bold text-utama';
        k.textContent = kode;
        const t = document.createElement('span');
        t.className = 'min-w-0';
        t.textContent = judul;
        if (rl) {
          const r = document.createElement('span');
          r.className = 'block text-sm text-tinta-3';
          r.textContent = rl;
          t.append(r);
        }
        a.append(k, t);
        li.append(a);
        return li;
      }),
    );
    daftar.hidden = hasil.length === 0;
    input.setAttribute('aria-expanded', String(hasil.length > 0));
    const pesan = 'Tidak ada KBLI yang cocok. Coba kata lain atau ketik kode KBLI.';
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
