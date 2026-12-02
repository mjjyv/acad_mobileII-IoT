import React, { useCallback, useEffect } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { DoorSecurityCard } from '@/features/dashboard/presentation/components/DoorSecurityCard';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { navigateToControls } from '@/navigation/navigationRef';
import { AccessLogsSection } from '../components/AccessLogsSection';
import { AutomationRulesSection } from '../components/AutomationRulesSection';
import { KeypadPinSection } from '../components/KeypadPinSection';

export function SecurityScreen() {
  const { width: windowWidth } = useWindowDimensions();
  const isWideSplit = windowWidth >= 900;

  const { deviceCode } = useAuthStore();
  const {
    device,
    telemetry,
    telemetrySource,
    relayReason,
    rulesLoading,
    logsLoading,
    armedPending,
    relayPending,
    fetchRules,
    fetchAccessLogs,
    toggleSecurityArmed,
    toggleRelay,
    toggleSimulatedDoor,
    silenceIntrusionAlarm,
  } = useDashboardStore();

  const refreshAll = useCallback(() => {
    void Promise.all([fetchRules(deviceCode), fetchAccessLogs(deviceCode)]);
  }, [deviceCode, fetchAccessLogs, fetchRules]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const isSimulated = telemetrySource === 'SIMULATED';

  const doorSecurityBlock = (
    <View style={styles.sectionBlock}>
      <DoorSecurityCard
        door1Open={telemetry?.door1Open ?? false}
        door2Open={telemetry?.door2Open ?? false}
        securityArmed={device.securityArmed}
        relayState={device.relayState}
        armedPending={armedPending}
        relayPending={relayPending}
        controlsDisabled={!device.isOnline && !isSimulated}
        isSimulated={isSimulated}
        relayReason={relayReason}
        onToggleArmed={(val) => void toggleSecurityArmed(val)}
        onToggleRelay={(val) => void toggleRelay(val)}
        onToggleSimulatedDoor={toggleSimulatedDoor}
        onSilenceIntrusion={() => void silenceIntrusionAlarm()}
      />
    </View>
  );

  const edgeCardBlock = (
    <View style={styles.edgeCard}>
      <Text style={styles.edgeTitle}>Cơ chế an toàn tại mạch ESP32 (Read-only)</Text>
      <Text style={styles.edgeSub}>
        Chạy độc lập trên chip ESP32 kể cả khi mất Wi-Fi. Để tùy chỉnh ngưỡng linh hoạt, hãy chỉnh
        Luật tự động hóa ở trên.
      </Text>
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
  );

  const phase3NoteBlock = (
    <TouchableOpacity style={styles.quoteBlock} onPress={navigateToControls}>
      <Text style={styles.quoteTitle}>Điều khiển Đèn, Rèm, Kịch bản & Ngôi nhà 2.5D ›</Text>
      <Text style={styles.quoteItem}>
        Chuyển sang tab Điều khiển để chỉnh độ sáng & nhiệt độ màu NeoPixel, kéo Rèm Servo 0–100%
        và kích hoạt kịch bản Về nhà / Ra ngoài / Ban đêm.
      </Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.container, isWideSplit && styles.containerWide]}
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

      {isWideSplit ? (
        <View style={styles.splitRow}>
          <View style={styles.leftCol}>
            <View style={styles.zoneSecurity}>
              {doorSecurityBlock}
              <KeypadPinSection />
            </View>
            <View style={styles.zoneLogs}>
              <AccessLogsSection />
            </View>
          </View>
          <View style={styles.rightCol}>
            <View style={styles.zoneRules}>
              <AutomationRulesSection />
              {edgeCardBlock}
            </View>
            {phase3NoteBlock}
          </View>
        </View>
      ) : (
        <>
          <View style={styles.zoneSecurity}>
            {doorSecurityBlock}
            <KeypadPinSection />
          </View>
          <View style={styles.zoneRules}>
            <AutomationRulesSection />
            {edgeCardBlock}
          </View>
          <View style={styles.zoneLogs}>
            <AccessLogsSection />
          </View>
          {phase3NoteBlock}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: {
    padding: spacing.lg,
    paddingBottom: 40,
    width: '100%',
    alignSelf: 'center',
  },
  containerWide: {
    width: '90%',
    maxWidth: 1320,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  leftCol: {
    flex: 6,
    minWidth: 0,
  },
  rightCol: {
    flex: 4,
    minWidth: 0,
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
    marginBottom: spacing.lg,
  },
  zoneSecurity: {
    backgroundColor: colors.zoneSafetyBg,
    borderWidth: 1,
    borderColor: colors.zoneSafetyBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  zoneLogs: {
    backgroundColor: colors.zoneRulesBg,
    borderWidth: 1,
    borderColor: colors.zoneRulesBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  zoneRules: {
    backgroundColor: colors.zoneClimateBg,
    borderWidth: 1,
    borderColor: colors.zoneClimateBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  edgeCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  edgeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  edgeSub: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
    marginBottom: 8,
  },
  edgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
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
