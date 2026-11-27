import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDirectory = dirname(fileURLToPath(import.meta.url));
const envPath = join(backendDirectory, '.env');

if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const port = Number(process.env.API_PORT || 4174);
const demoAQI = {
  aqi: 158,
  city: 'Delhi',
  country: 'India',
  pm25: 87.3,
  pm10: 142.1,
  o3: 28.4,
  no2: 54.2,
  co: 8.1,
  temperature: 18,
  humidity: 72,
  wind: 3.2,
  latitude: null,
  longitude: null,
  source: 'Demo sample',
  updatedAt: new Date().toISOString(),
  isDemo: true,
};

function sendJson(response, status, body) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  response.end(JSON.stringify(body));
}

function mapAQI(data, fallbackCity) {
  const iaqi = data.iaqi || {};
  return {
    aqi: Number(data.aqi),
    city: data.city?.name || fallbackCity,
    country: '',
    pm25: iaqi.pm25?.v ?? null,
    pm10: iaqi.pm10?.v ?? null,
    o3: iaqi.o3?.v ?? null,
    no2: iaqi.no2?.v ?? null,
    co: iaqi.co?.v ?? null,
    temperature: iaqi.t?.v ?? null,
    humidity: iaqi.h?.v ?? null,
    wind: iaqi.w?.v ?? null,
    latitude: data.city?.geo?.[0] ?? null,
    longitude: data.city?.geo?.[1] ?? null,
    source: 'AQICN station feed',
    updatedAt: data.time?.iso || new Date().toISOString(),
    isDemo: false,
  };
}

async function getAQI(requestUrl) {
  if (!process.env.AQICN_API_KEY) {
    const city = requestUrl.searchParams.get('city')
      || (requestUrl.searchParams.has('lat') ? 'Sample location' : 'Delhi');
    const latitudeParam = requestUrl.searchParams.get('lat');
    const longitudeParam = requestUrl.searchParams.get('lon');
    const latitude = latitudeParam === null ? null : Number(latitudeParam);
    const longitude = longitudeParam === null ? null : Number(longitudeParam);
    return {
      status: 200,
      data: {
        ...demoAQI,
        city,
        latitude: Number.isFinite(latitude) ? latitude : null,
        longitude: Number.isFinite(longitude) ? longitude : null,
        updatedAt: new Date().toISOString(),
      },
    };
  }

  const lat = requestUrl.searchParams.get('lat');
  const lon = requestUrl.searchParams.get('lon');
  const city = requestUrl.searchParams.get('city') || 'Delhi';
  const feed = lat !== null && lon !== null
    ? `geo:${encodeURIComponent(lat)};${encodeURIComponent(lon)}`
    : encodeURIComponent(city);
  const endpoint = `https://api.waqi.info/feed/${feed}/?token=${encodeURIComponent(process.env.AQICN_API_KEY)}`;
  const result = await fetch(endpoint, { signal: AbortSignal.timeout(12000) });
  if (!result.ok) throw new Error('Air-quality provider is temporarily unavailable.');

  const payload = await result.json();
  if (payload.status !== 'ok' || !payload.data) {
    throw new Error('No air-quality station data is available for this location.');
  }

  return { status: 200, data: mapAQI(payload.data, city) };
}

async function getForecast(requestUrl) {
  const latitudeParam = requestUrl.searchParams.get('lat');
  const longitudeParam = requestUrl.searchParams.get('lon');
  let latitude = latitudeParam === null ? Number.NaN : Number(latitudeParam);
  let longitude = longitudeParam === null ? Number.NaN : Number(longitudeParam);
  let location = requestUrl.searchParams.get('city') || 'Delhi';

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    const geocodeUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
    geocodeUrl.searchParams.set('name', location);
    geocodeUrl.searchParams.set('count', '1');
    geocodeUrl.searchParams.set('language', 'en');
    geocodeUrl.searchParams.set('format', 'json');
    const geocodeResponse = await fetch(geocodeUrl, { signal: AbortSignal.timeout(10000) });
    if (!geocodeResponse.ok) throw new Error('Location lookup is temporarily unavailable.');
    const geocode = await geocodeResponse.json();
    const result = geocode.results?.[0];
    if (!result) throw new Error(`No forecast location found for "${location}".`);
    latitude = result.latitude;
    longitude = result.longitude;
    location = [result.name, result.country].filter(Boolean).join(', ');
  }

  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    throw new Error('Location coordinates are outside valid bounds.');
  }

  const forecastUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  forecastUrl.searchParams.set('latitude', String(latitude));
  forecastUrl.searchParams.set('longitude', String(longitude));
  forecastUrl.searchParams.set('hourly', 'us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone');
  forecastUrl.searchParams.set('forecast_days', '2');
  forecastUrl.searchParams.set('timezone', 'auto');
  const forecastResponse = await fetch(forecastUrl, { signal: AbortSignal.timeout(15000) });
  if (!forecastResponse.ok) throw new Error('Hourly air-quality forecast is temporarily unavailable.');
  const forecast = await forecastResponse.json();
  if (!forecast.hourly?.time?.length) throw new Error('No hourly forecast is available for this location.');

  const hourly = forecast.hourly;
  const utcOffsetSeconds = Number(forecast.utc_offset_seconds || 0);
  const providerLocalHour = new Date(Date.now() + utcOffsetSeconds * 1000).toISOString().slice(0, 13) + ':00';
  const hours = hourly.time.map((time, index) => ({
    time,
    usAqi: hourly.us_aqi?.[index] ?? null,
    pm25: hourly.pm2_5?.[index] ?? null,
    pm10: hourly.pm10?.[index] ?? null,
    nitrogenDioxide: hourly.nitrogen_dioxide?.[index] ?? null,
    ozone: hourly.ozone?.[index] ?? null,
  })).filter((hour) => hour.time >= providerLocalHour);

  return {
    location,
    latitude,
    longitude,
    timezone: forecast.timezone || 'UTC',
    utcOffsetSeconds,
    updatedAt: new Date().toISOString(),
    source: 'Open-Meteo Air Quality API (CAMS model forecast)',
    isForecast: true,
    hours,
  };
}

