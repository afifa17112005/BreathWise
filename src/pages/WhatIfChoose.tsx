import { useState } from 'react';
import { ArrowRightLeft, Car, Leaf, LoaderCircle, Sparkles, Wind } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ReactMarkdown from 'react-markdown';
import { useAppStore } from '../store/appStore';
import { generateWhatIfComparison } from '../services/gemini';
import { calculateDailyEmissions, COMMUTE_LABELS } from '../utils/emissions';
import type { CommutType, DecisionScenario, WhatIfResult } from '../types';

const SCENARIOS: { id: DecisionScenario; label: string; icon: typeof Wind; current: string; alternative: string }[] = [
  { id: 'outdoor-exercise', label: 'Outdoor vs indoor exercise', icon: Wind, current: 'Exercise outdoors now', alternative: 'Exercise indoors or reschedule' },
  { id: 'commute', label: 'Solo ride vs shared transit', icon: Car, current: 'Drive alone', alternative: 'Use public transport' },
  { id: 'ventilation', label: 'Ventilate now vs wait', icon: Wind, current: 'Open windows now', alternative: 'Wait for a lower forecast period' },
  { id: 'cooking', label: 'Cooking method', icon: Leaf, current: 'Cook with current fuel', alternative: 'Use electric or induction if available' },
  { id: 'park-visit', label: 'Child park visit timing', icon: Wind, current: 'Visit the park now', alternative: 'Reschedule to a lower-AQI period' },
  { id: 'errands', label: 'Separate vs combined errands', icon: Car, current: 'Make separate vehicle trips', alternative: 'Combine errands into one trip' },
];

