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
  CpuIcon,
  ShieldIcon,
  SlidersIcon,
  WifiIcon,
  ZapIcon,
} from '@/core/components/AppIcons';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { navigateToArchitecture } from '@/navigation/navigationRef';

type GuideSection = 'ALL' | 'LAYERS' | 'FOLDERS' | 'LIFECYCLE' | 'LIBS' | 'QA';

const ARCH_LAYERS = [
  {
    badge: 'Lớp 1 · Presentation (Giao diện)',
    title: 'Screens & Components (.tsx)',
    color: colors.textPrimary,
    bg: colors.surface,
    plain:
      'Chỉ làm nhiệm vụ vẽ giao diện và nhận thao tác chạm/kéo của người dùng. Không tự gọi API hay kết nối MQTT trực tiếp.',
    examples: 'DashboardScreen, ControlsScreen, SmartHome25DView, SensorCard, SecurityScreen',
  },
  {
    badge: 'Lớp 2 · ViewModel (Quản lý trạng thái)',
    title: 'Zustand Stores (useDashboardStore, useAuthStore)',
    color: colors.accent,
    bg: colors.zoneSafetyBg,
    plain:
      'Đóng vai trò "bộ não trung tâm" giữ toàn bộ dữ liệu (nhiệt độ, trạng thái đèn/rèm, lịch sử, cảnh báo, JWT). Khi dữ liệu đổi, 5 tab tự động vẽ lại.',
    examples: 'useDashboardStore.ts, useAuthStore.ts',
  },
  {
    badge: 'Lớp 3 · Domain (Luật nghiệp vụ)',
    title: 'Entities, Validators & Simulator',
    color: colors.success,
    bg: colors.zoneClimateBg,
    plain:
      'Định nghĩa kiểu dữ liệu TypeScript, đánh giá ngưỡng an toàn (bình thường / cảnh báo / nguy hiểm), kiểm định JSON bằng Zod và thuật toán mô phỏng Random Walk.',
    examples: 'entities.ts, ruleMeta.ts, validators.ts, sensorSimulator.ts',
  },
  {
    badge: 'Lớp 4 · Data & Core Network (Giao tiếp ngoài)',
    title: 'MQTT Service, Axios API, Push & Storage',
    color: '#0284C7',
    bg: colors.surfaceElevated,
    plain:
      'Lo toàn bộ kết nối mạng: WebSocket TLS tới EMQX (:8084), HTTP REST tới Render, đăng ký Push Token và lưu cấu hình vào AsyncStorage.',
    examples: 'mqttService.ts, apiClient.ts, deviceRepository.ts, pushNotificationService.ts',
  },
];

interface FolderItem {
  id: string;
  path: string;
  summary: string;
  files: { name: string; role: string }[];
}

