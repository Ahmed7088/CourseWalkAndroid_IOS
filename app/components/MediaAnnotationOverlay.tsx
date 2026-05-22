import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Line,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';

import { Colors } from '../theme';
import { Fonts, type MediaAnnotationMark } from '../utils';

type Props = {
  marks?: MediaAnnotationMark[];
  selectedId?: string | null;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, value));

const getArrowHead = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  size: number,
) => {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const left = angle + Math.PI * 0.82;
  const right = angle - Math.PI * 0.82;

  return [
    [x2, y2],
    [x2 + Math.cos(left) * size, y2 + Math.sin(left) * size],
    [x2 + Math.cos(right) * size, y2 + Math.sin(right) * size],
  ]
    .map(point => point.join(','))
    .join(' ');
};

const pct = (value = 0, total = 0) => (clamp(value) / 100) * total;

export default function MediaAnnotationOverlay({
  marks = [],
  selectedId,
  compact,
  style,
}: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  const noteMarks = useMemo(() => marks.filter(mark => mark.tool === 'note'), [marks]);

  return (
    <View
      testID="media-annotation-overlay"
      pointerEvents="none"
      onLayout={onLayout}
      style={[styles.overlay, style]}
    >
      {size.width > 0 && size.height > 0 ? (
        <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
          {marks.map(mark => {
            const x = pct(mark.x, size.width);
            const y = pct(mark.y, size.height);
            const color = mark.color || Colors.accent;
            const selected = selectedId === mark.id;

            if (mark.tool === 'arrow') {
              const endX = pct(mark.endX ?? mark.x + 14, size.width);
              const endY = pct(mark.endY ?? mark.y, size.height);
              return (
                <React.Fragment key={mark.id}>
                  <Line
                    x1={x}
                    y1={y}
                    x2={endX}
                    y2={endY}
                    stroke={color}
                    strokeWidth={selected ? 6 : 4}
                    strokeLinecap="round"
                  />
                  <Polygon
                    points={getArrowHead(x, y, endX, endY, compact ? 10 : 14)}
                    fill={color}
                  />
                </React.Fragment>
              );
            }

            if (mark.tool === 'circle') {
              return (
                <Ellipse
                  key={mark.id}
                  cx={x}
                  cy={y}
                  rx={pct(mark.width || 18, size.width) / 2}
                  ry={pct(mark.height || mark.width || 18, size.height) / 2}
                  fill="transparent"
                  stroke={color}
                  strokeWidth={selected ? 6 : 4}
                />
              );
            }

            if (mark.tool === 'number') {
              const radius = compact ? 10 : 15;
              return (
                <React.Fragment key={mark.id}>
                  <Circle
                    cx={x}
                    cy={y}
                    r={radius}
                    fill={color}
                    stroke={selected ? Colors.neutral1 : Colors.ink}
                    strokeWidth={selected ? 3 : 2}
                  />
                  <SvgText
                    x={x}
                    y={y + (compact ? 4 : 6)}
                    textAnchor="middle"
                    fontSize={compact ? 11 : 16}
                    fontWeight="700"
                    fill={Colors.ink}
                  >
                    {mark.label || ''}
                  </SvgText>
                </React.Fragment>
              );
            }

            return (
              <Rect
                key={mark.id}
                x={x}
                y={y}
                width={compact ? 28 : 46}
                height={compact ? 18 : 28}
                rx={compact ? 8 : 12}
                fill={selected ? Colors.accent : 'rgba(16,17,20,0.82)'}
                stroke={color}
                strokeWidth={selected ? 3 : 2}
              />
            );
          })}
        </Svg>
      ) : null}
      {noteMarks.map(mark => (
        <View
          key={`note-${mark.id}`}
          style={[
            styles.noteBubble,
            compact && styles.noteBubbleCompact,
            selectedId === mark.id && styles.noteBubbleSelected,
            {
              left: `${clamp(mark.x)}%`,
              top: `${clamp(mark.y)}%`,
              borderColor: mark.color || Colors.accent,
            },
          ]}
        >
          <Text
            numberOfLines={compact ? 1 : 2}
            style={[styles.noteText, compact && styles.noteTextCompact]}
          >
            {mark.text || 'Note'}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  noteBubble: {
    position: 'absolute',
    maxWidth: '54%',
    minWidth: 74,
    borderRadius: 12,
    borderWidth: 2,
    backgroundColor: 'rgba(16,17,20,0.86)',
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  noteBubbleCompact: {
    minWidth: 34,
    maxWidth: '70%',
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 3,
  },
  noteBubbleSelected: {
    backgroundColor: Colors.accent,
  },
  noteText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: 12,
  },
  noteTextCompact: {
    fontSize: 8,
  },
});
