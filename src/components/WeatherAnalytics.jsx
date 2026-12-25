import React, { useMemo, useState } from "react";
import ForecastChart from "./ForecastChart";
import { getForecastAnalytics } from "../services/weatherPresentation";

const card = "min-w-0 rounded-2xl border border-line bg-surface shadow-card";
const SERIES_COLORS = ["#147d78", "#538ba9", "#c67842"];
const RANGE_OPTIONS = [
  { value: 24, label: "24 hours" },
  { value: 72, label: "3 days" },
  { value: 120, label: "5 days" },
];
const CHART_OPTIONS = [
  { value: "temperature", label: "Temperature" },
  { value: "precipitation", label: "Precipitation" },
  { value: "wind", label: "Wind" },
  { value: "humidity", label: "Humidity" },
  { value: "pressure", label: "Pressure" },
];

const EmptyChart = ({ children }) => (
  <div className="grid min-h-[250px] place-items-center rounded-lg border border-dashed border-line bg-soft px-5 text-center text-sm text-muted">
    {children}
  </div>
);

const WeatherAnalytics = ({ forecast, currentTimestamp, timezone, unit }) => {
  const [selectedRange, setSelectedRange] = useState(120);
  const [selectedChart, setSelectedChart] = useState("temperature");
  const points = useMemo(
    () =>
      getForecastAnalytics(
        forecast?.list || [],
        timezone,
        currentTimestamp,
        selectedRange,
      ),
    [forecast?.list, timezone, currentTimestamp, selectedRange],
  );

  const chart = useMemo(() => {
    if (selectedChart === "temperature") {
      return {
        kind: "temperature",
        yAxisLabel: `Temperature (${unit === "F" ? "°F" : "°C"})`,
        ariaLabel: `Three-hour temperature and feels-like forecast in ${unit === "F" ? "Fahrenheit" : "Celsius"}`,
        datasets: [
          { key: "temperature", label: "Temperature", color: SERIES_COLORS[0] },
          {
            key: "feelsLike",
            label: "Feels like",
            color: SERIES_COLORS[1],
            dash: true,
          },
        ],
      };
    }
    if (selectedChart === "precipitation") {
      return {
        kind: "precipitation",
        chartType: "bar",
        yAxisLabel: "Volume (mm / 3 hours)",
        ariaLabel:
          "Three-hour rain and snow volumes and precipitation probability",
        datasets: [
          {
            key: "rainVolume",
            label: "Rain volume",
            color: SERIES_COLORS[0],
            type: "bar",
            unit: "mm",
          },
          {
            key: "snowVolume",
            label: "Snow volume",
            color: SERIES_COLORS[1],
            type: "bar",
            unit: "mm",
          },
          {
            key: "rainProbability",
            label: "Precipitation probability",
            color: SERIES_COLORS[2],
            type: "line",
            axis: "y1",
            unit: "%",
            order: 0,
          },
        ],
      };
    }
    if (selectedChart === "wind") {
      return {
        kind: "wind",
        yAxisLabel: "Wind speed (m/s)",
        ariaLabel: "Three-hour forecast wind speed and gust",
        datasets: [
          { key: "windSpeed", label: "Wind speed", color: SERIES_COLORS[2] },
          {
            key: "windGust",
            label: "Wind gust",
            color: SERIES_COLORS[1],
            dash: true,
          },
        ],
      };
    }
    if (selectedChart === "humidity") {
      return {
        kind: "humidity",
        yAxisLabel: "Humidity (%)",
        ariaLabel: "Three-hour forecast humidity percentage",
        humidityAxis: true,
        datasets: [
          {
            key: "humidity",
            label: "Humidity",
            color: SERIES_COLORS[0],
            fill: true,
          },
        ],
      };
    }
    return {
      kind: "pressure",
      yAxisLabel: "Atmospheric pressure (hPa)",
      ariaLabel: "Three-hour forecast atmospheric pressure in hectopascals",
      datasets: [
        {
          key: "pressure",
          label: "Pressure",
          color: SERIES_COLORS[1],
          fill: true,
        },
      ],
    };
  }, [selectedChart, unit]);

  const chartHasValues = points.some((point) =>
    chart.datasets.some((series) => Number.isFinite(point[series.key])),
  );

  return (
    <section
      className={`${card} col-span-full p-6 max-[720px]:p-5`}
      id="analytics"
      aria-labelledby="analytics-title"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[1.15px] text-muted">
            Forecast data
          </span>
          <h2
            id="analytics-title"
            className="mt-[5px] text-lg font-semibold tracking-[-0.35px]"
          >
            Weather analytics
          </h2>
          <p className="mb-0 mt-1 text-[11px] text-muted">
            OpenWeather forecast samples · 3-hour intervals · local time
          </p>
        </div>
        <div
          className="flex flex-wrap gap-1 rounded-lg border border-line bg-soft p-1"
          role="group"
          aria-label="Forecast time range"
        >
          {RANGE_OPTIONS.map((range) => (
            <button
              className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                selectedRange === range.value
                  ? "bg-surface text-accent-strong shadow-card"
                  : "text-muted hover:text-ink"
              }`}
              type="button"
              aria-pressed={selectedRange === range.value}
              onClick={() => setSelectedRange(range.value)}
              key={range.value}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]"
        role="group"
        aria-label="Weather analytics chart type"
      >
        {CHART_OPTIONS.map((option) => (
          <button
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedChart === option.value
                ? "border-accent bg-accent-soft text-accent-strong"
                : "border-line bg-surface text-muted hover:bg-soft"
            }`}
            type="button"
            aria-pressed={selectedChart === option.value}
            onClick={() => setSelectedChart(option.value)}
            key={option.value}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div
        className="mt-4"
        role="group"
        aria-label={`${selectedChart} forecast chart`}
        aria-live="polite"
      >
        {chartHasValues ? (
          <ForecastChart
            points={points}
            datasets={chart.datasets}
            kind={chart.kind}
            timezone={timezone}
            unit={unit}
            yAxisLabel={chart.yAxisLabel}
            ariaLabel={chart.ariaLabel}
            chartType={chart.chartType}
            humidityAxis={chart.humidityAxis}
            rangeHours={selectedRange}
          />
        ) : (
          <EmptyChart>
            {points.length
              ? `No ${selectedChart} measurements are available in these forecast intervals.`
              : "No forecast intervals are available in this time range."}
          </EmptyChart>
        )}
      </div>
      <p className="mb-0 mt-1 text-[10px] text-muted">
        Missing measurements stay blank. Only actual three-hour forecast points
        are plotted.
      </p>
    </section>
  );
};

export default WeatherAnalytics;
