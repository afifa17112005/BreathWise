import { useState } from 'react';
import {
  Sparkles, RefreshCw, Sun, Sunset, Moon, Coffee,
  Lightbulb, AlertCircle, ChevronDown, ChevronUp
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { generateDailyPlan } from '../services/gemini';
import { fetchAirQualityForecast } from '../services/forecast';
import type { PlanRecommendation, CostLevel } from '../types';
import ReactMarkdown from 'react-markdown';
import clsx from 'clsx';

const COST_COLORS: Record<CostLevel, string> = {
  'Free': 'bg-green-100 text-green-700',
  'Low Cost': 'bg-blue-100 text-blue-700',
  'Moderate Cost': 'bg-orange-100 text-orange-700',
};

const TIME_PERIODS = [
  { key: 'morning', label: 'Morning', icon: Coffee, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
  { key: 'afternoon', label: 'Afternoon', icon: Sun, color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-100' },
  { key: 'evening', label: 'Evening', icon: Sunset, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100' },
  { key: 'night', label: 'Night', icon: Moon, color: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-100' },
] as const;

function RecommendationCard({ rec }: { rec: PlanRecommendation }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-slate-100 rounded-xl overflow-hidden hover:border-mint-200 transition-all duration-200">
      <button
        className="w-full text-left p-4 flex items-start gap-3"
        onClick={() => setExpanded(!expanded)}
      >
        <Lightbulb className="w-5 h-5 text-mint-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="flex items-start justify-between gap-2">
            <span className="font-medium text-slate-800 text-sm">{rec.action}</span>
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className={clsx('badge text-xs px-2 py-0.5', COST_COLORS[rec.cost])}>{rec.cost}</span>
              {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{rec.why}</p>
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-slate-50 pt-3 animate-slide-up">
          <div>
            <div className="text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wide">Instructions</div>
            <div className="text-sm text-slate-600 prose prose-sm max-w-none">
              <ReactMarkdown>{rec.instructions}</ReactMarkdown>
            </div>
          </div>
          <div className="p-3 bg-mint-50 rounded-xl">
            <div className="text-xs font-semibold text-mint-700 mb-1">Estimated Benefit</div>
            <div className="text-sm text-mint-600">{rec.benefit}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DailyPlan() {
  const { userProfile, setUserProfile, aqiData, dailyPlan, setDailyPlan, isPlanLoading, setPlanLoading, aiAvailable, earnBadge } = useAppStore();

  const handleGenerate = async () => {
    if (!aiAvailable) {
      alert('Gemini is not configured. Add GEMINI_API_KEY to the server .env file.');
      return;
    }
    setPlanLoading(true);
    try {
      let forecast = null;
      try {
        const coordinates = aqiData?.latitude != null && aqiData.longitude != null
          ? { latitude: aqiData.latitude, longitude: aqiData.longitude }
          : null;
        forecast = await fetchAirQualityForecast(userProfile.location, coordinates);
      } catch {
        forecast = null;
      }
      const plan = await generateDailyPlan(userProfile, aqiData, forecast);
      setDailyPlan(plan);
      earnBadge('plan_generator');
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Failed to generate your plan. Please try again.');
    } finally {
      setPlanLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h2 className="section-title">My Daily Clean-Air Plan</h2>
        <p className="section-subtitle">Personalized recommendations powered by Gemini AI.</p>
      </div>

      {!aiAvailable && (
        <div className="demo-banner">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>AI is not configured. Add GEMINI_API_KEY to the server .env file to generate a personalized plan.</span>
        </div>
      )}

      {/* Profile Form */}
      <div className="card">
        <h3 className="font-semibold text-slate-800 mb-5">Your Profile</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
            <input
              className="input"
              value={userProfile.location}
              onChange={(e) => setUserProfile({ location: e.target.value })}
              placeholder="e.g., Delhi, India"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Family Size</label>
            <input
              type="number"
              min={1}
              className="input"
              value={userProfile.familySize}
              onChange={(e) => setUserProfile({ familySize: parseInt(e.target.value) || 1 })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Daily Commute</label>
            <select
              className="select"
              value={userProfile.commuteType}
              onChange={(e) => setUserProfile({ commuteType: e.target.value as any })}
            >
              <option value="car">Private Car</option>
              <option value="motorcycle">Motorcycle</option>
              <option value="public_transport">Public Transport</option>
              <option value="cycling">Cycling</option>
              <option value="walking">Walking</option>
              <option value="work_from_home">Work From Home</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Commute Distance (km/day)</label>
            <input
              type="number"
              min={0}
              className="input"
              value={userProfile.commuteDistance}
              onChange={(e) => setUserProfile({ commuteDistance: parseFloat(e.target.value) || 0 })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Budget</label>
            <select
              className="select"
              value={userProfile.budget}
              onChange={(e) => setUserProfile({ budget: e.target.value as any })}
            >
              <option value="tight">Tight budget</option>
              <option value="moderate">Moderate budget</option>
              <option value="comfortable">Comfortable budget</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Home Type</label>
            <select
              className="select"
              value={userProfile.homeType}
              onChange={(e) => setUserProfile({ homeType: e.target.value as any })}
            >
              <option value="apartment">Apartment</option>
              <option value="house">House</option>
              <option value="flat">Flat</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Cooking Fuel</label>
            <select
              className="select"
              value={userProfile.cookingFuel}
              onChange={(e) => setUserProfile({ cookingFuel: e.target.value as any })}
            >
              <option value="gas">Gas / LPG</option>
              <option value="electric">Electric</option>
              <option value="induction">Induction</option>
              <option value="wood">Wood / Biomass</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Work Schedule</label>
            <select
              className="select"
              value={userProfile.workSchedule}
              onChange={(e) => setUserProfile({ workSchedule: e.target.value as any })}
            >
              <option value="morning">Morning (9am–5pm)</option>
              <option value="afternoon">Afternoon / Split</option>
              <option value="evening">Evening</option>
              <option value="flexible">Flexible</option>
            </select>
          </div>

          <div>
            <label htmlFor="outdoor-activities" className="block text-sm font-medium text-slate-700 mb-1">Outdoor activities</label>
            <input
              id="outdoor-activities"
              className="input"
              value={userProfile.outdoorActivities.join(', ')}
              onChange={(e) => setUserProfile({ outdoorActivities: e.target.value.split(',').map((activity) => activity.trim()).filter(Boolean) })}
              placeholder="e.g., walking, jogging, school pickup"
            />
          </div>
        </div>

        {/* Household Checkboxes */}
        <div className="mt-4 flex flex-wrap gap-4">
          {[
            { key: 'hasChildren', label: '👶 Children in household' },
            { key: 'hasElderly', label: '👴 Elderly family members' },
            { key: 'hasSensitiveIndividuals', label: '🫁 Sensitive individuals' },
            { key: 'hasAirPurifier', label: '💨 Have air purifier' },
          ].map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer p-2 rounded-xl hover:bg-slate-50 border border-slate-100">
              <input
                type="checkbox"
                className="w-4 h-4 accent-mint-600 rounded"
                checked={userProfile[key as keyof typeof userProfile] as boolean}
                onChange={(e) => setUserProfile({ [key]: e.target.checked })}
              />
              <span className="text-sm text-slate-700">{label}</span>
            </label>
          ))}
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={handleGenerate}
            disabled={isPlanLoading || !aiAvailable}
            className="btn-primary flex items-center gap-2 disabled:opacity-50"
          >
            {isPlanLoading ? (
              <><RefreshCw className="w-4 h-4 animate-spin" /> Generating...</>
            ) : (
              <><Sparkles className="w-4 h-4" /> Generate My Clean-Air Plan</>
            )}
          </button>

          {dailyPlan && (
            <button
              onClick={handleGenerate}
              disabled={isPlanLoading || !aiAvailable}
              className="btn-secondary flex items-center gap-2 text-sm"
            >
              <RefreshCw className="w-4 h-4" /> Regenerate
            </button>
          )}
        </div>
      </div>

      {/* Plan Output */}
      {dailyPlan && (
        <div className="space-y-4 animate-slide-up">
          <div className="p-4 bg-gradient-to-r from-mint-50 to-sky-50 rounded-2xl border border-mint-100">
            <div className="flex items-center gap-2 text-mint-700 font-medium mb-1">
              <Sparkles className="w-4 h-4" />
              Your Personalized Plan — {new Date(dailyPlan.generatedAt).toLocaleDateString()}
            </div>
            <p className="text-sm text-slate-600">{dailyPlan.locationContext}</p>
          </div>

          {TIME_PERIODS.map(({ key, label, icon: Icon, color, bg, border }) => {
            const recs = dailyPlan[key] as PlanRecommendation[];
            if (!recs?.length) return null;
            return (
              <div key={key} className={clsx('card border', border)}>
                <div className={clsx('flex items-center gap-2 mb-4', color)}>
                  <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center', bg)}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-800">{label}</h3>
                  <span className="text-xs text-slate-400 ml-auto">{recs.length} recommendations</span>
                </div>
                <div className="space-y-2">
                  {recs.map((rec, i) => <RecommendationCard key={i} rec={rec} />)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!dailyPlan && !isPlanLoading && (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
          <div className="text-5xl mb-4">🌿</div>
          <h3 className="font-semibold text-slate-700 mb-2">Ready to generate your plan?</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Fill in your profile above and click "Generate My Clean-Air Plan" to get a personalized
            daily routine tailored to your location, family, and lifestyle.
          </p>
        </div>
      )}
    </div>
  );
}
