import React, { useCallback, useEffect, useMemo, useState } from 'react';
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

type MetricType = AutomationRule['metric'];
type OperatorType = AutomationRule['operator'];
type ActionType = AutomationRule['actionType'];
type LogFilter = 'ALL' | 'SECURITY' | 'CONTROL';

const METRICS: { key: MetricType; label: string; defaultThreshold: string; defaultOp: OperatorType }[] = [
  { key: 'pm25', label: 'PM2.5', defaultThreshold: '150', defaultOp: 'GT' },
  { key: 'soil_moisture', label: 'Độ ẩm đất', defaultThreshold: '30', defaultOp: 'LT' },
  { key: 'temperature', label: 'Nhiệt độ', defaultThreshold: '38', defaultOp: 'GT' },
  { key: 'ups_voltage', label: 'Pin UPS', defaultThreshold: '3.3', defaultOp: 'LT' },
];

const OPERATORS: { key: OperatorType; label: string }[] = [
  { key: 'GT', label: 'Lớn hơn (>)' },
  { key: 'LT', label: 'Nhỏ hơn (<)' },
];

const ACTIONS: { key: ActionType; label: string }[] = [
  { key: 'PUSH_ALERT', label: 'Gửi Push' },
  { key: 'RELAY_ON', label: 'Bật Relay' },
  { key: 'RELAY_OFF', label: 'Tắt Relay' },
];

