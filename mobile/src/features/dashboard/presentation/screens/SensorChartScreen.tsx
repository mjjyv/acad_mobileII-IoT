import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { type RouteProp, useRoute } from '@react-navigation/native';
import Svg, { Circle, Line, Polygon, Polyline } from 'react-native-svg';
import { extractApiErrorMessage } from '@/core/network/apiClient';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import type { MainTabParamList } from '@/navigation/navigationRef';
import { deviceRepository } from '../../data/deviceRepository';
import {
  type ChartMetricKey,
  isAirPolluted,
  isGasDanger,
  isSoilDry,
  isTempHigh,
  isUpsLow,
  type SensorHistoryPoint,
} from '../../domain/entities';
import { useDashboardStore } from '../viewmodels/useDashboardStore';

interface ChartMetricMeta {
  key: ChartMetricKey;
  label: string;
  unit: string;
  decimals: number;
  lineColor: string;
  thresholdValue?: number;
  thresholdLabel: string;
  isViolation?: (val: number) => boolean;
}

const METRICS: ChartMetricMeta[] = [
  {
    key: 'temperature',
    label: 'Nhiệt độ',
    unit: '°C',
    decimals: 1,
    lineColor: colors.accent,
    thresholdValue: 38,
    thresholdLabel: 'Ngưỡng an toàn ≤ 38 °C',
    isViolation: isTempHigh,
  },
  {
    key: 'humidity',
    label: 'Độ ẩm',
    unit: '%',
    decimals: 0,
    lineColor: colors.textPrimary,
    thresholdLabel: 'Vùng thoải mái 30–85 %',
  },
  {
    key: 'pm25',
    label: 'PM2.5',
    unit: 'µg/m³',
    decimals: 0,
    lineColor: colors.danger,
    thresholdValue: 150,
    thresholdLabel: 'Ngưỡng cảnh báo > 150 µg/m³',
    isViolation: isAirPolluted,
  },
  {
    key: 'gasPpm',
    label: 'Gas / Khói',
    unit: 'ppm',
    decimals: 0,
    lineColor: colors.danger,
    thresholdValue: 600,
    thresholdLabel: 'Ngưỡng báo động > 600 ppm',
    isViolation: isGasDanger,
  },
  {
    key: 'soilMoisture',
    label: 'Độ ẩm đất',
    unit: '%',
    decimals: 0,
    lineColor: colors.success,
    thresholdValue: 30,
    thresholdLabel: 'Ngưỡng tự bật bơm < 30 %',
    isViolation: isSoilDry,
  },
  {
    key: 'upsVoltage',
    label: 'Pin UPS',
    unit: 'V',
    decimals: 2,
    lineColor: colors.warning,
    thresholdValue: 3.3,
    thresholdLabel: 'Ngưỡng pin yếu < 3.30 V',
    isViolation: isUpsLow,
  },
];

const SAMPLE_LIMITS = [20, 30, 60] as const;

