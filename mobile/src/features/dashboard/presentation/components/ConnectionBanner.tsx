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
}

export function ConnectionBanner({
  mqttStatus,
  mqttError,
  deviceCode,
  deviceOnline,
  onReconnect,
}: ConnectionBannerProps) {
  const brokerColor =
    mqttStatus === 'CONNECTED'
      ? colors.success
      : mqttStatus === 'RECONNECTING' || mqttStatus === 'CONNECTING'
        ? colors.warning
        : colors.danger;

  const deviceColor = deviceOnline ? colors.success : colors.danger;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.badgeGroup}>
          <View style={[styles.dot, { backgroundColor: brokerColor }]} />
          <View>
            <Text style={styles.label}>EMQX Broker WSS</Text>
            <Text style={[styles.value, { color: brokerColor }]}>{mqttStatus}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.badgeGroup}>
          <View style={[styles.dot, { backgroundColor: deviceColor }]} />
          <View>
            <Text style={styles.label}>Thiết bị {deviceCode}</Text>
            <Text style={[styles.value, { color: deviceColor }]}>
              {deviceOnline ? 'ONLINE (LWT)' : 'OFFLINE'}
            </Text>
          </View>
        </View>

        {mqttStatus !== 'CONNECTED' ? (
          <TouchableOpacity style={styles.retryBtn} onPress={onReconnect}>
            <Text style={styles.retryText}>Kết nối lại</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {mqttError ? <Text style={styles.errorText}>{mqttError}</Text> : null}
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
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  divider: { width: 1, height: 28, backgroundColor: colors.border },
  label: { fontSize: 11, color: colors.textSecondary },
  value: { fontSize: 12, fontWeight: '800', marginTop: 2 },
  retryBtn: {
    backgroundColor: colors.infoBg,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  retryText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  errorText: {
    marginTop: spacing.sm,
    fontSize: 12,
    color: colors.warning,
  },
});
