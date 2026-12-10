import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import {
  BatteryIcon,
  BlindsIcon,
  BulbIcon,
  DropletIcon,
  FlameIcon,
  SproutIcon,
  ThermometerIcon,
  WindIcon,
} from '@/core/components/AppIcons';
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

const SVG_FONT = 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif';

function getLightColorHex(mode: LightMode): string {
  if (mode === 'WARM') return '#F59E0B';
  if (mode === 'COOL') return '#38BDF8';
  return '#EAB308';
}

function getLightModeLabel(mode: LightMode): string {
  if (mode === 'WARM') return 'Ấm';
  if (mode === 'COOL') return 'Lạnh';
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

  const temp = telemetry?.temperature ?? null;
  const hum = telemetry?.humidity ?? null;
  const soil = telemetry?.soilMoisture ?? null;
  const gas = telemetry?.gasPpm ?? null;
  const pm25 = telemetry?.pm25 ?? null;
  const ups = telemetry?.upsVoltage ?? null;
  const dist = telemetry?.distanceCm ?? null;

  const highTemp = temp !== null && temp > 38;
  const highGas = gas !== null && gas > 600;
  const highPm25 = pm25 !== null && pm25 > 150;
  const drySoil = soil !== null && soil < 30;
  const lowUps = ups !== null && ups < 3.3;
  const nearObject = dist !== null && dist < 50;

  const anyCritical = intrusionActive || highGas || highPm25 || lowUps;
  const anyWarning = highTemp || drySoil || nearObject;

  const overallLabel = intrusionActive
    ? 'Báo động cửa'
    : highGas
      ? 'Cảnh báo Gas'
      : highPm25
        ? 'Bụi PM2.5 cao'
        : lowUps
          ? 'Nguồn UPS yếu'
          : anyWarning
            ? 'Cần chú ý'
            : device.securityArmed
              ? 'An ninh bật'
              : 'Ổn định';

  const overallColor = anyCritical
    ? colors.danger
    : anyWarning
      ? colors.warning
      : device.securityArmed
        ? colors.accent
        : colors.success;

  const overallBg = anyCritical
    ? colors.dangerBg
    : anyWarning
      ? colors.warningBg
      : device.securityArmed
        ? colors.accentBg
        : colors.successBg;

  const lightActive = device.lightOn && device.lightBrightness > 0;
  const lightColor = getLightColorHex(device.lightMode);
  const lightOpacity = lightActive ? 0.14 + (device.lightBrightness / 100) * 0.34 : 0;

  // Shade blind height on right window: 0% open = full blind, 100% open = rolled up
  const closedRatio = Math.max(0, Math.min(1, 1 - device.shadePercent / 100));
  const winLeftBottomY = 92 + closedRatio * (140 - 92);
  const winRightBottomY = 122 + closedRatio * (170 - 122);

  const door1Color = door1Alert ? colors.danger : door1Open ? colors.warning : colors.success;
  const door2Color = door2Alert ? colors.danger : door2Open ? colors.warning : colors.success;

  const metricPills = [
    {
      key: 'temp',
      value: temp !== null ? `${temp.toFixed(1)}°C` : '—',
      alert: highTemp ? 'warning' : 'normal',
      icon: <ThermometerIcon size={12} color={highTemp ? colors.warning : colors.textSecondary} />,
    },
    {
      key: 'hum',
      value: hum !== null ? `${hum.toFixed(0)}%` : '—',
      alert: 'normal',
      icon: <DropletIcon size={12} color={colors.textSecondary} />,
    },
    {
      key: 'soil',
      value: soil !== null ? `Đất ${soil}%` : '—',
      alert: drySoil ? 'warning' : 'normal',
      icon: <SproutIcon size={12} color={drySoil ? colors.warning : colors.textSecondary} />,
    },
    {
      key: 'gas',
      value: gas !== null ? `${gas} ppm` : '—',
      alert: highGas ? 'danger' : 'normal',
      icon: <FlameIcon size={12} color={highGas ? colors.danger : colors.textSecondary} />,
    },
    {
      key: 'pm25',
      value: pm25 !== null ? `PM ${pm25}` : '—',
      alert: highPm25 ? 'danger' : 'normal',
      icon: <WindIcon size={12} color={highPm25 ? colors.danger : colors.textSecondary} />,
    },
    {
      key: 'ups',
      value: ups !== null ? `${ups.toFixed(1)}V` : '—',
      alert: lowUps ? 'danger' : 'normal',
      icon: <BatteryIcon size={12} color={lowUps ? colors.danger : colors.textSecondary} />,
    },
  ] as const;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Tổng quan ngôi nhà</Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: overallBg, borderColor: overallColor },
          ]}
        >
          <View style={[styles.statusDot, { backgroundColor: overallColor }]} />
          <Text style={[styles.statusBadgeText, { color: overallColor }]}>{overallLabel}</Text>
        </View>
      </View>

      <View style={styles.svgStage}>
        <Svg width="100%" height={336} viewBox="0 0 500 312">
          {/* Isometric ground shadow */}
          <Polygon
            points="250,148 424,218 250,286 76,218"
            fill="#F0EEE8"
            stroke="#E2DFD7"
            strokeWidth="1"
          />

          {/* Roof frame lines */}
          <Line
            x1="250"
            y1="16"
            x2="104"
            y2="86"
            stroke={anyCritical ? colors.danger : '#8E8E8A'}
            strokeWidth="1.5"
            strokeDasharray="5 3"
          />
          <Line
            x1="250"
            y1="16"
            x2="396"
            y2="86"
            stroke={anyCritical ? colors.danger : '#8E8E8A'}
            strokeWidth="1.5"
            strokeDasharray="5 3"
          />
          <Line
            x1="250"
            y1="16"
            x2="250"
            y2="52"
            stroke="#8E8E8A"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />

          {/* Roof Security Shield */}
          <G transform="translate(238, 12)">
            <Path
              d="M12 2l8.5 3.4v5.8c0 5.3-3.6 9.6-8.5 11.2-4.9-1.6-8.5-5.9-8.5-11.2V5.4L12 2z"
              fill={overallBg}
              stroke={overallColor}
              strokeWidth="1.6"
            />
          </G>

          {/* Back-Left Wall (2 Doors) */}
          <Polygon
            points="250,52 112,110 112,202 250,144"
            fill={highTemp ? '#FEF5EC' : '#F6F4EF'}
            stroke="#D6D3C9"
            strokeWidth="1.3"
          />

          {/* Back-Right Wall (Servo Window) */}
          <Polygon
            points="250,52 388,110 388,202 250,144"
            fill={highTemp ? '#FCEEE0' : '#ECE9E0'}
            stroke="#D6D3C9"
            strokeWidth="1.3"
          />

          {/* Interior Floor */}
          <Polygon
            points="250,144 388,202 250,260 112,202"
            fill="#E7E3D8"
            stroke="#D6D3C9"
            strokeWidth="1.3"
          />

          {/* NeoPixel Light Pool & Cone */}
          {lightActive ? (
            <>
              <Ellipse
                cx="250"
                cy="204"
                rx={54 + (device.lightBrightness / 100) * 34}
                ry={22 + (device.lightBrightness / 100) * 14}
                fill={lightColor}
                fillOpacity={lightOpacity * 0.85}
              />
              <Polygon
                points="250,86 168,206 332,206"
                fill={lightColor}
                fillOpacity={lightOpacity}
              />
            </>
          ) : null}

          {/* Door 2 (Cửa phụ — Left side of left wall) */}
          <Polygon
            points="128,122 162,108 162,180 128,194"
            fill={door2Alert ? '#FEE2E2' : door2Open ? '#FEF3C7' : '#DCD8CE'}
            stroke={door2Alert ? colors.danger : door2Open ? colors.warning : '#575754'}
            strokeWidth="1.5"
          />
          {door2Open ? (
            <Polygon
              points="162,108 182,120 182,190 162,180"
              fill={door2Alert ? colors.danger : colors.warning}
              fillOpacity={0.82}
            />
          ) : (
            <Circle cx="136" cy="158" r="2.4" fill="#191919" />
          )}

          {/* Door 1 (Cửa chính — Center-right of left wall) */}
          <Polygon
            points="184,99 224,82 224,155 184,172"
            fill={door1Alert ? '#FEE2E2' : door1Open ? '#FEF3C7' : '#D5D0C5'}
            stroke={door1Alert ? colors.danger : door1Open ? colors.warning : '#575754'}
            strokeWidth="1.6"
          />
          {door1Open ? (
            <Polygon
              points="224,82 246,96 246,166 224,155"
              fill={door1Alert ? colors.danger : colors.warning}
              fillOpacity={0.82}
            />
          ) : (
            <Circle cx="193" cy="136" r="2.6" fill="#191919" />
          )}

          {/* Motorized Servo Window & Shade on Right Wall */}
          <Polygon
            points="286,92 360,123 360,171 286,140"
            fill="#CFE3EE"
            stroke="#575754"
            strokeWidth="1.5"
          />
          {device.shadePercent >= 50 ? (
            <Circle cx="342" cy="136" r="7" fill="#FDE68A" fillOpacity={0.9} />
          ) : null}
          {closedRatio > 0.02 ? (
            <Polygon
              points={`286,92 360,123 360,${winRightBottomY.toFixed(1)} 286,${winLeftBottomY.toFixed(1)}`}
              fill="#8E8E8A"
              fillOpacity={0.92}
              stroke="#575754"
              strokeWidth="1"
            />
          ) : null}

          {/* Ceiling Pendant NeoPixel RGB */}
          <Line x1="250" y1="52" x2="250" y2="76" stroke="#191919" strokeWidth="2" />
          <Polygon points="241,76 259,76 255,69 245,69" fill="#191919" />
          <Circle
            cx="250"
            cy="82"
            r="7.5"
            fill={lightActive ? lightColor : '#D6D3C9'}
            stroke="#191919"
            strokeWidth="1.4"
          />

          {/* Air Quality / Gas Pill inside room when elevated */}
          {highGas || highPm25 ? (
            <G transform="translate(200, 144)">
              <Rect
                x="0"
                y="0"
                width="100"
                height="24"
                rx="12"
                fill={highGas ? colors.dangerBg : colors.warningBg}
                stroke={highGas ? colors.danger : colors.warning}
                strokeWidth="1.2"
              />
              <SvgText
                x="50"
                y="15.5"
                fontFamily={SVG_FONT}
                fontSize="11"
                fontWeight="700"
                fill={highGas ? colors.danger : colors.warning}
                textAnchor="middle"
              >
                {highGas ? `Gas ${gas} ppm` : `PM2.5 · ${pm25}`}
              </SvgText>
            </G>
          ) : null}

          {/* === CLEAN EXTERNAL CALLOUTS (ZERO OVERLAP) === */}

          {/* Top-Left: Indoor Climate Pill */}
          <G transform="translate(12, 22)">
            <Rect
              x="0"
              y="0"
              width="116"
              height="28"
              rx="14"
              fill={highTemp ? colors.warningBg : '#FFFFFF'}
              stroke={highTemp ? colors.warning : '#D6D3C9'}
              strokeWidth="1.2"
            />
            <SvgText
              x="58"
              y="18"
              fontFamily={SVG_FONT}
              fontSize="11.5"
              fontWeight="700"
              fill={highTemp ? colors.warning : '#191919'}
              textAnchor="middle"
            >
              {temp !== null ? `${temp.toFixed(1)}°C` : '—'}
              {hum !== null ? ` · ${hum.toFixed(0)}%` : ''}
            </SvgText>
          </G>

          {/* Left Margin: Door 1 & Door 2 Status Pills */}
          <G transform="translate(12, 92)">
            <Rect
              x="0"
              y="0"
              width="90"
              height="24"
              rx="12"
              fill={door1Alert ? colors.dangerBg : '#FFFFFF'}
              stroke={door1Alert ? colors.danger : '#D6D3C9'}
              strokeWidth="1.1"
            />
            <Circle cx="12" cy="12" r="3.5" fill={door1Color} />
            <SvgText
              x="22"
              y="15.5"
              fontFamily={SVG_FONT}
              fontSize="10.5"
              fontWeight="600"
              fill={door1Alert ? colors.danger : '#191919'}
            >
              Cửa 1: {door1Open ? 'Mở' : 'Đóng'}
            </SvgText>
          </G>

          <G transform="translate(12, 124)">
            <Rect
              x="0"
              y="0"
              width="90"
              height="24"
              rx="12"
              fill={door2Alert ? colors.dangerBg : '#FFFFFF'}
              stroke={door2Alert ? colors.danger : '#D6D3C9'}
              strokeWidth="1.1"
            />
            <Circle cx="12" cy="12" r="3.5" fill={door2Color} />
            <SvgText
              x="22"
              y="15.5"
              fontFamily={SVG_FONT}
              fontSize="10.5"
              fontWeight="600"
              fill={door2Alert ? colors.danger : '#191919'}
            >
              Cửa 2: {door2Open ? 'Mở' : 'Đóng'}
            </SvgText>
          </G>

          {/* Lower-Left: HC-SR04 Proximity Radar */}
          <G transform="translate(46, 178)">
            <Path
              d="M36 6 Q26 16 36 26"
              fill="none"
              stroke={nearObject ? colors.warning : '#B8B5AC'}
              strokeWidth={nearObject ? '2.2' : '1.4'}
              strokeLinecap="round"
            />
            <Path
              d="M27 1 Q14 16 27 31"
              fill="none"
              stroke={nearObject ? colors.warning : '#C8C5BC'}
              strokeWidth={nearObject ? '2' : '1.2'}
              strokeLinecap="round"
            />
            <SvgText
              x="16"
              y="46"
              fontFamily={SVG_FONT}
              fontSize="11"
              fontWeight="600"
              fill={nearObject ? colors.warning : '#6B6B6B'}
              textAnchor="middle"
            >
              {dist !== null ? `${dist.toFixed(0)} cm` : '—'}
            </SvgText>
          </G>

          {/* Right Margin: Shade Pill */}
          <G transform="translate(402, 96)">
            <Rect
              x="0"
              y="0"
              width="86"
              height="26"
              rx="13"
              fill="#FFFFFF"
              stroke="#D6D3C9"
              strokeWidth="1.1"
            />
            <SvgText
              x="43"
              y="16.5"
              fontFamily={SVG_FONT}
              fontSize="11"
              fontWeight="600"
              fill="#191919"
              textAnchor="middle"
            >
              Rèm {device.shadePercent}%
            </SvgText>
          </G>

          {/* Right Margin: UPS Power Box */}
          <G transform="translate(402, 134)">
            <Rect
              x="0"
              y="0"
              width="86"
              height="44"
              rx="10"
              fill={lowUps ? colors.dangerBg : '#FFFFFF'}
              stroke={lowUps ? colors.danger : '#D6D3C9'}
              strokeWidth="1.2"
            />
            <Circle
              cx="16"
              cy="15"
              r="3.5"
              fill={lowUps ? colors.danger : colors.success}
            />
            <SvgText
              x="25"
              y="18.5"
              fontFamily={SVG_FONT}
              fontSize="11"
              fontWeight="700"
              fill="#191919"
            >
              UPS
            </SvgText>
            <SvgText
              x="43"
              y="35"
              fontFamily={SVG_FONT}
              fontSize="11.5"
              fontWeight="700"
              fill={lowUps ? colors.danger : '#6B6B6B'}
              textAnchor="middle"
            >
              {ups !== null ? `${ups.toFixed(2)} V` : '—'}
            </SvgText>
          </G>

          {/* Bottom-Left: Garden Patch (Soil Moisture + Pump Relay) */}
          <G>
            <Polygon
              points="154,232 206,254 176,268 124,246"
              fill={drySoil ? '#E7CFA8' : '#C8DEC4'}
              stroke={drySoil ? colors.warning : colors.success}
              strokeWidth="1.3"
            />
            <Path
              d="M162 248 v-12 M162 241 c0-5 5-7 8-7 c0 5-3 7-8 7 M162 243 c0-4-4-6-7-6 c0 4 3 6 7 6"
              stroke={drySoil ? colors.warning : colors.success}
              strokeWidth="1.7"
              fill="none"
              strokeLinecap="round"
            />
            {device.relayState ? (
              <G>
                <Circle cx="152" cy="227" r="2.2" fill="#0284C7" />
                <Circle cx="168" cy="224" r="2.2" fill="#0284C7" />
                <Circle cx="177" cy="231" r="2" fill="#0284C7" />
              </G>
            ) : null}
            <SvgText
              x="164"
              y="288"
              fontFamily={SVG_FONT}
              fontSize="11"
              fontWeight="600"
              fill={drySoil ? colors.warning : '#6B6B6B'}
              textAnchor="middle"
            >
              {device.relayState ? 'Đang tưới' : soil !== null ? `Đất ${soil}%` : 'Vườn'}
            </SvgText>
          </G>

          {/* Bottom-Right: Relay Pill */}
          <G transform="translate(268, 266)">
            <Rect
              x="0"
              y="0"
              width="98"
              height="26"
              rx="13"
              fill="#FFFFFF"
              stroke={intrusionActive ? colors.danger : device.relayState ? colors.success : '#D6D3C9'}
              strokeWidth="1.2"
            />
            <Circle
              cx="15"
              cy="13"
              r="4.5"
              fill={intrusionActive ? colors.danger : device.relayState ? colors.success : '#B8B5AC'}
            />
            <SvgText
              x="26"
              y="17"
              fontFamily={SVG_FONT}
              fontSize="11"
              fontWeight="700"
              fill="#191919"
            >
              Relay {device.relayState ? 'ON' : 'OFF'}
            </SvgText>
          </G>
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
          <BulbIcon size={14} color={lightActive ? colors.surface : colors.textPrimary} />
          <Text style={[styles.quickPillText, lightActive && styles.quickPillTextActive]}>
            Đèn {lightActive ? `${device.lightBrightness}% · ${getLightModeLabel(device.lightMode)}` : 'Tắt'}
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
          <BlindsIcon
            size={14}
            color={device.shadePercent > 0 ? colors.surface : colors.textPrimary}
          />
          <Text
            style={[
              styles.quickPillText,
              device.shadePercent > 0 && styles.quickPillTextActive,
            ]}
          >
            Rèm {device.shadePercent > 0 ? `${device.shadePercent}%` : 'Đóng'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.metricStrip}>
        {metricPills.map((m) => (
          <View
            key={m.key}
            style={[
              styles.metricPill,
              m.alert === 'danger' && styles.metricPillDanger,
              m.alert === 'warning' && styles.metricPillWarning,
            ]}
          >
            {m.icon}
            <Text
              style={[
                styles.metricText,
                m.alert === 'danger' && { color: colors.danger },
                m.alert === 'warning' && { color: colors.warning },
              ]}
            >
              {m.value}
            </Text>
          </View>
        ))}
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
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  svgStage: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 6,
    paddingHorizontal: 4,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  metricStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  metricPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  metricPillWarning: {
    backgroundColor: colors.warningBg,
  },
  metricPillDanger: {
    backgroundColor: colors.dangerBg,
  },
  metricText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});
