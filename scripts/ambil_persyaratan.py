#!/usr/bin/env python3
"""Ambil data perizinan per KBLI (ruang lingkup, skala, risiko, persyaratan, kewajiban,
kewenangan, PB UMKU) dari halaman detail KBLI di OSS.

Hanya untuk kode tingkat kelompok (5 digit) dari data/kbli-2025.json. Satu permintaan
per kode dengan jeda, dan kode yang sudah tersimpan dilewati, jadi skrip bisa dihentikan
lalu dilanjutkan.

Pemakaian:
    python3 scripts/ambil_persyaratan.py                 # semua kelompok
    python3 scripts/ambil_persyaratan.py 56101 47111     # kode tertentu
    python3 scripts/ambil_persyaratan.py --ulang 56101   # ambil ulang walau sudah ada
"""
import json
import random
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "persyaratan"
OUT_UMKU = ROOT / "data" / "pb-umku"
DETAIL = "https://oss.go.id/id/kbli/detail/{id}"
JEDA = 1.5  # detik antar permintaan


def unduh(url: str) -> str:
    for coba in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read().decode("utf-8")
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            tunggu = 5 * 2 ** coba
            print(f"  gagal ({e}); coba lagi dalam {tunggu} detik", flush=True)
            time.sleep(tunggu)
    raise RuntimeError(f"gagal mengunduh {url}")


class Payload:
    def __init__(self, html: str):
        potongan = re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)', html, re.S)
        self.s = "".join(json.loads('"' + p + '"') for p in potongan)
        self.b = self.s.encode("utf-8")

    def teks(self, ref: str):
        """Teks panjang disimpan sebagai `<id>:T<panjang-hex>,<isi>`, bersambung tanpa
        pemisah: kecocokan diterima hanya jika panjangnya berakhir di awal potongan berikut."""
        for m in re.finditer(re.escape(ref.encode()) + rb":T([0-9a-f]+),", self.b):
            akhir = m.end() + int(m.group(1), 16)
            if akhir == len(self.b) or re.match(rb"[0-9a-f]{1,4}:", self.b[akhir:akhir + 6]):
                return self.b[m.end():akhir].decode("utf-8")
        return None

    def selesaikan(self, o):
        if isinstance(o, dict):
            return {k: self.selesaikan(v) for k, v in o.items()}
        if isinstance(o, list):
            return [self.selesaikan(v) for v in o]
        if isinstance(o, str) and re.fullmatch(r"\$[0-9a-f]+", o):
            t = self.teks(o[1:])
            if t is None:
                raise ValueError(f"rujukan {o} tidak ditemukan")
            return t
        return o

    def blok_data(self, penanda: str):
        """Semua props `{"data":[...]}` yang memuat `penanda`."""
        hasil = []
        for m in re.finditer(r'\{"data":\[', self.s):
            try:
                obj, _ = json.JSONDecoder().raw_decode(self.s, m.start())
            except json.JSONDecodeError:
                continue
            if penanda in json.dumps(obj, ensure_ascii=False):
                hasil.append(self.selesaikan(obj["data"]))
        return hasil


def ringkas(o):
    """OSS menyimpan teks EN dan ID; untuk sebagian besar data isinya sama persis.
    Bila sama, cukup simpan versi ID."""
    if isinstance(o, dict):
        o = {k: ringkas(v) for k, v in o.items()}
        for kunci in ("localization", "local", "persyaratan"):
            v = o.get(kunci)
            if isinstance(v, dict) and set(v) == {"en", "id"} and v["en"] == v["id"]:
                o[kunci] = {"id": v["id"]}
        return o
    if isinstance(o, list):
        return [ringkas(v) for v in o]
    return o


def simpan_umku(daftar: list) -> list:
    """PB UMKU dipakai banyak KBLI: simpan sekali di data/pb-umku/, KBLI cukup merujuk."""
    OUT_UMKU.mkdir(parents=True, exist_ok=True)
    rujukan = []
    for u in daftar:
        u = ringkas(u)
        f = OUT_UMKU / f"{u['id']}.json"
        teks = json.dumps(u, ensure_ascii=False, indent=1) + "\n"
        if not f.exists() or f.read_text(encoding="utf-8") != teks:
            f.write_text(teks, encoding="utf-8")
        nama = (u.get("localization") or {}).get("id", {}).get("nama_dokumen")
        rujukan.append({"id": u["id"], "kode": u.get("kode"), "nama": nama})
    return rujukan


def ambil(kbli: dict) -> dict:
    url = DETAIL.format(id=kbli["oss_id"])
    p = Payload(unduh(url))
    ruang = p.blok_data('"KbliResikos"')
    umku = p.blok_data('"parameter_kewenangan"')
    if len(ruang) > 1 or len(umku) > 1:
        raise ValueError(f"blok data ganda: ruang lingkup {len(ruang)}, umku {len(umku)}")
    return {
        "kode": kbli["kode"],
        "judul": kbli["judul"],
        "sumber": url,
        "diambil": time.strftime("%Y-%m-%d"),
        "ruang_lingkup": ringkas(ruang[0]) if ruang else [],
        "pb_umku": simpan_umku(umku[0]) if umku else [],
    }


def main():
    args = sys.argv[1:]
    ulang = "--ulang" in args
    kode_dipilih = [a for a in args if a != "--ulang"]
    daftar = json.loads((ROOT / "data" / "kbli-2025.json").read_text(encoding="utf-8"))["kbli"]
    kelompok = [k for k in daftar if k["tingkat"] == "kelompok"]
    if kode_dipilih:
        kelompok = [k for k in kelompok if k["kode"] in kode_dipilih]
    OUT.mkdir(parents=True, exist_ok=True)
    gagal = []
    for i, k in enumerate(kelompok, 1):
        f = OUT / f"{k['kode']}.json"
        if f.exists() and not ulang:
            continue
        try:
            d = ambil(k)
        except Exception as e:  # catat lalu lanjut ke kode berikutnya
            print(f"[{i}/{len(kelompok)}] {k['kode']} GAGAL: {e}", flush=True)
            gagal.append(k["kode"])
            continue
        f.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        n_risiko = sum(len(r.get("KbliResikos") or []) for r in d["ruang_lingkup"])
        print(f"[{i}/{len(kelompok)}] {k['kode']}: {len(d['ruang_lingkup'])} ruang lingkup, "
              f"{n_risiko} baris risiko, {len(d['pb_umku'])} PB UMKU", flush=True)
        time.sleep(JEDA + random.random())
    if gagal:
        print("Gagal:", " ".join(gagal))
        sys.exit(1)


if __name__ == "__main__":
    main()
