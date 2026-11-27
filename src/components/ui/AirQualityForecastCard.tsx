import { useEffect, useState } from 'react';
import { AlertTriangle, Clock3, RefreshCw, Sparkles, Wind } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AirQualityForecast, AQIData, UserProfile } from '../../types';
import { explainForecast } from '../../services/gemini';
import { fetchAirQualityForecast, getOutdoorWindows } from '../../services/forecast';
import clsx from 'clsx';

interface Props {
  location: string;
  coordinates: { latitude: number; longitude: number } | null;
  currentAQI: AQIData | null;
  profile: UserProfile;
  aiAvailable: boolean;
}

interface ForecastState {
  key: string;
  forecast?: AirQualityForecast;
  error?: string;
}

interface ExplanationState {
  key: string;
  text: string;
  error?: string;
}

function formatWindow(start: string, end: string): string {
  return start === end ? start : `${start}–${end}`;
}

export default function AirQualityForecastCard({ location, coordinates, currentAQI, profile, aiAvailable }: Props) {
  const [requestNumber, setRequestNumber] = useState(0);
  const [state, setState] = useState<ForecastState | null>(null);
  const [explanation, setExplanation] = useState<ExplanationState | null>(null);
  const latitude = coordinates?.latitude;
  const longitude = coordinates?.longitude;
  const key = `${location}:${coordinates?.latitude ?? ''}:${coordinates?.longitude ?? ''}:${requestNumber}`;
  const forecast = state?.key === key ? state.forecast : undefined;
  const error = state?.key === key ? state.error : undefined;
  const loading = !forecast && !error;

  useEffect(() => {
    let active = true;
    const currentCoordinates = latitude !== undefined && longitude !== undefined
      ? { latitude, longitude }
      : null;
    void fetchAirQualityForecast(location, currentCoordinates)
      .then((data) => {
        if (active) setState({ key, forecast: data });
      })
      .catch((cause) => {
        if (active) setState({
          key,
          error: cause instanceof Error ? cause.message : 'Hourly forecast is unavailable.',
        });
      });
    return () => {
      active = false;
    };
  }, [key, location, latitude, longitude]);

  useEffect(() => {
    if (!forecast || !aiAvailable) return;
    let active = true;
    void explainForecast(forecast, profile)
      .then((text) => {
        if (active) setExplanation({ key: forecast.updatedAt, text });
      })
      .catch((cause) => {
        if (active) setExplanation({
          key: forecast.updatedAt,
          text: '',
          error: cause instanceof Error ? cause.message : 'Gemini could not explain this forecast.',
        });
      });
    return () => {
      active = false;
    };
  }, [forecast, aiAvailable, profile]);

  const windows = forecast ? getOutdoorWindows(forecast.hours) : null;
  const chartData = forecast?.hours.slice(0, 24).map((hour) => ({
    time: hour.time.slice(11, 16),
    aqi: hour.usAqi,
    pm25: hour.pm25,
  })) ?? [];
  const activeExplanation = explanation && explanation.key === forecast?.updatedAt ? explanation.text : '';
  const explanationError = explanation && explanation.key === forecast?.updatedAt ? explanation.error : undefined;

  return (
    <section className="card space-y-5" aria-labelledby="forecast-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Wind className="h-5 w-5 text-sky-600" />
            <h2 id="forecast-heading" className="font-semibold text-slate-800">Air Quality Forecast</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">Hourly modeled US AQI for {location}; forecast values are not measurements.</p>
        </div>
        <button
          type="button"
          onClick={() => setRequestNumber((number) => number + 1)}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          aria-label="Refresh air quality forecast"
        >
          <RefreshCw className={clsx('h-4 w-4', loading && 'animate-spin')} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Current station AQI</p>
          <p className="mt-1 text-xl font-bold text-slate-800">{currentAQI?.aqi ?? '—'}</p>
          <p className="text-[11px] text-slate-500">{currentAQI?.isDemo ? 'Demo sample' : currentAQI ? 'AQICN station' : 'Unavailable'}</p>
        </div>
        <div className="rounded-xl bg-sky-50 p-3">
          <p className="text-xs text-slate-500">Forecast provider</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">Open-Meteo / CAMS</p>
          <p className="text-[11px] text-slate-500">Atmospheric model</p>
        </div>
        <div className="rounded-xl bg-mint-50 p-3">
          <p className="text-xs text-slate-500">Forecast issued</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">{forecast ? new Date(forecast.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</p>
          <p className="text-[11px] text-slate-500">{forecast?.timezone ?? 'Waiting for data'}</p>
        </div>
        <div className="rounded-xl bg-amber-50 p-3">
          <p className="text-xs text-slate-500">Forecast horizon</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">Next 24 hours</p>
          <p className="text-[11px] text-slate-500">Hourly model output</p>
        </div>
      </div>

      {loading && <div className="py-10 text-center text-sm text-slate-500">Loading hourly forecast for {location}…</div>}
      {error && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="flex-1">{error}</div>
          <button type="button" className="font-semibold underline" onClick={() => setRequestNumber((number) => number + 1)}>Retry</button>
        </div>
      )}

      {forecast && (
        <>
          <div className="h-64 w-full" aria-label="Hourly AQI model forecast chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="forecastAqiFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e58b39" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#e58b39" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#e8edf0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" interval={3} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 'auto']} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value, name) => [value == null ? 'Unavailable' : `${value}${name === 'aqi' ? ' AQI' : ' µg/m³'}`, name === 'aqi' ? 'Modeled US AQI' : 'Modeled PM2.5']}
                  labelFormatter={(label) => `Local forecast time: ${label}`}
                  contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <ReferenceLine y={50} stroke="#39a97a" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="aqi" name="aqi" stroke="#d47b32" strokeWidth={2} fill="url(#forecastAqiFill)" connectNulls={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-mint-100 bg-mint-50/60 p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold text-slate-800"><Clock3 className="h-4 w-4 text-mint-700" />Best available outdoor windows</div>
              {windows?.best.length ? (
                <>
                  {windows.best.map((window) => <p key={`${window.start}-${window.end}`} className="text-sm text-slate-700">{formatWindow(window.start, window.end)} · forecast avg AQI {window.averageAqi}</p>)}
                  {windows.isBestAvailableOnly && <p className="mt-2 text-xs text-amber-800">No hour below AQI 50 is forecast. This is only the lowest modeled period, not a clean-air guarantee.</p>}
                </>
              ) : <p className="text-sm text-slate-600">No usable hourly AQI values are available.</p>}
              <p className="mt-2 text-xs text-slate-500">Recheck the current station reading before activity. For ventilation, compare outdoor air with indoor cooking and other sources.</p>
            </div>
            <div className="rounded-xl border border-orange-100 bg-orange-50/60 p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold text-slate-800"><AlertTriangle className="h-4 w-4 text-orange-700" />Caution periods</div>
              {windows?.caution.length ? windows.caution.map((window) => <p key={`${window.start}-${window.end}`} className="text-sm text-slate-700">{formatWindow(window.start, window.end)} · forecast avg AQI {window.averageAqi}</p>) : <p className="text-sm text-slate-600">No hours at AQI 101+ appear in this forecast window.</p>}
            </div>
          </div>

          <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-4">
            <div className="mb-2 flex items-center gap-2 font-semibold text-slate-800"><Sparkles className="h-4 w-4 text-sky-700" />Forecast explanation</div>
            {activeExplanation ? <p className="text-sm leading-6 text-slate-700">{activeExplanation}</p> : explanationError ? (
              <p role="status" className="text-sm leading-6 text-amber-800">Gemini explanation unavailable: {explanationError}</p>
            ) : (
              <p className="text-sm leading-6 text-slate-700">{aiAvailable
                ? 'Preparing a household-specific explanation…'
                : 'Gemini is not configured. This timing summary is based on the hourly model only; configure Gemini for a generated explanation.'}</p>
            )}
          </div>

          <p className="text-[11px] text-slate-400">Source: {forecast.source}; geocoding: OpenStreetMap contributors. Forecast values can differ from local station readings.</p>
        </>
      )}
    </section>
  );
}
