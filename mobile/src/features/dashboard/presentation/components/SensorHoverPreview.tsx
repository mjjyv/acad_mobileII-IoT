import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline } from 'react-native-svg';
import { colors, radius, spacing } from '@/core/theme/tokens';
import type { ThresholdLevel } from '../../domain/entities';

interface SensorHoverPreviewProps {
  label: string;
  unit: string;
  decimals: number;
  values: number[];
  thresholdValue?: number;
  level: ThresholdLevel;
  placement?: 'below' | 'above';
  align?: 'left' | 'right';
}

export function SensorHoverPreview({
  label,
  unit,
  decimals,
  values,
  thresholdValue,
  level,
  placement = 'below',
  align = 'left',
}: SensorHoverPreviewProps) {
  const safeValues = values.length > 0 ? values : [0];
  const minVal = Math.min(...safeValues);
  const maxVal = Math.max(...safeValues);
  const currentVal = safeValues[safeValues.length - 1];
  const padVal = Math.max((maxVal - minVal) * 0.16, decimals === 2 ? 0.08 : 1);
  const yMin = minVal - padVal;
  const yMax = maxVal + padVal;
  const ySpan = yMax - yMin || 1;

  const svgWidth = 248;
  const svgHeight = 76;
  const padX = 8;
  const padY = 8;
  const innerW = svgWidth - padX * 2;
  const innerH = svgHeight - padY * 2;

  const coords = safeValues.map((val, idx) => {
    const x =
      safeValues.length === 1
        ? padX + innerW / 2
        : padX + (idx / (safeValues.length - 1)) * innerW;
    const y = padY + (1 - (val - yMin) / ySpan) * innerH;
    return { x, y };
  });

  const linePoints = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPoints =
    coords.length > 1
      ? `${coords[0].x.toFixed(1)},${svgHeight - padY} ${linePoints} ${coords[coords.length - 1].x.toFixed(1)},${svgHeight - padY}`
      : '';

  const showThreshold =
    thresholdValue !== undefined && thresholdValue >= yMin && thresholdValue <= yMax;
  const thresholdY =
    showThreshold && thresholdValue !== undefined
      ? padY + (1 - (thresholdValue - yMin) / ySpan) * innerH
      : null;

  const strokeColor =
    level === 'danger'
      ? colors.danger
      : level === 'warning'
        ? colors.warning
        : colors.textPrimary;

  const lastPoint = coords[coords.length - 1];

  return (
    <View
      pointerEvents="none"
      style={[
        styles.popover,
        placement === 'above' ? styles.placeAbove : styles.placeBelow,
        align === 'right' ? styles.alignRight : styles.alignLeft,
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={styles.title} numberOfLines={1}>
          Sơ đồ xem trước · {label}
        </Text>
        <Text style={styles.countTag}>{safeValues.length} nhịp</Text>
      </View>

      <View style={styles.svgBox}>
        <Svg width={svgWidth} height={svgHeight}>
          <Line
            x1={padX}
            y1={svgHeight / 2}
            x2={svgWidth - padX}
            y2={svgHeight / 2}
            stroke={colors.border}
            strokeDasharray="3,3"
          />
          <Line
            x1={padX}
            y1={svgHeight - padY}
            x2={svgWidth - padX}
            y2={svgHeight - padY}
            stroke={colors.border}
          />
          {thresholdY !== null ? (
            <Line
              x1={padX}
              y1={thresholdY}
              x2={svgWidth - padX}
              y2={thresholdY}
              stroke={colors.danger}
              strokeWidth={1.2}
              strokeDasharray="4,3"
            />
          ) : null}
          {areaPoints ? (
            <Polygon points={areaPoints} fill="rgba(25, 25, 25, 0.05)" />
          ) : null}
          {coords.length > 1 ? (
            <Polyline
              fill="none"
              stroke={strokeColor}
              strokeWidth={2}
              points={linePoints}
            />
          ) : null}
          <Circle cx={lastPoint.x} cy={lastPoint.y} r={3.8} fill={strokeColor} />
        </Svg>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCol}>
          <Text style={styles.statCaption}>Thấp nhất</Text>
          <Text style={styles.statValue}>
            {minVal.toFixed(decimals)} {unit}
          </Text>
        </View>
        <View style={styles.statCol}>
          <Text style={styles.statCaption}>Hiện tại</Text>
          <Text style={[styles.statValue, { color: strokeColor }]}>
            {currentVal.toFixed(decimals)} {unit}
          </Text>
        </View>
        <View style={styles.statCol}>
          <Text style={styles.statCaption}>Cao nhất</Text>
          <Text style={styles.statValue}>
            {maxVal.toFixed(decimals)} {unit}
          </Text>
        </View>
      </View>

      <Text style={styles.footerHint}>Nhấn thẻ để mở biểu đồ chi tiết ›</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  popover: {
    position: 'absolute',
    width: 274,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.textPrimary,
    borderRadius: radius.md,
    padding: spacing.md,
    zIndex: 999,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  placeBelow: {
    top: '100%',
    marginTop: 8,
  },
  placeAbove: {
    bottom: '100%',
    marginBottom: 8,
  },
  alignLeft: {
    left: 0,
  },
  alignRight: {
    right: 0,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  countTag: {
    fontSize: 12,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  svgBox: {
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 4,
    alignItems: 'center',
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 6,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statCaption: {
    fontSize: 12,
    color: colors.textMuted,
  },
  statValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  footerHint: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 8,
  },
});
