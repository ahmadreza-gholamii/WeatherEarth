import React from "react";
import { formatTemperature } from "../services/weatherPresentation";
import {
  getLocationId,
  getLocationLabel,
} from "../services/locationManagement";

const card = "min-w-0 rounded-2xl border border-line bg-surface shadow-card";

const formatWind = (wind) =>
  Number.isFinite(wind?.speed)
    ? `${wind.speed.toFixed(1)} m/s`
    : "Not reported";

const FavoritePreview = ({ preview, unit }) => {
  if (!preview || preview.status === "loading") {
    return (
      <p className="m-0 mt-3 text-xs text-muted">
        Loading current-weather preview…
      </p>
    );
  }
  if (preview.status === "error") {
    return (
      <p className="m-0 mt-3 text-xs text-warning" role="status">
        Preview unavailable:{" "}
        {preview.error?.message || "Weather data could not be loaded."}
      </p>
    );
  }

  const current = preview.data;
  return (
    <div className="mt-3">
      <div className="flex items-center gap-2">
        <strong className="text-[22px] font-semibold">
          {formatTemperature(current.main?.temp, unit)}
        </strong>
        <span className="text-xs capitalize text-muted">
          {current.weather?.[0]?.description || "Condition not reported"}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1 text-[10px] text-muted">
        <span>Feels {formatTemperature(current.main?.feels_like, unit)}</span>
        <span>
          Humidity{" "}
          {Number.isFinite(current.main?.humidity)
            ? `${current.main.humidity}%`
            : "—"}
        </span>
        <span>Wind {formatWind(current.wind)}</span>
      </div>
    </div>
  );
};

const LocationManagementPanel = ({
  favorites,
  selectedLocation,
  currentWeather,
  previews,
  unit,
  onToggleCurrentFavorite,
  onRemoveFavorite,
  onSelectFavorite,
}) => {
  const selectedId = getLocationId(selectedLocation);
  const isCurrentFavorite = favorites.some(
    (location) => getLocationId(location) === selectedId,
  );

  return (
    <section
      className={`${card} col-span-full p-6 max-[720px]:p-5`}
      id="locations"
      aria-labelledby="locations-title"
    >
      <div className="mb-[18px] flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[1.15px] text-muted">
            Your places
          </span>
          <h2
            id="locations-title"
            className="mt-[5px] text-lg font-semibold tracking-[-0.35px]"
          >
            Saved locations
          </h2>
        </div>
        <button
          className="min-h-9 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-accent-strong transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          onClick={onToggleCurrentFavorite}
          disabled={!selectedLocation || !currentWeather}
        >
          {isCurrentFavorite
            ? "Remove current from favorites"
            : "Save current location"}
        </button>
      </div>

      {favorites.length ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {favorites.map((location) => {
            const locationId = getLocationId(location);
            const isSelected = locationId === selectedId;
            return (
              <article
                className={`min-w-0 rounded-xl border p-4 transition-colors ${
                  isSelected
                    ? "border-accent/40 bg-accent-soft"
                    : "border-line bg-surface"
                }`}
                key={locationId}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3
                      className="m-0 truncate text-sm font-semibold"
                      title={getLocationLabel(location)}
                    >
                      {location.name}
                    </h3>
                    <p className="m-0 mt-0.5 truncate text-[11px] text-muted">
                      {[location.state, location.country]
                        .filter(Boolean)
                        .join(", ") || "Location"}
                    </p>
                  </div>
                  <button
                    className="shrink-0 rounded-md px-2 py-1 text-[11px] font-medium text-muted hover:bg-soft hover:text-warning focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    type="button"
                    onClick={() => onRemoveFavorite(locationId)}
                    aria-label={`Remove ${getLocationLabel(location)} from favorites`}
                  >
                    Remove
                  </button>
                </div>
                <FavoritePreview preview={previews[locationId]} unit={unit} />
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <button
                    className="rounded-md text-xs font-semibold text-accent-strong underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    type="button"
                    onClick={() => onSelectFavorite(location)}
                    aria-current={isSelected ? "location" : undefined}
                  >
                    {isSelected ? "Current location" : "View weather"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="m-0 rounded-xl border border-dashed border-line bg-soft p-4 text-sm text-muted">
          No saved locations yet. Search for a city and save it to build your
          favorites.
        </p>
      )}
    </section>
  );
};

export default LocationManagementPanel;