const FOLDER_MAP: FolderItem[] = [
  {
    id: 'core',
    path: 'src/core/',
    summary: 'Hạ tầng dùng chung cho toàn ứng dụng (mạng, theme, icon, toast, push, validate).',
    files: [
      { name: 'network/mqttService.ts', role: 'Kết nối EMQX WSS :8084 bằng paho-mqtt, tự reconnect theo Exponential Backoff.' },
      { name: 'network/apiClient.ts', role: 'Axios gắn sẵn JWT Bearer token & tự bắt lỗi 401 để đăng xuất an toàn.' },
      { name: 'services/pushNotificationService.ts', role: 'Đăng ký Expo/FCM token, xử lý Push 3 trạng thái & âm thanh cảnh báo Web.' },
      { name: 'utils/validators.ts', role: 'Schema Zod (safeParse) chặn mọi gói JSON lỗi từ MQTT hoặc form nhập sai.' },
      { name: 'theme/tokens.ts', role: 'Bảng màu & cỡ chữ chuẩn Editorial Taste UI (#FAF9F6, #191919, #1A8917, #FF6719).' },
      { name: 'components/NavbarStatusControls.tsx', role: 'Pill trạng thái WSS, ESP32 & Dropdown Nguồn ngay trên thanh điều hướng.' },
    ],
  },
  {
    id: 'navigation',
    path: 'src/navigation/',
    summary: 'Định tuyến màn hình (Stack + 5 Bottom Tabs) và Deep Link khi bấm thông báo.',
    files: [
      { name: 'AppNavigator.tsx', role: 'Chuyển giữa Login ↔ MainTabs (5 tab) + cấu hình URL Web (/architecture, /lab3-guide).' },
      { name: 'navigationRef.ts', role: 'Tham chiếu điều hướng toàn cục giúp mở AlertDetailScreen từ Push ngay cả ngoài React tree.' },
    ],
  },
  {
    id: 'auth',
    path: 'src/features/auth/',
    summary: 'Đăng nhập, lưu phiên AsyncStorage và kiểm tra hạn JWT.',
    files: [
      { name: 'LoginScreen.tsx', role: 'Màn hình đăng nhập, chọn nhanh preset Local (:3100) hoặc Render.' },
      { name: 'useAuthStore.ts', role: 'Lưu token/user, kiểm tra exp khi khởi động và tự xóa token nếu đổi địa chỉ API.' },
    ],
  },
  {
    id: 'dashboard',
    path: 'src/features/dashboard/',
    summary: 'Màn hình Giám sát, Biểu đồ 7 kênh và ViewModel trung tâm.',
    files: [
      { name: 'viewmodels/useDashboardStore.ts', role: 'Nhận gói MQTT, đánh giá cảnh báo live, gọi REST, điều khiển mô phỏng & lưu lịch sử.' },
      { name: 'screens/DashboardScreen.tsx', role: 'Bố cục chia 6/4: Khí hậu & Tưới tiêu bên trái, An toàn + Cửa + Luật bên phải.' },
      { name: 'screens/SensorChartScreen.tsx', role: 'Biểu đồ đường SVG 7 kênh kèm thống kê Min/Avg/Max và đường ngưỡng đứt đỏ.' },
      { name: 'components/SensorCard.tsx', role: 'Thẻ cảm biến có icon, thanh tiến độ và popup Hover SVG xem trước xu hướng.' },
    ],
  },
  {
    id: 'controls',
    path: 'src/features/controls/',
    summary: 'Điều khiển Đèn NeoPixel, Rèm Servo, Ngữ cảnh 1 chạm và Ngôi nhà 2.5D.',
    files: [
      { name: 'components/SmartHome25DView.tsx', role: 'Mô hình ngôi nhà 2.5D SVG phản chiếu trực quan 2 cửa, đèn, rèm, vườn, radar, UPS & khí hậu.' },
      { name: 'components/SmartLightingCard.tsx', role: 'Bật/tắt đèn, chỉnh độ sáng 0–100% (±10%) và 3 tông màu Ấm / Trung tính / Lạnh.' },
      { name: 'components/SmartShadeCard.tsx', role: 'Điều chỉnh độ mở rèm 0–100% tương ứng góc quay Servo 0°–180°.' },
      { name: 'components/SmartScenesBar.tsx', role: 'Kích hoạt 1 chạm 3 kịch bản Về nhà, Ra ngoài, Ban đêm.' },
    ],
  },
  {
    id: 'security',
    path: 'src/features/security/',
    summary: 'An ninh, Đổi PIN Keypad, Luật tự động, Nhật ký sự kiện & Cài đặt.',
    files: [
      { name: 'screens/SecurityScreen.tsx', role: 'Tập trung Cửa & An ninh, Đổi mã PIN Keypad 3x4, Nhật ký và Quản trị Luật.' },
      { name: 'components/AutomationRulesSection.tsx', role: 'Tạo, sửa, bật/tắt, xóa luật tự động hóa đồng bộ trực tiếp PostgreSQL.' },
      { name: 'components/AccessLogsSection.tsx', role: 'Lọc sự kiện theo loại và đánh dấu "Đã kiểm tra" lưu bền vững.' },
      { name: 'screens/SettingsScreen.tsx', role: 'Cấu hình API URL, EMQX WSS, thử Push Notification & đăng xuất.' },
    ],
  },
];

