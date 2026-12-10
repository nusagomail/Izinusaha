import { defineConfig } from 'vitest/config';
// tests/dist memeriksa hasil build: hanya ikut bila diminta (npm run test:dist), setelah astro build.
const dist = process.env.TES_DIST === '1';
export default defineConfig({ test: { include: [dist ? 'tests/dist/**/*.test.ts' : 'tests/unit/**/*.test.ts'] } });
