import { AngkaRingkas } from '@/components/trails/AngkaRingkas';
import { GarisProfil } from '@/components/trails/GarisProfil';
import type { KeadaanLangkah } from '@/components/trips/types';
import { Icon } from '@/components/ui/Icon';
import { Lencana } from '@/components/ui/Lencana';
import { Tautan } from '@/components/ui/Tautan';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';
import { AksiUtama } from './AksiUtama';
import type { KartuPerjalananData } from './types';

const keadaanLangkah: Record<KeadaanLangkah, { bilah: string; kata: string }> = {
    selesai: { bilah: 'bg-brand-700', kata: 'selesai' },
    berikutnya: { bilah: 'bg-aksen-pos', kata: 'langkah berikutnya' },
    belum: { bilah: 'bg-surface-sunken', kata: 'belum' },
};

/**
 * Kartu perjalanan berikutnya (fase B2, Figma W2-01 & prototype 01):
 * diawali foto gunung terkurasi dengan pil tanggal/gaya mengambang (H-15 · Camping),
 * informasi trip, ruas langkah persiapan kritis tanpa persen (R-005), dan tombol aksi utama.
 */
export function KartuPerjalanan({ kartu }: { kartu: KartuPerjalananData }) {
    const { persiapan } = kartu;
    const foto = fotoGunung(`${kartu.jalur} ${kartu.gunung}`);

    return (
        <article aria-labelledby={`perjalanan-${kartu.id}`} className="overflow-hidden rounded-utama border border-subtle bg-surface p-4 sm:p-5">
            <div className="relative overflow-hidden rounded-kartu bg-surface-sunken">
                <img
                    src={foto}
                    alt={`${kartu.jalur}, ${kartu.gunung}`}
                    className="h-36 w-full object-cover sm:h-40"
                />
                <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-3 py-1 text-label font-extrabold text-primary shadow-overlay">
                        {kartu.hari ? <span data-angka>{kartu.hari}</span> : null}
                        {kartu.hari && kartu.jenisTrip ? <span aria-hidden="true">·</span> : null}
                        <span>{kartu.jenisTrip}</span>
                    </span>
                </div>
            </div>

            <div className="mt-4">
                <p className="sr-only">
                    <Lencana nada="merek">{kartu.jenisTrip}</Lencana>
                    {kartu.hari ? <Lencana>{kartu.hari}</Lencana> : null}
                </p>

                <h2 id={`perjalanan-${kartu.id}`} className="wrap-break-word text-judul-kartu font-extrabold text-primary">
                    <Tautan href={kartu.url} className="rounded-xs underline-offset-2 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600">
                        {kartu.nama}
                    </Tautan>
                </h2>
                <p className="mt-0.5 wrap-break-word text-meta text-secondary">
                    {kartu.jalur}, {kartu.gunung}
                </p>
                <p data-angka className="mt-1 flex flex-wrap gap-x-2 text-meta text-secondary">
                    <span>{kartu.tanggal}</span>
                    {kartu.jam ? <span>· Mulai {kartu.jam}</span> : null}
                    {kartu.peserta ? <span>· {kartu.peserta}</span> : null}
                </p>

                {kartu.garis ? <GarisProfil titik={kartu.garis} label={null} className="mt-3" /> : null}
                <AngkaRingkas jalur={kartu.angka} className="mt-2 text-secondary" />

                <ol aria-label="Langkah trip" className="mt-4 flex flex-wrap gap-x-1.5 gap-y-2">
                    {kartu.langkah.map((l) => (
                        <li key={l.kunci} aria-current={l.keadaan === 'berikutnya' ? 'step' : undefined} className="min-w-max flex-1">
                            <span aria-hidden="true" className={kelas('block h-1.5 rounded-full', keadaanLangkah[l.keadaan].bilah)} />
                            <span className={kelas('mt-1.5 flex items-center gap-0.5 text-label', l.keadaan === 'belum' ? 'font-semibold text-secondary' : 'font-bold text-primary')}>
                                {l.judul}
                                {l.keadaan === 'selesai' ? <Icon name="check" size={16} className="text-brand-ink" /> : null}
                            </span>
                            <span className="sr-only">, {keadaanLangkah[l.keadaan].kata}</span>
                        </li>
                    ))}
                </ol>

                {kartu.peringatan ? <p className="mt-3 text-kecil font-bold text-warn-900">{kartu.peringatan}</p> : null}

                <section aria-labelledby={`persiapan-${kartu.id}`} className="mt-4 border-t border-subtle pt-3.5">
                    <h3 id={`persiapan-${kartu.id}`} className="sr-only">
                        Persiapan kritis
                    </h3>
                    {persiapan.jumlah === 0 ? (
                        <p className="text-meta text-secondary">Daftar persiapan belum dibuat. Daftarnya disusun dari jalur ini saat halaman persiapan dibuka.</p>
                    ) : persiapan.berlaku === 0 ? (
                        <p className="text-meta text-secondary">Semua {persiapan.jumlah} butir kritis ditandai Tidak berlaku.</p>
                    ) : (
                        <>
                            <p data-angka className="text-kecil font-bold text-warn-900">
                                Persiapan {persiapan.dikonfirmasi} dari {persiapan.berlaku} butir kritis dikonfirmasi
                            </p>
                            <div aria-hidden="true" className="mt-2 flex gap-1">
                                {Array.from({ length: persiapan.berlaku }, (_, i) => (
                                    <span key={i} className={kelas('h-2 flex-1 rounded-full', i < persiapan.dikonfirmasi ? 'bg-brand-700' : 'border border-control')} />
                                ))}
                            </div>
                            {persiapan.belum.length > 0 ? (
                                <p className="mt-2 wrap-break-word text-meta text-secondary">
                                    Belum dikonfirmasi: {persiapan.belum.join(', ')}
                                    {persiapan.sisa > 0 ? `, dan ${persiapan.sisa} lainnya` : null}.
                                </p>
                            ) : null}
                            {persiapan.menungguBmkg ? <p className="mt-1.5 text-meta text-secondary">{persiapan.menungguBmkg}</p> : null}
                        </>
                    )}
                </section>

                <AksiUtama aksi={kartu.aksi} />
            </div>
        </article>
    );
}
