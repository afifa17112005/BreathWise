import { useState } from 'react';
import {
  Car, Bus, Bike, Footprints, Home, Zap, ArrowRight,
  Sparkles, RefreshCw, AlertCircle, Info, Leaf
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { generateCommuteAdvice } from '../services/gemini';
import {
  EMISSION_FACTORS, COMMUTE_LABELS, calculateDailyEmissions, calculateAnnualSavings
} from '../utils/emissions';
import type { CommutType } from '../types';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import ReactMarkdown from 'react-markdown';
import clsx from 'clsx';

const COMMUTE_ICONS_MAP: Record<CommutType, React.ReactNode> = {
  car: <Car className="w-5 h-5" />,
  motorcycle: <Zap className="w-5 h-5" />,
  public_transport: <Bus className="w-5 h-5" />,
  cycling: <Bike className="w-5 h-5" />,
  walking: <Footprints className="w-5 h-5" />,
  work_from_home: <Home className="w-5 h-5" />,
};

const ALTERNATIVES: CommutType[] = ['public_transport', 'cycling', 'walking', 'work_from_home'];

export default function EcoCommute() {
  const { userProfile, setUserProfile, aqiData, aiAvailable } = useAppStore();
  const [aiAdvice, setAiAdvice] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAlternative, setSelectedAlternative] = useState<CommutType>('public_transport');

  const currentEmissionsDaily = calculateDailyEmissions(userProfile.commuteType, userProfile.commuteDistance);
  const altEmissionsDaily = calculateDailyEmissions(selectedAlternative, userProfile.commuteDistance);
  const annualSavings = calculateAnnualSavings(
    userProfile.commuteType, selectedAlternative,
    userProfile.commuteDistance, userProfile.commuteDays
  );

  const chartData = (Object.entries(EMISSION_FACTORS) as [CommutType, number][]).map(([type, factor]) => ({
    name: COMMUTE_LABELS[type].split(' ').slice(-1)[0],
    fullName: COMMUTE_LABELS[type],
    emissions: factor,
    isCurrent: type === userProfile.commuteType,
    isSelected: type === selectedAlternative,
  }));

  const handleAIAdvice = async () => {
    if (!aiAvailable) {
      alert('Gemini is not configured. Add GEMINI_API_KEY to the server .env file.');
      return;
    }
    setIsLoading(true);
    try {
      const advice = await generateCommuteAdvice(userProfile, aqiData);
      setAiAdvice(advice);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Commute advice is temporarily unavailable. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  const savingPct = currentEmissionsDaily > 0
    ? Math.round(((currentEmissionsDaily - altEmissionsDaily) / currentEmissionsDaily) * 100)
    : 0;

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h2 className="section-title">EcoCommute</h2>
        <p className="section-subtitle">Compare your commute options and reduce transport emissions.</p>
      </div>

      {/* Emissions disclaimer */}
      <div className="flex items-start gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
        <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-slate-500">
          Emission estimates use approximate average factors (car: 171 gCO₂/km, motorcycle: 103, public transport: 41, cycling/walking/WFH: 0).
          Actual emissions vary by vehicle age, occupancy, and local conditions. These are indicative estimates only.
        </p>
      </div>

      {/* Commute Setup */}
      <div className="card">
        <h3 className="font-semibold text-slate-800 mb-5">Your Current Commute</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Transport Mode</label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.entries(COMMUTE_LABELS) as [CommutType, string][]).map(([type, label]) => (
                <button
                  key={type}
                  onClick={() => setUserProfile({ commuteType: type })}
                  className={clsx(
                    'flex items-center gap-2 p-3 rounded-xl border text-sm transition-all duration-200',
                    userProfile.commuteType === type
                      ? 'border-mint-400 bg-mint-50 text-mint-700 font-medium'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  )}
                >
                  {COMMUTE_ICONS_MAP[type]}
                  <span className="text-xs">{label.split(' ').slice(-1)[0]}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Daily Distance (km, one way)</label>
            <input
              type="number"
              min={0}
              className="input"
              value={userProfile.commuteDistance}
              onChange={(e) => setUserProfile({ commuteDistance: parseFloat(e.target.value) || 0 })}
            />
            <label className="block text-sm font-medium text-slate-700 mb-2 mt-4">Days per Week</label>
            <select
              className="select"
              value={userProfile.commuteDays}
              onChange={(e) => setUserProfile({ commuteDays: parseInt(e.target.value) })}
            >
              {[1, 2, 3, 4, 5, 6, 7].map(d => (
                <option key={d} value={d}>{d} day{d !== 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>

          {/* Current Stats */}
          <div className="bg-slate-50 rounded-xl p-4 space-y-3">
            <div className="text-sm font-medium text-slate-700">Current daily emissions (round trip)</div>
            <div className="text-3xl font-bold text-slate-800">
              {currentEmissionsDaily >= 1000
                ? `${(currentEmissionsDaily / 1000).toFixed(1)} kg`
                : `${Math.round(currentEmissionsDaily)} g`}
              <span className="text-sm font-normal text-slate-500 ml-1">CO₂</span>
            </div>
            <div className="text-xs text-slate-500">
              Annual: ~{calculateAnnualSavings('walking', userProfile.commuteType, userProfile.commuteDistance, userProfile.commuteDays) > 0
                ? calculateAnnualSavings('walking', userProfile.commuteType, userProfile.commuteDistance, userProfile.commuteDays)
                : (currentEmissionsDaily * 2 * userProfile.commuteDays * 52 / 1000).toFixed(0)} kg CO₂/year*
            </div>
          </div>
        </div>
      </div>

      {/* Emissions Bar Chart */}
      <div className="card">
        <h3 className="font-semibold text-slate-800 mb-5">Emissions by Transport Mode</h3>
        <p className="text-xs text-slate-400 mb-4">gCO₂ per kilometre per person (approximate average factors)</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} barSize={36}>
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} unit=" g" />
            <Tooltip
              formatter={(value, _name, item) => [
                `${value ?? 0} gCO₂/km`,
                item.payload.fullName
              ]}
              contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
              cursor={{ fill: '#f0fdf8' }}
            />
            <Bar dataKey="emissions" radius={[6, 6, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell
                  key={index}
                  fill={entry.isCurrent ? '#ef4444' : entry.emissions === 0 ? '#22c577' : '#94a3b8'}
                  opacity={entry.isCurrent ? 1 : 0.7}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-4 mt-2 text-xs text-slate-500">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400 inline-block" /> Your current mode</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-mint-500 inline-block" /> Zero emissions</span>
        </div>
      </div>

      {/* Comparison */}
      <div className="card">
        <h3 className="font-semibold text-slate-800 mb-4">Switch to Alternative</h3>
        <div className="flex flex-wrap gap-2 mb-5">
          {ALTERNATIVES.map((type) => (
            <button
              key={type}
              onClick={() => setSelectedAlternative(type)}
              className={clsx(
                'flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all duration-200',
                selectedAlternative === type
                  ? 'border-mint-400 bg-mint-50 text-mint-700'
                  : 'border-slate-200 hover:border-mint-200 text-slate-600'
              )}
            >
              {COMMUTE_ICONS_MAP[type]}
              {COMMUTE_LABELS[type]}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 bg-red-50 rounded-xl text-center">
            <div className="text-xs text-slate-500 mb-1">Current daily</div>
            <div className="text-xl font-bold text-red-600">
              {Math.round(currentEmissionsDaily)} g CO₂
            </div>
            <div className="text-xs text-slate-500">{COMMUTE_LABELS[userProfile.commuteType]}</div>
          </div>

          <div className="flex items-center justify-center">
            <ArrowRight className="w-6 h-6 text-slate-400" />
          </div>

          <div className="p-4 bg-mint-50 rounded-xl text-center">
            <div className="text-xs text-slate-500 mb-1">Alternative daily</div>
            <div className="text-xl font-bold text-mint-600">
              {Math.round(altEmissionsDaily)} g CO₂
            </div>
            <div className="text-xs text-slate-500">{COMMUTE_LABELS[selectedAlternative]}</div>
          </div>
        </div>

        {savingPct > 0 && (
          <div className="mt-4 p-4 bg-gradient-to-r from-mint-50 to-sky-50 rounded-xl border border-mint-100">
            <div className="flex items-center gap-2 text-mint-700 font-semibold">
              <Leaf className="w-5 h-5" />
              <span>Switching saves ~{savingPct}% daily emissions</span>
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Estimated annual saving: <strong>~{annualSavings} kg CO₂</strong> ({userProfile.commuteDays} days/week × 52 weeks)
            </p>
            <p className="text-xs text-slate-400 mt-1">* Approximate estimate based on average emission factors. Not measured data.</p>
          </div>
        )}
      </div>

      {/* AI Commute Advice */}
      <div className="card border border-mint-100 bg-gradient-to-br from-mint-50/50 to-sky-50/50">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-gradient-to-br from-mint-400 to-forest-600 rounded-xl flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800">Find My Greener Commute</h3>
            <p className="text-xs text-slate-500">Personalized commute advice from BreatheWise AI</p>
          </div>
        </div>

        {!aiAvailable && (
          <div className="demo-banner mb-4">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>Add GEMINI_API_KEY to the server .env file for personalized commute advice.</span>
          </div>
        )}

        <button
          onClick={handleAIAdvice}
          disabled={isLoading || !aiAvailable}
          className="btn-primary flex items-center gap-2 disabled:opacity-50"
        >
          {isLoading ? (
            <><RefreshCw className="w-4 h-4 animate-spin" /> Analyzing...</>
          ) : (
            <><Sparkles className="w-4 h-4" /> Find My Greener Commute</>
          )}
        </button>

        {aiAdvice && (
          <div className="mt-5 prose prose-sm max-w-none animate-slide-up bg-white rounded-xl p-5 border border-slate-100">
            <ReactMarkdown>{aiAdvice}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
