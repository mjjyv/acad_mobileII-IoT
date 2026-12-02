import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { MqttConnectionStatus } from '@/core/network/mqttService';
import { colors, radius, spacing } from '@/core/theme/tokens';

interface ConnectionBannerProps {
  mqttStatus: MqttConnectionStatus;
  mqttError: string | null;
  deviceCode: string;
  deviceOnline: boolean;
  onReconnect: () => void;
  onOpenSettings: () => void;
}

export function ConnectionBanner({
  mqttStatus,
  mqttError,
  deviceCode,
  deviceOnline,
  onReconnect,
  onOpenSettings,
}: ConnectionBannerProps) {
  const brokerColor =
    mqttStatus === 'CONNECTED'
      ? colors.success
      : mqttStatus === 'RECONNECTING' || mqttStatus === 'CONNECTING'
        ? colors.warning
        : colors.danger;

  const deviceColor = deviceOnline ? colors.success : colors.danger;

  const brokerLabel =
    mqttStatus === 'CONNECTED'
      ? 'Đã kết nối'
      : mqttStatus === 'RECONNECTING'
        ? 'Đang kết nối lại'
        : mqttStatus === 'CONNECTING'
          ? 'Đang kết nối'
          : 'Ngắt kết nối';

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.badgeGroup}>
          <View style={[styles.dot, { backgroundColor: brokerColor }]} />
          <View>
            <Text style={styles.label}>EMQX Broker WSS</Text>
            <Text style={[styles.value, { color: brokerColor }]}>{brokerLabel}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.badgeGroup}>
          <View style={[styles.dot, { backgroundColor: deviceColor }]} />
          <View>
            <Text style={styles.label}>Thiết bị {deviceCode}</Text>
            <Text style={[styles.value, { color: deviceColor }]}>
              {deviceOnline ? 'Online (LWT)' : 'Offline'}
            </Text>
          </View>
        </View>

        {mqttStatus !== 'CONNECTED' ? (
          <View style={styles.btnGroup}>
            <TouchableOpacity style={styles.retryBtn} onPress={onReconnect}>
              <Text style={styles.retryText}>Thử lại</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.settingsBtn} onPress={onOpenSettings}>
              <Text style={styles.settingsText}>Sửa MQTT</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {mqttError ? (
        <View style={styles.errorRow}>
          <Text style={styles.errorText}>{mqttError}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  divider: { width: 1, height: 28, backgroundColor: colors.border },
  label: { fontSize: 12, color: colors.textSecondary },
  value: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  btnGroup: { flexDirection: 'row', gap: 6 },
  retryBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  retryText: { color: colors.textPrimary, fontSize: 12, fontWeight: '600' },
  settingsBtn: {
    backgroundColor: colors.accentBg,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  settingsText: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  errorRow: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  errorText: {
    fontSize: 13,
    color: colors.warning,
    lineHeight: 18,
  },
});
