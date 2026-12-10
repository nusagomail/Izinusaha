#!/usr/bin/env python3
"""Ambil kategori KBLI 2025 (huruf A-V) dari Peraturan BPS Nomor 7 Tahun 2025 di JDIH BPS.

Data OSS tidak memuat kategori. Skrip ini:
1. mencari Peraturan BPS 7/2025 di jdih.bps.go.id dan mengunduh PDF-nya (sementara, tidak disimpan di repo);
2. membaca nama kategori dari Pasal 3 dan pembagian golongan pokok per kategori dari Lampiran;
3. mencocokkan semua kode di Lampiran dengan data/kbli-2025.json (harus sama persis);
4. menulis data/kbli-kategori.json.

Butuh `pdftotext` (poppler-utils).
"""
import json
import re
import subprocess
import sys
import tempfile
import time
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KELUAR = ROOT / "data" / "kbli-kategori.json"
CARI = "https://jdih.bps.go.id/public/dokumen-hukum?search=klasifikasi+baku+lapangan+usaha&docType=peraturan&subType=perban"
UA = {"User-Agent": "izinusaha-pengambil-data/1.0"}


def unduh(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=300) as r:
        return r.read()


def cari_peraturan() -> tuple[str, str]:
    html = unduh(CARI).decode("utf-8", "ignore")
    for m in re.finditer(r'href="(https://jdih\.bps\.go\.id/public/dokumen-hukum/eyJ[^"]+)"[^>]*>(.*?)</a>', html, re.S):
        judul = re.sub(r"<[^>]+>|\s+", " ", m.group(2))
        if "Nomor 7 Tahun 2025" in judul:
            time.sleep(1)
            detail = unduh(m.group(1)).decode("utf-8", "ignore")
            dl = re.search(r'https://jdih\.bps\.go\.id/public/dokumen-hukum/download/[^"]+', detail)
            if dl:
                return m.group(1), dl.group(0)
    sys.exit("Peraturan BPS 7/2025 tidak ditemukan di JDIH BPS")


def nama_kategori(teks: str) -> dict[str, str]:
    """Pasal 3 ayat (1): 'a. A Pertanian, Kehutanan, dan Perikanan;' (bisa terbungkus beberapa baris)."""
    awal = teks.index("memuat")
    akhir = teks.index("tercantum", awal)
    blok = re.sub(r"\n\s*-\s*\d+\s*-\s*\n", "\n", teks[awal:akhir])
    blok = re.sub(r"\s+", " ", blok)
    hasil = {}
    for m in re.finditer(r"\b[a-v]\.\s+([A-V])\s+(.*?)(?=\s[a-v]\.\s+[A-V]\s|\(2\)|$)", blok):
        nama = re.sub(r"[;,.]?\s*(dan)?\s*$", "", m.group(2).strip()).strip().rstrip(".")
        hasil[m.group(1)] = nama
    return hasil


def peta_lampiran(baris: list[str]) -> tuple[dict[str, str], set[str]]:
    mulai = max(i for i, b in enumerate(baris) if b.strip() == "KLASIFIKASI BAKU LAPANGAN USAHA INDONESIA")
    kat = None
    peta: dict[str, str] = {}
    kode: set[str] = set()
    for b in baris[mulai:]:
        m = re.match(r"^\s{0,8}([A-V])\s{2,}[A-Z][A-Z ,;/\-()]+$", b)
        if m:
            kat = m.group(1)
            continue
        m = re.match(r"^\s{0,8}(\d{2,5})\s+[A-Z(][A-Z0-9 ,;/\-().&'’]+$", b)
        if m:
            k = m.group(1)
            kode.add(k)
            if len(k) == 2:
                peta.setdefault(k, kat)
    return peta, kode


def main() -> None:
    detail, url = cari_peraturan()
    with tempfile.TemporaryDirectory() as tmp:
        pdf = Path(tmp) / "perban7-2025.pdf"
        pdf.write_bytes(unduh(url))
        txt = Path(tmp) / "perban7-2025.txt"
        subprocess.run(["pdftotext", "-layout", str(pdf), str(txt)], check=True)
        teks = txt.read_text("utf-8")
    nama = nama_kategori(teks)
    peta, kode = peta_lampiran(teks.split("\n"))

    data = json.loads((ROOT / "data" / "kbli-2025.json").read_text("utf-8"))["kbli"]
    oss = {k["kode"] for k in data}
    if kode != oss:
        sys.exit(f"Kode Lampiran BPS tidak sama dengan data OSS: BPS-OSS {sorted(kode - oss)[:10]}, OSS-BPS {sorted(oss - kode)[:10]}")
    pokok = {k["kode"] for k in data if k["tingkat"] == "golongan pokok"}
    if set(peta) != pokok or None in peta.values():
        sys.exit("Tidak semua golongan pokok mendapat kategori")
    if sorted(nama) != sorted(set(peta.values())) or len(nama) != 22:
        sys.exit(f"Nama kategori Pasal 3 tidak cocok dengan Lampiran: {sorted(nama)}")

    kategori = []
    for huruf in sorted(nama):
        gp = sorted(k for k, v in peta.items() if v == huruf)
        kategori.append({"kode": huruf, "judul": nama[huruf], "golonganPokok": gp})
    hasil = {
        "meta": {
            "sumber": "Peraturan Badan Pusat Statistik Nomor 7 Tahun 2025 tentang Klasifikasi Baku Lapangan Usaha Indonesia",
            "url": detail,
            "diambil": date.today().isoformat(),
            "catatan": "Nama kategori dari Pasal 3 ayat (1); pembagian golongan pokok dari Lampiran. Semua kode di Lampiran "
            "sama dengan data OSS (data/kbli-2025.json).",
        },
        "kategori": kategori,
    }
    KELUAR.write_text(json.dumps(hasil, ensure_ascii=False, indent=2) + "\n", "utf-8")
    print(f"{len(kategori)} kategori, {len(peta)} golongan pokok -> {KELUAR.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
