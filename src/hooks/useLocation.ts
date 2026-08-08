/**
 * useLocation — GPS location hook.
 *
 * Handles permission requests, provides current coordinates,
 * and exposes accuracy information. Updates at a reasonable interval.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import * as Location from 'expo-location';

export interface LocationState {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
}

export type LocationPermissionStatus = 'undetermined' | 'granted' | 'denied';

export interface UseLocationResult {
  location: LocationState | null;
  permissionStatus: LocationPermissionStatus;
  requestPermission: () => Promise<boolean>;
  error: string | null;
}

export function useLocation(): UseLocationResult {
  const [location, setLocation] = useState<LocationState | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<LocationPermissionStatus>('undetermined');
  const [error, setError] = useState<string | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      const granted = status === 'granted';
      setPermissionStatus(granted ? 'granted' : 'denied');
      if (granted) {
        setError(null);
        startWatching();
      } else {
        setError('Location permission denied. Please enable it in Settings.');
      }
      return granted;
    } catch (e) {
      setError('Failed to request location permission.');
      setPermissionStatus('denied');
      return false;
    }
  }, []);

  const startWatching = useCallback(async () => {
    // Clean up previous watcher
    if (watchRef.current) {
      watchRef.current.remove();
      watchRef.current = null;
    }

    try {
      // Get initial position
      const initial = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLocation({
        latitude: initial.coords.latitude,
        longitude: initial.coords.longitude,
        accuracy: initial.coords.accuracy,
        timestamp: initial.timestamp,
      });

      // Watch for updates
      watchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 3000, // Update every 3 seconds
          distanceInterval: 2, // Or when moved 2 meters
        },
        (loc) => {
          setLocation({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            accuracy: loc.coords.accuracy,
            timestamp: loc.timestamp,
          });
          setError(null);
        }
      );
    } catch (e) {
      setError('Unable to get current location. Please ensure GPS is enabled.');
    }
  }, []);

  // Check existing permission on mount
  useEffect(() => {
    const checkPermission = async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'granted') {
          setPermissionStatus('granted');
          startWatching();
        } else {
          setPermissionStatus('undetermined');
        }
      } catch {
        setPermissionStatus('undetermined');
      }
    };
    checkPermission();

    return () => {
      if (watchRef.current) {
        watchRef.current.remove();
        watchRef.current = null;
      }
    };
  }, [startWatching]);

  return { location, permissionStatus, requestPermission, error };
}
