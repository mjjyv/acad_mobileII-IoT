import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { colors, radius, spacing } from '@/core/theme/tokens';
import type {
  LightMode,
  SensorTelemetry,
  SmartHomeDevice,
} from '@/features/dashboard/domain/entities';

interface SmartHome25DViewProps {
  device: SmartHomeDevice;
  telemetry: SensorTelemetry | null;
  controlsDisabled?: boolean;
  onQuickToggleLight: () => void;
  onQuickToggleShade: () => void;
}

function getLightColorHex(mode: LightMode): string {
  if (mode === 'WARM') return '#F59E0B';
  if (mode === 'COOL') return '#38BDF8';
  return '#EAB308';
}

function getLightModeLabel(mode: LightMode): string {
  if (mode === 'WARM') return 'Vàng ấm';
  if (mode === 'COOL') return 'Trắng lạnh';
  return 'Trung tính';
}

export function SmartHome25DView({
  device,
  telemetry,
  controlsDisabled = false,
  onQuickToggleLight,
  onQuickToggleShade,
}: SmartHome25DViewProps) {
  const door1Open = telemetry?.door1Open ?? false;
  const door2Open = telemetry?.door2Open ?? false;
  const door1Alert = door1Open && device.securityArmed;
  const door2Alert = door2Open && device.securityArmed;
  const intrusionActive = door1Alert || door2Alert;

  const lightActive = device.lightOn && device.lightBrightness > 0;
  const lightColor = getLightColorHex(device.lightMode);
  const lightOpacity = lightActive ? 0.1 + (device.lightBrightness / 100) * 0.36 : 0;

  // Shade blind height: 0% open = full blind (ratio 1), 100% open = rolled up (ratio 0)
  const closedRatio = Math.max(0, Math.min(1, 1 - device.shadePercent / 100));
  const winLeftBottomY = 74 + closedRatio * (112 - 74);
  const winRightBottomY = 96 + closedRatio * (134 - 96);

  const servoAngle = Math.round((device.shadePercent / 100) * 180);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerCol}>
          <Text style={styles.title}>Mô hình Ngôi nhà Trực quan 2.5D</Text>
          <Text style={styles.sub}>
            Phản chiếu đồng thời trạng thái Đèn NeoPixel, Rèm Servo, 2 Cửa từ & Relay GPIO 23.
          </Text>
        </View>
        <View
          style={[
            styles.secBadge,
            {
              backgroundColor: intrusionActive
                ? colors.dangerBg
                : device.securityArmed
                  ? colors.accentBg
                  : colors.successBg,
              borderColor: intrusionActive
                ? colors.danger
                : device.securityArmed
                  ? colors.accent
                  : colors.success,
            },
          ]}
        >
          <Text
            style={[
              styles.secBadgeText,
              {
                color: intrusionActive
                  ? colors.danger
                  : device.securityArmed
                    ? colors.accent
                    : colors.success,
              },
            ]}
          >
            {intrusionActive
              ? 'BÁO ĐỘNG CỬA'
              : device.securityArmed
                ? 'Armed'
                : 'Disarmed'}
          </Text>
        </View>
      </View>

      <View style={styles.svgStage}>
        <Svg width="100%" height={235} viewBox="0 0 360 220">
          {/* Architectural roof frame lines */}
          <Line
            x1="180"
            y1="14"
            x2="66"
            y2="66"
            stroke="#8E8E8A"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
          <Line
            x1="180"
            y1="14"
            x2="294"
            y2="66"
            stroke="#8E8E8A"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
          <Line
            x1="180"
            y1="14"
            x2="180"
            y2="42"
            stroke="#8E8E8A"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />

          {/* Isometric Back-Left Wall */}
          <Polygon
            points="180,42 72,86 72,160 180,116"
            fill="#F6F4EF"
            stroke="#D6D3C9"
            strokeWidth="1.2"
          />

          {/* Isometric Back-Right Wall */}
          <Polygon
            points="180,42 288,86 288,160 180,116"
            fill="#ECE9E0"
            stroke="#D6D3C9"
            strokeWidth="1.2"
          />

          {/* Isometric Floor */}
          <Polygon
            points="180,116 288,160 180,206 72,160"
            fill="#E7E3D8"
            stroke="#D6D3C9"
            strokeWidth="1.2"
          />

          {/* Ambient NeoPixel floor pool & cone */}
          {lightActive ? (
            <>
              <Ellipse
                cx="180"
                cy="160"
                rx={44 + (device.lightBrightness / 100) * 28}
                ry={18 + (device.lightBrightness / 100) * 12}
                fill={lightColor}
                fillOpacity={lightOpacity * 0.85}
              />
              <Polygon
                points="180,68 116,162 244,162"
                fill={lightColor}
                fillOpacity={lightOpacity}
              />
            </>
          ) : null}

          {/* Door 1 (Hall 1 - GPIO 25) on left wall */}
          <Polygon
            points="116,86 150,72 150,128 116,142"
            fill={door1Alert ? '#FEE2E2' : door1Open ? '#FEF3C7' : '#D9D5CA'}
            stroke={door1Alert ? colors.danger : door1Open ? colors.warning : '#6B6B6B'}
            strokeWidth="1.3"
          />
          {door1Open ? (
            <Polygon
              points="150,72 170,84 170,138 150,128"
              fill={door1Alert ? colors.danger : colors.warning}
              fillOpacity={0.78}
            />
          ) : (
            <Circle cx="123" cy="113" r="2.2" fill="#191919" />
          )}

          {/* Window 2 / Hall 2 indicator */}
          <Polygon
            points="82,100 100,93 100,121 82,128"
            fill={door2Alert ? colors.danger : door2Open ? colors.warning : '#D9E5EC'}
            stroke={door2Alert ? colors.danger : door2Open ? colors.warning : '#6B6B6B'}
            strokeWidth="1.2"
          />

          {/* Servo Window / Shade (GPIO 15) on right wall */}
          <Polygon
            points="208,74 264,96 264,134 208,112"
            fill="#CFE3EE"
            stroke="#6B6B6B"
            strokeWidth="1.3"
          />
          {closedRatio > 0.02 ? (
            <Polygon
              points={`208,74 264,96 264,${winRightBottomY.toFixed(1)} 208,${winLeftBottomY.toFixed(1)}`}
              fill="#8E8E8A"
              fillOpacity={0.9}
              stroke="#575754"
              strokeWidth="1"
            />
          ) : null}

          {/* Ceiling Pendant NeoPixel RGB (GPIO 2) */}
          <Line x1="180" y1="42" x2="180" y2="62" stroke="#191919" strokeWidth="1.8" />
          <Polygon points="172,62 188,62 184,56 176,56" fill="#191919" />
          <Circle
            cx="180"
            cy="67"
            r="6.5"
            fill={lightActive ? lightColor : '#D6D3C9'}
            stroke="#191919"
            strokeWidth="1.2"
          />

          {/* Relay Load Indicator (GPIO 23) near front edge */}
          <Circle
            cx="180"
            cy="189"
            r="6"
            fill={intrusionActive ? colors.danger : device.relayState ? colors.success : '#B8B5AC'}
            stroke="#FFFFFF"
            strokeWidth="1.8"
          />

          {/* Isometric Labels */}
          <SvgText x="116" y="156" fontSize="9.5" fill="#191919" fontWeight="600">
            Cửa 1: {door1Open ? 'Mở' : 'Đóng'}
          </SvgText>
          <SvgText x="208" y="148" fontSize="9.5" fill="#191919" fontWeight="600">
            Rèm {device.shadePercent}% ({servoAngle}°)
          </SvgText>
          <SvgText x="193" y="192" fontSize="9.5" fill="#191919" fontWeight="600">
            Relay {device.relayState ? 'ON' : 'OFF'}
          </SvgText>
        </Svg>
      </View>

      <View style={styles.quickActionRow}>
        <TouchableOpacity
          style={[
            styles.quickPill,
            lightActive && styles.quickPillActive,
            controlsDisabled && styles.btnDisabled,
          ]}
          disabled={controlsDisabled}
          onPress={onQuickToggleLight}
        >
          <Text style={[styles.quickPillText, lightActive && styles.quickPillTextActive]}>
            Đèn: {lightActive ? `${device.lightBrightness}% · ${getLightModeLabel(device.lightMode)}` : 'Đang tắt'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickPill,
            device.shadePercent > 0 && styles.quickPillActive,
            controlsDisabled && styles.btnDisabled,
          ]}
          disabled={controlsDisabled}
          onPress={onQuickToggleShade}
        >
          <Text
            style={[
              styles.quickPillText,
              device.shadePercent > 0 && styles.quickPillTextActive,
            ]}
          >
            {device.shadePercent > 0 ? `Rèm mở ${device.shadePercent}% (Chạm đóng)` : 'Rèm đang đóng (Chạm mở)'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.telemetryStrip}>
        <Text style={styles.telemetryItem}>
          Nhiệt: {telemetry ? `${telemetry.temperature.toFixed(1)}°C` : '—'}
        </Text>
        <Text style={styles.telemetryItem}>
          Ẩm: {telemetry ? `${telemetry.humidity.toFixed(0)}%` : '—'}
        </Text>
        <Text style={styles.telemetryItem}>
          Gas: {telemetry ? `${telemetry.gasPpm} ppm` : '—'}
        </Text>
        <Text style={styles.telemetryItem}>
          PM2.5: {telemetry ? `${telemetry.pm25}` : '—'}
        </Text>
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
    padding: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  headerCol: { flex: 1 },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  secBadge: {
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  secBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  svgStage: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing.md,
  },
  quickPill: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  quickPillActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  quickPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  quickPillTextActive: {
    color: colors.surface,
  },
  btnDisabled: { opacity: 0.5 },
  telemetryStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  telemetryItem: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});
