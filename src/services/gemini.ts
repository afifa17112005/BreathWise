import type {
  UserProfile,
  AQIData,
  AirQualityForecast,
  ChatMessage,
  CommunityActionIdea,
  DailyPlan,
  RoomImprovementPlan,
  RoomPlanInput,
  WhatIfRequest,
  WhatIfResult,
} from '../types';

const SYSTEM_PROMPT = `You are BreatheWise AI, a science-conscious, practical, empathetic and personalized air-quality assistant. 
Help families reduce their exposure to air pollution and make sustainable daily decisions. 
Adapt your responses to the user's location, AQI, household, lifestyle and budget. 
Never fabricate live pollution measurements, environmental statistics or medical claims. 
When real data is unavailable, clearly disclose this. 
Focus on practical, affordable, actionable recommendations.
Clearly distinguish general guidance from medical advice. 
Encourage appropriate medical support for severe symptoms.
Keep responses concise, structured, and actionable.`;

async function requestAI(prompt: string): Promise<string> {
  const response = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'AI request failed.');
  return payload.text as string;
}

function parseAIJson<T>(text: string): T {
  const jsonMatch = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('The AI response was not in the expected structured format. Please regenerate.');
  try {
    return JSON.parse(jsonMatch[0]) as T;
  } catch {
    throw new Error('The AI returned invalid structured data. Please regenerate.');
  }
}

// ─── Daily Plan Generation ────────────────────────────────────────────────────

export async function generateDailyPlan(
  profile: UserProfile,
  aqiData: AQIData | null,
  forecast: AirQualityForecast | null = null
): Promise<DailyPlan> {
  const aqiContext = aqiData
    ? `Current AQI: ${aqiData.aqi} (${aqiData.isDemo ? 'Demo sample, not live' : `AQICN station reading at ${aqiData.updatedAt}`}) in ${aqiData.city}. PM2.5: ${aqiData.pm25 ?? 'N/A'} µg/m³.`
    : 'No AQI data available — please provide general guidance.';
  const forecastContext = forecast
    ? `Hourly modeled US AQI forecast from ${forecast.source}, retrieved ${forecast.updatedAt}; forecast only, not a measurement: ${JSON.stringify(forecast.hours.slice(0, 24).map(({ time, usAqi, pm25 }) => ({ time, usAqi, pm25 })))}.`
    : 'Hourly forecast unavailable. Do not invent favorable hours; ask the user to check current local AQI before outdoor activity or ventilation.';

  const prompt = `${SYSTEM_PROMPT}

User Profile:
- Location: ${profile.location}
- Family size: ${profile.familySize} people
- Children in household: ${profile.hasChildren ? 'Yes' : 'No'}
- Elderly family members: ${profile.hasElderly ? 'Yes' : 'No'}
- Sensitive individuals: ${profile.hasSensitiveIndividuals ? 'Yes' : 'No'}
- Daily commute: ${profile.commuteType.replace('_', ' ')}, ${profile.commuteDistance} km, ${profile.commuteDays} days/week
- Work schedule: ${profile.workSchedule}
- Budget: ${profile.budget}
- Home type: ${profile.homeType}
- Has air purifier: ${profile.hasAirPurifier ? 'Yes' : 'No'}
- Cooking fuel: ${profile.cookingFuel}
- Outdoor activities: ${profile.outdoorActivities.join(', ')}

Air Quality Context: ${aqiContext}
Forecast Context: ${forecastContext}

Generate a structured personalized daily clean-air plan divided into Morning, Afternoon, Evening, and Night.
Each section should have 2-3 specific recommendations. Use forecast hours only as model guidance, describe them as forecast, and recommend verifying current observed air before activity or opening windows. Do not state exact exposure reductions or unsupported health outcomes. Include relevant air-quality context in each recommendation.

IMPORTANT: Respond ONLY with valid JSON in this exact format:
{
  "locationContext": "Brief 1-sentence context about the air quality situation",
  "morning": [
    {
      "action": "specific action title",
      "why": "why this is recommended based on the user's profile and AQI",
      "instructions": "step-by-step practical instructions",
      "benefit": "estimated or qualitative benefit",
      "cost": "Free" | "Low Cost" | "Moderate Cost"
    }
  ],
  "afternoon": [...],
  "evening": [...],
  "night": [...]
}`;

  const text = await requestAI(prompt);

  // Extract JSON from response
  const parsed = parseAIJson<Omit<DailyPlan, 'generatedAt'>>(text);
  return {
    ...parsed,
    generatedAt: new Date().toISOString(),
  } as DailyPlan;
}

// ─── Home Air Advice ──────────────────────────────────────────────────────────

