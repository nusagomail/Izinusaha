// Panduan: tampilkan hanya butir yang sesuai jawaban; jawaban disimpan di URL agar bisa dibagikan.
import { cocok, type Jawaban } from '../lib/panduan';

const form = document.querySelector<HTMLFormElement>('[data-panduan]');
if (form) {
  const params = new URLSearchParams(location.search);
  for (const [k, v] of params) {
    const r = form.querySelector<HTMLInputElement>(`input[name="${CSS.escape(k)}"][value="${CSS.escape(v)}"]`);
    if (r) r.checked = true;
  }
  const terapkan = () => {
    const data = new FormData(form);
    const jawaban: Jawaban = {};
    const q = new URLSearchParams();
    for (const [k, v] of data) {
      jawaban[k] = String(v);
      q.set(k, String(v));
    }
    document.querySelectorAll<HTMLElement>('[data-jika]').forEach((el) => {
      el.hidden = !cocok(el.dataset.jika, jawaban);
    });
    const s = q.toString();
    history.replaceState(null, '', s ? `?${s}` : location.pathname);
  };
  form.addEventListener('change', terapkan);
  form.addEventListener('reset', () => setTimeout(terapkan));
  terapkan();
  document.querySelectorAll<HTMLButtonElement>('[data-cetak]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', () => print());
  });
}
