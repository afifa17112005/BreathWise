import { useState } from 'react';
import { CheckCircle2, Home, LoaderCircle, Save, Sparkles, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useAppStore } from '../store/appStore';
import { generateRoomPlan } from '../services/gemini';
import type { BudgetLevel, RoomImprovementPlan, RoomPlanInput } from '../types';
import clsx from 'clsx';

const COST_ORDER = ['Free', 'Low-cost', 'Higher-cost'] as const;

function RoomPlanView({
  plan,
  saved,
  checklist,
  onSave,
  onRemove,
  onToggle,
}: {
  plan: RoomImprovementPlan;
  saved: boolean;
  checklist: Record<number, boolean>;
  onSave: () => void;
  onRemove?: () => void;
  onToggle: (index: number) => void;
}) {
  return (
    <section className="card space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-800">{plan.room.roomType} clean-air plan</h3>
          <p className="mt-1 text-sm text-slate-600">{plan.summary}</p>
          <p className="mt-1 text-xs text-slate-400">About {plan.room.sizeSquareMeters} m² · generated {new Date(plan.generatedAt).toLocaleDateString()}</p>
        </div>
        <div className="flex gap-2">
          {!saved && <button type="button" className="btn-secondary flex items-center gap-2 py-2" onClick={onSave}><Save className="h-4 w-4" />Save plan</button>}
          {saved && <span className="rounded-full bg-mint-50 px-3 py-1 text-xs font-medium text-mint-800">Saved</span>}
          {onRemove && <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700" aria-label="Remove saved room plan" title="Remove saved plan" onClick={onRemove}><Trash2 className="h-4 w-4" /></button>}
        </div>
      </div>

      {COST_ORDER.map((cost) => {
        const recommendations = plan.recommendations.filter((item) => item.costBand === cost);
        if (!recommendations.length) return null;
        return (
          <div key={cost}>
            <h4 className="mb-2 text-sm font-semibold text-slate-700">{cost}</h4>
            <div className="grid gap-3 md:grid-cols-2">
              {recommendations.map((item, index) => (
                <article key={`${item.title}-${index}`} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h5 className="font-medium text-slate-800">{item.title}</h5>
                    <span className="text-[11px] text-slate-500">{item.category}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{item.why}</p>
                  <div className="prose prose-sm mt-2 max-w-none text-slate-600"><ReactMarkdown>{item.steps}</ReactMarkdown></div>
                </article>
              ))}
            </div>
          </div>
        );
      })}

      <div className="rounded-xl border border-mint-100 bg-mint-50/60 p-4">
        <h4 className="mb-3 font-semibold text-slate-800">Daily room checklist</h4>
        <div className="space-y-2">
          {plan.dailyChecklist.map((item, index) => (
            <button type="button" key={`${index}-${item}`} onClick={() => onToggle(index)} className={clsx('flex w-full items-start gap-3 rounded-lg border p-3 text-left text-sm transition-colors', checklist[index] ? 'border-mint-200 bg-white text-mint-800' : 'border-transparent bg-white/70 text-slate-700 hover:border-mint-200')}>
              <CheckCircle2 className={clsx('mt-0.5 h-4 w-4 shrink-0', checklist[index] ? 'text-mint-600' : 'text-slate-300')} />
              <span className={checklist[index] ? 'line-through opacity-70' : ''}>{item}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function RoomBuilder() {
  const { userProfile, aqiData, aiAvailable, savedRoomPlans, roomChecklists, saveRoomPlan, removeRoomPlan, toggleRoomChecklist } = useAppStore();
  const [room, setRoom] = useState<RoomPlanInput>({
    roomType: 'Bedroom',
    sizeSquareMeters: 14,
    budget: userProfile.budget,
    ventilationAvailable: true,
    purifierAvailable: userProfile.hasAirPurifier,
    cookingSources: userProfile.cookingFuel === 'electric' || userProfile.cookingFuel === 'induction' ? 'No regular cooking in this room' : 'Cooking emissions may enter from nearby kitchen',
    dustSources: 'Bedding, textiles, and outdoor shoes',
    household: `${userProfile.familySize} people${userProfile.hasChildren ? ', including children' : ''}${userProfile.hasElderly ? ', including an older adult' : ''}`,
  });
  const [activePlan, setActivePlan] = useState<RoomImprovementPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const updateRoom = <K extends keyof RoomPlanInput>(key: K, value: RoomPlanInput[K]) => {
    setRoom((current) => ({ ...current, [key]: value }));
  };

  const generatePlan = async () => {
    setLoading(true);
    setError('');
    try {
      setActivePlan(await generateRoomPlan(room, userProfile, aqiData));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The room plan could not be generated. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderPlan = (plan: RoomImprovementPlan, saved: boolean) => (
    <RoomPlanView
      key={plan.generatedAt}
      plan={plan}
      saved={saved}
      checklist={roomChecklists[plan.generatedAt] ?? {}}
      onSave={() => saveRoomPlan(plan)}
      onRemove={saved ? () => removeRoomPlan(plan.generatedAt) : undefined}
      onToggle={(index) => toggleRoomChecklist(plan.generatedAt, index)}
    />
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wide text-mint-700">Indoor air, room by room</p>
        <h2 className="section-title mt-1">Clean-Air Room Builder</h2>
        <p className="section-subtitle">Build an affordable room plan around real sources, ventilation, household needs, and outdoor conditions.</p>
      </header>

      {!aiAvailable && <div className="demo-banner"><Sparkles className="h-4 w-4" /><span>Gemini is not configured. Add the rotated <code>GEMINI_API_KEY</code> to the server <code>.env</code> to generate a room plan.</span></div>}

      <section className="card space-y-5">
        <div className="flex items-center gap-2"><Home className="h-5 w-5 text-mint-700" /><h3 className="font-semibold text-slate-800">Room details</h3></div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="room-type" className="mb-1 block text-sm font-medium text-slate-700">Room type</label>
            <select id="room-type" className="select" value={room.roomType} onChange={(event) => updateRoom('roomType', event.target.value)}>
              {['Bedroom', 'Child bedroom', 'Living room', 'Kitchen', 'Study', 'Other'].map((type) => <option key={type}>{type}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="room-size" className="mb-1 block text-sm font-medium text-slate-700">Approximate room size (m²)</label>
            <input id="room-size" className="input" type="number" min="1" max="300" value={room.sizeSquareMeters} onChange={(event) => updateRoom('sizeSquareMeters', Math.max(1, Number(event.target.value) || 1))} />
          </div>
          <div>
            <label htmlFor="room-budget" className="mb-1 block text-sm font-medium text-slate-700">Budget</label>
            <select id="room-budget" className="select" value={room.budget} onChange={(event) => updateRoom('budget', event.target.value as BudgetLevel)}>
              <option value="tight">Tight</option><option value="moderate">Moderate</option><option value="comfortable">Comfortable</option>
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm text-slate-700"><input type="checkbox" checked={room.ventilationAvailable} onChange={(event) => updateRoom('ventilationAvailable', event.target.checked)} className="h-4 w-4 accent-mint-600" />Openable window/exhaust</label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm text-slate-700"><input type="checkbox" checked={room.purifierAvailable} onChange={(event) => updateRoom('purifierAvailable', event.target.checked)} className="h-4 w-4 accent-mint-600" />Air purifier available</label>
          </div>
          <div>
            <label htmlFor="room-cooking" className="mb-1 block text-sm font-medium text-slate-700">Cooking pollution sources</label>
            <input id="room-cooking" className="input" value={room.cookingSources} onChange={(event) => updateRoom('cookingSources', event.target.value)} placeholder="Fuel, nearby kitchen, exhaust…" />
          </div>
          <div>
            <label htmlFor="room-dust" className="mb-1 block text-sm font-medium text-slate-700">Dust sources</label>
            <input id="room-dust" className="input" value={room.dustSources} onChange={(event) => updateRoom('dustSources', event.target.value)} placeholder="Carpets, pets, construction dust…" />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="room-household" className="mb-1 block text-sm font-medium text-slate-700">Household composition (optional)</label>
            <input id="room-household" className="input" value={room.household} onChange={(event) => updateRoom('household', event.target.value)} placeholder="People who use the room; optional sensitivities" />
          </div>
        </div>
        <button type="button" className="btn-primary flex items-center gap-2" onClick={generatePlan} disabled={!aiAvailable || loading}>
          {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? 'Building your room plan…' : 'Generate room plan'}
        </button>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <p className="text-xs text-slate-500">Plans prioritize source control and conditional ventilation. Plants are not treated as a substitute for particle filtration.</p>
      </section>

      {activePlan && renderPlan(activePlan, savedRoomPlans.some((plan) => plan.generatedAt === activePlan.generatedAt))}

      {savedRoomPlans.filter((plan) => plan.generatedAt !== activePlan?.generatedAt).length > 0 && (
        <section className="space-y-4">
          <h3 className="font-semibold text-slate-800">Saved room plans</h3>
          {savedRoomPlans.filter((plan) => plan.generatedAt !== activePlan?.generatedAt).map((plan) => renderPlan(plan, true))}
        </section>
      )}
    </div>
  );
}