export async function generateHomeAdvice(
  profile: UserProfile,
  aqiData: AQIData | null
): Promise<string> {
  const aqiContext = aqiData
    ? `Current AQI: ${aqiData.aqi} in ${aqiData.city}${aqiData.isDemo ? ' (demo data)' : ''}.`
    : 'AQI data not available.';

  const prompt = `${SYSTEM_PROMPT}

User: Lives in a ${profile.homeType} in ${profile.location}. Family size: ${profile.familySize}. 
Cooking fuel: ${profile.cookingFuel}. Has air purifier: ${profile.hasAirPurifier ? 'Yes' : 'No'}. 
Budget: ${profile.budget}. ${aqiContext}

Provide specific, personalized indoor air quality improvement advice for this household. 
Focus on practical, affordable changes. Use markdown formatting with headers and bullet points.
Maximum 400 words. Avoid generic advice — be specific to their situation.`;

  return requestAI(prompt);
}

// ─── Commute Advice ───────────────────────────────────────────────────────────

export async function generateCommuteAdvice(
  profile: UserProfile,
  aqiData: AQIData | null
): Promise<string> {
  const aqiContext = aqiData
    ? `Current AQI: ${aqiData.aqi} in ${aqiData.city}${aqiData.isDemo ? ' (demo data)' : ''}.`
    : 'AQI data not available.';

  const prompt = `${SYSTEM_PROMPT}

User currently commutes by ${profile.commuteType.replace('_', ' ')}, ${profile.commuteDistance} km per day, 
${profile.commuteDays} days per week in ${profile.location}. Budget: ${profile.budget}. ${aqiContext}

Suggest 3-4 specific greener commute alternatives with:
1. Mode of transport
2. Why it suits them
3. Estimated CO2 benefit (approximate, with disclaimer)
4. Practical tips to make the switch

Use markdown formatting. Be realistic and empathetic about their constraints.`;

  return requestAI(prompt);
}

// ─── Chat ────────────────────────────────────────────────────────────────────

export async function chatWithAI(
  messages: ChatMessage[],
  newMessage: string,
  aqiData: AQIData | null,
  location: string
): Promise<string> {
  const aqiContext = aqiData
    ? `The user's current AQI is ${aqiData.aqi} (${aqiData.isDemo ? 'demo data, not live' : 'live data'}) in ${aqiData.city}.`
    : 'No AQI data is currently available.';

  const context = `${SYSTEM_PROMPT}

Context: User is in ${location}. ${aqiContext}

Chat history (last 10 messages):
${messages.slice(-10).map((m) => `${m.role === 'user' ? 'User' : 'BreatheWise AI'}: ${m.content}`).join('\n')}

User: ${newMessage}

BreatheWise AI:`;

  return requestAI(context);
}

// ─── AQI Explanation ──────────────────────────────────────────────────────────

export async function explainAQI(
  aqiData: AQIData,
  profile: UserProfile
): Promise<string> {
  const prompt = `${SYSTEM_PROMPT}

The current AQI in ${aqiData.city} is ${aqiData.aqi}${aqiData.isDemo ? ' (sample demo data, not a live reading)' : ''}. PM2.5: ${aqiData.pm25 ?? 'unavailable'} µg/m³.
Household context: ${profile.familySize} people; children: ${profile.hasChildren ? 'yes' : 'no'}; older adults: ${profile.hasElderly ? 'yes' : 'no'}; voluntarily disclosed sensitive individuals: ${profile.hasSensitiveIndividuals ? 'yes' : 'no'}.

Write a concise, empathetic, personalized air alert in 2-3 sentences. Explain the practical implications for this household, whether to reduce strenuous outdoor activity, and one useful precaution. Never describe demo data as current live conditions. Avoid medical diagnosis or unsupported health claims.`;

  return requestAI(prompt);
}

export async function explainForecast(
  forecast: AirQualityForecast,
  profile: UserProfile
): Promise<string> {
  const hours = forecast.hours.slice(0, 24).map(({ time, usAqi, pm25, pm10 }) => ({
    localHour: time,
    usAqi,
    pm25,
    pm10,
  }));
  const prompt = `${SYSTEM_PROMPT}

Explain this modeled air-quality forecast in 2-4 plain-language sentences. It is an Open-Meteo CAMS model forecast for ${forecast.location}; it is not a measurement or guarantee. Household context: ${profile.familySize} people, children=${profile.hasChildren}, older adults=${profile.hasElderly}, outdoor activities=${profile.outdoorActivities.join(', ')}.
Hourly forecast (AQI is US AQI): ${JSON.stringify(hours)}
Explain the trend and any lower/higher forecast periods, advise checking current observed AQI before going outdoors or ventilating, and do not claim exact health outcomes. If values are missing, say so. Do not invent values or times.`;
  return requestAI(prompt);
}

