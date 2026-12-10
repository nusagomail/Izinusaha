// Worker izinusaha: situs statis (aset dari dist/) ditambah satu endpoint POST /api/tanya untuk asisten AI di bubble
// chat. AI (Workers AI, kuota gratis harian) hanya membahasakan data situs; lihat src/lib/ai-tanya.ts.
// Bila AI mati, kuota habis, atau jawaban gagal diperiksa, endpoint menjawab { teks: null } dan bubble chat memakai
// jawaban tanpa AI.
import type { Entri } from '../src/lib/cari-skor';
import { SISTEM, buatKonteks, periksaJawaban, putuskan, rapikanRiwayat, type Permintaan, type Umum } from '../src/lib/ai-tanya';
import type { Dasar, DataKbli } from '../src/lib/tanya-klien';

interface Env {
  ASSETS: { fetch(req: Request | string): Promise<Response> };
  AI: { run(model: string, input: unknown): Promise<unknown> };
  BATAS_TANYA: { limit(o: { key: string }): Promise<{ success: boolean }> };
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

async function tanya(req: Request, env: Env): Promise<Response> {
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
  let data: DataKbli | null = null;
  if (k.kode) {
    const r = await env.ASSETS.fetch(new Request(new URL(`/tanya/kbli/${k.kode}.json`, asal)));
    if (r.ok) data = (await r.json()) as DataKbli;
    else k.kode = undefined;
  }
  const konteks = buatKonteks(p, k, dasar, data, umum);
  const pesan = [
    { role: 'system', content: SISTEM },
    ...(p.riwayat ?? []).map((g) => ({ role: g.peran === 'saya' ? 'user' : 'assistant', content: g.teks })),
    { role: 'user', content: `DATA\n${konteks}\n\nPERTANYAAN\n${p.pesan}` },
  ];

  let teks: string | null = null;
  let alasan: string | undefined;
  let neurons: number | undefined;
  try {
    const r = (await env.AI.run(env.AI_MODEL || MODEL, {
      messages: pesan, max_tokens: 450, temperature: 0.2, chat_template_kwargs: { enable_thinking: false },
    })) as { response?: string; choices?: { message?: { content?: string } }[]; usage?: { neurons?: number } };
    const isi = (r.choices?.[0]?.message?.content ?? r.response ?? '').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').trim();
    neurons = r.usage?.neurons;
    const cek = periksaJawaban(isi, konteks, `${p.pesan} ${(p.riwayat ?? []).map((g) => g.teks).join(' ')}`);
    if (cek.ok) teks = isi;
    else alasan = cek.alasan;
  } catch (e) {
    alasan = `ai: ${String(e).slice(0, 120)}`;
  }
  console.log(JSON.stringify({ tanya: true, kode: k.kode ?? null, ok: !!teks, alasan, neurons }));
  return jsonRes({ teks, alasan, ...k, kode: k.kode ?? null });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/api/tanya') {
      try {
        return await tanya(req, env);
      } catch (e) {
        console.error(e);
        return jsonRes({ teks: null, alasan: 'galat' }, 500);
      }
    }
    return env.ASSETS.fetch(req);
  },
};
