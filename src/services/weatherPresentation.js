const formatTemperature = (value, unit) => {
  if (!Number.isFinite(value)) return "Not reported";
  const temperature = unit === "F" ? (value * 9) / 5 + 32 : value;
  return `${Math.round(temperature)}°`;
};

const formatLocalTime = (timestamp, timezoneOffset = 0) => {
  if (!Number.isFinite(timestamp)) return "Not reported";
  return new Date((timestamp + timezoneOffset) * 1000).toLocaleTimeString(
    "en",
    {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    },
  );
};

const formatLocalDateTime = (timestamp, timezoneOffset = 0) => {
  if (!Number.isFinite(timestamp)) return "Not reported";
  return new Date((timestamp + timezoneOffset) * 1000).toLocaleString("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
};

const getLocalDateKey = (timestamp, timezoneOffset = 0) =>
  new Date((timestamp + timezoneOffset) * 1000).toISOString().slice(0, 10);

const formatDay = (dateKey, todayKey) => {
  if (dateKey === todayKey) return "Today";
  return new Date(`${dateKey}T12:00:00Z`).toLocaleDateString("en", {
    weekday: "short",
    timeZone: "UTC",
  });
};

const formatDate = (dateKey) =>
  new Date(`${dateKey}T12:00:00Z`).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

const AQI_CATEGORIES = [
  { value: 1, label: "Good" },
  { value: 2, label: "Fair" },
  { value: 3, label: "Moderate" },
  { value: 4, label: "Poor" },
  { value: 5, label: "Very Poor" },
];

const getAqiCategory = (aqi) => {
  return Number.isInteger(aqi)
    ? AQI_CATEGORIES.find((category) => category.value === aqi)?.label || null
    : null;
};

const getEnvironmentalInsights = (
  currentResponse,
  forecastResponse,
  timezone = 0,
) => {
  const current = currentResponse?.list?.[0];
  if (!current) return [];

  const insights = [];
  const currentAqi = current.main?.aqi;
  const currentCategory = getAqiCategory(currentAqi);
  if (currentCategory) {
    insights.push(
      `Air quality is currently ${currentCategory} on the OpenWeather 1–5 scale (AQI ${currentAqi} of 5).`,
    );
  }

  const pm25 = current.components?.pm2_5;
  if (Number.isFinite(pm25)) {
    insights.push(`Current PM2.5 concentration is ${pm25.toFixed(1)} µg/m³.`);
  }

  const next = (forecastResponse?.list || []).find(
    (item) => item.dt > current.dt && getAqiCategory(item.main?.aqi),
  );
  if (next) {
    const nextCategory = getAqiCategory(next.main.aqi);
    const nextTime = formatLocalTime(next.dt, timezone);
    if (currentCategory && currentAqi !== next.main.aqi) {
      insights.push(
        `Air quality is forecast to change from ${currentCategory} (AQI ${currentAqi}/5) to ${nextCategory} (AQI ${next.main.aqi}/5) around ${nextTime}.`,
      );
    } else {
      insights.push(
        `The next available air-quality forecast is ${nextCategory} (AQI ${next.main.aqi}/5) around ${nextTime}.`,
      );
    }
  }

  return insights;
};

const getForecastAnalytics = (
  items = [],
  timezone = 0,
  currentTimestamp = 0,
  rangeHours = 120,
) => {
  const endTimestamp = currentTimestamp + rangeHours * 60 * 60;
  return items
    .filter(
      (item) =>
        Number.isFinite(item.dt) &&
        item.dt > currentTimestamp &&
        item.dt <= endTimestamp,
    )
    .map((item) => ({
      timestamp: item.dt,
      localDateTime: new Date(item.dt * 1000).toISOString(),
      time: formatLocalTime(item.dt, timezone),
      temperature: Number.isFinite(item.main?.temp) ? item.main.temp : null,
      feelsLike: Number.isFinite(item.main?.feels_like)
        ? item.main.feels_like
        : null,
      rainVolume: Number.isFinite(item.rain?.["3h"]) ? item.rain["3h"] : null,
      snowVolume: Number.isFinite(item.snow?.["3h"]) ? item.snow["3h"] : null,
      rainProbability:
        Number.isFinite(item.pop) && item.pop >= 0 && item.pop <= 1
          ? item.pop * 100
          : null,
      windSpeed: Number.isFinite(item.wind?.speed) ? item.wind.speed : null,
      windDirection: Number.isFinite(item.wind?.deg) ? item.wind.deg : null,
      windGust: Number.isFinite(item.wind?.gust) ? item.wind.gust : null,
      humidity: Number.isFinite(item.main?.humidity)
        ? item.main.humidity
        : null,
      pressure: Number.isFinite(item.main?.pressure)
        ? item.main.pressure
        : null,
    }));
};

const getDailyForecast = (items = [], timezoneOffset = 0, todayTimestamp) => {
  const groups = new Map();
  items
    .filter((item) => Number.isFinite(item?.dt))
    .forEach((item) => {
      const dateKey = getLocalDateKey(item.dt, timezoneOffset);
      if (!groups.has(dateKey)) groups.set(dateKey, []);
      groups.get(dateKey).push(item);
    });

  const todayKey = Number.isFinite(todayTimestamp)
    ? getLocalDateKey(todayTimestamp, timezoneOffset)
    : null;

  return Array.from(groups.entries())
    .slice(0, 5)
    .map(([dateKey, intervals]) => {
      const representative = intervals.reduce((closest, item) => {
        const localHour = new Date(
          (item.dt + timezoneOffset) * 1000,
        ).getUTCHours();
        const closestHour = new Date(
          (closest.dt + timezoneOffset) * 1000,
        ).getUTCHours();
        return Math.abs(localHour - 12) < Math.abs(closestHour - 12)
          ? item
          : closest;
      });
      const temperatures = intervals
        .map((item) => item.main?.temp)
        .filter(Number.isFinite);
      const rainProbabilities = intervals
        .map((item) => item.pop)
        .filter(
          (probability) =>
            Number.isFinite(probability) &&
            probability >= 0 &&
            probability <= 1,
        );
      const rainAmounts = intervals
        .map((item) => item.rain?.["3h"])
        .filter((amount) => Number.isFinite(amount) && amount >= 0);

      return {
        dateKey,
        date: formatDate(dateKey),
        day: formatDay(dateKey, todayKey),
        icon: representative.weather?.[0]?.icon,
        description:
          representative.weather?.[0]?.description || "Conditions not reported",
        low: temperatures.length ? Math.min(...temperatures) : null,
        high: temperatures.length ? Math.max(...temperatures) : null,
        rainProbability: rainProbabilities.length
          ? Math.max(...rainProbabilities)
          : null,
        rainAmount: rainAmounts.length
          ? rainAmounts.reduce((total, amount) => total + amount, 0)
          : null,
        intervals,
      };
    });
};

const getWeatherSummary = (current, forecast, unit) => {
  if (!current) return [];

  const timezoneOffset = current.timezone || 0;
  const upcoming = (forecast?.list || [])
    .filter((item) => Number.isFinite(item?.dt) && item.dt > current.dt)
    .slice(0, 8);
  const summaries = [];

  if (Number.isFinite(current.wind?.speed) && current.wind.speed >= 10.8) {
    summaries.push(
      `Strong winds are currently reported at ${current.wind.speed.toFixed(1)} m/s.`,
    );
  }

  const rain = upcoming.find(
    (item) =>
      (Array.isArray(item.weather) &&
        item.weather.some(
          (condition) =>
            condition &&
            ["Rain", "Drizzle", "Thunderstorm"].includes(condition.main),
        )) ||
      (Number.isFinite(item.rain?.["3h"]) && item.rain["3h"] > 0),
  );
  if (rain) {
    summaries.push(
      `Rain is forecast around ${formatLocalTime(rain.dt, timezoneOffset)}.`,
    );
  }

  if (upcoming.length) {
    const next = upcoming.find((item) => Number.isFinite(item.main?.temp));
    const difference = next ? next.main.temp - current.main.temp : Number.NaN;
    if (Number.isFinite(difference) && Math.abs(difference) >= 1) {
      const direction = difference > 0 ? "warmer" : "cooler";
      const degrees =
        unit === "F"
          ? Math.round((Math.abs(difference) * 9) / 5)
          : Math.round(Math.abs(difference));
      summaries.push(
        `The next forecast interval is ${degrees}° ${direction} than now.`,
      );
    }
  }

  if (!summaries.length) {
    const description = current.weather?.[0]?.description;
    summaries.push(
      description
        ? `Currently ${description} with a temperature of ${formatTemperature(current.main.temp, unit)}.`
        : `Current temperature is ${formatTemperature(current.main.temp, unit)}.`,
    );
  }

  return summaries.slice(0, 3);
};

const getWindDirection = (degrees) => {
  if (!Number.isFinite(degrees)) return "Direction not reported";
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return directions[Math.round((((degrees % 360) + 360) % 360) / 45) % 8];
};

export {
  AQI_CATEGORIES,
  formatTemperature,
  formatLocalTime,
  formatLocalDateTime,
  getAqiCategory,
  getEnvironmentalInsights,
  getForecastAnalytics,
  getDailyForecast,
  getWeatherSummary,
  getWindDirection,
};
