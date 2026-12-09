#!/usr/bin/env python3
"""Olah data mentah OSS menjadi model data situs.

Masukan:  data/kbli-2025.json, data/persyaratan/*.json (mentah OSS)
Keluaran: data/olahan/kbli.json   semua KBLI dalam model data situs
          data/teks/<jenis>/<id>.md  pustaka teks unik (persyaratan, kewajiban, ketentuan)

Satu teks OSS yang sama dipakai banyak KBLI, jadi penyederhanaan dikerjakan per teks di
data/teks/. Skrip ini aman dijalankan berulang: isi sederhana, status, dan data tinjauan
di file teks yang sudah ada tidak pernah ditimpa. Teks yang tidak lagi dipakai KBLI mana
pun dilaporkan, tidak dihapus.
"""
import hashlib
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MENTAH = ROOT / "data" / "persyaratan"
OLAHAN = ROOT / "data" / "olahan"
TEKS = ROOT / "data" / "teks"

SKALA = {"Usaha Mikro": "mikro", "Usaha Kecil": "kecil", "Usaha Menengah": "menengah", "Usaha Besar": "besar"}
RISIKO = {"Rendah": "rendah", "Menengah Rendah": "menengah-rendah",
          "Menengah Tinggi": "menengah-tinggi", "Tinggi": "tinggi"}
URUT_SKALA = list(SKALA.values())
STATUS = ("asli", "draf", "ditinjau")


def id_(o: dict, kunci: str = "uraian"):
    """Ambil teks versi ID dari objek OSS (`localization` atau `local`)."""
    loc = (o or {}).get("localization") or (o or {}).get("local") or {}
    return (loc.get("id") or {}).get(kunci)


def wajib(peta: dict, nilai, apa: str, kode: str):
    if nilai not in peta:
        raise SystemExit(f"KBLI {kode}: {apa} tidak dikenal: {nilai!r}")
    return peta[nilai]


class Pustaka:
    """Pustaka teks unik. Id = hash isi asli (spasi dirapikan), jadi teks yang sama
    di KBLI berbeda selalu mendapat id yang sama."""

    def __init__(self):
        self.teks = {}  # id -> {jenis, asli}
        self.dipakai = defaultdict(set)  # id -> kode KBLI

    def daftar(self, jenis: str, asli: str, kode: str) -> str:
        rapi = re.sub(r"\s+", " ", asli).strip()
        tid = hashlib.sha1(f"{jenis}\n{rapi}".encode()).hexdigest()[:12]
        self.teks.setdefault(tid, {"jenis": jenis, "asli": asli.strip()})
        self.dipakai[tid].add(kode)
        return tid

    def tulis(self):
        lama = {f.stem: f for f in TEKS.glob("*/*.md")}
        for tid, t in self.teks.items():
            f = TEKS / t["jenis"] / f"{tid}.md"
            meta, badan = baca_teks(f) if f.exists() else ({"status": "asli"}, "")
            meta = {
                "id": tid,
                "jenis": t["jenis"],
                "status": meta.get("status", "asli"),
                "ditinjau_oleh": meta.get("ditinjau_oleh", ""),
                "ditinjau_tanggal": meta.get("ditinjau_tanggal", ""),
                "dipakai": len(self.dipakai[tid]),
            }
            if meta["status"] not in STATUS:
                raise SystemExit(f"{f}: status harus salah satu dari {STATUS}")
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_text(tulis_teks(meta, t["asli"], badan), encoding="utf-8")
        yatim = sorted(set(lama) - set(self.teks))
        return yatim


def tulis_teks(meta: dict, asli: str, sederhana: str) -> str:
    """Format file teks: frontmatter sederhana, lalu blok teks asli OSS, lalu versi sederhana."""
    baris = ["---"] + [f"{k}: {v}" for k, v in meta.items()] + ["---", "",
             "<!-- ASLI OSS: jangan diubah, dibuat ulang oleh scripts/olah_data.py -->",
             asli, "<!-- /ASLI -->", "",
             "<!-- SEDERHANA: tulis versi sederhana di bawah baris ini (markdown) -->",
             sederhana.strip(), ""]
    return "\n".join(baris)


def baca_teks(f: Path):
    isi = f.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n", isi, re.S)
    meta = dict(re.findall(r"^(\w+): ?(.*)$", m.group(1), re.M)) if m else {}
    sederhana = isi.split("<!-- SEDERHANA: tulis versi sederhana di bawah baris ini (markdown) -->", 1)
    return meta, (sederhana[1] if len(sederhana) > 1 else "")


