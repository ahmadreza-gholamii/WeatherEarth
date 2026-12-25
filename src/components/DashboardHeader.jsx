import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { searchCities } from '../services/api';
import {
  getLocationId,
  getLocationLabel,
  getUniqueCityMatches
} from '../services/locationManagement';

const DashboardHeader = ({
  selectedLocation,
  onSearch,
  onSelectLocation,
  onLocate,
  isLocating,
  unit,
  onUnitChange,
  theme,
  onThemeChange
}) => {
  const [searchText, setSearchText] = useState('');
  const [searchMatches, setSearchMatches] = useState([]);
  const [searchStatus, setSearchStatus] = useState('idle');
  const [searchError, setSearchError] = useState('');
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const searchTimer = useRef(null);
  const searchController = useRef(null);
  const searchRequestId = useRef(0);

  useEffect(() => {
    searchRequestId.current += 1;
    searchController.current?.abort();
    clearTimeout(searchTimer.current);
    setSearchText('');
    setSearchMatches([]);
    setSearchStatus('idle');
    setSearchError('');
    setActiveSuggestion(-1);
  }, [selectedLocation]);

  useEffect(() => () => {
    searchRequestId.current += 1;
    searchController.current?.abort();
    clearTimeout(searchTimer.current);
  }, []);

  const handleSearchInput = (event) => {
    const value = event.target.value;
    const requestId = ++searchRequestId.current;
    searchController.current?.abort();
    clearTimeout(searchTimer.current);
    setSearchText(value);
    setSearchMatches([]);
    setSearchError('');
    setActiveSuggestion(-1);

    if (value.trim().length < 2) {
      setSearchStatus('idle');
      return;
    }

    const controller = new AbortController();
    searchController.current = controller;
    searchTimer.current = setTimeout(async () => {
      setSearchStatus('loading');
      try {
        const matches = await searchCities(value, { signal: controller.signal });
        if (requestId === searchRequestId.current) {
          setSearchMatches(getUniqueCityMatches(matches));
          setSearchStatus('success');
        }
      } catch (requestError) {
        if (
          requestId === searchRequestId.current &&
          requestError?.name !== 'AbortError'
        ) {
          setSearchError(requestError.message || 'City search is unavailable.');
          setSearchStatus('error');
        }
      }
    }, 250);
    setSearchStatus('waiting');
  };

  const selectSuggestion = (location) => {
    searchRequestId.current += 1;
    searchController.current?.abort();
    clearTimeout(searchTimer.current);
    setSearchText(getLocationLabel(location));
    setSearchMatches([]);
    setSearchStatus('idle');
    setSearchError('');
    setActiveSuggestion(-1);
    onSelectLocation(location);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (searchMatches.length) {
      selectSuggestion(
        searchMatches[activeSuggestion] || searchMatches[0]
      );
      return;
    }
    if (searchStatus === 'success') return;

    searchRequestId.current += 1;
    searchController.current?.abort();
    clearTimeout(searchTimer.current);
    setSearchMatches([]);
    setSearchStatus('idle');
    setSearchError('');
    onSearch(searchText);
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === 'ArrowDown' && searchMatches.length) {
      event.preventDefault();
      setActiveSuggestion((active) => (active + 1) % searchMatches.length);
    } else if (event.key === 'ArrowUp' && searchMatches.length) {
      event.preventDefault();
      setActiveSuggestion((active) =>
        active <= 0 ? searchMatches.length - 1 : active - 1
      );
    } else if (
      event.key === 'Enter' &&
      searchMatches.length &&
      activeSuggestion >= 0
    ) {
      event.preventDefault();
      selectSuggestion(searchMatches[activeSuggestion]);
    } else if (event.key === 'Escape') {
      searchRequestId.current += 1;
      searchController.current?.abort();
      clearTimeout(searchTimer.current);
      setSearchMatches([]);
      setSearchStatus('idle');
    }
  };

  const showSearchPanel =
    searchStatus === 'waiting' ||
    searchStatus === 'loading' ||
    searchStatus === 'error' ||
    searchMatches.length > 0 ||
    (searchStatus === 'success' && searchMatches.length === 0);
  const suggestionLabelCounts = searchMatches.reduce((counts, location) => {
    const label = getLocationLabel(location).toLowerCase();
    counts[label] = (counts[label] || 0) + 1;
    return counts;
  }, {});

  return (
  <header className="border-b border-line bg-surface">
    <a
      className="absolute left-3 top-3 z-50 -translate-y-[calc(100%+1rem)] rounded-md bg-forest px-3 py-2 text-sm font-semibold text-white transition-transform focus-visible:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
      href="#main-content"
    >
      Skip to main content
    </a>
    <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[auto_minmax(240px,1fr)_auto] items-center gap-x-9 px-7 pt-4 max-[1040px]:gap-x-[18px] max-[720px]:grid-cols-[minmax(0,1fr)_auto] max-[720px]:gap-x-2.5 max-[720px]:gap-y-[13px] max-[720px]:px-[18px] max-[720px]:pt-[13px]">
      <a className="inline-flex items-center gap-2.5 whitespace-nowrap text-ink no-underline" href="#overview" aria-label="WeatherEarth home">
        <span className="grid size-[38px] place-items-center rounded-xl bg-accent-soft text-accent-strong max-[480px]:size-[35px]">
          <Icon name="cloudSun" size={23} />
        </span>
        <span className="text-[19px] font-bold tracking-[-0.7px] max-[480px]:text-[17px]">
          Weather<span className="text-accent-strong">Earth</span>
        </span>
      </a>

      <div className="relative col-start-2 row-start-1 min-w-0 max-[720px]:col-span-2 max-[720px]:col-start-1 max-[720px]:row-start-2">
        <form
          className="flex h-11 min-w-0 items-center gap-2.5 rounded-[11px] border border-line bg-soft py-1 pl-[13px] pr-[5px] text-muted focus-within:border-accent max-[480px]:h-[42px]"
          role="search"
          onSubmit={handleSearchSubmit}
        >
          <Icon name="search" size={19} />
          <input
            role="combobox"
            aria-label="Search a city"
            aria-autocomplete="list"
            aria-controls="city-suggestions"
            aria-expanded={showSearchPanel}
            aria-activedescendant={
              activeSuggestion >= 0 ? `city-suggestion-${activeSuggestion}` : undefined
            }
            autoComplete="off"
            type="search"
            value={searchText}
            onChange={handleSearchInput}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search a city..."
            className="w-full min-w-0 bg-transparent p-0 text-ink placeholder:text-muted focus-visible:outline-none"
          />
          <button
            className="min-h-[34px] rounded-lg bg-forest px-[15px] text-[13px] font-semibold text-white transition-colors hover:bg-forest-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-[480px]:px-[11px]"
            type="submit"
          >
            Search
          </button>
        </form>
        {showSearchPanel && (
          <div
            className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-[290px] overflow-y-auto rounded-xl border border-line bg-surface p-2 shadow-card"
            id="city-suggestions"
          >
            {searchStatus === 'waiting' || searchStatus === 'loading' ? (
              <p className="m-0 px-3 py-2 text-sm text-muted" role="status">
                Searching matching cities…
              </p>
            ) : searchStatus === 'error' ? (
              <p className="m-0 px-3 py-2 text-sm text-warning" role="alert">
                {searchError}
              </p>
            ) : searchMatches.length ? (
              <ul className="m-0 list-none p-0" role="listbox">
                {searchMatches.map((location, index) => {
                  const label = getLocationLabel(location);
                  const details = [location.state, location.country].filter(Boolean);
                  if (suggestionLabelCounts[label.toLowerCase()] > 1) {
                    details.push(`${location.lat.toFixed(4)}°, ${location.lon.toFixed(4)}°`);
                  }
                  return (
                    <li
                      className={`cursor-pointer rounded-lg px-3 py-2.5 transition-colors ${
                        activeSuggestion === index ? 'bg-accent-soft' : 'hover:bg-soft'
                      }`}
                      id={`city-suggestion-${index}`}
                      key={getLocationId(location)}
                      role="option"
                      aria-selected={activeSuggestion === index}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => selectSuggestion(location)}
                    >
                      <span className="block text-sm font-semibold text-ink">{location.name}</span>
                      {details.length > 0 && (
                        <span className="mt-0.5 block text-xs text-muted">
                          {details.join(', ')}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="m-0 px-3 py-2 text-sm text-muted" role="status">
                No matching cities found.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="col-start-3 row-start-1 flex items-center gap-2.5 max-[720px]:col-start-2 max-[720px]:row-start-1 max-[720px]:gap-1.5">
        <button
          className="inline-flex min-h-10 items-center justify-center gap-[7px] rounded-[9px] border border-line bg-transparent px-2.5 text-[13px] font-semibold text-ink hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-[0.65] max-[720px]:size-10 max-[720px]:p-0"
          type="button"
          onClick={onLocate}
          disabled={isLocating}
          aria-label="Use my current location"
        >
          <Icon name="location" size={17} />
          <span className="max-[720px]:hidden">{isLocating ? 'Locating' : 'My location'}</span>
        </button>
        <div className="flex items-center rounded-[9px] border border-line bg-soft p-[3px]" role="group" aria-label="Temperature units">
          <button
            className={`h-[30px] w-[34px] rounded-md text-xs font-semibold transition-colors max-[480px]:w-[30px] ${
              unit === 'C'
                ? 'bg-surface text-accent-strong shadow-[0_1px_3px_rgb(21_44_49_/_12%)]'
                : 'text-muted hover:text-ink'
            }`}
            type="button"
            aria-pressed={unit === 'C'}
            onClick={() => onUnitChange('C')}
          >
            °C
          </button>
          <button
            className={`h-[30px] w-[34px] rounded-md text-xs font-semibold transition-colors max-[480px]:w-[30px] ${
              unit === 'F'
                ? 'bg-surface text-accent-strong shadow-[0_1px_3px_rgb(21_44_49_/_12%)]'
                : 'text-muted hover:text-ink'
            }`}
            type="button"
            aria-pressed={unit === 'F'}
            onClick={() => onUnitChange('F')}
          >
            °F
          </button>
        </div>
        <button
          className="grid size-10 place-items-center rounded-[9px] border border-line bg-transparent text-muted hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-[480px]:size-[38px]"
          type="button"
          onClick={onThemeChange}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        >
          <Icon name={theme === 'light' ? 'moon' : 'sun'} size={18} />
        </button>
      </div>

      <nav
        className="col-span-3 row-start-2 mt-[13px] flex min-h-12 items-center gap-7 border-t border-line max-[720px]:col-span-2 max-[720px]:row-start-3 max-[720px]:mt-0 max-[720px]:gap-[21px] max-[720px]:overflow-x-auto max-[720px]:[scrollbar-width:none] max-[720px]:[&::-webkit-scrollbar]:hidden"
        aria-label="Dashboard sections"
      >
        <a className="inline-flex h-12 shrink-0 items-center border-b-2 border-transparent text-[13px] font-medium text-muted no-underline transition-colors hover:border-accent hover:text-accent-strong max-[720px]:text-xs" href="#overview">Overview</a>
        <a className="inline-flex h-12 shrink-0 items-center border-b-2 border-transparent text-[13px] font-medium text-muted no-underline transition-colors hover:border-accent hover:text-accent-strong max-[720px]:text-xs" href="#hourly">3-hour forecast</a>
        <a className="inline-flex h-12 shrink-0 items-center border-b-2 border-transparent text-[13px] font-medium text-muted no-underline transition-colors hover:border-accent hover:text-accent-strong max-[720px]:text-xs" href="#five-day">5-day forecast</a>
        <a className="inline-flex h-12 shrink-0 items-center border-b-2 border-transparent text-[13px] font-medium text-muted no-underline transition-colors hover:border-accent hover:text-accent-strong max-[720px]:text-xs" href="#analytics">Analytics</a>
        <a className="inline-flex h-12 shrink-0 items-center border-b-2 border-transparent text-[13px] font-medium text-muted no-underline transition-colors hover:border-accent hover:text-accent-strong max-[720px]:text-xs" href="#highlights">Highlights</a>
        <a className="inline-flex h-12 shrink-0 items-center border-b-2 border-transparent text-[13px] font-medium text-muted no-underline transition-colors hover:border-accent hover:text-accent-strong max-[720px]:text-xs" href="#locations">Saved locations</a>
        <a className="inline-flex h-12 shrink-0 items-center border-b-2 border-transparent text-[13px] font-medium text-muted no-underline transition-colors hover:border-accent hover:text-accent-strong max-[720px]:text-xs" href="#environment">Air quality</a>
      </nav>
    </div>
  </header>
  );
};

export default DashboardHeader;
