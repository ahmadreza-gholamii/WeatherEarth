import React, { useCallback, useEffect, useRef, useState } from "react";
import DashboardHeader from "./DashboardHeader";
import Icon from "./Icon";
import LocationManagementPanel from "./LocationManagementPanel";
import WeatherAnalytics from "./WeatherAnalytics";
import {
  CurrentWeather,
  EnvironmentalInsights,
  FiveDayForecast,
  HourlyForecast,
  WeatherHighlights,
  WeatherSkeleton,
  WeatherSummary,
} from "./WeatherDashboardSections";
import {
  getCurrentWeather,
  getAirPollutionForecast,
  getCurrentAirPollution,
  getWeatherByCity,
  getWeatherByCoordinates,
  reverseGeocode,
} from "../services/api";
import {
  getGeolocationErrorMessage,
  getLocationId,
  loadLocationPreferences,
  normalizeLocation,
  saveLocationPreference,
} from "../services/locationManagement";

const resolveWeatherLocation = (location, current) => {
  const coordinates = location || {};
  const cityCoordinates = current.coord || {};
  return normalizeLocation({
    name: coordinates.name || current.name || "Current location",
    state: coordinates.state,
    country: coordinates.country || current.sys?.country || "",
    lat: Number.isFinite(coordinates.lat)
      ? coordinates.lat
      : cityCoordinates.lat,
    lon: Number.isFinite(coordinates.lon)
      ? coordinates.lon
      : cityCoordinates.lon,
  });
};

