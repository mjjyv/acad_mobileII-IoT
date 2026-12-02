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
import {
  useDashboardStore,
  type LogFilter,
} from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { navigateToAlertDetail } from '@/navigation/navigationRef';

const COMPACT_LOG_LIMIT = 5;
const EXPANDED_LOG_LIMIT = 20;

const FILTER_OPTIONS: { key: LogFilter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'SECURITY', label: 'An ninh / Keypad' },
  { key: 'CONTROL', label: 'Điều khiển & Scene' },
];

export function AccessLogsSection() {
  const { deviceCode } = useAuthStore();
  const {
    accessLogs,
    logsLoading,
    logsError,
    logFilter,
    checkedLogIds,
    fetchAccessLogs,
    setLogFilter,
    toggleLogChecked,
  } = useDashboardStore();
  const [expanded, setExpanded] = useState(false);
  const checkedSet = useMemo(() => new Set(checkedLogIds), [checkedLogIds]);

  const filteredLogs = useMemo(() => {
    if (logFilter === 'ALL') return accessLogs;
    if (logFilter === 'CONTROL') {
      return accessLogs.filter(
        (item) => item.eventType === 'REMOTE_CTRL' || item.eventType === 'SCENE_RUN'
      );
    }
    return accessLogs.filter(
      (item) => item.eventType !== 'REMOTE_CTRL' && item.eventType !== 'SCENE_RUN'
    );
  }, [accessLogs, logFilter]);

  const cappedLogs = filteredLogs.slice(0, EXPANDED_LOG_LIMIT);
  const visibleLogs = expanded ? cappedLogs : cappedLogs.slice(0, COMPACT_LOG_LIMIT);
  const hiddenCount = Math.max(0, cappedLogs.length - COMPACT_LOG_LIMIT);
  const checkedInFiltered = filteredLogs.filter((item) => checkedSet.has(item.id)).length;

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.sectionTitle}>Nhật ký ra vào & Sự kiện ({filteredLogs.length})</Text>
          <Text style={styles.sectionSub}>
            Đã kiểm tra {checkedInFiltered}/{filteredLogs.length} bản ghi · Chạm dòng để xem chi
            tiết.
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
          const active = logFilter === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setLogFilter(opt.key)}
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
        ) : visibleLogs.length === 0 ? (
          <Text style={styles.emptyText}>Chưa có bản ghi nhật ký phù hợp bộ lọc đã chọn.</Text>
        ) : (
          <>
            {visibleLogs.map((item, idx) => {
              const isLastRow = idx === visibleLogs.length - 1 && hiddenCount === 0;
              const severity = item.isSuccess ? 'INFO' : 'CRITICAL';
              const isChecked = checkedSet.has(item.id);
              return (
                <View key={item.id} style={[styles.logRow, isLastRow && styles.rowLast]}>
                  <TouchableOpacity
                    style={[styles.logMain, isChecked && styles.logCheckedMuted]}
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
                    <Text style={styles.description} numberOfLines={2}>
                      {item.description}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.checkBtn, isChecked && styles.checkBtnActive]}
                    onPress={() => toggleLogChecked(item.id)}
                  >
                    <Text style={[styles.checkBtnText, isChecked && styles.checkBtnTextActive]}>
                      {isChecked ? '✓ Đã kiểm tra' : 'Đánh dấu'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
            {hiddenCount > 0 ? (
              <TouchableOpacity
                style={styles.expandBtn}
                onPress={() => setExpanded((prev) => !prev)}
              >
                <Text style={styles.expandBtnText}>
                  {expanded ? 'Thu gọn danh sách' : `Xem thêm (${hiddenCount} bản ghi gần đây)`}
                </Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 0,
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
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  expandBtn: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 11,
    alignItems: 'center',
  },
  expandBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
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
  logCheckedMuted: {
    opacity: 0.65,
  },
  checkBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  checkBtnActive: {
    backgroundColor: colors.successBg,
    borderColor: colors.success,
  },
  checkBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  checkBtnTextActive: {
    color: colors.success,
  },
});
