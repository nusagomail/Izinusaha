#!/usr/bin/env python3
"""Ambil data resmi peraturan dari JDIH Kementerian Sekretariat Negara (jdih.setneg.go.id) dan,
untuk peraturan menteri, dari JDIH kementeriannya (halaman detail di `url`).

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


def coba(fn, *a):
    """Situs pemerintah kadang lambat: coba sampai 3 kali dengan jeda yang makin lama."""
    for i in range(3):
        try:
            return fn(*a)
        except (TimeoutError, OSError) as e:
            if i == 2:
                raise
            print(f"  ulangi ({e})", file=sys.stderr)
            time.sleep(10 * (i + 1))


def post(path: str, body: dict) -> dict:
    return coba(_post, path, body)


def _post(path: str, body: dict) -> dict:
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
        "sumber": "JDIH Kementerian Sekretariat Negara",
        "relasi": relasi,
        "peran": entri["peran"],
        "alur": entri.get("alur", []),
        "sektor": entri.get("sektor", []),
        "kbli": entri.get("kbli", []),
        "catatan": entri["catatan"],
    }


SUMBER_KEMENTERIAN = {
    "jdih.kemendag.go.id": "JDIH Kementerian Perdagangan",
    "jdih.esdm.go.id": "JDIH Kementerian ESDM",
    "jdih.kkp.go.id": "JDIH Kementerian Kelautan dan Perikanan",
}


def teks_halaman(url: str) -> str:
    return coba(_teks_halaman, url)


def _teks_halaman(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (izinusaha; pengambil data)"})
    with urllib.request.urlopen(req, timeout=90) as r:
        isi = r.read().decode("utf-8", "ignore")
    isi = re.sub(r"(?s)<(script|style).*?</\1>", " ", isi)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", isi)))


def ambil_kementerian(e: dict) -> dict:
    """Halaman detail JDIH kementerian: judul, status, dan tanggal penetapan dibaca dari teksnya."""
    host = urllib.parse.urlparse(e["url"]).hostname
    if host not in SUMBER_KEMENTERIAN:
        raise SystemExit(f"Sumber belum dikenal: {host}")
    t = teks_halaman(e["url"])
    m = re.search(rf"(Peraturan Menteri [^.]{{0,80}}?(?i:nomor) {e['no']} (?i:tahun) {e['thn']} (?i:tentang) .+?)"
                  r"(?= - JDIH| T\.E\.U| Tempat Terbit| Jenis Peraturan)", t)
    if not m:
        raise SystemExit(f"{e['singkat']}: judul dengan nomor dan tahun yang cocok tidak ditemukan di {e['url']}")
    judul = m.group(1).strip()
    jenis, tentang = re.split(r" tentang ", judul, maxsplit=1, flags=re.I)
    jenis = re.sub(r"\s*Republik Indonesia\s*", " ", re.split(r" nomor ", jenis, flags=re.I)[0]).strip()
    st = re.search(r"(?:Status Peraturan|STATUS|Status :) (Tidak Berlaku|Berlaku|Dicabut|Diubah)", t)
    if not st:
        raise SystemExit(f"{e['singkat']}: status tidak ditemukan di {e['url']}")
    tgl = re.search(r"Tanggal Penetapan(?: / Pengundangan)?(?: :)? (\d{1,2} \w+ \d{4})", t)
    return {
        "id": f"permen-{e['instansi'].lower().replace(' ', '-')}-{e['no']}-{e['thn']}",
        "jns": "PERMEN",
        "jenis": jenis,
        "no": e["no"],
        "thn": e["thn"],
        "singkat": e["singkat"],
        "tentang": tentang.strip(),
        "ditetapkan": tgl.group(1) if tgl else None,
        "url": e["url"],
        "sumber": SUMBER_KEMENTERIAN[host],
        "statusSumber": st.group(1),
        "relasi": {"dicabutOleh": [{"jns": "PERMEN", "no": "", "thn": "", "tentang": r["singkat"], "id": r["id"], "url": ""}
                                   for r in e.get("dicabutOleh", [])]} if e.get("dicabutOleh") else {},
        "peran": e["peran"],
        "alur": e.get("alur", []),
        "sektor": e.get("sektor", []),
        "catatan": e["catatan"],
    }


def main() -> None:
    daftar = json.loads((ROOT / "data/peraturan-daftar.json").read_text())["peraturan"]
    hasil = []
    for i, e in enumerate(daftar):
        if i:
            time.sleep(JEDA)
        p = ambil_kementerian(e) if e["jns"] == "PERMEN" else ambil(e)
        rel = ", ".join(f"{k}: {', '.join(x['jns'] + ' ' + x['no'] + '/' + x['thn'] for x in v)}"
                        for k, v in p["relasi"].items())
        print(f"{p['singkat']}: {p['tentang'][:70]}{' | ' + rel if rel else ''}", file=sys.stderr)
        hasil.append(p)
    # Relasi manual menunjuk ke peraturan lain di daftar: lengkapi tautannya dari data yang sudah diambil.
    per_id = {p["id"]: p for p in hasil}
    for p in hasil:
        for r in p["relasi"].get("dicabutOleh", []):
            if "id" in r:
                tujuan = per_id[r.pop("id")]
                r.update({"jns": tujuan["jns"], "no": tujuan["no"], "thn": tujuan["thn"], "tentang": tujuan["tentang"],
                          "url": tujuan["url"], "singkat": tujuan["singkat"]})
    keluar = {"sumber": "https://jdih.setneg.go.id/", "diambil": dt.date.today().isoformat(), "peraturan": hasil}
    (ROOT / "data/peraturan.json").write_text(json.dumps(keluar, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(hasil)} peraturan -> data/peraturan.json", file=sys.stderr)


if __name__ == "__main__":
    main()
