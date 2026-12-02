import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/core/theme/tokens';

export type SensorStatus = 'normal' | 'warning' | 'critical';

interface SensorCardProps {
  title: string;
  value: string;
  unit?: string;
  subtitle?: string;
  status?: SensorStatus;
}

export function SensorCard({
  title,
  value,
  unit,
  subtitle,
  status = 'normal',
}: SensorCardProps) {
  const accent =
    status === 'critical'
      ? colors.danger
      : status === 'warning'
        ? colors.warning
        : colors.primary;

  const bgTint =
    status === 'critical'
      ? colors.dangerBg
      : status === 'warning'
        ? colors.warningBg
        : colors.surface;

  return (
    <View style={[styles.card, { backgroundColor: bgTint, borderColor: status === 'normal' ? colors.border : accent }]}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.valueRow}>
        <Text style={[styles.value, { color: status === 'normal' ? colors.textPrimary : accent }]}>
          {value}
        </Text>
        {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      </View>
      {subtitle ? <Text style={[styles.subtitle, { color: accent }]}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  title: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 6, gap: 4 },
  value: { fontSize: 24, fontWeight: '800' },
  unit: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  subtitle: { fontSize: 11, fontWeight: '700', marginTop: 6 },
});
