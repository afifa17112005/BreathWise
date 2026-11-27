import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  UserProfile,
  AQIData,
  DailyAction,
  DailyPlan,
  ImpactState,
  ChatMessage,
  AppSettings,
  Badge,
  CommunityChallenge,
  CommunityActionIdea,
  RoomImprovementPlan,
  DayRecord,
} from '../types';
import { EMISSION_FACTORS } from '../utils/emissions';

// ─── Default Data ─────────────────────────────────────────────────────────────

const DEFAULT_BADGES: Badge[] = [
  { id: 'first_day', name: 'First Clean-Air Day', description: 'Complete all actions for one day', icon: '🌱', earnedAt: null },
  { id: 'streak_3', name: '3-Day Eco Streak', description: 'Complete actions 3 days in a row', icon: '🔥', earnedAt: null },
  { id: 'streak_5', name: '5-Day Eco Warrior', description: 'Complete actions 5 days in a row', icon: '⚡', earnedAt: null },
  { id: 'smart_commuter', name: 'Smart Commuter', description: 'Complete 5 commute actions', icon: '🚌', earnedAt: null },
  { id: 'home_hero', name: 'Home Air Hero', description: 'Complete 10 home air quality actions', icon: '🏠', earnedAt: null },
  { id: 'chat_starter', name: 'Air Quality Explorer', description: 'Ask your first question to BreatheWise AI', icon: '💬', earnedAt: null },
  { id: 'plan_generator', name: 'Planner Pro', description: 'Generate your first personalized plan', icon: '📋', earnedAt: null },
  { id: 'eco_100', name: 'Eco Century', description: 'Earn 100 eco points', icon: '🌍', earnedAt: null },
];

const DEFAULT_CHALLENGES: CommunityChallenge[] = [
  { id: 'ch1', title: 'Public Transport Week', description: 'Use public transport for at least 3 days this week', goal: '3 days', participants: 1247, daysLeft: 5, category: 'transport', joined: false, progress: 0 },
  { id: 'ch2', title: 'No Unnecessary Trips', description: 'Combine errands and avoid solo trips for 7 days', goal: '7 days', participants: 892, daysLeft: 7, category: 'transport', joined: false, progress: 0 },
  { id: 'ch3', title: 'Smoke-Free Kitchen', description: 'Use proper ventilation during all cooking this week', goal: '7 days', participants: 2103, daysLeft: 7, category: 'home', joined: false, progress: 0 },
  { id: 'ch4', title: 'Clean Air Awareness', description: 'Share clean-air tips with 3 people in your network', goal: '3 shares', participants: 654, daysLeft: 14, category: 'awareness', joined: false, progress: 0 },
  { id: 'ch5', title: 'Community Tree Care', description: 'Participate in or organize a local tree-planting activity', goal: '1 event', participants: 328, daysLeft: 21, category: 'nature', joined: false, progress: 0 },
  { id: 'ch6', title: 'Indoor Air Detox', description: 'Remove all air fresheners and reduce indoor VOC sources for a week', goal: '7 days', participants: 1456, daysLeft: 7, category: 'home', joined: false, progress: 0 },
];

const DEFAULT_ACTIONS: DailyAction[] = [
  { id: 'a1', title: 'Avoid peak-hour outdoor exercise', description: 'Exercise indoors or reschedule to when AQI improves', category: 'health', completed: false, ecoPoints: 15, estimatedBenefit: 'Avoiding strenuous outdoor activity during elevated AQI can reduce your exposure; individual effects vary.' },
  { id: 'a2', title: 'Choose greener commute today', description: 'Take public transport, carpool, or cycle instead of driving alone', category: 'commute', completed: false, ecoPoints: 25, estimatedBenefit: 'Transport savings are estimated from your commute distance and average mode factors; not measured.' },
  { id: 'a3', title: 'Improve indoor air quality', description: 'Use exhaust fan during cooking, avoid aerosols, damp-dust surfaces', category: 'home', completed: false, ecoPoints: 20, estimatedBenefit: 'These habits reduce common indoor pollution sources; the effect varies by home.' },
];

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  location: 'Delhi, India',
  familySize: 3,
  hasChildren: false,
  hasElderly: false,
  hasSensitiveIndividuals: false,
  commuteType: 'car',
  commuteDistance: 10,
  commuteDays: 5,
  budget: 'moderate',
  homeType: 'apartment',
  hasAirPurifier: false,
  cookingFuel: 'gas',
  outdoorActivities: ['walking', 'jogging'],
  workSchedule: 'morning',
};

