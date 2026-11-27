import { useEffect, useState } from 'react';
import {
  Wind, Trash2, Flame, Filter, Home, CheckCircle2, Circle,
  Sparkles, RefreshCw, AlertCircle, Info
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { generateHomeAdvice } from '../services/gemini';
import ReactMarkdown from 'react-markdown';
import clsx from 'clsx';

const CATEGORIES = [
  {
    id: 'ventilation',
    title: 'Ventilation',
    icon: Wind,
    color: 'text-sky-600',
    bg: 'bg-sky-50',
    border: 'border-sky-100',
    items: [
      { id: 'v1', label: 'Check outdoor AQI before opening windows' },
      { id: 'v2', label: 'Ventilate during lowest-AQI hours (varies by location and season — not always morning)' },
      { id: 'v3', label: 'Use exhaust fans when cooking regardless of outdoor conditions' },
      { id: 'v4', label: 'Keep windows closed on high-AQI days' },
    ],
    note: 'Tip: Morning air is not always cleaner. Check the AQI first before ventilating.',
  },
  {
    id: 'dust',
    title: 'Dust Reduction',
    icon: Home,
    color: 'text-purple-600',
    bg: 'bg-purple-50',
    border: 'border-purple-100',
    items: [
      { id: 'd1', label: 'Damp-mop floors instead of dry sweeping' },
      { id: 'd2', label: 'Use a damp cloth for dusting surfaces' },
      { id: 'd3', label: 'Wash bedding in hot water weekly' },
      { id: 'd4', label: 'Avoid shaking rugs or carpets indoors' },
    ],
    note: 'Dry sweeping resuspends fine particles. Always use damp methods.',
  },
  {
    id: 'cooking',
    title: 'Cooking Pollution',
    icon: Flame,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    border: 'border-orange-100',
    items: [
      { id: 'c1', label: 'Use kitchen exhaust fan every time you cook' },
      { id: 'c2', label: 'Cook with lids on pots to reduce steam and particles' },
      { id: 'c3', label: 'Avoid high-heat oil smoking' },
      { id: 'c4', label: 'Open a window briefly after cooking if outdoor AQI allows' },
      { id: 'c5', label: 'Prefer induction or electric over gas when possible' },
    ],
    note: 'Gas cooking produces NO₂. Good ventilation during cooking is essential.',
  },
  {
    id: 'filtration',
    title: 'Air Filtration',
    icon: Filter,
    color: 'text-mint-600',
    bg: 'bg-mint-50',
    border: 'border-mint-100',
    items: [
      { id: 'f1', label: 'Run air purifier with HEPA filter in bedrooms at night' },
      { id: 'f2', label: 'Replace/clean filters per manufacturer schedule' },
      { id: 'f3', label: 'If no purifier: use a box fan with a MERV-13 furnace filter taped to it (DIY option)' },
      { id: 'f4', label: 'Keep purifier in most-used room, not wasted on empty rooms' },
    ],
    note: 'Indoor plants are beneficial but cannot substitute proper air filtration on their own.',
  },
  {
    id: 'habits',
    title: 'Household Habits',
    icon: Trash2,
    color: 'text-forest-600',
    bg: 'bg-forest-50',
    border: 'border-forest-100',
    items: [
      { id: 'h1', label: 'Avoid burning incense, candles or agarbatti indoors' },
      { id: 'h2', label: 'Use unscented or natural cleaning products' },
      { id: 'h3', label: 'Avoid aerosol sprays (use pump sprays instead)' },
      { id: 'h4', label: 'No smoking indoors' },
      { id: 'h5', label: 'Remove shoes at the door to reduce tracked-in pollution' },
    ],
    note: 'Incense and scented candles can significantly worsen indoor PM2.5 levels.',
  },
];

export default function CleanAirHome() {
  const { userProfile, aqiData, aiAvailable } = useAppStore();
  const [checklist, setChecklist] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('breathwise-home-checklist') || '{}');
    } catch {
      return {};
    }
  });
  const [aiAdvice, setAiAdvice] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('breathwise-home-checklist', JSON.stringify(checklist));
  }, [checklist]);

  const toggleItem = (id: string) => {
    setChecklist(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const getTotalChecked = () => Object.values(checklist).filter(Boolean).length;
  const getTotalItems = () => CATEGORIES.reduce((acc, cat) => acc + cat.items.length, 0);

  const handleAIAdvice = async () => {
    if (!aiAvailable) {
      alert('Gemini is not configured. Add GEMINI_API_KEY to the server .env file.');
      return;
    }
    setIsLoading(true);
    try {
      const advice = await generateHomeAdvice(userProfile, aqiData);
      setAiAdvice(advice);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Home air advice is temporarily unavailable. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  const checkedCount = getTotalChecked();
  const totalCount = getTotalItems();

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h2 className="section-title">CleanAir Home</h2>
        <p className="section-subtitle">Practical indoor air-quality improvements for your household.</p>
      </div>

      {/* Progress Bar */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-700">Home Checklist Progress</h3>
          <span className="text-sm font-bold text-mint-600">{checkedCount}/{totalCount} done</span>
        </div>
        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-2.5 bg-gradient-to-r from-mint-400 to-forest-600 rounded-full transition-all duration-700"
            style={{ width: `${(checkedCount / totalCount) * 100}%` }}
          />
        </div>
        <p className="text-xs text-slate-400 mt-2">
          {checkedCount === totalCount
            ? '🎉 All clean-air habits checked!'
            : `${totalCount - checkedCount} items remaining`}
        </p>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveCategory(null)}
          className={clsx(
            'px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200',
            activeCategory === null ? 'bg-mint-500 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-mint-200'
          )}
        >
          All Categories
        </button>
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id === activeCategory ? null : cat.id)}
            className={clsx(
              'px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200',
              activeCategory === cat.id ? 'bg-mint-500 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-mint-200'
            )}
          >
            {cat.title}
          </button>
        ))}
      </div>

      {/* Categories */}
      {CATEGORIES.filter(cat => activeCategory === null || cat.id === activeCategory).map((category) => {
        const Icon = category.icon;
        const catChecked = category.items.filter(item => checklist[item.id]).length;

        return (
          <div key={category.id} className={clsx('card border', category.border)}>
            <div className="flex items-center gap-3 mb-4">
              <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', category.bg)}>
                <Icon className={clsx('w-5 h-5', category.color)} />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-800">{category.title}</h3>
                <p className="text-xs text-slate-500">{catChecked}/{category.items.length} completed</p>
              </div>
              <div className="text-xs text-slate-400">
                {catChecked === category.items.length ? '✅' : `${category.items.length - catChecked} left`}
              </div>
            </div>

            {/* Note */}
            <div className="flex items-start gap-2 p-3 bg-slate-50 rounded-xl mb-4 border border-slate-100">
              <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-slate-600">{category.note}</p>
            </div>

            {/* Checklist Items */}
            <div className="space-y-2">
              {category.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggleItem(item.id)}
                  className={clsx(
                    'checklist-item w-full text-left',
                    checklist[item.id] && 'checked'
                  )}
                >
                  <div className="flex-shrink-0 mt-0.5">
                    {checklist[item.id] ? (
                      <CheckCircle2 className="w-5 h-5 text-mint-500" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300" />
                    )}
                  </div>
                  <span className={clsx(
                    'text-sm',
                    checklist[item.id] ? 'text-mint-700 line-through opacity-70' : 'text-slate-700'
                  )}>
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {/* AI Advice Section */}
      <div className="card border border-mint-100 bg-gradient-to-br from-mint-50/50 to-sky-50/50">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-gradient-to-br from-mint-400 to-forest-600 rounded-xl flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800">AI-Powered Home Advice</h3>
            <p className="text-xs text-slate-500">Personalized recommendations for your home</p>
          </div>
        </div>

        {!aiAvailable && (
          <div className="demo-banner mb-4">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>Add GEMINI_API_KEY to the server .env file for personalized AI advice.</span>
          </div>
        )}

        <button
          onClick={handleAIAdvice}
          disabled={isLoading || !aiAvailable}
          className="btn-primary flex items-center gap-2 disabled:opacity-50"
        >
          {isLoading ? (
            <><RefreshCw className="w-4 h-4 animate-spin" /> Getting advice...</>
          ) : (
            <><Sparkles className="w-4 h-4" /> Improve My Home</>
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
