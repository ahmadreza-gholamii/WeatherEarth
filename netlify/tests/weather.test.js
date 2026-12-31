import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const { handler } = require("../functions/weather.js");

function event(
  path,
  queryStringParameters = {},
  httpMethod = "GET",
  routePrefix = "/.netlify/functions/weather",
) {
  return {
    httpMethod,
    path: `${routePrefix}${path}`,
    queryStringParameters,
  };
}

describe("Netlify weather function", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("uses the server-side key for an allowed OpenWeather request", async () => {
    vi.stubEnv("OPENWEATHER_API_KEY", "server-only-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response('{"list":[]}', {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const result = await handler(
      event("/data/2.5/weather", {
        lat: "35",
        lon: "51",
        units: "metric",
      }),
    );

    expect(result.statusCode).toBe(200);
    expect(fetch.mock.calls[0][0].searchParams.get("appid")).toBe(
      "server-only-key",
    );
    expect(result.body).toBe('{"list":[]}');
  });

  it("resolves the public API route used by Netlify rewrites", async () => {
    vi.stubEnv("OPENWEATHER_API_KEY", "server-only-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response('{"list":[]}', {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const result = await handler(
      event(
        "/data/2.5/weather",
        { lat: "35", lon: "51", units: "metric" },
        "GET",
        "/api",
      ),
    );

    expect(result.statusCode).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("returns an explicit configuration error if the server key is missing", async () => {
    vi.stubEnv("OPENWEATHER_API_KEY", "");

    await expect(
      handler(
        event("/data/2.5/weather", {
          lat: "35",
          lon: "51",
          units: "metric",
        }),
      ),
    ).resolves.toMatchObject({
      statusCode: 503,
      body: JSON.stringify({
        code: "missing_api_key",
        message: "Weather service is not configured.",
      }),
    });
  });

  it("does not proxy unknown paths or caller-provided API keys", async () => {
    vi.stubEnv("OPENWEATHER_API_KEY", "server-only-key");
    vi.stubGlobal("fetch", vi.fn());

    await expect(
      handler(event("/data/2.5/unknown", { lat: "35", lon: "51" })),
    ).resolves.toMatchObject({ statusCode: 404 });
    await expect(
      handler(
        event("/data/2.5/weather", {
          lat: "35",
          lon: "51",
          units: "metric",
          appid: "caller-key",
        }),
      ),
    ).resolves.toMatchObject({ statusCode: 400 });
    expect(fetch).not.toHaveBeenCalled();
  });
});
