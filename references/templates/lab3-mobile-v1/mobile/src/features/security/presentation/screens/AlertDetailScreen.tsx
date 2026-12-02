import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import type { RootStackParamList } from '@/navigation/navigationRef';

type Props = NativeStackScreenProps<RootStackParamList, 'AlertDetail'>;

export function AlertDetailScreen({ route, navigation }: Props) {
  const { alertType, severity, message, createdAt, deviceCode } = route.params;
  const { toggleRelay } = useDashboardStore();

  const isCritical = severity === 'CRITICAL' || severity === 'HIGH';

  return (
    <View style={styles.root}>
      <View style={[styles.card, { borderColor: isCritical ? colors.danger : colors.primary }]}>
        <Text style={[styles.badge, { color: isCritical ? colors.danger : colors.primary }]}>
          {severity} • {deviceCode}
        </Text>
        <Text style={styles.title}>{alertType}</Text>
        <Text style={styles.time}>{new Date(createdAt).toLocaleString()}</Text>
        <Text style={styles.message}>{message}</Text>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionBtnDanger}
            onPress={() => {
              void toggleRelay(false);
              navigation.goBack();
            }}
          >
            <Text style={styles.actionText}>Tắt Relay / Còi báo động</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtnSecondary} onPress={() => navigation.goBack()}>
            <Text style={styles.secondaryText}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    padding: spacing.xl,
  },
  badge: { fontSize: 12, fontWeight: '800', marginBottom: 6 },
  title: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
  time: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  message: {
    fontSize: 15,
    color: colors.textPrimary,
    marginTop: spacing.lg,
    lineHeight: 22,
  },
  actions: { marginTop: spacing.xl, gap: 10 },
  actionBtnDanger: {
    backgroundColor: colors.danger,
    borderRadius: radius.sm,
    paddingVertical: 13,
    alignItems: 'center',
  },
  actionText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  actionBtnSecondary: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.sm,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryText: { color: colors.textPrimary, fontWeight: '700', fontSize: 14 },
});
