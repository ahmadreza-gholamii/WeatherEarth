# WeatherEarth

WeatherEarth is a responsive, client-rendered weather dashboard built with React
and OpenWeather. It brings current conditions, forecast details, air quality, and
weather analytics together in one frontend-only application.

**Live demo:** [weatherearth2.netlify.app](https://weatherearth2.netlify.app/)

## Screenshots

Screenshots are not included in this repository yet. Add desktop and mobile
captures here when preparing a portfolio release.

## Features

- Current conditions, feels-like temperature, daily range, sunrise, sunset, and
  weather highlights
- City search with geocoded suggestions, duplicate-name disambiguation, and
  browser geolocation after an explicit user action
- Favorite locations with current-weather previews and quick location switching
- Three-hour forecast intervals, a five-day summary, and selectable day details
- OpenWeather AQI and pollutant measurements, when the account returns them
- Interactive temperature, precipitation, wind, humidity, and pressure charts
- Celsius/Fahrenheit display, light/dark themes, and saved preferences
- Responsive layouts, keyboard-friendly controls, and reduced-motion support

## Technologies

- React 17 and JavaScript
- Vite 5
- Tailwind CSS 4
- Chart.js 4
- Vitest
- OpenWeather Current Weather, 5 Day / 3 Hour Forecast, Geocoding, Reverse
  Geocoding, and Air Pollution APIs

## Getting started

Use Node.js 18 or newer.

```sh
npm ci
```

Copy `.env.example` to `.env.local` and set the API key:

```dotenv
VITE_OPENWEATHER_API_KEY=your_openweather_api_key
```

Start the local development server:

```sh
npm run dev
```

Other useful commands:

```sh
npm test          # Run the test suite
npm run build     # Create the production bundle in dist/
npm run preview   # Preview the production build locally
```

## API key and data

Weather requests run directly from the browser; this project has no backend,
database, or proxy. Vite embeds `VITE_OPENWEATHER_API_KEY` in the public client
bundle, so the key is **not secret**. Restrict it with OpenWeather where
available, monitor its usage, and never commit a real key. Only `.env.example`
with a placeholder belongs in source control.

The API service validates responses, applies endpoint-specific in-memory cache
lifetimes, shares identical requests where possible, and times out requests that
take longer than 15 seconds. The standard forecast contains three-hour samples;
the charts do not claim minute-by-minute or exact hourly observations. Air
pollution forecast availability depends on OpenWeather account access.

## Architecture

- `src/components/MainPage.jsx` composes the dashboard, loads weather, and
  coordinates saved preferences and location changes.
- `src/components/DashboardHeader.jsx` provides city search, location access,
  units, theme, and section navigation.
- `src/components/WeatherDashboardSections.jsx` contains reusable weather,
  forecast, summary, and environmental sections.
- `src/components/WeatherAnalytics.jsx` and `ForecastChart.jsx` render the
  interactive forecast analytics.
- `src/services/api.js` owns OpenWeather requests, caching, response validation,
  timeouts, and API error mapping.
- `src/services/locationManagement.js` validates localStorage preferences and
  location data; `weatherPresentation.js` formats and derives display values.

## Deployment

The included `netlify.toml` builds with `npm run build` and publishes `dist/`.
Configure `VITE_OPENWEATHER_API_KEY` in the deployment environment before
building. The app is client-rendered, so its metadata improves link previews and
browser presentation but does not provide server-rendered SEO.
