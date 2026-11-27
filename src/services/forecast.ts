import type { AirQualityForecast, AirQualityForecastHour } from '../types';

export interface ForecastWindow {
  start: string;
  end: string;
  averageAqi: number;
}

export async function fetchAirQualityForecast(
  location: string,
  coordinates?: { latitude: number; longitude: number } | null
): Promise<AirQualityForecast> {
  const params = coordinates
    ? new URLSearchParams({ lat: String(coordinates.latitude), lon: String(coordinates.longitude) })
    : new URLSearchParams({ city: location });
  const response = await fetch(`/api/forecast?${params.toString()}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Hourly forecast is unavailable.');
  return data as AirQualityForecast;
}

function formatHour(time: string): string {
  return time.slice(11, 16);
}

function groupHours(hours: AirQualityForecastHour[], maxHours = Number.POSITIVE_INFINITY): ForecastWindow[] {
  const groups: AirQualityForecastHour[][] = [];
  for (const hour of hours) {
    const current = groups[groups.length - 1];
    if (!current || current.length >= maxHours || Date.parse(`${hour.time}Z`) - Date.parse(`${current[current.length - 1].time}Z`) > 60 * 60 * 1000) {
      groups.push([hour]);
    } else {
      current.push(hour);
    }
  }

  return groups.map((group) => ({
    start: formatHour(group[0].time),
    end: formatHour(group[group.length - 1].time),
    averageAqi: Math.round(group.reduce((sum, hour) => sum + (hour.usAqi ?? 0), 0) / group.length),
  }));
}

export function getOutdoorWindows(hours: AirQualityForecastHour[]): {
  best: ForecastWindow[];
  caution: ForecastWindow[];
  isBestAvailableOnly: boolean;
} {
  const nextDay = hours.slice(0, 24).filter((hour) => hour.usAqi !== null);
  if (!nextDay.length) return { best: [], caution: [], isBestAvailableOnly: false };

  const cleanHours = nextDay.filter((hour) => (hour.usAqi ?? Infinity) <= 50);
  if (cleanHours.length) {
    return {
      best: groupHours(cleanHours, 3).filter((_, index) => index % 3 === 0).slice(0, 3),
      caution: groupHours(nextDay.filter((hour) => (hour.usAqi ?? 0) >= 101), 3).slice(0, 4),
      isBestAvailableOnly: false,
    };
  }

  let bestStart = 0;
  let bestAverage = Infinity;
  for (let index = 0; index < nextDay.length; index += 1) {
    const segment = nextDay.slice(index, index + 3);
    const average = segment.reduce((sum, hour) => sum + (hour.usAqi ?? Infinity), 0) / segment.length;
    if (average < bestAverage) {
      bestAverage = average;
      bestStart = index;
    }
  }

  return {
    best: [{
      start: formatHour(nextDay[bestStart].time),
      end: formatHour(nextDay[Math.min(bestStart + 2, nextDay.length - 1)].time),
      averageAqi: Math.round(bestAverage),
    }],
    caution: groupHours(nextDay.filter((hour) => (hour.usAqi ?? 0) >= 101), 3).slice(0, 4),
    isBestAvailableOnly: true,
  };
}
