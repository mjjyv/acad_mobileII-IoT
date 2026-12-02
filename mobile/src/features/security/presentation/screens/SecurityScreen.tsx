import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { extractApiErrorMessage } from '@/core/network/apiClient';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { pinSchema, ruleThresholdSchema } from '@/core/utils/validators';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { deviceRepository } from '@/features/dashboard/data/deviceRepository';
import type { AccessLogItem, AutomationRule } from '@/features/dashboard/domain/entities';
import type { RootStackParamList } from '@/navigation/navigationRef';

export function SecurityScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { deviceCode } = useAuthStore();

  const [newPin, setNewPin] = useState('');
  const [pinSaving, setPinSaving] = useState(false);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [ruleThresholds, setRuleThresholds] = useState<Record<string, string>>({});
  const [logs, setLogs] = useState<AccessLogItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadSecurityData = useCallback(async () => {
    setLoading(true);
    try {
      const [rulesData, logsData] = await Promise.all([
        deviceRepository.getRules(deviceCode),
        deviceRepository.getAccessLogs(deviceCode, 30),
      ]);
      setRules(rulesData);
      const map: Record<string, string> = {};
      rulesData.forEach((r) => {
        map[r.id] = String(r.thresholdValue);
      });
      setRuleThresholds(map);
      setLogs(logsData);
    } catch (err) {
      Alert.alert('Lỗi tải dữ liệu', extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [deviceCode]);

  useEffect(() => {
    void loadSecurityData();
  }, [loadSecurityData]);

  const handleUpdatePin = async () => {
    const parsed = pinSchema.safeParse(newPin);
    if (!parsed.success) {
      Alert.alert('Mã PIN không hợp lệ', parsed.error.issues[0]?.message);
      return;
    }

    setPinSaving(true);
    try {
      await deviceRepository.updatePin(deviceCode, parsed.data);
      setNewPin('');
      Alert.alert('Thành công', 'Đã cập nhật mã PIN Keypad 3x4 mới trên hệ thống.');
      void loadSecurityData();
    } catch (err) {
      Alert.alert('Lỗi cập nhật PIN', extractApiErrorMessage(err));
    } finally {
      setPinSaving(false);
    }
  };

  const handleToggleRule = async (rule: AutomationRule, isActive: boolean) => {
    try {
      const updated = await deviceRepository.updateRule(deviceCode, rule.id, { isActive });
      setRules((prev) => prev.map((r) => (r.id === rule.id ? updated : r)));
    } catch (err) {
      Alert.alert('Lỗi cập nhật Rule', extractApiErrorMessage(err));
    }
  };

  const handleSaveRuleThreshold = async (rule: AutomationRule) => {
    const numericVal = Number(ruleThresholds[rule.id]);
    if (Number.isNaN(numericVal)) {
      Alert.alert('Giá trị không hợp lệ', 'Vui lòng nhập số hợp lệ');
      return;
    }

    const validated = ruleThresholdSchema.safeParse({
      metric: rule.metric,
      operator: rule.operator,
      thresholdValue: numericVal,
      actionType: rule.actionType,
      isActive: rule.isActive,
    });
    if (!validated.success) {
      Alert.alert('Ngưỡng không hợp lệ', validated.error.issues[0]?.message);
      return;
    }

    try {
      const updated = await deviceRepository.updateRule(deviceCode, rule.id, {
        thresholdValue: numericVal,
      });
      setRules((prev) => prev.map((r) => (r.id === rule.id ? updated : r)));
      Alert.alert('Đã lưu', `Đã cập nhật ngưỡng ${rule.metric} = ${numericVal}`);
    } catch (err) {
      Alert.alert('Lỗi lưu ngưỡng', extractApiErrorMessage(err));
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Đổi mã PIN Keypad 3x4 từ xa</Text>
        <Text style={styles.cardDesc}>
          Mã PIN mới gồm đúng 4 chữ số (mặc định seed: 2580), dùng khi bấm phím trên Wokwi.
        </Text>
        <View style={styles.pinRow}>
          <TextInput
            style={styles.pinInput}
            value={newPin}
            onChangeText={setNewPin}
            keyboardType="number-pad"
            maxLength={4}
            secureTextEntry
            placeholder="Nhập 4 số (VD: 1357)"
            placeholderTextColor={colors.textMuted}
          />
          <TouchableOpacity
            style={styles.pinBtn}
            onPress={() => void handleUpdatePin()}
            disabled={pinSaving}
          >
            <Text style={styles.pinBtnText}>{pinSaving ? 'Đang lưu...' : 'Đổi PIN'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.cardTitle}>Luật Tự động hóa (Automation Rules)</Text>
          <TouchableOpacity onPress={() => void loadSecurityData()}>
            <Text style={styles.refreshLink}>Làm mới</Text>
          </TouchableOpacity>
        </View>

        {loading && rules.length === 0 ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
        ) : (
          rules.map((rule) => (
            <View key={rule.id} style={styles.ruleItem}>
              <View style={styles.ruleTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.ruleName}>
                    {rule.metric.toUpperCase()} {rule.operator} {rule.thresholdValue}
                  </Text>
                  <Text style={styles.ruleAction}>Hành động: {rule.actionType}</Text>
                </View>
                <Switch
                  value={rule.isActive}
                  onValueChange={(val) => void handleToggleRule(rule, val)}
                  trackColor={{ false: colors.border, true: colors.primaryDark }}
                  thumbColor={rule.isActive ? colors.primary : colors.textSecondary}
                />
              </View>
              <View style={styles.ruleEditRow}>
                <TextInput
                  style={styles.thresholdInput}
                  value={ruleThresholds[rule.id] ?? String(rule.thresholdValue)}
                  onChangeText={(txt) =>
                    setRuleThresholds((prev) => ({ ...prev, [rule.id]: txt }))
                  }
                  keyboardType="numeric"
                />
                <TouchableOpacity
                  style={styles.saveSmallBtn}
                  onPress={() => void handleSaveRuleThreshold(rule)}
                >
                  <Text style={styles.saveSmallText}>Lưu ngưỡng</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Nhật ký Ra vào & Cảnh báo</Text>
        {logs.length === 0 ? (
          <Text style={styles.emptyText}>Chưa có bản ghi nhật ký.</Text>
        ) : (
          logs.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.logItem}
              onPress={() =>
                navigation.navigate('AlertDetail', {
                  alertType: item.eventType,
                  severity: item.isSuccess ? 'INFO' : 'HIGH',
                  message: item.description,
                  createdAt: item.createdAt,
                  deviceCode,
                })
              }
            >
              <View style={styles.logHeader}>
                <Text
                  style={[
                    styles.logType,
                    { color: item.isSuccess ? colors.success : colors.danger },
                  ]}
                >
                  {item.eventType}
                </Text>
                <Text style={styles.logTime}>
                  {new Date(item.createdAt).toLocaleString()}
                </Text>
              </View>
              <Text style={styles.logDesc}>{item.description}</Text>
            </TouchableOpacity>
          ))
        )}
      </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refreshLink: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.textPrimary, marginBottom: 6 },
  cardDesc: { fontSize: 12, color: colors.textSecondary, marginBottom: spacing.md },
  pinRow: { flexDirection: 'row', gap: 10 },
  pinInput: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: 15,
    letterSpacing: 3,
  },
  pinBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  pinBtnText: { color: colors.bg, fontWeight: '800', fontSize: 13 },
  ruleItem: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
  },
  ruleTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ruleName: { color: colors.textPrimary, fontSize: 13, fontWeight: '700' },
  ruleAction: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  ruleEditRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  thresholdInput: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: colors.textPrimary,
    fontSize: 13,
  },
  saveSmallBtn: {
    backgroundColor: colors.infoBg,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  saveSmallText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  emptyText: { color: colors.textSecondary, fontSize: 13, paddingVertical: 12 },
  logItem: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 10,
  },
  logHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  logType: { fontSize: 12, fontWeight: '800' },
  logTime: { fontSize: 11, color: colors.textMuted },
  logDesc: { fontSize: 13, color: colors.textPrimary },
});
