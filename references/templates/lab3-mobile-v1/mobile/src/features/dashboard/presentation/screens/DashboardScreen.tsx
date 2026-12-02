import React, { useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { navigateToSettings, type RootStackParamList } from '@/navigation/navigationRef';
import {
  isAirPolluted,
  isObjectNear,
  isSoilDry,
  isTempHigh,
  isUpsLow,
} from '../../domain/entities';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { RelayControlCard } from '../components/RelayControlCard';
import { SensorCard } from '../components/SensorCard';
import { SmartHomeVisualCard } from '../components/SmartHomeVisualCard';
import { SmartScenesCard } from '../components/SmartScenesCard';
import { useDashboardStore } from '../viewmodels/useDashboardStore';

export function DashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { mqttWsUrl, mqttUser, mqttPass, deviceCode } = useAuthStore();
  const {
    mqttStatus,
    mqttError,
    device,
    telemetry,
    recentAlerts,
    relayPending,
    armedPending,
    scenePending,
    isFetchingLatest,
    apiError,
    initRealtime,
    refreshLatest,
    toggleRelay,
    toggleSecurityArmed,
    runScene,
  } = useDashboardStore();

  const handleReconnect = () => {
    void initRealtime({
      wsUrl: mqttWsUrl,
      username: mqttUser,
      password: mqttPass,
      deviceCode,
    });
  };

  // Fallback REST polling mỗi 5 giây khi MQTT WSS chưa CONNECTED
  useEffect(() => {
    if (mqttStatus === 'CONNECTED') return;
    const timer = setInterval(() => {
      void refreshLatest(deviceCode);
    }, 5000);
    return () => clearInterval(timer);
  }, [deviceCode, mqttStatus, refreshLatest]);

  const latestAlert = recentAlerts[0];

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

      {latestAlert ? (
        <TouchableOpacity
          style={styles.alertBanner}
          onPress={() =>
            navigation.navigate('AlertDetail', {
              alertType: latestAlert.alertType,
              severity: latestAlert.severity,
              message: latestAlert.message,
              createdAt: latestAlert.createdAt,
              deviceCode: device.deviceCode,
            })
          }
        >
          <Text style={styles.alertTitle}>
            🚨 {latestAlert.alertType} ({latestAlert.severity})
          </Text>
          <Text style={styles.alertBody}>{latestAlert.message}</Text>
        </TouchableOpacity>
      ) : null}

      <SmartHomeVisualCard
        relayState={device.relayState}
        securityArmed={device.securityArmed}
        telemetry={telemetry}
        relayPending={relayPending}
        armedPending={armedPending}
        onToggleRelay={() => void toggleRelay(!device.relayState)}
        onToggleArmed={() => void toggleSecurityArmed(!device.securityArmed)}
      />

      <SmartScenesCard
        relayState={device.relayState}
        securityArmed={device.securityArmed}
        scenePending={scenePending}
        onRunScene={(sceneId) => void runScene(sceneId)}
      />

      <RelayControlCard
        relayState={device.relayState}
        securityArmed={device.securityArmed}
        relayPending={relayPending}
        armedPending={armedPending}
        onToggleRelay={(v) => void toggleRelay(v)}
        onToggleArmed={(v) => void toggleSecurityArmed(v)}
      />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Chỉ số Môi trường & Nguồn</Text>
        <Text style={styles.timestamp}>
          {telemetry?.recordedAt
            ? `Cập nhật: ${new Date(telemetry.recordedAt).toLocaleTimeString()}`
            : 'Chờ dữ liệu...'}
        </Text>
      </View>

      <View style={styles.grid}>
        <SensorCard
          title="Nhiệt độ"
          value={telemetry ? telemetry.temperature.toFixed(1) : '--'}
          unit="°C"
          status={telemetry && isTempHigh(telemetry.temperature) ? 'warning' : 'normal'}
          subtitle={telemetry && isTempHigh(telemetry.temperature) ? 'Nhiệt độ cao' : 'Bình thường'}
        />
        <SensorCard
          title="Độ ẩm không khí"
          value={telemetry ? telemetry.humidity.toFixed(1) : '--'}
          unit="%"
          subtitle="DHT22"
        />
        <SensorCard
          title="Bụi mịn PM2.5"
          value={telemetry ? String(telemetry.pm25) : '--'}
          unit="µg/m³"
          status={telemetry && isAirPolluted(telemetry.pm25) ? 'critical' : 'normal'}
          subtitle={
            telemetry && isAirPolluted(telemetry.pm25) ? 'Ô nhiễm (>150)!' : 'Không khí sạch'
          }
        />
        <SensorCard
          title="Độ ẩm đất"
          value={telemetry ? String(telemetry.soilMoisture) : '--'}
          unit="%"
          status={telemetry && isSoilDry(telemetry.soilMoisture) ? 'warning' : 'normal'}
          subtitle={telemetry && isSoilDry(telemetry.soilMoisture) ? 'Đất khô (<30%)' : 'Đủ ẩm'}
        />
        <SensorCard
          title="Khoảng cách (HC-SR04)"
          value={telemetry ? telemetry.distanceCm.toFixed(1) : '--'}
          unit="cm"
          status={telemetry && isObjectNear(telemetry.distanceCm) ? 'warning' : 'normal'}
          subtitle={telemetry && isObjectNear(telemetry.distanceCm) ? 'Có vật thể gần!' : 'An toàn'}
        />
        <SensorCard
          title="Điện áp UPS"
          value={telemetry ? telemetry.upsVoltage.toFixed(2) : '--'}
          unit="V"
          status={telemetry && isUpsLow(telemetry.upsVoltage) ? 'critical' : 'normal'}
          subtitle={telemetry && isUpsLow(telemetry.upsVoltage) ? 'Mất điện (<3.3V)!' : 'Nguồn ổn định'}
        />
      </View>

      <View style={styles.doorCard}>
        <Text style={styles.sectionTitle}>Cảm biến Cửa & Xâm nhập</Text>
        <View style={styles.doorRow}>
          <View
            style={[
              styles.doorBadge,
              { backgroundColor: telemetry?.door1Open ? colors.dangerBg : colors.successBg },
            ]}
          >
            <Text
              style={[
                styles.doorText,
                { color: telemetry?.door1Open ? colors.danger : colors.success },
              ]}
            >
              Cửa chính: {telemetry ? (telemetry.door1Open ? 'ĐANG MỞ' : 'ĐÓNG') : '--'}
            </Text>
          </View>
          <View
            style={[
              styles.doorBadge,
              { backgroundColor: telemetry?.door2Open ? colors.dangerBg : colors.successBg },
            ]}
          >
            <Text
              style={[
                styles.doorText,
                { color: telemetry?.door2Open ? colors.danger : colors.success },
              ]}
            >
              Cửa sau: {telemetry ? (telemetry.door2Open ? 'ĐANG MỞ' : 'ĐÓNG') : '--'}
            </Text>
          </View>
        </View>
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
  alertBanner: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  alertTitle: { color: colors.danger, fontSize: 13, fontWeight: '800' },
  alertBody: { color: colors.textPrimary, fontSize: 13, marginTop: 4 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: colors.textPrimary },
  timestamp: { fontSize: 12, color: colors.textSecondary },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  doorCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  doorRow: { flexDirection: 'row', gap: 10, marginTop: spacing.sm },
  doorBadge: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  doorText: { fontSize: 13, fontWeight: '800' },
});
