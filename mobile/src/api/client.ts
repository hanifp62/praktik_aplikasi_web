import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type {
  MobileDashboardResponse,
  MobileDevice,
  MobileMapTiles,
  MobileTrailDetailResponse,
  MobileTrailSummary,
  MobileTrip,
  MobileUser,
  MobileWeatherResponse,
} from './types';

const TOKEN_STORAGE_KEY = 'memount_mobile_bearer_token';
const DEFAULT_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ??
  'https://memount-zeta.vercel.app';

export function getApiBaseUrl(): string {
  return DEFAULT_BASE_URL;
}

export function resolveMediaUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${DEFAULT_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

export class MobileApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST';
    token?: string | null;
    body?: Record<string, unknown>;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${DEFAULT_BASE_URL}/api/v1/mobile${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const fieldErrors =
      payload?.errors && typeof payload.errors === 'object'
        ? Object.values(payload.errors as Record<string, string[]>)
            .flat()
            .find((v) => typeof v === 'string' && v.trim() !== '')
        : undefined;
    const message =
      fieldErrors ??
      (typeof payload?.message === 'string'
        ? payload.message
        : `Permintaan gagal dengan kode HTTP ${response.status}.`);
    throw new MobileApiError(message, response.status);
  }

  return payload as T;
}

export function createMobileApi(token: string | null) {
  const platform: 'android' | 'ios' = Platform.OS === 'ios' ? 'ios' : 'android';

  return {
    login: (email: string, password: string, deviceName?: string) =>
      requestJson<{ token: string; device: MobileDevice; user: MobileUser }>('/auth/login', {
        method: 'POST',
        body: {
          email,
          password,
          device_name: deviceName ?? `Memount Native (${Platform.OS})`,
          platform,
        },
      }),

    register: (
      name: string,
      email: string,
      password: string,
      passwordConfirmation: string,
      deviceName?: string,
    ) =>
      requestJson<{ token: string; is_new_user: boolean; device: MobileDevice; user: MobileUser }>('/auth/register', {
        method: 'POST',
        body: {
          name,
          email,
          password,
          password_confirmation: passwordConfirmation,
          device_name: deviceName ?? `Memount Native (${Platform.OS})`,
          platform,
        },
      }),

    googleLogin: (idToken: string, nonce?: string, deviceName?: string) =>
      requestJson<{ token: string; is_new_user: boolean; device: MobileDevice; user: MobileUser }>('/auth/google', {
        method: 'POST',
        body: {
          id_token: idToken,
          ...(nonce ? { nonce } : {}),
          device_name: deviceName ?? `Memount Native (${Platform.OS})`,
          platform,
        },
      }),

    demoLogin: () =>
      requestJson<{ token: string; device: MobileDevice; user: MobileUser }>('/auth/demo', {
        method: 'POST',
        body: {
          device_name: `Memount Native (${Platform.OS})`,
          platform,
        },
      }),

    me: () => requestJson<{ user: MobileUser; devices: MobileDevice[] }>('/me', { token }),

    syncDevice: (offlinePacks?: string[]) =>
      requestJson<{ synced_at: string | null; device: MobileDevice }>('/devices/sync', {
        method: 'POST',
        token,
        body: {
          device_name: `Memount Native (${Platform.OS})`,
          platform,
          ...(offlinePacks !== undefined ? { offline_packs: offlinePacks } : {}),
        },
      }),

    logout: () => requestJson<{ status: string }>('/auth/logout', { method: 'POST', token }),

    logoutAll: () => requestJson<{ status: string }>('/auth/logout-all', { method: 'POST', token }),

    dashboard: () => requestJson<MobileDashboardResponse>('/dashboard', { token }),

    trails: (params?: { q?: string; gaya?: string; kecocokan?: string }) => {
      const search = new URLSearchParams();
      if (params?.q) search.set('q', params.q);
      if (params?.gaya) search.set('gaya', params.gaya);
      if (params?.kecocokan) search.set('kecocokan', params.kecocokan);
      const qs = search.toString();
      return requestJson<{ data: MobileTrailSummary[]; map_tiles: MobileMapTiles }>(
        `/trails${qs ? `?${qs}` : ''}`,
        { token },
      );
    },

    trailDetail: (slug: string) =>
      requestJson<MobileTrailDetailResponse>(`/trails/${encodeURIComponent(slug)}`, { token }),

    weather: (slug: string) =>
      requestJson<MobileWeatherResponse>(`/weather/${encodeURIComponent(slug)}`),

    trips: () => requestJson<{ data: MobileTrip[] }>('/trips', { token }),

    createTrip: (payload: {
      trail_slug: string;
      trip_type?: 'TEKTOK' | 'CAMPING' | 'MULTI_DAY';
      participants_count?: number;
      notes?: string;
    }) =>
      requestJson<{ trip: MobileTrip }>('/trips', {
        method: 'POST',
        token,
        body: payload,
      }),

    togglePreparationItem: (tripId: number, itemId: number) =>
      requestJson<{ item: { id: number; status: string } }>(
        `/trips/${tripId}/preparation/${itemId}/toggle`,
        { method: 'POST', token },
      ),

    startTrip: (tripId: number) =>
      requestJson<{ status: string; trip: MobileTrip }>(`/trips/${tripId}/start`, {
        method: 'POST',
        token,
      }),

    arriveCheckpoint: (tripId: number, sequence: number) =>
      requestJson<{ status: string; reached_checkpoint_sequence: number }>(
        `/trips/${tripId}/checkpoints/arrive`,
        {
          method: 'POST',
          token,
          body: { sequence },
        },
      ),

    pauseTrip: (tripId: number) =>
      requestJson<{ status: string; paused_at: string | null; paused_seconds: number }>(
        `/trips/${tripId}/pause`,
        { method: 'POST', token },
      ),

    resumeTrip: (tripId: number) =>
      requestJson<{ status: string; paused_at: string | null; paused_seconds: number }>(
        `/trips/${tripId}/resume`,
        { method: 'POST', token },
      ),

    storeTrackPoints: (
      tripId: number,
      points: Array<{
        latitude: number;
        longitude: number;
        elevation_m?: number | null;
        accuracy_m?: number | null;
        recorded_at?: string;
      }>,
    ) =>
      requestJson<{ stored_points: number; total_points: number }>(`/trips/${tripId}/track`, {
        method: 'POST',
        token,
        body: { points },
      }),

    finishTrip: (
      tripId: number,
      payload: {
        completion_state?: 'COMPLETED' | 'PARTIAL' | 'ABANDONED';
        personal_notes?: string;
        distance_m?: number;
        gain_m?: number;
        moving_minutes?: number;
      },
    ) =>
      requestJson<{
        status: string;
        history_id: number | null;
        summary_url: string;
        synced_to_web: boolean;
      }>(`/trips/${tripId}/finish`, {
        method: 'POST',
        token,
        body: payload,
      }),

    offlinePack: (tripId: number) =>
      requestJson<Record<string, unknown>>(`/trips/${tripId}/offline-pack`, { token }),
  };
}

