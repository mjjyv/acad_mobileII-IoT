import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { DoorIcon } from '@/core/components/AppIcons';
import { colors, radius, spacing } from '@/core/theme/tokens';

interface DoorSecurityCardProps {
  door1Open: boolean;
  door2Open: boolean;
  securityArmed: boolean;
  relayState: boolean;
  armedPending: boolean;
  relayPending: boolean;
  controlsDisabled?: boolean;
  isSimulated?: boolean;
  relayReason?: string | null;
  onToggleArmed: (next: boolean) => void;
  onToggleRelay: (next: boolean) => void;
  onToggleSimulatedDoor?: (door: 1 | 2) => void;
  onSilenceIntrusion?: () => void;
}

export function DoorSecurityCard({
  door1Open,
  door2Open,
  securityArmed,
  relayState,
  armedPending,
  relayPending,
  controlsDisabled = false,
  isSimulated = false,
  relayReason = null,
  onToggleArmed,
  onToggleRelay,
  onToggleSimulatedDoor,
  onSilenceIntrusion,
}: DoorSecurityCardProps) {
  const door1Alert = door1Open && securityArmed;
  const door2Alert = door2Open && securityArmed;
  const intrusionActive = door1Alert || door2Alert;

  const doorItems: {
    door: 1 | 2;
    title: string;
    isOpen: boolean;
    isAlert: boolean;
  }[] = [
    { door: 1, title: 'Cửa chính', isOpen: door1Open, isAlert: door1Alert },
    { door: 2, title: 'Cửa sổ', isOpen: door2Open, isAlert: door2Alert },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.headingRow}>
        <DoorIcon size={16} color={colors.textPrimary} />
        <Text style={styles.heading}>Cửa & An ninh</Text>
      </View>

      {controlsDisabled ? (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>
            Thiết bị đang Offline — tạm khóa điều khiển phần cứng.
          </Text>
        </View>
      ) : null}

      {intrusionActive ? (
        <View style={styles.intrusionBanner}>
          <Text style={styles.intrusionTitle}>Báo động xâm nhập — Cửa mở khi đang bảo vệ</Text>
          {onSilenceIntrusion ? (
            <TouchableOpacity style={styles.silenceBtn} onPress={onSilenceIntrusion}>
              <Text style={styles.silenceBtnText}>Tắt báo động</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {doorItems.map((item) => (
        <View key={item.door} style={styles.row}>
          <View style={styles.infoCol}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc}>
              {isSimulated ? 'Chạm nút bên phải để thử mở/đóng' : 'Cảm biến từ thời gian thực'}
            </Text>
          </View>
          <View style={styles.doorRightCol}>
            <Text
              style={[
                styles.doorState,
                item.isAlert && { color: colors.danger },
                item.isOpen && !item.isAlert && { color: colors.warning },
              ]}
            >
              {item.isOpen ? (item.isAlert ? 'Báo động' : 'Mở') : 'Đóng'}
            </Text>
            {isSimulated && onToggleSimulatedDoor ? (
              <TouchableOpacity
                style={[styles.simDoorBtn, item.isOpen && styles.simDoorBtnActive]}
                onPress={() => onToggleSimulatedDoor(item.door)}
              >
                <Text
                  style={[styles.simDoorBtnText, item.isOpen && styles.simDoorBtnTextActive]}
                >
                  {item.isOpen ? 'Đóng thử' : 'Mở thử'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ))}

      <View style={styles.row}>
        <View style={styles.infoCol}>
          <Text style={styles.title}>Bảo vệ an ninh</Text>
          <Text
            style={[
              styles.desc,
              securityArmed && { color: colors.textPrimary, fontWeight: '600' },
            ]}
          >
            {armedPending
              ? 'Đang đồng bộ...'
              : securityArmed
                ? 'Đang bật — cảnh báo khi mở cửa'
                : 'Đang tắt'}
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
          <Text style={styles.title}>Relay tải</Text>
          <Text style={styles.desc}>
            {relayPending
              ? 'Đang đồng bộ...'
              : relayState
                ? relayReason || 'Đang bật'
                : 'Đang tắt · Bơm / Chốt cửa / Còi'}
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
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  heading: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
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
  intrusionBanner: {
    backgroundColor: colors.dangerBg,
    borderLeftWidth: 3,
    borderLeftColor: colors.danger,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  intrusionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
    lineHeight: 17,
  },
  intrusionSub: {
    fontSize: 12,
    color: colors.textPrimary,
    marginTop: 2,
    lineHeight: 17,
  },
  silenceBtn: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: colors.danger,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  silenceBtnText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '700',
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
  doorRightCol: {
    alignItems: 'flex-end',
    gap: 5,
  },
  doorState: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  simDoorBtn: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  simDoorBtnActive: {
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
  },
  simDoorBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  simDoorBtnTextActive: {
    color: colors.accent,
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
