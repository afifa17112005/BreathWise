import { useState } from 'react';
import { Users, Target, Calendar, CheckCircle2, Trophy, Sparkles, LoaderCircle } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import type { CommunityChallenge } from '../types';
import { generateCommunityActions } from '../services/gemini';
import clsx from 'clsx';

const CATEGORY_COLORS: Record<string, string> = {
  transport: 'bg-blue-50 text-blue-600 border-blue-100',
  home: 'bg-green-50 text-green-600 border-green-100',
  awareness: 'bg-purple-50 text-purple-600 border-purple-100',
  nature: 'bg-emerald-50 text-emerald-600 border-emerald-100',
};

const CATEGORY_ICONS: Record<string, string> = {
  transport: '🚌',
  home: '🏠',
  awareness: '📢',
  nature: '🌳',
};

function ChallengeCard({ challenge }: { challenge: CommunityChallenge }) {
  const { updateChallenge } = useAppStore();

  const handleJoin = () => {
    if (!challenge.joined) {
      updateChallenge(challenge.id, { joined: true, participants: challenge.participants + 1, progress: 10 });
    }
  };

  const handleProgress = () => {
    if (challenge.joined && challenge.progress < 100) {
      updateChallenge(challenge.id, { progress: Math.min(100, challenge.progress + 20) });
    }
  };

  return (
    <div className={clsx('card transition-all duration-300', challenge.joined ? 'border-mint-200' : '')}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{CATEGORY_ICONS[challenge.category]}</span>
          <span className={clsx('badge border text-xs', CATEGORY_COLORS[challenge.category])}>
            {challenge.category}
          </span>
        </div>
        {challenge.joined && (
          <span className="badge bg-mint-50 text-mint-600 border border-mint-100 text-xs">
            <CheckCircle2 className="w-3 h-3" /> Joined
          </span>
        )}
      </div>

      <h3 className="font-semibold text-slate-800 mb-1">{challenge.title}</h3>
      <p className="text-sm text-slate-500 mb-4">{challenge.description}</p>

      <div className="flex items-center gap-4 text-xs text-slate-500 mb-4">
        <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {challenge.participants.toLocaleString()} joined</span>
        <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {challenge.daysLeft} days left</span>
        <span className="flex items-center gap-1"><Target className="w-3.5 h-3.5" /> {challenge.goal}</span>
      </div>

      {challenge.joined && (
        <div className="mb-4">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Your progress</span>
            <span>{challenge.progress}%</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full">
            <div
              className="h-2 bg-gradient-to-r from-mint-400 to-forest-600 rounded-full transition-all duration-700"
              style={{ width: `${challenge.progress}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex gap-2">
        {!challenge.joined ? (
          <button onClick={handleJoin} className="btn-primary text-sm py-2 flex-1">
            Join Challenge
          </button>
        ) : (
          <button onClick={handleProgress} disabled={challenge.progress >= 100} className="btn-primary text-sm py-2 flex-1 disabled:opacity-50">
            {challenge.progress >= 100 ? '🎉 Completed!' : 'Log Progress'}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Community() {
  const { challenges, aiAvailable, userProfile, aqiData, addCommunityChallenges } = useAppStore();
  const [filter, setFilter] = useState<string>('all');
  const [generating, setGenerating] = useState(false);
  const [generatorError, setGeneratorError] = useState('');
  const [generatedMessage, setGeneratedMessage] = useState('');

  const categories = ['all', 'transport', 'home', 'awareness', 'nature'];
  const filtered = filter === 'all' ? challenges : challenges.filter(c => c.category === filter);
  const joinedCount = challenges.filter(c => c.joined).length;

  const generateActions = async () => {
    setGenerating(true);
    setGeneratorError('');
    setGeneratedMessage('');
    try {
      const ideas = await generateCommunityActions(userProfile.location, aqiData);
      if (!ideas.length) throw new Error('No community actions were returned. Try again.');
      addCommunityChallenges(ideas);
      setGeneratedMessage(`${ideas.length} community challenges added for ${userProfile.location}.`);
    } catch (error) {
      setGeneratorError(error instanceof Error ? error.message : 'Community actions could not be generated.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <div>
        <h2 className="section-title">Community Challenges</h2>
        <p className="section-subtitle">Join local clean-air challenges. Sample data — real community features coming soon.</p>
      </div>

      <div className="demo-banner">
        <span>📊</span>
        <span>Community data shown is sample data for demonstration purposes. Participant counts are illustrative.</span>
      </div>

      <section className="card flex flex-col gap-4 border border-mint-100 bg-gradient-to-br from-mint-50/70 to-sky-50/70 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-mint-700" /><h3 className="font-semibold text-slate-800">AI Community Action Generator</h3></div>
          <p className="mt-1 text-sm text-slate-600">Create practical actions for {userProfile.location}; AQI context {aqiData ? `${aqiData.aqi}${aqiData.isDemo ? ' (demo sample)' : ' (AQICN)'}` : 'unavailable'}.</p>
          {generatedMessage && <p role="status" className="mt-2 text-sm font-medium text-mint-800">{generatedMessage}</p>}
          {generatorError && <p role="alert" className="mt-2 text-sm text-red-700">{generatorError}</p>}
          {!aiAvailable && <p className="mt-2 text-xs text-amber-800">Configure GEMINI_API_KEY on the server to generate new ideas.</p>}
        </div>
        <button type="button" className="btn-primary flex shrink-0 items-center gap-2" onClick={generateActions} disabled={!aiAvailable || generating}>
          {generating ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {generating ? 'Generating…' : 'Generate community plan'}
        </button>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Challenges Available', value: challenges.length, icon: '🎯' },
          { label: 'You\'ve Joined', value: joinedCount, icon: '✅' },
          { label: 'Community Members', value: '12,847', icon: '👥' },
        ].map(({ label, value, icon }) => (
          <div key={label} className="card text-center">
            <div className="text-2xl mb-1">{icon}</div>
            <div className="text-2xl font-bold text-slate-800">{value}</div>
            <div className="text-xs text-slate-500">{label}</div>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={clsx(
              'px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200',
              filter === cat
                ? 'bg-mint-500 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-mint-200'
            )}
          >
            {cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>

      {/* Challenge Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map(challenge => (
          <ChallengeCard key={challenge.id} challenge={challenge} />
        ))}
      </div>

      {/* Community Tips */}
      <div className="card bg-gradient-to-br from-mint-50 to-sky-50 border-mint-100">
        <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-yellow-600" />
          Community Clean-Air Goals This Week
        </h3>
        <div className="space-y-3">
          {[
            { goal: 'Reduce solo car trips by 15%', progress: 68 },
            { goal: 'Increase public transport usage', progress: 42 },
            { goal: 'Zero indoor burning events', progress: 85 },
          ].map(({ goal, progress }) => (
            <div key={goal}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-700">{goal}</span>
                <span className="text-mint-600 font-medium">{progress}%</span>
              </div>
              <div className="h-2 bg-white/60 rounded-full">
                <div className="h-2 bg-gradient-to-r from-mint-400 to-forest-600 rounded-full" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
