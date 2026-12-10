import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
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
  navigateToLab3Guide,
  navigateToSecurity,
} from '@/navigation/navigationRef';

type NodeId =
  | 't3_ui'
  | 't3_wss'
  | 't3_rest'
  | 't3_push'
  | 't2_emqx'
  | 't2_render'
  | 't2_supabase'
  | 't2_upstash'
  | 't2_fcm'
  | 't1_core0'
  | 't1_sensors'
  | 't1_security'
  | 't1_actuators';

type LinkId = 'wss' | 'rest' | 'push' | 'mqtts';

type TechId =
  | 'esp32'
  | 'emqx'
  | 'render'
  | 'supabase'
  | 'upstash'
  | 'push'
  | 'rn';

interface SelectionState {
  kind: 'none' | 'flow' | 'domain' | 'tech';
  id: string | null;
}

interface VerticalFlow {
  id: string;
  title: string;
  tag: string;
  steps: string[];
  nodes: NodeId[];
  links: LinkId[];
  techs: TechId[];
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
      'Backend lưu Supabase (sensor_logs), cache Upstash Redis & chạy Rule Engine',
    ],
    nodes: ['t1_sensors', 't1_core0', 't2_emqx', 't2_render', 't2_supabase', 't2_upstash', 't3_wss', 't3_ui'],
    links: ['mqtts', 'wss'],
    techs: ['esp32', 'emqx', 'render', 'supabase', 'upstash', 'rn'],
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
    nodes: ['t3_ui', 't3_wss', 't3_rest', 't2_emqx', 't2_render', 't2_supabase', 't1_core0', 't1_actuators'],
    links: ['wss', 'rest', 'mqtts'],
    techs: ['rn', 'emqx', 'render', 'supabase', 'esp32'],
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
    nodes: ['t1_security', 't1_core0', 't2_emqx', 't2_render', 't2_supabase', 't2_upstash', 't2_fcm', 't3_push'],
    links: ['mqtts', 'push'],
    techs: ['esp32', 'emqx', 'render', 'supabase', 'upstash', 'push'],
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
    nodes: ['t1_sensors', 't1_security', 't1_core0', 't2_emqx', 't2_render', 't2_supabase', 't2_upstash', 't2_fcm', 't3_push', 't3_ui'],
    links: ['mqtts', 'push'],
    techs: ['esp32', 'emqx', 'render', 'supabase', 'upstash', 'push', 'rn'],
  },
];

interface FeatureDomain {
  id: string;
  name: string;
  accent: string;
  mappedFlowId: string;
  edge: string;
  cloud: string;
  app: string;
  ctaLabel: string;
  onNavigate: () => void;
  nodes: NodeId[];
  links: LinkId[];
  techs: TechId[];
}