const generateWeekHistory = (): DayRecord[] => {
  const days: DayRecord[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    days.push({
      date: date.toISOString().split('T')[0],
      actionsCompleted: 0,
      totalActions: 3,
      ecoPoints: 0,
      estimatedCO2SavedKg: 0,
    });
  }
  return days;
};

// ─── Store Interface ──────────────────────────────────────────────────────────

interface AppStore {
  // Data
  userProfile: UserProfile;
  aqiData: AQIData | null;
  dailyActions: DailyAction[];
  dailyPlan: DailyPlan | null;
  impactState: ImpactState;
  chatMessages: ChatMessage[];
  challenges: CommunityChallenge[];
  savedRoomPlans: RoomImprovementPlan[];
  roomChecklists: Record<string, Record<number, boolean>>;
  settings: AppSettings;
  aiAvailable: boolean;
  aqiAvailable: boolean;

  // UI State
  isAQILoading: boolean;
  isPlanLoading: boolean;
  isChatLoading: boolean;
  sidebarOpen: boolean;

  // Actions
  setUserProfile: (profile: Partial<UserProfile>) => void;
  setAQIData: (data: AQIData | null) => void;
  setAQILoading: (loading: boolean) => void;
  toggleAction: (id: string) => void;
  setDailyPlan: (plan: DailyPlan | null) => void;
  setPlanLoading: (loading: boolean) => void;
  addChatMessage: (message: ChatMessage) => void;
  clearChatMessages: () => void;
  setChatLoading: (loading: boolean) => void;
  updateChallenge: (id: string, updates: Partial<CommunityChallenge>) => void;
  addCommunityChallenges: (ideas: CommunityActionIdea[]) => void;
  saveRoomPlan: (plan: RoomImprovementPlan) => void;
  removeRoomPlan: (id: string) => void;
  toggleRoomChecklist: (planId: string, itemIndex: number) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  setServiceStatus: (status: { aiAvailable: boolean; aqiAvailable: boolean }) => void;
  setSidebarOpen: (open: boolean) => void;
  earnBadge: (id: string) => void;
  resetProgress: () => void;
  addEcoPoints: (points: number) => void;
  updateTodayRecord: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      // Initial State
      userProfile: DEFAULT_PROFILE,
      aqiData: null,
      dailyActions: DEFAULT_ACTIONS,
      dailyPlan: null,
      impactState: {
        currentStreak: 0,
        longestStreak: 0,
        totalEcoPoints: 0,
        weeklyHistory: generateWeekHistory(),
        badges: DEFAULT_BADGES,
        estimatedCO2Saved: 0,
      },
      chatMessages: [],
      challenges: DEFAULT_CHALLENGES,
      savedRoomPlans: [],
      roomChecklists: {},
      settings: {
        defaultCity: 'Delhi',
      },
      aiAvailable: false,
      aqiAvailable: false,
      isAQILoading: false,
      isPlanLoading: false,
      isChatLoading: false,
      sidebarOpen: true,

      // Setters
      setUserProfile: (profile) =>
        set((state) => ({ userProfile: { ...state.userProfile, ...profile } })),

      setAQIData: (data) => set({ aqiData: data }),
      setAQILoading: (loading) => set({ isAQILoading: loading }),

