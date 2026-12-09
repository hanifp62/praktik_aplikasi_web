export interface MobileUser {
  id: number;
  name: string;
  email: string;
  has_google?: boolean;
  avatar_url?: string | null;
  has_completed_profile: boolean;
  experience_level: string;
  region_preference: string;
  preferred_trip_type: string;
  stats: {
    completed_hikes: number;
    total_gain_m: number;
    highest_gain_m: number;
  };
}

export interface MobileDevice {
  id: number;
  device_name: string;
  platform: 'android' | 'ios' | 'pwa';
  offline_packs: string[];
  last_sync_at: string | null;
  last_used_at: string | null;
}

export interface GeoJsonLineString {
  type: 'LineString';
  coordinates: [number, number][];
}

export interface MobileTrailSummary {
  id: number;
  slug: string;
  name: string;
  mountain: string;
  province: string;
  elevation_mdpl: number;
  distance_km: number | null;
  elevation_gain_m: number | null;
  duration_minutes: number | null;
  duration_label: string;
  trip_style: 'Camping' | 'Tektok';
  checkpoints_count: number;
  photo_url: string;
  route_fit: {
    label: string | null;
    text: string;
    reason: string | null;
  } | null;
  official_status: {
    value: string;
    label: string;
  };
  weather_adm4_code: string | null;
  weather_reference_area: string | null;
  geometry: GeoJsonLineString | null;
  start_point: [number, number] | null;
}

export interface MobileMapTiles {
  satellite: string[];
  topography: string[];
  satellite_attribution: string;
  topography_attribution: string;
}

export interface MobileWeatherRow {
  forecast_at: string | null;
  local_datetime: string | null;
  description: string | null;
  temperature_c: number | null;
  humidity_percent: number | null;
  wind_speed_kmh: number | null;
  wind_direction: string | null;
}

export interface MobileWeatherResponse {
  trail_slug: string;
  adm4_code: string | null;
  reference_area: string | null;
  source: string | null;
  available: boolean;
  freshness: string | null;
  fetched_at: string | null;
  fetched_at_display: string | null;
  timezone_label: string;
  message: string | null;
  forecast: MobileWeatherRow[];
}

export interface MobileCheckpoint {
  id: number;
  sequence: number;
  name: string;
  elevation_m: number | null;
  coordinates?: [number, number] | null;
}

export interface MobilePreparationItem {
  id: number;
  label: string;
  category: string;
  is_critical: boolean;
  status: 'CONFIRMED' | 'NOT_CONFIRMED' | 'NOT_APPLICABLE';
}

export interface MobileTripSession {
  id: number;
  status: string;
  started_at: string | null;
  ended_at: string | null;
  paused_at: string | null;
  paused_seconds: number;
  reached_checkpoint_sequence: number;
  moving_seconds: number | null;
}

export interface MobileTrip {
  id: number;
  name: string;
  status: string;
  trip_type: string;
  planned_date: string | null;
  end_date: string | null;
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
    checkpoints: MobileCheckpoint[];
  };
  preparation: {
    critical_total: number;
    critical_confirmed: number;
    items: MobilePreparationItem[];
  };
  session: MobileTripSession | null;
}

export interface MobileRecentHike {
  id: number;
  trip_plan_id: number | null;
  trail_slug: string | null;
  trail_name: string;
  mountain: string;
  trip_type: string;
  completed_at: string | null;
  distance_km: number | null;
  elevation_gain_m: number | null;
  moving_minutes: number | null;
  photo_url: string;
}

export interface MobileDashboardResponse {
  active_hike: {
    id: number;
    jalur: string;
    posBerikutnya: string | null;
    mulai: string | null;
    jedaSejak: string | null;
    jedaDetik: number | null;
    url: string;
  } | null;
  upcoming_trips: MobileTrip[];
  recent_hikes: MobileRecentHike[];
  emergency: {
    national_emergency: string;
    basarnas: string;
    note: string;
  };
}

export interface MobileTrailDetailResponse {
  trail: {
    id: number;
    slug: string;
    name: string;
    description: string | null;
    mountain: string | null;
    province: string | null;
    elevation_mdpl: number;
    distance_km: number | null;
    elevation_gain_m: number | null;
    duration_minutes: number | null;
    camping_available: boolean;
    photo_url: string;
  };
  route_fit: {
    label: string | null;
    labelText: string;
    alasan?: string | null;
    mengapaSesuai?: string[];
    perluDiperhatikan?: string[];
  } | null;
  official_status: {
    status: string | null;
    statusLabel: string;
    source?: string | null;
    reason?: string | null;
    waktu?: string | null;
  } | null;
  volcano_status: {
    level?: string | null;
    label?: string | null;
    catatan?: string | null;
  } | null;
  weather: {
    available?: boolean;
    referenceArea?: string | null;
    source?: string | null;
    diperbarui?: string | null;
    message?: string | null;
    forecast?: Array<{
      id?: number;
      waktu?: string;
      cuaca?: string;
      suhu?: string;
      kelembapan?: string;
    }>;
  } | null;
  checkpoints: Array<{
    id: number;
    urutan: number;
    nama: string;
    elevasi: string | null;
    km?: string | null;
    waktu?: string | null;
  }>;
  map: {
    geometry: GeoJsonLineString | null;
    penanda?: Array<{ urutan: number; label: string; lng: number; lat: number; aksen: string | null }>;
  } | null;
}
