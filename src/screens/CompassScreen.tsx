/**
 * CompassScreen — The single-screen compass application.
 *
 * Layout (top to bottom):
 * 1. Header: "COMPASS"
 * 2. Heading display: 247° / WSW
 * 3. Compass hero: rotating ring + fixed heading index + destination pointer
 * 4. Destination info: HOME / distance / bearing
 * 5. Edit destination button
 * 6. Footer: GPS ● / COMPASS ●
 *
 * The compass ring rotates via Reanimated on the UI thread.
 * The destination pointer shows relative bearing.
 * Only the compass ring and pointer rotate — everything else is fixed.
 */

import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, { Line, Polygon } from 'react-native-svg';

import CompassRingSVG from '../components/CompassRing';
import DestinationSheet from '../components/DestinationSheet';
import { Colors } from '../theme/colors';
import { useCompassHeading } from '../hooks/useCompassHeading';
import { useLocation } from '../hooks/useLocation';
import { useDestination } from '../hooks/useDestination';
import {
  calculateBearing,
  calculateDistance,
  calculateRelativeBearing,
  getCardinalDirection,
  formatDistance,
  isArrived,
} from '../utils/navigation-math';
import type { Destination } from '../hooks/useDestination';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COMPASS_SIZE = Math.min(SCREEN_WIDTH - 80, 320);
const BEZEL_OUTER = COMPASS_SIZE + 32;
const BEZEL_INNER = COMPASS_SIZE + 16;
const POINTER_LENGTH = COMPASS_SIZE * 0.38;