const LIFECYCLE_STEPS = [
  {
    title: 'Khởi động & Nạp phiên (Boot)',
    desc: 'index.ts gọi App.tsx → AppNavigator chạy hydrate() đọc AsyncStorage. Nếu JWT đã hết hạn hoặc chưa đăng nhập thì mở LoginScreen; nếu hợp lệ thì vào thẳng 5 Bottom Tabs.',
  },
  {
    title: 'Kết nối song song (Realtime + Snapshot)',
    desc: 'MainTabs chạy initRealtime(): đồng thời mở kết nối MQTT over WSS (:8084) tới EMQX Cloud và gọi REST GET /latest + /rules để hiển thị ngay dữ liệu gần nhất không phải chờ.',
  },
  {
    title: 'Nhận dữ liệu & Kiểm định (Data Pipeline)',
    desc: 'Mỗi khi ESP32 phát gói JSON lên telemetry, mqttService chạy zod.safeParse(). Nếu hợp lệ, useDashboardStore cập nhật số liệu, thêm điểm biểu đồ và kiểm tra ngưỡng cảnh báo tức thời.',
  },
  {
    title: 'Người dùng điều khiển (Bidirectional Command)',
    desc: 'Khi bật Đèn/Rèm/Relay, app cập nhật trạng thái chờ (pending), phát lệnh QoS 1 lên cmd/* (kèm gọi REST fallback), rồi chờ ESP32 xác nhận ngược qua state/* (Retain).',
  },
  {
    title: 'Nhận thông báo đẩy (3 trạng thái Push)',
    desc: 'App đang mở → hiện GlobalAlertToast + âm thanh; App chạy nền hoặc tắt hẳn → hệ điều hành hiện banner, bấm vào mở Deep Link thẳng tới AlertDetailScreen.',
  },
];

const BEGINNER_LIBS = [
  {
    name: 'React Native 0.81 + Expo 54',
    why: 'Viết 1 bộ mã TypeScript nhưng chạy được cả iOS (Expo Go), Android (APK) và Web trình duyệt.',
  },
  {
    name: 'Zustand (State Management)',
    why: 'Thay thế Redux rườm rà. Chỉ cần 1 hook (useDashboardStore) để chia sẻ dữ liệu cảm biến cho cả 5 tab mà không cần truyền props qua nhiều tầng.',
  },
  {
    name: 'Paho MQTT over WSS (:8084)',
    why: 'Trình duyệt và Mobile không mở được raw TCP :1883 an toàn như ESP32, nên app dùng MQTT bọc trong WebSocket mã hóa TLS (WSS :8084).',
  },
  {
    name: 'Axios + JWT Interceptor',
    why: 'Gọi REST API (đăng nhập, lịch sử biểu đồ, CRUD luật, đổi PIN). Tự động đính kèm Bearer token và bắt lỗi 401 để không bị kẹt khi token hết hạn.',
  },
  {
    name: 'Zod (Runtime Validation)',
    why: 'TypeScript chỉ kiểm tra lúc viết code. Zod kiểm tra JSON thực tế lúc chạy (safeParse) để app không bị trắng màn hình nếu ESP32 gửi thiếu trường.',
  },
  {
    name: 'react-native-svg',
    why: 'Vẽ toàn bộ biểu đồ đường 7 kênh, popup hover xem trước, 19 icon nét mảnh và mô hình Ngôi nhà 2.5D mượt 60fps mà không cần thư viện 3D nặng.',
  },
];

const DEFENSE_QA = [
  {
    q: 'Tại sao Lab 3 dùng cả MQTT lẫn HTTP REST API mà không dùng 1 cái?',
    a: 'MQTT (WSS :8084) cực nhanh cho dữ liệu thời gian thực (cảm biến nhảy liên tục, bấm công tắc phản hồi tức thì). Còn HTTP REST API phù hợp cho truy vấn dữ liệu lớn/bảo mật như đăng nhập JWT, lấy 30–100 mẫu lịch sử vẽ biểu đồ, CRUD luật tự động và đổi mã PIN.',
  },
  {
    q: 'Nếu ESP32 hoặc mạng bị rớt, ứng dụng xử lý thế nào?',
    a: 'ESP32 cấu hình Last Will & Testament (LWT = offline). Khi ESP32 rớt, Broker gửi cờ offline về App → thanh Navbar chuyển đỏ và các công tắc phần cứng tự khóa để tránh bấm nhầm. Nếu mất kết nối WSS, MqttService tự thử kết nối lại theo Exponential Backoff (1s → 30s).',
  },
  {
    q: 'Chế độ Mô phỏng (Random Walk) có ghi đè dữ liệu thật từ Wokwi không?',
    a: 'Không. Ở chế độ Tự động (AUTO), app luôn ưu tiên 100% gói MQTT thật từ ESP32 khi thiết bị Online; chỉ tự động chuyển sang Random Walk khi ESP32 Offline để hỗ trợ kiểm thử giao diện.',
  },
  {
    q: 'Clean Architecture + MVVM mang lại lợi ích gì trong dự án này?',
    a: 'Tách biệt hoàn toàn giao diện (Screens) khỏi logic mạng (mqttService/apiClient) và luật nghiệp vụ (validators/entities). Nhờ đó có thể đổi giao diện 2.5D hay nâng cấp bộ lọc JWT mà không phải sửa lại tầng mạng hay các màn hình khác.',
  },
  {
    q: 'Push Notification khi tắt hẳn app hoạt động ra sao trên iOS và Android?',
    a: 'Server đẩy job qua BullMQ (Upstash) tới Expo Push / FCM. Trên iOS (iPhone thật + Expo Go), Push chạy được ngay nhờ đã gắn eas.projectId. Trên Android, từ Expo SDK 53+ cần build file .apk (EAS Build) kèm google-services.json để nhận Push khi tắt hẳn app.',
  },
];

