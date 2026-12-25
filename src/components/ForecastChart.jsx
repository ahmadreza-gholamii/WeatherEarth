import React, { useEffect, useMemo, useRef } from "react";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import {
  formatLocalDateTime,
  formatLocalTime,
  formatTemperature,
  getWindDirection,
} from "../services/weatherPresentation";

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
);

const formatValue = (value, kind, unit, dataset) => {
  if (!Number.isFinite(value)) return "Not reported";
  if (kind === "temperature") return formatTemperature(value, unit);
  if (kind === "precipitation") {
    return `${value.toFixed(1)} ${dataset.unit || "mm"}`;
  }
  if (kind === "humidity") return `${Math.round(value)}%`;
  if (kind === "wind") return `${value.toFixed(1)} m/s`;
  if (kind === "pressure") return `${Math.round(value)} hPa`;
  return String(value);
};

const ForecastChart = ({
  points,
  datasets,
  kind,
  timezone,
  unit,
  yAxisLabel,
  ariaLabel,
  chartType = "line",
  humidityAxis = false,
  rangeHours,
}) => {
  const canvasRef = useRef(null);
  const dataTableId = `forecast-data-${ariaLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const preparedDatasets = useMemo(
    () =>
      datasets.map((series) => ({
        type: series.type || chartType,
        label: series.label,
        data: points.map((point) => ({
          x: point.timestamp,
          y: Number.isFinite(point[series.key]) ? point[series.key] : null,
        })),
        borderColor: series.color,
        backgroundColor: series.fill ? `${series.color}28` : series.color,
        pointBackgroundColor: series.color,
        pointBorderColor: series.color,
        pointRadius: 0,
        pointHoverRadius: 5,
        borderWidth: series.type === "bar" || chartType === "bar" ? 1 : 2,
        borderDash: series.dash ? [5, 4] : [],
        tension: 0,
        fill: Boolean(series.fill),
        spanGaps: false,
        yAxisID: series.axis || "y",
        barPercentage: 0.62,
        categoryPercentage: 0.72,
        order: series.order,
      })),
    [datasets, points, chartType],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext("2d");
    if (!context) return undefined;

    const styles = getComputedStyle(document.documentElement);
    const ink = styles.getPropertyValue("--weather-ink").trim() || "#172a32";
    const muted =
      styles.getPropertyValue("--weather-muted").trim() || "#586a72";
    const line = styles.getPropertyValue("--weather-line").trim() || "#e4ebed";
    const chart = new Chart(context, {
      type: chartType,
      data: { datasets: preparedDatasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? 0
            : 240,
        },
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            display: preparedDatasets.length > 1,
            position: "bottom",
            labels: {
              color: muted,
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
            },
          },
          tooltip: {
            callbacks: {
              title: (items) =>
                items.length
                  ? `${formatLocalDateTime(items[0].parsed.x, timezone)} · local time`
                  : "",
              label: (context) => {
                if (context.parsed.y === null)
                  return `${context.dataset.label}: Not reported`;
                const series = datasets[context.datasetIndex];
                return `${series.label}: ${formatValue(context.parsed.y, kind, unit, series)}`;
              },
              afterBody: (items) => {
                if (kind !== "wind" || !items.length) return [];
                const direction = points[items[0].dataIndex]?.windDirection;
                return Number.isFinite(direction)
                  ? [
                      `Direction: ${getWindDirection(direction)} (${Math.round(direction)}°)`,
                    ]
                  : ["Direction: Not reported"];
              },
            },
          },
        },
        scales: {
          x: {
            type: "linear",
            title: {
              display: true,
              text: "Forecast time · local city time",
              color: muted,
            },
            ticks: {
              color: muted,
              maxRotation: 0,
              maxTicksLimit: 8,
              callback: (value) =>
                rangeHours > 24
                  ? formatLocalDateTime(Number(value), timezone)
                  : formatLocalTime(Number(value), timezone),
            },
            grid: { display: false },
            border: { color: line },
          },
          y: {
            min: humidityAxis ? 0 : undefined,
            max: humidityAxis ? 100 : undefined,
            title: { display: true, text: yAxisLabel, color: muted },
            ticks: {
              color: muted,
              callback: (value) =>
                kind === "temperature"
                  ? formatTemperature(Number(value), unit)
                  : `${value}${kind === "humidity" ? "%" : kind === "pressure" ? " hPa" : kind === "wind" ? " m/s" : " mm"}`,
            },
            grid: { color: line },
            border: { display: false },
          },
          ...(kind === "precipitation"
            ? {
                y1: {
                  type: "linear",
                  position: "right",
                  min: 0,
                  max: 100,
                  title: {
                    display: true,
                    text: "Probability (%)",
                    color: muted,
                  },
                  ticks: { color: muted, callback: (value) => `${value}%` },
                  grid: { drawOnChartArea: false },
                  border: { display: false },
                },
              }
            : {}),
        },
      },
    });

    return () => chart.destroy();
  }, [
    chartType,
    datasets,
    humidityAxis,
    kind,
    points,
    preparedDatasets,
    rangeHours,
    timezone,
    unit,
    yAxisLabel,
  ]);

  return (
    <div>
      <div className="h-[280px] w-full">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={ariaLabel}
          aria-describedby={dataTableId}
        />
      </div>
      <details className="mt-2 text-xs">
        <summary className="w-fit cursor-pointer rounded px-1 py-1 font-medium text-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          View chart data table
        </summary>
        <div
          className="mt-2 max-h-64 overflow-auto rounded-lg border border-line"
          id={dataTableId}
          tabIndex="0"
        >
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">{ariaLabel} data table</caption>
            <thead className="sticky top-0 bg-soft">
              <tr>
                <th className="p-2 font-semibold">Local time</th>
                {datasets.map((series) => (
                  <th className="p-2 font-semibold" key={series.key}>
                    {series.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr className="border-t border-line" key={point.timestamp}>
                  <th className="whitespace-nowrap p-2 font-medium">
                    {rangeHours > 24
                      ? formatLocalDateTime(point.timestamp, timezone)
                      : formatLocalTime(point.timestamp, timezone)}
                  </th>
                  {datasets.map((series) => (
                    <td className="whitespace-nowrap p-2" key={series.key}>
                      {formatValue(point[series.key], kind, unit, series)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};

export default ForecastChart;
