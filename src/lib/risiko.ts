export type Skala = 'mikro' | 'kecil' | 'menengah' | 'besar';
export type Risiko = 'rendah' | 'menengah-rendah' | 'menengah-tinggi' | 'tinggi';

export const SKALA: Skala[] = ['mikro', 'kecil', 'menengah', 'besar'];

export const LABEL_SKALA: Record<Skala, string> = {
  mikro: 'Mikro',
  kecil: 'Kecil',
  menengah: 'Menengah',
  besar: 'Besar',
};

export const RISIKO: Record<Risiko, { label: string; singkat: string; kelas: string; kelasMuda: string }> = {
  rendah: { label: 'Rendah', singkat: 'R', kelas: 'bg-risiko-r text-white', kelasMuda: 'bg-risiko-r-muda text-tinta' },
  'menengah-rendah': {
    label: 'Menengah rendah',
    singkat: 'MR',
    kelas: 'bg-risiko-mr text-white',
    kelasMuda: 'bg-risiko-mr-muda text-tinta',
  },
  'menengah-tinggi': {
    label: 'Menengah tinggi',
    singkat: 'MT',
    kelas: 'bg-risiko-mt text-tinta',
    kelasMuda: 'bg-risiko-mt-muda text-tinta',
  },
  tinggi: { label: 'Tinggi', singkat: 'T', kelas: 'bg-risiko-t text-white', kelasMuda: 'bg-risiko-t-muda text-tinta' },
};

export const URUT_RISIKO: Risiko[] = ['rendah', 'menengah-rendah', 'menengah-tinggi', 'tinggi'];