interface AuthContextValue {
  token: string | null;
  user: MobileUser | null;
  devices: MobileDevice[];
  loading: boolean;
  api: ReturnType<typeof createMobileApi>;
  refreshMe: () => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUpWithPassword: (
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string,
  ) => Promise<void>;
  signInWithGoogle: (idToken: string, nonce?: string) => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  signOutAll: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<MobileUser | null>(null);
  const [devices, setDevices] = useState<MobileDevice[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const api = useMemo(() => createMobileApi(token), [token]);

  const loadSession = useCallback(async (savedToken: string) => {
    const client = createMobileApi(savedToken);
    const res = await client.me();
    setToken(savedToken);
    setUser(res.user);
    setDevices(res.devices);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
        if (stored && active) {
          await loadSession(stored);
        }
      } catch {
        await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY).catch(() => undefined);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadSession]);

  const refreshMe = useCallback(async () => {
    if (!token) return;
    const res = await api.me();
    setUser(res.user);
    setDevices(res.devices);
  }, [api, token]);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const res = await createMobileApi(null).login(email, password);
    await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, res.token);
    setToken(res.token);
    setUser(res.user);
    setDevices([res.device]);
  }, []);

  const signUpWithPassword = useCallback(
    async (name: string, email: string, password: string, passwordConfirmation: string) => {
      const res = await createMobileApi(null).register(name, email, password, passwordConfirmation);
      await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, res.token);
      setToken(res.token);
      setUser(res.user);
      setDevices([res.device]);
    },
    [],
  );

  const signInWithGoogle = useCallback(async (idToken: string, nonce?: string) => {
    const res = await createMobileApi(null).googleLogin(idToken, nonce);
    await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, res.token);
    setToken(res.token);
    setUser(res.user);
    setDevices([res.device]);
  }, []);

  const signInDemo = useCallback(async () => {
    const res = await createMobileApi(null).demoLogin();
    await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, res.token);
    setToken(res.token);
    setUser(res.user);
    setDevices([res.device]);
  }, []);

  const signOut = useCallback(async () => {
    try {
      if (token) await api.logout();
    } catch {
      // Tetap bersihkan sesi lokal bila server tidak terjangkau.
    }
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY).catch(() => undefined);
    setToken(null);
    setUser(null);
    setDevices([]);
  }, [api, token]);

  const signOutAll = useCallback(async () => {
    try {
      if (token) await api.logoutAll();
    } catch {
      // Tetap bersihkan sesi lokal.
    }
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY).catch(() => undefined);
    setToken(null);
    setUser(null);
    setDevices([]);
  }, [api, token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      devices,
      loading,
      api,
      refreshMe,
      signInWithPassword,
      signUpWithPassword,
      signInWithGoogle,
      signInDemo,
      signOut,
      signOutAll,
    }),
    [token, user, devices, loading, api, refreshMe, signInWithPassword, signUpWithPassword, signInWithGoogle, signInDemo, signOut, signOutAll],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus dipanggil di dalam AuthProvider.');
  }
  return ctx;
}
