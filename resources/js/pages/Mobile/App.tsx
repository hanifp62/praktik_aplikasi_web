import { router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { TombolGoogle } from '@/components/akun/TombolGoogle';
import { Mark } from '@/components/brand/Mark';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Field';
import { Icon, type NamaIkon } from '@/components/ui/Icon';
import { JudulHalaman } from '@/components/ui/JudulHalaman';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';
import { keluar } from '@/luring/keluar';
import { simpan as simpanTema } from '@/routes/tema';
import type { PropsBersama } from '@/types';

type TabMobile = 'beranda' | 'jelajah' | 'mendaki' | 'darurat' | 'profil';

interface MobilePageProps extends PropsBersama {
    tabAwal: TabMobile;
    slugAwal: string | null;
    tripAwal: number | null;
    mobileToken: string | null;
    bolehMasukContoh: boolean;
    googleAuthTersedia?: boolean;
    petunjukSandi?: string;
}

interface MobileUser {
    id: number;
    name: string;
    email: string;
    experience_level: string;
    region_preference: string;
    stats: { completed_hikes: number; total_gain_m: number; highest_gain_m: number };
}

interface MobileTrailItem {
    id: number;
    slug: string;
    name: string;
    mountain: string;
    province: string;
    elevation_mdpl: number;
    distance_km: number | null;
    elevation_gain_m: number | null;
    duration_label: string;
    trip_style: string;
    checkpoints_count: number;
    photo_url: string;
    route_fit: { label: string | null; text: string; reason: string } | null;
    official_status: { value: string; label: string };
    weather_adm4_code: string | null;
    weather_reference_area: string | null;
    geometry: { type: 'LineString'; coordinates: Array<[number, number]> } | null;
}

interface MobileTrailDetail {
    trail: {
        id: number;
        slug: string;
        name: string;
        mountain: string;
        province: string;
        elevation_mdpl: number;
        distance_km: number | null;
        elevation_gain_m: number | null;
        photo_url: string;
    };
    route_fit: { label: string | null; labelText: string; alasan: string } | null;
    official_status: { statusLabel: string; source: string; waktu: string | null };
    weather: {
        available: boolean;
        referenceArea?: string;
        source: string;
        diperbarui?: string | null;
        message?: string | null;
        forecast?: Array<{ waktu: string; cuaca: string; suhu: string; kelembapan: string }>;
    };
    checkpoints: Array<{ id: number; urutan: number; nama: string; elevasi?: string | null }>;
}

interface MobileTripItem {
    id: number;
    name: string;
    status: string;
    trip_type: string;
    planned_date: string | null;
    participants_count: number;
    trail: {
        id: number;
        slug: string;
        name: string;
        mountain: string;
        province: string;
        distance_km: number | null;
        elevation_gain_m: number | null;
        duration_label: string;
        photo_url: string;
        checkpoints: Array<{ id: number; sequence: number; name: string; elevation_m: number | null }>;
    };
    preparation: {
        critical_total: number;
        critical_confirmed: number;
        items: Array<{ id: number; label: string; category: string; is_critical: boolean; status: string }>;
    };
    session: {
        id: number;
        status: string;
        started_at: string | null;
        ended_at: string | null;
        paused_at: string | null;
        paused_seconds: number;
        reached_checkpoint_sequence: number;
        moving_seconds: number | null;
    } | null;
}

interface MobileRecentHike {
    id: number;
    trip_plan_id: number | null;
    trail_slug: string | null;
    trail_name: string;
    mountain: string;
    trip_type: string;
    distance_km: number | null;
    elevation_gain_m: number | null;
    photo_url: string;
}

interface GpsPoint {
    latitude: number;
    longitude: number;
    elevation_m: number | null;
    accuracy_m: number | null;
    recorded_at: string;
}

const KUNCI_TOKEN_LOKAL = 'memount_mobile_bearer_token';
const KUNCI_PAKET_LURING = 'memount_mobile_offline_packs';

const daftarTabBawah: Array<{ id: TabMobile; label: string; ikon: NamaIkon }> = [
    { id: 'beranda', label: 'Beranda', ikon: 'house' },
    { id: 'jelajah', label: 'Jelajah', ikon: 'map-trifold' },
    { id: 'mendaki', label: 'GPS', ikon: 'person-simple-hike' },
    { id: 'darurat', label: 'Darurat', ikon: 'warning' },
    { id: 'profil', label: 'Profil', ikon: 'user' },
];

function formatTimer(detik: number): string {
    const h = Math.floor(detik / 3600);
    const m = Math.floor((detik % 3600) / 60);
    const s = detik % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function jarakHaversineKm(a: GpsPoint, b: GpsPoint): number {
    const rad = Math.PI / 180;
    const dLat = (b.latitude - a.latitude) * rad;
    const dLon = (b.longitude - a.longitude) * rad;
    const la1 = a.latitude * rad;
    const la2 = b.latitude * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Aplikasi Mobile PWA terpisah (`/mobile/*`) yang beroperasi di atas API stateless
 * `/api/v1/mobile/*` yang sama dengan Aplikasi Native Expo React Native (`mobile/`).
 */
export default function MobileApp() {
    const {
        auth,
        perangkat,
        tabAwal,
        slugAwal,
        tripAwal,
        mobileToken,
        bolehMasukContoh,
        googleAuthTersedia,
        petunjukSandi,
        tema,
        flash,
        errors,
    } = usePage<MobilePageProps>().props;

    const [token, setToken] = useState<string | null>(() => {
        if (mobileToken) return mobileToken;
        if (typeof window !== 'undefined') {
            return window.localStorage.getItem(KUNCI_TOKEN_LOKAL) ?? window.sessionStorage.getItem(KUNCI_TOKEN_LOKAL);
        }
        return null;
    });

    const [tab, setTab] = useState<TabMobile>(tabAwal);
    const [user, setUser] = useState<MobileUser | null>(null);
    const [trips, setTrips] = useState<MobileTripItem[]>([]);
    const [riwayat, setRiwayat] = useState<MobileRecentHike[]>([]);
    const [trails, setTrails] = useState<MobileTrailItem[]>([]);
    const [detailJalur, setDetailJalur] = useState<MobileTrailDetail | null>(null);
    const [cari, setCari] = useState('');
    const [filterGaya, setFilterGaya] = useState<'' | 'COCOK' | 'TEKTOK' | 'CAMPING'>('');

    const [memuat, setMemuat] = useState(false);
    const [pesanStatus, setPesanStatus] = useState<string | null>(() => flash?.status ?? null);
    const [galat, setGalat] = useState<string | null>(() =>
        typeof errors?.google === 'string' ? errors.google : null,
    );

    // State Masuk & Daftar Mobile (ketika dibuka tanpa sesi Web Desktop)
    const [modeAuth, setModeAuth] = useState<'masuk' | 'daftar'>('masuk');
    const [namaDaftar, setNamaDaftar] = useState('');
    const [emailMasuk, setEmailMasuk] = useState('');
    const [sandiMasuk, setSandiMasuk] = useState('');
    const [konfirmasiSandi, setKonfirmasiSandi] = useState('');
    const [sandiTerlihat, setSandiTerlihat] = useState(false);
    const [konfirmasiTerlihat, setKonfirmasiTerlihat] = useState(false);
    const [ingatPerangkat, setIngatPerangkat] = useState(true);

    // State Live GPS Tracker
    const [tripAktifId, setTripAktifId] = useState<number | null>(tripAwal);
    const [gpsBerjalan, setGpsBerjalan] = useState(false);
    const [dijeda, setDijeda] = useState(false);
    const [detikBerjalan, setDetikBerjalan] = useState(0);
    const [titikGps, setTitikGps] = useState<GpsPoint[]>([]);
    const [posisiTerkini, setPosisiTerkini] = useState<GpsPoint | null>(null);
    const [sinkronSelesaiUrl, setSinkronSelesaiUrl] = useState<string | null>(null);
    const watchRef = useRef<number | null>(null);

    // Paket luring tersimpan di perangkat
    const [paketLuring, setPaketLuring] = useState<Record<string, { slug: string; name: string; savedAt: string }>>(() => {
        if (typeof window === 'undefined') return {};
        try {
            return JSON.parse(window.localStorage.getItem(KUNCI_PAKET_LURING) || '{}');
        } catch {
            return {};
        }
    });

    const [sedangGelap, setSedangGelap] = useState<boolean>(() => {
        if (tema === 'dark') return true;
        if (tema === 'light') return false;
        return typeof window !== 'undefined' && Boolean(window.temaGelapAktif?.());
    });

    useEffect(() => {
        if (mobileToken) {
            setToken(mobileToken);
            if (typeof window !== 'undefined') {
                window.localStorage.setItem(KUNCI_TOKEN_LOKAL, mobileToken);
            }
        }
    }, [mobileToken]);

    useEffect(() => {
        if (flash?.status) {
            setPesanStatus(flash.status);
        }
        if (typeof errors?.google === 'string' && errors.google) {
            setGalat(errors.google);
        }
    }, [flash?.status, errors?.google]);

    const simpanTokenPerangkat = (nilaiToken: string, simpanPermanen: boolean) => {
        setToken(nilaiToken);
        if (typeof window === 'undefined') return;
        if (simpanPermanen) {
            window.localStorage.setItem(KUNCI_TOKEN_LOKAL, nilaiToken);
            window.sessionStorage.removeItem(KUNCI_TOKEN_LOKAL);
        } else {
            window.sessionStorage.setItem(KUNCI_TOKEN_LOKAL, nilaiToken);
            window.localStorage.removeItem(KUNCI_TOKEN_LOKAL);
        }
    };

    const bacaGalatJson = (json: unknown, fallback: string): string => {
        if (json && typeof json === 'object') {
            const payload = json as { message?: string; errors?: Record<string, string[]> };
            if (payload.errors && typeof payload.errors === 'object') {
                const pesanPertama = Object.values(payload.errors).flat().find((v) => typeof v === 'string' && v.trim() !== '');
                if (pesanPertama) return pesanPertama;
            }
            if (typeof payload.message === 'string' && payload.message.trim() !== '') {
                return payload.message;
            }
        }
        return fallback;
    };

    const panggilApi = useCallback(
        async <T,>(path: string, opsi: RequestInit = {}): Promise<T> => {
            const headers: Record<string, string> = {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                ...(opsi.headers as Record<string, string> | undefined),
            };
            if (token) {
                headers.Authorization = `Bearer ${token}`;
            }

            const res = await fetch(path, { ...opsi, headers });
            const json = await res.json().catch(() => ({}));

            if (!res.ok) {
                if (res.status === 401) {
                    setToken(null);
                    if (typeof window !== 'undefined') {
                        window.localStorage.removeItem(KUNCI_TOKEN_LOKAL);
                        window.sessionStorage.removeItem(KUNCI_TOKEN_LOKAL);
                    }
                }
                throw new Error(bacaGalatJson(json, `Permintaan gagal (${res.status})`));
            }

            return json as T;
        },
        [token],
    );

    const muatSemua = useCallback(async () => {
        if (!token) return;
        setMemuat(true);
        setGalat(null);
        try {
            const [meRes, dashRes, trailsRes] = await Promise.all([
                panggilApi<{ user: MobileUser }>('/api/v1/mobile/me'),
                panggilApi<{ upcoming_trips: MobileTripItem[]; recent_hikes: MobileRecentHike[] }>('/api/v1/mobile/dashboard'),
                panggilApi<{ data: MobileTrailItem[] }>('/api/v1/mobile/trails'),
            ]);
            setUser(meRes.user);
            setTrips(dashRes.upcoming_trips);
            setRiwayat(dashRes.recent_hikes);
            setTrails(trailsRes.data);

            const sedangJalan = dashRes.upcoming_trips.find((t) => t.status === 'IN_PROGRESS');
            if (sedangJalan) {
                setTripAktifId(sedangJalan.id);
                setGpsBerjalan(true);
                setDijeda(sedangJalan.session?.status === 'PAUSED');
                setDetikBerjalan(sedangJalan.session?.moving_seconds ?? 0);
            } else if (dashRes.upcoming_trips[0]) {
                const pertamaId = dashRes.upcoming_trips[0].id;
                setTripAktifId((sekarang) => sekarang ?? pertamaId);
            }
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Gagal memuat data Memount Mobile.');
        } finally {
            setMemuat(false);
        }
    }, [token, panggilApi]);

    useEffect(() => {
        void muatSemua();
    }, [muatSemua]);

    const bukaDetailJalur = useCallback(
        async (slug: string) => {
            if (!token) return;
            setGalat(null);
            try {
                const res = await panggilApi<MobileTrailDetail>(`/api/v1/mobile/trails/${slug}`);
                setDetailJalur(res);
                setTab('jelajah');
            } catch (err) {
                setGalat(err instanceof Error ? err.message : 'Gagal memuat rincian jalur.');
            }
        },
        [token, panggilApi],
    );

    useEffect(() => {
        if (slugAwal && token) {
            void bukaDetailJalur(slugAwal);
        }
    }, [slugAwal, token, bukaDetailJalur]);

    // Timer pendakian berjalan
    useEffect(() => {
        if (!gpsBerjalan || dijeda) return;
        const id = window.setInterval(() => {
            setDetikBerjalan((d) => d + 1);
        }, 1000);
        return () => window.clearInterval(id);
    }, [gpsBerjalan, dijeda]);

    // Bersihkan geolocation watcher saat keluar
    useEffect(() => {
        return () => {
            if (watchRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
                navigator.geolocation.clearWatch(watchRef.current);
            }
        };
    }, []);

    const masukMobile = async (e: FormEvent) => {
        e.preventDefault();
        setGalat(null);
        setPesanStatus(null);
        setMemuat(true);
        try {
            const res = await fetch('/api/v1/mobile/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    email: emailMasuk.trim(),
                    password: sandiMasuk,
                    device_name: 'Memount Mobile · PWA',
                    platform: 'pwa',
                }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(bacaGalatJson(json, 'Masuk gagal.'));
            simpanTokenPerangkat(json.token, ingatPerangkat);
            setSandiMasuk('');
            setPesanStatus('Berhasil masuk ke Memount Mobile.');
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Masuk gagal.');
        } finally {
            setMemuat(false);
        }
    };

    const daftarMobile = async (e: FormEvent) => {
        e.preventDefault();
        setGalat(null);
        setPesanStatus(null);

        if (sandiMasuk !== konfirmasiSandi) {
            setGalat('Konfirmasi kata sandi tidak sama dengan kata sandi.');
            return;
        }

        setMemuat(true);
        try {
            const res = await fetch('/api/v1/mobile/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    name: namaDaftar.trim(),
                    email: emailMasuk.trim(),
                    password: sandiMasuk,
                    password_confirmation: konfirmasiSandi,
                    device_name: 'Memount Mobile · PWA',
                    platform: 'pwa',
                }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(bacaGalatJson(json, 'Pendaftaran akun gagal.'));
            simpanTokenPerangkat(json.token, ingatPerangkat);
            setSandiMasuk('');
            setKonfirmasiSandi('');
            setPesanStatus('Akun Memount berhasil dibuat dan langsung masuk.');
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Pendaftaran akun gagal.');
        } finally {
            setMemuat(false);
        }
    };

    const masukContohMobile = async () => {
        setGalat(null);
        setPesanStatus(null);
        setMemuat(true);
        try {
            const res = await fetch('/api/v1/mobile/auth/demo', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({ device_name: 'Memount Mobile · Demo PWA', platform: 'pwa' }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(bacaGalatJson(json, 'Masuk contoh gagal.'));
            simpanTokenPerangkat(json.token, true);
            setPesanStatus('Masuk sebagai Budi Setiawan di Memount Mobile.');
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Masuk contoh gagal.');
        } finally {
            setMemuat(false);
        }
    };

    const tripDipilih = trips.find((t) => t.id === tripAktifId) ?? trips[0] ?? null;

    const toggleButirPersiapan = async (tripId: number, itemId: number) => {
        try {
            const res = await panggilApi<{ item: { id: number; status: string } }>(
                `/api/v1/mobile/trips/${tripId}/preparation/${itemId}/toggle`,
                { method: 'POST' },
            );
            setTrips((daftar) =>
                daftar.map((t) => {
                    if (t.id !== tripId) return t;
                    const baru = t.preparation.items.map((it) =>
                        it.id === itemId ? { ...it, status: res.item.status } : it,
                    );
                    const dikonfirmasi = baru.filter((it) => it.is_critical && it.status === 'CONFIRMED').length;
                    return {
                        ...t,
                        preparation: { ...t.preparation, critical_confirmed: dikonfirmasi, items: baru },
                    };
                }),
            );
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Gagal memperbarui checklist.');
        }
    };

    const unduhPaketLuring = async (trip: MobileTripItem) => {
        setGalat(null);
        try {
            const pack = await panggilApi<{ pack_version: string; trail: { slug: string; name: string } }>(
                `/api/v1/mobile/trips/${trip.id}/offline-pack`,
            );
            const baru = {
                ...paketLuring,
                [pack.trail.slug]: {
                    slug: pack.trail.slug,
                    name: pack.trail.name,
                    savedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                },
            };
            setPaketLuring(baru);
            window.localStorage.setItem(KUNCI_PAKET_LURING, JSON.stringify(baru));
            window.localStorage.setItem(`memount_pack_${pack.trail.slug}`, JSON.stringify(pack));
            setPesanStatus(`Paket luring ${pack.trail.name} tersimpan di perangkat & tersinkron ke Web.`);
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Gagal mengunduh paket luring.');
        }
    };

    const mulaiLiveGps = async (trip: MobileTripItem) => {
        setGalat(null);
        setSinkronSelesaiUrl(null);
        try {
            await panggilApi(`/api/v1/mobile/trips/${trip.id}/start`, { method: 'POST' });
            setTripAktifId(trip.id);
            setGpsBerjalan(true);
            setDijeda(false);
            setTab('mendaki');
            setPesanStatus(`Live GPS aktif untuk ${trip.name}.`);

            if (typeof navigator !== 'undefined' && navigator.geolocation) {
                watchRef.current = navigator.geolocation.watchPosition(
                    (pos) => {
                        const titik: GpsPoint = {
                            latitude: Number(pos.coords.latitude.toFixed(6)),
                            longitude: Number(pos.coords.longitude.toFixed(6)),
                            elevation_m: pos.coords.altitude !== null ? Math.round(pos.coords.altitude) : null,
                            accuracy_m: Math.round(pos.coords.accuracy),
                            recorded_at: new Date().toISOString(),
                        };
                        setPosisiTerkini(titik);
                        setTitikGps((prev) => [...prev, titik]);
                        void panggilApi(`/api/v1/mobile/trips/${trip.id}/track`, {
                            method: 'POST',
                            body: JSON.stringify({ points: [titik] }),
                        }).catch(() => {
                            // Bila sinyal hilang di gunung, titik tetap tersimpan di antrean lokal hingga selesai.
                        });
                    },
                    () => {
                        // Bila GPS perangkat belum aktif di dalam ruangan, pengguna dapat memakai rekam titik jalur.
                    },
                    { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 },
                );
            }
            await muatSemua();
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Gagal memulai pelacakan GPS.');
        }
    };

    const rekamTitikJalur = async () => {
        if (!tripDipilih) return;
        const trailData = trails.find((t) => t.slug === tripDipilih.trail.slug);
        const coords = trailData?.geometry?.coordinates ?? [
            [107.0052, -6.7434],
            [106.9994, -6.7518],
            [106.9938, -6.7615],
            [106.98167, -6.78833],
        ];
        const idx = titikGps.length % coords.length;
        const pasang = coords[idx] ?? [107.0052, -6.7434];
        const [lng, lat] = pasang;
        const elevasi = 1400 + idx * 320;
        const titik: GpsPoint = {
            latitude: lat,
            longitude: lng,
            elevation_m: elevasi,
            accuracy_m: 8,
            recorded_at: new Date().toISOString(),
        };
        setPosisiTerkini(titik);
        setTitikGps((prev) => [...prev, titik]);
        try {
            await panggilApi(`/api/v1/mobile/trips/${tripDipilih.id}/track`, {
                method: 'POST',
                body: JSON.stringify({ points: [titik] }),
            });
            setPesanStatus(`Titik GPS (${lat.toFixed(4)}, ${lng.toFixed(4)}) terekam ke server.`);
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Gagal mengirim titik GPS.');
        }
    };

    const tandaiPosTiba = async (sequence: number, namaPos: string) => {
        if (!tripDipilih) return;
        try {
            await panggilApi(`/api/v1/mobile/trips/${tripDipilih.id}/checkpoints/arrive`, {
                method: 'POST',
                body: JSON.stringify({ sequence }),
            });
            setPesanStatus(`Tiba di ${namaPos} tercatat.`);
            await muatSemua();
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Gagal mencatat kedatangan pos.');
        }
    };

    const jedaAtauLanjut = async () => {
        if (!tripDipilih) return;
        const aksi = dijeda ? 'resume' : 'pause';
        try {
            await panggilApi(`/api/v1/mobile/trips/${tripDipilih.id}/${aksi}`, { method: 'POST' });
            setDijeda(!dijeda);
            setPesanStatus(dijeda ? 'Pelacakan GPS dilanjutkan.' : 'Pelacakan GPS dijeda.');
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Gagal mengubah status jeda.');
        }
    };

    const selesaikanDanSinkron = async () => {
        if (!tripDipilih) return;
        setGalat(null);
        try {
            if (watchRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
                navigator.geolocation.clearWatch(watchRef.current);
                watchRef.current = null;
            }
            if (titikGps.length > 0) {
                await panggilApi(`/api/v1/mobile/trips/${tripDipilih.id}/track`, {
                    method: 'POST',
                    body: JSON.stringify({ points: titikGps.slice(-50) }),
                }).catch(() => {});
            }

            const totalJarakKm = titikGps.reduce((acc, p, i) => {
                const sebelumnya = i > 0 ? titikGps[i - 1] : undefined;
                return sebelumnya ? acc + jarakHaversineKm(sebelumnya, p) : acc;
            }, 0);
            const res = await panggilApi<{ summary_url: string; synced_to_web: boolean }>(
                `/api/v1/mobile/trips/${tripDipilih.id}/finish`,
                {
                    method: 'POST',
                    body: JSON.stringify({
                        completion_state: 'COMPLETED',
                        distance_m: totalJarakKm > 0.2 ? Math.round(totalJarakKm * 1000) : undefined,
                        moving_minutes: Math.max(1, Math.round(detikBerjalan / 60)),
                    }),
                },
            );

            setGpsBerjalan(false);
            setDijeda(false);
            setDetikBerjalan(0);
            setTitikGps([]);
            setSinkronSelesaiUrl(res.summary_url);
            setPesanStatus('Pendakian selesai dan otomatis tersinkron ke Web Desktop!');
            await muatSemua();
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Gagal menyelesaikan pendakian.');
        }
    };

    const buatTripDariJalur = async (slug: string) => {
        setGalat(null);
        try {
            const res = await panggilApi<{ trip: MobileTripItem }>('/api/v1/mobile/trips', {
                method: 'POST',
                body: JSON.stringify({ trail_slug: slug }),
            });
            setDetailJalur(null);
            await mulaiLiveGps(res.trip);
        } catch (err) {
            setGalat(err instanceof Error ? err.message : 'Gagal membuat rencana dari jalur ini.');
        }
    };

    const gantiModeLapangan = () => {
        const target = sedangGelap ? 'light' : 'dark';
        setSedangGelap(!sedangGelap);
        router.post(
            simpanTema.url(),
            { tema: target },
            { preserveScroll: true, onSuccess: () => window.terapkanTema?.() },
        );
    };

    const keluarMobile = async () => {
        await panggilApi('/api/v1/mobile/auth/logout', { method: 'POST' }).catch(() => {});
        if (watchRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
            navigator.geolocation.clearWatch(watchRef.current);
            watchRef.current = null;
        }
        setToken(null);
        setUser(null);
        setTrips([]);
        setRiwayat([]);
        setTrails([]);
        setDetailJalur(null);
        setPaketLuring({});
        setGpsBerjalan(false);
        setDijeda(false);
        setModeAuth('masuk');
        setNamaDaftar('');
        setEmailMasuk('');
        setSandiMasuk('');
        setKonfirmasiSandi('');
        setTab('beranda');
        setGalat(null);
        setPesanStatus('Anda telah keluar dari Memount Mobile.');
        if (typeof window !== 'undefined') {
            window.localStorage.removeItem(KUNCI_TOKEN_LOKAL);
            window.sessionStorage.removeItem(KUNCI_TOKEN_LOKAL);
            window.localStorage.removeItem(KUNCI_PAKET_LURING);
            for (const key of Object.keys(window.localStorage)) {
                if (key.startsWith('memount_pack_')) {
                    window.localStorage.removeItem(key);
                }
            }
        }
        if (auth.user !== null) {
            await keluar(perangkat?.kunci ?? null, 'kartu');
        }
    };

    const jalurTersaring = trails.filter((t) => {
        const cocokKata =
            cari.trim() === ''
            || `${t.name} ${t.mountain} ${t.province}`.toLowerCase().includes(cari.trim().toLowerCase());
        if (!cocokKata) return false;
        if (filterGaya === 'COCOK') return t.route_fit?.label === 'COCOK';
        if (filterGaya === 'TEKTOK') return t.trip_style === 'Tektok';
        if (filterGaya === 'CAMPING') return t.trip_style === 'Camping';
        return true;
    });

    const jarakTerekamKm = titikGps.reduce((acc, p, i) => {
        const sebelumnya = i > 0 ? titikGps[i - 1] : undefined;
        return sebelumnya ? acc + jarakHaversineKm(sebelumnya, p) : acc;
    }, 0);

    return (
        <div className="min-h-dvh bg-surface-sunken text-primary">
            <JudulHalaman />
            {/* Cangkang aplikasi ponsel (full-bleed di ponsel, terbingkai rapi di layar lebar) */}
            <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col border-x border-subtle bg-canvas shadow-overlay">
                {/* Kepala Mobile */}
                <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-subtle bg-surface/95 px-4 py-3 backdrop-blur-sm">
                    <div className="flex items-center gap-2.5">
                        <Mark lencana className="size-9" />
                        <div className="leading-tight">
                            <p className="text-meta font-extrabold uppercase tracking-[0.05em] text-primary">Memount Mobile</p>
                            <p className="text-label font-semibold text-brand-ink">
                                {gpsBerjalan ? '● Live GPS Aktif' : 'Pendamping Lapangan · PWA'}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={gantiModeLapangan}
                            aria-label={sedangGelap ? 'Mode Terang' : 'Mode Gelap AAA 7:1'}
                            className={kelas(
                                'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-surface-sunken text-primary',
                                fokusTerlihat,
                                umpanTekan,
                            )}
                        >
                            <Icon name={sedangGelap ? 'sun' : 'moon'} size={20} />
                        </button>
                        <a
                            href="/dashboard"
                            className="inline-flex min-h-11 items-center rounded-full border border-subtle bg-surface-sunken px-3 text-label font-bold text-secondary hover:text-primary"
                        >
                            Web
                        </a>
                    </div>
                </header>

                {/* Konten utama */}
                <main className="flex-1 space-y-4 px-4 pb-24 pt-4">
                    {pesanStatus ? (
                        <p role="status" className="rounded-kartu border border-brand-300 bg-brand-100 px-3.5 py-2.5 text-meta font-semibold text-brand-900">
                            {pesanStatus}
                        </p>
                    ) : null}
                    {galat ? (
                        <p role="alert" className="rounded-kartu border border-danger-300 bg-danger-100 px-3.5 py-2.5 text-meta font-semibold text-danger-900">
                            {galat}
                        </p>
                    ) : null}

                    {/* Layar Masuk & Buat Akun Mobile bila belum memiliki Bearer Token */}
                    {!token ? (
                        <section className="space-y-5 rounded-utama border border-subtle bg-surface p-6">
                            <div className="text-center">
                                <div className="flex justify-center">
                                    <Mark lencana className="size-14" />
                                </div>
                                <h1 className="mt-3 text-bagian font-extrabold text-primary">
                                    {modeAuth === 'masuk' ? 'Masuk ke Memount Mobile' : 'Buat akun Memount'}
                                </h1>
                                <p className="mt-1 text-meta text-secondary">
                                    {modeAuth === 'masuk'
                                        ? 'Rekam Live GPS, simpan peta satelit luring, cek cuaca BMKG, dan sinkronkan langsung ke Web Anda.'
                                        : 'Satu akun Memount langsung terhubung antara Aplikasi Mobile dan Web Desktop Anda.'}
                                </p>
                            </div>

                            <form onSubmit={modeAuth === 'masuk' ? masukMobile : daftarMobile} className="space-y-3.5" noValidate>
                                {modeAuth === 'daftar' ? (
                                    <div>
                                        <label htmlFor="m-nama" className="block text-meta font-bold text-primary">
                                            Nama Lengkap
                                        </label>
                                        <div className="relative mt-1.5">
                                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true">
                                                <Icon name="user" size={20} />
                                            </span>
                                            <input
                                                id="m-nama"
                                                name="name"
                                                type="text"
                                                required
                                                autoComplete="name"
                                                value={namaDaftar}
                                                onChange={(e) => setNamaDaftar(e.target.value)}
                                                placeholder="Nama lengkap Anda"
                                                className="min-h-12 w-full rounded-control border border-subtle bg-surface-sunken py-3 pl-11 pr-3.5 text-isi text-primary placeholder:text-muted focus:border-brand-600 focus:bg-surface focus:ring-2 focus:ring-brand-600"
                                            />
                                        </div>
                                    </div>
                                ) : null}

                                <div>
                                    <label htmlFor="m-email" className="block text-meta font-bold text-primary">
                                        Email
                                    </label>
                                    <div className="relative mt-1.5">
                                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                                                <rect x="3" y="5" width="18" height="14" rx="2" />
                                                <path d="m3 7 9 6 9-6" />
                                            </svg>
                                        </span>
                                        <input
                                            id="m-email"
                                            name="email"
                                            type="email"
                                            required
                                            autoComplete="username"
                                            value={emailMasuk}
                                            onChange={(e) => setEmailMasuk(e.target.value)}
                                            placeholder="anda@contoh.id"
                                            className="min-h-12 w-full rounded-control border border-subtle bg-surface-sunken py-3 pl-11 pr-3.5 text-isi text-primary placeholder:text-muted focus:border-brand-600 focus:bg-surface focus:ring-2 focus:ring-brand-600"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <label htmlFor="m-pass" className="block text-meta font-bold text-primary">
                                            Kata Sandi
                                        </label>
                                        {modeAuth === 'masuk' ? (
                                            <a
                                                href="/forgot-password"
                                                className={kelas('inline-flex min-h-11 items-center text-label font-bold text-brand-ink hover:underline', fokusTerlihat)}
                                            >
                                                Lupa kata sandi?
                                            </a>
                                        ) : null}
                                    </div>
                                    <div className="relative mt-1.5">
                                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true">
                                            <Icon name="lock-simple" size={20} />
                                        </span>
                                        <input
                                            id="m-pass"
                                            name="password"
                                            type={sandiTerlihat ? 'text' : 'password'}
                                            required
                                            autoComplete={modeAuth === 'masuk' ? 'current-password' : 'new-password'}
                                            value={sandiMasuk}
                                            onChange={(e) => setSandiMasuk(e.target.value)}
                                            placeholder={modeAuth === 'masuk' ? 'Masukkan kata sandi' : 'Minimal 8 karakter'}
                                            className="min-h-12 w-full rounded-control border border-subtle bg-surface-sunken py-3 pl-11 pr-12 text-isi text-primary placeholder:text-muted focus:border-brand-600 focus:bg-surface focus:ring-2 focus:ring-brand-600"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setSandiTerlihat((v) => !v)}
                                            aria-label={sandiTerlihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                            className={kelas(
                                                'absolute right-1 top-1/2 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-control text-secondary hover:text-primary',
                                                fokusTerlihat,
                                            )}
                                        >
                                            <Icon name={sandiTerlihat ? 'eye-slash' : 'eye'} size={20} />
                                        </button>
                                    </div>
                                    {modeAuth === 'daftar' && petunjukSandi ? (
                                        <p className="mt-1 text-label text-muted">{petunjukSandi}</p>
                                    ) : null}
                                </div>

                                {modeAuth === 'daftar' ? (
                                    <div>
                                        <label htmlFor="m-pass-confirm" className="block text-meta font-bold text-primary">
                                            Konfirmasi Kata Sandi
                                        </label>
                                        <div className="relative mt-1.5">
                                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true">
                                                <Icon name="lock-simple" size={20} />
                                            </span>
                                            <input
                                                id="m-pass-confirm"
                                                name="password_confirmation"
                                                type={konfirmasiTerlihat ? 'text' : 'password'}
                                                required
                                                autoComplete="new-password"
                                                value={konfirmasiSandi}
                                                onChange={(e) => setKonfirmasiSandi(e.target.value)}
                                                placeholder="Ulangi kata sandi"
                                                className="min-h-12 w-full rounded-control border border-subtle bg-surface-sunken py-3 pl-11 pr-12 text-isi text-primary placeholder:text-muted focus:border-brand-600 focus:bg-surface focus:ring-2 focus:ring-brand-600"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setKonfirmasiTerlihat((v) => !v)}
                                                aria-label={konfirmasiTerlihat ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                                                className={kelas(
                                                    'absolute right-1 top-1/2 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-control text-secondary hover:text-primary',
                                                    fokusTerlihat,
                                                )}
                                            >
                                                <Icon name={konfirmasiTerlihat ? 'eye-slash' : 'eye'} size={20} />
                                            </button>
                                        </div>
                                    </div>
                                ) : null}

                                <label htmlFor="m-ingat" className="inline-flex min-h-11 items-center gap-2.5">
                                    <Checkbox
                                        id="m-ingat"
                                        checked={ingatPerangkat}
                                        onChange={(e) => setIngatPerangkat(e.target.checked)}
                                    />
                                    <span className="text-meta text-secondary">Ingat saya di perangkat ini</span>
                                </label>

                                <Button type="submit" processing={memuat} className="w-full rounded-control!">
                                    {modeAuth === 'masuk' ? 'Masuk' : 'Buat akun'}
                                </Button>
                            </form>

                            <TombolGoogle
                                intent="mobile"
                                mode={modeAuth === 'daftar' ? 'register' : 'login'}
                                tersedia={Boolean(googleAuthTersedia)}
                            />

                            {bolehMasukContoh ? (
                                <Button
                                    type="button"
                                    variant="secondary"
                                    processing={memuat}
                                    onClick={masukContohMobile}
                                    className="w-full rounded-control!"
                                >
                                    Masuk akun pratinjau (Budi Setiawan)
                                </Button>
                            ) : null}

                            <p className="text-center text-meta text-secondary">
                                {modeAuth === 'masuk' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setGalat(null);
                                        setPesanStatus(null);
                                        setModeAuth(modeAuth === 'masuk' ? 'daftar' : 'masuk');
                                    }}
                                    className={kelas('inline-flex min-h-11 items-center font-bold text-brand-ink hover:underline', fokusTerlihat)}
                                >
                                    {modeAuth === 'masuk' ? 'Buat akun' : 'Masuk'}
                                </button>
                            </p>
                        </section>
                    ) : (
                        <>
                            {/* TAB 1: BERANDA MOBILE */}
                            {tab === 'beranda' ? (
                                <div className="space-y-4">
                                    <section className="rounded-utama border border-subtle bg-surface p-4">
                                        <p className="text-label font-semibold text-muted">Pendaki aktif</p>
                                        <h1 className="text-judul-kartu font-extrabold text-primary">{user?.name ?? 'Memuat...'}</h1>
                                        <p className="text-meta text-secondary">
                                            {user ? `${user.experience_level} · ${user.region_preference}` : ''}
                                        </p>
                                        {user ? (
                                            <dl className="mt-3 flex items-start justify-between gap-2 border-t border-subtle pt-3 text-center">
                                                <div className="min-w-0 flex-1">
                                                    <dd data-angka="" className="text-kecil font-extrabold text-primary">{user.stats.completed_hikes}</dd>
                                                    <dt className="text-label text-muted">Pendakian</dt>
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <dd data-angka="" className="text-kecil font-extrabold text-brand-ink">{user.stats.total_gain_m.toLocaleString('id-ID')} m</dd>
                                                    <dt className="text-label text-muted">Tanjakan</dt>
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <dd data-angka="" className="text-kecil font-extrabold text-primary">{Object.keys(paketLuring).length}</dd>
                                                    <dt className="text-label text-muted">Paket Luring</dt>
                                                </div>
                                            </dl>
                                        ) : null}
                                    </section>

                                    {tripDipilih ? (
                                        <section className="overflow-hidden rounded-utama border border-subtle bg-surface p-4">
                                            <div className="relative overflow-hidden rounded-kartu">
                                                <img
                                                    src={fotoGunung(tripDipilih.trail.slug, tripDipilih.trail.photo_url)}
                                                    alt={tripDipilih.name}
                                                    className="h-36 w-full object-cover"
                                                />
                                                <span className="absolute left-3 top-3 rounded-full bg-surface/95 px-3 py-1 text-label font-extrabold text-primary">
                                                    {tripDipilih.status === 'IN_PROGRESS' ? 'Sedang Mendaki' : tripDipilih.trip_type}
                                                </span>
                                            </div>
                                            <h2 className="mt-3 text-judul-kartu font-extrabold text-primary">{tripDipilih.name}</h2>
                                            <p className="text-meta text-secondary">
                                                {tripDipilih.trail.mountain} · {tripDipilih.planned_date ?? 'Terjadwal'} · {tripDipilih.participants_count} peserta
                                            </p>

                                            {/* Checklist persiapan kritis interaktif */}
                                            {tripDipilih.preparation.items.length > 0 ? (
                                                <div className="mt-3 rounded-kartu bg-surface-sunken p-3">
                                                    <p className="text-label font-bold text-warn-900">
                                                        Persiapan kritis: {tripDipilih.preparation.critical_confirmed} dari {tripDipilih.preparation.critical_total} butir
                                                    </p>
                                                    <ul className="mt-2 space-y-1.5">
                                                        {tripDipilih.preparation.items.filter((i) => i.is_critical).slice(0, 5).map((item) => {
                                                            const selesai = item.status === 'CONFIRMED';
                                                            return (
                                                                <li key={item.id}>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => void toggleButirPersiapan(tripDipilih.id, item.id)}
                                                                        className="flex min-h-11 w-full items-center gap-2.5 rounded-control px-2 text-left text-meta hover:bg-surface"
                                                                    >
                                                                        <span
                                                                            className={kelas(
                                                                                'inline-flex size-5 shrink-0 items-center justify-center rounded-sm border',
                                                                                selesai ? 'border-brand-700 bg-brand-700 text-on-brand' : 'border-control bg-surface',
                                                                            )}
                                                                        >
                                                                            {selesai ? <Icon name="check" size={16} /> : null}
                                                                        </span>
                                                                        <span className={selesai ? 'text-muted line-through' : 'font-medium text-primary'}>
                                                                            {item.label}
                                                                        </span>
                                                                    </button>
                                                                </li>
                                                            );
                                                        })}
                                                    </ul>
                                                </div>
                                            ) : null}

                                            <div className="mt-4 grid grid-cols-2 gap-2">
                                                <Button size="sm" onClick={() => void mulaiLiveGps(tripDipilih)} className="rounded-full!">
                                                    <Icon name="person-simple-hike" size={16} />
                                                    {tripDipilih.status === 'IN_PROGRESS' ? 'Buka GPS' : 'Mulai GPS'}
                                                </Button>
                                                <Button variant="secondary" size="sm" onClick={() => void unduhPaketLuring(tripDipilih)} className="rounded-full!">
                                                    <Icon name="download-simple" size={16} />
                                                    Paket Luring
                                                </Button>
                                            </div>
                                        </section>
                                    ) : null}

                                    {/* Riwayat terakhir tersinkron */}
                                    <section className="rounded-utama border border-subtle bg-surface p-4">
                                        <div className="flex items-center justify-between">
                                            <h2 className="text-kecil font-extrabold text-primary">Riwayat tersinkron ke Web</h2>
                                            <a href="/progres" className="text-label font-bold text-brand-ink hover:underline">
                                                Buka Web
                                            </a>
                                        </div>
                                        <ul className="mt-3 divide-y divide-subtle">
                                            {riwayat.slice(0, 3).map((r) => (
                                                <li key={r.id} className="flex items-center gap-3 py-2.5">
                                                    <img
                                                        src={fotoGunung(r.trail_slug ?? r.trail_name, r.photo_url)}
                                                        alt=""
                                                        aria-hidden="true"
                                                        className="size-11 shrink-0 rounded-control object-cover"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="break-words text-meta font-bold text-primary">{r.trail_name}</p>
                                                        <p className="text-label text-muted">
                                                            {[r.trip_type, r.distance_km ? `${r.distance_km} km` : null, r.elevation_gain_m ? `↑${r.elevation_gain_m} m` : null].filter(Boolean).join(' · ')}
                                                        </p>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    </section>
                                </div>
                            ) : null}

                            {/* TAB 2: JELAJAH & BMKG MOBILE */}
                            {tab === 'jelajah' ? (
                                <div className="space-y-4">
                                    {detailJalur ? (
                                        <section className="space-y-4 rounded-utama border border-subtle bg-surface p-4">
                                            <button
                                                type="button"
                                                onClick={() => setDetailJalur(null)}
                                                className="inline-flex min-h-11 items-center gap-1.5 text-meta font-bold text-brand-ink"
                                            >
                                                <Icon name="arrow-left" size={16} />
                                                Kembali ke daftar jalur
                                            </button>
                                            <img
                                                src={fotoGunung(detailJalur.trail.slug, detailJalur.trail.photo_url)}
                                                alt={detailJalur.trail.name}
                                                className="h-44 w-full rounded-kartu object-cover"
                                            />
                                            <div>
                                                <h1 className="text-bagian font-extrabold text-primary">{detailJalur.trail.name}</h1>
                                                <p className="text-meta text-secondary">
                                                    {detailJalur.trail.mountain}, {detailJalur.trail.province} · {detailJalur.trail.elevation_mdpl.toLocaleString('id-ID')} mdpl
                                                </p>
                                            </div>

                                            {detailJalur.route_fit ? (
                                                <div className="rounded-kartu bg-surface-sunken p-3.5">
                                                    <p className="text-meta font-extrabold text-primary">Route Fit: {detailJalur.route_fit.labelText}</p>
                                                    <p className="mt-1 text-label text-secondary">{detailJalur.route_fit.alasan}</p>
                                                </div>
                                            ) : null}

                                            {/* Cuaca BMKG Live */}
                                            <div className="rounded-kartu border border-subtle bg-surface-sunken p-3.5">
                                                <p className="text-meta font-extrabold text-primary">Prakiraan Cuaca BMKG (Live)</p>
                                                <p className="mt-0.5 text-label text-secondary">
                                                    Status balai: <strong className="text-primary">{detailJalur.official_status?.statusLabel ?? 'Belum diketahui'}</strong>
                                                </p>
                                                <p className="mt-0.5 text-label text-muted">
                                                    Status resmi menjelaskan ketentuan pengelola, bukan jaminan keselamatan.
                                                </p>
                                                {detailJalur.weather.available && detailJalur.weather.forecast && detailJalur.weather.forecast.length > 0 ? (
                                                    <ul className="mt-2 space-y-1.5 text-label">
                                                        {detailJalur.weather.forecast.slice(0, 3).map((row) => (
                                                            <li key={row.waktu} className="flex items-center justify-between gap-2 rounded-xs bg-surface px-2.5 py-1.5">
                                                                <span className="font-semibold text-primary">{row.waktu}</span>
                                                                <span className="text-secondary">{row.cuaca}</span>
                                                                <span data-angka="" className="font-bold text-brand-ink">{row.suhu} · {row.kelembapan}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <p className="mt-1 text-label text-muted">{detailJalur.weather.message ?? 'Prakiraan BMKG belum tersedia.'}</p>
                                                )}
                                            </div>

                                            <Button onClick={() => void buatTripDariJalur(detailJalur.trail.slug)} className="w-full rounded-full!">
                                                <Icon name="person-simple-hike" size={16} />
                                                Mulai Rekam GPS di Jalur Ini
                                            </Button>
                                        </section>
                                    ) : (
                                        <>
                                            <input
                                                type="search"
                                                value={cari}
                                                onChange={(e) => setCari(e.target.value)}
                                                placeholder="Cari gunung atau jalur..."
                                                aria-label="Cari gunung atau jalur"
                                                className="min-h-12 w-full rounded-full border border-subtle bg-surface px-4 text-isi text-primary placeholder:text-muted"
                                            />
                                            <div className="flex flex-wrap gap-2">
                                                {(['', 'COCOK', 'TEKTOK', 'CAMPING'] as const).map((g) => (
                                                    <button
                                                        key={g || 'SEMUA'}
                                                        type="button"
                                                        onClick={() => setFilterGaya(g)}
                                                        className={kelas(
                                                            'min-h-11 rounded-full border px-3.5 text-label font-bold',
                                                            filterGaya === g
                                                                ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                                : 'border-subtle bg-surface text-secondary',
                                                        )}
                                                    >
                                                        {g === '' ? 'Semua' : g === 'COCOK' ? 'Cocok' : g === 'TEKTOK' ? 'Tektok' : 'Camping'}
                                                    </button>
                                                ))}
                                            </div>
                                            {jalurTersaring.length === 0 ? (
                                                <p className="rounded-utama border border-subtle bg-surface p-5 text-center text-kecil text-secondary">
                                                    Belum ada jalur yang sesuai pencarian ini.
                                                </p>
                                            ) : (
                                                <ul className="space-y-3">
                                                    {jalurTersaring.map((item) => (
                                                        <li key={item.id}>
                                                            <button
                                                                type="button"
                                                                onClick={() => void bukaDetailJalur(item.slug)}
                                                                className="flex min-h-11 w-full items-center gap-3 rounded-utama border border-subtle bg-surface p-3 text-left hover:border-brand-700"
                                                            >
                                                                <img
                                                                    src={fotoGunung(item.slug, item.photo_url)}
                                                                    alt=""
                                                                    aria-hidden="true"
                                                                    className="h-16 w-20 shrink-0 rounded-kartu object-cover"
                                                                />
                                                                <div className="min-w-0 flex-1">
                                                                    <p className="break-words text-kecil font-extrabold text-primary">{item.name}</p>
                                                                    <p className="break-words text-label text-muted">
                                                                        {item.province} · {item.official_status.label}
                                                                    </p>
                                                                    <p data-angka="" className="mt-1 text-label font-bold text-brand-ink">
                                                                        {[item.distance_km ? `${item.distance_km} km` : null, item.elevation_gain_m ? `↑${item.elevation_gain_m} m` : null, item.route_fit?.text].filter(Boolean).join(' · ')}
                                                                    </p>
                                                                </div>
                                                            </button>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </>
                                    )}
                                </div>
                            ) : null}

                            {/* TAB 3: LIVE GPS TRACKER */}
                            {tab === 'mendaki' ? (
                                <div className="space-y-4">
                                    {sinkronSelesaiUrl ? (
                                        <section className="space-y-3 rounded-utama border border-brand-300 bg-brand-100 p-5 text-center">
                                            <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-brand-700 text-on-brand">
                                                <Icon name="check" size={24} />
                                            </span>
                                            <h2 className="text-judul-kartu font-extrabold text-brand-900">Pendakian Tersinkron ke Web!</h2>
                                            <p className="text-meta text-brand-900">
                                                Riwayat, waktu bergerak, dan elevasi sudah tercatat di basis data bersama.
                                            </p>
                                            <div className="flex flex-col gap-2 pt-1">
                                                <Button href={sinkronSelesaiUrl} className="w-full rounded-full!">
                                                    Lihat ringkasan di Web Desktop
                                                </Button>
                                                <Button variant="secondary" onClick={() => setSinkronSelesaiUrl(null)} className="w-full rounded-full!">
                                                    Tutup
                                                </Button>
                                            </div>
                                        </section>
                                    ) : null}

                                    <section className="rounded-utama border border-subtle bg-surface p-5">
                                        <p className="text-label font-bold uppercase tracking-wider text-brand-ink">
                                            {gpsBerjalan ? (dijeda ? 'Jeda Pendakian' : 'Live GPS Sedang Merekam') : 'Siap Merekam Jalur'}
                                        </p>
                                        <h1 className="mt-1 text-bagian font-extrabold text-primary">
                                            {tripDipilih ? tripDipilih.name : 'Pilih jalur dari tab Jelajah'}
                                        </h1>

                                        {/* Telemetri kontras tinggi */}
                                        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-kartu bg-surface-sunken p-4">
                                            <div>
                                                <dt className="text-label text-muted">Waktu bergerak</dt>
                                                <dd data-angka="" className="mt-0.5 text-bagian font-extrabold text-primary">
                                                    {formatTimer(detikBerjalan)}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-label text-muted">Jarak GPS</dt>
                                                <dd data-angka="" className="mt-0.5 text-bagian font-extrabold text-brand-ink">
                                                    {jarakTerekamKm.toFixed(2)} km
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-label text-muted">Titik terekam</dt>
                                                <dd data-angka="" className="mt-0.5 text-subjudul font-extrabold text-primary">
                                                    {titikGps.length} titik
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-label text-muted">Elevasi / Akurasi</dt>
                                                <dd data-angka="" className="mt-0.5 text-subjudul font-extrabold text-primary">
                                                    {posisiTerkini?.elevation_m ? `${posisiTerkini.elevation_m} mdpl` : '-'}
                                                </dd>
                                            </div>
                                        </dl>

                                        {tripDipilih ? (
                                            <div className="mt-4 space-y-2.5">
                                                {!gpsBerjalan ? (
                                                    <Button onClick={() => void mulaiLiveGps(tripDipilih)} className="w-full rounded-full!">
                                                        Mulai Rekam Live GPS
                                                    </Button>
                                                ) : (
                                                    <>
                                                        <div className="grid grid-cols-2 gap-2.5">
                                                            <Button variant="secondary" onClick={() => void jedaAtauLanjut()} className="rounded-full!">
                                                                {dijeda ? 'Lanjutkan' : 'Jeda'}
                                                            </Button>
                                                            <Button variant="secondary" onClick={() => void rekamTitikJalur()} className="rounded-full!">
                                                                Rekam Titik GPS
                                                            </Button>
                                                        </div>
                                                        <Button onClick={() => void selesaikanDanSinkron()} className="w-full rounded-full!">
                                                            Selesaikan &amp; Sinkron ke Web
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        ) : null}
                                    </section>

                                    {/* Penanda pos interaktif */}
                                    {tripDipilih && tripDipilih.trail.checkpoints.length > 0 ? (
                                        <section className="rounded-utama border border-subtle bg-surface p-4">
                                            <h2 className="text-kecil font-extrabold text-primary">Penanda pos jalur</h2>
                                            <ol className="mt-3 space-y-2">
                                                {tripDipilih.trail.checkpoints.map((cp) => {
                                                    const tercapai = (tripDipilih.session?.reached_checkpoint_sequence ?? 0) >= cp.sequence;
                                                    return (
                                                        <li key={cp.id} className="flex items-center justify-between gap-3 rounded-control bg-surface-sunken px-3 py-2.5">
                                                            <div>
                                                                <p className="text-meta font-bold text-primary">
                                                                    {cp.sequence}. {cp.name}
                                                                </p>
                                                                <p className="text-label text-muted">
                                                                    {cp.elevation_m ? `${cp.elevation_m.toLocaleString('id-ID')} mdpl` : 'Pos resmi'}
                                                                </p>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                disabled={!gpsBerjalan || tercapai}
                                                                onClick={() => void tandaiPosTiba(cp.sequence, cp.name)}
                                                                className={kelas(
                                                                    'min-h-11 rounded-full px-3.5 text-label font-bold',
                                                                    tercapai
                                                                        ? 'bg-fit-cocok text-fit-cocok-teks'
                                                                        : gpsBerjalan
                                                                          ? 'bg-brand-700 text-on-brand'
                                                                          : 'bg-surface text-muted',
                                                                )}
                                                            >
                                                                {tercapai ? 'Tercapai' : 'Tandai tiba'}
                                                            </button>
                                                        </li>
                                                    );
                                                })}
                                            </ol>
                                        </section>
                                    ) : null}
                                </div>
                            ) : null}

                            {/* TAB 4: KARTU DARURAT SOS 112/115 */}
                            {tab === 'darurat' ? (
                                <div className="space-y-4">
                                    <section className="rounded-utama border-2 border-danger-600 bg-surface p-5">
                                        <p className="text-label font-extrabold uppercase tracking-wider text-danger-900">
                                            Kartu Darurat Luring
                                        </p>
                                        <h1 className="mt-1 text-bagian font-extrabold text-primary">Bantuan Darurat Gunung</h1>
                                        <p className="mt-1 text-meta text-secondary">
                                            Nomor panggilan darurat tetap dapat dihubungi lewat jaringan seluler darurat meski tanpa paket data.
                                        </p>

                                        <div className="mt-4 grid grid-cols-2 gap-3">
                                            <a
                                                href="tel:112"
                                                className="flex min-h-14 flex-col items-center justify-center rounded-kartu bg-danger-600 px-4 py-3 text-center text-on-brand"
                                            >
                                                <span className="text-bagian font-extrabold">112</span>
                                                <span className="text-label font-semibold">Darurat Nasional</span>
                                            </a>
                                            <a
                                                href="tel:115"
                                                className="flex min-h-14 flex-col items-center justify-center rounded-kartu bg-brand-700 px-4 py-3 text-center text-on-brand"
                                            >
                                                <span className="text-bagian font-extrabold">115</span>
                                                <span className="text-label font-semibold">BASARNAS SAR</span>
                                            </a>
                                        </div>

                                        <div className="mt-4 rounded-kartu bg-surface-sunken p-3.5">
                                            <p className="text-label font-bold text-primary">Koordinat GPS Terakhir</p>
                                            <p data-angka="" className="mt-1 text-kecil font-extrabold text-brand-ink">
                                                {posisiTerkini
                                                    ? `${posisiTerkini.latitude.toFixed(6)}, ${posisiTerkini.longitude.toFixed(6)}`
                                                    : 'Aktifkan GPS di tab GPS untuk membaca koordinat'}
                                            </p>
                                            {posisiTerkini ? (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        void navigator.clipboard?.writeText(`${posisiTerkini.latitude}, ${posisiTerkini.longitude}`);
                                                        setPesanStatus('Koordinat GPS disalin ke papan klip.');
                                                    }}
                                                    className="mt-2 inline-flex min-h-11 items-center text-label font-bold text-brand-ink underline"
                                                >
                                                    Salin koordinat GPS
                                                </button>
                                            ) : null}
                                        </div>
                                    </section>
                                </div>
                            ) : null}

                            {/* TAB 5: PROFIL & MODE LAPANGAN MOBILE */}
                            {tab === 'profil' ? (
                                <div className="space-y-4">
                                    <section className="rounded-utama border border-subtle bg-surface p-5">
                                        <h1 className="text-judul-kartu font-extrabold text-primary">Pengaturan Mobile &amp; Luring</h1>
                                        <dl className="mt-4 divide-y divide-subtle border-y border-subtle text-meta">
                                            <div className="flex items-center justify-between py-3">
                                                <dt className="text-secondary">Akun tersambung</dt>
                                                <dd className="font-bold text-primary">{user?.email ?? '-'}</dd>
                                            </div>
                                            <div className="flex items-center justify-between py-3">
                                                <dt className="text-secondary">Mode Lapangan AAA (7:1)</dt>
                                                <dd>
                                                    <button
                                                        type="button"
                                                        onClick={gantiModeLapangan}
                                                        className="min-h-11 rounded-full bg-brand-100 px-3.5 text-label font-bold text-brand-900"
                                                    >
                                                        {sedangGelap ? 'Gelap AAA Aktif' : 'Aktifkan Gelap AAA'}
                                                    </button>
                                                </dd>
                                            </div>
                                            <div className="flex items-center justify-between py-3">
                                                <dt className="text-secondary">Paket peta luring</dt>
                                                <dd className="font-bold text-primary">{Object.keys(paketLuring).length} jalur tersimpan</dd>
                                            </div>
                                            <div className="flex items-center justify-between py-3">
                                                <dt className="text-secondary">Endpoint Mobile API</dt>
                                                <dd className="font-bold text-brand-ink">/api/v1/mobile/* · Aktif</dd>
                                            </div>
                                        </dl>

                                        <div className="mt-5 space-y-2.5">
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                onClick={async () => {
                                                    setGalat(null);
                                                    try {
                                                        await panggilApi('/api/v1/mobile/devices/sync', {
                                                            method: 'POST',
                                                            body: JSON.stringify({
                                                                device_name: 'Memount Mobile · PWA',
                                                                platform: 'pwa',
                                                                offline_packs: Object.keys(paketLuring),
                                                            }),
                                                        });
                                                        setPesanStatus('Sinkronisasi perangkat ke Web Desktop berhasil.');
                                                    } catch (err) {
                                                        setGalat(err instanceof Error ? err.message : 'Gagal menyinkronkan perangkat ke Web.');
                                                    }
                                                }}
                                                className="w-full rounded-full!"
                                            >
                                                Sinkronkan ke Web Desktop
                                            </Button>
                                            <Button variant="secondary" size="sm" href="/dashboard" className="w-full rounded-full!">
                                                Buka Web Desktop
                                            </Button>
                                            <button
                                                type="button"
                                                onClick={() => void keluarMobile()}
                                                className="flex min-h-11 w-full items-center justify-center rounded-full bg-danger-100 text-meta font-bold text-danger-900"
                                            >
                                                Keluar dari Mobile
                                            </button>
                                        </div>
                                    </section>
                                </div>
                            ) : null}
                        </>
                    )}
                </main>

                {/* Bilah navigasi bawah native (safe-area aware, 44px+ touch targets) */}
                <nav
                    aria-label="Navigasi Memount Mobile"
                    className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-subtle bg-surface/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-sm"
                >
                    <ul className="flex items-stretch justify-between">
                        {daftarTabBawah.map((item) => {
                            const aktif = tab === item.id;
                            return (
                                <li key={item.id} className="flex-1">
                                    <button
                                        type="button"
                                        aria-current={aktif ? 'page' : undefined}
                                        onClick={() => setTab(item.id)}
                                        className={kelas(
                                            'flex min-h-12 w-full flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-label font-bold transition-colors',
                                            aktif ? 'text-brand-ink' : 'text-secondary',
                                            fokusTerlihat,
                                            umpanTekan,
                                        )}
                                    >
                                        <Icon name={item.ikon} size={20} isi={aktif} />
                                        <span>{item.label}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            </div>
        </div>
    );
}
