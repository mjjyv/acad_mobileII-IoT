import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlindsIcon } from '@/core/components/AppIcons';
import { colors, radius, spacing } from '@/core/theme/tokens';

interface SmartShadeCardProps {
  shadePercent: number;
  pending: boolean;
  controlsDisabled?: boolean;
  onChangeShade: (percent: number) => void;
}

const SHADE_PRESETS: { value: number; label: string }[] = [
  { value: 0, label: 'Đóng 0%' },
  { value: 25, label: '25%' },
  { value: 50, label: '50%' },
  { value: 75, label: '75%' },
  { value: 100, label: 'Mở 100%' },
];

export function SmartShadeCard({
  shadePercent,
  pending,
  controlsDisabled = false,
  onChangeShade,
}: SmartShadeCardProps) {
  const servoAngle = Math.round((shadePercent / 100) * 180);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.titleCol}>
          <View style={styles.headingRow}>
            <BlindsIcon size={16} color={colors.textPrimary} />
            <Text style={styles.heading}>Rèm tự động</Text>
          </View>
          <Text style={styles.sub}>
            {pending ? 'Đang đồng bộ...' : `Đang mở ${shadePercent}% (${servoAngle}°)`}
          </Text>
        </View>
        {pending ? <ActivityIndicator size="small" color={colors.textPrimary} /> : null}
      </View>

      <View style={styles.body}>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${shadePercent}%` },
            ]}
          />
        </View>

        <View style={styles.presetRow}>
          <TouchableOpacity
            style={[styles.stepBtn, controlsDisabled && styles.disabled]}
            disabled={controlsDisabled || pending}
            onPress={() => onChangeShade(Math.max(0, shadePercent - 10))}
          >
            <Text style={styles.stepBtnText}>−10%</Text>
          </TouchableOpacity>

          {SHADE_PRESETS.map((opt) => {
            const active = shadePercent === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.chip,
                  active && styles.chipActive,
                  controlsDisabled && styles.disabled,
                ]}
                disabled={controlsDisabled || pending}
                onPress={() => onChangeShade(opt.value)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            style={[styles.stepBtn, controlsDisabled && styles.disabled]}
            disabled={controlsDisabled || pending}
            onPress={() => onChangeShade(Math.min(100, shadePercent + 10))}
          >
            <Text style={styles.stepBtnText}>+10%</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  titleCol: { flex: 1 },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  heading: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  body: {
    paddingTop: 12,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceElevated,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.textPrimary,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  stepBtn: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  stepBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  chipTextActive: {
    color: colors.surface,
  },
  disabled: { opacity: 0.5 },
});
