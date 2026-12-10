import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Line, Marker, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import {
  BlindsIcon,
  BulbIcon,
  CpuIcon,
  DoorIcon,
  HomeSceneIcon,
  ShieldIcon,
  SlidersIcon,
  SproutIcon,
  WifiIcon,
  ZapIcon,
} from '@/core/components/AppIcons';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import {
  navigateToCharts,
  navigateToControls,
  navigateToDashboard,
  navigateToSecurity,
} from '@/navigation/navigationRef';

const SVG_FONT = 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif';

type SectionTab = 'ALL' | 'VERTICAL' | 'HORIZONTAL' | 'TECH';

interface VerticalFlow {
  id: string;
  title: string;
  tag: string;
  steps: string[];
}

const VERTICAL_FLOWS: VerticalFlow[] = [
  {
    id: 'telemetry',
    title: 'Giám sát thời gian thực',
    tag: 'Edge → Cloud → App',
    steps: [
      'ESP32 Core 1 đọc 7 cảm biến (ADC1, DHT22, HC-SR04, Hall) qua xSensorMutex',
      'Core 0 phát JSON lên smarthome/ESP32_SH_01/telemetry (~0.8–2.5s, MQTTS :8883)',
      'EMQX phát đồng thời về Mobile (WSS :8084) & Backend Subscriber',
      'Backend lưu Supabase (sensor_logs), cache Redis & chạy Rule Engine',
    ],
  },
  {
    id: 'control',
    title: 'Điều khiển hai chiều',
    tag: 'App → Cloud → Edge',
    steps: [
      'Người dùng bật/tắt Relay, An ninh, Đèn NeoPixel hoặc kéo Rèm Servo',
      'App gửi QoS 1 vào cmd/{relay|security|light|shade} kèm REST /control',
      'ESP32 kích hoạt phần cứng GPIO 23, 2, 15 và xác nhận state/* (Retain)',
      'Trạng thái mới đồng bộ tức thời về mọi thiết bị & PostgreSQL',
    ],
  },
  {
    id: 'keypad',
    title: 'Xác thực cửa Keypad 3x4',
    tag: 'Edge ↔ Backend',
    steps: [
      'Nhập 4 số + # trên Keypad Wokwi (OLED che dấu *)',
      'ESP32 gửi keypad/request → Backend đối chiếu bcrypt keypad_pin_hash',
      'Đúng PIN: trả keypad/response, tắt bảo vệ & mở chốt Relay 5 giây',
      'Sai 3 lần (đếm trên Upstash Redis): khóa 30s & gửi Push cảnh báo',
    ],
  },
  {
    id: 'push',
    title: 'Cảnh báo đẩy 3 trạng thái',
    tag: 'Edge / Server → Push',
    steps: [
      'Sự cố (Gas, PM2.5, Nhiệt >38°C, UPS <3.3V, Xâm nhập) từ ESP32/Rule Engine',
      'Ghi access_logs trên Supabase & đẩy job vào hàng đợi BullMQ (Upstash)',
      'Worker gửi Expo Push / FCM (retry 3 lần, tự dọn token hỏng)',
      'Mobile xử lý Foreground (Toast), Background & Killed (Deep Link Chi tiết)',
    ],
  },
];

interface FeatureDomain {
  id: string;
  name: string;
  accent: string;
  edge: string;
  cloud: string;
  app: string;
  ctaLabel: string;
  onNavigate: () => void;
}

