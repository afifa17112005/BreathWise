import type { AQICategory } from '../types';

export interface AQIInfo {
  category: AQICategory;
  color: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  emoji: string;
  healthMessage: string;
  outdoorAdvice: string;
}

export function getAQIInfo(aqi: number): AQIInfo {
  if (aqi <= 50) {
    return {
      category: 'Good',
      color: '#22c55e',
      bgColor: 'bg-green-50',
      textColor: 'text-green-700',
      borderColor: 'border-green-200',
      emoji: '😊',
      healthMessage: 'Air quality is satisfactory. Enjoy outdoor activities!',
      outdoorAdvice: 'Great day for outdoor exercise and activities.',
    };
  } else if (aqi <= 100) {
    return {
      category: 'Moderate',
      color: '#eab308',
      bgColor: 'bg-yellow-50',
      textColor: 'text-yellow-700',
      borderColor: 'border-yellow-200',
      emoji: '😐',
      healthMessage: 'Air quality is acceptable, but sensitive individuals may notice minor effects.',
      outdoorAdvice: 'Sensitive individuals should consider limiting prolonged outdoor exertion.',
    };
  } else if (aqi <= 150) {
    return {
      category: 'Unhealthy for Sensitive Groups',
      color: '#f97316',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-700',
      borderColor: 'border-orange-200',
      emoji: '😷',
      healthMessage: 'Members of sensitive groups may experience health effects.',
      outdoorAdvice: 'Children, elderly, and those with respiratory conditions should limit outdoor time.',
    };
  } else if (aqi <= 200) {
    return {
      category: 'Unhealthy',
      color: '#ef4444',
      bgColor: 'bg-red-50',
      textColor: 'text-red-700',
      borderColor: 'border-red-200',
      emoji: '🤧',
      healthMessage: 'Everyone may begin to experience health effects. Sensitive groups may face serious effects.',
      outdoorAdvice: 'Everyone should limit outdoor activity. Wear N95 mask if going out.',
    };
  } else if (aqi <= 300) {
    return {
      category: 'Very Unhealthy',
      color: '#7c3aed',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-700',
      borderColor: 'border-purple-200',
      emoji: '😨',
      healthMessage: 'Health alert: Everyone may experience serious health effects.',
      outdoorAdvice: 'Avoid all outdoor activities. Keep windows and doors closed.',
    };
  } else {
    return {
      category: 'Hazardous',
      color: '#7f1d1d',
      bgColor: 'bg-red-100',
      textColor: 'text-red-900',
      borderColor: 'border-red-400',
      emoji: '☠️',
      healthMessage: 'Emergency conditions. The entire population is affected.',
      outdoorAdvice: 'Stay indoors. Avoid all outdoor exposure. Seek medical advice if symptomatic.',
    };
  }
}

export function getAQIGaugeAngle(aqi: number): number {
  // Map 0-500 AQI to -135 to 135 degrees
  const clampedAqi = Math.min(500, Math.max(0, aqi));
  return -135 + (clampedAqi / 500) * 270;
}

export function formatAQI(aqi: number | null): string {
  if (aqi === null) return '--';
  return Math.round(aqi).toString();
}
