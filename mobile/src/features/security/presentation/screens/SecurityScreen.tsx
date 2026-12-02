import React, { useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { AutomationRulesSection } from '../components/AutomationRulesSection';

export function SecurityScreen() {
  const { deviceCode } = useAuthStore();
  const { rulesLoading, fetchRules } = useDashboardStore();

  useEffect(() => {
    void fetchRules(deviceCode);
  }, [deviceCode, fetchRules]);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={rulesLoading}
          onRefresh={() => void fetchRules(deviceCode)}
          tintColor={colors.textPrimary}
        />
      }
    >
      <View style={styles.editorialHeader}>
        <Text style={styles.metaLine}>Tự động hóa 2 tầng · {deviceCode} · Rule Engine + Edge</Text>
        <Text style={styles.pageTitle}>Luật Tự động hóa & An toàn</Text>
        <Text style={styles.pageLead}>
          Cấu hình ngưỡng kích hoạt cho Khí Gas MQ2, Bụi mịn PM2.5, Độ ẩm đất, Nhiệt độ và Nguồn
          dự phòng UPS.
        </Text>
      </View>

      <AutomationRulesSection />

      <View style={styles.edgeCard}>
        <Text style={styles.edgeTitle}>Cơ chế tự động tại thiết bị biên (ESP32 Hysteresis)</Text>
        <View style={styles.edgeRow}>
          <Text style={styles.edgeLabel}>Bơm tưới cây (GPIO 34 → Relay 23)</Text>
          <Text style={styles.edgeValue}>{'Bật < 30% · Tắt ≥ 45%'}</Text>
        </View>
        <View style={styles.edgeRow}>
          <Text style={styles.edgeLabel}>Cảnh báo rò rỉ Gas / Khói (MQ2 VP)</Text>
          <Text style={styles.edgeValue}>{'> 600 ppm (hồi ≤ 450)'}</Text>
        </View>
        <View style={[styles.edgeRow, styles.rowLast]}>
          <Text style={styles.edgeLabel}>Cửa sổ làm nguội Push Server (Upstash)</Text>
          <Text style={styles.edgeValue}>60 giây / luật</Text>
        </View>
      </View>

      <View style={styles.quoteBlock}>
        <Text style={styles.quoteTitle}>Mở rộng tiếp ở Phase 2 (Nhóm 2 · An ninh)</Text>
        <Text style={styles.quoteItem}>
          Đổi mã PIN Keypad 3x4 (4 chữ số), theo dõi trạng thái 2 cửa từ, tra cứu Nhật ký ra vào
          lọc theo sự kiện và nhận Push Notification 3 trạng thái.
        </Text>
      </View>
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
  edgeCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    marginBottom: spacing.xl,
  },
  edgeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  edgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  rowLast: { borderBottomWidth: 0 },
  edgeLabel: {
    fontSize: 13,
    color: colors.textPrimary,
    flex: 1,
  },
  edgeValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  quoteBlock: {
    borderLeftWidth: 2,
    borderLeftColor: colors.textPrimary,
    paddingLeft: spacing.md,
    paddingVertical: 4,
  },
  quoteTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  quoteItem: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
