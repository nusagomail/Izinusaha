// Membangun versi pratinjau (workers.dev) dan produksi, lalu menjalankan tes hasil build (tests/dist).
// Sama dengan repo situs lain; tes unit tidak diulang di sini (sudah di `npm test`).
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';

function run(cmd, args, env = {}) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', env: { ...process.env, ...env }, shell: process.platform === 'win32' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

for (const [url, outDir] of [
  ['https://izinusaha.nusagomail.workers.dev', 'dist-preview'],
  ['https://urusizin.id', 'dist'],
]) {
  rmSync(outDir, { recursive: true, force: true });
  run('npx', ['astro', 'build', '--outDir', outDir], { SITE_URL: url });
}
run('npx', ['vitest', 'run'], { TES_DIST: '1' });
