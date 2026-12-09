import type { RingkasanTahun as Ringkasan } from './types';

/**
 * Ringkasan satu tahun sesuai prototipe Figma (W2-04 & W3-03) dan spec v3 bagian 6.14:
 * satu kartu putih utuh terbagi kolom dengan pemisah vertikal tipis, angka tegas di depan,
 * tanpa skor atau perbandingan dengan pendaki lain (R-007, R-015).
 */
export function RingkasanTahun({ ringkasan }: { ringkasan: Ringkasan }) {
    const petak = [
        { judul: ringkasan.judul, nilai: ringkasan.pendakian, satuan: ringkasan.rincian, catatan: null, aksen: true },
        { judul: 'Total tanjakan', nilai: ringkasan.tanjakan, satuan: 'meter', catatan: ringkasan.tanjakanCatatan, aksen: false },
        { judul: 'Total jarak', nilai: ringkasan.jarak, satuan: 'kilometer', catatan: ringkasan.jarakCatatan, aksen: false },
    ];

    return (
        <section aria-labelledby="judul-ringkasan-tahun">
            <h2 id="judul-ringkasan-tahun" className="sr-only">
                Ringkasan {ringkasan.judul.toLocaleLowerCase('id-ID')}
            </h2>
            <dl className="grid grid-cols-1 divide-y divide-subtle rounded-utama border border-subtle bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {petak.map((p) => (
                    <div key={p.judul} className="flex min-w-0 flex-col px-6 py-5">
                        <dt className="text-label font-semibold text-muted">{p.judul}</dt>
                        <dd
                            data-angka=""
                            className={
                                p.nilai === null
                                    ? 'mt-1.5 text-kecil font-bold text-primary'
                                    : `mt-1 break-words text-judul font-extrabold ${p.aksen ? 'text-brand-ink' : 'text-primary'}`
                            }
                        >
                            {p.nilai ?? 'Belum ada'}
                        </dd>
                        {p.nilai === null ? null : <dd className="mt-0.5 text-label text-secondary">{p.satuan}</dd>}
                        {p.catatan ? <dd className="mt-1 text-label text-muted">{p.catatan}</dd> : null}
                    </div>
                ))}
            </dl>
            <p className="mt-2 text-meta text-muted">{ringkasan.sumber}</p>
        </section>
    );
}