const FEATURE_DOMAINS: FeatureDomain[] = [
  {
    id: 'lighting',
    name: 'Chiếu sáng thông minh',
    accent: '#D97706',
    edge: 'NeoPixel RGB (GPIO 2) — dimming 0–100%, 3 tông Ấm / Trung tính / Lạnh',
    cloud: 'cmd/light ↔ state/light (Retain) · lưu light_on/brightness/mode trong bảng devices',
    app: 'SmartLightingCard + phản chiếu nón sáng trực tiếp trong Ngôi nhà 2.5D',
    ctaLabel: 'Mở Điều khiển ›',
    onNavigate: navigateToControls,
  },
  {
    id: 'security',
    name: 'An ninh & Kiểm soát cửa',
    accent: colors.danger,
    edge: '2 cảm biến cửa Hall (GPIO 25, 27), Keypad 3x4, Relay chốt/còi (GPIO 23), HC-SR04',
    cloud: 'cmd/security, keypad/request↔response, alerts · bảng access_logs & API PUT /pin',
    app: 'DoorSecurityCard, KeypadPinSection, Nhật ký sự kiện lọc & đánh dấu đã kiểm tra',
    ctaLabel: 'Mở An ninh ›',
    onNavigate: navigateToSecurity,
  },
  {
    id: 'climate',
    name: 'Khí hậu & Tưới tự động',
    accent: colors.success,
    edge: 'DHT22 (GPIO 26), Độ ẩm đất ADC1 (GPIO 34) · Hysteresis <30% bật bơm, ≥45% tự tắt',
    cloud: 'telemetry → bảng sensor_logs (index device_id, recorded_at) · CRUD /rules',
    app: 'Thẻ cảm biến + Hover SVG trên Giám sát, Biểu đồ 7 kênh & Luật tự động',
    ctaLabel: 'Mở Biểu đồ ›',
    onNavigate: () => navigateToCharts('temperature'),
  },
  {
    id: 'shade',
    name: 'Rèm & Cổng tự động',
    accent: '#0284C7',
    edge: 'Servo SG90 (GPIO 15, góc 0°–180°) & Relay mở chốt cửa 5s',
    cloud: 'cmd/shade ↔ state/shade (Retain) · lưu shade_percent trong bảng devices',
    app: 'SmartShadeCard (0–100%, ±10%) & thao tác nhanh ngay trên mô hình nhà',
    ctaLabel: 'Mở Điều khiển ›',
    onNavigate: navigateToControls,
  },
  {
    id: 'safety',
    name: 'Cảm biến an toàn sớm',
    accent: colors.accent,
    edge: 'Gas MQ2 (VP/36 >600 ppm), PM2.5 (GPIO 35 >150), UPS (GPIO 32 <3.3V), Nhiệt (>38°C)',
    cloud: 'Topic alerts, Rule Engine cooldown 60s & hàng đợi BullMQ Push Worker',
    app: 'SafetyAlertBanner, GlobalAlertToast, nút Sự kiện trên Navbar & AlertDetail',
    ctaLabel: 'Mở Giám sát ›',
    onNavigate: navigateToDashboard,
  },
  {
    id: 'scenes',
    name: 'Ngữ cảnh & Ngôi nhà 2.5D',
    accent: colors.textPrimary,
    edge: 'Đồng bộ cùng lúc Relay, An ninh, Đèn NeoPixel và Rèm Servo',
    cloud: 'POST /devices/:code/scenes/{HOME|AWAY|NIGHT} + ghi SCENE_RUN vào access_logs',
    app: 'SmartScenesBar 1 chạm + mô hình SVG Ngôi nhà 2.5D hiển thị đủ 2 cửa & cảm biến',
    ctaLabel: 'Mở Ngôi nhà ›',
    onNavigate: navigateToControls,
  },
];

interface TechItem {
  name: string;
  layer: 'Edge' | 'Broker' | 'Backend' | 'Data & Queue' | 'Mobile';
  protocol: string;
  role: string;
  impact: string;
}

