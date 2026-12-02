import React, { useCallback } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { SmartHome25DView } from '../components/SmartHome25DView';
import { SmartLightingCard } from '../components/SmartLightingCard';
import { SmartScenesBar } from '../components/SmartScenesBar';
import { SmartShadeCard } from '../components/SmartShadeCard';

export function ControlsScreen() {
  const { width: windowWidth } = useWindowDimensions();
  const isWideSplit = windowWidth >= 900;

  const { deviceCode } = useAuthStore();
  const {
    device,
    telemetry,
    telemetrySource,
    isFetchingLatest,
    lightPending,
    shadePending,
    scenePending,
    activeSceneId,
    refreshLatest,
    updateLight,
    updateShade,
    triggerScene,
  } = useDashboardStore();

  const isSimulated = telemetrySource === 'SIMULATED';
  const controlsDisabled = !device.isOnline && !isSimulated;

  const handleRefresh = useCallback(() => {
    void refreshLatest(deviceCode);
  }, [deviceCode, refreshLatest]);

  const houseAndScenesBlock = (
    <>
      <View style={styles.zoneHouse}>
        <SmartHome25DView
          device={device}
          telemetry={telemetry}
          controlsDisabled={controlsDisabled}
          onQuickToggleLight={() =>
            void updateLight({
              lightOn: !device.lightOn,
              brightness: !device.lightOn && device.lightBrightness === 0 ? 80 : device.lightBrightness,
            })
          }
          onQuickToggleShade={() =>
            void updateShade(device.shadePercent > 0 ? 0 : 100)
          }
        />
      </View>

      <View style={styles.zoneScenes}>
        <SmartScenesBar
          activeSceneId={activeSceneId}
          scenePending={scenePending}
          controlsDisabled={controlsDisabled}
          onSelectScene={triggerScene}
        />
      </View>
    </>
  );

  const actuatorsBlock = (
    <View style={styles.zoneActuators}>
      <SmartLightingCard
        lightOn={device.lightOn}
        brightness={device.lightBrightness}
        mode={device.lightMode}
        pending={lightPending}
        controlsDisabled={controlsDisabled}
        onChangeLight={(params) => void updateLight(params)}
      />

      <SmartShadeCard
        shadePercent={device.shadePercent}
        pending={shadePending}
        controlsDisabled={controlsDisabled}
        onChangeShade={(pct) => void updateShade(pct)}
      />
    </View>
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.container, isWideSplit && styles.containerWide]}
      refreshControl={
        <RefreshControl
          refreshing={isFetchingLatest}
          onRefresh={handleRefresh}
          tintColor={colors.textPrimary}
        />
      }
    >
      <View style={styles.editorialHeader}>
        <Text style={styles.metaLine}>
          Điều khiển Đèn, Rèm & Ngữ cảnh · {device.deviceCode} ·{' '}
          {isSimulated ? 'Đang chạy Mô phỏng' : device.isOnline ? 'Online (LWT)' : 'Offline (LWT)'}
        </Text>
        <Text style={styles.pageTitle}>Ngôi nhà 2.5D & Điều khiển Thông minh</Text>
        <Text style={styles.pageLead}>
          Điều chỉnh ánh sáng NeoPixel, góc mở Rèm/Cổng Servo và kích hoạt kịch bản toàn nhà theo
          thời gian thực.
        </Text>
      </View>

      {controlsDisabled ? (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>
            ESP32 đang Offline (LWT) — công tắc phần cứng tạm khóa (bạn có thể chuyển sang chế độ
            Mô phỏng ở tab Giám sát để thao tác thử).
          </Text>
        </View>
      ) : null}

      {isWideSplit ? (
        <View style={styles.splitRow}>
          <View style={styles.leftCol}>{houseAndScenesBlock}</View>
          <View style={styles.rightCol}>{actuatorsBlock}</View>
        </View>
      ) : (
        <>
          {houseAndScenesBlock}
          {actuatorsBlock}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: {
    padding: spacing.lg,
    paddingBottom: 40,
    width: '100%',
    alignSelf: 'center',
  },
  containerWide: {
    width: '90%',
    maxWidth: 1320,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  leftCol: {
    flex: 6,
    minWidth: 0,
  },
  rightCol: {
    flex: 4,
    minWidth: 0,
  },
  editorialHeader: { marginBottom: spacing.lg },
  metaLine: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  pageTitle: {
    fontFamily: typography.serif,
    fontSize: 26,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },
  pageLead: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 21,
  },
  offlineBanner: {
    backgroundColor: colors.warningBg,
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    marginBottom: spacing.lg,
  },
  offlineText: {
    fontSize: 13,
    color: colors.warning,
    fontWeight: '600',
    lineHeight: 19,
  },
  zoneHouse: {
    backgroundColor: colors.zoneClimateBg,
    borderWidth: 1,
    borderColor: colors.zoneClimateBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  zoneScenes: {
    backgroundColor: colors.zoneRulesBg,
    borderWidth: 1,
    borderColor: colors.zoneRulesBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  zoneActuators: {
    backgroundColor: colors.zoneSafetyBg,
    borderWidth: 1,
    borderColor: colors.zoneSafetyBorder,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
});
