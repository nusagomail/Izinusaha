import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { disebut, dicabut, semuaPeraturan, untukSektor } from '../../src/lib/peraturan';

const daftar = JSON.parse(readFileSync(join(__dirname, '../../data/peraturan-daftar.json'), 'utf8')).peraturan as {
  jns: string; no: string; thn: string; peran: string; sektor?: string[];
}[];

describe('peraturan', () => {
  it('setiap peraturan di daftar kurasi sudah diambil dari JDIH Setneg', () => {
    const ada = new Set(semuaPeraturan().map((p) => `${p.jns}-${p.no}-${p.thn}`));
    for (const e of daftar) expect(ada.has(`${e.jns}-${e.no}-${e.thn}`), `${e.jns} ${e.no}/${e.thn}`).toBe(true);
    expect(semuaPeraturan()).toHaveLength(daftar.length);
  });

  it('tautan menuju sumber resmi, dengan judul dan catatan', () => {
    for (const p of semuaPeraturan()) {
      if (p.jns === 'PERMEN') expect(p.url).toMatch(/^https:\/\/jdih\.(kemendag|esdm|kkp)\.go\.id\//);
      else expect(p.url).toMatch(/^https:\/\/jdih\.setneg\.go\.id\/detailperaturan\?jns=/);
      expect(p.sumber, p.id).toMatch(/^JDIH /);
      expect(p.tentang.length, p.id).toBeGreaterThan(5);
      expect(p.catatan.length, p.id).toBeGreaterThan(5);
      for (const r of Object.values(p.relasi).flat()) expect(r!.url).toMatch(/^https:\/\/jdih\.(setneg|kemendag|esdm|kkp)\.go\.id\//);
    }
  });

  it('peraturan sektor punya nama sektor', () => {
    for (const p of semuaPeraturan().filter((x) => x.peran === 'sektor')) expect(p.sektor.length, p.id).toBeGreaterThan(0);
  });

  it('mengenali penyebutan peraturan di teks OSS', () => {
    expect(disebut('sesuai Peraturan Presiden No. 49 Tahun 2021 tentang Perubahan').map((p) => p.id)).toEqual(['perpres-49-2021']);
    const pp5 = disebut('Peraturan Pemerintah Nomor 5 Tahun 2021 Tentang Penyelenggaraan');
    expect(pp5.map((p) => p.id)).toEqual(['pp-5-2021']);
    expect(dicabut(pp5[0])).toBe(true);
    expect(disebut('Peraturan Pemerintah Nomor 99 Tahun 2099')).toEqual([]);
    const pmse = disebut('Peraturan Menteri Perdagangan Nomor 31 Tahun 2023 tentang Perizinan Berusaha');
    expect(pmse.map((p) => p.id)).toEqual(['permen-perdagangan-31-2023']);
    expect(dicabut(pmse[0])).toBe(true);
  });

  it('memetakan sektor OSS ke peraturan sektornya', () => {
    expect(untukSektor(['Perindustrian']).map((p) => p.id)).toContain('pp-28-2021');
    expect(untukSektor(['Perdagangan']).map((p) => p.id)).toContain('permen-perdagangan-33-2025');
    expect(untukSektor(['Pariwisata']).map((p) => p.id)).toContain('uu-10-2009');
  });

  it('peraturan dengan daftar KBLI hanya tampil di KBLI tersebut', () => {
    const ojk = ['Otoritas Jasa Keuangan'];
    expect(untukSektor(ojk, '64121').map((p) => p.id)).toContain('uu-7-1992');
    expect(untukSektor(ojk, '65111').map((p) => p.id)).not.toContain('uu-7-1992');
    expect(untukSektor(ojk, '65111').map((p) => p.id)).toContain('uu-40-2014');
    expect(untukSektor(ojk).map((p) => p.id)).not.toContain('uu-7-1992');
  });
});
