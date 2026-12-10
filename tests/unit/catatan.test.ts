import { describe, expect, it } from 'vitest';
import { samarkan, simpanCatatan } from '../../src/lib/catatan';

describe('samarkan', () => {
  it('menyamarkan email, telepon, dan NIK', () => {
    expect(samarkan('hubungi saya di budi.s@gmail.com atau 0812-3456-7890')).toBe('hubungi saya di [email] atau [telepon]');
    expect(samarkan('wa +62 812 3456 789 ya')).toBe('wa [telepon] ya');
    expect(samarkan('NIK saya 3201234567890123')).toBe('NIK saya [nomor]');
  });
  it('nominal modal dan kode KBLI tetap', () => {
    const t = 'warung makan modal Rp50.000.000 KBLI 56101, modal 1000000000';
    expect(samarkan(t)).toBe(t);
  });
});

describe('simpanCatatan', () => {
  it('menyimpan teks yang sudah disamarkan, tanpa IP', async () => {
    const jalan: unknown[][] = [];
    const db = { prepare: (sql: string) => ({ bind: (...v: unknown[]) => ({ run: async () => { jalan.push([sql, ...v]); } }) }) };
    await simpanCatatan(db, { teks: 'laundry, wa 081234567890', langkah: 'langsung', kode: '96100', pilihan: [], ok: true, lanjutan: false }, new Date('2026-12-10T05:00:00Z'));
    expect(jalan[0].slice(1)).toEqual(['2026-12-10', 'laundry, wa [telepon]', 'langsung', '96100', null, 1, null, 0]);
  });
  it('tanpa database tidak melakukan apa-apa', async () => {
    await expect(simpanCatatan(undefined, { teks: 'x', langkah: 'a', kode: null, pilihan: [], ok: true, lanjutan: false })).resolves.toBeUndefined();
  });
});