const TECH_STACK: TechItem[] = [
  {
    name: 'ESP32 Wokwi + FreeRTOS',
    layer: 'Edge',
    protocol: 'MQTTS TLS :8883',
    role: 'Mô phỏng 13 linh kiện phần cứng; tách Core 0 (Wi-Fi/TLS) và Core 1 (cảm biến, OLED, Keypad) tránh treo mạch.',
    impact: 'Mất mạng không làm gián đoạn OLED, Keypad hay tưới tự động tại biên.',
  },
  {
    name: 'EMQX Cloud Serverless v5',
    layer: 'Broker',
    protocol: 'MQTTS :8883 · WSS :8084',
    role: 'Trạm trung chuyển Pub/Sub real-time cho 13 nhánh topic với Auth 3 user, ACL Whitelist, QoS 1, Retain & LWT.',
    impact: 'Xương sống thời gian thực giữa ESP32, Backend và Mobile App.',
  },
  {
    name: 'Render (Node.js / Express / TS)',
    layer: 'Backend',
    protocol: 'HTTPS REST · Swagger',
    role: 'Cung cấp REST API (JWT + Zod), chạy MQTT Subscriber, Rule Engine và BullMQ Push Worker.',
    impact: 'Nếu ngủ đông (Free 15 phút), luồng ESP32 ↔ EMQX ↔ App đang mở vẫn chạy; cần ping /health hoặc gọi lại để đánh thức.',
  },
  {
    name: 'Supabase (PostgreSQL 16 + Prisma)',
    layer: 'Data & Queue',
    protocol: 'PostgreSQL SSL :5432',
    role: 'Lưu bền vững 6 bảng ERD: users, devices, sensor_logs, access_logs, automation_rules, user_fcm_tokens.',
    impact: 'Nguồn dữ liệu gốc cho biểu đồ lịch sử, nhật ký sự kiện và xác thực tài khoản/PIN.',
  },
  {
    name: 'Upstash Redis + BullMQ',
    layer: 'Data & Queue',
    protocol: 'TLS rediss://',
    role: 'Cache snapshot mới nhất, lưu cooldown 60s chống spam luật, đếm sai PIN Keypad và làm hàng đợi gửi Push.',
    impact: 'Giảm tải DB, chống gửi trùng cảnh báo và đảm bảo Push retry 3 lần khi lỗi mạng.',
  },
  {
    name: 'Expo Push / Firebase FCM',
    layer: 'Backend',
    protocol: 'HTTPS Push Gateway',
    role: 'Gửi cảnh báo khẩn cấp tới điện thoại ở cả 3 trạng thái: đang mở, chạy nền và tắt hẳn app.',
    impact: 'Kênh đánh thức người dùng tức thời khi có xâm nhập, rò gas hoặc cháy.',
  },
  {
    name: 'React Native + Expo 54 + TypeScript',
    layer: 'Mobile',
    protocol: 'WSS :8084 · HTTPS',
    role: 'Ứng dụng đa nền tảng (iOS/Android/Web) theo Clean Architecture + MVVM, Zustand, Zod và react-native-svg.',
    impact: 'Giao diện quản trị 5 tab, hỗ trợ cả dữ liệu Wokwi thật lẫn mô phỏng Random Walk.',
  },
];

const CROSS_CUTTING = [
  {
    title: 'Bảo mật đa lớp',
    items: [
      'Mã hóa TLS toàn tuyến: MQTTS :8883, WSS :8084, HTTPS, PostgreSQL SSL & Upstash rediss://',
      'EMQX ACL Whitelist (chặn homeowner_01 giả mạo telemetry/keypad/response)',
      'JWT Guard + tự phục hồi phiên 401, bcrypt cho mật khẩu/PIN, Zod validate mọi payload',
    ],
  },
  {
    title: 'Chịu lỗi & Phục hồi',
    items: [
      'ESP32 Dual-Core: Core 1 chạy độc lập Core 0, nới Watchdog 30s cho bắt tay TLS trên Wokwi',
      'LWT (offline) & Birth (online) Retain tự khóa công tắc phần cứng khi thiết bị rớt mạng',
      'MQTT Exponential Backoff (1s → 30s) & chế độ Mô phỏng Random Walk dự phòng demo',
    ],
  },
];

