// Worker izinusaha: situs statis (aset dari dist/) ditambah satu endpoint POST /api/tanya untuk asisten AI di bubble
// chat. AI (Workers AI, kuota gratis harian) hanya membahasakan data situs; lihat src/lib/ai-tanya.ts.
// Bila AI mati, kuota habis, atau jawaban gagal diperiksa, endpoint menjawab { teks: null } dan bubble chat memakai
// jawaban tanpa AI.
import type { Entri } from '../src/lib/cari-skor';
import { SISTEM, buatKonteks, kataPokok, periksaJawaban, rapikanJawaban, putuskan, rapikanRiwayat, type Permintaan, type Umum } from '../src/lib/ai-tanya';
import type { Dasar, DataKbli } from '../src/lib/tanya-klien';
import { simpanCatatan, type Catatan } from '../src/lib/catatan';
import { PILIH, TAFSIR, bacaJson, calonKbli, perluTanyaBalik, rapikanPilihan, rapikanTafsir, teksCalon, type EntriUraian } from '../src/lib/ai-kbli';

interface Env {
  ASSETS: { fetch(req: Request | string): Promise<Response> };
  AI: { run(model: string, input: unknown): Promise<unknown> };
  BATAS_TANYA: { limit(o: { key: string }): Promise<{ success: boolean }> };
  DB?: { prepare(sql: string): { bind(...v: unknown[]): { run(): Promise<unknown> } } };
  AI_AKTIF?: string;
  AI_MODEL?: string;
}

const MODEL = '@cf/google/gemma-4-26b-a4b-it';

const jsonRes = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

let _data: Promise<{ indeks: Entri[]; dasar: Dasar; umum: Umum }> | undefined;
function dataSitus(env: Env, asal: string) {
  const ambil = async <T,>(p: string) => {
    const r = await env.ASSETS.fetch(new Request(new URL(p, asal)));
    if (!r.ok) throw new Error(`${p}: ${r.status}`);
    return r.json() as Promise<T>;
  };
  _data ??= Promise.all([
    ambil<Entri[]>('/cari.json'),
    ambil<Record<string, string>>('/panduan/daftar.json'),
    ambil<Dasar>('/tanya/dasar.json'),
    ambil<Umum>('/tanya/umum.json'),
  ]).then(([semua, peta, dasar, umum]) => ({ indeks: semua.filter((e) => e[0] in peta), dasar, umum }));
  _data.catch(() => { _data = undefined; });
  return _data;
}

let _padanan: Promise<Record<string, [string, string[]]>> | undefined;
function dataPadanan(env: Env, asal: string) {
  _padanan ??= env.ASSETS.fetch(new Request(new URL('/tanya/padanan.json', asal))).then((r) => {
    if (!r.ok) throw new Error(`padanan: ${r.status}`);
    return r.json() as Promise<Record<string, [string, string[]]>>;
  });
  _padanan.catch(() => { _padanan = undefined; });
  return _padanan;
}

let _uraian: Promise<EntriUraian[]> | undefined;
function dataUraian(env: Env, asal: string) {
  _uraian ??= env.ASSETS.fetch(new Request(new URL('/tanya/uraian.json', asal))).then((r) => {
    if (!r.ok) throw new Error(`uraian: ${r.status}`);
    return r.json() as Promise<EntriUraian[]>;
  });
  _uraian.catch(() => { _uraian = undefined; });
  return _uraian;
}

type Pesan = { role: string; content: string };
/** Satu panggilan Workers AI; mengembalikan teks dan Neurons yang terpakai. */
async function jalankan(env: Env, messages: Pesan[], max_tokens: number, temperature: number) {
  const r = (await env.AI.run(env.AI_MODEL || MODEL, {
    messages, max_tokens, temperature, chat_template_kwargs: { enable_thinking: false },
  })) as { response?: string; choices?: { message?: { content?: string } }[]; usage?: { neurons?: number } };
  return { isi: (r.choices?.[0]?.message?.content ?? r.response ?? '').trim(), neurons: r.usage?.neurons ?? 0 };
}

const TANYA_BAWAAN = 'Jenis usaha ini bisa masuk beberapa KBLI, tergantung kegiatannya. Apakah Anda membuat sendiri barangnya, menjual eceran, atau menjual grosir? Anda juga bisa langsung memilih KBLI dari tombol di bawah.';