      toggleAction: (id) =>
        set((state) => {
          const updatedActions = state.dailyActions.map((a) => {
            if (a.id !== id) return a;
            const wasCompleted = a.completed;
            return { ...a, completed: !wasCompleted };
          });
          const action = state.dailyActions.find((a) => a.id === id);
          if (!action) return { dailyActions: updatedActions };

          const wasCompleted = action.completed;
          const pointsDelta = wasCompleted ? -action.ecoPoints : action.ecoPoints;
          const commuteSavingKg = id === 'a2'
            ? Math.max(0, (EMISSION_FACTORS[state.userProfile.commuteType] - EMISSION_FACTORS.public_transport)
              * state.userProfile.commuteDistance * 2 / 1000)
            : 0;
          const co2Delta = wasCompleted ? -commuteSavingKg : commuteSavingKg;

          // Check for first_day badge
          const allCompleted = updatedActions.every((a) => a.completed);
          let updatedBadges = [...state.impactState.badges];
          if (allCompleted) {
            updatedBadges = updatedBadges.map((b) =>
              b.id === 'first_day' && !b.earnedAt
                ? { ...b, earnedAt: new Date().toISOString() }
                : b
            );
          }

          const newPoints = Math.max(0, state.impactState.totalEcoPoints + pointsDelta);
          // eco_100 badge
          if (newPoints >= 100) {
            updatedBadges = updatedBadges.map((b) =>
              b.id === 'eco_100' && !b.earnedAt
                ? { ...b, earnedAt: new Date().toISOString() }
                : b
            );
          }

          return {
            dailyActions: updatedActions,
            impactState: {
              ...state.impactState,
              totalEcoPoints: newPoints,
              estimatedCO2Saved: Math.max(0, state.impactState.estimatedCO2Saved + co2Delta),
              badges: updatedBadges,
            },
          };
        }),

      setDailyPlan: (plan) => set({ dailyPlan: plan }),
      setPlanLoading: (loading) => set({ isPlanLoading: loading }),

      addChatMessage: (message) =>
        set((state) => {
          const updatedMessages = [...state.chatMessages, message];
          // chat_starter badge
          let updatedBadges = [...state.impactState.badges];
          const chatStarterBadge = updatedBadges.find((b) => b.id === 'chat_starter');
          if (message.role === 'user' && chatStarterBadge && !chatStarterBadge.earnedAt) {
            updatedBadges = updatedBadges.map((b) =>
              b.id === 'chat_starter' ? { ...b, earnedAt: new Date().toISOString() } : b
            );
          }
          return {
            chatMessages: updatedMessages,
            impactState: { ...state.impactState, badges: updatedBadges },
          };
        }),

      clearChatMessages: () => set({ chatMessages: [] }),
      setChatLoading: (loading) => set({ isChatLoading: loading }),

      updateChallenge: (id, updates) =>
        set((state) => ({
          challenges: state.challenges.map((c) =>
            c.id === id ? { ...c, ...updates } : c
          ),
        })),

      addCommunityChallenges: (ideas) =>
        set((state) => ({
          challenges: [
            ...ideas.map((idea) => ({
              ...idea,
              id: `ai-${crypto.randomUUID()}`,
              participants: 0,
              daysLeft: 7,
              joined: false,
              progress: 0,
            })),
            ...state.challenges,
          ],
        })),

      saveRoomPlan: (plan) =>
        set((state) => ({
          savedRoomPlans: [plan, ...state.savedRoomPlans.filter((saved) => saved.generatedAt !== plan.generatedAt)],
        })),

      removeRoomPlan: (id) =>
        set((state) => ({
          savedRoomPlans: state.savedRoomPlans.filter((plan) => plan.generatedAt !== id),
        })),

      toggleRoomChecklist: (planId, itemIndex) =>
        set((state) => ({
          roomChecklists: {
            ...state.roomChecklists,
            [planId]: {
              ...state.roomChecklists[planId],
              [itemIndex]: !state.roomChecklists[planId]?.[itemIndex],
            },
          },
        })),