const FEATURE_DOMAINS: FeatureDomain[] = [
  {
    id: 'lighting',
    name: 'Chiếu sáng',
    accent: '#D97706',
    mappedFlowId: 'control',
    edge: 'NeoPixel RGB (GPIO 2) — dimming 0–100%, 3 tông Ấm / Trung tính / Lạnh',
    cloud: 'cmd/light ↔ state/light (Retain) · lưu light_on/brightness/mode trong bảng devices',
    app: 'SmartLightingCard + phản chiếu nón sáng trực tiếp trong Ngôi nhà 2.5D',
    ctaLabel: 'Mở Điều khiển ›',
    onNavigate: navigateToControls,
    nodes: ['t3_ui', 't3_wss', 't3_rest', 't2_emqx', 't2_render', 't2_supabase', 't1_core0', 't1_actuators'],
    links: ['wss', 'rest', 'mqtts'],
    techs: ['rn', 'emqx', 'render', 'supabase', 'esp32'],
  },
  {
    id: 'security',
    name: 'An ninh & Cửa',
    accent: colors.danger,
    mappedFlowId: 'keypad',
    edge: '2 cảm biến cửa Hall (GPIO 25, 27), Keypad 3x4, Relay chốt/còi (GPIO 23), HC-SR04',
    cloud: 'cmd/security, keypad/request↔response, alerts · access_logs & API PUT /pin',
    app: 'DoorSecurityCard, KeypadPinSection, Nhật ký sự kiện lọc & đánh dấu đã kiểm tra',
    ctaLabel: 'Mở An ninh ›',
    onNavigate: navigateToSecurity,
    nodes: ['t1_security', 't1_core0', 't2_emqx', 't2_render', 't2_supabase', 't2_upstash', 't2_fcm', 't3_wss', 't3_rest', 't3_push', 't3_ui'],
    links: ['mqtts', 'wss', 'rest', 'push'],
    techs: ['esp32', 'emqx', 'render', 'supabase', 'upstash', 'push', 'rn'],
  },
  {
    id: 'climate',
    name: 'Khí hậu & Tưới',
    accent: colors.success,
    mappedFlowId: 'telemetry',
    edge: 'DHT22 (GPIO 26), Độ ẩm đất ADC1 (GPIO 34) · Hysteresis <30% bật bơm, ≥45% tắt',
    cloud: 'telemetry → sensor_logs (index device_id, recorded_at) · CRUD /rules',
    app: 'Thẻ cảm biến + Hover SVG trên Giám sát, Biểu đồ 7 kênh & Luật tự động',
    ctaLabel: 'Mở Biểu đồ ›',
    onNavigate: () => navigateToCharts('temperature'),
    nodes: ['t1_sensors', 't1_actuators', 't1_core0', 't2_emqx', 't2_render', 't2_supabase', 't2_upstash', 't3_wss', 't3_rest', 't3_ui'],
    links: ['mqtts', 'wss', 'rest'],
    techs: ['esp32', 'emqx', 'render', 'supabase', 'upstash', 'rn'],
  },
  {
    id: 'shade',
    name: 'Rèm & Cổng',
    accent: '#0284C7',
    mappedFlowId: 'control',
    edge: 'Servo SG90 (GPIO 15, góc 0°–180°) & Relay mở chốt cửa 5s',
    cloud: 'cmd/shade ↔ state/shade (Retain) · lưu shade_percent trong bảng devices',
    app: 'SmartShadeCard (0–100%, ±10%) & thao tác nhanh ngay trên mô hình nhà',
    ctaLabel: 'Mở Điều khiển ›',
    onNavigate: navigateToControls,
    nodes: ['t3_ui', 't3_wss', 't3_rest', 't2_emqx', 't2_render', 't2_supabase', 't1_core0', 't1_actuators'],
    links: ['wss', 'rest', 'mqtts'],
    techs: ['rn', 'emqx', 'render', 'supabase', 'esp32'],
  },
  {
    id: 'safety',
    name: 'An toàn sớm',
    accent: colors.accent,
    mappedFlowId: 'push',
    edge: 'Gas MQ2 (VP/36 >600 ppm), PM2.5 (GPIO 35 >150), UPS (GPIO 32 <3.3V), Nhiệt (>38°C)',
    cloud: 'Topic alerts, Rule Engine cooldown 60s & hàng đợi BullMQ Push Worker',
    app: 'SafetyAlertBanner, GlobalAlertToast, nút Sự kiện trên Navbar & AlertDetail',
    ctaLabel: 'Mở Giám sát ›',
    onNavigate: navigateToDashboard,
    nodes: ['t1_sensors', 't1_core0', 't2_emqx', 't2_render', 't2_supabase', 't2_upstash', 't2_fcm', 't3_wss', 't3_push', 't3_ui'],
    links: ['mqtts', 'wss', 'push'],
    techs: ['esp32', 'emqx', 'render', 'supabase', 'upstash', 'push', 'rn'],
  },
  {
    id: 'scenes',
    name: 'Ngữ cảnh & 2.5D',
    accent: colors.textPrimary,
    mappedFlowId: 'control',
    edge: 'Đồng bộ cùng lúc Relay, An ninh, Đèn NeoPixel và Rèm Servo',
    cloud: 'POST /devices/:code/scenes/{HOME|AWAY|NIGHT} + ghi SCENE_RUN vào access_logs',
    app: 'SmartScenesBar 1 chạm + mô hình SVG Ngôi nhà 2.5D hiển thị đủ 2 cửa & cảm biến',
    ctaLabel: 'Mở Ngôi nhà ›',
    onNavigate: navigateToControls,
    nodes: ['t3_ui', 't3_rest', 't3_wss', 't2_render', 't2_emqx', 't2_supabase', 't1_core0', 't1_actuators', 't1_security'],
    links: ['rest', 'wss', 'mqtts'],
    techs: ['rn', 'render', 'emqx', 'supabase', 'esp32'],
  },
];

