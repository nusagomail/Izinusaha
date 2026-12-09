#!/usr/bin/env python3
"""Ambil daftar lengkap KBLI 2025 dari halaman pencarian OSS (oss.go.id).

Halaman pencarian OSS menyertakan datanya di HTML (payload React Server Components).
Parameter `[p]=N` menampilkan 10 x N entri sekaligus, jadi satu permintaan cukup
untuk seluruh daftar. Skrip ini hanya membuat SATU permintaan ke OSS.

Pemakaian:
    python3 scripts/ambil_kbli.py            # unduh dari OSS lalu tulis data/
    python3 scripts/ambil_kbli.py file.html  # pakai HTML yang sudah diunduh
"""
import csv
import datetime
import json
import re
import sys
import urllib.request
from pathlib import Path

URL = "https://oss.go.id/id/pencarian?tab=kbli&q=&%5Bp%5D={halaman}&category="
DETAIL = "https://oss.go.id/id/kbli/detail/{id}"
TINGKAT = {2: "golongan pokok", 3: "golongan", 4: "subgolongan", 5: "kelompok"}
ROOT = Path(__file__).resolve().parent.parent


def unduh(halaman: int) -> str:
    req = urllib.request.Request(URL.format(halaman=halaman), headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=180) as r:
        return r.read().decode("utf-8")


def payload(html: str) -> bytes:
    potongan = re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)', html, re.S)
    return "".join(json.loads('"' + p + '"') for p in potongan).encode("utf-8")


def teks_rujukan(b: bytes, ref: str):
    """Teks panjang disimpan terpisah sebagai `<id>:T<panjang-hex>,<isi>`. Potongan-potongan
    itu bersambung tanpa pemisah, jadi kecocokan diterima hanya jika panjangnya berakhir
    tepat di awal potongan berikutnya."""
    for m in re.finditer(re.escape(ref.encode()) + rb":T([0-9a-f]+),", b):
        akhir = m.end() + int(m.group(1), 16)
        if akhir == len(b) or re.match(rb"[0-9a-f]{1,4}:", b[akhir:akhir + 6]):
            return b[m.end():akhir].decode("utf-8")
    return None


def urai(html: str):
    b = payload(html)
    s = b.decode("utf-8")
    pola = r'\{"id":"[0-9a-f-]{36}","kode":"\d{2,5}","version":"\d+","tab":"kbli","title":'
    hasil = []
    for m in re.finditer(pola, s):
        obj, _ = json.JSONDecoder().raw_decode(s, m.start())
        for f in ("title", "description"):
            v = obj.get(f)
            if isinstance(v, str) and re.fullmatch(r"\$[0-9a-f]+", v):
                obj[f] = teks_rujukan(b, v[1:])
                if obj[f] is None:
                    raise SystemExit(f"Rujukan teks {v} untuk KBLI {obj['kode']} tidak ditemukan")
        hasil.append(obj)
    return hasil


def main():
    if len(sys.argv) > 1:
        html = Path(sys.argv[1]).read_text(encoding="utf-8")
    else:
        # minta jauh lebih banyak dari jumlah KBLI; bila hasilnya penuh, minta lagi lebih banyak
        halaman = 300
        while True:
            html = unduh(halaman)
            if len(urai(html)) < 10 * halaman:
                break
            halaman *= 2

    data = urai(html)
    baris = []
    for x in data:
        kode = x["kode"]
        baris.append({
            "kode": kode,
            "tingkat": TINGKAT[len(kode)],
            "induk": kode[:-1] if len(kode) > 2 else None,
            "judul": x["title"].strip(),
            "uraian": (x["description"] or "").strip(),
            "versi": x["version"],
            "oss_id": x["id"],
            "sumber": DETAIL.format(id=x["id"]),
        })
    baris.sort(key=lambda r: (r["kode"].ljust(5, " ")))

    # pemeriksaan dasar
    kode = {r["kode"] for r in baris}
    assert len(kode) == len(baris), "ada kode ganda"
    yatim = [r["kode"] for r in baris if r["induk"] and r["induk"] not in kode]
    assert not yatim, f"kode tanpa induk: {yatim}"
    assert all(r["versi"] == "2025" for r in baris), "ada versi selain 2025"

    out = ROOT / "data"
    out.mkdir(exist_ok=True)
    meta = {
        "sumber": "https://oss.go.id/id/pencarian?tab=kbli",
        "diambil": datetime.date.today().isoformat(),
        "jumlah": len(baris),
        "per_tingkat": {t: sum(1 for r in baris if r["tingkat"] == t) for t in TINGKAT.values()},
        "catatan": "Kategori (huruf A, B, ...) tidak tersedia di data OSS ini.",
    }
    (out / "kbli-2025.json").write_text(
        json.dumps({"meta": meta, "kbli": baris}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    with open(out / "kbli-2025.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=list(baris[0].keys()))
        w.writeheader()
        w.writerows(baris)
    print(json.dumps(meta, ensure_ascii=False, indent=1))
    kosong = [r["kode"] for r in baris if not r["uraian"]]
    if kosong:
        print("Uraian kosong di OSS:", kosong)


if __name__ == "__main__":
    main()