export function SecurityScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { deviceCode } = useAuthStore();

  const [newPin, setNewPin] = useState('');
  const [pinSaving, setPinSaving] = useState(false);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [ruleThresholds, setRuleThresholds] = useState<Record<string, string>>({});
  const [logs, setLogs] = useState<AccessLogItem[]>([]);
  const [logFilter, setLogFilter] = useState<LogFilter>('ALL');
  const [loading, setLoading] = useState(false);

  // Rule Builder state
  const [showBuilder, setShowBuilder] = useState(false);
  const [newMetric, setNewMetric] = useState<MetricType>('temperature');
  const [newOperator, setNewOperator] = useState<OperatorType>('GT');
  const [newThreshold, setNewThreshold] = useState('38');
  const [newAction, setNewAction] = useState<ActionType>('PUSH_ALERT');
  const [creatingRule, setCreatingRule] = useState(false);

  const loadSecurityData = useCallback(async () => {
    setLoading(true);
    try {
      const [rulesData, logsData] = await Promise.all([
        deviceRepository.getRules(deviceCode),
        deviceRepository.getAccessLogs(deviceCode, 40),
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

  const filteredLogs = useMemo(() => {
    if (logFilter === 'ALL') return logs;
    if (logFilter === 'CONTROL') {
      return logs.filter(
        (l) => l.eventType === 'REMOTE_CTRL' || l.eventType === 'SCENE_RUN'
      );
    }
    return logs.filter(
      (l) => l.eventType !== 'REMOTE_CTRL' && l.eventType !== 'SCENE_RUN'
    );
  }, [logFilter, logs]);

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

  const handleCreateRule = async () => {
    const numericVal = Number(newThreshold);
    if (Number.isNaN(numericVal)) {
      Alert.alert('Giá trị không hợp lệ', 'Vui lòng nhập ngưỡng bằng số');
      return;
    }

    const validated = ruleThresholdSchema.safeParse({
      metric: newMetric,
      operator: newOperator,
      thresholdValue: numericVal,
      actionType: newAction,
      isActive: true,
    });
    if (!validated.success) {
      Alert.alert('Ngưỡng không hợp lệ', validated.error.issues[0]?.message);
      return;
    }

    setCreatingRule(true);
    try {
      const created = await deviceRepository.createRule(deviceCode, validated.data);
      setRules((prev) => [...prev, created]);
      setRuleThresholds((prev) => ({ ...prev, [created.id]: String(created.thresholdValue) }));
      setShowBuilder(false);
      Alert.alert('Thành công', 'Đã thêm Automation Rule mới.');
    } catch (err) {
      Alert.alert('Lỗi tạo Rule', extractApiErrorMessage(err));
    } finally {
      setCreatingRule(false);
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

  const handleDeleteRule = async (rule: AutomationRule) => {
    try {
      await deviceRepository.deleteRule(deviceCode, rule.id);
      setRules((prev) => prev.filter((r) => r.id !== rule.id));
    } catch (err) {
      Alert.alert('Lỗi xóa Rule', extractApiErrorMessage(err));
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
          <Text style={styles.cardTitle}>Luật Tự động hóa (Rules)</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.addRuleBtn}
              onPress={() => setShowBuilder((prev) => !prev)}
            >
              <Text style={styles.addRuleText}>{showBuilder ? 'Đóng' : '+ Thêm Rule'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => void loadSecurityData()}>
              <Text style={styles.refreshLink}>Làm mới</Text>
            </TouchableOpacity>
          </View>
        </View>

        {showBuilder ? (
          <View style={styles.builderBox}>
            <Text style={styles.builderLabel}>1. Chọn chỉ số cảm biến</Text>
            <View style={styles.chipRow}>
              {METRICS.map((m) => (
                <TouchableOpacity
                  key={m.key}
                  style={[styles.chip, newMetric === m.key && styles.chipActive]}
                  onPress={() => {
                    setNewMetric(m.key);
                    setNewOperator(m.defaultOp);
                    setNewThreshold(m.defaultThreshold);
                  }}
                >
                  <Text style={[styles.chipText, newMetric === m.key && styles.chipTextActive]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.builderLabel}>2. Điều kiện & Ngưỡng</Text>
            <View style={styles.chipRow}>
              {OPERATORS.map((op) => (
                <TouchableOpacity
                  key={op.key}
                  style={[styles.chip, newOperator === op.key && styles.chipActive]}
                  onPress={() => setNewOperator(op.key)}
                >
                  <Text style={[styles.chipText, newOperator === op.key && styles.chipTextActive]}>
                    {op.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={[styles.thresholdInput, { marginTop: 8 }]}
              value={newThreshold}
              onChangeText={setNewThreshold}
              keyboardType="numeric"
              placeholder="Nhập giá trị ngưỡng"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={styles.builderLabel}>3. Hành động tự động</Text>
            <View style={styles.chipRow}>
              {ACTIONS.map((act) => (
                <TouchableOpacity
                  key={act.key}
                  style={[styles.chip, newAction === act.key && styles.chipActive]}
                  onPress={() => setNewAction(act.key)}
                >
                  <Text style={[styles.chipText, newAction === act.key && styles.chipTextActive]}>
                    {act.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.createBtn}
              onPress={() => void handleCreateRule()}
              disabled={creatingRule}
            >
              <Text style={styles.createBtnText}>
                {creatingRule ? 'Đang tạo...' : 'Lưu Automation Rule'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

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
                <TouchableOpacity
                  style={styles.deleteSmallBtn}
                  onPress={() => void handleDeleteRule(rule)}
                >
                  <Text style={styles.deleteSmallText}>Xóa</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Nhật ký Ra vào, Kịch bản & Cảnh báo</Text>
        <View style={[styles.chipRow, { marginBottom: spacing.sm }]}>
          {(
            [
              { key: 'ALL', label: 'Tất cả' },
              { key: 'SECURITY', label: 'An ninh / Keypad' },
              { key: 'CONTROL', label: 'Điều khiển & Scene' },
            ] as { key: LogFilter; label: string }[]
          ).map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[styles.chip, logFilter === f.key && styles.chipActive]}
              onPress={() => setLogFilter(f.key)}
            >
              <Text style={[styles.chipText, logFilter === f.key && styles.chipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {filteredLogs.length === 0 ? (
          <Text style={styles.emptyText}>Chưa có bản ghi phù hợp.</Text>
        ) : (
          filteredLogs.map((item) => (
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
    marginBottom: 6,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  addRuleBtn: {
    backgroundColor: colors.infoBg,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  addRuleText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  refreshLink: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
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
  builderBox: {
    backgroundColor: '#0D1526',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  builderLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 8,
    marginBottom: 6,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.infoBg },
  chipText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  chipTextActive: { color: colors.primary, fontWeight: '800' },
  createBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingVertical: 10,
    alignItems: 'center',
  },
  createBtnText: { color: colors.bg, fontWeight: '800', fontSize: 13 },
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
  deleteSmallBtn: {
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  deleteSmallText: { color: colors.danger, fontSize: 12, fontWeight: '700' },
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
