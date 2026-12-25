import { describe, expect, it } from "vitest";
import {
  formatTemperature,
  getAqiCategory,
  getDailyForecast,
  getEnvironmentalInsights,
  formatLocalDateTime,
  getForecastAnalytics,
  getWeatherSummary,
} from "./weatherPresentation";

describe("weather presentation helpers", () => {
  it("formats timestamps using the forecast city timezone offset", () => {
    expect(
      formatLocalDateTime(Date.UTC(2026, 11, 20, 22) / 1000, 3.5 * 60 * 60),
    ).toContain("Dec 21");
  });

  it("transforms actual forecast intervals without inventing missing metrics", () => {
    const items = [
      {
        dt: 100,
        main: {
          temp: 12,
          feels_like: 10,
          humidity: 75,
          pressure: 1012,
        },
        pop: 0.4,
        rain: { "3h": 1.5 },
        wind: { speed: 4, deg: 225, gust: 8 },
      },
      {
        dt: 200,
        main: { temp: 11 },
        snow: { "3h": 0.25 },
        pop: 0,
      },
      { dt: 400, main: { temp: 99 } },
    ];

    expect(getForecastAnalytics(items, 3600, 100, 0.03)).toEqual([
      {
        timestamp: 200,
        localDateTime: new Date(200 * 1000).toISOString(),
        time: expect.any(String),
        temperature: 11,
        feelsLike: null,
        rainVolume: null,
        snowVolume: 0.25,
        rainProbability: 0,
        windSpeed: null,
        windDirection: null,
        windGust: null,
        humidity: null,
        pressure: null,
      },
    ]);

    expect(getForecastAnalytics(items, 3600, 99, 1)[0]).toMatchObject({
      temperature: 12,
      feelsLike: 10,
      rainVolume: 1.5,
      rainProbability: 40,
      windSpeed: 4,
      windDirection: 225,
      windGust: 8,
      humidity: 75,
      pressure: 1012,
    });
  });

  it("uses the OpenWeather AQI categories and factual environmental measurements", () => {
    expect([1, 2, 3, 4, 5].map(getAqiCategory)).toEqual([
      "Good",
      "Fair",
      "Moderate",
      "Poor",
      "Very Poor",
    ]);
    expect(getAqiCategory(0)).toBeNull();

    const current = {
      list: [
        {
          dt: 100,
          main: { aqi: 2 },
          components: { pm2_5: 12.46 },
        },
      ],
    };
    const forecast = {
      list: [
        { dt: 90, main: { aqi: 5 } },
        { dt: 200, main: { aqi: 4 } },
      ],
    };
    const insights = getEnvironmentalInsights(current, forecast);

    expect(insights).toEqual([
      "Air quality is currently Fair on the OpenWeather 1–5 scale (AQI 2 of 5).",
      "Current PM2.5 concentration is 12.5 µg/m³.",
      expect.stringContaining(
        "forecast to change from Fair (AQI 2/5) to Poor (AQI 4/5)",
      ),
    ]);
    expect(getEnvironmentalInsights({ list: [] }, forecast)).toEqual([]);
  });

  it("converts displayed temperatures without applying an offset to differences", () => {
    expect(formatTemperature(0, "F")).toBe("32°");
    expect(formatTemperature(21.6, "C")).toBe("22°");

    const current = {
      dt: 100,
      main: { temp: 10 },
      weather: [{ description: "clear sky" }],
      wind: { speed: 0 },
    };
    const forecast = {
      list: [
        {
          dt: 200,
          main: { temp: 12 },
          weather: [{ main: "Clouds" }],
        },
      ],
    };
    expect(getWeatherSummary(current, forecast, "F")[0]).toContain("4° warmer");
  });

  it("groups forecast intervals by the city local date and derives ranges from API values", () => {
    const timezone = 4 * 60 * 60;
    const today = Date.UTC(2026, 0, 1, 20) / 1000;
    const items = [
      {
        dt: today,
        main: { temp: 7, temp_min: -30, temp_max: 40 },
        pop: 0.3,
        rain: { "3h": 0.4 },
        weather: [{ icon: "01d", description: "clear sky" }],
      },
      {
        dt: today + 3 * 60 * 60,
        main: { temp: 9, temp_min: 50, temp_max: -50 },
        pop: 0.8,
        rain: { "3h": 0.8 },
        weather: [{ icon: "02d", description: "few clouds" }],
      },
      {
        dt: today + 24 * 60 * 60,
        main: { temp: 4 },
        weather: [{ icon: "03d", description: "scattered clouds" }],
      },
    ];

    const days = getDailyForecast(items, timezone, today);
    expect(days).toMatchObject([
      {
        day: "Today",
        date: "Jan 2",
        low: 7,
        high: 9,
        rainProbability: 0.8,
        intervals: items.slice(0, 2),
      },
      {
        day: "Sat",
        date: "Jan 3",
        low: 4,
        high: 4,
        rainProbability: null,
        rainAmount: null,
      },
    ]);
    expect(days[0].rainAmount).toBeCloseTo(1.2);
  });

  it("creates factual summaries for measured wind and forecast rain", () => {
    const current = {
      dt: 100,
      timezone: 0,
      main: { temp: 15 },
      wind: { speed: 11 },
      weather: [{ description: "overcast clouds" }],
    };
    const forecast = {
      list: [
        {
          dt: 200,
          main: { temp: 15 },
          weather: [{ main: "Rain" }],
        },
      ],
    };

    expect(getWeatherSummary(current, forecast, "C")).toEqual([
      "Strong winds are currently reported at 11.0 m/s.",
      expect.stringContaining("Rain is forecast around"),
    ]);
  });

  it("keeps producing a safe summary when optional condition fields are missing", () => {
    const current = {
      dt: 100,
      main: { temp: 15 },
      weather: [],
    };
    const forecast = {
      list: [{ dt: 200, main: { temp: 15 } }],
    };

    expect(getWeatherSummary(current, forecast, "C")).toEqual([
      "Current temperature is 15°.",
    ]);
  });
});