export default function CompassScreen() {
  // Hooks
  const { headingShared, headingRef, isAvailable: compassAvailable } = useCompassHeading();
  const { location, permissionStatus, requestPermission, error: locationError } = useLocation();
  const { destination, saveDestination, isLoading: destLoading } = useDestination();

  // UI state
  const [sheetVisible, setSheetVisible] = useState(false);
  const [displayHeading, setDisplayHeading] = useState(0);
  const [displayDirection, setDisplayDirection] = useState('N');

  // Navigation computed values
  const [navDistance, setNavDistance] = useState<number | null>(null);
  const [navBearing, setNavBearing] = useState<number | null>(null);
  const [navDirection, setNavDirection] = useState<string>('');
  const [arrived, setArrived] = useState(false);

  // Shared value for destination pointer rotation (relative bearing)
  const pointerRotation = useSharedValue(0);

  // Update display heading at a throttled rate (not every sensor tick)
  useEffect(() => {
    const interval = setInterval(() => {
      const heading = headingRef.current;
      const rounded = Math.round(heading) % 360;
      setDisplayHeading(rounded);
      setDisplayDirection(getCardinalDirection(heading));
    }, 100); // 10Hz for numeric display

    return () => clearInterval(interval);
  }, []);

  // Navigation calculation — runs when location or heading changes
  useEffect(() => {
    if (!location || !destination) {
      setNavDistance(null);
      setNavBearing(null);
      setNavDirection('');
      setArrived(false);
      return;
    }

    const interval = setInterval(() => {
      const dist = calculateDistance(
        { latitude: location.latitude, longitude: location.longitude },
        { latitude: destination.latitude, longitude: destination.longitude }
      );
      const bearing = calculateBearing(
        { latitude: location.latitude, longitude: location.longitude },
        { latitude: destination.latitude, longitude: destination.longitude }
      );
      const heading = headingRef.current;
      const relativeBearing = calculateRelativeBearing(heading, bearing);

      setNavDistance(dist);
      setNavBearing(bearing);
      setNavDirection(getCardinalDirection(bearing));
      setArrived(isArrived(dist));

      // Update pointer rotation using shortest-path interpolation
      // Direct value set (smoothed by 200ms update interval + heading filter)
      const currentPointer = pointerRotation.value;
      let pDiff = relativeBearing - (((currentPointer % 360) + 360) % 360 > 180
        ? ((currentPointer % 360) + 360) % 360 - 360
        : ((currentPointer % 360) + 360) % 360);
      if (pDiff > 180) pDiff -= 360;
      if (pDiff < -180) pDiff += 360;
      pointerRotation.value = currentPointer + pDiff;
    }, 200); // 5Hz for nav calculations

    return () => clearInterval(interval);
  }, [location, destination]);

  // Request location on mount if not granted
  useEffect(() => {
    if (permissionStatus === 'undetermined') {
      requestPermission();
    }
  }, [permissionStatus, requestPermission]);

  // Compass ring rotation (negative heading so ring rotates opposite to device)
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-headingShared.value}deg` }],
  }));

  // Destination pointer rotation — SVG approach for correct origin
  const pointerSvgStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${pointerRotation.value}deg` }],
  }));

  const handleSaveDestination = useCallback(
    async (dest: Destination) => {
      await saveDestination(dest);
    },
    [saveDestination]
  );

  // Format distance display
  const distanceDisplay = useMemo(() => {
    if (navDistance === null) return null;
    return formatDistance(navDistance);
  }, [navDistance]);

  // GPS accuracy indicator
  const gpsStatus = useMemo(() => {
    if (permissionStatus === 'denied') return 'denied';
    if (!location) return 'searching';
    if (location.accuracy && location.accuracy > 50) return 'poor';
    return 'active';
  }, [location, permissionStatus]);

  const compassCenter = BEZEL_OUTER / 2;
  const showPointer = !!destination && navBearing !== null && !arrived;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>COMPASS</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Main content */}
      <View style={styles.content}>
        {/* Heading display */}
        <View style={styles.headingContainer}>
          <Text style={styles.headingDegree}>{displayHeading}°</Text>
          <Text style={styles.headingDirection}>{displayDirection}</Text>
        </View>

        {/* Compass hero */}
        <View style={[styles.compassContainer, { width: BEZEL_OUTER, height: BEZEL_OUTER }]}>
          {/* Outer bezel */}
          <View style={[styles.bezelOuter, { width: BEZEL_OUTER, height: BEZEL_OUTER }]} />
          <View style={[styles.bezelInner, { width: BEZEL_INNER, height: BEZEL_INNER }]} />

          {/* Compass ring (rotates) */}
          <View style={[styles.compassFrame, { width: COMPASS_SIZE, height: COMPASS_SIZE }]}>
            <Animated.View
              style={[
                styles.compassRing,
                { width: COMPASS_SIZE, height: COMPASS_SIZE },
                ringStyle,
              ]}
            >
              <CompassRingSVG size={COMPASS_SIZE} />
            </Animated.View>
          </View>

          {/* Fixed heading index (triangle at top) */}
          <View style={[styles.headingIndex, { left: compassCenter - 8 }]} />

          {/* Destination pointer — rendered as SVG overlay at compass center */}
          {showPointer && (
            <Animated.View
              style={[
                styles.pointerOverlay,
                {
                  width: COMPASS_SIZE,
                  height: COMPASS_SIZE,
                  left: (BEZEL_OUTER - COMPASS_SIZE) / 2,
                  top: (BEZEL_OUTER - COMPASS_SIZE) / 2,
                },
                pointerSvgStyle,
              ]}
            >
              <Svg
                width={COMPASS_SIZE}
                height={COMPASS_SIZE}
                viewBox={`0 0 ${COMPASS_SIZE} ${COMPASS_SIZE}`}
              >
                {/* Pointer shaft: from center to 38% up */}
                <Line
                  x1={COMPASS_SIZE / 2}
                  y1={COMPASS_SIZE / 2}
                  x2={COMPASS_SIZE / 2}
                  y2={COMPASS_SIZE / 2 - POINTER_LENGTH}
                  stroke={Colors.brassActive}
                  strokeWidth={2}
                />
                {/* Pointer arrowhead */}
                <Polygon
                  points={`${COMPASS_SIZE / 2},${COMPASS_SIZE / 2 - POINTER_LENGTH - 8} ${COMPASS_SIZE / 2 - 5},${COMPASS_SIZE / 2 - POINTER_LENGTH + 4} ${COMPASS_SIZE / 2 + 5},${COMPASS_SIZE / 2 - POINTER_LENGTH + 4}`}
                  fill={Colors.brassActive}
                />
              </Svg>
            </Animated.View>
          )}

          {/* Center hub (on top of pointer) */}
          <View style={styles.centerHub} />

          {/* Inner decorative ring borders */}
          <View
            style={[
              styles.innerRing,
              {
                width: COMPASS_SIZE - 48,
                height: COMPASS_SIZE - 48,
              },
            ]}
          />
        </View>

        {/* Destination info */}
        <View style={styles.destinationInfo}>
          {!destination ? (
            /* STATE 1: No destination */
            <View style={styles.noDestination}>
              <Text style={styles.noDestLabel}>NO DESTINATION</Text>
              <Text style={styles.noDestHint}>
                Set a destination to begin navigating
              </Text>
            </View>
          ) : arrived ? (
            /* STATE 6: Arrived */
            <View style={styles.arrivedContainer}>
              <Text style={styles.destName}>{destination.name}</Text>
              <Text style={styles.arrivedText}>ARRIVED</Text>
            </View>
          ) : (
            /* STATE 2-5: Navigation active */
            <View style={styles.navActive}>
              <Text style={styles.destName}>{destination.name}</Text>
              {distanceDisplay && (
                <Text style={styles.distanceText}>
                  {distanceDisplay.value}{' '}
                  <Text style={styles.distanceUnit}>{distanceDisplay.unit}</Text>
                </Text>
              )}
              {navBearing !== null && (
                <Text style={styles.bearingText}>
                  {navDirection} • {Math.round(navBearing)}°
                </Text>
              )}
            </View>
          )}
        </View>

        {/* Edit/Set destination button */}
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => setSheetVisible(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.editButtonText}>
            {destination ? '✎  EDIT DESTINATION' : '◎  SET DESTINATION'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Footer — sensor status */}
      <View style={styles.footer}>
        <View style={styles.statusRow}>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>GPS</Text>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor:
                    gpsStatus === 'active'
                      ? Colors.statusActive
                      : gpsStatus === 'poor'
                        ? Colors.error
                        : Colors.textMuted,
                },
              ]}
            />
          </View>
          <View style={styles.statusDivider} />
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>COMPASS</Text>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: compassAvailable
                    ? Colors.statusActive
                    : Colors.textMuted,
                },
              ]}
            />
          </View>
        </View>

        {/* Permission/error messages */}
        {permissionStatus === 'denied' && (
          <TouchableOpacity onPress={requestPermission} style={styles.permissionBanner}>
            <Text style={styles.permissionText}>
              Location access required. Tap to enable.
            </Text>
          </TouchableOpacity>
        )}
        {locationError && permissionStatus !== 'denied' && (
          <Text style={styles.errorText}>{locationError}</Text>
        )}

        {/* GPS accuracy warning */}
        {gpsStatus === 'poor' && (
          <Text style={styles.warningText}>
            Low GPS accuracy ({Math.round(location?.accuracy ?? 0)}m)
          </Text>
        )}

        {/* Compass calibration hint */}
        {!compassAvailable && (
          <Text style={styles.warningText}>
            Compass sensor unavailable on this device
          </Text>
        )}
      </View>

      {/* Destination sheet */}
      <DestinationSheet
        visible={sheetVisible}
        onDismiss={() => setSheetVisible(false)}
        onSave={handleSaveDestination}
        currentDestination={destination}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    height: 48,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 4,
    color: Colors.brass,
  },
  headerRight: {
    width: 24,
  },

  // Main content
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },

  // Heading
  headingContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  headingDegree: {
    fontSize: 72,
    fontWeight: '600',
    color: Colors.textPrimary,
    letterSpacing: -1,
    lineHeight: 76,
  },
  headingDirection: {
    fontSize: 20,
    fontWeight: '500',
    color: Colors.brass,
    letterSpacing: 3,
    marginTop: 2,
  },

  // Compass
  compassContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  bezelOuter: {
    position: 'absolute',
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    backgroundColor: Colors.bezelOuter,
  },
  bezelInner: {
    position: 'absolute',
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bezelInner,
  },
  compassFrame: {
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: Colors.tickMinor + '80',
    backgroundColor: Colors.bg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compassRing: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Heading index (fixed triangle at top)
  headingIndex: {
    position: 'absolute',
    top: 0,
    width: 16,
    height: 12,
    zIndex: 40,
    // CSS triangle via borders
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 12,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: Colors.brass,
    backgroundColor: 'transparent',
  },

  // Destination pointer overlay (SVG rotates around center)
  pointerOverlay: {
    position: 'absolute',
    zIndex: 30,
  },

  // Center hub
  centerHub: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.bg,
    borderWidth: 2,
    borderColor: Colors.brassActive,
    zIndex: 50,
  },

  // Inner decorative ring
  innerRing: {
    position: 'absolute',
    borderRadius: 9999,
    borderWidth: 0.5,
    borderColor: Colors.borderMuted,

  },

  // Destination info
  destinationInfo: {
    alignItems: 'center',
    marginTop: 8,
  },
  noDestination: {
    alignItems: 'center',
  },
  noDestLabel: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 3,
    color: Colors.textMuted,
    marginBottom: 4,
  },
  noDestHint: {
    fontSize: 14,
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  arrivedContainer: {
    alignItems: 'center',
  },
  arrivedText: {
    fontSize: 24,
    fontWeight: '300',
    letterSpacing: 6,
    color: Colors.success,
    marginTop: 4,
  },
  navActive: {
    alignItems: 'center',
  },
  destName: {
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 4,
    color: Colors.brassActive,
    marginBottom: 4,
  },
  distanceText: {
    fontSize: 48,
    fontWeight: '300',
    color: Colors.textPrimary,
    lineHeight: 52,
  },
  distanceUnit: {
    fontSize: 24,
    opacity: 0.7,
  },
  bearingText: {
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 2,
    color: Colors.textSecondary,
    marginTop: 4,
    textTransform: 'uppercase',
  },

  // Edit button
  editButton: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 4,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignSelf: 'stretch',
    alignItems: 'center',
    backgroundColor: Colors.bg,
    marginBottom: 8,
  },
  editButtonText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 3,
    color: Colors.textSecondary,
  },

  // Footer
  footer: {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'android' ? 16 : 8,
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 3,
    color: Colors.textMuted,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusDivider: {
    width: 1,
    height: 12,
    backgroundColor: Colors.border,
  },

  // Messages
  permissionBanner: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: Colors.bgElevated,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  permissionText: {
    fontSize: 12,
    color: Colors.brassActive,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 12,
    color: Colors.error,
    letterSpacing: 0.5,
    textAlign: 'center',
    marginTop: 4,
  },
  warningText: {
    fontSize: 11,
    color: Colors.textMuted,
    letterSpacing: 0.5,
    textAlign: 'center',
    marginTop: 4,
  },
});