def item(o: dict, jenis: str, pustaka: Pustaka, kode: str) -> dict:
    """Persyaratan/kewajiban OSS: `uraian` berisi judul singkat atau dokumen HTML panjang."""
    hasil = {"teks": pustaka.daftar(jenis, id_(o) or "", kode)}
    nilai = o.get("jangka_waktu")
    nilai = int(nilai) if nilai not in (None, "") else None
    satuan = id_(o.get("SatuanJangkaWaktu")) if o.get("SatuanJangkaWaktu") else None
    if satuan in ("Hari", "Bulan", "Tahun"):
        if nilai is not None:
            hasil["jangkaWaktu"] = f"{nilai} {satuan.lower()}"
    elif satuan and nilai is None:
        # Keterangan bebas dari OSS, mis. "Sesuai dengan ketentuan Kementerian/Lembaga": tampilkan apa adanya.
        hasil["jangkaWaktu"] = satuan
    elif satuan and satuan.startswith("Sesuai"):
        hasil["jangkaWaktu"] = f"{satuan} ({nilai})"
    elif satuan or nilai is not None:
        raise SystemExit(f"KBLI {kode}: satuan jangka waktu tidak dikenal: {satuan!r} (nilai {nilai!r})")
    return hasil


def olah_kbli(k: dict, mentah, pustaka: Pustaka) -> dict:
    kode = k["kode"]
    hasil = {
        "kode": kode,
        "judul": k["judul"],
        "tingkat": k["tingkat"],
        "induk": k["induk"],
        "uraian": k["uraian"],
        "sumber": {"url": k["sumber"], "diambil": None},
    }
    if k["tingkat"] != "kelompok":
        return hasil
    if mentah is None:
        hasil["dataOss"] = "belum-diambil"
        return hasil
    hasil["sumber"]["diambil"] = mentah["diambil"]
    rl_list = mentah["ruang_lingkup"]
    hasil["dataOss"] = "ada" if rl_list else "kosong"
    sektor = sorted({id_(rl["Sektor"]) for rl in rl_list if rl.get("Sektor")})
    hasil["sektor"] = sektor
    ketentuan = []
    for rl in rl_list:
        for s in (rl.get("Kbli") or {}).get("KkSyarats") or []:
            if not (id_(s) or "").strip():
                continue  # butir kosong di OSS dilewati
            tid = pustaka.daftar("ketentuan", id_(s) or "", kode)
            if tid not in ketentuan:
                ketentuan.append(tid)
    hasil["ketentuanPenanamanModal"] = ketentuan
    hasil["ruangLingkup"] = []
    for rl in rl_list:
        baris = []
        for r in rl.get("KbliResikos") or []:
            izin = sorted({id_(z["JenisPerizinan"]) for z in r.get("KbliIzins") or []})
            if izin == ["Izin", "Sertifikat Standar"]:
                izin = ["Izin dan Sertifikat Standar"]  # OSS mencantumkan keduanya (mis. 85578)
            elif len(izin) > 1:
                raise SystemExit(f"KBLI {kode}: lebih dari satu jenis izin dalam satu baris: {izin}")
            baris.append({
                "kodeOss": r["kode"],
                "skala": wajib(SKALA, id_(r.get("SkalaUsaha")), "skala", kode),
                "risiko": wajib(RISIKO, id_(r.get("Resiko")), "risiko", kode),
                "perizinan": izin[0] if izin else "NIB",
                "kewenangan": [{"instansi": id_(w["Kewenangan"]),
                                "parameter": id_(w["ParameterKewenangan"])}
                               for w in r.get("KbliResikoKewenangans") or []],
                "persyaratan": [item(p, "persyaratan", pustaka, kode) for p in r.get("KbliPersyaratans") or []
                                if (id_(p) or "").strip()],
                "kewajiban": [item(w, "kewajiban", pustaka, kode) for w in r.get("KbliKewajibans") or []
                              if (id_(w) or "").strip()],  # butir kosong di OSS dilewati
            })
        baris.sort(key=lambda b: URUT_SKALA.index(b["skala"]))
        hasil["ruangLingkup"].append({"nama": id_(rl), "baris": baris})
    hasil["pbUmku"] = [u["id"] for u in mentah["pb_umku"]]
    return hasil


def main():
    daftar = json.loads((ROOT / "data" / "kbli-2025.json").read_text(encoding="utf-8"))["kbli"]
    pustaka = Pustaka()
    keluaran = []
    for k in daftar:
        f = MENTAH / f"{k['kode']}.json"
        mentah = json.loads(f.read_text(encoding="utf-8")) if f.exists() else None
        keluaran.append(olah_kbli(k, mentah, pustaka))

    OLAHAN.mkdir(parents=True, exist_ok=True)
    (OLAHAN / "kbli.json").write_text(json.dumps(keluaran, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    yatim = pustaka.tulis()

    kel = [x for x in keluaran if x["tingkat"] == "kelompok"]
    stat = defaultdict(int)
    for x in kel:
        stat[x["dataOss"]] += 1
    per_jenis = defaultdict(int)
    for t in pustaka.teks.values():
        per_jenis[t["jenis"]] += 1
    print(f"KBLI: {len(keluaran)} ({len(kel)} kelompok: {dict(stat)})")
    print(f"Teks unik: {dict(per_jenis)}")
    if yatim:
        print(f"Teks tidak dipakai lagi ({len(yatim)}), periksa lalu hapus bila perlu: {' '.join(yatim)}")


if __name__ == "__main__":
    sys.exit(main())
