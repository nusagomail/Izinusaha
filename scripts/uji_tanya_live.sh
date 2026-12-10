#!/bin/bash
# Uji asisten AI yang sudah tayang (POST /api/tanya). Satu pertanyaan per 9 detik (batas 8 per menit per IP).
# Pakai: scripts/uji_tanya_live.sh "jasa service sofa" "usaha bantal guling"
# Tanpa argumen: menjalankan daftar contoh di bawah. Alamat bisa diganti dengan URL_TANYA.
URL="${URL_TANYA:-https://izinusaha.nusagomail.workers.dev/api/tanya}"
if [ $# -eq 0 ]; then
  set -- 'Jasa service sofa' 'Usaha cover ban serep' 'Usaha bantal guling' 'saya mau jual bantal guling di toko' \
    'saya mau buka warung makan kecil-kecilan modal 50 juta di rumah sendiri, izinnya apa aja?' 'bikin kafe kekinian' \
    'laundry kiloan di ruko sewa' 'jualan pulsa dan paket data' 'siapa presiden indonesia' 'usaha sablon kaos' \
    'buka bengkel motor' 'usaha jasa titip barang dari luar negeri'
fi
for q in "$@"; do
  mulai=$(date +%s)
  body=$(python3 -I -c 'import json,sys;print(json.dumps({"pesan":sys.argv[1]}))' "$q")
  out=$(curl -s -m 60 -w '\n%{http_code}' -H 'Content-Type: application/json' --data-binary "$body" "$URL")
  kode=$(echo "$out" | tail -1)
  printf '\n### %s  [HTTP %s, %s detik]\n' "$q" "$kode" "$(( $(date +%s) - mulai ))"
  echo "$out" | sed '$d' | python3 -I -c '
import json, sys
try:
    x = json.load(sys.stdin)
except ValueError:
    print("(bukan JSON)"); sys.exit()
print("KBLI:", x.get("kode"), "| pilihan:", " ; ".join(l[0] + " " + l[1][:40] for l in x.get("lain") or []), "| ditolak:", x.get("alasan"))
print((x.get("teks") or "(tanpa jawaban AI: bubble memakai jawaban tanpa AI)")[:600])'
  sleep 9
done
