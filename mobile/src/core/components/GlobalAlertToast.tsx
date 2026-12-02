import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { navigateToAlertDetail } from '@/navigation/navigationRef';

export function GlobalAlertToast() {
  const insets = useSafeAreaInsets();
  const { device, toastAlert, dismissToastAlert } = useDashboardStore();

  useEffect(() => {
    if (!toastAlert) return;
    const timer = setTimeout(() => {
      dismissToastAlert();
    }, 8500);
    return () => clearTimeout(timer);
  }, [dismissToastAlert, toastAlert]);

  if (!toastAlert) {
    return null;
  }

  const isCritical =
    toastAlert.severity === 'CRITICAL' || toastAlert.severity === 'HIGH';
  const accentColor = isCritical ? colors.danger : colors.warning;
  const bgTint = isCritical ? colors.dangerBg : colors.warningBg;

  return (
    <View style={[styles.overlay, { top: Math.max(insets.top, 8) + 6 }]} pointerEvents="box-none">
      <View
        style={[
          styles.toastCard,
          { backgroundColor: colors.surface, borderColor: accentColor, borderLeftColor: accentColor },
        ]}
      >
        <View style={[styles.tintHeader, { backgroundColor: bgTint }]}>
          <Text style={[styles.toastTag, { color: accentColor }]}>
            {toastAlert.alertType} · {toastAlert.severity}
          </Text>
          <Text style={styles.toastTime}>
            {new Date(toastAlert.createdAt).toLocaleTimeString()}
          </Text>
        </View>

        <View style={styles.toastBodyWrap}>
          <Text style={styles.toastMessage} numberOfLines={2}>
            {toastAlert.message}
          </Text>

          <View style={styles.toastActions}>
            <TouchableOpacity
              style={[styles.detailBtn, { backgroundColor: accentColor }]}
              onPress={() => {
                dismissToastAlert();
                navigateToAlertDetail({
                  alertType: toastAlert.alertType,
                  severity: toastAlert.severity,
                  message: toastAlert.message,
                  createdAt: toastAlert.createdAt,
                  deviceCode: device.deviceCode,
                });
              }}
            >
              <Text style={styles.detailText}>Xem chi tiết</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.closeBtn} onPress={dismissToastAlert}>
              <Text style={styles.closeText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 999,
    alignItems: 'center',
  },
  toastCard: {
    width: '100%',
    maxWidth: 620,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: radius.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  tintHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  toastTag: {
    fontSize: 12,
    fontWeight: '700',
  },
  toastTime: {
    fontSize: 12,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  toastBodyWrap: {
    padding: spacing.md,
    gap: 10,
  },
  toastMessage: {
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 19,
  },
  toastActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  detailBtn: {
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  detailText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '700',
  },
  closeBtn: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  closeText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
});
