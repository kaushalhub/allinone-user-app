import { useEffect, useMemo, useState } from 'react';
import * as Location from 'expo-location';

type LocationState = {
  label: string;
  fullAddress: string;
  isLoading: boolean;
  error: string | null;
};

function buildLocationLabel(place: Location.LocationGeocodedAddress): string {
  const locality = place.district || place.subregion || place.city || place.region;
  const city = place.city || place.subregion || place.region || place.country;
  if (locality && city) {
    return `${locality}, ${city}`;
  }
  return locality || city || 'Location unavailable';
}

function buildFullAddress(place: Location.LocationGeocodedAddress): string {
  const line1Parts = [place.name, place.street].filter(Boolean);
  const line2Parts = [place.district, place.city, place.region, place.postalCode].filter(Boolean);

  const line1 = line1Parts.join(', ');
  const line2 = line2Parts.join(', ');

  if (line1 && line2) {
    return `${line1}, ${line2}`;
  }
  return line1 || line2 || 'Address unavailable';
}

export function useCurrentLocation() {
  const [refreshToken, setRefreshToken] = useState(0);
  const [state, setState] = useState<LocationState>({
    label: 'Detecting location...',
    fullAddress: 'Detecting location...',
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let mounted = true;

    const fetchLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();

        if (status !== 'granted') {
          if (mounted) {
            setState({
              label: 'Location access denied',
              fullAddress: 'Enable location permission from settings',
              isLoading: false,
              error: 'permission_denied',
            });
          }
          return;
        }

        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Highest,
          mayShowUserSettingsDialog: true,
        });

        const places = await Location.reverseGeocodeAsync({
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
        });

        const topPlace = places[0];
        const label = topPlace ? buildLocationLabel(topPlace) : 'Current location';
        const fullAddress = topPlace
          ? buildFullAddress(topPlace)
          : `${current.coords.latitude.toFixed(6)}, ${current.coords.longitude.toFixed(6)}`;

        if (mounted) {
          setState({
            label,
            fullAddress,
            isLoading: false,
            error: null,
          });
        }
      } catch (error) {
        if (mounted) {
          setState({
            label: 'Location unavailable',
            fullAddress: 'Could not get precise GPS location',
            isLoading: false,
            error: error instanceof Error ? error.message : 'unknown_error',
          });
        }
      }
    };

    fetchLocation();

    return () => {
      mounted = false;
    };
  }, [refreshToken]);

  return useMemo(
    () => ({
      locationLabel: state.label,
      fullAddress: state.fullAddress,
      isLocationLoading: state.isLoading,
      locationError: state.error,
      refreshLocation: () => setRefreshToken((prev) => prev + 1),
    }),
    [state, setRefreshToken]
  );
}
