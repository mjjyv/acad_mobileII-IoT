import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BulbIcon } from '@/core/components/AppIcons';
import { colors, radius, spacing } from '@/core/theme/tokens';
import type { LightMode } from '@/features/dashboard/domain/entities';

interface SmartLightingCardProps {
  lightOn: boolean;
  brightness: number;
  mode: LightMode;
  pending: boolean;
  controlsDisabled?: boolean;
  onChangeLight: (params: {
    lightOn?: boolean;
    brightness?: number;
    mode?: LightMode;
  }) => void;
}

const LIGHT_MODES: { key: LightMode; label: string; swatch: string }[] = [
  { key: 'WARM', label: 'Vàng ấm', swatch: '#F59E0B' },
  { key: 'NEUTRAL', label: 'Trung tính', swatch: '#EAB308' },
  { key: 'COOL', label: 'Trắng lạnh', swatch: '#38BDF8' },
];

const BRIGHTNESS_STEPS = [25, 50, 75, 100];

export function SmartLightingCard({
  lightOn,
  brightness,
  mode,
  pending,
  controlsDisabled = false,
  onChangeLight,
}: SmartLightingCardProps) {
  const activeSwatch =
    LIGHT_MODES.find((item) => item.key === mode)?.swatch ?? '#EAB308';

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.titleCol}>
          <View style={styles.headingRow}>
            <BulbIcon size={16} color={lightOn ? activeSwatch : colors.textPrimary} />
            <Text style={styles.heading}>Đèn chiếu sáng</Text>
          </View>
          <Text style={styles.sub}>
            {pending
              ? 'Đang đồng bộ...'
              : lightOn
                ? `Đang bật · ${brightness}%`
                : 'Đang tắt'}
          </Text>
        </View>

        <View style={styles.switchWrap}>
          {pending ? <ActivityIndicator size="small" color={colors.textPrimary} /> : null}
          <Switch
            value={lightOn}
            disabled={pending || controlsDisabled}
            onValueChange={(nextOn) =>
              onChangeLight({
                lightOn: nextOn,
                brightness: nextOn && brightness === 0 ? 80 : brightness,
              })
            }
            trackColor={{ false: colors.border, true: activeSwatch }}
            thumbColor={colors.surface}
          />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Độ sáng</Text>
          <Text style={styles.valueText}>{lightOn ? `${brightness}%` : '0%'}</Text>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${lightOn ? brightness : 0}%`,
                backgroundColor: activeSwatch,
              },
            ]}
          />
        </View>

        <View style={styles.chipRow}>
          <TouchableOpacity
            style={[styles.stepBtn, controlsDisabled && styles.disabled]}
            disabled={controlsDisabled || pending}
            onPress={() =>
              onChangeLight({
                lightOn: brightness - 10 > 0,
                brightness: Math.max(0, brightness - 10),
              })
            }
          >
            <Text style={styles.stepBtnText}>−10%</Text>
          </TouchableOpacity>

          {BRIGHTNESS_STEPS.map((pct) => {
            const selected = lightOn && brightness === pct;
            return (
              <TouchableOpacity
                key={pct}
                style={[
                  styles.chip,
                  selected && styles.chipActive,
                  controlsDisabled && styles.disabled,
                ]}
                disabled={controlsDisabled || pending}
                onPress={() => onChangeLight({ lightOn: true, brightness: pct })}
              >
                <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                  {pct}%
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            style={[styles.stepBtn, controlsDisabled && styles.disabled]}
            disabled={controlsDisabled || pending}
            onPress={() =>
              onChangeLight({
                lightOn: true,
                brightness: Math.min(100, brightness + 10),
              })
            }
          >
            <Text style={styles.stepBtnText}>+10%</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.section, styles.sectionLast]}>
        <Text style={styles.label}>Nhiệt độ màu (Color Mode)</Text>
        <View style={styles.modeRow}>
          {LIGHT_MODES.map((opt) => {
            const active = mode === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[
                  styles.modeChip,
                  active && styles.modeChipActive,
                  controlsDisabled && styles.disabled,
                ]}
                disabled={controlsDisabled || pending}
                onPress={() => onChangeLight({ lightOn: true, mode: opt.key })}
              >
                <View style={[styles.swatchDot, { backgroundColor: opt.swatch }]} />
                <Text style={[styles.modeText, active && styles.modeTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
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
    marginBottom: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 12,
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
    lineHeight: 17,
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  section: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionLast: {
    borderBottomWidth: 0,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  valueText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceElevated,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  chipRow: {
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
  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  modeChipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  swatchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  modeTextActive: {
    color: colors.surface,
  },
  disabled: { opacity: 0.5 },
});
