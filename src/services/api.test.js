import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  WeatherApiError,
  getAirPollutionForecast,
  getCurrentWeather,
  getCurrentAirPollution,
  getForecast,
  getWeatherByCoordinates,
  reverseGeocode,
  getWeatherByCity,
  searchCities,
} from "./api";

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  };
}

describe("OpenWeather service", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_OPENWEATHER_API_KEY", "test-api-key");
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("resolves a city once and returns current conditions with its forecast", async () => {
    fetch
      .mockResolvedValueOnce(
        jsonResponse([{ name: "London", lat: 51.5, lon: -0.12 }]),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          name: "London",
          dt: 100,
          main: { temp: 12 },
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ list: [] }));

    await expect(getWeatherByCity(" London ")).resolves.toEqual({
      location: { name: "London", lat: 51.5, lon: -0.12 },
      current: { name: "London", dt: 100, main: { temp: 12 } },
      forecast: { list: [] },
    });

    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch.mock.calls[0][0]).toContain("/geo/1.0/direct?q=london");
    expect(fetch.mock.calls[1][0]).toContain("/data/2.5/weather?");
    expect(fetch.mock.calls[2][0]).toContain("/data/2.5/forecast?");
  });

  it("shares in-flight requests and caches successful weather responses", async () => {
    fetch.mockResolvedValue(
      jsonResponse({
        name: "Test city",
        dt: 100,
        main: { temp: 12 },
      }),
    );

    const coordinates = { lat: 12.345, lon: 67.89 };
    const [first, second] = await Promise.all([
      getCurrentWeather(coordinates),
      getCurrentWeather(coordinates),
    ]);

    expect(first).toEqual({ name: "Test city", dt: 100, main: { temp: 12 } });
    expect(second).toBe(first);
    await expect(getCurrentWeather(coordinates)).resolves.toBe(first);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("caches successful air-pollution responses for repeat locations", async () => {
    fetch.mockResolvedValue(jsonResponse({ list: [{ main: { aqi: 2 } }] }));
    const coordinates = { lat: 18.123, lon: 73.456 };

    const first = await getCurrentAirPollution(coordinates);
    const second = await getCurrentAirPollution(coordinates);

    expect(second).toBe(first);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("returns multiple geocoding matches for duplicate city names", async () => {
    const matches = [
      {
        name: "Springfield",
        state: "Illinois",
        country: "US",
        lat: 39.8,
        lon: -89.6,
      },
      {
        name: "Springfield",
        state: "Missouri",
        country: "US",
        lat: 37.2,
        lon: -93.3,
      },
    ];
    fetch.mockResolvedValue(jsonResponse(matches));

    await expect(searchCities("Springfield")).resolves.toEqual(matches);
    expect(fetch.mock.calls[0][0]).toContain(
      "/geo/1.0/direct?q=springfield&limit=5",
    );
  });

  it("exposes coordinate-based forecast, reverse-geocoding, and pollution requests", async () => {
    fetch
      .mockResolvedValueOnce(
        jsonResponse({
          name: "Test city",
          dt: 100,
          main: { temp: 12 },
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ list: [] }))
      .mockResolvedValueOnce(jsonResponse([{ name: "Test place" }]))
      .mockResolvedValueOnce(jsonResponse({ list: [{ dt: 100, aqi: 1 }] }))
      .mockResolvedValueOnce(jsonResponse({ list: [{ dt: 100, aqi: 2 }] }));

    await expect(
      getWeatherByCoordinates({ lat: 10, lon: 20 }),
    ).resolves.toMatchObject({
      location: { lat: 10, lon: 20 },
      current: { name: "Test city", dt: 100, main: { temp: 12 } },
      forecast: { list: [] },
    });
    await expect(reverseGeocode({ lat: 10, lon: 21 })).resolves.toEqual([
      { name: "Test place" },
    ]);
    await expect(getCurrentAirPollution({ lat: 10, lon: 22 })).resolves.toEqual(
      {
        list: [{ dt: 100, aqi: 1 }],
      },
    );
    await expect(
      getAirPollutionForecast({ lat: 10, lon: 23 }),
    ).resolves.toEqual({
      list: [{ dt: 100, aqi: 2 }],
    });

    expect(fetch).toHaveBeenCalledTimes(5);
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(
      expect.arrayContaining([
        expect.stringContaining("/geo/1.0/reverse?"),
        expect.stringContaining("/data/2.5/air_pollution?"),
        expect.stringContaining("/data/2.5/air_pollution/forecast?"),
        expect.stringContaining("/data/2.5/forecast?"),
      ]),
    );
    expect(fetch.mock.calls[0][0]).toContain("/data/2.5/weather?");
  });

  it.each([
    [401, "invalid-api-key"],
    [404, "not-found"],
    [429, "rate-limit"],
    [503, "server"],
  ])("maps HTTP %s to the %s error category", async (status, code) => {
    fetch.mockResolvedValue(jsonResponse({}, status));

    await expect(getCurrentWeather({ lat: 22, lon: 33 })).rejects.toMatchObject(
      {
        name: "WeatherApiError",
        code,
        status,
      },
    );
  });

  it("explains when the Netlify server-side API key is not configured", async () => {
    fetch.mockResolvedValue(jsonResponse({ code: "missing_api_key" }, 503));

    await expect(getCurrentWeather({ lat: 22, lon: 33 })).rejects.toMatchObject(
      {
        name: "WeatherApiError",
        code: "missing-api-key",
        status: 503,
      },
    );
  });

  it("reports network failures with a stable service error", async () => {
    fetch.mockRejectedValue(new TypeError("network failure"));

    await expect(getCurrentWeather({ lat: 44, lon: 55 })).rejects.toMatchObject(
      {
        name: "WeatherApiError",
        code: "network",
      },
    );
  });

  it("rejects empty or incomplete current-weather and forecast responses", async () => {
    fetch
      .mockResolvedValueOnce(jsonResponse({}))
      .mockResolvedValueOnce(jsonResponse({}));

    await expect(getCurrentWeather({ lat: 12, lon: 13 })).rejects.toMatchObject(
      {
        name: "WeatherApiError",
        code: "invalid-response",
      },
    );
    await expect(getForecast({ lat: 14, lon: 15 })).rejects.toMatchObject({
      name: "WeatherApiError",
      code: "invalid-response",
    });
  });

  it("times out a weather request that does not respond", async () => {
    vi.useFakeTimers();
    fetch.mockImplementation(
      (_url, { signal }) =>
        new Promise((resolve, reject) => {
          signal.addEventListener(
            "abort",
            () => {
              reject(new DOMException("Request aborted", "AbortError"));
            },
            { once: true },
          );
        }),
    );

    const request = getCurrentWeather({ lat: 32, lon: 43 });
    const timedOut = expect(request).rejects.toMatchObject({
      name: "WeatherApiError",
      code: "timeout",
    });
    await vi.advanceTimersByTimeAsync(15000);

    await timedOut;
  });

  it("reports an empty geocoding result as a city-not-found error", async () => {
    fetch.mockResolvedValue(jsonResponse([]));

    await expect(getWeatherByCity("no-such-place")).rejects.toMatchObject({
      name: "WeatherApiError",
      code: "city-not-found",
    });
  });

  it("rejects invalid coordinates before making a request", async () => {
    await expect(getCurrentWeather({ lat: 91, lon: 0 })).rejects.toMatchObject({
      name: "WeatherApiError",
      code: "invalid-coordinates",
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("requires the local Vite API key configuration", async () => {
    vi.stubEnv("VITE_OPENWEATHER_API_KEY", "");
    vi.resetModules();
    const {
      WeatherApiError: ApiErrorWithoutKey,
      getCurrentWeather: getCurrentWeatherWithoutKey,
    } = await import("./api");

    await expect(
      getCurrentWeatherWithoutKey({ lat: 1, lon: 2 }),
    ).rejects.toBeInstanceOf(ApiErrorWithoutKey);
    expect(fetch).not.toHaveBeenCalled();
  });
});
