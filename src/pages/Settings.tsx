import { useState } from 'react';
import { Save, RotateCcw, CheckCircle2, Sparkles, Wind, ExternalLink } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import clsx from 'clsx';

export default function Settings() {
  const { aiAvailable, aqiAvailable, userProfile, setUserProfile, resetProgress } = useAppStore();
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    if (confirmReset) {
      resetProgress();
      localStorage.removeItem('breathwise-home-checklist');
      setConfirmReset(false);
    } else {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 5000);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h2 className="section-title">Settings</h2>
        <p className="section-subtitle">Personalize your household profile and check connected services.</p>
      </div>

      {/* Profile Settings */}
      <div className="card space-y-4">
        <h3 className="font-semibold text-slate-800 mb-2">Profile</h3>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Your Name</label>
          <input
            className="input"
            placeholder="Enter your name"
            value={userProfile.name}
            onChange={(e) => setUserProfile({ name: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Default Location</label>
          <input
            className="input"
            placeholder="e.g., Delhi, India"
            value={userProfile.location}
            onChange={(e) => setUserProfile({ location: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Family Size</label>
          <input
            type="number"
            min={1}
            max={20}
            className="input"
            value={userProfile.familySize}
            onChange={(e) => setUserProfile({ familySize: parseInt(e.target.value) || 1 })}
          />
        </div>
        <div className="flex gap-4">
          {[
            { key: 'hasChildren', label: 'Children in household' },
            { key: 'hasElderly', label: 'Elderly family members' },
          ].map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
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
      </div>

      <div className="card space-y-5">
        <div>
          <h3 className="font-semibold text-slate-800 mb-1">Connected Services</h3>
          <p className="text-xs text-slate-500">Credentials stay on the Node server and are never stored in this browser.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={clsx('rounded-xl border p-4', aiAvailable ? 'border-mint-200 bg-mint-50' : 'border-amber-200 bg-amber-50')}>
            <div className="flex items-center gap-2 font-semibold text-slate-800"><Sparkles className="h-4 w-4" /> Gemini AI</div>
            <p className="mt-2 text-sm text-slate-600">{aiAvailable ? 'Configured on the server.' : 'Not configured. AI actions are disabled.'}</p>
          </div>
          <div className={clsx('rounded-xl border p-4', aqiAvailable ? 'border-mint-200 bg-mint-50' : 'border-amber-200 bg-amber-50')}>
            <div className="flex items-center gap-2 font-semibold text-slate-800"><Wind className="h-4 w-4" /> AQICN air quality</div>
            <p className="mt-2 text-sm text-slate-600">{aqiAvailable ? 'Live readings are enabled.' : 'Demo readings are shown and labeled.'}</p>
          </div>
        </div>
        <p className="text-sm text-slate-600">Create a local <code>.env</code> from <code>.env.example</code>, then add your keys. Restart <code>npm run dev</code> after changing them.</p>
        <div className="flex flex-wrap gap-4 text-sm">
          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-mint-700 hover:underline">Get a Gemini key <ExternalLink className="h-3 w-3" /></a>
          <a href="https://aqicn.org/data-platform/token/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-mint-700 hover:underline">Get an AQICN token <ExternalLink className="h-3 w-3" /></a>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button onClick={handleSave} className="btn-primary flex items-center gap-2">
          {saved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? 'Saved!' : 'Save Settings'}
        </button>
        <button
          onClick={handleReset}
          className={clsx(
            'flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
            confirmReset
              ? 'bg-red-500 text-white hover:bg-red-600'
              : 'btn-secondary text-red-600 border-red-200 hover:bg-red-50'
          )}
        >
          <RotateCcw className="w-4 h-4" />
          {confirmReset ? 'Click again to confirm reset' : 'Reset Progress'}
        </button>
      </div>
    </div>
  );
}