      updateSettings: (settings) =>
        set((state) => ({ settings: { ...state.settings, ...settings } })),

      setServiceStatus: (status) => set(status),

      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      earnBadge: (id) =>
        set((state) => ({
          impactState: {
            ...state.impactState,
            badges: state.impactState.badges.map((b) =>
              b.id === id && !b.earnedAt ? { ...b, earnedAt: new Date().toISOString() } : b
            ),
          },
        })),

      resetProgress: () =>
        set(() => ({
          dailyActions: DEFAULT_ACTIONS,
          impactState: {
            currentStreak: 0,
            longestStreak: 0,
            totalEcoPoints: 0,
            weeklyHistory: generateWeekHistory(),
            badges: DEFAULT_BADGES,
            estimatedCO2Saved: 0,
          },
          challenges: DEFAULT_CHALLENGES.map((c) => ({ ...c, joined: false, progress: 0 })),
          chatMessages: [],
          dailyPlan: null,
        })),

      addEcoPoints: (points) =>
        set((state) => ({
          impactState: {
            ...state.impactState,
            totalEcoPoints: state.impactState.totalEcoPoints + points,
          },
        })),

      updateTodayRecord: () =>
        set((state) => {
          const today = new Date().toISOString().split('T')[0];
          const completedCount = state.dailyActions.filter((a) => a.completed).length;
          const earnedPoints = state.dailyActions
            .filter((a) => a.completed)
            .reduce((sum, a) => sum + a.ecoPoints, 0);
          const commuteAction = state.dailyActions.find((action) => action.id === 'a2');
          const estimatedCO2SavedKg = commuteAction?.completed
            ? Math.max(0, EMISSION_FACTORS[state.userProfile.commuteType] - EMISSION_FACTORS.public_transport)
              * state.userProfile.commuteDistance * 2 / 1000
            : 0;

          const history = state.impactState.weeklyHistory;
          const existingIndex = history.findIndex((d) => d.date === today);
          let updatedHistory: DayRecord[];
          if (existingIndex >= 0) {
            updatedHistory = history.map((d, i) =>
              i === existingIndex
                ? { ...d, actionsCompleted: completedCount, ecoPoints: earnedPoints, estimatedCO2SavedKg }
                : d
            );
          } else {
            updatedHistory = [
              ...history.slice(-6),
              { date: today, actionsCompleted: completedCount, totalActions: 3, ecoPoints: earnedPoints, estimatedCO2SavedKg },
            ];
          }

          const currentStreak = [...updatedHistory]
            .reverse()
            .reduce((streak, day, index) => {
              if (index !== streak || day.actionsCompleted === 0) return streak;
              return streak + 1;
            }, 0);

          return {
            impactState: {
              ...state.impactState,
              weeklyHistory: updatedHistory,
              currentStreak,
              longestStreak: Math.max(state.impactState.longestStreak, currentStreak),
            },
          };
        }),
    }),
    {
      name: 'breathwise-storage',
      partialize: (state) => ({
        userProfile: state.userProfile,
        dailyActions: state.dailyActions,
        impactState: state.impactState,
        challenges: state.challenges,
        savedRoomPlans: state.savedRoomPlans,
        roomChecklists: state.roomChecklists,
        settings: { defaultCity: state.settings.defaultCity },
        chatMessages: state.chatMessages.slice(-50), // keep last 50
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<AppStore>;
        return {
          ...currentState,
          ...persisted,
          settings: {
            defaultCity: persisted.settings?.defaultCity ?? currentState.settings.defaultCity,
          },
          savedRoomPlans: persisted.savedRoomPlans ?? currentState.savedRoomPlans,
          roomChecklists: persisted.roomChecklists ?? currentState.roomChecklists,
        };
      },
    }
  )
);
