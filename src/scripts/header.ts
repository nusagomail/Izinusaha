// Panel header: fokus ke kolom cari saat panel Cari dibuka; tutup dengan Escape atau klik di luar panel.
const wadah = document.querySelector<HTMLElement>('[data-header]');
if (wadah) {
  const panel = [...wadah.querySelectorAll<HTMLDetailsElement>('details')];
  const tutup = (kecuali?: HTMLDetailsElement) => panel.forEach((d) => d !== kecuali && (d.open = false));
  panel.forEach((d) =>
    d.addEventListener('toggle', () => {
      if (!d.open) return;
      tutup(d); // cadangan untuk peramban yang belum mendukung <details name>
      d.querySelector<HTMLInputElement>('input[type=search]')?.focus();
    }),
  );
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const buka = panel.find((d) => d.open);
    if (buka) { buka.open = false; buka.querySelector('summary')?.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (!wadah.contains(e.target as Node)) tutup();
  });
}
