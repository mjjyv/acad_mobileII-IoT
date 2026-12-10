import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/core/theme/tokens';
import type { MetricAssessment } from '../../domain/entities';
import { SensorHoverPreview } from './SensorHoverPreview';

interface SensorCardProps {
  label: string;
  hardwareTag: string;
  icon?: React.ReactNode;
  valueText: string;
  unit: string;
  decimals: number;
  assessment: MetricAssessment;
  historyValues: number[];
  thresholdValue?: number;
  previewPlacement?: 'below' | 'above';
  previewAlign?: 'left' | 'right';
  onHoverChange?: (hovered: boolean) => void;
  onPressChart?: () => void;
}

export function SensorCard({
  label,
  hardwareTag,
  icon,
  valueText,
  unit,
  decimals,
  assessment,
  historyValues,
  thresholdValue,
  previewPlacement = 'below',
  previewAlign = 'left',
  onHoverChange,
  onPressChart,
}: SensorCardProps) {
  const [hovered, setHovered] = useState(false);

  const isDanger = assessment.level === 'danger';
  const isWarning = assessment.level === 'warning';

  const cardBackground = isDanger
    ? colors.dangerBg
    : isWarning
      ? colors.warningBg
      : colors.surface;

  const borderColor = hovered
    ? colors.textPrimary
    : isDanger
      ? colors.danger
      : isWarning
        ? colors.warning
        : colors.border;

  const semanticColor = isDanger
    ? colors.danger
    : isWarning
      ? colors.warning
      : colors.textPrimary;

  const widthPercent = `${Math.round(assessment.progressRatio * 100)}%` as `${number}%`;

  const handleHover = (next: boolean) => {
    setHovered(next);
    onHoverChange?.(next);
  };

  return (
    <View style={[styles.cardSlot, hovered && styles.cardSlotHovered]}>
      <Pressable
        onPress={onPressChart}
        onHoverIn={() => handleHover(true)}
        onHoverOut={() => handleHover(false)}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: cardBackground, borderColor },
          pressed && styles.cardPressed,
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.labelWrap}>
            {icon ? <View style={styles.iconBox}>{icon}</View> : null}
            <Text style={styles.label}>{label}</Text>
          </View>
          <Text style={styles.tag}>{hardwareTag}</Text>
        </View>

        <View style={styles.valueRow}>
          <Text style={[styles.value, { color: semanticColor }]}>{valueText}</Text>
          <Text style={styles.unit}>{unit}</Text>
        </View>

        <View style={styles.track}>
          <View
            style={[styles.trackFill, { width: widthPercent, backgroundColor: semanticColor }]}
          />
        </View>

        <View style={styles.statusRow}>
          <Text
            style={[
              styles.statusText,
              (isDanger || isWarning) && { color: semanticColor, fontWeight: '700' },
            ]}
          >
            {assessment.statusLabel}
          </Text>
          {onPressChart ? (
            <Text style={styles.chartHint}>{hovered ? 'Đang xem sơ đồ' : 'Biểu đồ ›'}</Text>
          ) : null}
        </View>

        <Text style={styles.ruleCaption}>{assessment.ruleCaption}</Text>
      </Pressable>

      {hovered && historyValues.length > 0 ? (
        <SensorHoverPreview
          label={label}
          unit={unit}
          decimals={decimals}
          values={historyValues}
          thresholdValue={thresholdValue}
          level={assessment.level}
          placement={previewPlacement}
          align={previewAlign}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cardSlot: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 152,
    position: 'relative',
    zIndex: 1,
  },
  cardSlotHovered: {
    zIndex: 80,
  },
  card: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  cardPressed: {
    opacity: 0.9,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  labelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  iconBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  tag: {
    fontSize: 12,
    color: colors.textMuted,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    marginBottom: 10,
  },
  value: {
    fontSize: 25,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.4,
  },
  unit: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  track: {
    height: 3,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    overflow: 'hidden',
    marginBottom: 10,
  },
  trackFill: {
    height: 3,
    borderRadius: radius.full,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    flexShrink: 1,
  },
  chartHint: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  ruleCaption: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
    lineHeight: 16,
  },
});
