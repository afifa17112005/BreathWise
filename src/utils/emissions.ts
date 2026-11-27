import type { CommutType } from '../types';

// gCO2 per km per person (approximate averages)
export const EMISSION_FACTORS: Record<CommutType, number> = {
  car: 171,              // average petrol car
  motorcycle: 103,       // average motorcycle
  public_transport: 41,  // bus/metro average
  cycling: 0,
  walking: 0,
  work_from_home: 0,
};

export const COMMUTE_LABELS: Record<CommutType, string> = {
  car: 'Private Car',
  motorcycle: 'Motorcycle',
  public_transport: 'Public Transport',
  cycling: 'Cycling',
  walking: 'Walking',
  work_from_home: 'Work From Home',
};

export const COMMUTE_ICONS: Record<CommutType, string> = {
  car: '🚗',
  motorcycle: '🏍️',
  public_transport: '🚌',
  cycling: '🚲',
  walking: '🚶',
  work_from_home: '🏠',
};

/**
 * Calculate daily CO2 emissions in grams for a given commute type and distance.
 * Returns a round trip (distance * 2).
 */
export function calculateDailyEmissions(type: CommutType, distanceKm: number): number {
  return EMISSION_FACTORS[type] * distanceKm * 2;
}

/**
 * Calculate annual CO2 saved (kg) switching from one commute to another.
 */
export function calculateAnnualSavings(
  fromType: CommutType,
  toType: CommutType,
  distanceKm: number,
  daysPerWeek: number
): number {
  const fromDaily = calculateDailyEmissions(fromType, distanceKm);
  const toDaily = calculateDailyEmissions(toType, distanceKm);
  const dailySavingG = fromDaily - toDaily;
  const annualSavingG = dailySavingG * daysPerWeek * 52;
  return Math.round(annualSavingG / 1000); // convert to kg
}

/**
 * Estimate weekly CO2 saved from completed actions (rough estimate for tracker).
 */
export function estimateWeeklyActionSavings(actionsCompleted: number): number {
  // Each action assumed to save ~200g CO2 equivalent on average
  return Math.round((actionsCompleted * 200) / 1000 * 10) / 10;
}

export function formatEmissions(grams: number): string {
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(1)} kg CO₂`;
  }
  return `${Math.round(grams)} g CO₂`;
}