interface Ctx { waitUntil(p: Promise<unknown>): void }

async function tanya(req: Request, env: Env, ctx: Ctx): Promise<Response> {
  if (req.method !== 'POST') return jsonRes({ galat: 'metode' }, 405);
  if (env.AI_AKTIF !== '1') return jsonRes({ teks: null, alasan: 'nonaktif' }, 503);
  const ip = req.headers.get('CF-Connecting-IP') ?? 'anon';
  if (!(await env.BATAS_TANYA.limit({ key: ip })).success) return jsonRes({ teks: null, alasan: 'terlalu sering' }, 429);

  let p: Permintaan;
  try {
    const b = (await req.json()) as Partial<Permintaan>;
    if (typeof b.pesan !== 'string' || !b.pesan.trim()) throw new Error();
    p = {
      pesan: b.pesan.trim().slice(0, 500),
      riwayat: rapikanRiwayat(b.riwayat),
      kode: typeof b.kode === 'string' && /^\d{5}$/.test(b.kode) ? b.kode : undefined,
      j: b.j && typeof b.j === 'object' ? Object.fromEntries(Object.entries(b.j).filter(([k, v]) => /^(rl|modal|skala|lokasi|bangun)$/.test(k) && typeof v === 'string' && v.length < 20)) : {},
      rupiah: typeof b.rupiah === 'number' && Number.isFinite(b.rupiah) ? b.rupiah : undefined,
    };
  } catch {
    return jsonRes({ galat: 'permintaan' }, 400);
  }

  const asal = new URL(req.url).origin;
  const { indeks, dasar, umum } = await dataSitus(env, asal);
  const k = putuskan(p, indeks);
  // catatan pertanyaan untuk perbaikan asisten (tanpa IP; data pribadi disamarkan), tidak menunda jawaban
  const catat = (c: Omit<Catatan, 'teks' | 'lanjutan'>) =>
    ctx.waitUntil(simpanCatatan(env.DB, { ...c, teks: p.pesan, lanjutan: !!p.riwayat?.length }).catch((e) => console.error('catatan', String(e))));
  let neurons = 0;
  let langkah = 'langsung';
  let usaha = true;
  const tambahan: string[] = [];

  // kode 5 digit di pertanyaan ("KBLI 2020 47111 sekarang apa?"): padanan resmi BPS dan judul KBLI 2025-nya
  const kodeDisebut = [...new Set(p.pesan.match(/\b\d{5}\b/g) ?? [])].slice(0, 3);
  if (kodeDisebut.length) {
    const padanan = await dataPadanan(env, asal);
    const judul2025 = new Map(indeks.map((e) => [e[0], e[1]]));
    const sumber = '[BPS, Tabel Konversi KBLI 2020—2025]';
    tambahan.push('## Kode KBLI yang disebut penanya');
    for (const kode of kodeDisebut) {
      const lama = padanan[kode];
      if (lama) tambahan.push(`- KBLI 2020 ${kode} ${lama[0]}: padanannya di KBLI 2025 ${lama[1].map((x) => `${x} ${judul2025.get(x) ?? ''}`.trim()).join('; ')} ${sumber}`);
      if (judul2025.has(kode)) tambahan.push(`- KBLI 2025 ${kode}: ${judul2025.get(kode)} [OSS KBLI ${kode}]`);
      if (!lama && !judul2025.has(kode)) tambahan.push(`- ${kode}: tidak ada di daftar KBLI 2025 situs ini maupun di tabel padanan KBLI 2020.`);
    }
  }

  // Jenis usaha tidak dikenali pencarian biasa ("cover ban serep"): AI menafsirkan kegiatannya, calon KBLI dicari
  // dari judul dan uraian KBLI, lalu AI memilih satu dari calon itu atau bertanya balik (membuat atau menjual?).
  if (!k.kode) {
    try {
      const sebelum = (p.riwayat ?? []).slice(-2).map((g) => g.teks).join('\n');
      const kalimat = sebelum ? `${sebelum}\n${p.pesan}` : p.pesan;
      const t1 = await jalankan(env, [{ role: 'system', content: TAFSIR }, { role: 'user', content: kalimat }], 200, 0);
      neurons += t1.neurons;
      const tafsir = rapikanTafsir(bacaJson(t1.isi));
      // bukan tentang jenis usaha ("apa itu KKPR?"): jangan tawarkan tombol KBLI dari pencarian kata
      if (!tafsir.kegiatan.length) { usaha = false; k.lain = []; }
      if (tafsir.kegiatan.length) {
        const uraian = await dataUraian(env, asal);
        // calon dari tafsiran AI, ditambah hasil pencarian kata dari kalimat penanya (mis. istilah sehari-hari)
        const benih = k.lain.map(([kode]) => uraian.find((e) => e[0] === kode)).filter((e): e is EntriUraian => !!e);
        const dariAi = calonKbli(uraian, tafsir.kegiatan, [...tafsir.kata, ...kataPokok(k.kueri)], 8);
        const calon = [...new Map([...dariAi.slice(0, 6), ...benih.slice(0, 3), ...dariAi.slice(6)].map((e) => [e[0], e])).values()].slice(0, 10);
        if (calon.length) {
          const daftar = teksCalon(calon);
          const t2 = await jalankan(env, [{ role: 'system', content: PILIH }, { role: 'user', content: `CALON\n${daftar}\n\nPERTANYAAN\n${kalimat}` }], 200, 0);
          neurons += t2.neurons;
          const pilih = rapikanPilihan(bacaJson(t2.isi), calon);
          if (perluTanyaBalik(pilih, calon, kalimat)) { pilih.kode = ''; pilih.tanya = ''; }
          k.lain = pilih.pilihan.map((kode) => [kode, calon.find((e) => e[0] === kode)![1]] as [string, string]);
          if (pilih.kode) {
            k.kode = pilih.kode;
            langkah = 'dipilih AI';
          } else {
            const cek = periksaJawaban(pilih.tanya, daftar, kalimat);
            const teks = pilih.tanya && cek.ok ? pilih.tanya : TANYA_BAWAAN;
            console.log(JSON.stringify({ tanya: true, langkah: 'tanya balik', kode: null, ok: true, neurons }));
            catat({ langkah: 'tanya balik', kode: null, pilihan: pilih.pilihan, ok: true });
            return jsonRes({ teks, ...k, kode: null });
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  }

  let data: DataKbli | null = null;
  if (k.kode) {
    const r = await env.ASSETS.fetch(new Request(new URL(`/tanya/kbli/${k.kode}.json`, asal)));
    if (r.ok) data = (await r.json()) as DataKbli;
    else k.kode = undefined;
  }
  const konteks = buatKonteks(p, k, dasar, data, umum, usaha, tambahan);
  const pesan = [
    { role: 'system', content: SISTEM },
    ...(p.riwayat ?? []).map((g) => ({ role: g.peran === 'saya' ? 'user' : 'assistant', content: g.teks })),
    { role: 'user', content: `DATA\n${konteks}\n\nPERTANYAAN\n${p.pesan}` },
  ];

  let teks: string | null = null;
  let alasan: string | undefined;
  try {
    const r = await jalankan(env, pesan, 400, 0.2);
    const isi = rapikanJawaban(r.isi.replace(/\*\*/g, '').replace(/^#+\s*/gm, ''));
    neurons += r.neurons;
    const cek = periksaJawaban(isi, konteks, `${p.pesan} ${(p.riwayat ?? []).map((g) => g.teks).join(' ')}`, !!k.kode);
    if (cek.ok) teks = isi;
    else alasan = cek.alasan;
  } catch (e) {
    alasan = `ai: ${String(e).slice(0, 120)}`;
  }
  console.log(JSON.stringify({ tanya: true, langkah, kode: k.kode ?? null, ok: !!teks, alasan, neurons }));
  catat({ langkah: usaha ? langkah : 'umum', kode: k.kode ?? null, pilihan: (k.lain ?? []).map((e) => e[0]), ok: !!teks, alasan });
  return jsonRes({ teks, alasan, ...k, kode: k.kode ?? null });
}

export default {
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/api/tanya') {
      try {
        return await tanya(req, env, ctx);
      } catch (e) {
        console.error(e);
        return jsonRes({ teks: null, alasan: 'galat' }, 500);
      }
    }
    return env.ASSETS.fetch(req);
  },
};
