/**
 * Kelas bersama primitif: fokus terlihat dan umpan balik tekan (spec v3 bagian 8.4 dan 8.6).
 *
 * Satu sumber supaya setiap kontrol menandai fokus dengan cincin yang sama (brand-600,
 * paling sedikit 3:1 terhadap kanvas dan kartu di kedua tema, ColourContrastTest) dan
 * menekan dengan gerak yang sama: menyusut ke 0,98 selama 120 ms. Setelan Gerak dan
 * prefers-reduced-motion memangkas durasinya lewat app.css, jadi di sini tidak ada cabang
 * gerak sendiri.
 */

/** Cincin fokus pada elemen yang difokus itu sendiri. */
export const fokusTerlihat = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2';

/** Cincin fokus pada anak di dalam elemen berkelas group: bentuk visual lebih kecil dari target sentuhnya. */
export const fokusKelompok = 'group-focus-visible:ring-2 group-focus-visible:ring-brand-600 group-focus-visible:ring-offset-2';

/** Cincin fokus pada label yang membungkus input tersembunyi (kontrol segmen). */
export const fokusDiDalam = 'has-focus-visible:ring-2 has-focus-visible:ring-brand-600 has-focus-visible:ring-offset-2';

/**
 * Umpan balik tekan: hanya transform, scale, dan warna yang berpindah, tanpa gerak ketika nonaktif. Tailwind 4
 * menulis active:scale sebagai properti scale tersendiri, bukan bagian transform, jadi scale wajib ada di daftar transisi.
 */
export const umpanTekan = 'transition-[transform,scale,background-color,border-color,color] duration-sentuh ease-gerak active:scale-[0.98] disabled:active:scale-100';

/** Umpan balik tekan untuk anak di dalam elemen berkelas group. */
export const umpanTekanKelompok = 'transition-[transform,scale,background-color,border-color,color] duration-sentuh ease-gerak group-active:scale-[0.98]';

/**
 * Tautan aksi berbentuk tombol ringan dengan garis tepi dan isian latar agar pengguna
 * langsung mengenali bahwa elemen dapat diklik (signifier jelas, target sentuh 44 px, AA).
 */
export const tombolTautan = `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-tombol border border-control bg-surface-sunken px-3.5 py-2 text-kecil font-bold text-brand-ink hover:bg-brand-100 hover:text-brand-900 ${fokusTerlihat} ${umpanTekan}`;
