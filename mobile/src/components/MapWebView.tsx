import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { GeoJsonLineString } from '../api/types';
import { useTheme } from '../theme/tokens';

export interface MapPinItem {
  slug: string;
  name: string;
  mountain: string;
  coordinates: [number, number];
  geometry?: GeoJsonLineString | null;
}

interface MapWebViewProps {
  pins: MapPinItem[];
  height?: number;
  onSelectPin?: (slug: string) => void;
}

/**
 * Peta interaktif berbasis MapLibre GL di WebView dengan lapisan resmi
 * Esri World Imagery (Satelit) dan OpenTopoMap (Topografi), jalur GeoJSON terverifikasi,
 * serta pin jalur yang dapat diketuk.
 */
export function MapWebView({ pins, height = 280, onSelectPin }: MapWebViewProps) {
  const { palette } = useTheme();
  const [layer, setLayer] = useState<'satellite' | 'topography'>('satellite');

  const html = useMemo(() => {
    const safePins = JSON.stringify(pins).replace(/</g, '\\u003c');
    const tileUrl =
      layer === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://a.tile.opentopomap.org/{z}/{x}/{y}.png';
    const attribution =
      layer === 'satellite' ? 'Esri World Imagery' : 'OpenTopoMap & OpenStreetMap';

    return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1" />
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@5.1.0/dist/maplibre-gl.css" />
<style>
  html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #14281d; }
  .mm-pin {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 4px 10px; border-radius: 999px;
    background: #ffffff; color: #161d19; border: 1.5px solid #234f32;
    font: 700 12px/1.2 -apple-system, BlinkMacSystemFont, sans-serif;
    box-shadow: 0 4px 12px rgba(0,0,0,0.28);
  }
  .mm-dot { width: 8px; height: 8px; border-radius: 999px; background: #2f7a48; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/maplibre-gl@5.1.0/dist/maplibre-gl.js"></script>
<script>
  const pins = ${safePins};
  const center = pins.length > 0 ? pins[0].coordinates : [107.005, -6.782];
  const map = new maplibregl.Map({
    container: 'map',
    center: center,
    zoom: pins.length === 1 ? 12.2 : 6.2,
    style: {
      version: 8,
      sources: {
        basemap: {
          type: 'raster',
          tiles: ['${tileUrl}'],
          tileSize: 256,
          attribution: '${attribution}'
        }
      },
      layers: [{ id: 'basemap', type: 'raster', source: 'basemap' }]
    }
  });

  map.on('load', () => {
    const features = pins
      .filter((p) => p.geometry && Array.isArray(p.geometry.coordinates))
      .map((p) => ({
        type: 'Feature',
        properties: { slug: p.slug, name: p.name },
        geometry: p.geometry
      }));

    if (features.length > 0) {
      map.addSource('trails', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features }
      });
      map.addLayer({
        id: 'trails-outline',
        type: 'line',
        source: 'trails',
        paint: { 'line-color': '#14281d', 'line-width': 6, 'line-opacity': 0.85 }
      });
      map.addLayer({
        id: 'trails-line',
        type: 'line',
        source: 'trails',
        paint: { 'line-color': '#e8b04b', 'line-width': 3.5 }
      });
    }

    const bounds = new maplibregl.LngLatBounds();
    pins.forEach((p) => {
      if (!Array.isArray(p.coordinates)) return;
      bounds.extend(p.coordinates);
      if (p.geometry && Array.isArray(p.geometry.coordinates)) {
        p.geometry.coordinates.forEach((c) => bounds.extend(c));
      }
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'mm-pin';
      const dot = document.createElement('span');
      dot.className = 'mm-dot';
      const label = document.createElement('span');
      label.textContent = String(p.mountain || p.name || '');
      el.appendChild(dot);
      el.appendChild(label);
      el.onclick = () => {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'select', slug: p.slug }));
        }
      };
      new maplibregl.Marker({ element: el }).setLngLat(p.coordinates).addTo(map);
    });

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 40, maxZoom: pins.length === 1 ? 13 : 9, duration: 0 });
    }
  });
</script>
</body>
</html>`;
  }, [pins, layer]);

  return (
    <View style={[styles.wrap, { height, borderColor: palette.borderSubtle, backgroundColor: palette.surfaceForest }]}>
      <WebView
        source={{ html }}
        style={styles.webview}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        onMessage={(event) => {
          try {
            const msg = JSON.parse(event.nativeEvent.data);
            if (msg?.type === 'select' && typeof msg.slug === 'string') {
              onSelectPin?.(msg.slug);
            }
          } catch {
            // Abaikan pesan yang bukan JSON.
          }
        }}
      />
      <View style={styles.toggleRow}>
        <Pressable
          onPress={() => setLayer('satellite')}
          style={[
            styles.toggleBtn,
            {
              backgroundColor: layer === 'satellite' ? palette.brand700 : palette.surface,
              borderColor: palette.borderSubtle,
            },
          ]}
        >
          <Text style={[styles.toggleText, { color: layer === 'satellite' ? palette.onBrand : palette.textPrimary }]}>
            Satelit
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setLayer('topography')}
          style={[
            styles.toggleBtn,
            {
              backgroundColor: layer === 'topography' ? palette.brand700 : palette.surface,
              borderColor: palette.borderSubtle,
            },
          ]}
        >
          <Text style={[styles.toggleText, { color: layer === 'topography' ? palette.onBrand : palette.textPrimary }]}>
            Topografi
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  toggleRow: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    gap: 6,
  },
  toggleBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
