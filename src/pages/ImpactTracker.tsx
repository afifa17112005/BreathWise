import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Flame, Zap, Leaf, Trophy, TrendingUp, ArrowRightLeft, Info } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import ProgressRing from '../components/ui/ProgressRing';
import { calculateDailyEmissions, COMMUTE_LABELS } from '../utils/emissions';
import type { CommutType } from '../types';

export default function ImpactTracker() {
  const { impactState, dailyActions, userProfile, setUserProfile } = useAppStore();
  const { currentStreak, longestStreak, totalEcoPoints, weeklyHistory, badges, estimatedCO2Saved } = impactState;
  const [alternativeMode, setAlternativeMode] = useState<CommutType>('public_transport');
  const completedToday = dailyActions.filter(a => a.completed).length;
  const totalActions = dailyActions.length;
  const progressPct = Math.round((completedToday / totalActions) * 100);

  const earnedBadges = badges.filter(b => b.earnedAt);
  const lockedBadges = badges.filter(b => !b.earnedAt);
  const currentDailyGrams = calculateDailyEmissions(userProfile.commuteType, userProfile.commuteDistance);
  const alternativeDailyGrams = calculateDailyEmissions(alternativeMode, userProfile.commuteDistance);
  const weeklyAvoidedKg = Math.max(0, currentDailyGrams - alternativeDailyGrams) * userProfile.commuteDays / 1000;
  const monthlyAvoidedKg = weeklyAvoidedKg * 4.345;
  const weeklyLoggedKg = weeklyHistory.slice(-7).reduce((total, day) => total + (day.estimatedCO2SavedKg ?? 0), 0);

  const chartData = weeklyHistory.map(d => ({
    day: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }),
    points: d.ecoPoints,
    actions: d.actionsCompleted,
    co2Kg: d.estimatedCO2SavedKg ?? 0,
  }));

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <div>
        <h2 className="section-title">Impact Tracker</h2>
        <p className="section-subtitle">Your sustainable choices, made visible.</p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Current Streak', value: `${currentStreak} days`, icon: Flame, color: 'text-orange-500', bg: 'bg-orange-50' },
          { label: 'Eco Points', value: totalEcoPoints, icon: Zap, color: 'text-yellow-600', bg: 'bg-yellow-50' },
          { label: 'Badges Earned', value: `${earnedBadges.length}/${badges.length}`, icon: Trophy, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Est. CO₂ Logged*', value: `${estimatedCO2Saved.toFixed(2)} kg`, icon: Leaf, color: 'text-mint-600', bg: 'bg-mint-50' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="card">
            <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-3`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <div className="text-2xl font-bold text-slate-800">{value}</div>
            <div className="text-xs text-slate-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      <p className="text-xs text-slate-400">* CO₂ estimates are approximate and based on simplified assumptions. Not measured data.</p>

      <section className="card space-y-5">
        <div className="flex items-center gap-2"><ArrowRightLeft className="h-5 w-5 text-mint-700" /><h3 className="font-semibold text-slate-800">Transport impact calculator</h3></div>
        <div className="flex items-start gap-2 rounded-xl border border-sky-100 bg-sky-50 p-3 text-xs text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
          <p>Approximate average factors per person-kilometre: car 171 g, motorcycle 103 g, public transport 41 g, walking/cycling/work-from-home 0 g CO₂. A round trip is calculated as distance × 2. Real emissions vary by vehicle, occupancy, fuel, and local transit.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="impact-current-mode" className="mb-1 block text-sm font-medium text-slate-700">Current transport</label>
            <select id="impact-current-mode" className="select" value={userProfile.commuteType} onChange={(event) => setUserProfile({ commuteType: event.target.value as CommutType })}>
              {Object.entries(COMMUTE_LABELS).map(([mode, label]) => <option key={mode} value={mode}>{label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="impact-alt-mode" className="mb-1 block text-sm font-medium text-slate-700">Alternative transport</label>
            <select id="impact-alt-mode" className="select" value={alternativeMode} onChange={(event) => setAlternativeMode(event.target.value as CommutType)}>
              {Object.entries(COMMUTE_LABELS).map(([mode, label]) => <option key={mode} value={mode}>{label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="impact-distance" className="mb-1 block text-sm font-medium text-slate-700">One-way km</label>
              <input id="impact-distance" className="input" type="number" min="0" value={userProfile.commuteDistance} onChange={(event) => setUserProfile({ commuteDistance: Math.max(0, Number(event.target.value) || 0) })} />
            </div>
            <div>
              <label htmlFor="impact-days" className="mb-1 block text-sm font-medium text-slate-700">Days/week</label>
              <input id="impact-days" className="input" type="number" min="1" max="7" value={userProfile.commuteDays} onChange={(event) => setUserProfile({ commuteDays: Math.min(7, Math.max(1, Number(event.target.value) || 1)) })} />
            </div>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Current round trip</p><p className="mt-1 text-lg font-bold text-slate-800">{Math.round(currentDailyGrams).toLocaleString()} g CO₂</p><p className="text-xs text-slate-500">{COMMUTE_LABELS[userProfile.commuteType]}</p></div>
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Alternative round trip</p><p className="mt-1 text-lg font-bold text-slate-800">{Math.round(alternativeDailyGrams).toLocaleString()} g CO₂</p><p className="text-xs text-slate-500">{COMMUTE_LABELS[alternativeMode]}</p></div>
          <div className="rounded-xl bg-mint-50 p-4"><p className="text-xs text-slate-500">Estimated avoided if switched</p><p className="mt-1 text-lg font-bold text-mint-800">{weeklyAvoidedKg.toFixed(2)} kg / week</p><p className="text-xs text-slate-600">{monthlyAvoidedKg.toFixed(2)} kg / month projection</p></div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="h-56 rounded-xl border border-slate-100 p-3">
            <p className="mb-2 text-sm font-semibold text-slate-700">Daily round-trip comparison</p>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={[{ choice: 'Current', grams: Math.round(currentDailyGrams) }, { choice: 'Alternative', grams: Math.round(alternativeDailyGrams) }]}>
                <XAxis dataKey="choice" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} unit=" g" />
                <Tooltip formatter={(value) => [`${value} g CO₂`, 'Estimated']} />
                <Bar dataKey="grams" fill="#4b9b76" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="h-56 rounded-xl border border-slate-100 p-3">
            <p className="mb-2 text-sm font-semibold text-slate-700">Logged weekly transport savings</p>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={chartData}>
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} unit=" kg" />
                <Tooltip formatter={(value) => [`${Number(value).toFixed(2)} kg`, 'Logged estimate']} />
                <Bar dataKey="co2Kg" fill="#4b9b76" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <p className="text-xs text-slate-500">Weekly total from completed greener-commute actions: {weeklyLoggedKg.toFixed(2)} kg CO₂ avoided (estimated). Projections assume the same route and mode each commute day; not measured environmental data.</p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Today's Progress */}
        <div className="card flex flex-col items-center text-center">
          <h3 className="font-semibold text-slate-700 mb-4">Today's Progress</h3>
          <ProgressRing value={progressPct} size={110} strokeWidth={10} color="#22c577">
            <div>
              <div className="text-2xl font-bold text-slate-800">{completedToday}/{totalActions}</div>
              <div className="text-xs text-slate-500">done</div>
            </div>
          </ProgressRing>
          <p className="mt-4 text-sm text-slate-600">
            {completedToday === totalActions ? '🎉 All actions complete!' : `${totalActions - completedToday} action${totalActions - completedToday !== 1 ? 's' : ''} remaining`}
          </p>
        </div>

        {/* Streak Info */}
        <div className="card">
          <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-500" />
            Streak Details
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-orange-50 rounded-xl">
              <span className="text-sm text-slate-600">Current Streak</span>
              <span className="font-bold text-orange-600">{currentStreak} days 🔥</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
              <span className="text-sm text-slate-600">Longest Streak</span>
              <span className="font-bold text-slate-700">{longestStreak} days</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-xl">
              <span className="text-sm text-slate-600">Total Eco Points</span>
              <span className="font-bold text-yellow-600">{totalEcoPoints} ⚡</span>
            </div>
          </div>
        </div>

        {/* Weekly Summary */}
        <div className="card">
          <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-mint-600" />
            Weekly Summary
          </h3>
          <div className="space-y-2">
            {weeklyHistory.slice(-5).map((d) => (
              <div key={d.date} className="flex items-center gap-2">
                <span className="text-xs text-slate-500 w-10">{new Date(d.date).toLocaleDateString('en', { weekday: 'short' })}</span>
                <div className="flex-1 bg-slate-100 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-mint-400 to-forest-600 h-2 rounded-full transition-all duration-700"
                    style={{ width: `${d.totalActions > 0 ? (d.actionsCompleted / d.totalActions) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-xs text-slate-600 w-16 text-right">{d.actionsCompleted}/{d.totalActions} done</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Weekly Chart */}
      <div className="card">
        <h3 className="font-semibold text-slate-700 mb-6 flex items-center gap-2">
          <BarChart className="w-4 h-4 text-mint-600" />
          Weekly Eco Points
        </h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} barSize={32}>
            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
            <Tooltip
              contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}
              cursor={{ fill: '#f0fdf8' }}
            />
            <Bar dataKey="points" radius={[6, 6, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={index} fill={entry.points > 0 ? '#22c577' : '#e2e8f0'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Badges */}
      <div className="card">
        <h3 className="font-semibold text-slate-700 mb-6 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-purple-600" />
          Achievements
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...earnedBadges, ...lockedBadges].map((badge) => (
            <div
              key={badge.id}
              className={`p-4 rounded-xl border text-center transition-all duration-300 ${
                badge.earnedAt
                  ? 'border-mint-200 bg-mint-50 shadow-sm'
                  : 'border-slate-100 bg-slate-50 opacity-50'
              }`}
            >
              <div className="text-3xl mb-2">{badge.icon}</div>
              <div className={`text-sm font-semibold mb-1 ${badge.earnedAt ? 'text-slate-800' : 'text-slate-400'}`}>
                {badge.name}
              </div>
              <div className="text-xs text-slate-500">{badge.description}</div>
              {badge.earnedAt && (
                <div className="mt-2 text-xs text-mint-600 font-medium">
                  ✓ Earned {new Date(badge.earnedAt).toLocaleDateString()}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
