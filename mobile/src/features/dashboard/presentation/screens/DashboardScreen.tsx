import React, { useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { navigateToSettings } from '@/navigation/navigationRef';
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

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={isFetchingLatest}
          onRefresh={() => void refreshLatest(deviceCode)}
          tintColor={colors.primary}
        />
      }
    >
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

      <View style={styles.card}>
        <Text style={styles.badge}>LAB 3 • PHASE 0 (CORE & BROKER)</Text>
        <Text style={styles.title}>Hạ tầng Kết nối & Hợp đồng Dữ liệu</Text>
        <Text style={styles.desc}>
          Xác nhận luồng Clean Architecture + MVVM kết nối đồng thời REST API và EMQX Cloud WSS
          (:8084). Kéo xuống để làm mới snapshot.
        </Text>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Tài khoản:</Text>
          <Text style={styles.infoValue}>{user?.email || '--'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>API Endpoint:</Text>
          <Text style={styles.infoValue} numberOfLines={1}>
            {apiBaseUrl}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>EMQX WSS:</Text>
          <Text style={styles.infoValue} numberOfLines={1}>
            {mqttWsUrl}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Nhịp Telemetry cuối:</Text>
          <Text style={[styles.infoValue, { color: colors.success }]}>
            {telemetry?.recordedAt
              ? new Date(telemetry.recordedAt).toLocaleTimeString()
              : 'Đang chờ bản tin...'}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Snapshot Đồng bộ Trực tiếp từ ESP32</Text>
        <Text style={styles.codeText}>
          {telemetry
            ? `Temp=${telemetry.temperature.toFixed(1)}°C | Hum=${telemetry.humidity.toFixed(0)}% | PM2.5=${telemetry.pm25} | Soil=${telemetry.soilMoisture}% | Gas=${telemetry.gasPpm}ppm | Dist=${telemetry.distanceCm.toFixed(0)}cm | UPS=${telemetry.upsVoltage.toFixed(2)}V`
            : 'Chưa nhận được gói cảm biến. Kiểm tra kết nối Backend hoặc bật mô phỏng Wokwi.'}
        </Text>
        <View style={styles.stateChips}>
          <View style={styles.chip}>
            <Text style={styles.chipText}>Relay: {device.relayState ? 'BẬT' : 'TẮT'}</Text>
          </View>
          <View style={styles.chip}>
            <Text style={styles.chipText}>Armed: {device.securityArmed ? 'BẬT' : 'TẮT'}</Text>
          </View>
          <View style={styles.chip}>
            <Text style={styles.chipText}>
              Đèn: {device.lightOn ? `${device.lightBrightness}% (${device.lightMode})` : 'TẮT'}
            </Text>
          </View>
          <View style={styles.chip}>
            <Text style={styles.chipText}>Rèm: {device.shadePercent}%</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Lộ trình Các Phase Tiếp theo</Text>
        <Text style={styles.phaseItem}>
          • Phase 1: Nhóm 3 (Khí hậu) & Nhóm 5 (An toàn môi trường — Gas MQ2, PM2.5, UPS) + Biểu đồ SVG + Rules
        </Text>
        <Text style={styles.phaseItem}>
          • Phase 2: Nhóm 2 (An ninh 2 cửa, Keypad 3x4, Nhật ký & Push 3 trạng thái)
        </Text>
        <Text style={styles.phaseItem}>
          • Phase 3: Nhóm 1 (Đèn Dimming/Màu), Nhóm 4 (Rèm Servo), Nhóm 6 (Smart Scenes) & Ngôi nhà 2.5D
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, paddingBottom: 32 },
  apiErrorBox: {
    backgroundColor: colors.warningBg,
    borderColor: colors.warning,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  apiErrorText: { color: colors.warning, fontSize: 12, fontWeight: '600' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.infoBg,
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    marginBottom: 8,
  },
  title: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
  desc: { fontSize: 12, color: colors.textSecondary, marginTop: 4, marginBottom: spacing.md, lineHeight: 18 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  infoLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  infoValue: { fontSize: 12, color: colors.textPrimary, fontWeight: '700', flex: 1, textAlign: 'right' },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.textPrimary, marginBottom: 8 },
  codeText: {
    backgroundColor: '#0A101F',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    color: colors.primary,
    fontSize: 12,
    lineHeight: 18,
  },
  stateChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.sm },
  chip: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.textPrimary },
  phaseItem: { fontSize: 12, color: colors.textSecondary, marginTop: 6, lineHeight: 18 },
});
