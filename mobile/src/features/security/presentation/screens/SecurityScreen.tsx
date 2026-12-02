import React, { useCallback, useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { DoorSecurityCard } from '@/features/dashboard/presentation/components/DoorSecurityCard';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { AccessLogsSection } from '../components/AccessLogsSection';
import { AutomationRulesSection } from '../components/AutomationRulesSection';
import { KeypadPinSection } from '../components/KeypadPinSection';

export function SecurityScreen() {
  const { deviceCode } = useAuthStore();
  const {
    device,
    telemetry,
    telemetrySource,
    rulesLoading,
    logsLoading,
    armedPending,
    relayPending,
    fetchRules,
    fetchAccessLogs,
    toggleSecurityArmed,
    toggleRelay,
  } = useDashboardStore();

  const refreshAll = useCallback(() => {
    void Promise.all([fetchRules(deviceCode), fetchAccessLogs(deviceCode)]);
  }, [deviceCode, fetchAccessLogs, fetchRules]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={rulesLoading || logsLoading}
          onRefresh={refreshAll}
          tintColor={colors.textPrimary}
        />
      }
    >
      <View style={styles.editorialHeader}>
        <Text style={styles.metaLine}>
          An ninh, Keypad 3x4 & Tự động hóa · {deviceCode}
        </Text>
        <Text style={styles.pageTitle}>An ninh, Keypad & Luật tự động</Text>
        <Text style={styles.pageLead}>
          Kiểm soát trạng thái 2 cửa từ, đổi mã PIN Keypad 3x4, tra cứu nhật ký ra vào và quản trị
          luật tự động hóa theo ngưỡng an toàn.
        </Text>
      </View>

      <View style={styles.sectionBlock}>
        <DoorSecurityCard
          door1Open={telemetry?.door1Open ?? false}
          door2Open={telemetry?.door2Open ?? false}
          securityArmed={device.securityArmed}
          relayState={device.relayState}
          armedPending={armedPending}
          relayPending={relayPending}
          controlsDisabled={!device.isOnline && telemetrySource !== 'SIMULATED'}
          onToggleArmed={(val) => void toggleSecurityArmed(val)}
          onToggleRelay={(val) => void toggleRelay(val)}
        />
      </View>

      <KeypadPinSection />

      <AccessLogsSection />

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
        <Text style={styles.quoteTitle}>Mở rộng tiếp ở Phase 3 (Nhóm 1, 4, 6 & Ngôi nhà 2.5D)</Text>
        <Text style={styles.quoteItem}>
          Điều khiển đèn NeoPixel Dimming/Nhiệt độ màu, Rèm/Cổng Servo 0–100%, 3 Kịch bản 1 chạm
          (Về nhà / Ra ngoài / Ban đêm) và Mô hình Ngôi nhà Trực quan 2.5D.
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
    maxWidth: 760,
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
  sectionBlock: {
    marginBottom: spacing.xl,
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
