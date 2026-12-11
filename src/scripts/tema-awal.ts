/**
 * Skrip kecil di awal <head> (inline, diizinkan CSP lewat hash) yang memasang data-theme sebelum halaman tampil,
 * agar tidak berkedip terang lalu gelap. Urutan: pilihan tersimpan di localStorage, lalu setelan perangkat.
 * Sama dengan pola di repo Coverbanserep dan Multitangki; kunci penyimpanannya `theme`.
 */
export const skripTemaAwal = `(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem('theme')}catch(e){}if(t!=='light'&&t!=='dark'){t='light';try{if(window.matchMedia('(prefers-color-scheme: dark)').matches)t='dark'}catch(e){}}d.dataset.theme=t})();`;
