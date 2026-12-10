import React, { useEffect, useState } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  BatteryIcon,
  DropletIcon,
  FlameIcon,
  PowerIcon,
  RadarIcon,
  ShieldIcon,
  SlidersIcon,
  SproutIcon,
  ThermometerIcon,
  WindIcon,
  ZapIcon,
} from '@/core/components/AppIcons';
import {
  getWebNotificationPermission,
  requestWebNotificationPermission,
  type WebPermissionStatus,
} from '@/core/services/pushNotificationService';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import {
  navigateToAlertDetail,
  navigateToCharts,
  navigateToSecurity,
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
import { DoorSecurityCard } from '../components/DoorSecurityCard';
import { SafetyAlertBanner } from '../components/SafetyAlertBanner';
import { SensorCard } from '../components/SensorCard';
import { useDashboardStore } from '../viewmodels/useDashboardStore';

export function DashboardScreen() {
  const { width: windowWidth } = useWindowDimensions();
  const isWideSplit = windowWidth >= 900;

  const { deviceCode } = useAuthStore();
  const {
    mqttStatus,
    mqttError,
    device,
    telemetry,
    liveHistory,
    telemetrySource,
    activeSpike,
    recentAlerts,
    rules,
    relayPending,
    armedPending,
    relayReason,
    lastLiveMqttAt,
    isFetchingLatest,
    apiError,
    refreshLatest,
    fetchRules,
    toggleRelay,
    toggleSecurityArmed,
    toggleSimulatedDoor,
    silenceIntrusionAlarm,
  } = useDashboardStore();

  const [hoveredZone, setHoveredZone] = useState<'climate' | 'safety' | null>(null);
  const [webNotifPerm, setWebNotifPerm] = useState<WebPermissionStatus>(() =>
    getWebNotificationPermission()
  );

  useEffect(() => {
    const intervalMs = mqttStatus === 'CONNECTED' ? 10000 : 3000;
    const timer = setInterval(() => {
      if (mqttStatus === 'CONNECTED' && Date.now() - lastLiveMqttAt < 8000) {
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
        <Text style={styles.pageTitle}>Giám sát</Text>
        <View style={styles.headerMetaRight}>
          {Platform.OS === 'web' && webNotifPerm === 'default' ? (
            <TouchableOpacity
              style={styles.enableNotifPill}
              onPress={() => void requestWebNotificationPermission().then(setWebNotifPerm)}
            >
              <Text style={styles.enableNotifText}>Bật thông báo trình duyệt</Text>
            </TouchableOpacity>
          ) : null}
          <Text style={styles.metaLine}>
            {telemetry?.recordedAt
              ? `Cập nhật ${new Date(telemetry.recordedAt).toLocaleTimeString()}`
              : 'Đang chờ dữ liệu'}
            {telemetrySource === 'SIMULATED' ? ' · Mô phỏng' : ''}
          </Text>
        </View>
      </View>

      {activeSpike ? (
        <View style={styles.spikeStrip}>
          <ZapIcon size={14} color={colors.danger} />
          <Text style={styles.spikeStripText}>
            Đang giả lập: {activeSpike.label} ({activeSpike.ticksRemaining} nhịp)
          </Text>
        </View>
      ) : null}

      {mqttError || apiError ? (
        <View style={styles.apiErrorBox}>
          <Text style={styles.apiErrorText}>{mqttError || apiError}</Text>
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
          <Text style={styles.emptyTitle}>Chưa có dữ liệu cảm biến</Text>
          <Text style={styles.emptyText}>
            Chọn nguồn Mô phỏng trên thanh điều hướng hoặc khởi chạy ESP32 để xem trực tiếp.
          </Text>
        </View>
      ) : (
        <View style={isWideSplit ? styles.splitRow : styles.splitCol}>
          {/* Cột Trái 60%: Khí hậu & Tưới tiêu */}
          <View
            style={[
              styles.colClimate,
              isWideSplit && styles.colSix,
              hoveredZone === 'climate' && styles.colElevatedZ,
            ]}
          >
            <View style={styles.climateZone}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <SproutIcon size={17} color={colors.success} />
                  <Text style={styles.sectionTitle}>Khí hậu & Tưới tiêu</Text>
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
                  icon={<ThermometerIcon size={14} color={colors.textPrimary} />}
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
                  icon={<DropletIcon size={14} color={colors.textPrimary} />}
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
                  icon={<SproutIcon size={14} color={colors.textPrimary} />}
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
                  <View style={styles.inlineTitleRow}>
                    <PowerIcon
                      size={14}
                      color={device.relayState ? colors.success : colors.textSecondary}
                    />
                    <Text style={styles.inlineStatusLabel}>Bơm tưới / Relay</Text>
                  </View>
                  <Text style={styles.inlineStatusHint}>
                    Tự bật {'< 30%'} · Tự tắt {'≥ 45%'}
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
          </View>

          {/* Cột Phải 40%: An toàn + Cửa & An ninh + Luật tự động */}
          <View
            style={[
              styles.colRight,
              isWideSplit && styles.colFour,
              hoveredZone === 'safety' && styles.colElevatedZ,
            ]}
          >
            <View
              style={[
                styles.safetyZone,
                hoveredZone === 'safety' && styles.zoneElevatedZ,
              ]}
            >
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <ShieldIcon size={17} color={colors.accent} />
                  <Text style={styles.sectionTitle}>An toàn môi trường</Text>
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
                  hardwareTag="MQ2"
                  icon={<FlameIcon size={14} color={colors.textPrimary} />}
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
                  hardwareTag="ADC"
                  icon={<WindIcon size={14} color={colors.textPrimary} />}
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
                  hardwareTag="ADC"
                  icon={<BatteryIcon size={14} color={colors.textPrimary} />}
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
                  icon={<RadarIcon size={14} color={colors.textPrimary} />}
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

            <View style={styles.rulesZone}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <SlidersIcon size={16} color={colors.textPrimary} />
                  <Text style={styles.sectionTitle}>
                    Luật tự động ({activeRules.length}/{rules.length})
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },
  headerMetaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  enableNotifPill: {
    backgroundColor: colors.accentBg,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  enableNotifText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent,
  },
  metaLine: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  pageTitle: {
    fontFamily: typography.serif,
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  spikeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerBg,
    borderLeftWidth: 3,
    borderLeftColor: colors.danger,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    marginBottom: spacing.md,
  },
  spikeStripText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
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
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.md,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  inlineTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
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