interface TechItem {
  id: TechId;
  name: string;
  layer: string;
  protocol: string;
  role: string;
  nodes: NodeId[];
  links: LinkId[];
}

const TECH_STACK: TechItem[] = [
  {
    id: 'rn',
    name: 'React Native + Expo 54',
    layer: 'Tầng 3 · Mobile/Web',
    protocol: 'WSS :8084 · HTTPS',
    role: 'Giao diện 5 tab Clean Arch + MVVM, Zustand, Zod, Ngôi nhà 2.5D SVG & Mô phỏng.',
    nodes: ['t3_ui', 't3_wss', 't3_rest', 't3_push'],
    links: ['wss', 'rest', 'push'],
  },
  {
    id: 'emqx',
    name: 'EMQX Cloud Serverless v5',
    layer: 'Tầng 2 · Broker',
    protocol: 'MQTTS :8883 · WSS :8084',
    role: 'Pub/Sub real-time 13 nhánh topic với Auth 3 user, ACL Whitelist, QoS 1, Retain & LWT.',
    nodes: ['t2_emqx'],
    links: ['wss', 'mqtts'],
  },
  {
    id: 'render',
    name: 'Render (Node.js / Express)',
    layer: 'Tầng 2 · Backend',
    protocol: 'HTTPS REST · Swagger',
    role: 'Chạy REST API (JWT + Zod), MQTT Subscriber, Rule Engine và BullMQ Worker.',
    nodes: ['t2_render'],
    links: ['rest', 'mqtts'],
  },
  {
    id: 'supabase',
    name: 'Supabase (PostgreSQL 16)',
    layer: 'Tầng 2 · Database',
    protocol: 'PostgreSQL SSL :5432',
    role: 'Lưu 6 bảng ERD: users, devices, sensor_logs, access_logs, automation_rules, fcm_tokens.',
    nodes: ['t2_supabase'],
    links: ['rest'],
  },
  {
    id: 'upstash',
    name: 'Upstash Redis + BullMQ',
    layer: 'Tầng 2 · Cache/Queue',
    protocol: 'TLS rediss://',
    role: 'Cache snapshot mới nhất, cooldown 60s, đếm sai PIN Keypad & hàng đợi Push.',
    nodes: ['t2_upstash'],
    links: ['push'],
  },
  {
    id: 'push',
    name: 'Expo Push / Firebase FCM',
    layer: 'Tầng 2 · Push Gateway',
    protocol: 'HTTPS Push',
    role: 'Đẩy cảnh báo khẩn cấp tới điện thoại cả khi mở app, chạy nền hay tắt hẳn.',
    nodes: ['t2_fcm', 't3_push'],
    links: ['push'],
  },
  {
    id: 'esp32',
    name: 'ESP32 Wokwi + FreeRTOS',
    layer: 'Tầng 1 · Edge',
    protocol: 'MQTTS TLS :8883',
    role: '13 linh kiện phần cứng; Core 0 chạy mạng TLS, Core 1 đọc ADC1/OLED/Keypad độc lập.',
    nodes: ['t1_core0', 't1_sensors', 't1_security', 't1_actuators'],
    links: ['mqtts'],
  },
];

function renderDomainIcon(id: string, color: string) {
  if (id === 'lighting') return <BulbIcon size={15} color={color} />;
  if (id === 'security') return <DoorIcon size={15} color={color} />;
  if (id === 'climate') return <SproutIcon size={15} color={color} />;
  if (id === 'shade') return <BlindsIcon size={15} color={color} />;
  if (id === 'safety') return <ShieldIcon size={15} color={color} />;
  return <HomeSceneIcon size={15} color={color} />;
}

