const STORAGE_KEYS = {
  favorites: "weatherearth.favorites",
  selectedLocation: "weatherearth.selectedLocation",
  unit: "weatherearth.unit",
  theme: "weatherearth.theme",
};

const isValidLocation = (location) =>
  location !== null &&
  typeof location === "object" &&
  typeof location.name === "string" &&
  location.name.trim().length > 0 &&
  Number.isFinite(location.lat) &&
  location.lat >= -90 &&
  location.lat <= 90 &&
  Number.isFinite(location.lon) &&
  location.lon >= -180 &&
  location.lon <= 180;

const normalizeLocation = (location) => ({
  name: location.name.trim(),
  state: typeof location.state === "string" ? location.state.trim() : "",
  country: typeof location.country === "string" ? location.country.trim() : "",
  lat: Number(location.lat),
  lon: Number(location.lon),
});

const getLocationId = (location) =>
  isValidLocation(location)
    ? `${Number(location.lat)},${Number(location.lon)}`
    : null;

const getCityMatchId = (location) => getLocationId(location);

const getUniqueCityMatches = (locations = []) => {
  const unique = new Map();
  locations.forEach((location) => {
    const matchId = getCityMatchId(location);
    if (matchId && !unique.has(matchId)) unique.set(matchId, location);
  });
  return Array.from(unique.values());
};

const getLocationLabel = (location) =>
  [location?.name, location?.state, location?.country]
    .filter((part) => typeof part === "string" && part.trim())
    .join(", ");

const getGeolocationErrorMessage = (code) => {
  const messages = {
    1: "Location permission was denied. You can still search for a city.",
    2: "Your location is unavailable. Check location services or search for a city.",
    3: "The location request timed out. Please try again or search for a city.",
  };
  return (
    messages[code] ||
    "Could not determine your location. Please try again or search for a city."
  );
};

const reportReadIssue = (key) => {
  const labels = {
    [STORAGE_KEYS.favorites]:
      "Saved favorites could not be read or were invalid; defaults are in use.",
    [STORAGE_KEYS.selectedLocation]:
      "The saved location could not be read or was invalid; defaults are in use.",
    [STORAGE_KEYS.unit]:
      "The saved temperature unit could not be read or was invalid; defaults are in use.",
    [STORAGE_KEYS.theme]:
      "The saved theme could not be read or was invalid; defaults are in use.",
  };
  return labels[key] || "Saved preferences could not be read.";
};

const readStoredValue = (key, isValid, fallback, storage, issues) => {
  try {
    const store = storage || globalThis.localStorage;
    const serialized = store.getItem(key);
    if (serialized === null) return fallback;

    const value = JSON.parse(serialized);
    if (!isValid(value)) {
      issues.push(reportReadIssue(key));
      return fallback;
    }
    return value;
  } catch {
    issues.push(reportReadIssue(key));
    return fallback;
  }
};

const loadLocationPreferences = (storage) => {
  const issues = [];
  const rawFavorites = readStoredValue(
    STORAGE_KEYS.favorites,
    Array.isArray,
    [],
    storage,
    issues,
  );
  const uniqueFavorites = new Map();
  let invalidFavorite = false;
  rawFavorites.forEach((location) => {
    if (!isValidLocation(location)) {
      invalidFavorite = true;
      return;
    }
    const normalized = normalizeLocation(location);
    const locationId = getLocationId(normalized);
    if (!uniqueFavorites.has(locationId))
      uniqueFavorites.set(locationId, normalized);
  });
  if (invalidFavorite) issues.push(reportReadIssue(STORAGE_KEYS.favorites));

  const selectedLocation = readStoredValue(
    STORAGE_KEYS.selectedLocation,
    (value) => value === null || isValidLocation(value),
    null,
    storage,
    issues,
  );
  const unit = readStoredValue(
    STORAGE_KEYS.unit,
    (value) => value === "C" || value === "F",
    "C",
    storage,
    issues,
  );
  const theme = readStoredValue(
    STORAGE_KEYS.theme,
    (value) => value === "light" || value === "dark",
    "dark",
    storage,
    issues,
  );

  return {
    favorites: Array.from(uniqueFavorites.values()),
    selectedLocation: selectedLocation
      ? normalizeLocation(selectedLocation)
      : null,
    unit,
    theme,
    issues: [...new Set(issues)],
  };
};

const saveLocationPreference = (key, value, storage) => {
  try {
    const store = storage || globalThis.localStorage;
    store.setItem(STORAGE_KEYS[key], JSON.stringify(value));
    return null;
  } catch {
    const labels = {
      favorites: "Favorites",
      selectedLocation: "Selected location",
      unit: "Temperature unit",
      theme: "Theme",
    };
    return `${labels[key] || "Preference"} could not be saved in this browser.`;
  }
};

export {
  getLocationId,
  getLocationLabel,
  getUniqueCityMatches,
  getGeolocationErrorMessage,
  isValidLocation,
  loadLocationPreferences,
  normalizeLocation,
  saveLocationPreference,
};
