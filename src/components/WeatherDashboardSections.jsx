import React, { useEffect, useMemo, useState } from "react";
import Icon from "./Icon";
import {
  AQI_CATEGORIES,
  formatLocalTime,
  formatTemperature,
  getAqiCategory,
  getDailyForecast,
  getEnvironmentalInsights as createEnvironmentalInsights,
  getWeatherSummary,
  getWindDirection,
} from "../services/weatherPresentation";

const card = "min-w-0 rounded-2xl border border-line bg-surface shadow-card";
const eyebrow = "text-[10px] font-bold uppercase tracking-[1.15px] text-muted";

const WeatherIcon = ({
  icon,
  description,
  className = "",
  loading = "lazy",
}) => {
  if (typeof icon !== "string" || !icon.trim()) return null;

  return (
    <img
      className={`block shrink-0 object-contain ${className || "size-[100px]"}`}
      src={`https://openweathermap.org/img/wn/${icon}@2x.png`}
      alt={`${description} weather icon`}
      width="100"
      height="100"
      loading={loading}
    />
  );
};

const CurrentWeather = ({ current, location, unit }) => {
  const condition = current.weather?.[0] || {};
  const description = condition.description || "Conditions not reported";
  const timezone = current.timezone || 0;
  const cityName = location?.name || current.name;
  const state = location?.state;
  const country = location?.country || current.sys?.country;
  const date = new Date((current.dt + timezone) * 1000).toLocaleDateString(
    "en",
    {
      weekday: "long",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    },
  );

  return (
    <section
      className={`${card} col-span-7 min-h-[350px] p-6 max-[1040px]:col-span-12 max-[720px]:p-5`}
      id="overview"
      aria-labelledby="current-title"
    >
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span className={eyebrow}>Current weather</span>
        <span className="max-w-[55%] truncate text-xs text-muted" title={date}>
          {date}
        </span>
      </div>
      <div className="flex min-h-[220px] items-center justify-between gap-4 py-[11px] pb-[15px] max-[480px]:min-h-0 max-[480px]:items-start max-[480px]:gap-2 max-[480px]:py-[25px]">
        <div className="min-w-0">
          <h2
            id="current-title"
            className="m-0 max-w-full truncate text-[clamp(22px,2.8vw,29px)] font-semibold tracking-[-0.8px]"
            title={[cityName, state, country].filter(Boolean).join(", ")}
          >
            {cityName}
            {state && (
              <span className="text-[0.72em] font-normal tracking-[-0.2px] text-muted">
                , {state}
              </span>
            )}
            {country && (
              <span className="text-[0.72em] font-normal tracking-[-0.2px] text-muted">
                , {country}
              </span>
            )}
          </h2>
          <p
            className="mt-[5px] max-w-full truncate text-sm capitalize text-muted"
            title={description}
          >
            {description}
          </p>
          <div className="-ml-1 mb-[-3px] mt-[5px] flex items-center gap-2.5 max-[480px]:gap-[3px]">
            <span className="text-[clamp(66px,8vw,90px)] font-semibold leading-[1.05] tracking-[-7px] max-[480px]:text-[65px] max-[360px]:text-[58px]">
              {formatTemperature(current.main.temp, unit)}
            </span>
            <WeatherIcon
              icon={condition.icon}
              description={description}
              className="size-[112px] max-[480px]:size-[78px] max-[360px]:size-[58px]"
              loading="eager"
            />
          </div>
          <p className="m-0 text-[13px] text-muted">
            Feels like {formatTemperature(current.main.feels_like, unit)}
          </p>
        </div>

        <div className="grid min-w-28 content-center gap-2.5 rounded-xl border border-line bg-soft px-[17px] py-4 max-[480px]:min-w-[89px] max-[480px]:gap-2 max-[480px]:px-2.5 max-[480px]:py-3 max-[360px]:min-w-[76px] max-[360px]:px-[7px]">
          <span className="text-[11px] font-semibold text-muted max-[480px]:text-[10px]">
            Today's range
          </span>
          <div className="flex items-center gap-[7px] text-[15px] font-semibold max-[480px]:gap-1.5 max-[480px]:text-[13px]">
            <Icon name="arrowUp" size={15} className="text-warm" />
            <span>{formatTemperature(current.main.temp_max, unit)}</span>
          </div>
          <div className="flex items-center gap-[7px] text-[15px] font-semibold max-[480px]:gap-1.5 max-[480px]:text-[13px]">
            <Icon name="arrowDown" size={15} className="text-cool" />
            <span>{formatTemperature(current.main.temp_min, unit)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 border-t border-line pt-[15px]">
        <div className="grid min-w-0 grid-cols-[24px_auto] items-center gap-x-2 gap-y-[3px] max-[480px]:grid-cols-[20px_auto] max-[480px]:gap-x-[5px]">
          <span className="row-span-2 text-accent">
            <Icon name="sunrise" size={18} />
          </span>
          <span className="text-[10px] text-muted">Sunrise</span>
          <strong className="text-[13px] font-semibold max-[480px]:text-[12px]">
            {formatLocalTime(current.sys?.sunrise, timezone)}
          </strong>
        </div>
        <div className="grid min-w-0 grid-cols-[24px_auto] items-center gap-x-2 gap-y-[3px] border-l border-line pl-[17px] max-[480px]:grid-cols-[20px_auto] max-[480px]:gap-x-[5px] max-[480px]:pl-2">
          <span className="row-span-2 text-accent">
            <Icon name="sunset" size={18} />
          </span>
          <span className="text-[10px] text-muted">Sunset</span>
          <strong className="text-[13px] font-semibold max-[480px]:text-[12px]">
            {formatLocalTime(current.sys?.sunset, timezone)}
          </strong>
        </div>
        <div className="grid min-w-0 grid-cols-[24px_auto] items-center gap-x-2 gap-y-[3px] border-l border-line pl-[17px] max-[480px]:grid-cols-[20px_auto] max-[480px]:gap-x-[5px] max-[480px]:pl-2">
          <span className="row-span-2 text-accent">
            <Icon name="clock" size={18} className="max-[480px]:w-4" />
          </span>
          <span className="text-[10px] text-muted">Updated</span>
          <strong className="text-[13px] font-semibold max-[480px]:text-[12px]">
            {formatLocalTime(current.dt, timezone)}
          </strong>
        </div>
      </div>
    </section>
  );
};

const MetricCard = ({ icon, label, value, detail }) => (
  <article className="grid min-h-[105px] grid-cols-[31px_1fr] content-center items-center gap-x-2 rounded-[11px] border border-line bg-soft p-[13px] max-[480px]:min-h-[95px] max-[480px]:p-[10px]">
    <span className="row-span-3 grid size-[30px] place-items-center rounded-[9px] bg-accent-soft text-accent-strong">
      <Icon name={icon} size={19} />
    </span>
    <span className="text-[11px] text-muted">{label}</span>
    <strong className="mt-[3px] overflow-hidden text-ellipsis whitespace-nowrap text-[15px] font-semibold max-[480px]:text-[13px]">
      {value ?? "Not reported"}
    </strong>
    {detail && <span className="mt-0.5 text-[10px] text-muted">{detail}</span>}
  </article>
);

const WeatherHighlights = ({ current }) => {
  const wind = Number.isFinite(current.wind?.speed)
    ? `${current.wind.speed.toFixed(1)} m/s`
    : null;
  const visibility = Number.isFinite(current.visibility)
    ? `${(current.visibility / 1000).toFixed(1)} km`
    : null;
  const pressure = Number.isFinite(current.main.pressure)
    ? `${current.main.pressure} hPa`
    : null;
  const humidity = Number.isFinite(current.main.humidity)
    ? `${current.main.humidity}%`
    : null;
  const cloudiness = Number.isFinite(current.clouds?.all)
    ? `${current.clouds.all}%`
    : null;

  return (
    <section
      className={`${card} col-span-5 p-6 max-[1040px]:col-span-12 max-[720px]:p-5`}
      id="highlights"
      aria-labelledby="highlights-title"
    >
      <div className="mb-[18px] flex items-center justify-between gap-3">
        <div>
          <span className={eyebrow}>Right now</span>
          <h2
            id="highlights-title"
            className="mt-[5px] text-lg font-semibold tracking-[-0.35px]"
          >
            Weather highlights
          </h2>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-[11px] max-[1040px]:grid-cols-3 max-[480px]:grid-cols-2">
        <MetricCard icon="droplet" label="Humidity" value={humidity} />
        <MetricCard
          icon="wind"
          label="Wind"
          value={wind}
          detail={getWindDirection(current.wind?.deg)}
        />
        <MetricCard icon="pressure" label="Pressure" value={pressure} />
        <MetricCard icon="eye" label="Visibility" value={visibility} />
        <MetricCard icon="cloud" label="Cloud cover" value={cloudiness} />
      </div>
    </section>
  );
};

const formatRainDetails = (item) => {
  const details = [];
  if (Number.isFinite(item.pop) && item.pop >= 0 && item.pop <= 1) {
    details.push(`${Math.round(item.pop * 100)}% chance`);
  }
  if (Number.isFinite(item.rain?.["3h"]) && item.rain["3h"] >= 0) {
    details.push(`${item.rain["3h"].toFixed(1)} mm`);
  }
  return details.length ? details.join(" · ") : "Not reported";
};

const ForecastMetrics = ({ item }) => (
  <dl className="grid w-full gap-1.5 border-t border-line pt-2 text-[10px]">
    <div className="flex items-start justify-between gap-1.5">
      <dt className="text-muted">Rain</dt>
      <dd className="m-0 text-right font-medium">{formatRainDetails(item)}</dd>
    </div>
    <div className="flex items-start justify-between gap-1.5">
      <dt className="text-muted">Wind</dt>
      <dd className="m-0 text-right font-medium">
        {Number.isFinite(item.wind?.speed)
          ? `${item.wind.speed.toFixed(1)} m/s`
          : "Not reported"}
      </dd>
    </div>
    <div className="flex items-start justify-between gap-1.5">
      <dt className="text-muted">Humidity</dt>
      <dd className="m-0 text-right font-medium">
        {Number.isFinite(item.main?.humidity)
          ? `${item.main.humidity}%`
          : "Not reported"}
      </dd>
    </div>
  </dl>
);

const ForecastTimeline = ({ intervals, timezone, unit }) => {
  const entries = intervals.filter((item) => Number.isFinite(item.main?.temp));
  if (!entries.length) return null;

  const width = 720;
  const height = 150;
  const sidePadding = 36;
  const temperatures = entries.map((item) => item.main.temp);
  const lowest = Math.min(...temperatures);
  const highest = Math.max(...temperatures);
  const temperatureRange = Math.max(highest - lowest, 1);
  const points = entries.map((item, index) => {
    const x =
      entries.length === 1
        ? width / 2
        : sidePadding +
          (index * (width - sidePadding * 2)) / (entries.length - 1);
    const y = height - 33 - ((item.main.temp - lowest) / temperatureRange) * 84;
    return { item, x, y };
  });
  const line = points.map(({ x, y }) => `${x},${y}`).join(" ");

  return (
    <div className="mt-5 rounded-xl border border-line bg-soft p-4 max-[480px]:p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="m-0 text-sm font-semibold">Temperature timeline</h3>
        <span className="text-[10px] text-muted">
          Forecast points · every 3 hours
        </span>
      </div>
      <div className="overflow-x-auto [scrollbar-color:var(--weather-line)_transparent] [scrollbar-width:thin]">
        <svg
          className="h-[150px] min-w-[640px] w-full overflow-visible"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Selected-day temperatures range from ${formatTemperature(lowest, unit)} to ${formatTemperature(highest, unit)}`}
        >
          <line
            x1="20"
            x2={width - 20}
            y1="117"
            y2="117"
            stroke="var(--weather-line)"
          />
          <line
            x1="20"
            x2={width - 20}
            y1="33"
            y2="33"
            stroke="var(--weather-line)"
          />
          <polyline
            points={line}
            fill="none"
            stroke="var(--weather-accent)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {points.map(({ item, x, y }) => (
            <g key={item.dt}>
              <circle cx={x} cy={y} r="5" fill="var(--weather-accent)" />
              <text
                x={x}
                y={y - 11}
                fill="var(--weather-muted)"
                fontSize="12"
                fontWeight="600"
                textAnchor="middle"
              >
                {formatTemperature(item.main.temp, unit)}
              </text>
            </g>
          ))}
        </svg>
        <div
          className="grid min-w-[640px] grid-flow-col gap-1"
          style={{
            gridTemplateColumns: `repeat(${entries.length}, minmax(0, 1fr))`,
            minWidth: `${Math.max(entries.length * 80, 640)}px`,
          }}
        >
          {entries.map((item) => (
            <div
              className="flex min-w-0 flex-col items-center gap-1 text-center"
              key={item.dt}
            >
              <WeatherIcon
                icon={item.weather?.[0]?.icon}
                description={
                  item.weather?.[0]?.description || "Conditions not reported"
                }
                className="size-8"
              />
              <time
                className="text-[10px] font-medium text-muted"
                dateTime={new Date(item.dt * 1000).toISOString()}
              >
                {formatLocalTime(item.dt, timezone)}
              </time>
              <span className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-[9px] capitalize text-muted">
                {item.weather?.[0]?.main || "Not reported"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ForecastIntervalCard = ({ item, timezone, unit }) => (
  <article className="flex min-h-[220px] min-w-[135px] flex-col items-center gap-1.5 rounded-[11px] border border-line bg-soft p-3 text-center">
    <time
      className="text-[11px] font-medium text-muted"
      dateTime={new Date(item.dt * 1000).toISOString()}
    >
      {formatLocalTime(item.dt, timezone)}
    </time>
    <WeatherIcon
      icon={item.weather?.[0]?.icon}
      description={item.weather?.[0]?.description || "Conditions not reported"}
      className="size-[48px]"
    />
    <strong className="text-[15px]">
      {formatTemperature(item.main?.temp, unit)}
    </strong>
    <span className="mb-1 max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-[10px] capitalize text-muted">
      {item.weather?.[0]?.description || "Conditions not reported"}
    </span>
    <ForecastMetrics item={item} />
  </article>
);

const HourlyForecast = ({ forecast, timezone, currentTimestamp, unit }) => {
  const intervals = (forecast?.list || [])
    .filter((item) => item.dt > currentTimestamp)
    .slice(0, 8);

  return (
    <section
      className={`${card} col-span-full p-6 max-[720px]:p-5`}
      id="hourly"
      aria-labelledby="hourly-title"
    >
      <div className="mb-[18px] flex items-center justify-between gap-3">
        <div>
          <span className={eyebrow}>Coming up</span>
          <h2
            id="hourly-title"
            className="mt-[5px] text-lg font-semibold tracking-[-0.35px]"
          >
            Upcoming forecast
          </h2>
        </div>
        <span className="text-xs text-muted">3-hour intervals</span>
      </div>
      {intervals.length ? (
        <div
          className="grid grid-flow-col auto-cols-[minmax(135px,1fr)] gap-2 overflow-x-auto px-px pb-2 [scrollbar-color:var(--weather-line)_transparent] [scrollbar-width:thin]"
          role="region"
          aria-label="Upcoming three-hour forecast intervals"
          tabIndex="0"
        >
          {intervals.map((item) => (
            <ForecastIntervalCard
              item={item}
              timezone={timezone}
              unit={unit}
              key={item.dt}
            />
          ))}
        </div>
      ) : (
        <p className="m-0 pt-[15px] text-[13px] text-muted">
          Three-hour forecast intervals are not available right now.
        </p>
      )}
    </section>
  );
};

const FiveDayForecast = ({ forecast, timezone, current, unit }) => {
  const days = useMemo(
    () => getDailyForecast(forecast?.list || [], timezone, current.dt),
    [forecast?.list, timezone, current.dt],
  );
  const [selectedDate, setSelectedDate] = useState(null);
  useEffect(() => {
    setSelectedDate((selected) =>
      days.some((day) => day.dateKey === selected)
        ? selected
        : days[0]?.dateKey || null,
    );
  }, [days]);
  const selectedDay =
    days.find((day) => day.dateKey === selectedDate) || days[0];

  return (
    <section
      className={`${card} col-span-full p-6 max-[720px]:p-5`}
      id="five-day"
      aria-labelledby="five-day-title"
    >
      <div className="mb-[18px] flex items-center justify-between gap-3">
        <div>
          <span className={eyebrow}>Plan ahead</span>
          <h2
            id="five-day-title"
            className="mt-[5px] text-lg font-semibold tracking-[-0.35px]"
          >
            5-day forecast
          </h2>
        </div>
        <span className="text-xs text-muted">Local time</span>
      </div>
      {days.length ? (
        <>
          <div className="grid grid-cols-5 gap-2 max-[1040px]:grid-cols-1">
            {days.map((day) => (
              <button
                aria-pressed={selectedDay?.dateKey === day.dateKey}
                className={`grid min-w-0 grid-cols-[minmax(48px,0.7fr)_38px_minmax(0,1fr)] items-center gap-x-2 gap-y-1 rounded-xl border p-[8px_10px] text-left transition-colors duration-150 hover:border-accent/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none max-[1040px]:grid-cols-[75px_42px_minmax(0,1fr)_auto] max-[1040px]:py-1.5 max-[480px]:grid-cols-[48px_36px_minmax(0,1fr)] max-[480px]:gap-x-1.5 max-[480px]:p-[6px_8px] ${
                  selectedDay?.dateKey === day.dateKey
                    ? "border-accent/40 bg-accent-soft"
                    : "border-line bg-surface"
                }`}
                key={day.dateKey}
                onClick={() => setSelectedDate(day.dateKey)}
                type="button"
              >
                <span className="text-[13px] font-semibold">
                  {day.day}
                  <span className="mt-0.5 block text-[11px] font-normal text-muted">
                    {day.date}
                  </span>
                </span>
                <WeatherIcon
                  icon={day.icon}
                  description={day.description}
                  className="size-[36px] max-[1040px]:size-[38px] max-[480px]:size-[34px]"
                />
                <span className="min-w-0">
                  <span className="block overflow-hidden text-ellipsis whitespace-nowrap text-[11px] capitalize text-muted">
                    {day.description}
                  </span>
                  <span className="mt-1 flex items-center gap-1.5 text-[13px] max-[480px]:text-xs">
                    <span>
                      <span className="mr-0.5 text-[10px] text-muted">H</span>
                      <strong>{formatTemperature(day.high, unit)}</strong>
                    </span>
                    <span>
                      <span className="mr-0.5 text-[10px] text-muted">L</span>
                      <span className="text-muted">
                        {formatTemperature(day.low, unit)}
                      </span>
                    </span>
                  </span>
                </span>
                {day.rainProbability !== null || day.rainAmount !== null ? (
                  <span className="col-span-full text-[11px] text-muted max-[1040px]:col-start-4 max-[1040px]:col-span-1 max-[480px]:col-span-full max-[480px]:col-start-1">
                    Rain
                    {day.rainProbability !== null &&
                      ` · ${Math.round(day.rainProbability * 100)}% chance`}
                    {day.rainAmount !== null &&
                      ` · ${day.rainAmount.toFixed(1)} mm`}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
          {selectedDay && (
            <div className="mt-5 border-t border-line pt-5" aria-live="polite">
              <div className="mb-1">
                <span className={eyebrow}>Selected day</span>
                <h3 className="mt-1 text-base font-semibold">
                  {selectedDay.day} · {selectedDay.date}
                </h3>
              </div>
              <ForecastTimeline
                intervals={selectedDay.intervals}
                timezone={timezone}
                unit={unit}
              />
              <div
                className="mt-4 grid grid-flow-col auto-cols-[minmax(150px,1fr)] gap-2 overflow-x-auto pb-2 [scrollbar-color:var(--weather-line)_transparent] [scrollbar-width:thin]"
                role="region"
                aria-label={`${selectedDay.day} three-hour forecast details`}
                tabIndex="0"
              >
                {selectedDay.intervals.map((item) => (
                  <ForecastIntervalCard
                    item={item}
                    timezone={timezone}
                    unit={unit}
                    key={item.dt}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="m-0 pt-[15px] text-[13px] text-muted">
          The five-day forecast is not available right now.
        </p>
      )}
    </section>
  );
};

const AQI_COLORS = {
  1: "var(--aqi-good)",
  2: "var(--aqi-fair)",
  3: "var(--aqi-moderate)",
  4: "var(--aqi-poor)",
  5: "var(--aqi-very-poor)",
};

const POLLUTANTS = [
  { key: "pm2_5", label: "PM2.5" },
  { key: "pm10", label: "PM10" },
  { key: "co", label: "CO" },
  { key: "no2", label: "NO2" },
  { key: "o3", label: "O3" },
  { key: "so2", label: "SO2" },
];

const AQIIndicator = ({ aqi }) => {
  const category = getAqiCategory(aqi);

  if (!category) {
    return (
      <p className="mt-4 text-xs text-muted">
        OpenWeather AQI was not reported.
      </p>
    );
  }

  return (
    <div className="mt-5">
      <div
        role="meter"
        aria-label="OpenWeather Air Quality Index"
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={aqi}
        aria-valuetext={`${category}, ${aqi} of 5 on the OpenWeather scale`}
      >
        <div className="grid grid-cols-5 gap-1.5">
          {AQI_CATEGORIES.map((step) => (
            <span
              className="h-2.5 rounded-full"
              key={step.value}
              style={{
                backgroundColor:
                  step.value === aqi
                    ? AQI_COLORS[step.value]
                    : "var(--weather-line)",
              }}
            />
          ))}
        </div>
        <div
          className="mt-1.5 grid grid-cols-5 text-center text-[10px] text-muted"
          aria-hidden="true"
        >
          {AQI_CATEGORIES.map((step) => (
            <span key={step.value}>{step.value}</span>
          ))}
        </div>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        OpenWeather's 1–5 scale; this is not a regional AQI standard.
      </p>
      <p className="mt-1 text-[10px] leading-relaxed text-muted">
        1 Good · 2 Fair · 3 Moderate · 4 Poor · 5 Very Poor
      </p>
    </div>
  );
};

const EnvironmentalInsights = ({
  current,
  forecast,
  currentStatus,
  forecastStatus,
  currentError,
  forecastError,
  timezone,
  currentTimestamp,
}) => {
  const currentEntry = current?.list?.[0];
  const aqi = currentEntry?.main?.aqi;
  const category = getAqiCategory(aqi);
  const pollutants = POLLUTANTS.filter((pollutant) =>
    Number.isFinite(currentEntry?.components?.[pollutant.key]),
  );
  const forecastEntries = (forecast?.list || [])
    .filter((item) => item.dt > currentTimestamp)
    .slice(0, 8);
  const insights = createEnvironmentalInsights(current, forecast, timezone);

  const getEndpointError = (error, endpoint) => {
    if (error?.code === "invalid-api-key") {
      return `${endpoint} is unavailable because the current OpenWeather key may not have access.`;
    }
    return `${endpoint} could not be loaded: ${error?.message || "Unexpected error."}`;
  };

  return (
    <section
      className={`${card} col-span-full p-6 max-[720px]:p-5`}
      id="environment"
      aria-labelledby="environment-title"
    >
      <div className="mb-[18px] flex items-center justify-between gap-3">
        <div>
          <span className={eyebrow}>Current conditions</span>
          <h2
            id="environment-title"
            className="mt-[5px] text-lg font-semibold tracking-[-0.35px]"
          >
            Air quality &amp; environmental insights
          </h2>
        </div>
        <span className="text-xs text-muted">OpenWeather data</span>
      </div>

      <div className="grid grid-cols-12 gap-3">
        <article className="col-span-4 rounded-xl border border-line bg-soft p-4 max-[900px]:col-span-full">
          <span className={eyebrow}>Air Quality Index</span>
          {currentStatus === "loading" && !currentEntry ? (
            <p className="mt-4 text-sm text-muted" role="status">
              Loading current air quality…
            </p>
          ) : currentError ? (
            <p className="mt-4 text-sm text-warning" role="alert">
              {getEndpointError(currentError, "Current air quality")}
            </p>
          ) : currentEntry ? (
            <>
              <div className="mt-3 flex items-baseline gap-2">
                <strong className="text-4xl font-semibold tracking-tight">
                  {Number.isInteger(aqi) && aqi >= 1 && aqi <= 5 ? aqi : "—"}
                </strong>
                <span className="text-sm font-semibold text-ink">
                  {category || "Not reported"}
                </span>
              </div>
              <AQIIndicator aqi={aqi} />
            </>
          ) : (
            <p className="mt-4 text-sm text-muted">
              No current air-quality observation was returned.
            </p>
          )}
        </article>

        <div className="col-span-8 rounded-xl border border-line bg-surface p-4 max-[900px]:col-span-full">
          <div className="mb-3">
            <h3 className="m-0 text-sm font-semibold">
              Pollutant concentrations
            </h3>
            <p className="mt-1 text-[11px] text-muted">
              Values reported in µg/m³
            </p>
          </div>
          {currentStatus === "loading" && !currentEntry ? (
            <p className="text-sm text-muted" role="status">
              Loading pollutant measurements…
            </p>
          ) : currentError ? (
            <p className="text-sm text-warning" role="alert">
              {getEndpointError(currentError, "Pollutant measurements")}
            </p>
          ) : pollutants.length ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {pollutants.map((pollutant) => (
                <article
                  className="min-w-0 rounded-lg border border-line bg-soft p-3"
                  key={pollutant.key}
                >
                  <span className="text-[11px] text-muted">
                    {pollutant.label}
                  </span>
                  <strong className="mt-1 block break-words text-base font-semibold">
                    {currentEntry.components[pollutant.key].toFixed(1)}
                    <span className="ml-1 text-[10px] font-medium text-muted">
                      µg/m³
                    </span>
                  </strong>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">
              No pollutant measurements were included in the current response.
            </p>
          )}
        </div>

        <div className="col-span-full border-t border-line pt-4">
          <h3 className="m-0 text-sm font-semibold">Environmental insights</h3>
          {currentStatus === "loading" && !currentEntry ? (
            <p className="mt-3 text-sm text-muted" role="status">
              Insights will appear when current measurements are available.
            </p>
          ) : insights.length ? (
            <ul className="mt-3 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
              {insights.map((insight) => (
                <li
                  className="flex items-start gap-2 text-[13px] leading-relaxed"
                  key={insight}
                >
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent" />
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted">
              No insights can be derived from the available air-quality
              measurements.
            </p>
          )}
        </div>

        <div className="col-span-full border-t border-line pt-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h3 className="m-0 text-sm font-semibold">
                Air quality forecast
              </h3>
              <p className="mt-1 text-[11px] text-muted">
                Available forecast intervals in local time
              </p>
            </div>
          </div>
          {forecastStatus === "loading" ? (
            <p className="text-sm text-muted" role="status">
              Loading air-quality forecast…
            </p>
          ) : forecastError ? (
            <p className="text-sm text-warning" role="alert">
              {getEndpointError(forecastError, "Air-quality forecast")}
            </p>
          ) : forecastEntries.length ? (
            <div
              className="grid grid-flow-col auto-cols-[minmax(145px,1fr)] gap-2 overflow-x-auto pb-2 [scrollbar-color:var(--weather-line)_transparent] [scrollbar-width:thin]"
              role="region"
              aria-label="Air quality forecast timeline"
              tabIndex="0"
            >
              {forecastEntries.map((item) => {
                const itemAqi = item.main?.aqi;
                const itemCategory = getAqiCategory(itemAqi);
                const concentrations = [
                  Number.isFinite(item.components?.pm2_5)
                    ? `PM2.5 ${item.components.pm2_5.toFixed(1)} µg/m³`
                    : null,
                  Number.isFinite(item.components?.pm10)
                    ? `PM10 ${item.components.pm10.toFixed(1)} µg/m³`
                    : null,
                ].filter(Boolean);

                return (
                  <article
                    className="min-w-0 rounded-xl border border-line bg-soft p-3"
                    key={item.dt}
                  >
                    <time
                      className="text-[11px] font-medium text-muted"
                      dateTime={new Date(item.dt * 1000).toISOString()}
                    >
                      {formatLocalTime(item.dt, timezone)}
                    </time>
                    <p className="mb-0 mt-2 text-sm font-semibold">
                      {itemCategory
                        ? `AQI ${itemAqi} · ${itemCategory}`
                        : "AQI not reported"}
                    </p>
                    {concentrations.length ? (
                      <p className="mb-0 mt-1 text-[10px] leading-relaxed text-muted">
                        {concentrations.join(" · ")}
                      </p>
                    ) : (
                      <p className="mb-0 mt-1 text-[10px] text-muted">
                        No pollutant concentrations reported.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted">
              No future air-quality forecast intervals were returned.
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

const WeatherSummary = ({ current, forecast, unit }) => {
  const summaries = getWeatherSummary(current, forecast, unit);

  return (
    <section
      className={`${card} col-span-full p-6 max-[720px]:p-5`}
      aria-labelledby="summary-title"
    >
      <div className="mb-[18px] flex items-center justify-between gap-3">
        <div>
          <span className={eyebrow}>At a glance</span>
          <h2
            id="summary-title"
            className="mt-[5px] text-lg font-semibold tracking-[-0.35px]"
          >
            Weather summary
          </h2>
        </div>
        <span className="grid size-[38px] place-items-center rounded-[11px] bg-accent-soft text-accent-strong">
          <Icon name="sun" size={20} />
        </span>
      </div>
      <ul className="grid list-none grid-cols-1 gap-x-[26px] gap-y-3 p-0 sm:grid-cols-2">
        {summaries.map((summary) => (
          <li
            className="flex items-start gap-2.5 text-[13px] leading-relaxed"
            key={summary}
          >
            <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent" />
            <span>{summary}</span>
          </li>
        ))}
      </ul>
      <p className="mt-[17px] text-[11px] text-muted">
        Based on current conditions and the latest forecast intervals.
      </p>
    </section>
  );
};

const WeatherSkeleton = () => (
  <div
    className="mx-auto w-full max-w-[1184px] px-7 pb-[50px] pt-[34px] max-[720px]:px-[18px] max-[720px]:pb-[38px] max-[720px]:pt-[27px]"
    role="status"
    aria-label="Loading weather dashboard"
    aria-busy="true"
  >
    <div className="mb-[23px] flex flex-col gap-[11px]">
      <span className="h-6 w-[210px] animate-pulse rounded-[10px] bg-gradient-to-r from-soft via-line to-soft motion-reduce:animate-none" />
      <span className="h-3 w-[140px] animate-pulse rounded-[10px] bg-gradient-to-r from-soft via-line to-soft motion-reduce:animate-none" />
    </div>
    <div className="grid grid-cols-12 gap-4 max-[720px]:grid-cols-1">
      <div className="col-span-7 min-h-[340px] animate-pulse rounded-2xl border border-line bg-gradient-to-r from-soft via-line to-soft max-[1040px]:col-span-12 motion-reduce:animate-none" />
      <div className="col-span-5 min-h-[340px] animate-pulse rounded-2xl border border-line bg-gradient-to-r from-soft via-line to-soft max-[1040px]:col-span-12 max-[720px]:min-h-[220px] motion-reduce:animate-none" />
      <div className="col-span-full min-h-[200px] animate-pulse rounded-2xl border border-line bg-gradient-to-r from-soft via-line to-soft motion-reduce:animate-none" />
    </div>
  </div>
);

export {
  CurrentWeather,
  WeatherHighlights,
  HourlyForecast,
  FiveDayForecast,
  WeatherSummary,
  EnvironmentalInsights,
  WeatherSkeleton,
};
