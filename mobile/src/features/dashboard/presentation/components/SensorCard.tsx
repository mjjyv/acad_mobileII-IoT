import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing } from '@/core/theme/tokens';
import type { MetricAssessment } from '../../domain/entities';

interface SensorCardProps {
  label: string;
  hardwareTag: string;
  valueText: string;
  unit: string;
  assessment: MetricAssessment;
  onPressChart?: () => void;
}

export function SensorCard({
  label,
  hardwareTag,
  valueText,
  unit,
  assessment,
  onPressChart,
}: SensorCardProps) {
  const isDanger = assessment.level === 'danger';
  const isWarning = assessment.level === 'warning';

  const cardBackground = isDanger
    ? colors.dangerBg
    : isWarning
      ? colors.warningBg
      : colors.surface;

  const borderColor = isDanger
    ? colors.danger
    : isWarning
      ? colors.warning
      : colors.border;

  const semanticColor = isDanger
    ? colors.danger
    : isWarning
      ? colors.warning
      : colors.textPrimary;

  const barFillColor = isDanger
    ? colors.danger
    : isWarning
      ? colors.warning
      : colors.textPrimary;

  const widthPercent = `${Math.round(assessment.progressRatio * 100)}%` as `${number}%`;

  const body = (
    <View style={[styles.card, { backgroundColor: cardBackground, borderColor }]}>
      <View style={styles.topRow}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.tag}>{hardwareTag}</Text>
      </View>

      <View style={styles.valueRow}>
        <Text style={[styles.value, { color: semanticColor }]}>{valueText}</Text>
        <Text style={styles.unit}>{unit}</Text>
      </View>

      <View style={styles.track}>
        <View style={[styles.trackFill, { width: widthPercent, backgroundColor: barFillColor }]} />
      </View>

      <View style={styles.statusRow}>
        <Text
          style={[
            styles.statusText,
            (isDanger || isWarning) && { color: semanticColor, fontWeight: '700' },
          ]}
          numberOfLines={1}
        >
          {assessment.statusLabel}
        </Text>
        {onPressChart ? <Text style={styles.chartHint}>Biểu đồ ›</Text> : null}
      </View>

      <Text style={styles.ruleCaption} numberOfLines={1}>
        {assessment.ruleCaption}
      </Text>
    </View>
  );

  if (onPressChart) {
    return (
      <TouchableOpacity style={styles.cardSlot} activeOpacity={0.75} onPress={onPressChart}>
        {body}
      </TouchableOpacity>
    );
  }

  return <View style={styles.cardSlot}>{body}</View>;
}

const styles = StyleSheet.create({
  cardSlot: {
    flexBasis: '48%',
    flexGrow: 1,
    minWidth: 152,
  },
  card: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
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
    flex: 1,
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
  },
});
