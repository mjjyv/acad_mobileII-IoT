import React from 'react';
import { StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { colors, radius, spacing } from '@/core/theme/tokens';
import type { ActiveSpike } from '../../domain/sensorSimulator';
import type { DataSourceMode, TelemetrySourceKind } from '../viewmodels/useDashboardStore';

interface SimulationControlBarProps {
  dataSourceMode: DataSourceMode;
  telemetrySource: TelemetrySourceKind;
  autoSpikesEnabled: boolean;
  activeSpike: ActiveSpike | null;
  onChangeMode: (mode: DataSourceMode) => void;
  onToggleAutoSpikes: () => void;
  onTriggerSpike: () => void;
}

const MODE_OPTIONS: { key: DataSourceMode; label: string }[] = [
  { key: 'LIVE_ONLY', label: 'ESP32 Wokwi (Thật)' },
  { key: 'AUTO', label: 'Tự động' },
  { key: 'SIMULATION', label: 'Mô phỏng' },
];

export function SimulationControlBar({
  dataSourceMode,
  telemetrySource,
  autoSpikesEnabled,
  activeSpike,
  onChangeMode,
  onToggleAutoSpikes,
  onTriggerSpike,
}: SimulationControlBarProps) {
  const { width } = useWindowDimensions();
  const isWide = width >= 920;

  const sourceDotColor =
    telemetrySource === 'LIVE_MQTT'
      ? colors.success
      : telemetrySource === 'SIMULATED'
        ? colors.accent
        : colors.textMuted;

  const sourceTitle =
    telemetrySource === 'LIVE_MQTT'
      ? 'Nguồn: ESP32 Live MQTT (Thời gian thực)'
      : telemetrySource === 'SIMULATED'
        ? 'Nguồn: Mô phỏng Random Walk (2.5s/nhịp)'
        : 'Nguồn: Bản ghi PostgreSQL gần nhất';

  const statusDetail = activeSpike
    ? `Đang giả lập đột biến: ${activeSpike.label} (còn ${activeSpike.ticksRemaining} nhịp)`
    : telemetrySource === 'SIMULATED'
      ? autoSpikesEnabled
        ? 'Đang dao động nhẹ quanh mức chuẩn và tự sinh đột biến ngẫu nhiên.'
        : 'Đang dao động nhẹ quanh mức chuẩn (tắt đột biến tự động).'
      : 'Tự động chuyển sang Random Walk khi ESP32 ngừng phát hoặc khi bật Mô phỏng.';

  return (
    <View style={[styles.bar, isWide && styles.barWide]}>
      <View style={[styles.leftInfo, isWide && styles.leftInfoWide]}>
        <View style={styles.titleRow}>
          <View style={[styles.dot, { backgroundColor: sourceDotColor }]} />
          <Text style={styles.title}>{sourceTitle}</Text>
        </View>
        <Text
          style={[
            styles.subtitle,
            activeSpike && { color: colors.danger, fontWeight: '600' },
          ]}
        >
          {statusDetail}
        </Text>
      </View>

      <View style={styles.controlsWrap}>
        <View style={styles.modeGroup}>
          {MODE_OPTIONS.map((opt) => {
            const active = dataSourceMode === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.modeChip, active && styles.modeChipActive]}
                onPress={() => onChangeMode(opt.key)}
              >
                <Text style={[styles.modeText, active && styles.modeTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.actionGroup}>
          <TouchableOpacity
            style={[styles.autoSpikeChip, autoSpikesEnabled && styles.autoSpikeChipActive]}
            onPress={onToggleAutoSpikes}
          >
            <Text
              style={[styles.autoSpikeText, autoSpikesEnabled && styles.autoSpikeTextActive]}
            >
              Đột biến tự động: {autoSpikesEnabled ? 'Bật' : 'Tắt'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.spikeBtn} onPress={onTriggerSpike}>
            <Text style={styles.spikeBtnText}>Gây đột biến ngay</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    marginBottom: spacing.lg,
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 12,
  },
  barWide: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftInfo: {
    width: '100%',
  },
  leftInfoWide: {
    width: 'auto',
    flex: 1,
    minWidth: 260,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 17,
  },
  controlsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    maxWidth: '100%',
  },
  modeGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    padding: 3,
    gap: 2,
    maxWidth: '100%',
  },
  modeChip: {
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  modeChipActive: {
    backgroundColor: colors.surface,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  modeTextActive: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  actionGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    maxWidth: '100%',
  },
  autoSpikeChip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  autoSpikeChipActive: {
    borderColor: colors.textPrimary,
  },
  autoSpikeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  autoSpikeTextActive: {
    color: colors.textPrimary,
  },
  spikeBtn: {
    backgroundColor: colors.accentBg,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  spikeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
  },
});
