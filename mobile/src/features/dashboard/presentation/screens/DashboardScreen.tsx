import React, { useEffect, useState } from 'react';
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
import {
  navigateToAlertDetail,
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
  type ChartMetricKey,
  resolveMetricRuleThresholds,
} from '../../domain/entities';
import { formatRuleSummary } from '../../domain/ruleMeta';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { DoorSecurityCard } from '../components/DoorSecurityCard';
import { SafetyAlertBanner } from '../components/SafetyAlertBanner';
import { SensorCard } from '../components/SensorCard';
import { SimulationControlBar } from '../components/SimulationControlBar';
import { useDashboardStore } from '../viewmodels/useDashboardStore';

export function DashboardScreen() {
  const { width: windowWidth } = useWindowDimensions();
  const isWideSplit = windowWidth >= 900;

  const { mqttWsUrl, mqttUser, mqttPass, deviceCode } = useAuthStore();
  const {
    mqttStatus,
    mqttError,
    device,
    telemetry,
    liveHistory,
    dataSourceMode,
    telemetrySource,
    autoSpikesEnabled,
    activeSpike,
    recentAlerts,
    rules,
    relayPending,
    armedPending,
    relayReason,
    lastLiveMqttAt,
    isFetchingLatest,
    apiError,
    initRealtime,
    refreshLatest,
    fetchRules,
    setDataSourceMode,
    setAutoSpikesEnabled,
    triggerManualSpike,
    toggleRelay,
    toggleSecurityArmed,
    toggleSimulatedDoor,
    silenceIntrusionAlarm,
  } = useDashboardStore();

  const [hoveredZone, setHoveredZone] = useState<'climate' | 'safety' | null>(null);

  const handleReconnect = () => {
    void initRealtime({
      wsUrl: mqttWsUrl,
      username: mqttUser,
      password: mqttPass,
      deviceCode,
    });
  };

  useEffect(() => {
    const intervalMs = mqttStatus === 'CONNECTED' ? 15000 : 5000;
    const timer = setInterval(() => {
      if (mqttStatus === 'CONNECTED' && Date.now() - lastLiveMqttAt < 15000) {
        return;
      }
      void refreshLatest(deviceCode);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [deviceCode, lastLiveMqttAt, mqttStatus, refreshLatest]);

  const handleRefresh = () => {
    void Promise.all([refreshLatest(deviceCode), fetchRules(deviceCode)]);
  };

  const getSeries = (metric: ChartMetricKey): number[] => {
    if (liveHistory.length > 0) {
      return liveHistory.map((pt) => pt[metric]);
    }
    return telemetry ? [telemetry[metric]] : [];
  };

  const activeRules = rules.filter((r) => r.isActive);
  const dynamicRules = resolveMetricRuleThresholds(rules);
  const hardwareLocked = !device.isOnline && telemetrySource !== 'SIMULATED';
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
          Rê chuột lên từng thẻ cảm biến để xem trước sơ đồ biến thiên theo thời gian thực, hoặc chạm
          vào thẻ để mở biểu đồ chi tiết 30 mẫu.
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

      <SimulationControlBar
        dataSourceMode={dataSourceMode}
        telemetrySource={telemetrySource}
        autoSpikesEnabled={autoSpikesEnabled}
        activeSpike={activeSpike}
        onChangeMode={setDataSourceMode}
        onToggleAutoSpikes={() => setAutoSpikesEnabled(!autoSpikesEnabled)}
        onTriggerSpike={() => triggerManualSpike()}
      />

      {apiError ? (
        <View style={styles.apiErrorBox}>
          <Text style={styles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      <SafetyAlertBanner
        telemetry={telemetry}
        rules={rules}
        onInspectChart={(metric) => navigateToCharts(metric)}
        onOpenRules={navigateToSecurity}
      />

      {latestAlert ? (
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.liveAlertStrip}
          onPress={() =>
            navigateToAlertDetail({
              alertType: latestAlert.alertType,
              severity: latestAlert.severity,
              message: latestAlert.message,
              createdAt: latestAlert.createdAt,
              deviceCode: device.deviceCode,
            })
          }
        >
          <Text style={styles.liveAlertTitle}>
            Sự kiện gần nhất ({latestAlert.alertType} ·{' '}
            {new Date(latestAlert.createdAt).toLocaleTimeString()}) · Chạm để xem chi tiết ›
          </Text>
          <Text style={styles.liveAlertBody}>{latestAlert.message}</Text>
        </TouchableOpacity>
      ) : null}

      {!telemetry ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Chưa nhận được gói cảm biến từ ESP32</Text>
          <Text style={styles.emptyText}>
            Bạn có thể bật chế độ Mô phỏng phía trên hoặc chạy mô phỏng Wokwi để xem dữ liệu
            real-time.
          </Text>
        </View>
      ) : (
        <View style={isWideSplit ? styles.splitRow : styles.splitCol}>
          {/* Cột Trái 60% (6/10): Nhóm 3 — Khí hậu & Tưới tiêu tự động */}
          <View
            style={[
              styles.colClimate,
              isWideSplit && styles.colSix,
              hoveredZone === 'climate' && styles.colElevatedZ,
            ]}
          >
            <View style={styles.climateZone}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleWrap}>
                  <Text style={styles.sectionTitle}>Khí hậu & Tưới tiêu tự động (Nhóm 3)</Text>
                  <Text style={styles.sectionSub}>
                    Không gian xanh dịu theo dõi nhiệt độ, độ ẩm không khí và độ ẩm đất. Rê chuột
                    để xem trước biểu đồ xu hướng.
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.sectionLinkBtn}
                  onPress={() => navigateToCharts('temperature')}
                >
                  <Text style={styles.sectionLinkText}>Biểu đồ ›</Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.grid, hoveredZone === 'climate' && styles.gridElevatedZ]}>
                <SensorCard
                  label="Nhiệt độ"
                  hardwareTag="DHT22"
                  valueText={telemetry.temperature.toFixed(1)}
                  unit="°C"
                  decimals={1}
                  assessment={assessTemperature(telemetry.temperature, dynamicRules.temperature)}
                  historyValues={getSeries('temperature')}
                  thresholdValue={dynamicRules.temperature?.threshold ?? 38}
                  previewPlacement="below"
                  previewAlign="left"
                  onHoverChange={(h) => setHoveredZone(h ? 'climate' : null)}
                  onPressChart={() => navigateToCharts('temperature')}
                />
                <SensorCard
                  label="Độ ẩm"
                  hardwareTag="DHT22"
                  valueText={telemetry.humidity.toFixed(0)}
                  unit="%"
                  decimals={0}
                  assessment={assessHumidity(telemetry.humidity)}
                  historyValues={getSeries('humidity')}
                  previewPlacement="below"
                  previewAlign="right"
                  onHoverChange={(h) => setHoveredZone(h ? 'climate' : null)}
                  onPressChart={() => navigateToCharts('humidity')}
                />
                <SensorCard
                  label="Độ ẩm đất"
                  hardwareTag="GPIO 34"
                  valueText={String(telemetry.soilMoisture)}
                  unit="%"
                  decimals={0}
                  assessment={assessSoilMoisture(
                    telemetry.soilMoisture,
                    dynamicRules.soilMoisture
                  )}
                  historyValues={getSeries('soilMoisture')}
                  thresholdValue={dynamicRules.soilMoisture?.threshold ?? 30}
                  previewPlacement="above"
                  previewAlign="left"
                  onHoverChange={(h) => setHoveredZone(h ? 'climate' : null)}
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

              <View style={styles.climateFooter}>
                <Text style={styles.climateFooterTitle}>Trạng thái hoàn thiện Lab 3</Text>
                <Text style={styles.climateFooterBody}>
                  Đã hoàn tất Phase 1 (Nhóm 3 & 5, Random Walk & Hover SVG) và Phase 2 (Nhóm 2:
                  Kiểm soát 2 cửa, Armed/Relay QoS 1, Đổi PIN Keypad 3x4, Nhật ký & Push 3 trạng
                  thái).
                </Text>
              </View>
            </View>
          </View>

          {/* Cột Phải 40% (4/10): Nhóm 5 (An toàn) + An ninh Cửa + Luật tự động */}
          <View
            style={[
              styles.colRight,
              isWideSplit && styles.colFour,
              hoveredZone === 'safety' && styles.colElevatedZ,
            ]}
          >
            {/* Vùng Nhóm 5: Nền cát ấm nhẹ phân biệt rõ */}
            <View
              style={[
                styles.safetyZone,
                hoveredZone === 'safety' && styles.zoneElevatedZ,
              ]}
            >
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleWrap}>
                  <Text style={styles.sectionTitle}>An toàn Môi trường (Nhóm 5)</Text>
                  <Text style={styles.sectionSub}>
                    Cảnh báo sớm Gas MQ2, bụi PM2.5, nguồn UPS và radar vật cản.
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.sectionLinkBtn}
                  onPress={() => navigateToCharts('gasPpm')}
                >
                  <Text style={styles.sectionLinkText}>Lịch sử ›</Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.grid, hoveredZone === 'safety' && styles.gridElevatedZ]}>
                <SensorCard
                  label="Gas / Khói"
                  hardwareTag="MQ2 · VP"
                  valueText={String(telemetry.gasPpm)}
                  unit="ppm"
                  decimals={0}
                  assessment={assessGasPpm(telemetry.gasPpm, dynamicRules.gasPpm)}
                  historyValues={getSeries('gasPpm')}
                  thresholdValue={dynamicRules.gasPpm?.threshold ?? 600}
                  previewPlacement="below"
                  previewAlign="left"
                  onHoverChange={(h) => setHoveredZone(h ? 'safety' : null)}
                  onPressChart={() => navigateToCharts('gasPpm')}
                />
                <SensorCard
                  label="Bụi PM2.5"
                  hardwareTag="GPIO 35"
                  valueText={String(telemetry.pm25)}
                  unit="µg/m³"
                  decimals={0}
                  assessment={assessPm25(telemetry.pm25, dynamicRules.pm25)}
                  historyValues={getSeries('pm25')}
                  thresholdValue={dynamicRules.pm25?.threshold ?? 150}
                  previewPlacement="below"
                  previewAlign="right"
                  onHoverChange={(h) => setHoveredZone(h ? 'safety' : null)}
                  onPressChart={() => navigateToCharts('pm25')}
                />
                <SensorCard
                  label="Nguồn UPS"
                  hardwareTag="GPIO 32"
                  valueText={telemetry.upsVoltage.toFixed(2)}
                  unit="V"
                  decimals={2}
                  assessment={assessUpsVoltage(telemetry.upsVoltage, dynamicRules.upsVoltage)}
                  historyValues={getSeries('upsVoltage')}
                  thresholdValue={dynamicRules.upsVoltage?.threshold ?? 3.3}
                  previewPlacement="above"
                  previewAlign="left"
                  onHoverChange={(h) => setHoveredZone(h ? 'safety' : null)}
                  onPressChart={() => navigateToCharts('upsVoltage')}
                />
                <SensorCard
                  label="Vật cản"
                  hardwareTag="HC-SR04"
                  valueText={telemetry.distanceCm.toFixed(0)}
                  unit="cm"
                  decimals={0}
                  assessment={assessDistance(telemetry.distanceCm)}
                  historyValues={getSeries('distanceCm')}
                  thresholdValue={50}
                  previewPlacement="above"
                  previewAlign="right"
                  onHoverChange={(h) => setHoveredZone(h ? 'safety' : null)}
                  onPressChart={() => navigateToCharts('distanceCm')}
                />
              </View>
            </View>

            <View style={styles.securityWrap}>
              <DoorSecurityCard
                door1Open={telemetry.door1Open}
                door2Open={telemetry.door2Open}
                securityArmed={device.securityArmed}
                relayState={device.relayState}
                armedPending={armedPending}
                relayPending={relayPending}
                controlsDisabled={hardwareLocked}
                isSimulated={telemetrySource === 'SIMULATED'}
                relayReason={relayReason}
                onToggleArmed={(val) => void toggleSecurityArmed(val)}
                onToggleRelay={(val) => void toggleRelay(val)}
                onToggleSimulatedDoor={toggleSimulatedDoor}
                onSilenceIntrusion={() => void silenceIntrusionAlarm()}
              />
            </View>

            {/* Vùng Luật tự động hóa: Nền đá trung tính tách biệt */}
            <View style={styles.rulesZone}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleWrap}>
                  <Text style={styles.sectionTitle}>
                    Luật tự động ({activeRules.length}/{rules.length} đang bật)
                  </Text>
                  <Text style={styles.sectionSub}>
                    Đánh giá real-time trên Server Worker và gửi Push khi vi phạm ngưỡng.
                  </Text>
                </View>
                <TouchableOpacity style={styles.sectionLinkBtn} onPress={navigateToSecurity}>
                  <Text style={styles.sectionLinkText}>Tùy chỉnh ›</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.ruleList}>
                {rules.length === 0 ? (
                  <View style={[styles.ruleRow, styles.rowLast]}>
                    <Text style={styles.ruleEmptyText}>
                      Chưa tải được luật tự động hóa. Chạm "Tùy chỉnh" để kiểm tra hoặc tạo mới.
                    </Text>
                  </View>
                ) : (
                  rules.slice(0, 6).map((rule, idx) => (
                    <View
                      key={rule.id}
                      style={[
                        styles.ruleRow,
                        idx === Math.min(rules.length, 6) - 1 && styles.rowLast,
                      ]}
                    >
                      <Text style={styles.ruleSummaryText}>{formatRuleSummary(rule)}</Text>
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
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: {
    width: '90%',
    alignSelf: 'center',
    paddingVertical: spacing.lg,
    paddingBottom: 48,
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
  splitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  splitCol: {
    flexDirection: 'column',
    gap: 20,
  },
  colClimate: {
    position: 'relative',
    zIndex: 1,
  },
  colRight: {
    gap: 20,
    position: 'relative',
    zIndex: 1,
  },
  colSix: {
    flex: 6,
    minWidth: 0,
  },
  colFour: {
    flex: 4,
    minWidth: 0,
  },
  colElevatedZ: {
    zIndex: 60,
  },
  zoneElevatedZ: {
    zIndex: 60,
  },
  climateZone: {
    backgroundColor: colors.zoneClimateBg,
    borderWidth: 1,
    borderColor: colors.zoneClimateBorder,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  safetyZone: {
    backgroundColor: colors.zoneSafetyBg,
    borderWidth: 1,
    borderColor: colors.zoneSafetyBorder,
    borderRadius: radius.lg,
    padding: spacing.lg,
    position: 'relative',
    zIndex: 2,
  },
  rulesZone: {
    backgroundColor: colors.zoneRulesBg,
    borderWidth: 1,
    borderColor: colors.zoneRulesBorder,
    borderRadius: radius.lg,
    padding: spacing.lg,
    position: 'relative',
    zIndex: 1,
  },
  securityWrap: {
    position: 'relative',
    zIndex: 1,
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
    position: 'relative',
    zIndex: 1,
  },
  gridElevatedZ: {
    zIndex: 90,
  },
  inlineStatusCard: {
    marginTop: 14,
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
    position: 'relative',
    zIndex: 1,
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
  climateFooter: {
    marginTop: spacing.lg,
    borderLeftWidth: 2,
    borderLeftColor: colors.textPrimary,
    paddingLeft: spacing.md,
    paddingVertical: 2,
    position: 'relative',
    zIndex: 1,
  },
  climateFooterTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  climateFooterBody: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 19,
  },
  ruleList: {
    marginTop: 2,
  },
  ruleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.zoneRulesBorder,
  },
  rowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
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
});
