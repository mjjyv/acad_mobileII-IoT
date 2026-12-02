import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { navigateToAlertDetail } from '@/navigation/navigationRef';

export function RecentEventsHeaderButton() {
  const { width } = useWindowDimensions();
  const isCompact = width < 480;

  const {
    device,
    recentAlerts,
    unreadAlertCount,
    markAllAlertsRead,
    clearRecentAlerts,
  } = useDashboardStore();

  const [open, setOpen] = useState(false);

  const handleOpen = () => {
    setOpen(true);
    if (unreadAlertCount > 0) {
      markAllAlertsRead();
    }
  };

  return (
    <>
      <TouchableOpacity
        accessibilityLabel="Sự kiện gần nhất"
        style={[styles.triggerBtn, unreadAlertCount > 0 && styles.triggerBtnUnread]}
        onPress={handleOpen}
      >
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path
            d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"
            stroke={unreadAlertCount > 0 ? colors.danger : colors.textPrimary}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
        {!isCompact ? (
          <Text style={[styles.triggerLabel, unreadAlertCount > 0 && styles.triggerLabelUnread]}>
            Sự kiện
          </Text>
        ) : null}
        {unreadAlertCount > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {unreadAlertCount > 99 ? '99+' : unreadAlertCount}
            </Text>
          </View>
        ) : recentAlerts.length > 0 ? (
          <Text style={styles.countText}>({recentAlerts.length})</Text>
        ) : null}
      </TouchableOpacity>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleCol}>
                <Text style={styles.sheetTitle}>Sự kiện gần nhất ({recentAlerts.length})</Text>
                <Text style={styles.sheetSub}>
                  Tự động lưu cục bộ khi tải lại trang · Chạm bản ghi để xử lý
                </Text>
              </View>
              <View style={styles.sheetActions}>
                {recentAlerts.length > 0 ? (
                  <TouchableOpacity style={styles.clearBtn} onPress={clearRecentAlerts}>
                    <Text style={styles.clearBtnText}>Xóa hết</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity style={styles.closeBtn} onPress={() => setOpen(false)}>
                  <Text style={styles.closeBtnText}>Đóng</Text>
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={styles.listScroll} contentContainerStyle={styles.listContent}>
              {recentAlerts.length === 0 ? (
                <Text style={styles.emptyText}>
                  Chưa có cảnh báo hoặc sự kiện nào được ghi nhận gần đây.
                </Text>
              ) : (
                recentAlerts.map((item, idx) => {
                  const isCritical = item.severity === 'CRITICAL' || item.severity === 'HIGH';
                  return (
                    <TouchableOpacity
                      key={`${item.createdAt}-${item.alertType}-${idx}`}
                      style={[styles.eventRow, idx === recentAlerts.length - 1 && styles.rowLast]}
                      onPress={() => {
                        setOpen(false);
                        navigateToAlertDetail({
                          alertType: item.alertType,
                          severity: item.severity,
                          message: item.message,
                          createdAt: item.createdAt,
                          deviceCode: device.deviceCode,
                        });
                      }}
                    >
                      <View style={styles.eventMain}>
                        <View style={styles.eventTopRow}>
                          <Text
                            style={[
                              styles.eventTag,
                              { color: isCritical ? colors.danger : colors.warning },
                            ]}
                          >
                            {item.alertType} · {item.severity}
                          </Text>
                          <Text style={styles.eventTime}>
                            {new Date(item.createdAt).toLocaleString()}
                          </Text>
                        </View>
                        <Text style={styles.eventMessage}>{item.message}</Text>
                      </View>
                      <Text style={styles.chevron}>›</Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  triggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  triggerBtnUnread: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.danger,
  },
  triggerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  triggerLabelUnread: {
    color: colors.danger,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  badge: {
    backgroundColor: colors.danger,
    borderRadius: radius.full,
    minWidth: 18,
    paddingHorizontal: 5,
    paddingVertical: 1,
    alignItems: 'center',
  },
  badgeText: {
    color: colors.surface,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(25, 25, 25, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '80%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.bg,
  },
  sheetTitleCol: { flex: 1 },
  sheetTitle: {
    fontFamily: typography.serif,
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sheetSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  sheetActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clearBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  closeBtn: {
    backgroundColor: colors.textPrimary,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  closeBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.surface,
  },
  listScroll: {
    maxHeight: 420,
  },
  listContent: {
    paddingHorizontal: spacing.md,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: { borderBottomWidth: 0 },
  eventMain: { flex: 1 },
  eventTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  eventTag: {
    fontSize: 12,
    fontWeight: '700',
  },
  eventTime: {
    fontSize: 12,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  eventMessage: {
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  chevron: {
    fontSize: 18,
    color: colors.textMuted,
    fontWeight: '600',
  },
});
