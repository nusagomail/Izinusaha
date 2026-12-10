"""Padanan KBLI 2020 -> KBLI 2025 dari publikasi BPS "Tabel Konversi KBLI 2020—2025" (Volume 2, 2026).

Masukan: teks publikasi (hasil `pdftotext -raw` dari PDF BPS, atau salinan teksnya).
Keluaran: data/kbli-2020-2025.json.

Lampiran 5 (2020 -> 2025) dan Lampiran 10 (2025 -> 2020) dibaca terpisah lalu dicocokkan: skrip berhenti bila
pasangannya tidak sama persis, bila jumlah kode 2020 bukan 1.789 (Tabel 1 publikasi), atau bila ada kode 2025 yang
tidak ada di data/kbli-2025.json.

    python3 -I scripts/olah_konversi.py /path/ke/tabel-konversi.txt
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SUMBER = {
    'judul': 'Tabel Konversi Klasifikasi Baku Lapangan Usaha Indonesia (KBLI) 2020—2025, Volume 2, 2026',
    'penerbit': 'Badan Pusat Statistik',
    'katalog': '1302033',
    'lampiran': 'Lampiran 5 (KBLI 2020—2025) dan Lampiran 10 (KBLI 2025—2020), tingkat kelompok',
    'url': 'https://www.bps.go.id/id/publication/2026/04/22/909d503355d2b7664e43dea8/tabel-konversi-kbli-2020---kbli-2025.html',
}
JUMLAH_2020 = 1789  # Tabel 1 publikasi: kelompok (5 digit) KBLI 2020
KEPALA = re.compile(r'(2020|2025) Judul KBLI (2020|2025) KBLI (2020|2025) Judul KBLI (2020|2025)')


def bagian(baris, awal, akhir=None):
    i = next(n for n, l in enumerate(baris) if l.strip() == awal)
    j = next((n for n, l in enumerate(baris) if n > i and akhir and l.strip().startswith(akhir)), len(baris))
    isi = []
    for l in baris[i + 1:j]:
        l = l.replace('https://www.bps.go.id', '').strip()
        if not l or re.fullmatch(r'\d{1,3}', l) or l in ('KBLI', '(1) (2) (3) (4)') or KEPALA.fullmatch(l):
            continue
        isi.append(l)
    teks = ' '.join(isi)
    # judul yang memuat kode KBLI ("... Tersebut Dalam 47911 S.D. 47913") tidak boleh terbaca sebagai sel baru
    teks = re.sub(r'(Dalam\s+)(\d{5})(\s+S\.?\s*D\.?\s+)(\d{5})', r'\1#\2\3#\4', teks)
    bagian_ = re.split(r'(?<![\d.#])(\d{5})(?![\d.])', teks)
    sel = [(bagian_[k], re.sub(r'\s+', ' ', bagian_[k + 1]).replace('#', '').strip()) for k in range(1, len(bagian_), 2)]
    if len(sel) % 2:
        sys.exit(f'{awal}: jumlah sel ganjil ({len(sel)})')
    return [(sel[k], sel[k + 1]) for k in range(0, len(sel), 2)]


def main():
    baris = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8').split('\n')
    l5 = bagian(baris, 'Lampiran 5 Tabel Konversi Kelompok KBLI 2020—2025', 'LAMPIRAN 6-10')
    l10 = bagian(baris, 'Lampiran 10 Tabel Konversi Kelompok KBLI 2025—2020')
    p5 = {(a[0], b[0]) for a, b in l5}
    p10 = {(b[0], a[0]) for a, b in l10}
    if p5 != p10:
        sys.exit(f'Lampiran 5 dan 10 berbeda: {sorted(p5 ^ p10)[:20]}')
    judul = {}
    for a, _ in l5:
        judul.setdefault(a[0], a[1])
    if len(judul) != JUMLAH_2020:
        sys.exit(f'Jumlah kode 2020 {len(judul)}, seharusnya {JUMLAH_2020}')
    kbli = json.loads((ROOT / 'data/kbli-2025.json').read_text(encoding='utf-8'))
    baris25 = kbli if isinstance(kbli, list) else kbli.get('kbli', [])
    k25 = {k['kode'] for k in baris25 if len(k['kode']) == 5}
    asing = sorted({b for _, b in p5} - k25)
    if asing:
        sys.exit(f'Kode 2025 tidak ada di data/kbli-2025.json: {asing}')
    tanpa = sorted(k25 - {b for _, b in p5})
    if tanpa:
        sys.exit(f'Kode 2025 tanpa padanan: {tanpa}')
    ke = {}
    for a, b in sorted(p5):
        ke.setdefault(a, []).append(b)
    keluar = {
        'sumber': SUMBER,
        'kbli2020': {k: {'judul': judul[k], 'ke': ke[k]} for k in sorted(ke)},
    }
    (ROOT / 'data/kbli-2020-2025.json').write_text(json.dumps(keluar, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{len(ke)} kode KBLI 2020, {len(p5)} pasangan, {len(k25)} kode KBLI 2025')


if __name__ == '__main__':
    main()
