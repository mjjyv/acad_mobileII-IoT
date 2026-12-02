import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing } from '@/core/theme/tokens';
import {
  assessDistance,
  assessGasPpm,
  assessPm25,
  assessSoilMoisture,
  assessTemperature,
  assessUpsVoltage,
  type AutomationRule,
  type ChartMetricKey,
  resolveMetricRuleThresholds,
  type SensorTelemetry,
  type ThresholdLevel,
} from '../../domain/entities';

interface SafetyFinding {
  id: string;
  label: string;
  reading: string;
  rule: string;
  level: Exclude<ThresholdLevel, 'normal'>;
  chartMetric?: ChartMetricKey;
}

interface SafetyAlertBannerProps {
  telemetry: SensorTelemetry | null;
  rules?: AutomationRule[];
  onInspectChart: (metric?: ChartMetricKey) => void;
  onOpenRules: () => void;
}

function collectSafetyFindings(
  telemetry: SensorTelemetry,
  rules: AutomationRule[]
): SafetyFinding[] {
  const dynamic = resolveMetricRuleThresholds(rules);

  const checks: {
    id: string;
    label: string;
    reading: string;
    assessment: ReturnType<typeof assessGasPpm>;
    chartMetric?: ChartMetricKey;
  }[] = [
    {
      id: 'gas',
      label: 'Khí Gas / Khói (MQ2)',
      reading: `${telemetry.gasPpm} ppm`,
      assessment: assessGasPpm(telemetry.gasPpm, dynamic.gasPpm),
      chartMetric: 'gasPpm',
    },
    {
      id: 'pm25',
      label: 'Bụi mịn PM2.5',
      reading: `${telemetry.pm25} µg/m³`,
      assessment: assessPm25(telemetry.pm25, dynamic.pm25),
      chartMetric: 'pm25',
    },
    {
      id: 'ups',
      label: 'Nguồn dự phòng UPS',
      reading: `${telemetry.upsVoltage.toFixed(2)} V`,
      assessment: assessUpsVoltage(telemetry.upsVoltage, dynamic.upsVoltage),
      chartMetric: 'upsVoltage',
    },
    {
      id: 'soil',
      label: 'Độ ẩm đất',
      reading: `${telemetry.soilMoisture} %`,
      assessment: assessSoilMoisture(telemetry.soilMoisture, dynamic.soilMoisture),
      chartMetric: 'soilMoisture',
    },
    {
      id: 'temp',
      label: 'Nhiệt độ phòng',
      reading: `${telemetry.temperature.toFixed(1)} °C`,
      assessment: assessTemperature(telemetry.temperature, dynamic.temperature),
      chartMetric: 'temperature',
    },
    {
      id: 'distance',
      label: 'Radar siêu âm HC-SR04',
      reading: `${telemetry.distanceCm.toFixed(0)} cm`,
      assessment: assessDistance(telemetry.distanceCm),
      chartMetric: 'distanceCm',
    },
  ];

  return checks
    .filter((item): item is typeof item & { assessment: { level: Exclude<ThresholdLevel, 'normal'> } } => {
      return item.assessment.level !== 'normal';
    })
    .map((item) => ({
      id: item.id,
      label: item.label,
      reading: item.reading,
      rule: `${item.assessment.statusLabel} · ${item.assessment.ruleCaption}`,
      level: item.assessment.level,
      chartMetric: item.chartMetric,
    }))
    .sort((a, b) => (a.level === b.level ? 0 : a.level === 'danger' ? -1 : 1));
}

export function SafetyAlertBanner({
  telemetry,
  rules = [],
  onInspectChart,
  onOpenRules,
}: SafetyAlertBannerProps) {
  if (!telemetry) {
    return null;
  }

  const findings = collectSafetyFindings(telemetry, rules);

  if (findings.length === 0) {
    return (
      <View style={styles.calmCard}>
        <View style={styles.calmLeft}>
          <View style={styles.calmDot} />
          <View style={styles.calmTextGroup}>
            <Text style={styles.calmTitle}>Môi trường & nguồn điện ổn định</Text>
            <Text style={styles.calmSub}>
              Tất cả chỉ số khí hậu, an toàn và luật tự động đều đang nằm trong ngưỡng chuẩn.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  const hasDanger = findings.some((f) => f.level === 'danger');
  const accentColor = hasDanger ? colors.danger : colors.warning;
  const bgTint = hasDanger ? colors.dangerBg : colors.warningBg;

  return (
    <View
      style={[
        styles.alertCard,
        {
          backgroundColor: bgTint,
          borderColor: accentColor,
          borderLeftColor: accentColor,
        },
      ]}
    >
      <View style={styles.alertHeader}>
        <Text style={[styles.alertTitle, { color: accentColor }]}>
          {hasDanger
            ? `Cảnh báo an toàn (${findings.length} kênh vượt ngưỡng)`
            : `Lưu ý môi trường (${findings.length} kênh tiệm cận ngưỡng)`}
        </Text>
        <TouchableOpacity style={styles.headerLinkBtn} onPress={onOpenRules}>
          <Text style={styles.headerLinkText}>Luật tự động ›</Text>
        </TouchableOpacity>
      </View>

      {findings.map((item, idx) => {
        const itemColor = item.level === 'danger' ? colors.danger : colors.warning;
        return (
          <View
            key={item.id}
            style={[styles.findingRow, idx === findings.length - 1 && styles.findingRowLast]}
          >
            <View style={styles.findingTextWrap}>
              <Text style={styles.findingTitle}>
                {item.label}:{' '}
                <Text style={[styles.findingValue, { color: itemColor }]}>{item.reading}</Text>
              </Text>
              <Text style={styles.findingMeta}>{item.rule}</Text>
            </View>
            {item.chartMetric ? (
              <TouchableOpacity
                style={styles.inspectBtn}
                onPress={() => onInspectChart(item.chartMetric)}
              >
                <Text style={styles.inspectText}>Biểu đồ</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  calmCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    marginBottom: spacing.lg,
  },
  calmLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  calmDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  calmTextGroup: {
    flex: 1,
  },
  calmTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  calmSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  alertCard: {
    borderWidth: 1,
    borderLeftWidth: 3,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: spacing.xs,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  headerLinkBtn: {
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  headerLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  findingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(25, 25, 25, 0.08)',
  },
  findingRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  findingTextWrap: {
    flex: 1,
  },
  findingTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  findingValue: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  findingMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  inspectBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  inspectText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
