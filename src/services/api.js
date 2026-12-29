const IS_DEVELOPMENT = import.meta.env.DEV;
const WEATHER_API_URL = IS_DEVELOPMENT
  ? import.meta.env.VITE_WEATHER_API_URL ||
    "https://api.openweathermap.org/data/2.5"
  : "/api/data/2.5";
const GEOCODING_API_URL = IS_DEVELOPMENT
  ? import.meta.env.VITE_GEOCODING_API_URL ||
    "https://api.openweathermap.org/geo/1.0"
  : "/api/geo/1.0";
const API_KEY = IS_DEVELOPMENT
  ? import.meta.env.VITE_OPENWEATHER_API_KEY
  : "";

const REQUEST_TIMEOUT_MS = 15000;
const CACHE_TTL = {
  currentWeather: 10 * 60 * 1000,
  forecast: 30 * 60 * 1000,
  geocoding: 24 * 60 * 60 * 1000,
  currentAirPollution: 10 * 60 * 1000,
  airPollutionForecast: 30 * 60 * 1000,
};

const responseCache = new Map();
const pendingRequests = new Map();

const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export class WeatherApiError extends Error {
  constructor(code, message, status = null) {
    super(message);
    this.name = "WeatherApiError";
    this.code = code;
    this.status = status;
  }
}

function buildUrl(baseUrl, path, params) {
  const query = new URLSearchParams(params);
  if (IS_DEVELOPMENT) {
    if (!API_KEY) {
      throw new WeatherApiError(
        "missing-api-key",
        "OpenWeather API key is not configured for local development.",
      );
    }
    query.set("appid", API_KEY);
  }

  return `${baseUrl}/${path}?${query.toString()}`;
}

function getHttpError(status) {
  if (status === 401 || status === 403) {
    return new WeatherApiError(
      "invalid-api-key",
      "OpenWeather rejected the API key or access to this endpoint.",
      status,
    );
  }
  if (status === 404) {
    return new WeatherApiError(
      "not-found",
      "The requested weather resource was not found.",
      status,
    );
  }
  if (status === 429) {
    return new WeatherApiError(
      "rate-limit",
      "OpenWeather request limit reached. Please try again later.",
      status,
    );
  }
  if (status >= 500) {
    return new WeatherApiError(
      "server",
      "OpenWeather is temporarily unavailable. Please try again later.",
      status,
    );
  }
  return new WeatherApiError(
    "http",
    "The weather request could not be completed.",
    status,
  );
}

function invalidResponse(message) {
  return new WeatherApiError("invalid-response", message);
}

function validateCurrentWeather(data) {
  if (
    !isRecord(data) ||
    !isRecord(data.main) ||
    !Number.isFinite(data.main.temp) ||
    !Number.isFinite(data.dt)
  ) {
    throw invalidResponse(
      "OpenWeather returned incomplete current-weather data.",
    );
  }
  return data;
}

function validateForecast(data) {
  if (!isRecord(data) || !Array.isArray(data.list)) {
    throw invalidResponse("OpenWeather returned invalid forecast data.");
  }
  return {
    ...data,
    list: data.list.filter(
      (item) => isRecord(item) && Number.isFinite(item.dt),
    ),
  };
}

function validateAirPollution(data) {
  if (!isRecord(data) || !Array.isArray(data.list)) {
    throw invalidResponse("OpenWeather returned invalid air-quality data.");
  }
  return {
    ...data,
    list: data.list.filter(
      (item) => isRecord(item) && Number.isFinite(item.dt),
    ),
  };
}

async function request(baseUrl, path, params, ttl, signal, validate) {
  const url = buildUrl(baseUrl, path, params);
  const cached = responseCache.get(url);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  if (cached) {
    responseCache.delete(url);
  }

  if (!signal && pendingRequests.has(url)) {
    return pendingRequests.get(url);
  }

  const requestController = new AbortController();
  const forwardAbort = () => requestController.abort();
  if (signal?.aborted) {
    requestController.abort();
  } else {
    signal?.addEventListener("abort", forwardAbort, { once: true });
  }

  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    requestController.abort();
  }, REQUEST_TIMEOUT_MS);

  const requestPromise = (async () => {
    try {
      let response;
      try {
        response = await fetch(url, { signal: requestController.signal });
      } catch (error) {
        if (signal?.aborted || error?.name === "AbortError") {
          if (timedOut && !signal?.aborted) {
            throw new WeatherApiError(
              "timeout",
              "OpenWeather took too long to respond. Please try again.",
            );
          }
          throw error;
        }
        throw new WeatherApiError(
          "network",
          "Unable to reach OpenWeather. Check your internet connection and try again.",
        );
      }

      if (!response.ok) {
        if (response.status === 503) {
          const errorData = await response.json().catch(() => null);
          if (errorData?.code === "missing_api_key") {
            throw new WeatherApiError(
              "missing-api-key",
              "Weather service is not configured. Set OPENWEATHER_API_KEY in Netlify environment variables.",
              response.status,
            );
          }
        }
        throw getHttpError(response.status);
      }

      let data;
      try {
        data = await response.json();
      } catch (error) {
        if (signal?.aborted || error?.name === "AbortError") {
          if (timedOut && !signal?.aborted) {
            throw new WeatherApiError(
              "timeout",
              "OpenWeather took too long to respond. Please try again.",
            );
          }
          throw error;
        }
        throw invalidResponse("OpenWeather returned an invalid response.");
      }

      const validatedData = validate ? validate(data) : data;
      responseCache.set(url, {
        data: validatedData,
        expiresAt: Date.now() + ttl,
      });
      return validatedData;
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", forwardAbort);
    }
  })();

  if (!signal) {
    pendingRequests.set(url, requestPromise);
  }

  try {
    return await requestPromise;
  } finally {
    if (pendingRequests.get(url) === requestPromise) {
      pendingRequests.delete(url);
    }
  }
}

