/**
 * useCompassHeading — Tilt-compensated heading from Magnetometer + Accelerometer.
 *
 * Uses expo-sensors Magnetometer and Accelerometer for tilt compensation.
 * Applies low-pass filtering for stability while maintaining responsiveness.
 * Handles 0°/360° boundary correctly via angular interpolation.
 *
 * Returns a Reanimated SharedValue for the heading so compass rotation
 * happens on the UI thread without React re-renders.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { Magnetometer, Accelerometer } from 'expo-sensors';
import { useSharedValue, withTiming, Easing } from 'react-native-reanimated';

const RAD_TO_DEG = 180 / Math.PI;

// Sensor update interval in ms
const SENSOR_INTERVAL = 50; // 20Hz — good balance of responsiveness and perf

// Low-pass filter alpha (higher = more responsive, lower = more stable)
const SMOOTHING_ALPHA = 0.15;

export interface CompassState {
  /** Heading in degrees [0, 360) — Reanimated shared value for UI thread */
  headingShared: ReturnType<typeof useSharedValue<number>>;
  /** Heading in degrees [0, 360) — JS value for calculations */
  headingRef: React.MutableRefObject<number>;
  /** Whether magnetometer is available */
  isAvailable: boolean;
  /** Accuracy level: 0=uncalibrated, 1=low, 2=medium, 3=high */
  accuracy: number;
}

export function useCompassHeading(): CompassState {
  const headingShared = useSharedValue(0);
  const headingRef = useRef(0);
  const [isAvailable, setIsAvailable] = useState(false);
  const [accuracy, setAccuracy] = useState(2); // assume medium until we know

  // Raw sensor data refs
  const magDataRef = useRef({ x: 0, y: 0, z: 0 });
  const accDataRef = useRef({ x: 0, y: 0, z: 0 });
  const smoothedHeadingRef = useRef(0);
  const hasReceivedMagRef = useRef(false);
  const hasReceivedAccRef = useRef(false);

  // Track accumulated rotation to avoid 360-degree jumps
  const accumulatedRotationRef = useRef(0);

  const computeHeading = useCallback(() => {
    if (!hasReceivedMagRef.current || !hasReceivedAccRef.current) return;

    const { x: mx, y: my, z: mz } = magDataRef.current;
    const { x: ax, y: ay, z: az } = accDataRef.current;

    // Calculate pitch and roll from accelerometer
    const pitch = Math.atan2(-ax, Math.sqrt(ay * ay + az * az));
    const roll = Math.atan2(ay, az);

    // Tilt-compensated heading
    const xh = mx * Math.cos(pitch) + mz * Math.sin(pitch);
    const yh =
      mx * Math.sin(roll) * Math.sin(pitch) +
      my * Math.cos(roll) -
      mz * Math.sin(roll) * Math.cos(pitch);

    let heading = Math.atan2(yh, xh) * RAD_TO_DEG;
    // Normalize to [0, 360)
    if (heading < 0) heading += 360;

    // Apply low-pass filter with shortest-path angular interpolation
    let diff = heading - smoothedHeadingRef.current;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    smoothedHeadingRef.current += diff * SMOOTHING_ALPHA;
    // Re-normalize
    if (smoothedHeadingRef.current < 0) smoothedHeadingRef.current += 360;
    if (smoothedHeadingRef.current >= 360) smoothedHeadingRef.current -= 360;

    const finalHeading = smoothedHeadingRef.current;

    // Update JS ref (for calculations in navigation)
    headingRef.current = finalHeading;

    // Update accumulated rotation using shortest path
    // This avoids the 360-degree jump when crossing 0°/360°
    let rotDiff = finalHeading - (((accumulatedRotationRef.current % 360) + 360) % 360);
    if (rotDiff > 180) rotDiff -= 360;
    if (rotDiff < -180) rotDiff += 360;
    accumulatedRotationRef.current += rotDiff;

    // Set shared value directly (no withTiming to avoid stacking animations)
    headingShared.value = accumulatedRotationRef.current;
  }, [headingShared]);

  useEffect(() => {
    let magSub: ReturnType<typeof Magnetometer.addListener> | null = null;
    let accSub: ReturnType<typeof Accelerometer.addListener> | null = null;

    const setup = async () => {
      const magAvailable = await Magnetometer.isAvailableAsync();
      setIsAvailable(magAvailable);

      if (!magAvailable) return;

      // Set update intervals
      Magnetometer.setUpdateInterval(SENSOR_INTERVAL);
      Accelerometer.setUpdateInterval(SENSOR_INTERVAL);

      magSub = Magnetometer.addListener((data) => {
        magDataRef.current = data;
        hasReceivedMagRef.current = true;
        computeHeading();
      });

      accSub = Accelerometer.addListener((data) => {
        accDataRef.current = data;
        hasReceivedAccRef.current = true;
      });
    };

    setup();

    return () => {
      magSub?.remove();
      accSub?.remove();
    };
  }, [computeHeading]);

  return {
    headingShared,
    headingRef,
    isAvailable,
    accuracy,
  };
}
