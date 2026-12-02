import React from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/core/theme/tokens';

interface DoorSecurityCardProps {
  door1Open: boolean;
  door2Open: boolean;
  securityArmed: boolean;
  relayState: boolean;
  armedPending: boolean;
  relayPending: boolean;
  controlsDisabled?: boolean;
  onToggleArmed: (next: boolean) => void;
  onToggleRelay: (next: boolean) => void;
}

export function DoorSecurityCard({
  door1Open,
  door2Open,
  securityArmed,
  relayState,
  armedPending,
  relayPending,
  controlsDisabled = false,
  onToggleArmed,
  onToggleRelay,
}: DoorSecurityCardProps) {
  const door1Alert = door1Open && securityArmed;
  const door2Alert = door2Open && securityArmed;

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Kiểm soát Cửa & An ninh (Nhóm 2)</Text>

      {controlsDisabled ? (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>
            ESP32 đang Offline (LWT) — công tắc điều khiển phần cứng tạm khóa cho tới khi Wokwi kết
            nối lại.
          </Text>
        </View>
      ) : null}

      <View style={styles.row}>
        <View style={styles.infoCol}>
          <Text style={styles.title}>Cửa chính (Hall 1 · GPIO 25)</Text>
          <Text style={styles.desc}>Công tắc từ cửa ra vào chính</Text>
        </View>
        <Text
          style={[
            styles.doorState,
            door1Alert && { color: colors.danger },
            door1Open && !door1Alert && { color: colors.warning },
          ]}
        >
          {door1Open ? (door1Alert ? 'Mở (Báo động)' : 'Đang mở') : 'Đang đóng'}
        </Text>
      </View>

      <View style={styles.row}>
        <View style={styles.infoCol}>
          <Text style={styles.title}>Cửa sổ (Hall 2 · GPIO 27)</Text>
          <Text style={styles.desc}>Công tắc từ khu vực cửa sổ</Text>
        </View>
        <Text
          style={[
            styles.doorState,
            door2Alert && { color: colors.danger },
            door2Open && !door2Alert && { color: colors.warning },
          ]}
        >
          {door2Open ? (door2Alert ? 'Mở (Báo động)' : 'Đang mở') : 'Đang đóng'}
        </Text>
      </View>

      <View style={styles.row}>
        <View style={styles.infoCol}>
          <Text style={styles.title}>Chế độ An ninh (Armed)</Text>
          <Text
            style={[
              styles.desc,
              securityArmed && { color: colors.textPrimary, fontWeight: '600' },
            ]}
          >
            {armedPending
              ? 'Đang đồng bộ state/security...'
              : securityArmed
                ? 'Đang bảo vệ — mở cửa sẽ báo động'
                : 'Đã tắt bảo vệ (Chủ nhà ở nhà)'}
          </Text>
        </View>
        <View style={styles.switchWrap}>
          {armedPending ? <ActivityIndicator size="small" color={colors.textPrimary} /> : null}
          <Switch
            value={securityArmed}
            disabled={armedPending || controlsDisabled}
            onValueChange={onToggleArmed}
            trackColor={{ false: colors.border, true: colors.danger }}
            thumbColor={colors.surface}
          />
        </View>
      </View>

      <View style={[styles.row, styles.rowLast]}>
        <View style={styles.infoCol}>
          <Text style={styles.title}>Relay tải / Còi & Đèn (GPIO 23)</Text>
          <Text style={styles.desc}>
            {relayPending
              ? 'Đang chờ ESP32 xác nhận state/relay...'
              : relayState
                ? 'Đang bật (Điều khiển / Tự động)'
                : 'Đang tắt'}
          </Text>
        </View>
        <View style={styles.switchWrap}>
          {relayPending ? <ActivityIndicator size="small" color={colors.textPrimary} /> : null}
          <Switch
            value={relayState}
            disabled={relayPending || controlsDisabled}
            onValueChange={onToggleRelay}
            trackColor={{ false: colors.border, true: colors.textPrimary }}
            thumbColor={colors.surface}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: 4,
  },
  heading: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  offlineBanner: {
    backgroundColor: colors.warningBg,
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
  offlineText: {
    fontSize: 12,
    color: colors.warning,
    fontWeight: '600',
    lineHeight: 17,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  infoCol: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  desc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  doorState: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
