/**
 * useDestination — Persisted destination storage.
 *
 * Saves/loads destination from AsyncStorage.
 */

import { useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@compass/destination';

export interface Destination {
  name: string;
  latitude: number;
  longitude: number;
}

export interface UseDestinationResult {
  destination: Destination | null;
  saveDestination: (dest: Destination) => Promise<void>;
  clearDestination: () => Promise<void>;
  isLoading: boolean;
}

export function useDestination(): UseDestinationResult {
  const [destination, setDestination] = useState<Destination | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load from storage on mount
  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as Destination;
          setDestination(parsed);
        }
      } catch (e) {
        console.warn('Failed to load destination from storage:', e);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const saveDestination = useCallback(async (dest: Destination) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(dest));
      setDestination(dest);
    } catch (e) {
      console.warn('Failed to save destination:', e);
    }
  }, []);

  const clearDestination = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      setDestination(null);
    } catch (e) {
      console.warn('Failed to clear destination:', e);
    }
  }, []);

  return { destination, saveDestination, clearDestination, isLoading };
}
