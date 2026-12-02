import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { extractApiErrorMessage } from '@/core/network/apiClient';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { deviceRepository, type HistoryItemDto } from '../../data/deviceRepository';

type MetricKey = 'temperature' | 'humidity' | 'pm25' | 'soilMoisture' | 'upsVoltage';

const METRICS: { key: MetricKey; label: string; unit: string; color: string }[] = [
  { key: 'temperature', label: 'Nhiệt độ', unit: '°C', color: '#F59E0B' },
  { key: 'humidity', label: 'Độ ẩm', unit: '%', color: '#38BDF8' },
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', color: '#EF4444' },
  { key: 'soilMoisture', label: 'Độ ẩm đất', unit: '%', color: '#22C55E' },
  { key: 'upsVoltage', label: 'UPS', unit: 'V', color: '#A855F7' },
];

export function SensorChartScreen() {
  const { deviceCode } = useAuthStore();
  const [selected, setSelected] = useState<MetricKey>('pm25');
  const [items, setItems] = useState<HistoryItemDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await deviceRepository.getHistory(deviceCode, 30);
      setItems([...data].reverse());
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [deviceCode]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const metricMeta = METRICS.find((m) => m.key === selected) ?? METRICS[0];
  const values = items.map((item) => item[selected]);
  const minVal = values.length ? Math.min(...values) : 0;
  const maxVal = values.length ? Math.max(...values) : 0;
  const avgVal = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

  const chartWidth = Dimensions.get('window').width - spacing.lg * 4;
  const chartHeight = 190;
  const pad = 16;
  const range = maxVal - minVal || 1;

  const points = values
    .map((val, idx) => {
      const x =
        values.length === 1
          ? chartWidth / 2
          : pad + (idx / (values.length - 1)) * (chartWidth - pad * 2);
      const y = chartHeight - pad - ((val - minVal) / range) * (chartHeight - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Biểu đồ Lịch sử ({deviceCode})</Text>
        <TouchableOpacity style={styles.refreshBtn} onPress={() => void loadHistory()}>
          <Text style={styles.refreshText}>Làm mới</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        {METRICS.map((m) => {
          const active = m.key === selected;
          return (
            <TouchableOpacity
              key={m.key}
              style={[styles.chip, active && { borderColor: m.color, backgroundColor: colors.surfaceElevated }]}
              onPress={() => setSelected(m.key)}
            >
              <Text style={[styles.chipText, active && { color: m.color }]}>{m.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.chartCard}>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 70 }} />
        ) : values.length === 0 ? (
          <Text style={styles.emptyText}>Chưa có dữ liệu lịch sử trong PostgreSQL.</Text>
        ) : (
          <>
            <Svg width={chartWidth} height={chartHeight}>
              <Line
                x1={pad}
                y1={pad}
                x2={chartWidth - pad}
                y2={pad}
                stroke={colors.border}
                strokeDasharray="4,4"
              />
              <Line
                x1={pad}
                y1={chartHeight / 2}
                x2={chartWidth - pad}
                y2={chartHeight / 2}
                stroke={colors.border}
                strokeDasharray="4,4"
              />
              <Line
                x1={pad}
                y1={chartHeight - pad}
                x2={chartWidth - pad}
                y2={chartHeight - pad}
                stroke={colors.border}
              />
              <Polyline
                fill="none"
                stroke={metricMeta.color}
                strokeWidth="3"
                points={points}
              />
              {values.map((val, idx) => {
                const x =
                  values.length === 1
                    ? chartWidth / 2
                    : pad + (idx / (values.length - 1)) * (chartWidth - pad * 2);
                const y = chartHeight - pad - ((val - minVal) / range) * (chartHeight - pad * 2);
                return (
                  <Circle key={idx} cx={x} cy={y} r={3} fill={metricMeta.color} />
                );
              })}
            </Svg>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Nhỏ nhất</Text>
                <Text style={styles.statVal}>
                  {minVal.toFixed(1)} {metricMeta.unit}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Trung bình</Text>
                <Text style={[styles.statVal, { color: metricMeta.color }]}>
                  {avgVal.toFixed(1)} {metricMeta.unit}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Lớn nhất</Text>
                <Text style={styles.statVal}>
                  {maxVal.toFixed(1)} {metricMeta.unit}
                </Text>
              </View>
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
  refreshBtn: {
    backgroundColor: colors.infoBg,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  refreshText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  chipScroll: { marginBottom: spacing.md },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
  },
  chipText: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' },
  chartCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  emptyText: {
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 60,
    fontSize: 13,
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
  statLabel: { fontSize: 11, color: colors.textSecondary },
  statVal: { fontSize: 15, fontWeight: '800', color: colors.textPrimary, marginTop: 4 },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: '600' },
});
