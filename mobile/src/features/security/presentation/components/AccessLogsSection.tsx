import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { navigateToAlertDetail } from '@/navigation/navigationRef';

type LogFilter = 'ALL' | 'SECURITY' | 'CONTROL';

const FILTER_OPTIONS: { key: LogFilter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'SECURITY', label: 'An ninh / Keypad' },
  { key: 'CONTROL', label: 'Điều khiển & Scene' },
];

export function AccessLogsSection() {
  const { deviceCode } = useAuthStore();
  const { accessLogs, logsLoading, logsError, fetchAccessLogs } = useDashboardStore();
  const [filter, setFilter] = useState<LogFilter>('ALL');

  const filteredLogs = useMemo(() => {
    if (filter === 'ALL') return accessLogs;
    if (filter === 'CONTROL') {
      return accessLogs.filter(
        (item) => item.eventType === 'REMOTE_CTRL' || item.eventType === 'SCENE_RUN'
      );
    }
    return accessLogs.filter(
      (item) => item.eventType !== 'REMOTE_CTRL' && item.eventType !== 'SCENE_RUN'
    );
  }, [accessLogs, filter]);

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.sectionTitle}>Nhật ký ra vào & Sự kiện ({filteredLogs.length})</Text>
          <Text style={styles.sectionSub}>
            Chạm từng bản ghi để mở chi tiết cảnh báo và thao tác khẩn cấp.
          </Text>
        </View>
        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={() => void fetchAccessLogs(deviceCode)}
        >
          <Text style={styles.refreshText}>Làm mới</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        {FILTER_OPTIONS.map((opt) => {
          const active = filter === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setFilter(opt.key)}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {logsError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{logsError}</Text>
        </View>
      ) : null}

      <View style={styles.listCard}>
        {logsLoading && accessLogs.length === 0 ? (
          <ActivityIndicator color={colors.textPrimary} style={styles.loader} />
        ) : filteredLogs.length === 0 ? (
          <Text style={styles.emptyText}>Chưa có bản ghi nhật ký phù hợp bộ lọc đã chọn.</Text>
        ) : (
          filteredLogs.slice(0, 20).map((item, idx) => {
            const visibleCount = Math.min(filteredLogs.length, 20);
            const severity = item.isSuccess ? 'INFO' : 'CRITICAL';
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.logRow, idx === visibleCount - 1 && styles.rowLast]}
                onPress={() =>
                  navigateToAlertDetail({
                    alertType: item.eventType,
                    severity,
                    message: item.description,
                    createdAt: item.createdAt,
                    deviceCode,
                  })
                }
              >
                <View style={styles.logMain}>
                  <View style={styles.logTop}>
                    <Text
                      style={[
                        styles.eventType,
                        !item.isSuccess && { color: colors.danger },
                      ]}
                    >
                      {item.eventType}
                    </Text>
                    <Text style={styles.timeText}>
                      {new Date(item.createdAt).toLocaleString()}
                    </Text>
                  </View>
                  <Text style={styles.description}>{item.description}</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: spacing.sm,
  },
  headerTextWrap: { flex: 1 },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 19,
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
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },
  filterChip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  filterChipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterTextActive: {
    color: colors.surface,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderLeftWidth: 3,
    borderLeftColor: colors.danger,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  listCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  loader: {
    marginVertical: 28,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
    paddingVertical: spacing.lg,
    textAlign: 'center',
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  logMain: {
    flex: 1,
  },
  logTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  eventType: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  timeText: {
    fontSize: 12,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  description: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  chevron: {
    fontSize: 18,
    color: colors.textMuted,
    fontWeight: '600',
  },
});
