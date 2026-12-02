import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import type { RootStackParamList } from '@/navigation/navigationRef';

type Props = NativeStackScreenProps<RootStackParamList, 'AlertDetail'>;

export function AlertDetailScreen({ route, navigation }: Props) {
  const { alertType, severity, message, createdAt, deviceCode } = route.params;
  const { device, toggleRelay, toggleSecurityArmed } = useDashboardStore();

  const isCritical = severity === 'CRITICAL' || severity === 'HIGH';
  const accentColor = isCritical ? colors.danger : colors.warning;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={[styles.card, { borderLeftColor: accentColor }]}>
        <Text style={styles.metaLine}>
          {deviceCode} · Mức độ{' '}
          <Text style={[styles.severityText, { color: accentColor }]}>{severity}</Text> ·{' '}
          {new Date(createdAt).toLocaleString()}
        </Text>

        <Text style={styles.title}>{alertType}</Text>
        <Text style={styles.message}>{message}</Text>

        <View style={styles.divider} />

        <View style={styles.stateRow}>
          <Text style={styles.stateLabel}>Relay tải / Còi báo động</Text>
          <Text
            style={[
              styles.stateValue,
              device.relayState && { color: colors.danger },
            ]}
          >
            {device.relayState ? 'Đang bật' : 'Đang tắt'}
          </Text>
        </View>

        <View style={styles.stateRow}>
          <Text style={styles.stateLabel}>Chế độ An ninh (Armed)</Text>
          <Text
            style={[
              styles.stateValue,
              device.securityArmed && { color: colors.success },
            ]}
          >
            {device.securityArmed ? 'Đang bảo vệ' : 'Đã tắt bảo vệ'}
          </Text>
        </View>

        <View style={styles.actions}>
          {device.relayState ? (
            <TouchableOpacity
              style={styles.actionBtnDanger}
              onPress={() => {
                void toggleRelay(false);
                navigation.goBack();
              }}
            >
              <Text style={styles.actionBtnDangerText}>Tắt Relay / Còi báo động</Text>
            </TouchableOpacity>
          ) : null}

          {device.securityArmed ? (
            <TouchableOpacity
              style={styles.actionBtnOutline}
              onPress={() => {
                void toggleSecurityArmed(false);
              }}
            >
              <Text style={styles.actionBtnOutlineText}>Tắt chế độ An ninh (Armed)</Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={device.relayState ? styles.actionBtnSecondary : styles.actionBtnPrimary}
            onPress={() => navigation.goBack()}
          >
            <Text
              style={
                device.relayState ? styles.actionBtnSecondaryText : styles.actionBtnPrimaryText
              }
            >
              {device.relayState ? 'Quay lại' : 'Xác nhận đã kiểm tra'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  container: {
    padding: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: 40,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
    padding: spacing.xl,
  },
  metaLine: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 8,
    fontVariant: ['tabular-nums'],
  },
  severityText: {
    fontWeight: '700',
  },
  title: {
    fontFamily: typography.serif,
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  message: {
    fontSize: 15,
    color: colors.textPrimary,
    marginTop: spacing.md,
    lineHeight: 23,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.lg,
  },
  stateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  stateLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  stateValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  actions: {
    marginTop: spacing.xl,
    gap: 10,
  },
  actionBtnDanger: {
    backgroundColor: colors.danger,
    borderRadius: radius.full,
    paddingVertical: 13,
    alignItems: 'center',
  },
  actionBtnDangerText: {
    color: colors.surface,
    fontWeight: '700',
    fontSize: 14,
  },
  actionBtnPrimary: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingVertical: 13,
    alignItems: 'center',
  },
  actionBtnPrimaryText: {
    color: colors.surface,
    fontWeight: '700',
    fontSize: 14,
  },
  actionBtnOutline: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.textPrimary,
    borderRadius: radius.full,
    paddingVertical: 12,
    alignItems: 'center',
  },
  actionBtnOutlineText: {
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  actionBtnSecondary: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingVertical: 12,
    alignItems: 'center',
  },
  actionBtnSecondaryText: {
    color: colors.textSecondary,
    fontWeight: '600',
    fontSize: 14,
  },
});
