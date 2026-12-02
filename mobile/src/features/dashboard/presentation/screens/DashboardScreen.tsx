import React, { useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import {
  navigateToCharts,
  navigateToSecurity,
  navigateToSettings,
} from '@/navigation/navigationRef';
import {
  assessDistance,
  assessGasPpm,
  assessHumidity,
  assessPm25,
  assessSoilMoisture,
  assessTemperature,
  assessUpsVoltage,
} from '../../domain/entities';
import { formatRuleSummary } from '../../domain/ruleMeta';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { SafetyAlertBanner } from '../components/SafetyAlertBanner';
import { SensorCard } from '../components/SensorCard';
import { useDashboardStore } from '../viewmodels/useDashboardStore';

export function DashboardScreen() {
  const { mqttWsUrl, mqttUser, mqttPass, deviceCode } = useAuthStore();
  const {
    mqttStatus,
    mqttError,
    device,
    telemetry,
    recentAlerts,
    rules,
    isFetchingLatest,
    apiError,
    initRealtime,
    refreshLatest,
    fetchRules,
  } = useDashboardStore();

  const handleReconnect = () => {
    void initRealtime({
      wsUrl: mqttWsUrl,
      username: mqttUser,
      password: mqttPass,
      deviceCode,
    });
  };

  useEffect(() => {
    if (mqttStatus === 'CONNECTED') return;
    const timer = setInterval(() => {
      void refreshLatest(deviceCode);
    }, 5000);
    return () => clearInterval(timer);
  }, [deviceCode, mqttStatus, refreshLatest]);

  const handleRefresh = () => {
    void Promise.all([refreshLatest(deviceCode), fetchRules(deviceCode)]);
  };

  const activeRules = rules.filter((r) => r.isActive);
  const latestAlert = recentAlerts[0];

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={isFetchingLatest}
          onRefresh={handleRefresh}
          tintColor={colors.textPrimary}
        />
      }
    >
      <View style={styles.editorialHeader}>
        <Text style={styles.metaLine}>
          SmartHome IoT · {device.deviceCode} ·{' '}
          {telemetry?.recordedAt
            ? `Cập nhật ${new Date(telemetry.recordedAt).toLocaleTimeString()}`
            : 'Đang chờ bản tin'}
        </Text>
        <Text style={styles.pageTitle}>Giám sát Khí hậu & An toàn Môi trường</Text>
        <Text style={styles.pageLead}>
          Theo dõi trực tiếp 7 kênh cảm biến từ ESP32 Wokwi qua EMQX WSS, phân tích biểu đồ lịch
          sử và thực thi luật tự động hóa theo ngưỡng an toàn.
        </Text>
      </View>

      <ConnectionBanner
        mqttStatus={mqttStatus}
        mqttError={mqttError}
        deviceCode={device.deviceCode}
        deviceOnline={device.isOnline}
        onReconnect={handleReconnect}
        onOpenSettings={navigateToSettings}
      />

      {apiError ? (
        <View style={styles.apiErrorBox}>
          <Text style={styles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      <SafetyAlertBanner
        telemetry={telemetry}
        onInspectChart={(metric) => navigateToCharts(metric)}
        onOpenRules={navigateToSecurity}
      />

      {latestAlert ? (
        <View style={styles.liveAlertStrip}>
          <Text style={styles.liveAlertTitle}>
            Sự kiện MQTT mới ({latestAlert.alertType} ·{' '}
            {new Date(latestAlert.createdAt).toLocaleTimeString()})
          </Text>
          <Text style={styles.liveAlertBody}>{latestAlert.message}</Text>
        </View>
      ) : null}

      {!telemetry ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Chưa nhận được gói cảm biến từ ESP32</Text>
          <Text style={styles.emptyText}>
            Hãy kiểm tra Backend API hoặc mở mô phỏng Wokwi để thiết bị gửi bản tin telemetry mỗi 5
            giây.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleWrap}>
                <Text style={styles.sectionTitle}>Khí hậu & Tưới tiêu tự động (Nhóm 3)</Text>
                <Text style={styles.sectionSub}>
                  Chạm vào từng chỉ số để xem biểu đồ biến thiên lịch sử.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.sectionLinkBtn}
                onPress={() => navigateToCharts('temperature')}
              >
                <Text style={styles.sectionLinkText}>Biểu đồ ›</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.grid}>
              <SensorCard
                label="Nhiệt độ"
                hardwareTag="DHT22"
                valueText={telemetry.temperature.toFixed(1)}
                unit="°C"
                assessment={assessTemperature(telemetry.temperature)}
                onPressChart={() => navigateToCharts('temperature')}
              />
              <SensorCard
                label="Độ ẩm"
                hardwareTag="DHT22"
                valueText={telemetry.humidity.toFixed(0)}
                unit="%"
                assessment={assessHumidity(telemetry.humidity)}
                onPressChart={() => navigateToCharts('humidity')}
              />
              <SensorCard
                label="Độ ẩm đất"
                hardwareTag="GPIO 34"
                valueText={String(telemetry.soilMoisture)}
                unit="%"
                assessment={assessSoilMoisture(telemetry.soilMoisture)}
                onPressChart={() => navigateToCharts('soilMoisture')}
              />
            </View>

            <View style={styles.inlineStatusCard}>
              <View style={styles.inlineStatusLeft}>
                <Text style={styles.inlineStatusLabel}>Relay tải / Bơm tưới (GPIO 23)</Text>
                <Text style={styles.inlineStatusHint}>
                  Tự động bật khi độ ẩm đất {'< 30%'} và tắt khi đạt {'≥ 45%'}
                </Text>
              </View>
              <Text
                style={[
                  styles.inlineStatusValue,
                  device.relayState && { color: colors.success },
                ]}
              >
                {device.relayState ? 'Đang bật' : 'Đang tắt'}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleWrap}>
                <Text style={styles.sectionTitle}>Cảm biến An toàn Môi trường (Nhóm 5)</Text>
                <Text style={styles.sectionSub}>
                  Giám sát khí Gas/Khói MQ2, bụi mịn PM2.5, nguồn UPS và radar vật cản.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.sectionLinkBtn}
                onPress={() => navigateToCharts('gasPpm')}
              >
                <Text style={styles.sectionLinkText}>Lịch sử Gas ›</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.grid}>
              <SensorCard
                label="Gas / Khói"
                hardwareTag="MQ2 · VP"
                valueText={String(telemetry.gasPpm)}
                unit="ppm"
                assessment={assessGasPpm(telemetry.gasPpm)}
                onPressChart={() => navigateToCharts('gasPpm')}
              />
              <SensorCard
                label="Bụi PM2.5"
                hardwareTag="GPIO 35"
                valueText={String(telemetry.pm25)}
                unit="µg/m³"
                assessment={assessPm25(telemetry.pm25)}
                onPressChart={() => navigateToCharts('pm25')}
              />
              <SensorCard
                label="Nguồn UPS"
                hardwareTag="GPIO 32"
                valueText={telemetry.upsVoltage.toFixed(2)}
                unit="V"
                assessment={assessUpsVoltage(telemetry.upsVoltage)}
                onPressChart={() => navigateToCharts('upsVoltage')}
              />
              <SensorCard
                label="Vật cản"
                hardwareTag="HC-SR04"
                valueText={telemetry.distanceCm.toFixed(0)}
                unit="cm"
                assessment={assessDistance(telemetry.distanceCm)}
              />
            </View>
          </View>
        </>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleWrap}>
            <Text style={styles.sectionTitle}>
              Luật tự động hóa ({activeRules.length}/{rules.length} đang bật)
            </Text>
            <Text style={styles.sectionSub}>
              Đánh giá real-time trên Server Worker và gửi Push khi vi phạm ngưỡng.
            </Text>
          </View>
          <TouchableOpacity style={styles.sectionLinkBtn} onPress={navigateToSecurity}>
            <Text style={styles.sectionLinkText}>Tùy chỉnh ›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.listCard}>
          {rules.length === 0 ? (
            <View style={[styles.ruleRow, styles.rowLast]}>
              <Text style={styles.ruleEmptyText}>
                Chưa tải được luật tự động hóa. Chạm "Tùy chỉnh" để kiểm tra hoặc tạo mới.
              </Text>
            </View>
          ) : (
            rules.slice(0, 5).map((rule, idx) => (
              <View
                key={rule.id}
                style={[styles.ruleRow, idx === Math.min(rules.length, 5) - 1 && styles.rowLast]}
              >
                <Text style={styles.ruleSummaryText} numberOfLines={2}>
                  {formatRuleSummary(rule)}
                </Text>
                <Text
                  style={[
                    styles.ruleStateText,
                    { color: rule.isActive ? colors.success : colors.textMuted },
                  ]}
                >
                  {rule.isActive ? 'Bật' : 'Tắt'}
                </Text>
              </View>
            ))
          )}
        </View>
      </View>

      <View style={styles.quoteBlock}>
        <Text style={styles.quoteTitle}>Trạng thái hoàn thiện Lab 3</Text>
        <Text style={styles.quoteItem}>
          Phase 1 đã hoàn tất Nhóm 3 & Nhóm 5 (7 chỉ số thời gian thực, cảnh báo ngưỡng, biểu đồ SVG
          6 kênh và trình quản trị Luật tự động).
        </Text>
        <Text style={styles.quoteItem}>
          Tiếp theo: Phase 2 (An ninh 2 cửa, Keypad 3x4, Nhật ký & Push) và Phase 3 (Chiếu sáng RGB,
          Rèm Servo, Smart Scenes & Ngôi nhà 2.5D).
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
  editorialHeader: {
    marginBottom: spacing.lg,
  },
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
    lineHeight: 32,
  },
  pageLead: {
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 22,
  },
  apiErrorBox: {
    backgroundColor: colors.dangerBg,
    borderLeftWidth: 3,
    borderLeftColor: colors.danger,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  apiErrorText: { color: colors.danger, fontSize: 13, fontWeight: '600' },
  liveAlertStrip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  liveAlertTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.accent,
  },
  liveAlertBody: {
    fontSize: 13,
    color: colors.textPrimary,
    marginTop: 4,
    lineHeight: 19,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 21,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: spacing.md,
  },
  sectionTitleWrap: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 18,
  },
  sectionLinkBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  sectionLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  inlineStatusCard: {
    marginTop: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  inlineStatusLeft: {
    flex: 1,
  },
  inlineStatusLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  inlineStatusHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  inlineStatusValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  ruleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  ruleSummaryText: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 19,
  },
  ruleStateText: {
    fontSize: 13,
    fontWeight: '700',
  },
  ruleEmptyText: {
    fontSize: 13,
    color: colors.textSecondary,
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
    marginTop: 6,
  },
});