export function Lab3GuideScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 920;

  const [section, setSection] = useState<GuideSection>('ALL');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('core');
  const [openQaIdx, setOpenQaIdx] = useState<number | null>(0);

  const activeFolder =
    FOLDER_MAP.find((f) => f.id === selectedFolderId) ?? FOLDER_MAP[0];

  const show = (key: GuideSection) => section === 'ALL' || section === key;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.container, isWide && styles.containerWide]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.studyBadge}>
            <Text style={styles.studyBadgeText}>Góc ôn tập · Lab 3 (60% điểm)</Text>
          </View>
          <TouchableOpacity style={styles.backArchBtn} onPress={navigateToArchitecture}>
            <Text style={styles.backArchText}>← Sơ đồ tổng quan 3 tầng</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.pageTitle}>Phân tích toàn diện Mobile & Web App</Text>
        <Text style={styles.pageLead}>
          Hướng dẫn dễ hiểu cho người mới về kiến trúc, thư mục, luồng chạy và các câu hỏi thường
          gặp khi bảo vệ phần React Native.
        </Text>

        <View style={styles.tabRow}>
          {(
            [
              { key: 'ALL', label: 'Tất cả' },
              { key: 'LAYERS', label: '4 lớp kiến trúc' },
              { key: 'FOLDERS', label: 'Bản đồ thư mục' },
              { key: 'LIFECYCLE', label: 'Luồng chạy App' },
              { key: 'LIBS', label: 'Thư viện' },
              { key: 'QA', label: 'Hỏi đáp bảo vệ' },
            ] as const
          ).map((t) => {
            const active = section === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[styles.tabChip, active && styles.tabChipActive]}
                onPress={() => setSection(t.key)}
              >
                <Text style={[styles.tabChipText, active && styles.tabChipTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 1. CLEAN ARCH + MVVM 4 LAYERS */}
      {show('LAYERS') ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHead}>
            <SlidersIcon size={16} color={colors.textPrimary} />
            <Text style={styles.sectionTitle}>1. Hiểu nhanh Clean Architecture + MVVM</Text>
          </View>
          <Text style={styles.sectionHint}>
            Tưởng tượng ứng dụng giống một nhà hàng 4 lớp: Giao diện là bàn ăn, ViewModel là quản
            lý, Domain là công thức nấu ăn, còn Network là kho nguyên liệu.
          </Text>

          <View style={styles.layerStack}>
            {ARCH_LAYERS.map((layer, idx) => (
              <View key={layer.badge}>
                <View style={[styles.layerCard, { backgroundColor: layer.bg }]}>
                  <View style={styles.layerHead}>
                    <View style={[styles.layerBadge, { backgroundColor: layer.color }]}>
                      <Text style={styles.layerBadgeText}>{layer.badge}</Text>
                    </View>
                    <Text style={styles.layerTitle}>{layer.title}</Text>
                  </View>
                  <Text style={styles.layerPlain}>{layer.plain}</Text>
                  <Text style={styles.layerFiles}>Tệp tiêu biểu: {layer.examples}</Text>
                </View>
                {idx < ARCH_LAYERS.length - 1 ? (
                  <Text style={styles.stackArrow}>↕</Text>
                ) : null}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* 2. FOLDER MAP */}
      {show('FOLDERS') ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHead}>
            <CpuIcon size={16} color={colors.textPrimary} />
            <Text style={styles.sectionTitle}>2. Bản đồ thư mục mobile/src/ (bấm từng mục)</Text>
          </View>

          <View style={styles.chipRow}>
            {FOLDER_MAP.map((folder) => {
              const active = folder.id === activeFolder.id;
              return (
                <TouchableOpacity
                  key={folder.id}
                  style={[styles.folderChip, active && styles.folderChipActive]}
                  onPress={() => setSelectedFolderId(folder.id)}
                >
                  <Text style={[styles.folderChipText, active && styles.folderChipTextActive]}>
                    {folder.path}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.folderDetail}>
            <Text style={styles.folderSummary}>{activeFolder.summary}</Text>
            {activeFolder.files.map((file, idx) => (
              <View
                key={file.name}
                style={[styles.fileRow, idx === activeFolder.files.length - 1 && styles.rowLast]}
              >
                <Text style={styles.fileName}>{file.name}</Text>
                <Text style={styles.fileRole}>{file.role}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* 3. LIFECYCLE */}
      {show('LIFECYCLE') ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHead}>
            <WifiIcon size={15} color={colors.success} />
            <Text style={styles.sectionTitle}>3. Vòng đời chạy App từ lúc mở tới khi điều khiển</Text>
          </View>

          {LIFECYCLE_STEPS.map((step, idx) => (
            <View
              key={step.title}
              style={[styles.lifeRow, idx === LIFECYCLE_STEPS.length - 1 && styles.rowLast]}
            >
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>{idx + 1}</Text>
              </View>
              <View style={styles.lifeBody}>
                <Text style={styles.lifeTitle}>{step.title}</Text>
                <Text style={styles.lifeDesc}>{step.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {/* 4. LIBRARIES FOR BEGINNERS */}
      {show('LIBS') ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHead}>
            <ZapIcon size={15} color={colors.accent} />
            <Text style={styles.sectionTitle}>4. Thư viện chính & Lý do chọn dùng</Text>
          </View>

          <View style={[styles.libGrid, isWide && styles.libGridWide]}>
            {BEGINNER_LIBS.map((lib) => (
              <View key={lib.name} style={styles.libCard}>
                <Text style={styles.libName}>{lib.name}</Text>
                <Text style={styles.libWhy}>{lib.why}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* 5. DEFENSE Q&A */}
      {show('QA') ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHead}>
            <ShieldIcon size={16} color={colors.textPrimary} />
            <Text style={styles.sectionTitle}>5. Câu hỏi thường gặp khi bảo vệ Lab 3</Text>
          </View>

          {DEFENSE_QA.map((item, idx) => {
            const expanded = openQaIdx === idx;
            return (
              <TouchableOpacity
                key={item.q}
                activeOpacity={0.8}
                onPress={() => setOpenQaIdx(expanded ? null : idx)}
                style={[styles.qaRow, idx === DEFENSE_QA.length - 1 && styles.rowLast]}
              >
                <View style={styles.qaHead}>
                  <Text style={styles.qaQuestion}>{item.q}</Text>
                  <Text style={styles.qaToggle}>{expanded ? '−' : '+'}</Text>
                </View>
                {expanded ? <Text style={styles.qaAnswer}>{item.a}</Text> : null}
              </TouchableOpacity>
            );
          })}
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
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  studyBadge: {
    backgroundColor: colors.accentBg,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  studyBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
  },
  backArchBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  backArchText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pageTitle: {
    fontFamily: typography.serif,
    fontSize: 25,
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
    paddingHorizontal: 12,
    paddingVertical: 6,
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
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionHint: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: spacing.md,
  },
  layerStack: {
    gap: 4,
  },
  layerCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
  },
  layerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  layerBadge: {
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  layerBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.surface,
  },
  layerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  layerPlain: {
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 19,
  },
  layerFiles: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 5,
    fontWeight: '600',
  },
  stackArrow: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
    marginVertical: 2,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
    marginBottom: spacing.md,
  },
  folderChip: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  folderChipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  folderChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  folderChipTextActive: {
    color: colors.surface,
  },
  folderDetail: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  folderSummary: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  fileRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  fileName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
  },
  fileRole: {
    fontSize: 13,
    color: colors.textPrimary,
    marginTop: 2,
    lineHeight: 18,
  },
  lifeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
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
  lifeBody: {
    flex: 1,
  },
  lifeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  lifeDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 19,
  },
  libGrid: {
    gap: 10,
  },
  libGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  libCard: {
    flexBasis: '48%',
    flexGrow: 1,
    minWidth: 240,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
  },
  libName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  libWhy: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  qaRow: {
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  qaHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  qaQuestion: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 20,
  },
  qaToggle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textSecondary,
    paddingHorizontal: 4,
  },
  qaAnswer: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 7,
    lineHeight: 20,
  },
});