const MainPage = () => {
  const [initialPreferences] = useState(() => loadLocationPreferences());
  const [favorites, setFavorites] = useState(initialPreferences.favorites);
  const [selectedLocation, setSelectedLocation] = useState(
    initialPreferences.selectedLocation,
  );
  const [favoritePreviews, setFavoritePreviews] = useState({});
  const [storageNotice, setStorageNotice] = useState(
    initialPreferences.issues.join(" "),
  );
  const [locationNotice, setLocationNotice] = useState("");
  const [weather, setWeather] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [environment, setEnvironment] = useState({
    current: null,
    forecast: null,
    currentStatus: "idle",
    forecastStatus: "idle",
    currentError: null,
    forecastError: null,
  });
  const [unit, setUnit] = useState(initialPreferences.unit);
  const [theme, setTheme] = useState(initialPreferences.theme);
  const [isLocating, setIsLocating] = useState(false);
  const [isVpnNoticeOpen, setIsVpnNoticeOpen] = useState(true);
  const vpnNoticeDialog = useRef(null);
  const requestId = useRef(0);
  const controller = useRef(null);
  const lastRequest = useRef(null);
  const isMounted = useRef(true);
  const favoritePreviewRequests = useRef(new Set());
  const favoritesRef = useRef(favorites);
  favoritesRef.current = favorites;

  useEffect(() => {
    if (
      isVpnNoticeOpen &&
      vpnNoticeDialog.current &&
      !vpnNoticeDialog.current.open
    ) {
      vpnNoticeDialog.current.showModal();
    }
  }, [isVpnNoticeOpen]);

  const loadWeather = useCallback(
    async (fetchWeather, locationHint = null, locationWarning = "") => {
      controller.current?.abort();
      const activeId = ++requestId.current;
      const nextController = new AbortController();
      controller.current = nextController;
      setStatus("loading");
      setError("");
      setIsLocating(false);
      setLocationNotice("");

      try {
        const result = await fetchWeather(nextController.signal);
        if (activeId === requestId.current) {
          const resolvedLocation = resolveWeatherLocation(
            locationHint || result.location,
            result.current,
          );
          setWeather(result);
          setSelectedLocation(resolvedLocation);
          setLocationNotice(locationWarning);
          setStatus("success");
          setEnvironment({
            current: null,
            forecast: null,
            currentStatus: "loading",
            forecastStatus: "loading",
            currentError: null,
            forecastError: null,
          });

          const coordinates = {
            lat: resolvedLocation.lat,
            lon: resolvedLocation.lon,
          };
          const fetchEnvironmentalEndpoint = async (endpoint, key) => {
            try {
              const data = await endpoint(coordinates, {
                signal: nextController.signal,
              });
              if (activeId === requestId.current) {
                setEnvironment((previous) => ({
                  ...previous,
                  [key]: data,
                  [`${key}Status`]: "success",
                  [`${key}Error`]: null,
                }));
              }
            } catch (environmentError) {
              if (
                activeId === requestId.current &&
                environmentError?.name !== "AbortError"
              ) {
                setEnvironment((previous) => ({
                  ...previous,
                  [`${key}Status`]: "error",
                  [`${key}Error`]: environmentError,
                }));
              }
            }
          };

          void fetchEnvironmentalEndpoint(getCurrentAirPollution, "current");
          void fetchEnvironmentalEndpoint(getAirPollutionForecast, "forecast");
        }
      } catch (requestError) {
        if (
          activeId === requestId.current &&
          requestError?.name !== "AbortError"
        ) {
          setError(requestError.message || "Weather data could not be loaded.");
          setStatus("error");
        }
      }
    },
    [],
  );

  const loadCity = (city) => {
    const normalizedCity = typeof city === "string" ? city.trim() : "";
    if (!normalizedCity) {
      setError("Enter a city name to search.");
      if (!weather) setStatus("error");
      return;
    }

    const fetchWeather = (signal) =>
      getWeatherByCity(normalizedCity, { signal });
    lastRequest.current = { fetchWeather };
    loadWeather(fetchWeather);
  };

  const handleSearch = (city) => {
    loadCity(city);
  };

  const handleSelectLocation = (location) => {
    const normalizedLocation = normalizeLocation(location);
    const coordinates = {
      lat: normalizedLocation.lat,
      lon: normalizedLocation.lon,
    };
    const fetchWeather = (signal) =>
      getWeatherByCoordinates(coordinates, { signal });
    lastRequest.current = {
      fetchWeather,
      locationHint: normalizedLocation,
    };
    loadWeather(fetchWeather, normalizedLocation);
  };

  const handleLocation = () => {
    if (!navigator.geolocation) {
      const message = "Location access is not available in this browser.";
      if (weather) {
        setLocationNotice(message);
      } else {
        setError(message);
        setStatus("error");
      }
      return;
    }

    controller.current?.abort();
    const locationRequestId = ++requestId.current;
    setIsLocating(true);
    setStatus("loading");
    setError("");

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        if (locationRequestId !== requestId.current) return;
        const coordinates = { lat: coords.latitude, lon: coords.longitude };
        let locationHint = null;
        let locationWarning = "";
        const reverseController = new AbortController();
        controller.current = reverseController;

        try {
          const matches = await reverseGeocode(coordinates, {
            signal: reverseController.signal,
          });
          locationHint = matches[0] || null;
          if (!locationHint) {
            locationWarning =
              "Your weather loaded, but no readable place name was returned for these coordinates.";
          }
        } catch (reverseError) {
          if (reverseError?.name === "AbortError") return;
          locationWarning = `${reverseError.message || "Reverse geocoding is unavailable."} Showing the weather provider's location name instead.`;
        }

        if (locationRequestId !== requestId.current) return;
        const fetchWeather = (signal) =>
          getWeatherByCoordinates(coordinates, { signal });
        lastRequest.current = {
          fetchWeather,
          locationHint,
          locationWarning,
        };
        loadWeather(fetchWeather, locationHint, locationWarning);
      },
      (locationError) => {
        if (locationRequestId !== requestId.current) return;
        setIsLocating(false);
        const message = getGeolocationErrorMessage(locationError.code);
        if (weather) {
          setLocationNotice(message);
          setStatus("success");
        } else {
          setError(message);
          setStatus("error");
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const retryLastRequest = () => {
    if (lastRequest.current) {
      const { fetchWeather, locationHint, locationWarning } =
        lastRequest.current;
      loadWeather(fetchWeather, locationHint, locationWarning);
    }
  };

  useEffect(() => {
    isMounted.current = true;
    const initialLocation = initialPreferences.selectedLocation;
    const initialRequest = (signal) =>
      initialLocation
        ? getWeatherByCoordinates(
            { lat: initialLocation.lat, lon: initialLocation.lon },
            { signal },
          )
        : getWeatherByCity("Amol", { signal });
    lastRequest.current = {
      fetchWeather: initialRequest,
      locationHint: initialLocation,
    };
    loadWeather(initialRequest, initialLocation);

    return () => {
      isMounted.current = false;
      requestId.current += 1;
      controller.current?.abort();
    };
  }, [initialPreferences.selectedLocation, loadWeather]);

  useEffect(() => {
    const notice = saveLocationPreference("favorites", favorites);
    if (notice) setStorageNotice(notice);
  }, [favorites]);

  useEffect(() => {
    if (!selectedLocation) return;
    const notice = saveLocationPreference("selectedLocation", selectedLocation);
    if (notice) setStorageNotice(notice);
  }, [selectedLocation]);

  useEffect(() => {
    const notice = saveLocationPreference("unit", unit);
    if (notice) setStorageNotice(notice);
  }, [unit]);

  useEffect(() => {
    const notice = saveLocationPreference("theme", theme);
    if (notice) setStorageNotice(notice);
  }, [theme]);

  const current = weather?.current;
  const forecast = weather?.forecast;
  const toggleCurrentFavorite = () => {
    if (!selectedLocation || !current) return;
    const locationId = getLocationId(selectedLocation);
    if (favorites.some((location) => getLocationId(location) === locationId)) {
      setFavorites((previous) =>
        previous.filter((location) => getLocationId(location) !== locationId),
      );
      favoritePreviewRequests.current.delete(locationId);
      setFavoritePreviews((previous) => {
        const next = { ...previous };
        delete next[locationId];
        return next;
      });
      return;
    }

    setFavorites((previous) => [...previous, selectedLocation]);
    favoritePreviewRequests.current.add(locationId);
    setFavoritePreviews((previous) => ({
      ...previous,
      [locationId]: { status: "success", data: current },
    }));
  };

  const removeFavorite = (locationId) => {
    setFavorites((previous) =>
      previous.filter((location) => getLocationId(location) !== locationId),
    );
    favoritePreviewRequests.current.delete(locationId);
    setFavoritePreviews((previous) => {
      const next = { ...previous };
      delete next[locationId];
      return next;
    });
  };

  useEffect(() => {
    if (!current) return;
    const selectedId = getLocationId(selectedLocation);
    const currentFavorite = favorites.find(
      (location) => getLocationId(location) === selectedId,
    );
    if (currentFavorite) {
      favoritePreviewRequests.current.add(selectedId);
      setFavoritePreviews((previous) => ({
        ...previous,
        [selectedId]: { status: "success", data: current },
      }));
    }

    favorites.forEach((location) => {
      const locationId = getLocationId(location);
      if (
        locationId === selectedId ||
        favoritePreviewRequests.current.has(locationId)
      ) {
        return;
      }

      favoritePreviewRequests.current.add(locationId);
      setFavoritePreviews((previous) => ({
        ...previous,
        [locationId]: { status: "loading" },
      }));
      getCurrentWeather({ lat: location.lat, lon: location.lon })
        .then((data) => {
          if (
            isMounted.current &&
            favoritesRef.current.some(
              (favorite) => getLocationId(favorite) === locationId,
            )
          ) {
            setFavoritePreviews((previous) => ({
              ...previous,
              [locationId]: { status: "success", data },
            }));
          }
        })
        .catch((previewError) => {
          if (
            isMounted.current &&
            favoritesRef.current.some(
              (favorite) => getLocationId(favorite) === locationId,
            )
          ) {
            favoritePreviewRequests.current.delete(locationId);
            setFavoritePreviews((previous) => ({
              ...previous,
              [locationId]: { status: "error", error: previewError },
            }));
          }
        });
    });
  }, [current, favorites, selectedLocation]);

  const mapUrl = current?.coord
    ? `https://openweathermap.org/weathermap?basemap=map&cities=false&layer=precipitation&lat=${current.coord.lat}&lon=${current.coord.lon}&zoom=8`
    : null;

  return (
    <div
      className="min-h-screen bg-page font-sans text-ink transition-colors duration-200"
      data-theme={theme}
    >
      <dialog
        ref={vpnNoticeDialog}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-105 rounded-2xl border border-line bg-surface p-6 text-ink shadow-2xl backdrop:bg-black/50"
        aria-labelledby="vpn-notice-title"
        onClose={() => setIsVpnNoticeOpen(false)}
      >
        <h2 id="vpn-notice-title" className="m-0 text-lg font-semibold">
          WeatherEarth
        </h2>
        <p className="mb-5 mt-3 text-sm leading-relaxed text-muted">
          If weather is unavailable, please use a VPN and try again.
        </p>
        <form method="dialog" className="flex justify-end">
          <button
            className="min-h-10 rounded-lg bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            autoFocus
            onClick={() => setIsVpnNoticeOpen(false)}
          >
            Okay
          </button>
        </form>
      </dialog>
      <DashboardHeader
        selectedLocation={selectedLocation}
        onSearch={handleSearch}
        onSelectLocation={handleSelectLocation}
        onLocate={handleLocation}
        isLocating={isLocating}
        unit={unit}
        onUnitChange={setUnit}
        theme={theme}
        onThemeChange={() =>
          setTheme((value) => (value === "light" ? "dark" : "light"))
        }
      />

      <main
        id="main-content"
        className="mx-auto min-h-[calc(100vh-180px)] w-full max-w-[1184px] px-7 pb-[50px] pt-[34px] max-[720px]:min-h-[calc(100vh-210px)] max-[720px]:px-[18px] max-[720px]:pb-[38px] max-[720px]:pt-[27px]"
      >
        <div className="mb-5 flex items-end justify-between gap-[18px] max-[480px]:items-start max-[480px]:flex-col max-[480px]:gap-[7px]">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[1.15px] text-muted">
              Your weather, made clear
            </span>
            <h1 className="m-0 mt-1.25 text-[clamp(22px,3vw,27px)] font-semibold tracking-[-0.8px]">
              Weather dashboard
            </h1>
          </div>
          <div
            className="inline-flex items-center gap-2 pb-0.75 text-xs text-muted max-[480px]:text-[11px]"
            aria-live="polite"
          >
            {status === "loading" && weather && (
              <span className="size-1.75 animate-pulse rounded-full bg-[#d29a41] motion-reduce:animate-none" />
            )}
            {status === "loading"
              ? weather
                ? "Updating forecast"
                : "Loading local forecast"
              : status === "error"
                ? "Update unavailable"
                : "Live local conditions"}
          </div>
        </div>
        {(storageNotice || locationNotice) && (
          <div className="mb-4 grid gap-2">
            {storageNotice && (
              <p
                className="m-0 rounded-lg border border-warning/20 bg-warning-bg px-3 py-2 text-xs text-warning"
                role="status"
              >
                {storageNotice}
              </p>
            )}
            {locationNotice && (
              <p
                className="m-0 rounded-lg border border-warning/20 bg-warning-bg px-3 py-2 text-xs text-warning"
                role="status"
              >
                {locationNotice}
              </p>
            )}
          </div>
        )}

        {!weather && status === "loading" && <WeatherSkeleton />}

        {!weather && status === "error" && (
          <section
            className="mx-auto my-[54px] max-w-[520px] rounded-2xl border border-line bg-surface p-[34px] text-center shadow-card"
            role="alert"
          >
            <span className="mx-auto mb-[15px] grid size-12 place-items-center rounded-[14px] bg-accent-soft text-accent-strong">
              <Icon name="cloud" size={23} />
            </span>
            <h2 className="text-xl font-semibold">Weather is unavailable</h2>
            <p className="my-[9px] mb-5 text-sm leading-relaxed text-muted">
              {error}
            </p>
            <button
              className="min-h-[38px] rounded-lg bg-forest px-[15px] text-[13px] font-semibold text-white transition-colors hover:bg-forest-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              type="button"
              onClick={retryLastRequest}
            >
              Try again
            </button>
          </section>
        )}

        {weather && current && (
          <div className="grid grid-cols-12 gap-4">
            {status === "error" && (
              <div
                className="col-span-full flex items-center justify-between gap-[14px] rounded-[10px] border border-warning/20 bg-warning-bg px-[15px] py-3 text-[13px] text-warning max-[480px]:items-start max-[480px]:text-xs"
                role="alert"
              >
                <span>{error}</span>
                <button
                  className="rounded-md border border-current bg-transparent px-[9px] py-[5px] text-xs font-semibold"
                  type="button"
                  onClick={retryLastRequest}
                >
                  Retry
                </button>
              </div>
            )}
            <CurrentWeather
              current={current}
              location={selectedLocation}
              unit={unit}
            />
            <WeatherHighlights current={current} />
            <WeatherSummary current={current} forecast={forecast} unit={unit} />
            <HourlyForecast
              forecast={forecast}
              timezone={current.timezone || 0}
              currentTimestamp={current.dt}
              unit={unit}
            />
            <FiveDayForecast
              forecast={forecast}
              timezone={current.timezone || 0}
              current={current}
              unit={unit}
            />
            <LocationManagementPanel
              favorites={favorites}
              selectedLocation={selectedLocation}
              currentWeather={current}
              previews={favoritePreviews}
              unit={unit}
              onToggleCurrentFavorite={toggleCurrentFavorite}
              onRemoveFavorite={removeFavorite}
              onSelectFavorite={handleSelectLocation}
            />
            <WeatherAnalytics
              forecast={forecast}
              currentTimestamp={current.dt}
              timezone={current.timezone || 0}
              unit={unit}
            />
            <EnvironmentalInsights
              current={environment.current}
              forecast={environment.forecast}
              currentStatus={environment.currentStatus}
              forecastStatus={environment.forecastStatus}
              currentError={environment.currentError}
              forecastError={environment.forecastError}
              timezone={current.timezone || 0}
              currentTimestamp={current.dt}
            />
            {mapUrl && (
              <a
                className="col-span-full inline-flex items-center gap-2 justify-self-start text-[13px] font-semibold text-accent-strong underline-offset-[3px] hover:underline"
                href={mapUrl}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="location" size={17} />
                View precipitation map
                <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        )}
      </main>

      <footer className="flex min-h-[62px] items-center justify-between gap-[15px] border-t border-line px-[max(28px,calc((100%_-_1128px)/2))] py-3 text-[11px] text-muted max-[720px]:px-[18px] max-[480px]:flex-col max-[480px]:items-start max-[480px]:justify-center max-[480px]:gap-[5px]">
        <span className="max-w-full shrink-0 truncate font-bold text-ink">
          WeatherEarth
        </span>
        <span className="max-w-full truncate" title="Made with ❤️ by AhmaDev">
          Made with ❤️ by AhmaDev
        </span>
      </footer>
    </div>
  );
};

export default MainPage;
