import { useCallback, useEffect, useState } from 'react';
import {
  Thermometer, Droplets, RefreshCw, AlertTriangle, CheckCircle2,
  Zap, Flame, ArrowRight, TrendingUp, LocateFixed, Search
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { fetchAQIByBrowserLocation, fetchAQIByCity } from '../services/aqi';
import { explainAQI } from '../services/gemini';
import { getAQIInfo } from '../utils/aqi';
import AQIGauge from '../components/ui/AQIGauge';
import ProgressRing from '../components/ui/ProgressRing';
import AirQualityForecastCard from '../components/ui/AirQualityForecastCard';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Link } from 'react-router-dom';
import clsx from 'clsx';

export default function Dashboard() {
  const {
    aqiData, setAQIData, setAQILoading, isAQILoading,
    userProfile, setUserProfile, dailyActions, toggleAction,
    impactState, updateTodayRecord, aiAvailable
  } = useAppStore();

  const [aqiError, setAqiError] = useState('');
  const [locationQuery, setLocationQuery] = useState(userProfile.location);
  const [aiAlert, setAiAlert] = useState<{ key: string; text: string } | null>(null);

  const loadAQI = useCallback(async (load: () => Promise<Awaited<ReturnType<typeof fetchAQIByCity>>>) => {
    setAQILoading(true);
    setAqiError('');
    try {
      const data = await load();
      setAQIData(data);
      return data;
    } catch (error) {
      setAQIData(null);
      setAqiError(error instanceof Error ? error.message : 'Air-quality data could not be loaded.');
      return null;
    } finally {
      setAQILoading(false);
    }
  }, [setAQIData, setAQILoading]);

  const fetchAQI = useCallback(
    () => loadAQI(() => fetchAQIByCity(userProfile.location)),
    [loadAQI, userProfile.location]
  );

  const fetchCurrentLocation = useCallback(async () => {
    const data = await loadAQI(fetchAQIByBrowserLocation);
    if (data && !data.isDemo) setUserProfile({ location: data.city });
  }, [loadAQI, setUserProfile]);

  useEffect(() => {
    if (aqiData) return;
    let active = true;
    queueMicrotask(() => {
      if (active) void fetchAQI();
    });
    return () => {
      active = false;
    };
  }, [aqiData, fetchAQI]);

  useEffect(() => {
    updateTodayRecord();
  }, [dailyActions, updateTodayRecord]);

  useEffect(() => {
    if (!aqiData || !aiAvailable) return;
    let active = true;
    const key = `${aqiData.city}-${aqiData.updatedAt}`;
    void explainAQI(aqiData, userProfile)
      .then((text) => {
        if (active) setAiAlert({ key, text });
      })
      .catch(() => {
        if (active) setAiAlert({ key, text: '' });
      });
    return () => {
      active = false;
    };
  }, [aqiData, aiAvailable, userProfile]);

  const info = aqiData ? getAQIInfo(aqiData.aqi) : null;
  const completedActions = dailyActions.filter(a => a.completed).length;
  const progressPct = Math.round((completedActions / dailyActions.length) * 100);

  const chartData = impactState.weeklyHistory.map(d => ({
    day: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }),
    points: d.ecoPoints,
  }));

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl">

        {/* Demo Banner */}
        {aqiData?.isDemo && (
        <div className="demo-banner">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>
            <strong>Demo Mode:</strong> Showing sample AQI data for {aqiData.city}. Configure AQICN in{' '}
            <Link to="/settings" className="underline font-medium">Settings</Link> for live data.
          </span>
        </div>
      )}

      {/* Top Row: AQI + Alert */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* AQI Overview Card */}
        <div className={clsx('card lg:col-span-1', info?.bgColor)}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-slate-800 text-lg">Air Quality</h2>
              <p className="text-sm text-slate-500">
                {aqiData?.city || userProfile.location}
                {aqiData?.isDemo && <span className="ml-1 text-xs text-amber-600">(demo)</span>}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={fetchCurrentLocation} disabled={isAQILoading} title="Use my location" aria-label="Use my location" className="p-2 rounded-xl hover:bg-white/60 transition-colors">
                <LocateFixed className="w-4 h-4 text-slate-500" />
              </button>
              <button onClick={fetchAQI} disabled={isAQILoading} title="Refresh air quality" aria-label="Refresh air quality" className="p-2 rounded-xl hover:bg-white/60 transition-colors">
                <RefreshCw className={clsx('w-4 h-4 text-slate-500', isAQILoading && 'animate-spin')} />
              </button>
            </div>
          </div>

          <form
            className="mb-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const city = locationQuery.trim();
              if (!city) return;
              setUserProfile({ location: city });
              void loadAQI(() => fetchAQIByCity(city));
            }}
          >
            <input aria-label="Search city" className="input min-w-0 bg-white/70 py-2 text-sm" value={locationQuery} onChange={(event) => setLocationQuery(event.target.value)} placeholder="Search a city" />
            <button type="submit" disabled={isAQILoading || !locationQuery.trim()} aria-label="Search air quality" title="Search air quality" className="rounded-xl bg-white px-3 text-slate-600 hover:bg-mint-50 disabled:opacity-50">
              <Search className="h-4 w-4" />
            </button>
          </form>

          {isAQILoading ? (
            <div className="flex items-center justify-center h-48">
              <div className="w-8 h-8 border-3 border-mint-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : aqiData ? (
            <>
              <div className="flex justify-center mb-4">
                <AQIGauge aqi={aqiData.aqi} size={170} />
              </div>

              {/* Pollutant Grid */}
              <div className="grid grid-cols-2 gap-2 mt-2">
                {[
                  { label: 'PM2.5', value: aqiData.pm25, unit: 'µg/m³' },
                  { label: 'PM10', value: aqiData.pm10, unit: 'µg/m³' },
                  { label: 'O₃', value: aqiData.o3, unit: 'provider units' },
                  { label: 'NO₂', value: aqiData.no2, unit: 'provider units' },
                  { label: 'CO', value: aqiData.co, unit: 'provider units' },
                  { label: 'Temperature', value: aqiData.temperature, unit: '°C', icon: Thermometer },
                  { label: 'Humidity', value: aqiData.humidity, unit: '%', icon: Droplets },
                ].map(({ label, value, unit }) => (
                  <div key={label} className="bg-white/60 rounded-xl p-2 text-center">
                    <div className="text-xs text-slate-500">{label}</div>
                    <div className="font-bold text-slate-800">
                      {value !== null && value !== undefined ? `${value}` : '--'}
                      <span className="text-xs font-normal text-slate-500 ml-0.5">{unit}</span>
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-xs text-slate-400 mt-3 text-center">
                Source: {aqiData.source || (aqiData.isDemo ? 'Demo sample' : 'AQICN station feed')} · Updated {new Date(aqiData.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </>
          ) : (
            <div className="text-center py-8 text-slate-500">
              {aqiError || 'No air-quality data available.'}
              <button onClick={fetchAQI} className="mt-3 block w-full text-sm font-medium text-mint-700">Try again</button>
            </div>
          )}
        </div>

        {/* Right Column: Alert + Actions */}
        <div className="lg:col-span-2 space-y-4">

          {/* Today's Air Alert */}
          {info && aqiData && (
            <div className={clsx('p-5 rounded-2xl border-2', info.bgColor, info.borderColor)}>
              <div className="flex items-start gap-3">
                <span className="text-3xl">{info.emoji}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className={clsx('font-bold', info.textColor)}>Today's Air Alert</h3>
                    <span className={clsx('badge text-xs font-semibold px-2 py-0.5 rounded-full border', info.textColor, info.borderColor)}>
                      {info.category}
                    </span>
                  </div>
                  <p className="text-slate-700 text-sm mb-2">{info.healthMessage}</p>
                  {aiAlert?.key === `${aqiData.city}-${aqiData.updatedAt}` && aiAlert.text ? (
                    <p className={clsx('text-sm font-medium', info.textColor)}>{aiAlert.text}</p>
                  ) : (
                    <p className={clsx('text-sm font-medium', info.textColor)}>{info.outdoorAdvice}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Today's Priority Actions */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-800">Today's Priority Actions</h3>
              <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                {completedActions}/{dailyActions.length} done
              </span>
            </div>

            <div className="space-y-3">
              {dailyActions.map((action) => (
                <button
                  key={action.id}
                  onClick={() => toggleAction(action.id)}
                  className={clsx(
                    'w-full text-left flex items-start gap-3 p-4 rounded-xl border transition-all duration-200',
                    action.completed
                      ? 'border-mint-200 bg-mint-50'
                      : 'border-slate-100 bg-slate-50 hover:border-mint-200 hover:bg-mint-50/50'
                  )}
                >
                  <div className={clsx(
                    'w-6 h-6 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all',
                    action.completed ? 'border-mint-500 bg-mint-500' : 'border-slate-300'
                  )}>
                    {action.completed && <CheckCircle2 className="w-4 h-4 text-white" />}
                  </div>
                  <div className="flex-1">
                    <div className={clsx(
                      'font-medium text-sm',
                      action.completed ? 'text-mint-700 line-through opacity-70' : 'text-slate-800'
                    )}>
                      {action.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{action.description}</div>
                    {action.completed && (
                      <div className="text-xs text-mint-600 mt-1 flex items-center gap-1">
                        <Zap className="w-3 h-3" /> +{action.ecoPoints} eco points
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>

            <Link to="/plan" className="mt-4 flex items-center justify-center gap-2 text-sm text-mint-600 font-medium hover:text-mint-700 transition-colors">
              Generate personalized plan <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      <AirQualityForecastCard
        location={aqiData?.city || userProfile.location}
        coordinates={aqiData?.latitude != null && aqiData.longitude != null
          ? { latitude: aqiData.latitude, longitude: aqiData.longitude }
          : null}
        currentAQI={aqiData}
        profile={userProfile}
        aiAvailable={aiAvailable}
      />

      {/* Bottom Row: Impact Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Progress Ring */}
        <div className="card flex flex-col items-center text-center">
          <h3 className="font-semibold text-slate-700 mb-4">Daily Progress</h3>
          <ProgressRing value={progressPct} size={100} strokeWidth={9} color="#22c577">
            <div>
              <div className="text-xl font-bold text-slate-800">{progressPct}%</div>
            </div>
          </ProgressRing>
          <p className="text-sm text-slate-500 mt-3">
            {completedActions === dailyActions.length
              ? '🎉 All done today!'
              : `${dailyActions.length - completedActions} actions left`}
          </p>
        </div>

        {/* Streak + Points */}
        <div className="card space-y-3">
          <h3 className="font-semibold text-slate-700">Habit Summary</h3>
          <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-xl">
            <Flame className="w-6 h-6 text-orange-500" />
            <div>
              <div className="text-lg font-bold text-orange-600">{impactState.currentStreak} day streak 🔥</div>
              <div className="text-xs text-slate-500">Longest: {impactState.longestStreak} days</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-yellow-50 rounded-xl">
            <Zap className="w-6 h-6 text-yellow-500" />
            <div>
              <div className="text-lg font-bold text-yellow-600">{impactState.totalEcoPoints} eco points ⚡</div>
              <div className="text-xs text-slate-500">Keep going to earn badges!</div>
            </div>
          </div>
          <Link to="/impact" className="text-xs text-mint-600 font-medium flex items-center gap-1 hover:text-mint-700">
            View full tracker <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Weekly Chart */}
        <div className="card">
          <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-mint-600" />
            Weekly Eco Points
          </h3>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={chartData} barSize={18}>
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis hide />
              <Tooltip
                contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                cursor={{ fill: '#f0fdf8' }}
              />
              <Bar dataKey="points" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, i) => (
                  <Cell key={i} fill={entry.points > 0 ? '#22c577' : '#e2e8f0'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <p className="text-xs text-slate-400 mt-2 text-center">Eco points earned per day</p>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { to: '/plan', label: 'AI Daily Plan', icon: '📋', desc: 'Personalized routine' },
          { to: '/home-air', label: 'CleanAir Home', icon: '🏠', desc: 'Indoor air tips' },
          { to: '/commute', label: 'EcoCommute', icon: '🚌', desc: 'Greener travel' },
          { to: '/chat', label: 'Ask AI', icon: '💬', desc: 'Get instant help' },
        ].map(({ to, label, icon, desc }) => (
          <Link
            key={to}
            to={to}
            className="card hover:border-mint-200 hover:shadow-card-hover transition-all duration-200 group"
          >
            <div className="text-2xl mb-2">{icon}</div>
            <div className="font-semibold text-slate-800 text-sm group-hover:text-mint-700 transition-colors">{label}</div>
            <div className="text-xs text-slate-500">{desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
