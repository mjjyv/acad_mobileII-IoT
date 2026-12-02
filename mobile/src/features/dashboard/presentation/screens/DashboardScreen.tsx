import React, { useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { navigateToSettings } from '@/navigation/navigationRef';
import { isAirPolluted, isGasDanger, isSoilDry, isUpsLow } from '../../domain/entities';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { useDashboardStore } from '../viewmodels/useDashboardStore';

export function DashboardScreen() {
  const { user, apiBaseUrl, mqttWsUrl, mqttUser, mqttPass, deviceCode } = useAuthStore();
  const {
    mqttStatus,
    mqttError,
    device,
    telemetry,
    isFetchingLatest,
    apiError,
    initRealtime,
    refreshLatest,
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

  const metrics = telemetry
    ? [
        { label: 'Nhiệt độ', value: `${telemetry.temperature.toFixed(1)} °C`, alert: telemetry.temperature > 38 },
        { label: 'Độ ẩm không khí', value: `${telemetry.humidity.toFixed(0)} %`, alert: false },
        { label: 'Bụi mịn PM2.5', value: `${telemetry.pm25} µg/m³`, alert: isAirPolluted(telemetry.pm25) },
        { label: 'Khí Gas / Khói (MQ2)', value: `${telemetry.gasPpm} ppm`, alert: isGasDanger(telemetry.gasPpm) },
        { label: 'Độ ẩm đất', value: `${telemetry.soilMoisture} %`, alert: isSoilDry(telemetry.soilMoisture) },
        { label: 'Khoảng cách (HC-SR04)', value: `${telemetry.distanceCm.toFixed(0)} cm`, alert: telemetry.distanceCm < 50 },
        { label: 'Nguồn dự phòng UPS', value: `${telemetry.upsVoltage.toFixed(2)} V`, alert: isUpsLow(telemetry.upsVoltage) },
      ]
    : [];

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={isFetchingLatest}
          onRefresh={() => void refreshLatest(deviceCode)}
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
        <Text style={styles.pageTitle}>Tổng quan kết nối & Hợp đồng dữ liệu</Text>
        <Text style={styles.pageLead}>
          Nền tảng Phase 0 xác nhận luồng truyền thông hai chiều qua EMQX Cloud WSS và đồng bộ
          trạng thái từ thiết bị ESP32 Wokwi.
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

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Bản tin cảm biến đồng bộ trực tiếp</Text>
        <Text style={styles.sectionSub}>
          Số liệu thời gian thực (kéo xuống để làm mới từ máy chủ).
        </Text>

        {metrics.length === 0 ? (
          <Text style={styles.emptyText}>
            Chưa nhận được gói cảm biến. Kiểm tra kết nối Backend hoặc bật mô phỏng Wokwi.
          </Text>
        ) : (
          <View style={styles.listCard}>
            {metrics.map((item, idx) => (
              <View
                key={item.label}
                style={[styles.row, idx === metrics.length - 1 && styles.rowLast]}
              >
                <Text style={styles.rowLabel}>{item.label}</Text>
                <Text
                  style={[
                    styles.rowValue,
                    item.alert && { color: colors.danger },
                  ]}
                >
                  {item.value}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.summaryStrip}>
          <Text style={styles.summaryText}>
            Relay: {device.relayState ? 'Đang bật' : 'Đang tắt'} · An ninh:{' '}
            {device.securityArmed ? 'Đang bảo vệ' : 'Đã tắt'} · Đèn RGB:{' '}
            {device.lightOn ? `${device.lightBrightness}% (${device.lightMode})` : 'Tắt'} · Rèm:{' '}
            {device.shadePercent}%
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Chi tiết kênh kết nối</Text>
        <View style={styles.listCard}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Tài khoản</Text>
            <Text style={styles.rowMeta}>{user?.email || '--'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Máy chủ REST API</Text>
            <Text style={styles.rowMeta} numberOfLines={1}>
              {apiBaseUrl}
            </Text>
          </View>
          <View style={[styles.row, styles.rowLast]}>
            <Text style={styles.rowLabel}>EMQX Broker WSS</Text>
            <Text style={styles.rowMeta} numberOfLines={1}>
              {mqttWsUrl}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.quoteBlock}>
        <Text style={styles.quoteTitle}>Lộ trình các Phase tiếp theo (Áp dụng Editorial UI)</Text>
        <Text style={styles.quoteItem}>
          Phase 1 · Nhóm 3 (Khí hậu) & Nhóm 5 (An toàn môi trường — Gas MQ2, PM2.5, UPS) + Biểu đồ
          SVG + Luật tự động.
        </Text>
        <Text style={styles.quoteItem}>
          Phase 2 · Nhóm 2 (An ninh 2 cửa, Keypad 3x4, Nhật ký & Push 3 trạng thái).
        </Text>
        <Text style={styles.quoteItem}>
          Phase 3 · Nhóm 1 (Đèn Dimming/Màu), Nhóm 4 (Rèm Servo), Nhóm 6 (Smart Scenes) & Ngôi nhà
          2.5D trực quan.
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
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  sectionSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    paddingVertical: spacing.md,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowLabel: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  rowMeta: {
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
    textAlign: 'right',
  },
  summaryStrip: {
    marginTop: spacing.md,
    paddingHorizontal: 4,
  },
  summaryText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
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
    marginBottom: 6,
  },
  quoteItem: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 21,
    marginTop: 6,
  },
});
