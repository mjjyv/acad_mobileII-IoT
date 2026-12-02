import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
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
    { door: 1, title: 'Cửa chính (Hall 1 · GPIO 25)', isOpen: door1Open, isAlert: door1Alert },
    { door: 2, title: 'Cửa sổ (Hall 2 · GPIO 27)', isOpen: door2Open, isAlert: door2Alert },
  ];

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

      {intrusionActive ? (
        <View style={styles.intrusionBanner}>
          <Text style={styles.intrusionTitle}>
            BÁO ĐỘNG XÂM NHẬP — Phát hiện mở cửa khi đang bảo vệ
          </Text>
          <Text style={styles.intrusionSub}>
            Còi/Đèn tải GPIO 23 đã được kích hoạt để cảnh báo sự cố.
          </Text>
          {onSilenceIntrusion ? (
            <TouchableOpacity style={styles.silenceBtn} onPress={onSilenceIntrusion}>
              <Text style={styles.silenceBtnText}>Tắt báo động & Disarm</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {doorItems.map((item) => (
        <View key={item.door} style={styles.row}>
          <View style={styles.infoCol}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc}>
              {isSimulated
                ? 'Đang giả lập trạng thái công tắc từ — bấm để thử báo động'
                : 'Cảm biến từ trên Wokwi · gạt công tắc để thử'}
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
              {item.isOpen ? (item.isAlert ? 'Mở (Báo động)' : 'Đang mở') : 'Đang đóng'}
            </Text>
            {isSimulated && onToggleSimulatedDoor ? (
              <TouchableOpacity
                style={[styles.simDoorBtn, item.isOpen && styles.simDoorBtnActive]}
                onPress={() => onToggleSimulatedDoor(item.door)}
              >
                <Text
                  style={[styles.simDoorBtnText, item.isOpen && styles.simDoorBtnTextActive]}
                >
                  {item.isOpen ? 'Đóng [Mô phỏng]' : 'Mở [Mô phỏng]'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ))}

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
          <Text style={styles.title}>Relay đa năng (GPIO 23 · Chốt cửa / Bơm / Còi)</Text>
          <Text style={styles.desc}>
            {relayPending
              ? 'Đang chờ ESP32 xác nhận state/relay...'
              : relayState
                ? relayReason || 'Đang bật (Điều khiển / Tự động)'
                : 'Đang tắt · Tự kích khi tưới đất khô, mở chốt 5s hoặc báo động'}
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
