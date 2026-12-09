#!/usr/bin/env python3
"""Ambil data resmi peraturan dari JDIH Kementerian Sekretariat Negara (jdih.setneg.go.id).

Membaca daftar kurasi `data/peraturan-daftar.json`, lalu untuk setiap peraturan mengambil judul, tanggal,
nomor Lembaran Negara, daftar berkas, dan relasi status (mencabut, mengubah, dicabut, diubah) dari JDIH Setneg.
Hasilnya `data/peraturan.json`. Satu atau dua permintaan per peraturan, dengan jeda.

Situs tidak meng-hosting PDF: pengguna diarahkan ke halaman detail JDIH Setneg untuk mengunduh.

    python3 scripts/ambil_peraturan.py
"""
from __future__ import annotations

import datetime as dt
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://jdih.setneg.go.id/api/hukumproduk/"
JEDA = 1.5
LABEL_JENIS = {"UU": "Undang-Undang", "PP": "Peraturan Pemerintah", "PERPRES": "Peraturan Presiden", "PERPU": "Perppu"}
KECIL = {"dan", "atau", "di", "ke", "dari", "yang", "untuk", "tentang", "bagi", "pada", "dalam", "serta", "atas",
         "menjadi", "dengan", "oleh", "sebagai"}


def post(path: str, body: dict) -> dict:
    req = urllib.request.Request(API + path, data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "User-Agent": "izinusaha (pengambil data)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def judul_rapi(s: str) -> str:
    """Judul JDIH ditulis kapital semua; ubah ke huruf judul tanpa mengubah kata."""
    kata = re.sub(r"\s+", " ", s).strip().lower().split(" ")
    hasil = []
    for i, k in enumerate(kata):
        bagian = "-".join(b[:1].upper() + b[1:] for b in k.split("-"))
        hasil.append(k if i and k in KECIL else bagian)
    return " ".join(hasil)


def url_detail(jns: str, no: str, thn: str) -> str:
    q = urllib.parse.urlencode({"jns": jns, "no": no, "thn": thn})
    return f"https://jdih.setneg.go.id/detailperaturan?{q}"


def label_relasi(htmlnya) -> list[dict]:
    """Respons API status berisi potongan HTML <label data-jns data-no data-thn data-original-title>."""
    if not htmlnya:
        return []
    teks = "".join(htmlnya) if isinstance(htmlnya, list) else str(htmlnya)
    hasil = []
    for m in re.finditer(r'<label[^>]*data-jns="([^"]*)"[^>]*data-no="([^"]*)"[^>]*data-thn="([^"]*)"'
                         r'[^>]*data-original-title="([^"]*)"', teks):
        jns, no, thn, tentang = m.groups()
        hasil.append({"jns": jns, "no": no, "thn": thn, "tentang": judul_rapi(html.unescape(tentang)),
                      "url": url_detail(jns, no, thn)})
    return hasil


def ambil(entri: dict) -> dict:
    jns, no, thn = entri["jns"], entri["no"], entri["thn"]
    d = post("detaildata", {"jns": jns, "no": no, "thn": thn, "k": ""})
    rows = d.get("row") or []
    if not rows:
        raise SystemExit(f"{jns} {no}/{thn} tidak ditemukan di JDIH Setneg")
    r = rows[0]
    relasi = {}
    kunci = {"dc": "dicabut", "dcs": "dicabut_sebagian", "dd": "diubah", "dds": "diubah_sebagian",
             "dm": "mencabut", "dms": "mencabutsebagian", "dme": "mengubah", "dmes": "mengubahsebagian"}
    if any(r.get(v) for v in kunci.values()):
        time.sleep(JEDA)
        body = {"idx": r["idperaturan"], **{k: r.get(v) or "" for k, v in kunci.items()}, "dt": ""}
        s = post("status", body)
        for k, nama in [("dc", "dicabutOleh"), ("dcs", "dicabutSebagianOleh"), ("du", "diubahOleh"),
                        ("dus", "diubahSebagianOleh"), ("mc", "mencabut"), ("mcs", "mencabutSebagian"),
                        ("me", "mengubah"), ("mes", "mengubahSebagian")]:
            daftar = label_relasi(s.get(k))
            if daftar:
                relasi[nama] = daftar
    ditetapkan = (r.get("tgl_di") or "")[:10] or None
    return {
        "id": f"{jns.lower()}-{no}-{thn}",
        "jns": jns,
        "jenis": LABEL_JENIS.get(jns, r.get("nama_jenis") or jns),
        "no": no,
        "thn": thn,
        "singkat": f"{jns if jns != 'PERPRES' else 'Perpres'} {no}/{thn}",
        "tentang": judul_rapi(r.get("tentang") or ""),
        "ditetapkan": ditetapkan,
        "lembaranNegara": r.get("ln"),
        "jumlahBerkas": len(d.get("file") or []),
        "url": url_detail(jns, no, thn),
        "relasi": relasi,
        "peran": entri["peran"],
        "alur": entri.get("alur", []),
        "sektor": entri.get("sektor", []),
        "catatan": entri["catatan"],
    }


def main() -> None:
    daftar = json.loads((ROOT / "data/peraturan-daftar.json").read_text())["peraturan"]
    hasil = []
    for i, e in enumerate(daftar):
        if i:
            time.sleep(JEDA)
        p = ambil(e)
        rel = ", ".join(f"{k}: {', '.join(x['jns'] + ' ' + x['no'] + '/' + x['thn'] for x in v)}"
                        for k, v in p["relasi"].items())
        print(f"{p['singkat']}: {p['tentang'][:70]}{' | ' + rel if rel else ''}", file=sys.stderr)
        hasil.append(p)
    keluar = {"sumber": "https://jdih.setneg.go.id/", "diambil": dt.date.today().isoformat(), "peraturan": hasil}
    (ROOT / "data/peraturan.json").write_text(json.dumps(keluar, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(hasil)} peraturan -> data/peraturan.json", file=sys.stderr)


if __name__ == "__main__":
    main()