function ResultPanel({ result, currentChoice, alternativeChoice }: { result: WhatIfResult; currentChoice: string; alternativeChoice: string }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-orange-200 bg-orange-50 p-5">
          <h3 className="font-semibold text-slate-800">Current choice: {currentChoice}</h3>
          <p className="mt-3 text-sm text-slate-700">{result.currentExposure}</p>
        </section>
        <section className="rounded-xl border border-mint-200 bg-mint-50 p-5">
          <h3 className="font-semibold text-slate-800">Alternative choice: {alternativeChoice}</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
            {result.alternativeAdvantages.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
          </ul>
        </section>
      </div>
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-slate-800">AI analysis</h3>
          <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-800">Confidence: {result.confidence}</span>
        </div>
        <div className="prose prose-sm max-w-none text-slate-700"><ReactMarkdown>{result.explanation}</ReactMarkdown></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h4 className="text-sm font-semibold text-slate-700">Trade-offs</h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{result.tradeoffs.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-700">Factors that matter</h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{result.factors.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
        </div>
        <div className="rounded-xl bg-sky-50 p-4">
          <h4 className="text-sm font-semibold text-slate-800">Practical recommendation</h4>
          <p className="mt-1 text-sm text-slate-700">{result.recommendation}</p>
          <p className="mt-2 text-xs text-slate-500">Data availability: {result.dataAvailability}</p>
        </div>
      </section>
    </div>
  );
}

export default function WhatIfChoose() {
  const { userProfile, setUserProfile, aqiData, aiAvailable } = useAppStore();
  const [scenario, setScenario] = useState<DecisionScenario>('outdoor-exercise');
  const [currentChoice, setCurrentChoice] = useState(SCENARIOS[0].current);
  const [alternativeChoice, setAlternativeChoice] = useState(SCENARIOS[0].alternative);
  const [alternativeMode, setAlternativeMode] = useState<CommutType>('public_transport');
  const [context, setContext] = useState('');
  const [location, setLocation] = useState(userProfile.location);
  const [result, setResult] = useState<WhatIfResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const currentCo2Grams = scenario === 'commute'
    ? calculateDailyEmissions(userProfile.commuteType, userProfile.commuteDistance)
    : null;
  const alternativeCo2Grams = scenario === 'commute'
    ? calculateDailyEmissions(alternativeMode, userProfile.commuteDistance)
    : null;

  const chooseScenario = (next: DecisionScenario) => {
    const option = SCENARIOS.find((item) => item.id === next) ?? SCENARIOS[0];
    setScenario(next);
    setCurrentChoice(option.current);
    setAlternativeChoice(option.alternative);
    setResult(null);
  };

  const runComparison = async () => {
    setLoading(true);
    setError('');
    try {
      const comparison = await generateWhatIfComparison({
        scenario,
        currentChoice,
        alternativeChoice,
        location,
        context: `${context}. Household: ${userProfile.familySize} people, children=${userProfile.hasChildren}, older adults=${userProfile.hasElderly}, commute=${COMMUTE_LABELS[userProfile.commuteType]} ${userProfile.commuteDistance} km/day, budget=${userProfile.budget}.`,
        currentCo2Grams,
        alternativeCo2Grams,
      }, aqiData);
      setResult(comparison);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The comparison could not be generated. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const emissionsData = currentCo2Grams !== null && alternativeCo2Grams !== null
    ? [
      { choice: 'Current', grams: Math.round(currentCo2Grams) },
      { choice: 'Alternative', grams: Math.round(alternativeCo2Grams) },
    ]
    : [];

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wide text-mint-700">BreatheWise decision lab</p>
        <h2 className="section-title mt-1">What If I Choose?</h2>
        <p className="section-subtitle">Compare two everyday choices with your location, household context, and available air-quality data.</p>
      </header>

      {!aiAvailable && <div className="demo-banner"><Sparkles className="h-4 w-4" /><span>Gemini is not configured. Add the rotated <code>GEMINI_API_KEY</code> to the server <code>.env</code> to run comparisons.</span></div>}

      <section className="card space-y-5">
        <div>
          <label htmlFor="decision-scenario" className="mb-1 block text-sm font-medium text-slate-700">Scenario</label>
          <select id="decision-scenario" className="select" value={scenario} onChange={(event) => chooseScenario(event.target.value as DecisionScenario)}>
            {SCENARIOS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="current-choice" className="mb-1 block text-sm font-medium text-slate-700">Current choice</label>
            <input id="current-choice" className="input" value={currentChoice} onChange={(event) => setCurrentChoice(event.target.value)} />
          </div>
          <div>
            <label htmlFor="alternative-choice" className="mb-1 block text-sm font-medium text-slate-700">Alternative choice</label>
            <input id="alternative-choice" className="input" value={alternativeChoice} onChange={(event) => setAlternativeChoice(event.target.value)} />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="decision-location" className="mb-1 block text-sm font-medium text-slate-700">Location</label>
            <input id="decision-location" className="input" value={location} onChange={(event) => setLocation(event.target.value)} />
          </div>
          <div>
            <label htmlFor="decision-context" className="mb-1 block text-sm font-medium text-slate-700">Relevant lifestyle details</label>
            <input id="decision-context" className="input" value={context} onChange={(event) => setContext(event.target.value)} placeholder="Time constraints, route, mobility needs…" />
          </div>
        </div>

        {scenario === 'commute' && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Current mode</p><p className="mt-1 font-semibold text-slate-800">{COMMUTE_LABELS[userProfile.commuteType]}</p></div>
            <div>
              <label htmlFor="alternative-mode" className="mb-1 block text-xs font-medium text-slate-600">Alternative mode</label>
              <select id="alternative-mode" className="select py-2" value={alternativeMode} onChange={(event) => setAlternativeMode(event.target.value as CommutType)}>
                {Object.entries(COMMUTE_LABELS).map(([mode, label]) => <option key={mode} value={mode}>{label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="commute-distance" className="mb-1 block text-xs font-medium text-slate-600">One-way distance (km)</label>
              <input id="commute-distance" className="input py-2" type="number" min="0" value={userProfile.commuteDistance} onChange={(event) => setUserProfile({ commuteDistance: Number(event.target.value) || 0 })} />
            </div>
          </div>
        )}

        {scenario === 'commute' && (
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><ArrowRightLeft className="h-4 w-4" />Estimated transport emissions per round trip</div>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={emissionsData} layout="vertical" margin={{ left: 12, right: 20 }}>
                  <CartesianGrid stroke="#e8edf0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} unit=" g" />
                  <YAxis type="category" dataKey="choice" tick={{ fontSize: 12 }} width={74} />
                  <Tooltip formatter={(value) => [`${value} g CO₂`, 'Estimated']} />
                  <Bar dataKey="grams" fill="#4b9b76" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-slate-500">Uses average per-person factors: car 171, motorcycle 103, public transport 41, walking/cycling/WFH 0 g CO₂/km. Actual emissions vary by vehicle, occupancy, and transit mix.</p>
          </div>
        )}

        <button type="button" className="btn-primary flex items-center gap-2" onClick={runComparison} disabled={!aiAvailable || loading || !currentChoice.trim() || !alternativeChoice.trim()}>
          {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? 'Comparing choices…' : 'Compare my choices'}
        </button>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </section>

      {result ? <ResultPanel result={result} currentChoice={currentChoice} alternativeChoice={alternativeChoice} /> : (
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { title: 'Exposure context', body: 'Uses available AQI and household information; no personal exposure or health outcome is calculated.' },
            { title: 'Practical trade-offs', body: 'Considers schedule, cost, family needs, ventilation, and activity constraints.' },
            { title: 'Transparent estimates', body: 'Only transport emissions are calculated, using the factors shown above.' },
          ].map((item) => <div key={item.title} className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="text-sm font-semibold text-slate-800">{item.title}</h3><p className="mt-2 text-sm text-slate-600">{item.body}</p></div>)}
        </div>
      )}
    </div>
  );
}