export function SensorChartScreen() {
  const route = useRoute<RouteProp<MainTabParamList, 'Charts'>>();
  const { deviceCode } = useAuthStore();
  const { telemetry } = useDashboardStore();

  const [selected, setSelected] = useState<ChartMetricKey>(route.params?.metric ?? 'gasPpm');
  const [sampleLimit, setSampleLimit] = useState<(typeof SAMPLE_LIMITS)[number]>(30);
  const [items, setItems] = useState<SensorHistoryPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chartWidth, setChartWidth] = useState(300);

  useEffect(() => {
    if (route.params?.metric) {
      setSelected(route.params.metric);
    }
  }, [route.params?.metric]);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await deviceRepository.getHistory(deviceCode, sampleLimit);
      setItems([...data].reverse());
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [deviceCode, sampleLimit]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const metricMeta = METRICS.find((m) => m.key === selected) ?? METRICS[0];
  const values = items.map((item) => item[selected]);
  const liveValue = telemetry ? telemetry[selected] : null;

  const rawMin = values.length ? Math.min(...values) : 0;
  const rawMax = values.length ? Math.max(...values) : 0;
  const avgVal = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  const paddingY = Math.max((rawMax - rawMin) * 0.12, metricMeta.decimals === 2 ? 0.1 : 1);
  const yMin = rawMin - paddingY;
  const yMax = rawMax + paddingY;
  const ySpan = yMax - yMin || 1;

  const chartHeight = 200;
  const padX = 14;
  const padY = 16;
  const innerWidth = Math.max(180, chartWidth - padX * 2);
  const innerHeight = chartHeight - padY * 2;

  const coords = values.map((val, idx) => {
    const x =
      values.length === 1
        ? padX + innerWidth / 2
        : padX + (idx / (values.length - 1)) * innerWidth;
    const y = padY + (1 - (val - yMin) / ySpan) * innerHeight;
    return { x, y, val };
  });

  const linePoints = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPoints =
    coords.length > 1
      ? `${coords[0].x.toFixed(1)},${chartHeight - padY} ${linePoints} ${coords[coords.length - 1].x.toFixed(1)},${chartHeight - padY}`
      : '';

  const showThresholdLine =
    metricMeta.thresholdValue !== undefined &&
    metricMeta.thresholdValue >= yMin &&
    metricMeta.thresholdValue <= yMax;

  const thresholdY =
    showThresholdLine && metricMeta.thresholdValue !== undefined
      ? padY + (1 - (metricMeta.thresholdValue - yMin) / ySpan) * innerHeight
      : null;

  const recentSamples = [...items].reverse().slice(0, 5);
  const liveBreached = liveValue !== null && metricMeta.isViolation?.(liveValue);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={styles.editorialHeader}>
        <Text style={styles.metaLine}>
          Phân tích lịch sử · {deviceCode} · {items.length} điểm dữ liệu PostgreSQL
        </Text>
        <Text style={styles.pageTitle}>Biểu đồ Biến thiên Cảm biến</Text>
        <Text style={styles.pageLead}>
          Chọn một trong 6 chỉ số khí hậu hoặc an toàn môi trường để theo dõi xu hướng theo thời
          gian thực và đối chiếu với ngưỡng cảnh báo.
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={styles.chipRowContent}
      >
        {METRICS.map((m) => {
          const active = m.key === selected;
          return (
            <TouchableOpacity
              key={m.key}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setSelected(m.key)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{m.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.toolbarRow}>
        <View style={styles.limitGroup}>
          {SAMPLE_LIMITS.map((limit) => {
            const active = limit === sampleLimit;
            return (
              <TouchableOpacity
                key={limit}
                style={[styles.limitBtn, active && styles.limitBtnActive]}
                onPress={() => setSampleLimit(limit)}
              >
                <Text style={[styles.limitText, active && styles.limitTextActive]}>
                  {limit} mẫu
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={styles.refreshBtn} onPress={() => void loadHistory()}>
          <Text style={styles.refreshText}>Làm mới</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.chartCard}>
        <View style={styles.chartMetaHeader}>
          <View style={styles.chartTitleGroup}>
            <Text style={styles.chartTitle}>
              {metricMeta.label} ({metricMeta.unit})
            </Text>
            <Text style={styles.chartThreshold}>{metricMeta.thresholdLabel}</Text>
          </View>
          {liveValue !== null ? (
            <View style={styles.liveReadingBox}>
              <Text style={styles.liveLabel}>Hiện tại</Text>
              <Text
                style={[
                  styles.liveValue,
                  liveBreached && { color: colors.danger },
                ]}
              >
                {liveValue.toFixed(metricMeta.decimals)} {metricMeta.unit}
              </Text>
            </View>
          ) : null}
        </View>

        <View
          style={styles.svgWrap}
          onLayout={(e) => {
            const measured = Math.floor(e.nativeEvent.layout.width);
            if (measured > 0 && Math.abs(measured - chartWidth) > 2) {
              setChartWidth(measured);
            }
          }}
        >
          {loading ? (
            <ActivityIndicator color={colors.textPrimary} style={styles.loader} />
          ) : values.length === 0 ? (
            <Text style={styles.emptyText}>Chưa có dữ liệu lịch sử trong PostgreSQL.</Text>
          ) : (
            <Svg width={chartWidth} height={chartHeight}>
              <Line
                x1={padX}
                y1={padY}
                x2={chartWidth - padX}
                y2={padY}
                stroke={colors.border}
                strokeDasharray="4,4"
              />
              <Line
                x1={padX}
                y1={chartHeight / 2}
                x2={chartWidth - padX}
                y2={chartHeight / 2}
                stroke={colors.border}
                strokeDasharray="4,4"
              />
              <Line
                x1={padX}
                y1={chartHeight - padY}
                x2={chartWidth - padX}
                y2={chartHeight - padY}
                stroke={colors.border}
              />

              {thresholdY !== null ? (
                <Line
                  x1={padX}
                  y1={thresholdY}
                  x2={chartWidth - padX}
                  y2={thresholdY}
                  stroke={colors.danger}
                  strokeWidth={1.5}
                  strokeDasharray="5,4"
                />
              ) : null}

              {areaPoints ? (
                <Polygon points={areaPoints} fill="rgba(25, 25, 25, 0.04)" />
              ) : null}

              {coords.length > 1 ? (
                <Polyline
                  fill="none"
                  stroke={metricMeta.lineColor}
                  strokeWidth={2.5}
                  points={linePoints}
                />
              ) : null}

              {coords.map((pt, idx) => {
                const isLast = idx === coords.length - 1;
                const violated = metricMeta.isViolation?.(pt.val);
                return (
                  <Circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r={isLast ? 4.5 : 2.5}
                    fill={violated ? colors.danger : metricMeta.lineColor}
                  />
                );
              })}
            </Svg>
          )}
        </View>

        {values.length > 0 ? (
          <>
            <View style={styles.rangeLabels}>
              <Text style={styles.rangeText}>
                {new Date(items[0].recordedAt).toLocaleTimeString()}
              </Text>
              {thresholdY !== null ? (
                <Text style={styles.thresholdInlineText}>
                  Đường đứt đỏ: ngưỡng {metricMeta.thresholdValue} {metricMeta.unit}
                </Text>
              ) : null}
              <Text style={styles.rangeText}>
                {new Date(items[items.length - 1].recordedAt).toLocaleTimeString()}
              </Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Nhỏ nhất</Text>
                <Text style={styles.statVal}>
                  {rawMin.toFixed(metricMeta.decimals)} {metricMeta.unit}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Trung bình</Text>
                <Text style={styles.statVal}>
                  {avgVal.toFixed(metricMeta.decimals)} {metricMeta.unit}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Lớn nhất</Text>
                <Text style={styles.statVal}>
                  {rawMax.toFixed(metricMeta.decimals)} {metricMeta.unit}
                </Text>
              </View>
            </View>
          </>
        ) : null}
      </View>

      {recentSamples.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>5 mẫu ghi nhận mới nhất</Text>
          <View style={styles.listCard}>
            {recentSamples.map((sample, idx) => {
              const val = sample[selected];
              const violated = metricMeta.isViolation?.(val);
              return (
                <View
                  key={sample.id}
                  style={[styles.sampleRow, idx === recentSamples.length - 1 && styles.rowLast]}
                >
                  <Text style={styles.sampleTime}>
                    {new Date(sample.recordedAt).toLocaleString()}
                  </Text>
                  <Text
                    style={[
                      styles.sampleVal,
                      violated && { color: colors.danger },
                    ]}
                  >
                    {val.toFixed(metricMeta.decimals)} {metricMeta.unit}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: {
    padding: spacing.lg,
    paddingBottom: 40,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  editorialHeader: { marginBottom: spacing.lg },
  metaLine: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  pageTitle: {
    fontFamily: typography.serif,
    fontSize: 26,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },
  pageLead: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 21,
  },
  chipScroll: { marginBottom: spacing.md },
  chipRowContent: { gap: 8 },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.surface,
  },
  toolbarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: 10,
  },
  limitGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  limitBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  limitBtnActive: {
    borderColor: colors.textPrimary,
    backgroundColor: colors.surfaceElevated,
  },
  limitText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  limitTextActive: {
    color: colors.textPrimary,
  },
  refreshBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  refreshText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderLeftWidth: 3,
    borderLeftColor: colors.danger,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '600' },
  chartCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.xl,
  },
  chartMetaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: spacing.sm,
  },
  chartTitleGroup: { flex: 1 },
  chartTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  chartThreshold: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  liveReadingBox: {
    alignItems: 'flex-end',
  },
  liveLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  liveValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  svgWrap: {
    width: '100%',
    minHeight: 200,
    justifyContent: 'center',
  },
  loader: {
    marginVertical: 70,
  },
  emptyText: {
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 70,
    fontSize: 14,
  },
  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  rangeText: {
    fontSize: 12,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  thresholdInlineText: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statBox: { alignItems: 'center', flex: 1 },
  statLabel: { fontSize: 12, color: colors.textSecondary },
  statVal: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  sampleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  sampleTime: {
    fontSize: 13,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  sampleVal: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
});
