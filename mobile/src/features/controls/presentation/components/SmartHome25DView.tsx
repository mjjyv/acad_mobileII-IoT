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
  const lightOpacity = lightActive ? 0.12 + (device.lightBrightness / 100) * 0.34 : 0;

  // Shade blind height on right window: 0% open = full blind, 100% open = rolled up
  const closedRatio = Math.max(0, Math.min(1, 1 - device.shadePercent / 100));
  const winLeftBottomY = 82 + closedRatio * (122 - 82);
  const winRightBottomY = 104 + closedRatio * (144 - 104);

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
        <Svg width="100%" height={252} viewBox="0 0 420 252">
          {/* Ground isometric base */}
          <Polygon
            points="210,126 368,186 210,242 52,186"
            fill="#F0EEE8"
            stroke="#E2DFD7"
            strokeWidth="1"
          />

          {/* Roof architectural frame */}
          <Line
            x1="210"
            y1="16"
            x2="86"
            y2="74"
            stroke={anyCritical ? colors.danger : '#8E8E8A'}
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />
          <Line
            x1="210"
            y1="16"
            x2="334"
            y2="74"
            stroke={anyCritical ? colors.danger : '#8E8E8A'}
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />
          <Line
            x1="210"
            y1="16"
            x2="210"
            y2="48"
            stroke="#8E8E8A"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />

          {/* Roof Shield / Security Indicator */}
          <G transform="translate(198, 12)">
            <Path
              d="M12 2l8 3.2v5.5c0 5-3.4 9.1-8 10.6C7.4 19.8 4 15.7 4 10.7V5.2L12 2z"
              fill={overallBg}
              stroke={overallColor}
              strokeWidth="1.5"
            />
          </G>

          {/* Back-Left Wall */}
          <Polygon
            points="210,48 92,96 92,172 210,124"
            fill={highTemp ? '#FEF5EC' : '#F6F4EF'}
            stroke="#D6D3C9"
            strokeWidth="1.2"
          />

          {/* Back-Right Wall */}
          <Polygon
            points="210,48 328,96 328,172 210,124"
            fill={highTemp ? '#FCEEE0' : '#ECE9E0'}
            stroke="#D6D3C9"
            strokeWidth="1.2"
          />

          {/* Interior Floor */}
          <Polygon
            points="210,124 328,172 210,218 92,172"
            fill="#E7E3D8"
            stroke="#D6D3C9"
            strokeWidth="1.2"
          />

          {/* Indoor Climate Pill on Back-Left Wall */}
          <G transform="translate(152, 66)">
            <Rect
              x="0"
              y="0"
              width="52"
              height="20"
              rx="10"
              fill={highTemp ? colors.warningBg : '#FFFFFF'}
              stroke={highTemp ? colors.warning : '#D6D3C9'}
              strokeWidth="1"
            />
            <SvgText
              x="26"
              y="13.5"
              fontSize="9"
              fontWeight="700"
              fill={highTemp ? colors.warning : '#191919'}
              textAnchor="middle"
            >
              {temp !== null ? `${temp.toFixed(0)}°C` : '—'}
              {hum !== null ? ` · ${hum.toFixed(0)}%` : ''}
            </SvgText>
          </G>

          {/* NeoPixel Light Pool & Cone */}
          {lightActive ? (
            <>
              <Ellipse
                cx="210"
                cy="170"
                rx={46 + (device.lightBrightness / 100) * 30}
                ry={18 + (device.lightBrightness / 100) * 12}
                fill={lightColor}
                fillOpacity={lightOpacity * 0.85}
              />
              <Polygon
                points="210,76 142,174 278,174"
                fill={lightColor}
                fillOpacity={lightOpacity}
              />
            </>
          ) : null}

          {/* Air Quality / Gas Smoke Haze inside room when elevated */}
          {highGas || highPm25 ? (
            <G>
              <Ellipse
                cx="198"
                cy="128"
                rx="32"
                ry="12"
                fill={highGas ? colors.danger : colors.warning}
                fillOpacity={0.22}
              />
              <Ellipse
                cx="228"
                cy="140"
                rx="26"
                ry="10"
                fill={highGas ? colors.danger : colors.warning}
                fillOpacity={0.18}
              />
              <SvgText
                x="210"
                y="133"
                fontSize="9"
                fontWeight="700"
                fill={highGas ? colors.danger : colors.warning}
                textAnchor="middle"
              >
                {highGas ? `GAS ${gas} ppm` : `PM2.5 ${pm25}`}
              </SvgText>
            </G>
          ) : null}

          {/* Door 1 (Main Door) on Left Wall */}
          <Polygon
            points="132,98 164,85 164,142 132,155"
            fill={door1Alert ? '#FEE2E2' : door1Open ? '#FEF3C7' : '#D9D5CA'}
            stroke={door1Alert ? colors.danger : door1Open ? colors.warning : '#6B6B6B'}
            strokeWidth="1.3"
          />
          {door1Open ? (
            <Polygon
              points="164,85 184,96 184,152 164,142"
              fill={door1Alert ? colors.danger : colors.warning}
              fillOpacity={0.8}
            />
          ) : (
            <Circle cx="139" cy="126" r="2.2" fill="#191919" />
          )}

          {/* Window 2 (Hall 2) on Left Wall */}
          <Polygon
            points="100,111 120,103 120,131 100,139"
            fill={door2Alert ? colors.danger : door2Open ? colors.warning : '#D9E5EC'}
            stroke={door2Alert ? colors.danger : door2Open ? colors.warning : '#6B6B6B'}
            strokeWidth="1.2"
          />

          {/* HC-SR04 Proximity Radar Arcs outside Door 1 */}
          <G>
            <Path
              d="M96 158 Q88 166 96 174"
              fill="none"
              stroke={nearObject ? colors.warning : '#B8B5AC'}
              strokeWidth={nearObject ? '2' : '1.2'}
              strokeLinecap="round"
            />
            <Path
              d="M88 153 Q77 166 88 179"
              fill="none"
              stroke={nearObject ? colors.warning : '#C8C5BC'}
              strokeWidth={nearObject ? '1.8' : '1'}
              strokeLinecap="round"
            />
            <SvgText
              x="76"
              y="194"
              fontSize="8.5"
              fontWeight="600"
              fill={nearObject ? colors.warning : '#6B6B6B'}
              textAnchor="middle"
            >
              {dist !== null ? `${dist.toFixed(0)} cm` : '—'}
            </SvgText>
          </G>

          {/* Servo Motorized Window & Shade on Right Wall */}
          <Polygon
            points="240,82 298,104 298,144 240,122"
            fill="#CFE3EE"
            stroke="#6B6B6B"
            strokeWidth="1.3"
          />
          {/* Sun glow through open window */}
          {device.shadePercent >= 50 ? (
            <Circle cx="284" cy="116" r="6" fill="#FDE68A" fillOpacity={0.85} />
          ) : null}
          {closedRatio > 0.02 ? (
            <Polygon
              points={`240,82 298,104 298,${winRightBottomY.toFixed(1)} 240,${winLeftBottomY.toFixed(1)}`}
              fill="#8E8E8A"
              fillOpacity={0.92}
              stroke="#575754"
              strokeWidth="1"
            />
          ) : null}

          {/* Ceiling Pendant NeoPixel RGB */}
          <Line x1="210" y1="48" x2="210" y2="68" stroke="#191919" strokeWidth="1.8" />
          <Polygon points="202,68 218,68 214,62 206,62" fill="#191919" />
          <Circle
            cx="210"
            cy="73"
            r="6.5"
            fill={lightActive ? lightColor : '#D6D3C9'}
            stroke="#191919"
            strokeWidth="1.2"
          />

          {/* Front-Left Garden Bed (Soil Moisture + Irrigation Relay) */}
          <G>
            <Polygon
              points="134,192 176,209 152,221 110,204"
              fill={drySoil ? '#E7CFA8' : '#C8DEC4'}
              stroke={drySoil ? colors.warning : colors.success}
              strokeWidth="1.2"
            />
            {/* Plant sprouts */}
            <Path
              d="M142 205 v-10 M142 199 c0-4 4-6 7-6 c0 4-3 6-7 6 M142 201 c0-3-3-5-6-5 c0 3 2 5 6 5"
              stroke={drySoil ? colors.warning : colors.success}
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="round"
            />
            {/* Water droplets when Relay / Pump is ON */}
            {device.relayState ? (
              <G>
                <Circle cx="134" cy="187" r="2" fill="#0284C7" />
                <Circle cx="148" cy="184" r="2" fill="#0284C7" />
                <Circle cx="156" cy="191" r="1.8" fill="#0284C7" />
              </G>
            ) : null}
            <SvgText
              x="143"
              y="234"
              fontSize="8.5"
              fontWeight="600"
              fill={drySoil ? colors.warning : '#6B6B6B'}
              textAnchor="middle"
            >
              {device.relayState ? 'Đang tưới' : soil !== null ? `Đất ${soil}%` : 'Vườn'}
            </SvgText>
          </G>

          {/* Exterior Right UPS Power Box */}
          <G transform="translate(338, 128)">
            <Rect
              x="0"
              y="0"
              width="48"
              height="32"
              rx="6"
              fill={lowUps ? colors.dangerBg : '#FFFFFF'}
              stroke={lowUps ? colors.danger : '#D6D3C9'}
              strokeWidth="1.2"
            />
            <Circle
              cx="11"
              cy="11"
              r="3"
              fill={lowUps ? colors.danger : colors.success}
            />
            <SvgText x="18" y="14" fontSize="8.5" fontWeight="700" fill="#191919">
              UPS
            </SvgText>
            <SvgText
              x="24"
              y="26"
              fontSize="8.5"
              fontWeight="700"
              fill={lowUps ? colors.danger : '#6B6B6B'}
              textAnchor="middle"
            >
              {ups !== null ? `${ups.toFixed(1)}V` : '—'}
            </SvgText>
          </G>

          {/* Relay Status Dot on Floor Front Edge */}
          <Circle
            cx="210"
            cy="202"
            r="5.5"
            fill={intrusionActive ? colors.danger : device.relayState ? colors.success : '#B8B5AC'}
            stroke="#FFFFFF"
            strokeWidth="1.8"
          />

          {/* Compact Isometric Callouts */}
          <SvgText x="268" y="158" fontSize="9" fill="#191919" fontWeight="600" textAnchor="middle">
            Rèm {device.shadePercent}%
          </SvgText>
          <SvgText x="224" y="205" fontSize="9" fill="#191919" fontWeight="600">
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
