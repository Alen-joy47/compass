/**
 * CompassRing — SVG-based precision compass instrument.
 *
 * Renders a layered compass with:
 * 1. Outer bezel rings
 * 2. 360° tick ring (major/mid/minor ticks)
 * 3. Degree labels every 30°
 * 4. Cardinal directions (N, E, S, W)
 * 5. Intercardinal directions (NE, SE, SW, NW)
 * 6. Inner navigation rings
 * 7. Central hub
 *
 * The ring rotates as a whole via Reanimated.
 * Fixed elements (heading index, destination pointer) are rendered outside.
 */

import React, { memo } from 'react';
import Svg, { Circle, Line, Text as SvgText, G } from 'react-native-svg';
import { Colors } from '../theme/colors';

interface CompassRingProps {
  size: number;
}

// Pre-compute tick data to avoid allocations on every render
const TICKS: Array<{
  angle: number;
  type: 'major' | 'mid' | 'minor';
}> = [];

for (let i = 0; i < 360; i++) {
  if (i % 90 === 0) continue; // Skip cardinal positions (handled separately)
  if (i % 10 === 0) {
    TICKS.push({ angle: i, type: 'major' });
  } else if (i % 5 === 0) {
    TICKS.push({ angle: i, type: 'mid' });
  } else {
    TICKS.push({ angle: i, type: 'minor' });
  }
}

// Degree labels at every 30° except cardinals
const DEGREE_LABELS = [30, 60, 120, 150, 210, 240, 300, 330];

const CARDINAL_LABELS = [
  { angle: 0, label: 'N' },
  { angle: 90, label: 'E' },
  { angle: 180, label: 'S' },
  { angle: 270, label: 'W' },
];

const INTERCARDINAL_LABELS = [
  { angle: 45, label: 'NE' },
  { angle: 135, label: 'SE' },
  { angle: 225, label: 'SW' },
  { angle: 315, label: 'NW' },
];

const CompassRingSVG: React.FC<CompassRingProps> = memo(({ size }) => {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 2; // small padding

  // Tick lengths
  const tickOuterRadius = radius * 0.96;
  const majorTickLength = 12;
  const midTickLength = 8;
  const minorTickLength = 4;

  // Label radii
  const degreeLabelRadius = radius * 0.78;
  const cardinalLabelRadius = radius * 0.68;
  const intercardinalLabelRadius = radius * 0.68;

  const polarToCartesian = (angleDeg: number, r: number) => {
    const angleRad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(angleRad),
      y: cy + r * Math.sin(angleRad),
    };
  };

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Inner decorative rings */}
      <Circle
        cx={cx}
        cy={cy}
        r={radius * 0.55}
        stroke={Colors.borderMuted}
        strokeWidth={0.5}
        fill="none"
      />
      <Circle
        cx={cx}
        cy={cy}
        r={radius * 0.3}
        stroke={Colors.borderInner}
        strokeWidth={0.5}
        fill="none"
      />

      {/* Tick marks */}
      {TICKS.map(({ angle, type }) => {
        const length =
          type === 'major' ? majorTickLength : type === 'mid' ? midTickLength : minorTickLength;
        const width = type === 'major' ? 2 : type === 'mid' ? 1.5 : 0.8;
        const color =
          type === 'major' ? Colors.tickMajor : type === 'mid' ? Colors.tickMid : Colors.tickMinor;

        const outer = polarToCartesian(angle, tickOuterRadius);
        const inner = polarToCartesian(angle, tickOuterRadius - length);

        return (
          <Line
            key={`tick-${angle}`}
            x1={outer.x}
            y1={outer.y}
            x2={inner.x}
            y2={inner.y}
            stroke={color}
            strokeWidth={width}
            strokeLinecap="round"
          />
        );
      })}

      {/* Cardinal tick marks (longer, at 0/90/180/270) */}
      {[0, 90, 180, 270].map((angle) => {
        const outer = polarToCartesian(angle, tickOuterRadius);
        const inner = polarToCartesian(angle, tickOuterRadius - 16);
        return (
          <Line
            key={`cardinal-tick-${angle}`}
            x1={outer.x}
            y1={outer.y}
            x2={inner.x}
            y2={inner.y}
            stroke={angle === 0 ? Colors.brassActive : Colors.tickMajor}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        );
      })}

      {/* Degree labels */}
      {DEGREE_LABELS.map((angle) => {
        const pos = polarToCartesian(angle, degreeLabelRadius);
        return (
          <SvgText
            key={`deg-${angle}`}
            x={pos.x}
            y={pos.y}
            fill={Colors.labelDegree}
            fontSize={10}
            fontWeight="500"
            fontFamily="System"
            textAnchor="middle"
            alignmentBaseline="central"
          >
            {angle}
          </SvgText>
        );
      })}

      {/* Cardinal labels */}
      {CARDINAL_LABELS.map(({ angle, label }) => {
        const pos = polarToCartesian(angle, cardinalLabelRadius);
        return (
          <SvgText
            key={`cardinal-${label}`}
            x={pos.x}
            y={pos.y}
            fill={label === 'N' ? Colors.brassActive : Colors.brass}
            fontSize={18}
            fontWeight="600"
            fontFamily="System"
            textAnchor="middle"
            alignmentBaseline="central"
          >
            {label}
          </SvgText>
        );
      })}

      {/* Intercardinal labels */}
      {INTERCARDINAL_LABELS.map(({ angle, label }) => {
        const pos = polarToCartesian(angle, intercardinalLabelRadius);
        return (
          <SvgText
            key={`intercardinal-${label}`}
            x={pos.x}
            y={pos.y}
            fill={Colors.textSecondary}
            fontSize={12}
            fontWeight="400"
            fontFamily="System"
            textAnchor="middle"
            alignmentBaseline="central"
          >
            {label}
          </SvgText>
        );
      })}

      {/* Center hub */}
      <Circle
        cx={cx}
        cy={cy}
        r={6}
        fill={Colors.bg}
        stroke={Colors.brassActive}
        strokeWidth={2}
      />
    </Svg>
  );
});

CompassRingSVG.displayName = 'CompassRingSVG';

export default CompassRingSVG;
