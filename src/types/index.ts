// ─── AQI Types ───────────────────────────────────────────────────────────────

export interface AQIData {
  aqi: number;
  city: string;
  country: string;
  pm25: number | null;
  pm10: number | null;
  o3: number | null;
  no2: number | null;
  co: number | null;
  temperature: number | null;
  humidity: number | null;
  wind: number | null;
  latitude?: number | null;
  longitude?: number | null;
  source?: string;
  updatedAt: string;
  isDemo: boolean;
}

export interface AirQualityForecastHour {
  time: string;
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  nitrogenDioxide: number | null;
  ozone: number | null;
}

export interface AirQualityForecast {
  location: string;
  latitude: number;
  longitude: number;
  timezone: string;
  utcOffsetSeconds: number;
  updatedAt: string;
  source: string;
  isForecast: true;
  hours: AirQualityForecastHour[];
}

export type DecisionScenario =
  | 'outdoor-exercise'
  | 'commute'
  | 'ventilation'
  | 'cooking'
  | 'park-visit'
  | 'errands';

export interface WhatIfRequest {
  scenario: DecisionScenario;
  currentChoice: string;
  alternativeChoice: string;
  location: string;
  context: string;
  currentCo2Grams: number | null;
  alternativeCo2Grams: number | null;
}

export interface WhatIfResult {
  currentExposure: string;
  alternativeAdvantages: string[];
  explanation: string;
  tradeoffs: string[];
  factors: string[];
  recommendation: string;
  confidence: 'High' | 'Moderate' | 'Limited';
  dataAvailability: string;
}

export type RoomCostBand = 'Free' | 'Low-cost' | 'Higher-cost';

export interface RoomPlanInput {
  roomType: string;
  sizeSquareMeters: number;
  budget: BudgetLevel;
  ventilationAvailable: boolean;
  purifierAvailable: boolean;
  cookingSources: string;
  dustSources: string;
  household: string;
}

export interface RoomPlanRecommendation {
  title: string;
  category: 'Source control' | 'Ventilation' | 'Dust reduction' | 'Cooking' | 'Filtration' | 'Maintenance';
  costBand: RoomCostBand;
  why: string;
  steps: string;
}

export interface RoomImprovementPlan {
  summary: string;
  recommendations: RoomPlanRecommendation[];
  dailyChecklist: string[];
  generatedAt: string;
  room: RoomPlanInput;
}

export interface CommunityActionIdea {
  title: string;
  description: string;
  goal: string;
  category: 'transport' | 'home' | 'awareness' | 'nature';
}

export type AQICategory =
  | 'Good'
  | 'Moderate'
  | 'Unhealthy for Sensitive Groups'
  | 'Unhealthy'
  | 'Very Unhealthy'
  | 'Hazardous';

// ─── User Profile ─────────────────────────────────────────────────────────────

export type CommutType =
  | 'car'
  | 'motorcycle'
  | 'public_transport'
  | 'cycling'
  | 'walking'
  | 'work_from_home';

export type BudgetLevel = 'tight' | 'moderate' | 'comfortable';

export type HomeType = 'apartment' | 'house' | 'flat';

export type CookingFuel = 'gas' | 'electric' | 'induction' | 'wood' | 'mixed';

export interface UserProfile {
  name: string;
  location: string;
  familySize: number;
  hasChildren: boolean;
  hasElderly: boolean;
  hasSensitiveIndividuals: boolean;
  commuteType: CommutType;
  commuteDistance: number; // km per day
  commuteDays: number; // per week
  budget: BudgetLevel;
  homeType: HomeType;
  hasAirPurifier: boolean;
  cookingFuel: CookingFuel;
  outdoorActivities: string[];
  workSchedule: 'morning' | 'afternoon' | 'evening' | 'flexible';
}

// ─── Daily Actions ────────────────────────────────────────────────────────────

export interface DailyAction {
  id: string;
  title: string;
  description: string;
  category: 'commute' | 'home' | 'health' | 'community';
  completed: boolean;
  ecoPoints: number;
  estimatedBenefit: string;
}

// ─── Daily Plan ───────────────────────────────────────────────────────────────

export type CostLevel = 'Free' | 'Low Cost' | 'Moderate Cost';

export interface PlanRecommendation {
  action: string;
  why: string;
  instructions: string;
  benefit: string;
  cost: CostLevel;
}

export interface DailyPlan {
  morning: PlanRecommendation[];
  afternoon: PlanRecommendation[];
  evening: PlanRecommendation[];
  night: PlanRecommendation[];
  generatedAt: string;
  locationContext: string;
}

// ─── Impact Tracking ─────────────────────────────────────────────────────────

export interface DayRecord {
  date: string; // ISO date string
  actionsCompleted: number;
  totalActions: number;
  ecoPoints: number;
  estimatedCO2SavedKg?: number;
}

export interface ImpactState {
  currentStreak: number;
  longestStreak: number;
  totalEcoPoints: number;
  weeklyHistory: DayRecord[];
  badges: Badge[];
  estimatedCO2Saved: number; // kg, estimated
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  earnedAt: string | null;
}

// ─── Chat ────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

// ─── Commute ─────────────────────────────────────────────────────────────────

export interface CommuteOption {
  type: CommutType;
  label: string;
  emissionFactor: number; // gCO2 per km
  icon: string;
}

// ─── Community ───────────────────────────────────────────────────────────────

export interface CommunityChallenge {
  id: string;
  title: string;
  description: string;
  goal: string;
  participants: number;
  daysLeft: number;
  category: 'transport' | 'home' | 'awareness' | 'nature';
  joined: boolean;
  progress: number; // 0-100
}

// ─── App Settings ────────────────────────────────────────────────────────────

export interface AppSettings {
  defaultCity: string;
}
