import { describe, expect, it } from 'vitest';
import {
  getGeolocationErrorMessage,
  getLocationId,
  getLocationLabel,
  getUniqueCityMatches,
  loadLocationPreferences,
  saveLocationPreference
} from './locationManagement';

const createStorage = (initial = {}) => {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  };
};

describe('location management persistence', () => {
  it('uses defaults when preferences are missing', () => {
    expect(loadLocationPreferences(createStorage())).toEqual({
      favorites: [],
      selectedLocation: null,
      unit: 'C',
      theme: 'dark',
      issues: []
    });
  });

  it('distinguishes denied, unavailable, and timed-out geolocation requests', () => {
    expect(getGeolocationErrorMessage(1)).toContain('permission was denied');
    expect(getGeolocationErrorMessage(2)).toContain('location is unavailable');
    expect(getGeolocationErrorMessage(3)).toContain('timed out');
  });

  it('deduplicates exact coordinate repeats while retaining distinct same-name matches', () => {
    const paris = {
      name: 'Paris',
      state: 'Ile-de-France',
      country: 'FR',
      lat: 48.8588897,
      lon: 2.320041
    };
    const duplicate = { ...paris };
    const otherParisMatch = { ...paris, lat: 48.8534951, lon: 2.3483915 };
    const otherParis = {
      name: 'Paris',
      state: 'Texas',
      country: 'US',
      lat: 33.6609,
      lon: -95.5555
    };

    expect(getUniqueCityMatches([paris, duplicate, otherParisMatch, otherParis])).toEqual([
      paris,
      otherParisMatch,
      otherParis
    ]);
  });

  it('loads validated preferences and deduplicates favorites by coordinates', () => {
    const location = {
      name: 'Springfield',
      state: 'Illinois',
      country: 'US',
      lat: 39.8,
      lon: -89.6
    };
    const duplicate = { ...location, name: 'Springfield City' };
    const storage = createStorage({
      'weatherearth.favorites': JSON.stringify([location, duplicate]),
      'weatherearth.selectedLocation': JSON.stringify(location),
      'weatherearth.unit': JSON.stringify('F'),
      'weatherearth.theme': JSON.stringify('dark')
    });

    expect(loadLocationPreferences(storage)).toEqual({
      favorites: [location],
      selectedLocation: location,
      unit: 'F',
      theme: 'dark',
      issues: []
    });
    expect(getLocationId(location)).toBe('39.8,-89.6');
    expect(getLocationLabel(location)).toBe('Springfield, Illinois, US');
  });

  it('falls back safely when stored JSON or values are invalid', () => {
    const storage = createStorage({
      'weatherearth.favorites': '{',
      'weatherearth.selectedLocation': JSON.stringify({
        name: 'Invalid place',
        lat: null,
        lon: 0
      }),
      'weatherearth.unit': JSON.stringify('Kelvin'),
      'weatherearth.theme': JSON.stringify('neon')
    });

    expect(loadLocationPreferences(storage)).toMatchObject({
      favorites: [],
      selectedLocation: null,
      unit: 'C',
      theme: 'dark'
    });
    expect(loadLocationPreferences(storage).issues).toHaveLength(4);
  });

  it('reports storage write failures instead of silently ignoring them', () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('storage blocked');
      }
    };

    expect(saveLocationPreference('favorites', [], storage)).toBe(
      'Favorites could not be saved in this browser.'
    );
  });
});
