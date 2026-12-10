export function GET() {
  const m = {
    name: 'izinusaha: syarat izin usaha per KBLI 2025',
    short_name: 'izinusaha',
    start_url: '/',
    display: 'browser',
    background_color: '#f5f7f9',
    theme_color: '#f5f7f9',
    lang: 'id',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(m), { headers: { 'Content-Type': 'application/manifest+json' } });
}
