import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

export interface CapturedClockLocation {
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  locationLabel: string;
  permissionStatus: 'granted' | 'denied' | 'unavailable';
}

export async function resolvePlaceName(
  lat: number,
  lng: number,
  fallbackSite: string
): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}&zoom=17&addressdetails=1`,
      {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      }
    );
    clearTimeout(timer);

    if (response.ok) {
      const data = await response.json();
      const addr = data?.address || {};
      const parts = [
        addr.amenity || addr.building || addr.office || addr.road,
        addr.suburb || addr.neighbourhood || addr.city_district,
        addr.city || addr.town || addr.state,
      ].filter(Boolean);

      if (parts.length > 0) {
        return `${parts.slice(0, 3).join(', ')} (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      }
    }
  } catch {
    // Fall back to coordinates below
  }

  return `${fallbackSite} (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
}

async function getNativeCapacitorCoords(): Promise<{
  lat: number;
  lng: number;
  acc: number | null;
} | null> {
  try {
    let perms = await Geolocation.checkPermissions();
    if (
      perms.location === 'prompt' ||
      perms.location === 'prompt-with-rationale' ||
      perms.coarseLocation === 'prompt'
    ) {
      perms = await Geolocation.requestPermissions({
        permissions: ['location', 'coarseLocation'],
      });
    }

    if (perms.location !== 'granted' && perms.coarseLocation !== 'granted') {
      throw new Error('PERMISSION_DENIED');
    }

    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    });

    return {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      acc: Number.isFinite(pos.coords.accuracy)
        ? Math.round(pos.coords.accuracy)
        : null,
    };
  } catch (err: any) {
    const msg = String(err?.message || err || '').toLowerCase();
    if (msg.includes('denied') || msg.includes('permission')) {
      const deniedError = new Error('PERMISSION_DENIED');
      (deniedError as any).isDenied = true;
      throw deniedError;
    }
    return null;
  }
}

export async function captureCurrentLocation(
  fallbackSite: string
): Promise<CapturedClockLocation> {
  if (typeof window === 'undefined') {
    return {
      latitude: null,
      longitude: null,
      accuracyMeters: null,
      locationLabel: `${fallbackSite} (GPS unavailable)`,
      permissionStatus: 'unavailable',
    };
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const nativeCoords = await getNativeCapacitorCoords();
      if (!nativeCoords) {
        return {
          latitude: null,
          longitude: null,
          accuracyMeters: null,
          locationLabel: `${fallbackSite} (Location signal unavailable)`,
          permissionStatus: 'unavailable',
        };
      }

      const placeLabel = await resolvePlaceName(
        nativeCoords.lat,
        nativeCoords.lng,
        fallbackSite
      );

      return {
        latitude: nativeCoords.lat,
        longitude: nativeCoords.lng,
        accuracyMeters: nativeCoords.acc,
        locationLabel: placeLabel,
        permissionStatus: 'granted',
      };
    } catch (err: any) {
      const denied = Boolean(err?.isDenied);
      return {
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        locationLabel: denied
          ? `${fallbackSite} (Location permission denied)`
          : `${fallbackSite} (Location signal unavailable)`,
        permissionStatus: denied ? 'denied' : 'unavailable',
      };
    }
  }

  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        locationLabel: `${fallbackSite} (GPS unavailable)`,
        permissionStatus: 'unavailable',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const acc = Number.isFinite(pos.coords.accuracy)
          ? Math.round(pos.coords.accuracy)
          : null;

        const placeLabel = await resolvePlaceName(lat, lng, fallbackSite);
        resolve({
          latitude: lat,
          longitude: lng,
          accuracyMeters: acc,
          locationLabel: placeLabel,
          permissionStatus: 'granted',
        });
      },
      (err) => {
        const denied = err.code === err.PERMISSION_DENIED;
        resolve({
          latitude: null,
          longitude: null,
          accuracyMeters: null,
          locationLabel: denied
            ? `${fallbackSite} (Location permission denied)`
            : `${fallbackSite} (Location signal unavailable)`,
          permissionStatus: denied ? 'denied' : 'unavailable',
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
}

export function formatClockTime(isoString?: string | null): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-MY', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatClockDateTime(isoString?: string | null): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}