function validateCoordinates(coordinates = {}) {
  const lat = coordinates && coordinates.lat;
  const lon = coordinates && coordinates.lon;
  const isCoordinate = (value) =>
    (typeof value === "number" && Number.isFinite(value)) ||
    (typeof value === "string" &&
      value.trim() !== "" &&
      Number.isFinite(Number(value)));
  const latitude = isCoordinate(lat) ? Number(lat) : NaN;
  const longitude = isCoordinate(lon) ? Number(lon) : NaN;
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new WeatherApiError(
      "invalid-coordinates",
      "Provide a valid latitude and longitude.",
    );
  }

  return { lat: latitude, lon: longitude };
}

function coordinateParams(coordinates) {
  return validateCoordinates(coordinates);
}

async function requestCityMatches(query, limit, signal) {
  const results = await request(
    GEOCODING_API_URL,
    "direct",
    { q: query.toLowerCase(), limit },
    CACHE_TTL.geocoding,
    signal,
  );
  if (!Array.isArray(results)) {
    throw new WeatherApiError(
      "invalid-response",
      "OpenWeather returned invalid geocoding data.",
    );
  }
  return results;
}

export async function searchCities(city, { signal } = {}) {
  const query = typeof city === "string" ? city.trim() : "";
  if (!query) {
    throw new WeatherApiError("invalid-city", "Enter a city name to search.");
  }
  return requestCityMatches(query, 5, signal);
}

export async function geocodeCity(city, { signal } = {}) {
  const query = typeof city === "string" ? city.trim() : "";
  if (!query) {
    throw new WeatherApiError("invalid-city", "Enter a city name to search.");
  }

  const results = await requestCityMatches(query, 1, signal);
  if (!results.length) {
    throw new WeatherApiError(
      "city-not-found",
      `No location was found for "${query}".`,
    );
  }
  return results[0];
}

export async function getCurrentWeather(coordinates, { signal } = {}) {
  return request(
    WEATHER_API_URL,
    "weather",
    { ...coordinateParams(coordinates), units: "metric" },
    CACHE_TTL.currentWeather,
    signal,
    validateCurrentWeather,
  );
}

export async function getForecast(coordinates, { signal } = {}) {
  return request(
    WEATHER_API_URL,
    "forecast",
    { ...coordinateParams(coordinates), units: "metric" },
    CACHE_TTL.forecast,
    signal,
    validateForecast,
  );
}

export async function reverseGeocode(coordinates, { signal } = {}) {
  return request(
    GEOCODING_API_URL,
    "reverse",
    { ...coordinateParams(coordinates), limit: 1 },
    CACHE_TTL.geocoding,
    signal,
  );
}

export async function getCurrentAirPollution(coordinates, { signal } = {}) {
  return request(
    WEATHER_API_URL,
    "air_pollution",
    coordinateParams(coordinates),
    CACHE_TTL.currentAirPollution,
    signal,
    validateAirPollution,
  );
}

export async function getAirPollutionForecast(coordinates, { signal } = {}) {
  return request(
    WEATHER_API_URL,
    "air_pollution/forecast",
    coordinateParams(coordinates),
    CACHE_TTL.airPollutionForecast,
    signal,
    validateAirPollution,
  );
}

export async function getWeatherByCity(city, options) {
  const location = await geocodeCity(city, options);
  const coordinates = { lat: location.lat, lon: location.lon };
  const [current, forecast] = await Promise.all([
    getCurrentWeather(coordinates, options),
    getForecast(coordinates, options),
  ]);
  return { location, current, forecast };
}

export async function getWeatherByCoordinates(coordinates, options) {
  const location = coordinateParams(coordinates);
  const [current, forecast] = await Promise.all([
    getCurrentWeather(location, options),
    getForecast(location, options),
  ]);
  return { location, current, forecast };
}
