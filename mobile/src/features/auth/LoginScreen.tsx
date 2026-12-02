import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { API_PRESETS } from '@/core/config/env';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { brokerConfigSchema, loginSchema } from '@/core/utils/validators';
import { useAuthStore } from './useAuthStore';

export function LoginScreen() {
  const { apiBaseUrl, mqttWsUrl, mqttUser, mqttPass, isLoading, error, login, clearError } =
    useAuthStore();

  const [email, setEmail] = useState('admin@smarthome.local');
  const [password, setPassword] = useState('');
  const [apiInput, setApiInput] = useState(apiBaseUrl);
  const [wsInput, setWsInput] = useState(mqttWsUrl);
  const [mqttUserInput, setMqttUserInput] = useState(mqttUser);
  const [mqttPassInput, setMqttPassInput] = useState(mqttPass);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setApiInput(apiBaseUrl);
    setWsInput(mqttWsUrl);
    setMqttUserInput(mqttUser);
    setMqttPassInput(mqttPass);
  }, [apiBaseUrl, mqttWsUrl, mqttUser, mqttPass]);

  const handleSubmit = async () => {
    clearError();
    setLocalError(null);

    const parsedLogin = loginSchema.safeParse({ email, password });
    if (!parsedLogin.success) {
      setLocalError(parsedLogin.error.issues[0]?.message || 'Thông tin đăng nhập không hợp lệ');
      return;
    }

    const parsedBroker = brokerConfigSchema.safeParse({
      apiBaseUrl: apiInput,
      wsUrl: wsInput,
      username: mqttUserInput,
    });
    if (!parsedBroker.success) {
      setLocalError(
        parsedBroker.error.issues[0]?.message || 'Cấu hình Server/Broker không hợp lệ'
      );
      return;
    }

    await login({
      email: parsedLogin.data.email,
      password: parsedLogin.data.password,
      apiBaseUrl: parsedBroker.data.apiBaseUrl,
      mqttWsUrl: parsedBroker.data.wsUrl,
      mqttUser: parsedBroker.data.username,
      mqttPass: mqttPassInput.trim(),
    });
  };

  const displayError = localError || error;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.badge}>SMARTHOME IOT • LAB 3 (PHASE 0)</Text>
          <Text style={styles.title}>Trung tâm Điều khiển</Text>
          <Text style={styles.subtitle}>
            Kiến trúc Clean Architecture + MVVM kết nối EMQX Cloud WSS (:8084) & REST API
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Email đăng nhập</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="admin@smarthome.local"
            placeholderTextColor={colors.textMuted}
          />

          <Text style={styles.label}>Mật khẩu tài khoản</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Nhập mật khẩu (mặc định seed: Admin123!)"
            placeholderTextColor={colors.textMuted}
          />

          <Text style={styles.label}>Mật khẩu MQTT ({mqttUserInput})</Text>
          <TextInput
            style={styles.input}
            value={mqttPassInput}
            onChangeText={setMqttPassInput}
            secureTextEntry
            placeholder="Mật khẩu EMQX của homeowner_01"
            placeholderTextColor={colors.textMuted}
          />
          <Text style={styles.hint}>
            Lấy tại EMQX Cloud → Access Control → Authentication (khác với Admin123!)
          </Text>

          <TouchableOpacity
            style={styles.advancedToggle}
            onPress={() => setShowAdvanced((prev) => !prev)}
          >
            <Text style={styles.advancedToggleText}>
              {showAdvanced
                ? '▾ Ẩn cấu hình Server & Broker'
                : '▸ Cấu hình Render API URL & EMQX WSS'}
            </Text>
          </TouchableOpacity>

          {showAdvanced ? (
            <View style={styles.advancedBox}>
              <Text style={styles.label}>Chọn nhanh Backend API</Text>
              <View style={styles.presetRow}>
                <TouchableOpacity
                  style={[
                    styles.presetChip,
                    apiInput === API_PRESETS.local && styles.presetChipActive,
                  ]}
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
                  style={[
                    styles.presetChip,
                    apiInput === API_PRESETS.render && styles.presetChipActive,
                  ]}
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

              <Text style={styles.label}>Backend REST Base URL</Text>
              <TextInput
                style={styles.input}
                value={apiInput}
                onChangeText={setApiInput}
                autoCapitalize="none"
                placeholder="https://<your-service>.onrender.com/api/v1"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.label}>EMQX WSS Endpoint (:8084)</Text>
              <TextInput
                style={styles.input}
                value={wsInput}
                onChangeText={setWsInput}
                autoCapitalize="none"
                placeholder="wss://yfdc22a2.ala.asia-southeast1.emqxsl.com:8084/mqtt"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.label}>MQTT Username</Text>
              <TextInput
                style={styles.input}
                value={mqttUserInput}
                onChangeText={setMqttUserInput}
                autoCapitalize="none"
                placeholder="homeowner_01"
                placeholderTextColor={colors.textMuted}
              />
            </View>
          ) : null}

          {displayError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{displayError}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.bg} />
            ) : (
              <Text style={styles.buttonText}>Đăng nhập & Kết nối IoT</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.apiPreview}>API đang gọi: {apiInput}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  hero: { marginBottom: spacing.xl },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.infoBg,
    color: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  title: { fontSize: 28, fontWeight: '800', color: colors.textPrimary },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 6, lineHeight: 20 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: spacing.sm,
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
  hint: { fontSize: 11, color: colors.textMuted, marginTop: 4 },
  advancedToggle: { marginTop: spacing.md, paddingVertical: 6 },
  advancedToggleText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  advancedBox: {
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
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
  errorBox: {
    marginTop: spacing.md,
    backgroundColor: colors.dangerBg,
    borderRadius: radius.sm,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '600' },
  button: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: colors.bg, fontSize: 15, fontWeight: '800' },
  apiPreview: {
    marginTop: spacing.sm,
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
