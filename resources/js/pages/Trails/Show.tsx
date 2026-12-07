import { usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import { KartuGunungApi } from '@/components/trails/KartuGunungApi';
import { LabelKecocokan } from '@/components/trails/LabelKecocokan';
import type { LaporKesalahan } from '@/components/trails/LaporkanKesalahan';
import { ProfilElevasi } from '@/components/trails/ProfilElevasi';
import { GaleriJalur } from '@/components/trails/rinci/GaleriJalur';
import { CuacaKartu, PerizinanKartu, StatusResmiKartu } from '@/components/trails/rinci/Kondisi';
import { LaporanKomunitas } from '@/components/trails/rinci/LaporanKomunitas';
import { PetaJalur } from '@/components/trails/rinci/PetaJalur';
import { SumberHalaman } from '@/components/trails/rinci/SumberHalaman';
import type {
    AngkaBerlabel,
    BarisSumber,
    BarisTantangan,
    ButirPersiapan,
    Cuaca,
    IdentitasJalur,
    KecocokanRinci,
    Komunitas,
    Perizinan,
    PetaJalurData,
    PosJalur,
    ProfilElevasiData,
    Segmen,
    StatusResmiRinci,
} from '@/components/trails/rinci/types';
import { TombolSimpan } from '@/components/trails/TombolSimpan';
import type { GunungApi } from '@/components/trails/types';
import { Button } from '@/components/ui/Button';
import { Icon, type NamaIkon } from '@/components/ui/Icon';
import { ModalPasangMobile } from '@/components/ui/ModalPasangMobile';
import { Tautan } from '@/components/ui/Tautan';
import { fokusTerlihat } from '@/components/ui/gaya';
import { AppLayout } from '@/layouts/AppLayout';
import { useKerangka } from '@/layouts/Kerangka';
import { kelas } from '@/lib/kelas';
import { create as reportsCreate } from '@/routes/reports';
import { compare as trailsCompare, index as trailsIndex } from '@/routes/trails';
import { create as tripsCreate } from '@/routes/trips';
import type { PropsBersama } from '@/types';

interface Props extends PropsBersama {
    trail: IdentitasJalur & { id: number; description: string | null };
    kecocokan: KecocokanRinci | null;
    ujung: { awal: string; akhir: string } | null;
    angkaNaik: AngkaBerlabel[];
    tantangan: BarisTantangan[];
    profilElevasi: ProfilElevasiData | null;
    petaJalur: PetaJalurData;
    pos: PosJalur[];
    waktuDariRekaman: number | null;
    segmen: Segmen[];
    statusResmi: StatusResmiRinci;
    laporKesalahan: LaporKesalahan;
    gunungApi: GunungApi | null;
    perizinan: Perizinan | null;
    cuaca: Cuaca;
    komunitas: Komunitas;
    persiapan: ButirPersiapan[];
    sumber: BarisSumber[];
    mengikutiGunung: boolean;
    ditimbang: boolean;
    adaCatatan: boolean;
    bandingUrl: string | null;
    pengumuman: string;
}

const ikonMetrik: Record<string, NamaIkon> = {
    Jarak: 'path',
    Tanjakan: 'mountains',
    Naik: 'clock',
    Estimasi: 'clock',
    'Pos resmi': 'pos',
};

/**
 * Detail jalur terautentikasi persis prototipe Figma (W2-03):
 * - Kiri: tautan kembali ke Jelajah & peta, galeri bento 3 foto berpil "Lihat di peta",
 *   kepala judul + subjudul + lencana Route Fit, 4 metrik berikon bulat, panel berdampingan
 *   Profil elevasi & Laporan komunitas (biru putus-putus), Peta jalur MapLibre Satelit/Topografi,
 *   daftar titik pos horizontal, dan sumber halaman.
 * - Kanan lengket: Alasan kecocokan (3 baris faktor), Status resmi & prakiraan BMKG live,
 *   tombol primer "Pasang & lacak GPS di ponsel", tombol sekunder "Bandingkan dengan jalur lain",
 *   dan tautan Rencanakan trip.
 */
export default function Show() {
    const {
        trail,
        kecocokan,
        angkaNaik,
        tantangan,
        profilElevasi,
        petaJalur,
        pos,
        statusResmi,
        laporKesalahan,
        gunungApi,
        perizinan,
        cuaca,
        komunitas,
        sumber,
        ditimbang,
        adaCatatan,
        bandingUrl,
        pengumuman,
    } = usePage<Props>().props;

    const { tampilkanToast } = useKerangka();
    const [modalPasang, setModalPasang] = useState(false);

    const adaPeta = petaJalur.geometry !== null || petaJalur.penanda.length > 0;
    const jalurSimpan = { id: trail.id, name: trail.name, ditimbang, adaCatatan };
    const rencanaUrl = tripsCreate.url({ query: { trail: trail.id } });

    const jarakVal = angkaNaik.find((a) => a.label === 'Jarak')?.nilai ?? '-';
    const naikVal = angkaNaik.find((a) => a.label === 'Tanjakan')?.nilai ?? '-';
    const estimasiVal = angkaNaik.find((a) => a.label === 'Naik')?.nilai ?? '-';
    const gayaLabel = tantangan.find((t) => t.judul === 'Area kemah')?.kata === 'Tersedia' ? 'Camping' : 'Tektok';

    const empatMetrik = [
        { label: 'Jarak', nilai: jarakVal, ikon: 'path' as NamaIkon },
        { label: 'Tanjakan', nilai: naikVal === '-' ? '-' : `↑${naikVal}`, ikon: 'mountains' as NamaIkon },
        { label: 'Estimasi', nilai: estimasiVal, ikon: 'clock' as NamaIkon },
        { label: 'Pos resmi', nilai: `${pos.length} pos`, ikon: 'pos' as NamaIkon },
    ];

    const ringkasanBmkg =
        cuaca.available && cuaca.forecast.length > 0 && cuaca.forecast[0]
            ? `${cuaca.referenceArea}: ${cuaca.forecast[0].cuaca}, ${cuaca.forecast[0].suhu} (${cuaca.forecast[0].kelembapan})`
            : cuaca.message ?? 'Prakiraan BMKG sedang dimuat.';

    return (
        <div className="py-6 lg:py-8">
            <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
                <Tautan
                    href={trailsIndex.url()}
                    className={kelas('mb-4 inline-flex min-h-11 items-center gap-1.5 text-meta font-bold text-brand-ink hover:underline', fokusTerlihat)}
                >
                    <Icon name="arrow-left" size={16} />
                    <span>Kembali ke Jelajah &amp; peta</span>
                </Tautan>

                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:items-start">
                    {/* Kolom kiri */}
                    <div className="min-w-0 space-y-6">
                        <GaleriJalur nama={trail.name} gunung={trail.mountain} />

                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="min-w-0">
                                <h1 className="text-halaman font-extrabold tracking-tight text-primary">{trail.name}</h1>
                                <p className="mt-1 text-kecil text-secondary">
                                    {[
                                        trail.mountain,
                                        trail.province,
                                        trail.mdpl,
                                        statusResmi.statusLabel ? `${statusResmi.statusLabel} (${statusResmi.source})` : null,
                                    ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                {kecocokan ? <LabelKecocokan nilai={kecocokan.label} label={kecocokan.labelText} /> : null}
                                <TombolSimpan jalur={jalurSimpan} tampilkanToast={tampilkanToast} />
                            </div>
                        </div>

                        {/* 4 metrik horizontal berikon bulat sesuai Figma W2-03 */}
                        <dl className="grid grid-cols-2 gap-4 border-y border-subtle py-4 sm:grid-cols-4">
                            {empatMetrik.map((m) => (
                                <div key={m.label} className="flex items-center gap-3">
                                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-900">
                                        <Icon name={ikonMetrik[m.label] ?? m.ikon} size={20} />
                                    </span>
                                    <div className="min-w-0">
                                        <dt className="text-label text-muted">{m.label}</dt>
                                        <dd data-angka="" className="text-kecil font-extrabold text-primary">
                                            {m.nilai}
                                        </dd>
                                    </div>
                                </div>
                            ))}
                        </dl>

                        {/* Profil elevasi berdampingan dengan Laporan komunitas biru putus-putus */}
                        <div className="grid gap-5 xl:grid-cols-12 xl:items-stretch">
                            <section aria-labelledby="judul-profil" className="flex flex-col justify-between rounded-utama border border-subtle bg-surface p-5 xl:col-span-7">
                                <h2 id="judul-profil" className="text-subjudul font-extrabold text-primary">
                                    Profil elevasi
                                </h2>
                                <div className="mt-3">
                                    {profilElevasi ? (
                                        <ProfilElevasi profil={profilElevasi} />
                                    ) : (
                                        <p className="text-kecil text-secondary">Data ketinggian belum tersedia.</p>
                                    )}
                                </div>
                            </section>

                            <section className="flex flex-col justify-between space-y-3 xl:col-span-5">
                                <LaporanKomunitas komunitas={komunitas} />
                                <Tautan
                                    href={reportsCreate.url({ query: { trail: trail.id } })}
                                    className="inline-flex min-h-11 items-center text-meta font-bold text-brand-ink hover:underline"
                                >
                                    Laporkan kondisi setelah mendaki
                                </Tautan>
                            </section>
                        </div>

                        {/* Titik pos sepanjang jalur (4 kartu horizontal) */}
                        {pos.length > 0 ? (
                            <section aria-labelledby="judul-pos" className="space-y-3">
                                <h2 id="judul-pos" className="text-subjudul font-extrabold text-primary">
                                    Titik pos sepanjang jalur
                                </h2>
                                <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                    {pos.map((p, idx) => {
                                        const puncak = idx === pos.length - 1;
                                        return (
                                            <li key={p.id} className="flex items-center gap-3 rounded-kartu border border-subtle bg-surface p-3.5">
                                                <span
                                                    aria-hidden="true"
                                                    className={kelas(
                                                        'size-2.5 shrink-0 rounded-full',
                                                        puncak ? 'bg-aksen-pos' : 'bg-brand-700',
                                                    )}
                                                />
                                                <div className="min-w-0">
                                                    <p className="break-words text-meta font-bold text-primary">{p.nama}</p>
                                                    <p data-angka="" className="text-label text-muted">
                                                        {p.elevasi ?? `Pos ${p.urutan}`}
                                                    </p>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </section>
                        ) : null}

                        {/* Peta interaktif MapLibre Satelit | Topografi */}
                        <section id="peta-jalur-bagian" aria-labelledby="judul-peta" className="space-y-2.5">
                            <h2 id="judul-peta" className="text-subjudul font-extrabold text-primary">
                                Peta jalur
                            </h2>
                            {adaPeta ? (
                                <PetaJalur id="peta-jalur" data={petaJalur} label={`Peta jalur ${trail.name} di ${trail.mountain}`} />
                            ) : (
                                <p className="rounded-utama border border-dashed border-control bg-surface px-4 py-3 text-kecil text-secondary">
                                    Garis rute belum dimasukkan kurator.
                                </p>
                            )}
                        </section>

                        {/* Kondisi resmi & prakiraan BMKG rinci */}
                        <section aria-labelledby="judul-kondisi" className="space-y-4">
                            <h2 id="judul-kondisi" className="text-subjudul font-extrabold text-primary">
                                Status resmi &amp; prakiraan BMKG
                            </h2>
                            <div className="grid gap-4 md:grid-cols-2">
                                <StatusResmiKartu status={statusResmi} lapor={laporKesalahan} sasaran={trail.name} />
                                <CuacaKartu cuaca={cuaca} />
                            </div>
                            {gunungApi ? <KartuGunungApi data={gunungApi} /> : null}
                            {perizinan ? <PerizinanKartu izin={perizinan} /> : null}
                        </section>

                        <SumberHalaman sumber={sumber} />
                    </div>

                    {/* Kolom kanan lengket (Figma W2-03): Alasan kecocokan + Status & BMKG + CTA */}
                    <aside aria-label="Kecocokan dan aksi" className="lg:sticky lg:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1.5rem)]">
                        <div className="rounded-utama border border-subtle bg-surface p-6">
                            <h2 className="text-subjudul font-extrabold text-primary">Alasan kecocokan</h2>
                            <p className="mt-1.5 text-meta text-secondary">
                                {kecocokan?.alasan ?? 'Lengkapi profil pendaki Anda untuk melihat penilaian kecocokan jalur ini.'}
                            </p>

                            <dl className="mt-4 divide-y divide-subtle border-y border-subtle text-meta">
                                <div className="flex items-center justify-between gap-3 py-2.5">
                                    <dt className="text-secondary">Tanjakan</dt>
                                    <dd
                                        data-angka=""
                                        className={kelas(
                                            'font-bold',
                                            kecocokan?.label === 'KURANG_COCOK'
                                                ? 'text-fit-kurang-teks'
                                                : kecocokan?.label === 'PERLU_PERSIAPAN'
                                                  ? 'text-fit-perlu-teks'
                                                  : 'text-fit-cocok-teks',
                                        )}
                                    >
                                        {naikVal === '-' ? 'Belum dicatat' : `↑${naikVal}`}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-3 py-2.5">
                                    <dt className="text-secondary">Durasi</dt>
                                    <dd data-angka="" className="font-bold text-primary">
                                        {estimasiVal}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-3 py-2.5">
                                    <dt className="text-secondary">Gaya</dt>
                                    <dd className="font-bold text-brand-ink">{gayaLabel}</dd>
                                </div>
                            </dl>

                            <div className="mt-4 space-y-1.5">
                                <h3 className="text-meta font-extrabold text-primary">Status resmi &amp; BMKG</h3>
                                <p className="text-label text-secondary">
                                    Status: <strong className="text-primary">{statusResmi.statusLabel}</strong> ({statusResmi.source})
                                </p>
                                <p className="text-label text-secondary">{ringkasanBmkg}</p>
                                <p className="text-label text-muted">
                                    Status resmi menjelaskan ketentuan pengelola, bukan jaminan keselamatan.
                                </p>
                            </div>

                            <div className="mt-5 space-y-2.5">
                                <Button
                                    variant="primary"
                                    onClick={() => setModalPasang(true)}
                                    className="w-full rounded-full!"
                                >
                                    <Icon name="device-mobile" size={16} />
                                    Pasang &amp; lacak GPS di ponsel
                                </Button>
                                <Button
                                    variant="secondary"
                                    href={bandingUrl ?? trailsCompare.url()}
                                    className="w-full rounded-full! border-subtle! bg-surface-sunken!"
                                >
                                    Bandingkan dengan jalur lain
                                </Button>
                                <div className="pt-1 text-center">
                                    <Tautan
                                        href={rencanaUrl}
                                        className="inline-flex min-h-11 items-center text-meta font-bold text-brand-ink hover:underline"
                                    >
                                        Rencanakan trip di jalur ini
                                    </Tautan>
                                </div>
                            </div>
                        </div>
                    </aside>
                </div>

                <p role="status" className="sr-only">
                    {pengumuman}
                </p>
                <ModalPasangMobile
                    terbuka={modalPasang}
                    onTutup={() => setModalPasang(false)}
                    tujuanMobile={trail.slug ? `/mobile/jalur/${trail.slug}` : '/mobile'}
                />
            </div>
        </div>
    );
}

Show.layout = (page: ReactNode) => <AppLayout bilahTab={false}>{page}</AppLayout>;