async function readJson(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 40000) throw new Error('Request is too large.');
  }
  return JSON.parse(body || '{}');
}

function classifyGeminiError(status, providerError = {}) {
  const message = String(providerError.message || '').toLowerCase();
  const providerStatus = String(providerError.status || '').toLowerCase();
  if (/billing|payment|paid plan|billing account/.test(message)) return 'billing';
  if (/quota|resource_exhausted|daily limit|monthly limit/.test(`${message} ${providerStatus}`)) return 'quota';
  if (status === 401 || /api key|unauthenticated|invalid credential/.test(message)) return 'authentication';
  if (status === 403) return 'access_denied';
  if (/model.*(not found|unavailable|not supported)|unknown model/.test(message)) return 'model_unavailable';
  if (status === 429) return 'rate_limited';
  if ([408, 500, 502, 503, 504].includes(status) || /high demand|temporarily unavailable|overloaded/.test(message)) {
    return 'temporary_unavailable';
  }
  return 'provider_error';
}

function friendlyGeminiError(category, providerMessage) {
  const messages = {
    billing: 'Gemini reports a billing restriction. Check the project billing settings; no billing was changed by this app.',
    quota: 'Gemini reports that the project quota is exhausted. Check the quota and reset period before retrying.',
    rate_limited: 'Gemini is rate-limiting requests. Wait briefly before trying again.',
    authentication: 'Gemini rejected the server credential. Verify GEMINI_API_KEY in the root .env file and restart the app.',
    access_denied: 'This Gemini project is not permitted to use the requested API or model.',
    model_unavailable: 'This Gemini model is unavailable to the current project. Check GEMINI_MODEL against the ListModels response.',
    temporary_unavailable: 'Gemini is temporarily unavailable or under high load. Please retry shortly.',
  };
  return messages[category] || providerMessage || 'Gemini request failed.';
}

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);

  if (request.method === 'GET' && requestUrl.pathname === '/api/status') {
    sendJson(response, 200, {
      aiAvailable: Boolean(process.env.GEMINI_API_KEY),
      aqiAvailable: Boolean(process.env.AQICN_API_KEY),
    });
    return;
  }

  if (request.method === 'GET' && requestUrl.pathname === '/api/aqi') {
    try {
      const result = await getAQI(requestUrl);
      sendJson(response, result.status, result.data);
    } catch (error) {
      sendJson(response, 502, { error: error instanceof Error ? error.message : 'Air-quality request failed.' });
    }
    return;
  }

  if (request.method === 'GET' && requestUrl.pathname === '/api/forecast') {
    try {
      sendJson(response, 200, await getForecast(requestUrl));
    } catch (error) {
      sendJson(response, 502, { error: error instanceof Error ? error.message : 'Air-quality forecast failed.' });
    }
    return;
  }

  if (request.method === 'POST' && requestUrl.pathname === '/api/ai') {
    if (!process.env.GEMINI_API_KEY) {
      sendJson(response, 503, { error: 'Gemini is not configured. Add GEMINI_API_KEY to the server .env file.' });
      return;
    }

    try {
      const { prompt } = await readJson(request);
      if (typeof prompt !== 'string' || prompt.length === 0 || prompt.length > 30000) {
        sendJson(response, 400, { error: 'A prompt between 1 and 30000 characters is required.' });
        return;
      }

      const model = (process.env.GEMINI_MODEL || 'gemini-3.8-flash').replace(/^models\//, '');
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      let result;
      let payload;
      let retries = 0;
      while (true) {
        result = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-goog-api-key': process.env.GEMINI_API_KEY,
          },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
          signal: AbortSignal.timeout(45000),
        });
        payload = await result.json();
        if (result.ok) break;

        const category = classifyGeminiError(result.status, payload.error);
        const canRetry = category === 'temporary_unavailable' && retries < 1;
        if (canRetry) {
          retries += 1;
          await new Promise((resolve) => setTimeout(resolve, 750));
          continue;
        }

        sendJson(response, result.status, {
          error: friendlyGeminiError(category, payload.error?.message),
          providerMessage: payload.error?.message || 'No provider message returned.',
          providerStatus: payload.error?.status || '',
          category,
          retryable: category === 'temporary_unavailable',
          retries,
        });
        return;
      }

      const text = payload.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || '')
        .join('')
        .trim();
      if (!text) throw new Error('Gemini returned an empty response.');
      sendJson(response, 200, { text });
    } catch (error) {
      const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
      sendJson(response, timedOut ? 504 : 502, {
        error: timedOut
          ? 'Gemini did not respond before the request timed out. The service may be busy; please retry shortly.'
          : error instanceof Error ? error.message : 'AI request failed.',
        category: timedOut ? 'temporary_unavailable' : 'provider_error',
        retryable: timedOut,
      });
    }
    return;
  }

  sendJson(response, 404, { error: 'Not found.' });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`BreatheWise API listening on http://127.0.0.1:${port}`);
});