export function ArchitectureScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 960;

  const [selection, setSelection] = useState<SelectionState>({ kind: 'flow', id: 'telemetry' });

  const activeFlow =
    selection.kind === 'flow'
      ? VERTICAL_FLOWS.find((f) => f.id === selection.id) ?? null
      : selection.kind === 'domain'
        ? VERTICAL_FLOWS.find(
            (f) => f.id === FEATURE_DOMAINS.find((d) => d.id === selection.id)?.mappedFlowId
          ) ?? null
        : null;

  const activeDomain =
    selection.kind === 'domain'
      ? FEATURE_DOMAINS.find((d) => d.id === selection.id) ?? null
      : null;

  const activeTech =
    selection.kind === 'tech'
      ? TECH_STACK.find((t) => t.id === selection.id) ?? null
      : null;

  const hasFilter = selection.kind !== 'none';

  const highlightedNodes = new Set<NodeId>(
    selection.kind === 'flow'
      ? activeFlow?.nodes ?? []
      : selection.kind === 'domain'
        ? activeDomain?.nodes ?? []
        : selection.kind === 'tech'
          ? activeTech?.nodes ?? []
          : []
  );

  const highlightedLinks = new Set<LinkId>(
    selection.kind === 'flow'
      ? activeFlow?.links ?? []
      : selection.kind === 'domain'
        ? activeDomain?.links ?? []
        : selection.kind === 'tech'
          ? activeTech?.links ?? []
          : []
  );

  const highlightedTechs = new Set<TechId>(
    selection.kind === 'flow'
      ? activeFlow?.techs ?? []
      : selection.kind === 'domain'
        ? activeDomain?.techs ?? []
        : selection.kind === 'tech' && activeTech
          ? [activeTech.id]
          : []
  );

  const isNodeOn = (id: NodeId) => !hasFilter || highlightedNodes.has(id);
  const isLinkOn = (id: LinkId) => !hasFilter || highlightedLinks.has(id);
  const isTechOn = (id: TechId) => !hasFilter || highlightedTechs.has(id);

  const activeSummaryLabel =
    selection.kind === 'flow' && activeFlow
      ? `Luồng: ${activeFlow.title}`
      : selection.kind === 'domain' && activeDomain
        ? `Chức năng: ${activeDomain.name}`
        : selection.kind === 'tech' && activeTech
          ? `Công nghệ: ${activeTech.name}`
          : 'Đang hiển thị toàn bộ hệ thống';

  const renderNode = (id: NodeId, title: string, sub?: string) => {
    const active = isNodeOn(id);
    const emphasized = hasFilter && active;
    return (
      <View
        key={id}
        style={[
          styles.nodeBox,
          emphasized && styles.nodeBoxActive,
          hasFilter && !active && styles.nodeBoxDim,
        ]}
      >
        <Text style={[styles.nodeTitle, emphasized && styles.nodeTitleActive]}>{title}</Text>
        {sub ? <Text style={styles.nodeSub}>{sub}</Text> : null}
      </View>
    );
  };

  const renderLinkBadge = (id: LinkId, label: string, color: string) => {
    const active = isLinkOn(id);
    const emphasized = hasFilter && active;
    return (
      <View
        style={[
          styles.linkBadge,
          emphasized && { borderColor: color, backgroundColor: colors.surface },
          hasFilter && !active && styles.linkBadgeDim,
        ]}
      >
        <Text style={[styles.linkArrow, { color: active ? color : colors.textMuted }]}>↕</Text>
        <Text style={[styles.linkLabel, { color: active ? color : colors.textMuted }]}>
          {label}
        </Text>
      </View>
    );
  };

  const mainContent = (
    <View style={styles.mainCol}>
      {/* INTERACTIVE 3-TIER DIAGRAM */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeadRow}>
          <View style={styles.sectionHeadLeft}>
            <SlidersIcon size={16} color={colors.textPrimary} />
            <Text style={styles.sectionTitle}>Sơ đồ tổng quan 3 tầng</Text>
          </View>
          <View style={styles.activeHintRow}>
            <Text style={styles.activeHintText} numberOfLines={1}>
              {activeSummaryLabel}
            </Text>
            {hasFilter ? (
              <TouchableOpacity
                style={styles.resetPill}
                onPress={() => setSelection({ kind: 'none', id: null })}
              >
                <Text style={styles.resetPillText}>Xem tất cả</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={styles.diagramStage}>
          {/* Tier 3 */}
          <View style={[styles.tierBox, styles.tier3Box]}>
            <View style={styles.tierHeaderBetween}>
              <View style={styles.tierHeader}>
                <View style={[styles.tierTag, { backgroundColor: colors.textPrimary }]}>
                  <Text style={styles.tierTagText}>Tầng 3 · 60%</Text>
                </View>
                <Text style={styles.tierTitle}>Mobile & Web App (React Native · Expo 54)</Text>
              </View>
              <TouchableOpacity style={styles.lab3InlineBtn} onPress={navigateToLab3Guide}>
                <Text style={styles.lab3InlineBtnText}>Phân tích Lab 3 ›</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.nodeRow}>
              {renderNode('t3_ui', '5 Tabs & 2.5D SVG', 'Editorial UI · Zustand')}
              {renderNode('t3_wss', 'Paho MQTT WSS', 'Realtime :8084')}
              {renderNode('t3_rest', 'Axios REST + JWT', 'Lịch sử · Rules · PIN')}
              {renderNode('t3_push', 'Push 3 trạng thái', 'Toast · Deep Link')}
            </View>
          </View>

          {/* Connectors T3 <-> T2 */}
          <View style={styles.connectorRow}>
            {renderLinkBadge('wss', 'WSS :8084', colors.success)}
            {renderLinkBadge('rest', 'HTTPS REST + JWT', colors.textPrimary)}
            {renderLinkBadge('push', 'Expo / FCM Push', colors.accent)}
          </View>

          {/* Tier 2 */}
          <View style={[styles.tierBox, styles.tier2Box]}>
            <View style={styles.tierHeader}>
              <View style={[styles.tierTag, { backgroundColor: colors.success }]}>
                <Text style={styles.tierTagText}>Tầng 2 · 20%</Text>
              </View>
              <Text style={styles.tierTitle}>Cloud Broker & Backend</Text>
            </View>
            <View style={styles.nodeRow}>
              {renderNode('t2_emqx', 'EMQX Serverless', 'ACL · QoS 1 · LWT')}
              {renderNode('t2_render', 'Render API & Engine', 'REST · Subscriber · Rules')}
              {renderNode('t2_supabase', 'Supabase PG 16', '6 bảng ERD · Prisma')}
              {renderNode('t2_upstash', 'Upstash Redis', 'Cache · Cooldown · BullMQ')}
              {renderNode('t2_fcm', 'Push Gateway', 'Expo / FCM Worker')}
            </View>
          </View>

          {/* Connectors T2 <-> T1 */}
          <View style={styles.connectorRow}>
            {renderLinkBadge('mqtts', 'MQTTS TLS :8883 · 13 nhánh topic · QoS 1 · Retain', colors.success)}
          </View>

          {/* Tier 1 */}
          <View style={[styles.tierBox, styles.tier1Box]}>
            <View style={styles.tierHeader}>
              <View style={[styles.tierTag, { backgroundColor: colors.accent }]}>
                <Text style={styles.tierTagText}>Tầng 1 · 20%</Text>
              </View>
              <Text style={styles.tierTitle}>Thiết bị biên ESP32 Wokwi (FreeRTOS Dual-Core)</Text>
            </View>
            <View style={styles.nodeRow}>
              {renderNode('t1_core0', 'Core 0 · Mạng TLS', 'TaskCloudSync 16KB')}
              {renderNode('t1_sensors', 'Core 1 · Cảm biến', 'DHT22 · ADC1 · Gas · PM2.5')}
              {renderNode('t1_security', 'Cửa & Keypad', '2 Hall · Keypad 3x4 · HC-SR04')}
              {renderNode('t1_actuators', 'Cơ cấu chấp hành', 'NeoPixel · Servo · Relay')}
            </View>
          </View>
        </View>
      </View>

      {/* 4 VERTICAL FLOWS */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeadLeft}>
          <WifiIcon size={15} color={colors.success} />
          <Text style={styles.sectionTitle}>4 luồng dữ liệu xuyên tầng (bấm để ánh xạ)</Text>
        </View>

        <View style={styles.chipRow}>
          {VERTICAL_FLOWS.map((flow) => {
            const active = selection.kind === 'flow' && selection.id === flow.id;
            const linkedFromDomain =
              selection.kind === 'domain' && activeFlow?.id === flow.id;
            return (
              <TouchableOpacity
                key={flow.id}
                style={[
                  styles.pillChip,
                  active && styles.pillChipActive,
                  linkedFromDomain && styles.pillChipLinked,
                ]}
                onPress={() => setSelection({ kind: 'flow', id: flow.id })}
              >
                <Text
                  style={[
                    styles.pillChipText,
                    active && styles.pillChipTextActive,
                    linkedFromDomain && { color: colors.accent },
                  ]}
                >
                  {flow.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {activeFlow ? (
          <View style={styles.detailBox}>
            <View style={styles.detailHead}>
              <Text style={styles.detailTitle}>{activeFlow.title}</Text>
              <Text style={styles.detailTag}>{activeFlow.tag}</Text>
            </View>
            {activeFlow.steps.map((step, idx) => (
              <View key={step} style={styles.stepRow}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{idx + 1}</Text>
                </View>
                <Text style={styles.stepText}>{step}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {/* 6 HORIZONTAL FEATURE DOMAINS */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeadLeft}>
          <ZapIcon size={15} color={colors.accent} />
          <Text style={styles.sectionTitle}>6 nhóm chức năng (bấm để ánh xạ lên sơ đồ & sidebar)</Text>
        </View>

        <View style={styles.chipRow}>
          {FEATURE_DOMAINS.map((domain) => {
            const active = selection.kind === 'domain' && selection.id === domain.id;
            return (
              <TouchableOpacity
                key={domain.id}
                style={[styles.pillChip, active && styles.pillChipActive]}
                onPress={() => setSelection({ kind: 'domain', id: domain.id })}
              >
                {renderDomainIcon(domain.id, active ? colors.surface : domain.accent)}
                <Text style={[styles.pillChipText, active && styles.pillChipTextActive]}>
                  {domain.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {activeDomain ? (
          <View style={styles.detailBox}>
            <View style={styles.detailHead}>
              <View style={styles.sectionHeadLeft}>
                {renderDomainIcon(activeDomain.id, activeDomain.accent)}
                <Text style={styles.detailTitle}>{activeDomain.name}</Text>
              </View>
              <TouchableOpacity style={styles.navLinkBtn} onPress={activeDomain.onNavigate}>
                <Text style={styles.navLinkText}>{activeDomain.ctaLabel}</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.traceGrid, isWide && styles.traceGridWide]}>
              <View style={styles.traceCol}>
                <Text style={[styles.traceLabel, { color: colors.accent }]}>Tầng 1 · Biên</Text>
                <Text style={styles.traceBody}>{activeDomain.edge}</Text>
              </View>
              <View style={styles.traceCol}>
                <Text style={[styles.traceLabel, { color: colors.success }]}>Tầng 2 · Cloud</Text>
                <Text style={styles.traceBody}>{activeDomain.cloud}</Text>
              </View>
              <View style={styles.traceCol}>
                <Text style={[styles.traceLabel, { color: colors.textPrimary }]}>Tầng 3 · App</Text>
                <Text style={styles.traceBody}>{activeDomain.app}</Text>
              </View>
            </View>
          </View>
        ) : (
          <Text style={styles.hintParagraph}>
            Chọn một nhóm chức năng ở trên để xem ánh xạ Biên → Cloud → App và làm nổi bật các
            thành phần liên quan trên sơ đồ 3 tầng.
          </Text>
        )}
      </View>
    </View>
  );

  const sidebarContent = (
    <View style={[styles.sidebarCol, isWide && styles.sidebarWide]}>
      <View style={styles.sectionCard}>
        <View style={styles.sidebarHead}>
          <View style={styles.sectionHeadLeft}>
            <CpuIcon size={16} color={colors.textPrimary} />
            <Text style={styles.sectionTitle}>Công nghệ & Vai trò</Text>
          </View>
          <Text style={styles.sidebarCount}>
            {hasFilter ? `${highlightedTechs.size}/${TECH_STACK.length} liên quan` : `${TECH_STACK.length} thành phần`}
          </Text>
        </View>

        {TECH_STACK.map((tech, idx) => {
          const active = isTechOn(tech.id);
          const selected = selection.kind === 'tech' && selection.id === tech.id;
          const highlighted = hasFilter && active;
          return (
            <TouchableOpacity
              key={tech.id}
              activeOpacity={0.8}
              onPress={() =>
                setSelection(
                  selected ? { kind: 'none', id: null } : { kind: 'tech', id: tech.id }
                )
              }
              style={[
                styles.techItem,
                idx === TECH_STACK.length - 1 && styles.rowLast,
                highlighted && styles.techItemHighlighted,
                selected && styles.techItemSelected,
                hasFilter && !active && styles.techItemDim,
              ]}
            >
              <View style={styles.techTop}>
                <Text style={styles.techName}>{tech.name}</Text>
                {highlighted ? (
                  <View style={styles.activeBadge}>
                    <Text style={styles.activeBadgeText}>Tham gia</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.techMeta}>
                {tech.layer} · {tech.protocol}
              </Text>
              <Text style={styles.techRole}>{tech.role}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.container, isWide && styles.containerWide]}
    >
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Text style={styles.eyebrow}>SmartHome IoT · /architecture</Text>
          <View style={styles.studyBadge}>
            <Text style={styles.studyBadgeText}>Góc ôn tập · Không thuộc giao diện chính</Text>
          </View>
        </View>
        <View style={styles.headerTitleRow}>
          <Text style={styles.pageTitle}>Kiến trúc tổng quan & Ánh xạ luồng</Text>
          <TouchableOpacity style={styles.lab3HeroBtn} onPress={navigateToLab3Guide}>
            <Text style={styles.lab3HeroBtnText}>Phân tích Lab 3 (Mobile & Web) cho người mới ›</Text>
          </TouchableOpacity>
        </View>
      </View>

      {isWide ? (
        <View style={styles.splitRow}>
          {mainContent}
          {sidebarContent}
        </View>
      ) : (
        <>
          {mainContent}
          {sidebarContent}
        </>
      )}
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
    width: '92%',
    maxWidth: 1320,
  },
  header: {
    marginBottom: spacing.md,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 4,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  studyBadge: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  studyBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  lab3HeroBtn: {
    backgroundColor: colors.textPrimary,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  lab3HeroBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.surface,
  },
  tierHeaderBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  lab3InlineBtn: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  lab3InlineBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  pageTitle: {
    fontFamily: typography.serif,
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  mainCol: {
    flex: 7,
    minWidth: 0,
  },
  sidebarCol: {
    width: '100%',
  },
  sidebarWide: {
    flex: 3,
    minWidth: 290,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  sectionHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },
  sectionHeadLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  activeHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activeHintText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent,
  },
  resetPill: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  resetPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  diagramStage: {
    gap: 10,
  },
  tierBox: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 12,
  },
  tier3Box: {
    backgroundColor: colors.surface,
    borderColor: '#C8C5BC',
  },
  tier2Box: {
    backgroundColor: colors.zoneClimateBg,
    borderColor: colors.zoneClimateBorder,
  },
  tier1Box: {
    backgroundColor: colors.zoneSafetyBg,
    borderColor: colors.zoneSafetyBorder,
  },
  tierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  tierTag: {
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  tierTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.surface,
  },
  tierTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  nodeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  nodeBox: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 126,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  nodeBoxActive: {
    borderColor: colors.accent,
    borderWidth: 1.5,
    backgroundColor: colors.accentBg,
  },
  nodeBoxDim: {
    opacity: 0.35,
  },
  nodeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  nodeTitleActive: {
    color: colors.textPrimary,
  },
  nodeSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  connectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  linkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  linkBadgeDim: {
    opacity: 0.3,
  },
  linkArrow: {
    fontSize: 12,
    fontWeight: '700',
  },
  linkLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    marginBottom: 12,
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
  pillChipLinked: {
    borderColor: colors.accent,
    backgroundColor: colors.accentBg,
  },
  pillChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pillChipTextActive: {
    color: colors.surface,
  },
  detailBox: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  detailHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 8,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  detailTag: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginBottom: 7,
  },
  stepNum: {
    width: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: colors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: {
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
  navLinkBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 11,
    paddingVertical: 5,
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
    padding: 10,
  },
  traceLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  traceBody: {
    fontSize: 12,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  hintParagraph: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  sidebarHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sidebarCount: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  techItem: {
    padding: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    borderBottomColor: colors.border,
    marginBottom: 6,
  },
  rowLast: {
    marginBottom: 0,
  },
  techItemHighlighted: {
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
  },
  techItemSelected: {
    backgroundColor: colors.zoneClimateBg,
    borderColor: colors.textPrimary,
  },
  techItemDim: {
    opacity: 0.4,
  },
  techTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  techName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  activeBadge: {
    backgroundColor: colors.accent,
    borderRadius: radius.full,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.surface,
  },
  techMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
  },
  techRole: {
    fontSize: 12,
    color: colors.textPrimary,
    marginTop: 4,
    lineHeight: 17,
  },
});
