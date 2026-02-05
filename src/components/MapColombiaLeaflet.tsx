'use client';

import { useEffect, useState, useCallback } from 'react';
import type { GeoJsonObject } from 'geojson';

const GEOJSON_URL =
  'https://raw.githubusercontent.com/santiblanko/colombia.geojson/master/depto.json';

export const LEYENDA_RANGOS = [
  { label: '>10 registros', min: 11, color: '#3b82f6' },
  { label: '8-10 registros', min: 8, max: 10, color: '#22c55e' },
  { label: '5-7 registros', min: 5, max: 7, color: '#f97316' },
  { label: '2-4 registros', min: 2, max: 4, color: '#eab308' },
  { label: '1 registro', min: 1, max: 1, color: '#ef4444' },
  { label: '0 registros', min: 0, max: 0, color: '#9ca3af' },
] as const;

export function getColorForCount(count: number): string {
  if (count > 10) return '#3b82f6';
  if (count >= 8) return '#22c55e';
  if (count >= 5) return '#f97316';
  if (count >= 2) return '#eab308';
  if (count === 1) return '#ef4444';
  return '#9ca3af';
}

export interface MapColombiaLeafletProps {
  countByDepartamento: Record<string, number>;
  selectedDepto: string | null;
  onSelectDepto: (codigo: string) => void;
  className?: string;
  height?: number | string;
}

function MapColombiaLeafletInner({
  countByDepartamento,
  selectedDepto,
  onSelectDepto,
  className = '',
  height = 360,
}: MapColombiaLeafletProps) {
  const [geoJsonData, setGeoJsonData] = useState<GeoJsonObject | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(GEOJSON_URL)
      .then((res) => {
        if (!res.ok) throw new Error('No se pudo cargar el mapa de departamentos');
        return res.json();
      })
      .then((data: GeoJsonObject) => {
        if (!cancelled) setGeoJsonData(data);
      })
      .catch((err) => {
        if (!cancelled) setMapError(err?.message ?? 'Error cargando mapa');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const style = useCallback(
    (feature?: GeoJSON.Feature<GeoJSON.Geometry, { DPTO?: string; NOMBRE_DPT?: string }>): L.PathOptions => {
      const codigo = feature?.properties?.DPTO ?? '';
      const count = codigo ? (countByDepartamento[codigo] ?? 0) : 0;
      const color = getColorForCount(count);
      const isSelected = selectedDepto === codigo;
      return {
        fillColor: color,
        weight: isSelected ? 2.5 : 1,
        opacity: 1,
        color: isSelected ? '#1d4ed8' : '#64748b',
        fillOpacity: 0.75,
      };
    },
    [countByDepartamento, selectedDepto],
  );

  const onEachFeature = useCallback(
    (feature: GeoJSON.Feature<GeoJSON.Geometry, { DPTO?: string; NOMBRE_DPT?: string }>, layer: L.Layer) => {
      const codigo = feature.properties?.DPTO ?? '';
      const nombre = feature.properties?.NOMBRE_DPT ?? codigo;
      const count = countByDepartamento[codigo] ?? 0;
      layer.bindTooltip(`${nombre}: ${count} registro(s)`, {
        permanent: false,
        direction: 'top',
        className: 'leaflet-tooltip-custom',
      });
      layer.on({
        click: () => codigo && onSelectDepto(codigo),
      });
    },
    [countByDepartamento, onSelectDepto],
  );

  if (mapError) {
    return (
      <div
        className={className}
        style={{ height: typeof height === 'number' ? `${height}px` : height }}
        role="img"
        aria-label="Mapa de Colombia no disponible"
      >
        <div className="flex items-center justify-center h-full bg-gray-100 rounded-lg border border-gray-200 text-gray-600 text-sm">
          {mapError}
        </div>
      </div>
    );
  }

  if (!geoJsonData) {
    return (
      <div
        className={className}
        style={{ height: typeof height === 'number' ? `${height}px` : height }}
      >
        <div className="flex items-center justify-center h-full bg-gray-100 rounded-lg border border-gray-200">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent" />
        </div>
      </div>
    );
  }

  return (
    <div className={className} style={{ height: typeof height === 'number' ? `${height}px` : height }}>
      <MapWithLeaflet
        geoJsonData={geoJsonData}
        styleFn={style}
        onEachFeature={onEachFeature}
        height={height}
      />
    </div>
  );
}

function MapWithLeaflet({
  geoJsonData,
  styleFn,
  onEachFeature,
  height,
}: {
  geoJsonData: GeoJsonObject;
  styleFn: (f?: GeoJSON.Feature<GeoJSON.Geometry, { DPTO?: string; NOMBRE_DPT?: string }>) => L.PathOptions;
  onEachFeature: (feature: GeoJSON.Feature<GeoJSON.Geometry, { DPTO?: string; NOMBRE_DPT?: string }>, layer: L.Layer) => void;
  height: number | string;
}) {
  const [Leaflet, setLeaflet] = useState<{
    MapContainer: typeof import('react-leaflet').MapContainer;
    TileLayer: typeof import('react-leaflet').TileLayer;
    GeoJSON: typeof import('react-leaflet').GeoJSON;
    useMap: typeof import('react-leaflet').useMap;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Fix Leaflet default icon in Next/webpack
    const L = require('leaflet');
    delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: string })._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
      iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    });
    Promise.all([
      import('react-leaflet').then((m) => m.MapContainer),
      import('react-leaflet').then((m) => m.TileLayer),
      import('react-leaflet').then((m) => m.GeoJSON),
      import('react-leaflet').then((m) => m.useMap),
    ]).then(([MapContainer, TileLayer, GeoJSON, useMap]) => {
      setLeaflet({ MapContainer, TileLayer, GeoJSON, useMap });
    });
  }, []);

  if (!Leaflet) {
    return (
      <div
        style={{ height: typeof height === 'number' ? `${height}px` : height }}
        className="flex items-center justify-center bg-gray-100 rounded-lg border border-gray-200"
      >
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  const { MapContainer, TileLayer, GeoJSON } = Leaflet;
  const h = typeof height === 'number' ? `${height}px` : height;

  return (
    <MapContainer
      center={[4.57, -74.29]}
      zoom={5}
      className="w-full h-full rounded-lg z-0"
      style={{ height: h, minHeight: h }}
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <GeoJSON
        key={JSON.stringify(geoJsonData)}
        data={geoJsonData as GeoJSON.GeoJsonObject}
        style={styleFn}
        onEachFeature={onEachFeature}
      />
    </MapContainer>
  );
}

export default MapColombiaLeafletInner;
