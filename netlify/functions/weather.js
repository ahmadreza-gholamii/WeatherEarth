const endpoints = {
  "/data/2.5/weather": {
    baseUrl: "https://api.openweathermap.org/data/2.5",
    path: "weather",
    params: ["lat", "lon", "units"],
    coordinates: true,
  },
  "/data/2.5/forecast": {
    baseUrl: "https://api.openweathermap.org/data/2.5",
    path: "forecast",
    params: ["lat", "lon", "units"],
    coordinates: true,
  },
  "/data/2.5/air_pollution": {
    baseUrl: "https://api.openweathermap.org/data/2.5",
    path: "air_pollution",
    params: ["lat", "lon"],
    coordinates: true,
  },
  "/data/2.5/air_pollution/forecast": {
    baseUrl: "https://api.openweathermap.org/data/2.5",
    path: "air_pollution/forecast",
    params: ["lat", "lon"],
    coordinates: true,
  },
  "/geo/1.0/direct": {
    baseUrl: "https://api.openweathermap.org/geo/1.0",
    path: "direct",
    params: ["q", "limit"],
  },
  "/geo/1.0/reverse": {
    baseUrl: "https://api.openweathermap.org/geo/1.0",
    path: "reverse",
    params: ["lat", "lon", "limit"],
    coordinates: true,
  },
};

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  };
}

function validateParams(endpoint, query) {
  for (const name of Object.keys(query)) {
    if (!endpoint.params.includes(name)) {
      return "Unsupported query parameter.";
    }
  }

  if (endpoint.coordinates) {
    const lat = Number(query.lat);
    const lon = Number(query.lon);
    if (
      query.lat === undefined ||
      query.lon === undefined ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      return "Valid latitude and longitude are required.";
    }
  }

  if (endpoint.params.includes("units") && query.units !== "metric") {
    return "Only metric units are supported.";
  }

  if (endpoint.path === "direct") {
    if (typeof query.q !== "string" || !query.q.trim() || query.q.length > 100) {
      return "A valid city query is required.";
    }
  }

  if (query.limit !== undefined) {
    const limit = Number(query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 5) {
      return "Limit must be an integer between 1 and 5.";
    }
  }

  return null;
}

exports.handler = async (event) => {
  if (event.httpMethod !== "GET") {
    return jsonResponse(405, { code: "method_not_allowed" });
  }

  const requestUrl = new URL(event.path, "https://weather-earth.netlify.app");
  const functionPrefix = "/.netlify/functions/weather";
  const endpointPath = requestUrl.pathname.startsWith(`${functionPrefix}/`)
    ? requestUrl.pathname.slice(functionPrefix.length)
    : requestUrl.pathname.startsWith("/api/")
      ? requestUrl.pathname.slice("/api".length)
      : "";
  const endpoint = endpoints[endpointPath];

  if (!endpoint) {
    return jsonResponse(404, { code: "not_found" });
  }

  const query = event.queryStringParameters || {};
  const validationError = validateParams(endpoint, query);
  if (validationError) {
    return jsonResponse(400, {
      code: "invalid_request",
      message: validationError,
    });
  }

  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    return jsonResponse(503, {
      code: "missing_api_key",
      message: "Weather service is not configured.",
    });
  }

  const upstreamUrl = new URL(`${endpoint.baseUrl}/${endpoint.path}`);
  for (const name of endpoint.params) {
    if (query[name] !== undefined) {
      upstreamUrl.searchParams.set(name, query[name]);
    }
  }
  upstreamUrl.searchParams.set("appid", apiKey);

  try {
    const response = await fetch(upstreamUrl);
    return {
      statusCode: response.status,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type":
          response.headers.get("content-type") || "application/json",
      },
      body: await response.text(),
    };
  } catch {
    return jsonResponse(502, {
      code: "upstream_unavailable",
      message: "Weather provider could not be reached.",
    });
  }
};
