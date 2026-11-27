import type { AQIData } from '../types';

async function fetchAQI(params: URLSearchParams): Promise<AQIData> {
  const response = await fetch(`/api/aqi?${params.toString()}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Air-quality data is unavailable.');
  return data as AQIData;
}

export function fetchAQIByCity(city: string): Promise<AQIData> {
  return fetchAQI(new URLSearchParams({ city }));
}

export function fetchAQIByCoords(lat: number, lon: number): Promise<AQIData> {
  return fetchAQI(new URLSearchParams({ lat: String(lat), lon: String(lon) }));
}

export async function fetchAQIByBrowserLocation(): Promise<AQIData> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('This browser does not support location access. Search for a city instead.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        resolve(fetchAQIByCoords(position.coords.latitude, position.coords.longitude));
      },
      () => reject(new Error('Location access was unavailable. Search for a city or allow location access.')),
      { timeout: 10000 }
    );
  });
}
