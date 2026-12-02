import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, radius, spacing } from '@/core/theme/tokens';
import {
  isAirPolluted,
  isObjectNear,
  isSoilDry,
  isUpsLow,
  type SensorTelemetry,
} from '../../domain/entities';

interface SmartHomeVisualCardProps {
  relayState: boolean;
  securityArmed: boolean;
  telemetry: SensorTelemetry | null;
  relayPending: boolean;
  armedPending: boolean;
  onToggleRelay: () => void;
  onToggleArmed: () => void;
}

export function SmartHomeVisualCard({
  relayState,
  securityArmed,
  telemetry,
  relayPending,
  armedPending,
  onToggleRelay,
  onToggleArmed,
}: SmartHomeVisualCardProps) {
  const door1Open = telemetry?.door1Open ?? false;
  const door2Open = telemetry?.door2Open ?? false;
  const airBad = telemetry ? isAirPolluted(telemetry.pm25) : false;
  const soilDry = telemetry ? isSoilDry(telemetry.soilMoisture) : false;
  const upsLow = telemetry ? isUpsLow(telemetry.upsVoltage) : false;
  const nearObj = telemetry ? isObjectNear(telemetry.distanceCm) : false;

  const roofAccent = securityArmed ? '#EF4444' : '#22C55E';
  const roofFill = securityArmed ? '#3B1822' : '#133126';
  const door1Color = door1Open ? '#EF4444' : '#22C55E';
  const door2Color = door2Open ? '#EF4444' : '#22C55E';
  const gardenColor = soilDry ? '#F59E0B' : '#10B981';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Mô hình Ngôi nhà Trực quan 2.5D</Text>
          <Text style={styles.subtitle}>
            Phản chiếu trạng thái thực tế từ ESP32 Wokwi — chạm nút bên dưới để điều khiển nhanh
          </Text>
        </View>
      </View>

      <View style={styles.svgWrapper}>
        <Svg width="100%" height={205} viewBox="0 0 340 205">
          {/* Nền đất sân vườn Isometric */}
          <Polygon
            points="170,194 318,142 170,96 22,142"
            fill="#132238"
            stroke="#294060"
            strokeWidth="1.5"
          />

          {/* Mảng sân cỏ / độ ẩm đất góc trái */}
          <Polygon
            points="44,142 104,122 130,134 72,155"
            fill={soilDry ? 'rgba(245, 158, 11, 0.25)' : 'rgba(16, 185, 129, 0.25)'}
            stroke={gardenColor}
            strokeWidth="1.2"
          />
          <SvgText x="62" y="144" fill={gardenColor} fontSize="10" fontWeight="bold">
            Đất {telemetry ? `${telemetry.soilMoisture}%` : '--'}
          </SvgText>

          {/* Tường mặt trái (Mặt tiền Cửa chính) */}
          <Polygon
            points="92,94 170,126 170,178 92,146"
            fill="#1E293B"
            stroke="#475569"
            strokeWidth="1.5"
          />

          {/* Tường mặt phải (Phòng bên & Cửa sau) */}
          <Polygon
            points="170,126 248,94 248,146 170,178"
            fill="#172033"
            stroke="#475569"
            strokeWidth="1.5"
          />

          {/* Ánh sáng phòng khách khi Relay BẬT */}
          {relayState ? (
            <G>
              <Circle cx="170" cy="134" r="34" fill="rgba(250, 204, 21, 0.16)" />
              <Circle cx="170" cy="134" r="18" fill="rgba(250, 204, 21, 0.28)" />
            </G>
          ) : null}

          {/* Cửa sổ phòng khách (chứa đèn Relay) */}
          <Polygon
            points="106,112 126,120 126,136 106,128"
            fill={relayState ? '#FDE047' : '#0F172A'}
            stroke={relayState ? '#FACC15' : '#475569'}
            strokeWidth="1.2"
          />

          {/* Cửa chính (Door 1 - mặt trái) */}
          <Polygon
            points={
              door1Open
                ? '138,125 154,132 146,166 138,163'
                : '138,125 156,133 156,170 138,163'
            }
            fill={door1Open ? 'rgba(239, 68, 68, 0.35)' : '#0F172A'}
            stroke={door1Color}
            strokeWidth="1.8"
          />
          <SvgText x="86" y="176" fill={door1Color} fontSize="10" fontWeight="bold">
            {door1Open ? 'Cửa 1: MỞ!' : 'Cửa 1: Đóng'}
          </SvgText>

          {/* Cửa sau / Cửa sổ hông (Door 2 - mặt phải) */}
          <Polygon
            points={
              door2Open
                ? '196,124 214,116 220,148 196,158'
                : '196,124 218,115 218,150 196,159'
            }
            fill={door2Open ? 'rgba(239, 68, 68, 0.35)' : '#0F172A'}
            stroke={door2Color}
            strokeWidth="1.8"
          />
          <SvgText x="195" y="176" fill={door2Color} fontSize="10" fontWeight="bold">
            {door2Open ? 'Cửa 2: MỞ!' : 'Cửa 2: Đóng'}
          </SvgText>

          {/* Mái nhà bên trái */}
          <Polygon
            points="170,42 82,90 170,126"
            fill={roofFill}
            stroke={roofAccent}
            strokeWidth="1.8"
          />

          {/* Mái nhà bên phải */}
          <Polygon
            points="170,42 258,90 170,126"
            fill={securityArmed ? '#2A121B' : '#0F291F'}
            stroke={roofAccent}
            strokeWidth="1.8"
          />

          {/* Huy hiệu Khiên An ninh trên đỉnh mái */}
          <Circle cx="170" cy="40" r="15" fill="#0B1120" stroke={roofAccent} strokeWidth="2" />
          <SvgText x="170" y="44" fill={roofAccent} fontSize="10" fontWeight="bold" textAnchor="middle">
            {securityArmed ? 'LOCK' : 'OPEN'}
          </SvgText>

          {/* Radar HC-SR04 hành lang */}
          <G>
            <Circle
              cx="274"
              cy="142"
              r="14"
              fill={nearObj ? 'rgba(245, 158, 11, 0.2)' : 'rgba(56, 189, 248, 0.12)'}
              stroke={nearObj ? colors.warning : colors.primary}
              strokeDasharray="3,2"
              strokeWidth="1.2"
            />
            <SvgText
              x="274"
              y="146"
              fill={nearObj ? colors.warning : colors.primary}
              fontSize="9"
              fontWeight="bold"
              textAnchor="middle"
            >
              {telemetry ? `${Math.round(telemetry.distanceCm)}cm` : '--'}
            </SvgText>
          </G>

          {/* Thẻ PM2.5 góc trên trái */}
          <Rect
            x="10"
            y="12"
            width="92"
            height="34"
            rx="8"
            fill={airBad ? 'rgba(239,68,68,0.18)' : 'rgba(15,23,42,0.85)'}
            stroke={airBad ? colors.danger : colors.border}
            strokeWidth="1"
          />
          <SvgText x="56" y="26" fill={colors.textSecondary} fontSize="9" textAnchor="middle">
            Bụi PM2.5
          </SvgText>
          <SvgText
            x="56"
            y="40"
            fill={airBad ? colors.danger : colors.primary}
            fontSize="12"
            fontWeight="bold"
            textAnchor="middle"
          >
            {telemetry ? `${telemetry.pm25} µg/m³` : '--'}
          </SvgText>

          {/* Thẻ Pin UPS góc trên phải */}
          <Rect
            x="238"
            y="12"
            width="92"
            height="34"
            rx="8"
            fill={upsLow ? 'rgba(239,68,68,0.18)' : 'rgba(15,23,42,0.85)'}
            stroke={upsLow ? colors.danger : colors.border}
            strokeWidth="1"
          />
          <SvgText x="284" y="26" fill={colors.textSecondary} fontSize="9" textAnchor="middle">
            Nguồn UPS
          </SvgText>
          <SvgText
            x="284"
            y="40"
            fill={upsLow ? colors.danger : colors.success}
            fontSize="12"
            fontWeight="bold"
            textAnchor="middle"
          >
            {telemetry ? `${telemetry.upsVoltage.toFixed(2)} V` : '--'}
          </SvgText>

          {/* Đường nối minh họa tải đèn */}
          <Line
            x1="116"
            y1="116"
            x2="116"
            y2="92"
            stroke={relayState ? '#FACC15' : '#334155'}
            strokeDasharray="2,2"
            strokeWidth="1"
          />
        </Svg>
      </View>

      <View style={styles.quickRow}>
        <TouchableOpacity
          style={[styles.quickBtn, relayState && styles.quickBtnLit]}
          onPress={onToggleRelay}
          disabled={relayPending}
        >
          <Text style={[styles.quickBtnText, relayState && { color: '#FDE047' }]}>
            {relayPending ? 'Đang đồng bộ...' : relayState ? '💡 Đèn/Relay: BẬT' : '💡 Đèn/Relay: TẮT'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickBtn,
            securityArmed ? styles.quickBtnArmed : styles.quickBtnDisarmed,
          ]}
          onPress={onToggleArmed}
          disabled={armedPending}
        >
          <Text
            style={[
              styles.quickBtnText,
              { color: securityArmed ? colors.danger : colors.success },
            ]}
          >
            {armedPending
              ? 'Đang đồng bộ...'
              : securityArmed
                ? '🛡️ An ninh: BẬT'
                : '🛡️ An ninh: TẮT'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  header: { marginBottom: spacing.xs },
  title: { fontSize: 15, fontWeight: '800', color: colors.textPrimary },
  subtitle: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  svgWrapper: {
    backgroundColor: '#0A101F',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginTop: spacing.xs,
    overflow: 'hidden',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.sm,
  },
  quickBtn: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingVertical: 10,
    alignItems: 'center',
  },
  quickBtnLit: {
    borderColor: '#FACC15',
    backgroundColor: 'rgba(250, 204, 21, 0.12)',
  },
  quickBtnArmed: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerBg,
  },
  quickBtnDisarmed: {
    borderColor: colors.success,
    backgroundColor: colors.successBg,
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
  },
});
