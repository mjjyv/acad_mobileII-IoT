import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { API_PRESETS } from '@/core/config/env';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { brokerConfigSchema } from '@/core/utils/validators';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';

export function SettingsScreen() {
  const { user, deviceCode, apiBaseUrl, mqttWsUrl, mqttUser, mqttPass, updateSettings, logout } =
    useAuthStore();
  const { initRealtime, mqttStatus, mqttError } = useDashboardStore();

  const [apiInput, setApiInput] = useState(apiBaseUrl);
  const [wsInput, setWsInput] = useState(mqttWsUrl);
  const [userInput, setUserInput] = useState(mqttUser);
  const [passInput, setPassInput] = useState(mqttPass);
  const [codeInput, setCodeInput] = useState(deviceCode);

  useEffect(() => {
    setApiInput(apiBaseUrl);
    setWsInput(mqttWsUrl);
    setUserInput(mqttUser);
    setPassInput(mqttPass);
    setCodeInput(deviceCode);
  }, [apiBaseUrl, mqttWsUrl, mqttUser, mqttPass, deviceCode]);

  const handleSave = async () => {
    const parsed = brokerConfigSchema.safeParse({
      apiBaseUrl: apiInput,
      wsUrl: wsInput,
      username: userInput,
    });
    if (!parsed.success) {
      Alert.alert('Cấu hình không hợp lệ', parsed.error.issues[0]?.message);
      return;
    }

    const cleanPass = passInput.trim();
    const cleanCode = codeInput.trim() || 'ESP32_SH_01';

    await updateSettings({
      apiBaseUrl: parsed.data.apiBaseUrl,
      mqttWsUrl: parsed.data.wsUrl,
      mqttUser: parsed.data.username,
      mqttPass: cleanPass,
      deviceCode: cleanCode,
    });

    await initRealtime({
      wsUrl: parsed.data.wsUrl,
      username: parsed.data.username,
      password: cleanPass,
      deviceCode: cleanCode,
    });

    Alert.alert('Đã lưu', 'Đã cập nhật cấu hình và gửi yêu cầu kết nối lại MQTT Broker.');
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Tài khoản</Text>
        <Text style={styles.info}>{user?.fullName || 'Chủ nhà'}</Text>
        <Text style={styles.sub}>{user?.email}</Text>
        <Text style={styles.sub}>Trạng thái MQTT: {mqttStatus}</Text>
        {mqttError ? <Text style={styles.mqttErr}>{mqttError}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Kết nối Server & EMQX Cloud WSS</Text>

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

        <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleSave()}>
          <Text style={styles.primaryBtnText}>Lưu & Kết nối lại</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={() => void logout()}>
        <Text style={styles.logoutText}>Đăng xuất</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, paddingBottom: 32 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  title: { fontSize: 15, fontWeight: '800', color: colors.textPrimary, marginBottom: 8 },
  info: { fontSize: 16, fontWeight: '700', color: colors.primary },
  sub: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  mqttErr: { fontSize: 12, color: colors.warning, marginTop: 6, fontWeight: '600' },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  presetChip: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  presetChipActive: { borderColor: colors.primary, backgroundColor: colors.infoBg },
  presetText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  presetTextActive: { color: colors.primary },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: spacing.sm,
    marginBottom: 4,
  },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: colors.textPrimary,
    fontSize: 13,
  },
  primaryBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: colors.bg, fontWeight: '800', fontSize: 14 },
  logoutBtn: {
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.sm,
    paddingVertical: 13,
    alignItems: 'center',
  },
  logoutText: { color: colors.danger, fontWeight: '800', fontSize: 14 },
});