function renderDomainIcon(id: string, color: string) {
  if (id === 'lighting') return <BulbIcon size={16} color={color} />;
  if (id === 'security') return <DoorIcon size={16} color={color} />;
  if (id === 'climate') return <SproutIcon size={16} color={color} />;
  if (id === 'shade') return <BlindsIcon size={16} color={color} />;
  if (id === 'safety') return <ShieldIcon size={16} color={color} />;
  return <HomeSceneIcon size={16} color={color} />;
}

export function ArchitectureScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 900;
  const [activeTab, setActiveTab] = useState<SectionTab>('ALL');
  const [selectedFlowId, setSelectedFlowId] = useState<string>('telemetry');
  const [selectedDomainId, setSelectedDomainId] = useState<string>('lighting');

  const activeFlow = VERTICAL_FLOWS.find((f) => f.id === selectedFlowId) ?? VERTICAL_FLOWS[0];
  const activeDomain =
    FEATURE_DOMAINS.find((d) => d.id === selectedDomainId) ?? FEATURE_DOMAINS[0];

  const showVertical = activeTab === 'ALL' || activeTab === 'VERTICAL';
  const showHorizontal = activeTab === 'ALL' || activeTab === 'HORIZONTAL';
  const showTech = activeTab === 'ALL' || activeTab === 'TECH';

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.container, isWide && styles.containerWide]}
    >
      {/* Editorial Header */}
      <View style={styles.header}>
        <Text style={styles.eyebrow}>SmartHome IoT · /architecture</Text>
        <Text style={styles.pageTitle}>Kiến trúc tổng quan hệ thống</Text>
        <Text style={styles.pageLead}>
          Ánh xạ chiều dọc 3 tầng, ánh xạ chiều ngang 6 nhóm chức năng và vai trò từng công nghệ.
        </Text>

        <View style={styles.tabRow}>
          {(
            [
              { key: 'ALL', label: 'Tất cả' },
              { key: 'VERTICAL', label: 'Chiều dọc (3 tầng)' },
              { key: 'HORIZONTAL', label: 'Chiều ngang (Chức năng)' },
              { key: 'TECH', label: 'Công nghệ & Vai trò' },
            ] as const
          ).map((t) => {
            const active = activeTab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[styles.tabChip, active && styles.tabChipActive]}
                onPress={() => setActiveTab(t.key)}
              >
                <Text style={[styles.tabChipText, active && styles.tabChipTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* SECTION 1: VERTICAL ARCHITECTURE */}
      {showVertical ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHead}>
            <SlidersIcon size={17} color={colors.textPrimary} />
            <Text style={styles.sectionTitle}>1. Ánh xạ chiều dọc — Kiến trúc 3 tầng</Text>
          </View>

          <View style={styles.diagramBox}>
            <Svg width="100%" height={315} viewBox="0 0 640 315">
              {/* Tier 3: Mobile App */}
              <Rect
                x="24"
                y="14"
                width="592"
                height="72"
                rx="10"
                fill="#FFFFFF"
                stroke="#191919"
                strokeWidth="1.4"
              />
              <Rect x="38" y="26" width="84" height="20" rx="10" fill="#191919" />
              <SvgText
                x="80"
                y="39.5"
                fontFamily={SVG_FONT}
                fontSize="10"
                fontWeight="700"
                fill="#FFFFFF"
                textAnchor="middle"
              >
                TẦNG 3 · 60%
              </SvgText>
              <SvgText
                x="132"
                y="40"
                fontFamily={SVG_FONT}
                fontSize="13"
                fontWeight="700"
                fill="#191919"
              >
                Mobile & Web App (React Native · Expo 54 · TypeScript)
              </SvgText>
              <SvgText
                x="38"
                y="67"
                fontFamily={SVG_FONT}
                fontSize="11"
                fill="#6B6B6B"
              >
                5 Tabs Editorial UI · Ngôi nhà 2.5D SVG · Zustand MVVM · Paho MQTT WSS · Axios REST · Push 3 trạng thái
              </SvgText>

              {/* Connectors T3 <-> T2 */}
              <Line x1="160" y1="86" x2="160" y2="122" stroke="#1A8917" strokeWidth="1.6" />
              <Polygon points="155,116 165,116 160,123" fill="#1A8917" />
              <Polygon points="155,92 165,92 160,85" fill="#1A8917" />
              <SvgText x="170" y="108" fontFamily={SVG_FONT} fontSize="10" fontWeight="600" fill="#1A8917">
                WSS :8084
              </SvgText>

              <Line x1="340" y1="86" x2="340" y2="122" stroke="#191919" strokeWidth="1.5" />
              <Polygon points="335,116 345,116 340,123" fill="#191919" />
              <Polygon points="335,92 345,92 340,85" fill="#191919" />
              <SvgText x="350" y="108" fontFamily={SVG_FONT} fontSize="10" fontWeight="600" fill="#191919">
                HTTPS REST + JWT
              </SvgText>

              <Line x1="510" y1="122" x2="510" y2="86" stroke="#FF6719" strokeWidth="1.5" strokeDasharray="4 2" />
              <Polygon points="505,92 515,92 510,85" fill="#FF6719" />
              <SvgText x="520" y="108" fontFamily={SVG_FONT} fontSize="10" fontWeight="600" fill="#FF6719">
                Expo / FCM Push
              </SvgText>

              {/* Tier 2: Cloud Broker & Backend */}
              <Rect
                x="24"
                y="124"
                width="592"
                height="84"
                rx="10"
                fill="#F3F6F2"
                stroke="#D6DFD3"
                strokeWidth="1.4"
              />
              <Rect x="38" y="135" width="84" height="20" rx="10" fill="#1A8917" />
              <SvgText
                x="80"
                y="148.5"
                fontFamily={SVG_FONT}
                fontSize="10"
                fontWeight="700"
                fill="#FFFFFF"
                textAnchor="middle"
              >
                TẦNG 2 · 20%
              </SvgText>
              <SvgText
                x="132"
                y="149"
                fontFamily={SVG_FONT}
                fontSize="13"
                fontWeight="700"
                fill="#191919"
              >
                Cloud Broker & Backend (EMQX · Render · Supabase · Upstash)
              </SvgText>

              {/* Sub-boxes inside Tier 2 */}
              <Rect x="38" y="164" width="176" height="32" rx="6" fill="#FFFFFF" stroke="#D6D3C9" strokeWidth="1" />
              <SvgText x="126" y="184" fontFamily={SVG_FONT} fontSize="10.5" fontWeight="600" fill="#191919" textAnchor="middle">
                EMQX Serverless (ACL · LWT)
              </SvgText>

              <Rect x="228" y="164" width="184" height="32" rx="6" fill="#FFFFFF" stroke="#D6D3C9" strokeWidth="1" />
              <SvgText x="320" y="184" fontFamily={SVG_FONT} fontSize="10.5" fontWeight="600" fill="#191919" textAnchor="middle">
                Render API · RuleEngine · Worker
              </SvgText>

              <Rect x="426" y="164" width="176" height="32" rx="6" fill="#FFFFFF" stroke="#D6D3C9" strokeWidth="1" />
              <SvgText x="514" y="184" fontFamily={SVG_FONT} fontSize="10.5" fontWeight="600" fill="#191919" textAnchor="middle">
                Supabase PG · Upstash Redis
              </SvgText>

              {/* Connectors T2 <-> T1 */}
              <Line x1="220" y1="208" x2="220" y2="236" stroke="#1A8917" strokeWidth="1.6" />
              <Polygon points="215,230 225,230 220,237" fill="#1A8917" />
              <Polygon points="215,214 225,214 220,207" fill="#1A8917" />
              <SvgText x="232" y="226" fontFamily={SVG_FONT} fontSize="10" fontWeight="600" fill="#1A8917">
                MQTTS TLS :8883 (13 nhánh topic · QoS 1 · Retain)
              </SvgText>

              {/* Tier 1: Edge Firmware */}
              <Rect
                x="24"
                y="238"
                width="592"
                height="66"
                rx="10"
                fill="#FBF6F0"
                stroke="#E6D9CB"
                strokeWidth="1.4"
              />
              <Rect x="38" y="249" width="84" height="20" rx="10" fill="#FF6719" />
              <SvgText
                x="80"
                y="262.5"
                fontFamily={SVG_FONT}
                fontSize="10"
                fontWeight="700"
                fill="#FFFFFF"
                textAnchor="middle"
              >
                TẦNG 1 · 20%
              </SvgText>
              <SvgText
                x="132"
                y="263"
                fontFamily={SVG_FONT}
                fontSize="13"
                fontWeight="700"
                fill="#191919"
              >
                Thiết bị biên ESP32 Wokwi (FreeRTOS Dual-Core)
              </SvgText>
              <SvgText x="38" y="288" fontFamily={SVG_FONT} fontSize="11" fill="#6B6B6B">
                Core 0: TaskCloudSync (TLS 16KB, WDT 30s) · Core 1: Cảm biến ADC1, OLED SSD1306, Keypad 3x4, NeoPixel, Servo, Relay
              </SvgText>
            </Svg>
          </View>

          {/* 4 Vertical Flows selector */}
          <Text style={styles.subHeading}>4 luồng dữ liệu xuyên tầng</Text>
          <View style={styles.chipRow}>
            {VERTICAL_FLOWS.map((flow) => {
              const active = flow.id === activeFlow.id;
              return (
                <TouchableOpacity
                  key={flow.id}
                  style={[styles.pillChip, active && styles.pillChipActive]}
                  onPress={() => setSelectedFlowId(flow.id)}
                >
                  <Text style={[styles.pillChipText, active && styles.pillChipTextActive]}>
                    {flow.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.flowDetailBox}>
            <View style={styles.flowHeader}>
              <Text style={styles.flowTitle}>{activeFlow.title}</Text>
              <Text style={styles.flowTag}>{activeFlow.tag}</Text>
            </View>
            {activeFlow.steps.map((step, idx) => (
              <View key={step} style={styles.stepRow}>
                <View style={styles.stepIndex}>
                  <Text style={styles.stepIndexText}>{idx + 1}</Text>
                </View>
                <Text style={styles.stepText}>{step}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* SECTION 2: HORIZONTAL FEATURE MAPPING */}
      {showHorizontal ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHead}>
            <ZapIcon size={17} color={colors.accent} />
            <Text style={styles.sectionTitle}>2. Ánh xạ chiều ngang — 6 nhóm chức năng</Text>
          </View>

          <View style={styles.chipRow}>
            {FEATURE_DOMAINS.map((domain) => {
              const active = domain.id === activeDomain.id;
              return (
                <TouchableOpacity
                  key={domain.id}
                  style={[styles.pillChip, active && styles.pillChipActive]}
                  onPress={() => setSelectedDomainId(domain.id)}
                >
                  {renderDomainIcon(domain.id, active ? colors.surface : domain.accent)}
                  <Text style={[styles.pillChipText, active && styles.pillChipTextActive]}>
                    {domain.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Selected Domain Horizontal Trace */}
          <View style={styles.domainCard}>
            <View style={styles.domainHeader}>
              <View style={styles.domainTitleWrap}>
                {renderDomainIcon(activeDomain.id, activeDomain.accent)}
                <Text style={styles.domainTitle}>{activeDomain.name}</Text>
              </View>
              <TouchableOpacity style={styles.navLinkBtn} onPress={activeDomain.onNavigate}>
                <Text style={styles.navLinkText}>{activeDomain.ctaLabel}</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.traceGrid, isWide && styles.traceGridWide]}>
              <View style={styles.traceCol}>
                <Text style={[styles.traceLabel, { color: colors.accent }]}>Tầng 1 · Thiết bị biên</Text>
                <Text style={styles.traceBody}>{activeDomain.edge}</Text>
              </View>
              <View style={styles.traceCol}>
                <Text style={[styles.traceLabel, { color: colors.success }]}>Tầng 2 · Broker & Backend</Text>
                <Text style={styles.traceBody}>{activeDomain.cloud}</Text>
              </View>
              <View style={styles.traceCol}>
                <Text style={[styles.traceLabel, { color: colors.textPrimary }]}>Tầng 3 · Giao diện App</Text>
                <Text style={styles.traceBody}>{activeDomain.app}</Text>
              </View>
            </View>
          </View>

          {/* Cross-Cutting Layers */}
          <Text style={styles.subHeading}>Lớp kỹ thuật xuyên suốt</Text>
          <View style={[styles.crossGrid, isWide && styles.crossGridWide]}>
            {CROSS_CUTTING.map((group) => (
              <View key={group.title} style={styles.crossCard}>
                <Text style={styles.crossTitle}>{group.title}</Text>
                {group.items.map((item) => (
                  <Text key={item} style={styles.crossItem}>
                    • {item}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* SECTION 3: TECHNOLOGY STACK & ROLES */}
      {showTech ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHead}>
            <CpuIcon size={17} color={colors.textPrimary} />
            <Text style={styles.sectionTitle}>3. Công nghệ cốt lõi & vai trò từng thành phần</Text>
          </View>

          {TECH_STACK.map((tech, idx) => (
            <View
              key={tech.name}
              style={[styles.techRow, idx === TECH_STACK.length - 1 && styles.rowLast]}
            >
              <View style={styles.techTop}>
                <View style={styles.techNameWrap}>
                  <Text style={styles.techName}>{tech.name}</Text>
                  <View style={styles.layerBadge}>
                    <Text style={styles.layerBadgeText}>{tech.layer}</Text>
                  </View>
                </View>
                <View style={styles.protoWrap}>
                  <WifiIcon size={12} color={colors.textSecondary} />
                  <Text style={styles.protoText}>{tech.protocol}</Text>
                </View>
              </View>
              <Text style={styles.techRole}>{tech.role}</Text>
              <Text style={styles.techImpact}>Ảnh hưởng: {tech.impact}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: {
    padding: spacing.lg,
    paddingBottom: 48,
    width: '100%',
    alignSelf: 'center',
  },
  containerWide: {
    width: '90%',
    maxWidth: 1120,
  },
  header: {
    marginBottom: spacing.lg,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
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
    lineHeight: 20,
  },
  tabRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing.md,
  },
  tabChip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  tabChipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  tabChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  tabChipTextActive: {
    color: colors.surface,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: 10,
  },
  diagramBox: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 8,
    alignItems: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },
  pillChip: {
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
  pillChipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  pillChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pillChipTextActive: {
    color: colors.surface,
  },
  flowDetailBox: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  flowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  flowTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  flowTag: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  stepIndex: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepIndexText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.surface,
  },
  stepText: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 19,
  },
  domainCard: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  domainHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  domainTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  domainTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  navLinkBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  navLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  traceGrid: {
    gap: 10,
  },
  traceGridWide: {
    flexDirection: 'row',
  },
  traceCol: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: 12,
  },
  traceLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
  },
  traceBody: {
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 19,
  },
  crossGrid: {
    gap: 12,
  },
  crossGridWide: {
    flexDirection: 'row',
  },
  crossCard: {
    flex: 1,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  crossTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  crossItem: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: 4,
  },
  techRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  techTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 5,
  },
  techNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  techName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  layerBadge: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  layerBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  protoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  protoText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  techRole: {
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 19,
  },
  techImpact: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 17,
  },
});