export async function generateWhatIfComparison(
  request: WhatIfRequest,
  aqiData: AQIData | null
): Promise<WhatIfResult> {
  const air = aqiData
    ? `Current station AQI ${aqiData.aqi} (${aqiData.isDemo ? 'demo sample, not live' : `AQICN reading at ${aqiData.updatedAt}`}), PM2.5 ${aqiData.pm25 ?? 'unavailable'} µg/m³.`
    : 'No current station AQI is available.';
  const prompt = `${SYSTEM_PROMPT}

Compare a real-world household decision. Location: ${request.location}. Scenario: ${request.scenario}. Current choice: ${request.currentChoice}. Alternative: ${request.alternativeChoice}. Relevant context: ${request.context || 'not provided'}. ${air}
Transparent transport calculations already made by the application, if applicable: current ${request.currentCo2Grams === null ? 'not calculated' : `${request.currentCo2Grams} g CO2 per round trip`}; alternative ${request.alternativeCo2Grams === null ? 'not calculated' : `${request.alternativeCo2Grams} g CO2 per round trip`}.
Do not invent exact exposure reductions, health outcomes, AQI or emissions. Explain uncertainty and trade-offs, recommend a practical choice, and distinguish demo/current readings from modeled conditions.
Respond only as JSON with this shape: {"currentExposure":"...","alternativeAdvantages":["..."],"explanation":"...","tradeoffs":["..."],"factors":["..."],"recommendation":"...","confidence":"High|Moderate|Limited","dataAvailability":"..."}`;
  return parseAIJson<WhatIfResult>(await requestAI(prompt));
}

export async function generateRoomPlan(
  room: RoomPlanInput,
  profile: UserProfile,
  aqiData: AQIData | null
): Promise<RoomImprovementPlan> {
  const prompt = `${SYSTEM_PROMPT}

Create an affordable, specific room-level indoor air improvement plan. Room: ${room.roomType}, about ${room.sizeSquareMeters} m2. Budget: ${room.budget}. Ventilation available: ${room.ventilationAvailable}. Air purifier available: ${room.purifierAvailable}. Cooking pollution sources: ${room.cookingSources || 'none listed'}. Dust sources: ${room.dustSources || 'none listed'}. Household: ${room.household || `${profile.familySize} people`}; children=${profile.hasChildren}; older adults=${profile.hasElderly}. Location: ${profile.location}. Outdoor AQI: ${aqiData ? `${aqiData.aqi}${aqiData.isDemo ? ' (demo sample, not live)' : ' (AQICN reading)'}` : 'unavailable'}.
Ventilation timing must depend on current/forecast outdoor conditions, not assume mornings are cleaner. Prioritize source control, safe exhaust use during cooking, damp dusting, filtration as budget allows, and filter/vent maintenance. Plants alone are not effective particle filtration. Never promise precise pollutant reductions or health outcomes. Use only Free, Low-cost, Higher-cost cost bands.
Respond only as JSON: {"summary":"...","recommendations":[{"title":"...","category":"Source control|Ventilation|Dust reduction|Cooking|Filtration|Maintenance","costBand":"Free|Low-cost|Higher-cost","why":"...","steps":"..."}],"dailyChecklist":["..."]}. Include practical ideas in each category where relevant and never recommend unsafe DIY electrical modifications.`;
  const result = parseAIJson<Omit<RoomImprovementPlan, 'generatedAt' | 'room'>>(await requestAI(prompt));
  return { ...result, generatedAt: new Date().toISOString(), room };
}

export async function generateCommunityActions(
  location: string,
  aqiData: AQIData | null
): Promise<CommunityActionIdea[]> {
  const air = aqiData
    ? `AQI ${aqiData.aqi}${aqiData.isDemo ? ' (demo sample, not live)' : ' (AQICN reading)'}`
    : 'AQI unavailable';
  const prompt = `${SYSTEM_PROMPT}

Suggest 4 practical, inclusive, low-cost community clean-air actions for ${location}. Local air context: ${air}. Include at least one school awareness activity, one transport/car-pooling activity, one household source-control action, and one neighborhood awareness or stewardship action. Do not imply this is official community data. Avoid claims of measured pollution reduction.
Respond only as JSON array: [{"title":"...","description":"...","goal":"...","category":"transport|home|awareness|nature"}].`;
  return parseAIJson<CommunityActionIdea[]>(await requestAI(prompt));
}
