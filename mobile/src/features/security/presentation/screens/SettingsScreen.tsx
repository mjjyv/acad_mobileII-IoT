import React, { useEffect, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SlidersIcon } from '@/core/components/AppIcons';
import { API_PRESETS } from '@/core/config/env';
import {
  getWebNotificationPermission,
  requestWebNotificationPermission,
  triggerLocalTestAlert,
  type WebPermissionStatus,
} from '@/core/services/pushNotificationService';
import { colors, radius, spacing, typography } from '@/core/theme/tokens';
import { brokerConfigSchema } from '@/core/utils/validators';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';
import { navigateToArchitecture } from '@/navigation/navigationRef';

type SaveFeedback = { kind: 'success' | 'error'; text: string } | null;

export function SettingsScreen() {
  const {
    user,
    deviceCode,
    apiBaseUrl,
    mqttWsUrl,
    mqttUser,
    mqttPass,
    pushToken,
    updateSettings,
    logout,
  } = useAuthStore();
  const { initRealtime, mqttStatus, mqttError } = useDashboardStore();
  const isExpoPushReady = Boolean(
    pushToken &&
      (pushToken.startsWith('ExponentPushToken[') || pushToken.startsWith('ExpoPushToken['))
  );

  const [apiInput, setApiInput] = useState(apiBaseUrl);
  const [wsInput, setWsInput] = useState(mqttWsUrl);
  const [userInput, setUserInput] = useState(mqttUser);
  const [passInput, setPassInput] = useState(mqttPass);
  const [codeInput, setCodeInput] = useState(deviceCode);
  const [saveFeedback, setSaveFeedback] = useState<SaveFeedback>(null);
  const [webNotifPerm, setWebNotifPerm] = useState<WebPermissionStatus>(() =>
    getWebNotificationPermission()
  );

  const handleEnableWebNotif = async () => {
    const next = await requestWebNotificationPermission();
    setWebNotifPerm(next);
  };

  useEffect(() => {
    setApiInput(apiBaseUrl);
    setWsInput(mqttWsUrl);
    setUserInput(mqttUser);
    setPassInput(mqttPass);
    setCodeInput(deviceCode);
  }, [apiBaseUrl, mqttWsUrl, mqttUser, mqttPass, deviceCode]);

  const handleSave = async () => {
    setSaveFeedback(null);
    const parsed = brokerConfigSchema.safeParse({
      apiBaseUrl: apiInput,
      wsUrl: wsInput,
      username: userInput,
    });
    if (!parsed.success) {
      setSaveFeedback({
        kind: 'error',
        text: parsed.error.issues[0]?.message || 'Cấu hình kết nối không hợp lệ.',
      });
      return;
    }

    const cleanPass = passInput.trim();
    const cleanCode = codeInput.trim() || 'ESP32_SH_01';

    const { requireReauth } = await updateSettings({
      apiBaseUrl: parsed.data.apiBaseUrl,
      mqttWsUrl: parsed.data.wsUrl,
      mqttUser: parsed.data.username,
      mqttPass: cleanPass,
      deviceCode: cleanCode,
    });

    if (requireReauth) {
      return;
    }

    await initRealtime({
      wsUrl: parsed.data.wsUrl,
      username: parsed.data.username,
      password: cleanPass,
      deviceCode: cleanCode,
    });

    setSaveFeedback({
      kind: 'success',
      text: `Đã lưu cấu hình (${cleanCode}) và gửi yêu cầu kết nối lại EMQX Cloud.`,
    });
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <Text style={styles.pageTitle}>Tài khoản & Kết nối</Text>

      <View style={styles.sectionCard}>
        <View style={styles.accountRow}>
          <Text style={styles.rowLabel}>Chủ nhà</Text>
          <Text style={styles.rowValue}>{user?.fullName || 'Chủ nhà'}</Text>
        </View>
        <View style={styles.accountRow}>
          <Text style={styles.rowLabel}>Email</Text>
          <Text style={styles.rowMeta}>{user?.email}</Text>
        </View>
        <View style={styles.accountRow}>
          <Text style={styles.rowLabel}>Trạng thái MQTT</Text>
          <Text
            style={[
              styles.rowValue,
              {
                color:
                  mqttStatus === 'CONNECTED'
                    ? colors.success
                    : mqttStatus === 'RECONNECTING'
                      ? colors.warning
                      : colors.danger,
              },
            ]}
          >
            {mqttStatus === 'CONNECTED' ? 'Đã kết nối' : mqttStatus}
          </Text>
        </View>
        <View style={[styles.accountRow, styles.rowLast]}>
          <Text style={styles.rowLabel}>Push nền điện thoại</Text>
          <Text
            style={[
              styles.rowValue,
              {
                color:
                  Platform.OS === 'web'
                    ? colors.textSecondary
                    : isExpoPushReady
                      ? colors.success
                      : colors.warning,
              },
            ]}
          >
            {Platform.OS === 'web'
              ? 'Chỉ hỗ trợ iOS / Android'
              : isExpoPushReady
                ? 'Sẵn sàng nền (Expo Push)'
                : 'Thiếu eas.projectId (npx eas init)'}
          </Text>
        </View>
        {mqttError ? <Text style={styles.mqttErr}>{mqttError}</Text> : null}
      </View>

      <Text style={styles.sectionTitle}>Cấu hình máy chủ & EMQX Cloud WSS</Text>
      <View style={styles.formCard}>
        <Text style={styles.label}>Chọn nhanh API Preset</Text>
        <View style={styles.presetRow}>
          <TouchableOpacity
            style={[styles.presetChip, apiInput === API_PRESETS.local && styles.presetChipActive]}
            onPress={() => setApiInput(API_PRESETS.local)}
          >
            <Text
              style={[
                styles.presetText,
                apiInput === API_PRESETS.local && styles.presetTextActive,
              ]}
            >
              Local (:3100)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.presetChip, apiInput === API_PRESETS.render && styles.presetChipActive]}
            onPress={() => setApiInput(API_PRESETS.render)}
          >
            <Text
              style={[
                styles.presetText,
                apiInput === API_PRESETS.render && styles.presetTextActive,
              ]}
            >
              Render Cloud
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Render / Local REST API URL</Text>
        <TextInput
          style={styles.input}
          value={apiInput}
          onChangeText={setApiInput}
          autoCapitalize="none"
        />

        <Text style={styles.label}>EMQX WSS URL (:8084)</Text>
        <TextInput
          style={styles.input}
          value={wsInput}
          onChangeText={setWsInput}
          autoCapitalize="none"
        />

        <Text style={styles.label}>MQTT Username</Text>
        <TextInput
          style={styles.input}
          value={userInput}
          onChangeText={setUserInput}
          autoCapitalize="none"
        />

        <Text style={styles.label}>MQTT Password</Text>
        <TextInput
          style={styles.input}
          value={passInput}
          onChangeText={setPassInput}
          secureTextEntry
          placeholder="Mật khẩu homeowner_01"
          placeholderTextColor={colors.textMuted}
        />

        <Text style={styles.label}>Mã thiết bị ESP32</Text>
        <TextInput
          style={styles.input}
          value={codeInput}
          onChangeText={setCodeInput}
          autoCapitalize="characters"
        />

        {saveFeedback ? (
          <View
            style={[
              styles.feedbackBanner,
              saveFeedback.kind === 'error' ? styles.feedbackError : styles.feedbackSuccess,
            ]}
          >
            <Text
              style={[
                styles.feedbackText,
                { color: saveFeedback.kind === 'error' ? colors.danger : colors.success },
              ]}
            >
              {saveFeedback.text}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleSave()}>
          <Text style={styles.primaryBtnText}>Lưu & Kết nối lại</Text>
        </TouchableOpacity>
      </View>

      {Platform.OS === 'web' && webNotifPerm !== 'unsupported' ? (
        <View style={styles.sectionCard}>
          <View style={[styles.accountRow, styles.rowLast]}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={styles.rowLabel}>Thông báo trình duyệt (Desktop/Web)</Text>
              <Text style={styles.rowMeta}>
                {webNotifPerm === 'granted'
                  ? 'Đã cấp quyền — cảnh báo MQTT sẽ hiện thông báo hệ thống'
                  : webNotifPerm === 'denied'
                    ? 'Đang bị chặn trong cài đặt trình duyệt'
                    : 'Chưa cấp quyền thông báo cho localhost:8081'}
              </Text>
            </View>
            {webNotifPerm === 'default' ? (
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => void handleEnableWebNotif()}
              >
                <Text style={styles.presetText}>Bật quyền</Text>
              </TouchableOpacity>
            ) : (
              <Text
                style={[
                  styles.rowValue,
                  { color: webNotifPerm === 'granted' ? colors.success : colors.danger },
                ]}
              >
                {webNotifPerm === 'granted' ? 'Đã bật' : 'Đã chặn'}
              </Text>
            )}
          </View>
        </View>
      ) : null}

      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.archCard}
        onPress={navigateToArchitecture}
      >
        <View style={styles.archLeft}>
          <View style={styles.archTitleRow}>
            <SlidersIcon size={15} color={colors.textPrimary} />
            <Text style={styles.archTitle}>Kiến trúc hệ thống</Text>
          </View>
          <Text style={styles.archSub}>
            Ánh xạ dọc 3 tầng, ngang 6 chức năng & vai trò công nghệ (/architecture)
          </Text>
        </View>
        <Text style={styles.archChevron}>Xem ›</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.testPushBtn}
        onPress={() => void triggerLocalTestAlert(deviceCode)}
      >
        <Text style={styles.testPushText}>Thử nghiệm Push Notification & Deep Link</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn} onPress={() => void logout()}>
        <Text style={styles.logoutText}>Đăng xuất khỏi tài khoản</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: {
    padding: spacing.lg,
    paddingBottom: 40,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  pageTitle: {
    fontFamily: typography.serif,
    fontSize: 26,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.lg,
    letterSpacing: -0.4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xl,
  },
  accountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: { borderBottomWidth: 0 },
  rowLabel: { fontSize: 14, color: colors.textPrimary, fontWeight: '500' },
  rowValue: { fontSize: 14, color: colors.textPrimary, fontWeight: '700' },
  rowMeta: { fontSize: 14, color: colors.textSecondary },
  mqttErr: {
    fontSize: 13,
    color: colors.warning,
    paddingBottom: 12,
    lineHeight: 18,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  presetChip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  presetChipActive: { borderColor: colors.textPrimary, backgroundColor: colors.textPrimary },
  presetText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  presetTextActive: { color: colors.surface },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: 14,
  },
  primaryBtn: {
    marginTop: spacing.xl,
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingVertical: 13,
    alignItems: 'center',
  },
  feedbackBanner: {
    marginTop: spacing.md,
    borderRadius: radius.sm,
    borderLeftWidth: 3,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  feedbackSuccess: {
    backgroundColor: colors.successBg,
    borderLeftColor: colors.success,
  },
  feedbackError: {
    backgroundColor: colors.dangerBg,
    borderLeftColor: colors.danger,
  },
  feedbackText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  primaryBtnText: { color: colors.surface, fontWeight: '700', fontSize: 14 },
  archCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  archLeft: {
    flex: 1,
  },
  archTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  archTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  archSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 17,
  },
  archChevron: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  testPushBtn: {
    backgroundColor: colors.accentBg,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radius.full,
    paddingVertical: 13,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  testPushText: { color: colors.accent, fontWeight: '700', fontSize: 14 },
  logoutBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.full,
    paddingVertical: 13,
    alignItems: 'center',
  },
  logoutText: { color: colors.danger, fontWeight: '700', fontSize: 14 },
});
