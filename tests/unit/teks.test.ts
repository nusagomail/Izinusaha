// Pengaman pustaka teks: versi sederhana tidak boleh menambah angka yang tidak ada di teks asli OSS,
// dan teks yang ditandai "ditinjau" harus mencatat siapa dan kapan.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const DIR = join(__dirname, '../../data/teks');
const MARKAH = '<!-- SEDERHANA: tulis versi sederhana di bawah baris ini (markdown) -->';

const berkas = readdirSync(DIR).flatMap((j) => readdirSync(join(DIR, j)).map((f) => join(DIR, j, f)));
const teks = berkas.map((f) => {
  const isi = readFileSync(f, 'utf8');
  const meta = Object.fromEntries(
    [...(isi.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '').matchAll(/^(\w+): ?(.*)$/gm)].map((m) => [m[1], m[2].trim()]),
  );
  const asli = isi.match(/<!-- ASLI OSS:[^>]*-->\n([\s\S]*?)\n<!-- \/ASLI -->/)?.[1] ?? '';
  const sederhana = (isi.split(MARKAH)[1] ?? '').trim();
  return { f: f.slice(DIR.length + 1), meta, asli, sederhana, adaMarkah: isi.includes(MARKAH) };
});
const disederhanakan = teks.filter((t) => t.meta.status !== 'asli');
const angka = (s: string) => new Set(s.replace(/<[^>]+>/g, ' ').match(/\d+(?:[.,]\d+)*/g) ?? []);

describe('pustaka teks', () => {
  it('setiap berkas punya blok ASLI, penanda SEDERHANA, dan status yang dikenal', () => {
    for (const t of teks) {
      expect(t.asli, t.f).not.toBe('');
      expect(t.adaMarkah, t.f).toBe(true);
      expect(['asli', 'draf', 'ditinjau'], t.f).toContain(t.meta.status);
    }
  });

  it('status draf/ditinjau wajib punya versi sederhana; status asli tidak', () => {
    for (const t of teks) expect(t.sederhana !== '', t.f).toBe(t.meta.status !== 'asli');
  });

  it('versi sederhana tidak memuat angka yang tidak ada di teks asli', () => {
    for (const t of disederhanakan) {
      const asli = angka(t.asli);
      const baru = [...angka(t.sederhana)].filter((a) => !asli.has(a));
      expect(baru, `${t.f}: angka baru ${baru.join(', ')}`).toEqual([]);
    }
  });

  it('versi sederhana tidak memuat HTML mentah atau tautan', () => {
    for (const t of disederhanakan) expect(t.sederhana, t.f).not.toMatch(/<[a-z]|\]\(|https?:/i);
  });

  it('teks ditinjau mencatat peninjau dan tanggal', () => {
    for (const t of teks.filter((x) => x.meta.status === 'ditinjau')) {
      expect(t.meta.ditinjau_oleh, t.f).toBeTruthy();
      expect(t.meta.ditinjau_tanggal, t.f).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
