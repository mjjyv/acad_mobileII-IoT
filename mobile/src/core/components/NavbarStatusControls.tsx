import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import {
  type DataSourceMode,
  useDashboardStore,
} from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { navigateToSettings } from '@/navigation/navigationRef';
import { ChevronDownIcon, CpuIcon, WifiIcon, ZapIcon } from './AppIcons';

const MODE_OPTIONS: { key: DataSourceMode; label: string; shortLabel: string; desc: string }[] = [
  {
    key: 'AUTO',
    label: 'Tự động',
    shortLabel: 'Tự động',
    desc: 'Ưu tiên ESP32 thật, tự mô phỏng khi Offline',
  },
  {
    key: 'LIVE_ONLY',
    label: 'ESP32 thật',
    shortLabel: 'ESP32',
    desc: 'Chỉ nhận bản tin từ thiết bị qua MQTT',
  },
  {
    key: 'SIMULATION',
    label: 'Mô phỏng',
    shortLabel: 'Mô phỏng',
    desc: 'Dao động Random Walk & đột biến thử nghiệm',
  },
];

export function NavbarStatusControls() {
  const { width } = useWindowDimensions();
  const isCompact = width < 680;
  const [openMenu, setOpenMenu] = useState<'none' | 'connection' | 'source'>('none');

  const { mqttWsUrl, mqttUser, mqttPass, deviceCode } = useAuthStore();
  const {
    mqttStatus,
    mqttError,
    device,
    dataSourceMode,
    telemetrySource,
    autoSpikesEnabled,
    activeSpike,
    initRealtime,
    setDataSourceMode,
    setAutoSpikesEnabled,
    triggerManualSpike,
  } = useDashboardStore();

  const wssColor =
    mqttStatus === 'CONNECTED'
      ? colors.success
      : mqttStatus === 'CONNECTING' || mqttStatus === 'RECONNECTING'
        ? colors.warning
        : colors.danger;

  const wssLabel =
    mqttStatus === 'CONNECTED'
      ? 'Đã kết nối'
      : mqttStatus === 'CONNECTING'
        ? 'Đang kết nối'
        : mqttStatus === 'RECONNECTING'
          ? 'Đang thử lại'
          : 'Ngắt kết nối';

  const deviceColor = device.isOnline ? colors.success : colors.danger;

  const sourceDotColor =
    telemetrySource === 'LIVE_MQTT'
      ? colors.success
      : telemetrySource === 'SIMULATED'
        ? colors.accent
        : colors.textMuted;

  const currentMode = MODE_OPTIONS.find((m) => m.key === dataSourceMode) ?? MODE_OPTIONS[0];

  const handleReconnect = () => {
    setOpenMenu('none');
    void initRealtime({
      wsUrl: mqttWsUrl,
      username: mqttUser,
      password: mqttPass,
      deviceCode,
    });
  };

  return (
    <View style={styles.row}>
      {/* Pill 1: EMQX Broker WSS */}
      <TouchableOpacity
        activeOpacity={0.75}
        style={[styles.pill, isCompact && styles.pillCompact]}
        onPress={() => setOpenMenu('connection')}
      >
        <WifiIcon size={13} color={wssColor} />
        <View style={[styles.dot, { backgroundColor: wssColor }]} />
        {!isCompact ? <Text style={styles.pillText}>WSS</Text> : null}
      </TouchableOpacity>

      {/* Pill 2: Thiết bị ESP32_SH_01 */}
      <TouchableOpacity
        activeOpacity={0.75}
        style={[styles.pill, isCompact && styles.pillCompact]}
        onPress={() => setOpenMenu('connection')}
      >
        <CpuIcon size={13} color={deviceColor} />
        <View style={[styles.dot, { backgroundColor: deviceColor }]} />
        <Text style={styles.pillText} numberOfLines={1}>
          {isCompact ? 'ESP32' : device.deviceCode}
        </Text>
      </TouchableOpacity>

      {/* Pill 3: Dropdown Nguồn */}
      <TouchableOpacity
        activeOpacity={0.75}
        style={[
          styles.pill,
          styles.sourcePill,
          isCompact && styles.pillCompact,
          activeSpike && styles.sourcePillAlert,
        ]}
        onPress={() => setOpenMenu('source')}
      >
        <View style={[styles.dot, { backgroundColor: sourceDotColor }]} />
        <Text style={styles.pillText} numberOfLines={1}>
          {isCompact ? currentMode.shortLabel : `Nguồn: ${currentMode.shortLabel}`}
        </Text>
        <ChevronDownIcon size={12} color={colors.textSecondary} />
      </TouchableOpacity>

      {/* Modal chi tiết EMQX WSS & ESP32 */}
      <Modal
        visible={openMenu === 'connection'}
        transparent
        animationType="fade"
        onRequestClose={() => setOpenMenu('none')}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpenMenu('none')}>
          <Pressable style={styles.popover} onPress={() => {}}>
            <View style={styles.popoverHeader}>
              <Text style={styles.popoverTitle}>Trạng thái kết nối</Text>
              <TouchableOpacity onPress={() => setOpenMenu('none')}>
                <Text style={styles.closeText}>Đóng</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.statusItem}>
              <View style={styles.statusLeft}>
                <WifiIcon size={15} color={wssColor} />
                <View>
                  <Text style={styles.statusLabel}>EMQX Broker WSS</Text>
                  <Text style={styles.statusSub}>{mqttWsUrl}</Text>
                </View>
              </View>
              <Text style={[styles.statusValue, { color: wssColor }]}>{wssLabel}</Text>
            </View>

            <View style={[styles.statusItem, styles.statusItemLast]}>
              <View style={styles.statusLeft}>
                <CpuIcon size={15} color={deviceColor} />
                <View>
                  <Text style={styles.statusLabel}>Thiết bị {device.deviceCode}</Text>
                  <Text style={styles.statusSub}>Trạng thái LWT thời gian thực</Text>
                </View>
              </View>
              <Text style={[styles.statusValue, { color: deviceColor }]}>
                {device.isOnline ? 'Online' : 'Offline'}
              </Text>
            </View>

            {mqttError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{mqttError}</Text>
              </View>
            ) : null}

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.secondaryBtn} onPress={handleReconnect}>
                <Text style={styles.secondaryBtnText}>Kết nối lại</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  setOpenMenu('none');
                  navigateToSettings();
                }}
              >
                <Text style={styles.primaryBtnText}>Cài đặt</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal Dropdown Nguồn dữ liệu & Mô phỏng */}
      <Modal
        visible={openMenu === 'source'}
        transparent
        animationType="fade"
        onRequestClose={() => setOpenMenu('none')}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpenMenu('none')}>
          <Pressable style={styles.popover} onPress={() => {}}>
            <View style={styles.popoverHeader}>
              <Text style={styles.popoverTitle}>Nguồn dữ liệu</Text>
              <TouchableOpacity onPress={() => setOpenMenu('none')}>
                <Text style={styles.closeText}>Đóng</Text>
              </TouchableOpacity>
            </View>

            {MODE_OPTIONS.map((opt) => {
              const selected = dataSourceMode === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.optionRow, selected && styles.optionRowActive]}
                  onPress={() => {
                    setDataSourceMode(opt.key);
                  }}
                >
                  <View style={styles.optionLeft}>
                    <Text style={[styles.optionTitle, selected && styles.optionTitleActive]}>
                      {opt.label}
                    </Text>
                    <Text style={styles.optionDesc}>{opt.desc}</Text>
                  </View>
                  <View style={[styles.radio, selected && styles.radioActive]}>
                    {selected ? <View style={styles.radioInner} /> : null}
                  </View>
                </TouchableOpacity>
              );
            })}

            <View style={styles.simDivider} />

            {activeSpike ? (
              <View style={styles.spikeBanner}>
                <Text style={styles.spikeBannerText}>
                  Đang đột biến: {activeSpike.label} ({activeSpike.ticksRemaining} nhịp)
                </Text>
              </View>
            ) : null}

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.secondaryBtn, autoSpikesEnabled && styles.toggleOnBtn]}
                onPress={() => setAutoSpikesEnabled(!autoSpikesEnabled)}
              >
                <Text
                  style={[
                    styles.secondaryBtnText,
                    autoSpikesEnabled && styles.toggleOnText,
                  ]}
                >
                  Đột biến tự động: {autoSpikesEnabled ? 'Bật' : 'Tắt'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.spikeBtn}
                onPress={() => {
                  triggerManualSpike();
                  setOpenMenu('none');
                }}
              >
                <ZapIcon size={13} color={colors.accent} />
                <Text style={styles.spikeBtnText}>Gây đột biến</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  pillCompact: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    gap: 4,
  },
  sourcePill: {
    backgroundColor: colors.surface,
  },
  sourcePillAlert: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerBg,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(25, 25, 25, 0.28)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 58,
    paddingRight: 16,
    paddingLeft: 16,
  },
  popover: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  popoverHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 8,
  },
  popoverTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  closeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  statusItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statusItemLast: {
    borderBottomWidth: 0,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  statusSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  statusValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: radius.sm,
    padding: 8,
    marginTop: 6,
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    lineHeight: 17,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    marginBottom: 4,
  },
  optionRowActive: {
    backgroundColor: colors.surfaceElevated,
  },
  optionLeft: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  optionTitleActive: {
    fontWeight: '700',
  },
  optionDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  radio: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.textPrimary,
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textPrimary,
  },
  simDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 10,
  },
  spikeBanner: {
    backgroundColor: colors.dangerBg,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 10,
  },
  spikeBannerText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  secondaryBtn: {
    flex: 1,
    minWidth: 110,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  toggleOnBtn: {
    borderColor: colors.textPrimary,
    backgroundColor: colors.surfaceElevated,
  },
  toggleOnText: {
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1,
    minWidth: 100,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.textPrimary,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  primaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.surface,
  },
  spikeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.accentBg,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  spikeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
  },
});
