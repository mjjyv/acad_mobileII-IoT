import React from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/core/theme/tokens';

interface RelayControlCardProps {
  relayState: boolean;
  securityArmed: boolean;
  relayPending: boolean;
  armedPending: boolean;
  onToggleRelay: (value: boolean) => void;
  onToggleArmed: (value: boolean) => void;
}

export function RelayControlCard({
  relayState,
  securityArmed,
  relayPending,
  armedPending,
  onToggleRelay,
  onToggleArmed,
}: RelayControlCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Điều khiển Thiết bị (MQTT QoS 1)</Text>

      <View style={styles.controlRow}>
        <View style={styles.info}>
          <Text style={styles.title}>Relay Tải (Quạt / Còi / Đèn)</Text>
          <Text style={styles.desc}>
            {relayPending
              ? 'Đang chờ ESP32 xác nhận state/relay...'
              : relayState
                ? 'Đang BẬT (Manual / Rule)'
                : 'Đang TẮT'}
          </Text>
        </View>
        <View style={styles.right}>
          {relayPending ? <ActivityIndicator size="small" color={colors.primary} /> : null}
          <Switch
            value={relayState}
            onValueChange={onToggleRelay}
            trackColor={{ false: colors.border, true: colors.primaryDark }}
            thumbColor={relayState ? colors.primary : colors.textSecondary}
          />
        </View>
      </View>

      <View style={styles.separator} />

      <View style={styles.controlRow}>
        <View style={styles.info}>
          <Text style={styles.title}>Chế độ An ninh (Armed)</Text>
          <Text style={styles.desc}>
            {armedPending
              ? 'Đang đồng bộ state/security...'
              : securityArmed
                ? 'ĐANG BẬT BẢO VỆ — Mở cửa sẽ báo động'
                : 'ĐÃ TẮT BẢO VỆ (Chủ nhà ở nhà)'}
          </Text>
        </View>
        <View style={styles.right}>
          {armedPending ? <ActivityIndicator size="small" color={colors.primary} /> : null}
          <Switch
            value={securityArmed}
            onValueChange={onToggleArmed}
            trackColor={{ false: colors.border, true: '#B91C1C' }}
            thumbColor={securityArmed ? colors.danger : colors.textSecondary}
          />
        </View>
      </View>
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
  heading: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  info: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  desc: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
});
