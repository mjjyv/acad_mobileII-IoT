import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { extractApiErrorMessage } from '@/core/network/apiClient';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { ruleThresholdSchema } from '@/core/utils/validators';
import { useAuthStore } from '@/features/auth/useAuthStore';
import type { AutomationRule, RuleMetric } from '@/features/dashboard/domain/entities';
import {
  formatOperatorSymbol,
  formatRuleAction,
  getRuleMetricMeta,
  RULE_ACTION_OPTIONS,
  RULE_METRIC_OPTIONS,
  RULE_OPERATOR_OPTIONS,
} from '@/features/dashboard/domain/ruleMeta';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';

type FeedbackState = {
  kind: 'success' | 'error';
  message: string;
} | null;

export function AutomationRulesSection() {
  const { deviceCode } = useAuthStore();
  const { rules, rulesLoading, rulesError, fetchRules, addRule, editRule, removeRule } =
    useDashboardStore();

  const [thresholdInputs, setThresholdInputs] = useState<Record<string, string>>({});
  const [busyRuleId, setBusyRuleId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  // Rule Builder / Editor state
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [newMetric, setNewMetric] = useState<RuleMetric>('gas_ppm');
  const [newOperator, setNewOperator] = useState<'GT' | 'LT'>('GT');
  const [newThreshold, setNewThreshold] = useState('600');
  const [newAction, setNewAction] = useState<AutomationRule['actionType']>('PUSH_ALERT');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const next: Record<string, string> = {};
    rules.forEach((rule) => {
      next[rule.id] = String(rule.thresholdValue);
    });
    setThresholdInputs(next);
  }, [rules]);

  const handleSelectMetric = (metric: RuleMetric) => {
    const meta = getRuleMetricMeta(metric);
    setNewMetric(metric);
    setNewOperator(meta.defaultOperator);
    setNewThreshold(meta.defaultThreshold);
    setFeedback(null);
  };

  const handleStartEditRule = (rule: AutomationRule) => {
    setEditingRuleId(rule.id);
    setNewMetric(rule.metric);
    setNewOperator(rule.operator === 'LT' ? 'LT' : 'GT');
    setNewThreshold(String(rule.thresholdValue));
    setNewAction(rule.actionType);
    setConfirmDeleteId(null);
    setFeedback(null);
    setShowBuilder(true);
  };

  const handleCancelBuilder = () => {
    setShowBuilder(false);
    setEditingRuleId(null);
  };

  const handleSubmitBuilder = async () => {
    const numericVal = Number(newThreshold.trim());
    if (!newThreshold.trim() || Number.isNaN(numericVal)) {
      setFeedback({ kind: 'error', message: 'Ngưỡng kích hoạt phải là một số hợp lệ.' });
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
      setFeedback({
        kind: 'error',
        message: validated.error.issues[0]?.message || 'Tham số luật không hợp lệ.',
      });
      return;
    }

    setCreating(true);
    setFeedback(null);
    try {
      if (editingRuleId) {
        await editRule(deviceCode, editingRuleId, {
          metric: validated.data.metric,
          operator: validated.data.operator,
          thresholdValue: validated.data.thresholdValue,
          actionType: validated.data.actionType,
        });
        setShowBuilder(false);
        setEditingRuleId(null);
        setFeedback({
          kind: 'success',
          message: `Đã cập nhật luật ${getRuleMetricMeta(newMetric).label}.`,
        });
      } else {
        await addRule(deviceCode, validated.data);
        setShowBuilder(false);
        setFeedback({
          kind: 'success',
          message: `Đã thêm luật mới cho ${getRuleMetricMeta(newMetric).label}.`,
        });
      }
    } catch (err) {
      setFeedback({ kind: 'error', message: extractApiErrorMessage(err) });
    } finally {
      setCreating(false);
    }
  };

  const handleToggleRule = async (rule: AutomationRule, nextActive: boolean) => {
    setBusyRuleId(rule.id);
    setFeedback(null);
    try {
      await editRule(deviceCode, rule.id, { isActive: nextActive });
      setFeedback({
        kind: 'success',
        message: `${getRuleMetricMeta(rule.metric).label}: đã ${nextActive ? 'bật' : 'tắt'} luật.`,
      });
    } catch (err) {
      setFeedback({ kind: 'error', message: extractApiErrorMessage(err) });
    } finally {
      setBusyRuleId(null);
    }
  };

  const handleSaveThreshold = async (rule: AutomationRule) => {
    const raw = thresholdInputs[rule.id] ?? '';
    const numericVal = Number(raw.trim());
    if (!raw.trim() || Number.isNaN(numericVal)) {
      setFeedback({ kind: 'error', message: 'Ngưỡng chỉnh sửa phải là số hợp lệ.' });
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
      setFeedback({
        kind: 'error',
        message: validated.error.issues[0]?.message || 'Giá trị ngưỡng vượt dải cho phép.',
      });
      return;
    }

    setBusyRuleId(rule.id);
    setFeedback(null);
    try {
      await editRule(deviceCode, rule.id, { thresholdValue: numericVal });
      setFeedback({
        kind: 'success',
        message: `Đã cập nhật ngưỡng ${getRuleMetricMeta(rule.metric).label} = ${numericVal} ${getRuleMetricMeta(rule.metric).unit}.`,
      });
    } catch (err) {
      setFeedback({ kind: 'error', message: extractApiErrorMessage(err) });
    } finally {
      setBusyRuleId(null);
    }
  };

  const handleDeleteRule = async (rule: AutomationRule) => {
    setBusyRuleId(rule.id);
    setFeedback(null);
    try {
      await removeRule(deviceCode, rule.id);
      setConfirmDeleteId(null);
      setFeedback({
        kind: 'success',
        message: `Đã xóa luật ${getRuleMetricMeta(rule.metric).label}.`,
      });
    } catch (err) {
      setFeedback({ kind: 'error', message: extractApiErrorMessage(err) });
    } finally {
      setBusyRuleId(null);
    }
  };

  const selectedMeta = getRuleMetricMeta(newMetric);

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.sectionTitle}>Luật tự động hóa ({rules.length})</Text>
          <Text style={styles.sectionSub}>
            Thêm, chỉnh ngưỡng hoặc bật/tắt luật xử lý vi phạm trên Server Rule Engine.
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.builderToggleBtn, showBuilder && styles.builderToggleBtnActive]}
          onPress={() => {
            if (showBuilder) {
              handleCancelBuilder();
            } else {
              setEditingRuleId(null);
              setShowBuilder(true);
            }
            setConfirmDeleteId(null);
          }}
        >
          <Text
            style={[
              styles.builderToggleText,
              showBuilder && styles.builderToggleTextActive,
            ]}
          >
            {showBuilder ? 'Đóng biểu mẫu' : '+ Tạo luật mới'}
          </Text>
        </TouchableOpacity>
      </View>

      {feedback ? (
        <View
          style={[
            styles.feedbackBox,
            feedback.kind === 'error' ? styles.feedbackError : styles.feedbackSuccess,
          ]}
        >
          <Text
            style={[
              styles.feedbackText,
              feedback.kind === 'error' ? styles.feedbackErrorText : styles.feedbackSuccessText,
            ]}
          >
            {feedback.message}
          </Text>
        </View>
      ) : null}

      {rulesError ? (
        <View style={[styles.feedbackBox, styles.feedbackError]}>
          <Text style={[styles.feedbackText, styles.feedbackErrorText]}>{rulesError}</Text>
        </View>
      ) : null}

      {showBuilder ? (
        <View style={styles.builderCard}>
          <Text style={styles.builderTitle}>
            {editingRuleId ? 'Chỉnh sửa luật tự động hóa' : 'Thêm luật tự động hóa mới'}
          </Text>

          <Text style={styles.fieldLabel}>1. Chỉ số cảm biến</Text>
          <View style={styles.chipWrap}>
            {RULE_METRIC_OPTIONS.map((opt) => {
              const active = opt.key === newMetric;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => handleSelectMetric(opt.key)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>2. Điều kiện so sánh</Text>
          <View style={styles.chipWrap}>
            {RULE_OPERATOR_OPTIONS.map((op) => {
              const active = op.key === newOperator;
              return (
                <TouchableOpacity
                  key={op.key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setNewOperator(op.key)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{op.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>
            3. Ngưỡng kích hoạt ({selectedMeta.unit}) — {selectedMeta.rangeHint}
          </Text>
          <TextInput
            style={styles.input}
            value={newThreshold}
            onChangeText={setNewThreshold}
            keyboardType="numeric"
            placeholder={selectedMeta.defaultThreshold}
            placeholderTextColor={colors.textMuted}
          />

          <Text style={styles.fieldLabel}>4. Hành động thực thi</Text>
          <View style={styles.chipWrap}>
            {RULE_ACTION_OPTIONS.map((act) => {
              const active = act.key === newAction;
              return (
                <TouchableOpacity
                  key={act.key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setNewAction(act.key)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {act.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.builderActionRow}>
            {editingRuleId ? (
              <TouchableOpacity
                style={styles.cancelEditBtn}
                disabled={creating}
                onPress={handleCancelBuilder}
              >
                <Text style={styles.cancelEditBtnText}>Hủy</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={[styles.createBtn, creating && styles.btnDisabled, editingRuleId && { flex: 1 }]}
              disabled={creating}
              onPress={() => void handleSubmitBuilder()}
            >
              {creating ? (
                <ActivityIndicator size="small" color={colors.surface} />
              ) : (
                <Text style={styles.createBtnText}>
                  {editingRuleId ? 'Lưu thay đổi' : 'Lưu luật vào hệ thống'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <View style={styles.listCard}>
        {rulesLoading && rules.length === 0 ? (
          <ActivityIndicator color={colors.textPrimary} style={styles.loader} />
        ) : rules.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>Chưa có luật nào được lưu trên thiết bị này.</Text>
            <TouchableOpacity style={styles.reloadBtn} onPress={() => void fetchRules(deviceCode)}>
              <Text style={styles.reloadText}>Tải lại danh sách</Text>
            </TouchableOpacity>
          </View>
        ) : (
          rules.map((rule, idx) => {
            const meta = getRuleMetricMeta(rule.metric);
            const isBusy = busyRuleId === rule.id;
            const confirmingDelete = confirmDeleteId === rule.id;

            return (
              <View
                key={rule.id}
                style={[styles.ruleRow, idx === rules.length - 1 && styles.rowLast]}
              >
                <View style={styles.ruleTopRow}>
                  <View style={styles.ruleTitleGroup}>
                    <Text style={styles.ruleTitle}>
                      {meta.label} {formatOperatorSymbol(rule.operator)} {rule.thresholdValue}{' '}
                      {meta.unit}
                    </Text>
                    <Text style={styles.ruleAction}>
                      Hành động: {formatRuleAction(rule.actionType)}
                    </Text>
                  </View>

                  <Switch
                    value={rule.isActive}
                    disabled={isBusy}
                    onValueChange={(val) => void handleToggleRule(rule, val)}
                    trackColor={{ false: colors.border, true: colors.textPrimary }}
                    thumbColor={colors.surface}
                  />
                </View>

                <View style={styles.ruleEditRow}>
                  <Text style={styles.editLabel}>Ngưỡng:</Text>
                  <TextInput
                    style={styles.thresholdInput}
                    value={thresholdInputs[rule.id] ?? String(rule.thresholdValue)}
                    onChangeText={(val) =>
                      setThresholdInputs((prev) => ({ ...prev, [rule.id]: val }))
                    }
                    keyboardType="numeric"
                    editable={!isBusy}
                  />
                  <Text style={styles.unitLabel}>{meta.unit}</Text>

                  <TouchableOpacity
                    style={[styles.saveRuleBtn, isBusy && styles.btnDisabled]}
                    disabled={isBusy}
                    onPress={() => void handleSaveThreshold(rule)}
                  >
                    <Text style={styles.saveRuleText}>Lưu ngưỡng</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.editFullBtn, isBusy && styles.btnDisabled]}
                    disabled={isBusy}
                    onPress={() => handleStartEditRule(rule)}
                  >
                    <Text style={styles.editFullText}>Sửa</Text>
                  </TouchableOpacity>

                  {confirmingDelete ? (
                    <>
                      <TouchableOpacity
                        style={[styles.confirmDelBtn, isBusy && styles.btnDisabled]}
                        disabled={isBusy}
                        onPress={() => void handleDeleteRule(rule)}
                      >
                        <Text style={styles.confirmDelText}>Xác nhận</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.cancelDelBtn}
                        onPress={() => setConfirmDeleteId(null)}
                      >
                        <Text style={styles.cancelDelText}>Hủy</Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <TouchableOpacity
                      style={styles.deleteBtn}
                      disabled={isBusy}
                      onPress={() => setConfirmDeleteId(rule.id)}
                    >
                      <Text style={styles.deleteText}>Xóa</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: spacing.md,
  },
  headerTextWrap: { flex: 1 },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 19,
  },
  builderToggleBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  builderToggleBtnActive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  builderToggleText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '700',
  },
  builderToggleTextActive: {
    color: colors.textPrimary,
  },
  feedbackBox: {
    borderRadius: radius.sm,
    borderLeftWidth: 3,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    marginBottom: spacing.md,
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
  feedbackSuccessText: { color: colors.success },
  feedbackErrorText: { color: colors.danger },
  builderCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  builderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.surface,
  },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  builderActionRow: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cancelEditBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelEditBtnText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  createBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingVertical: 12,
    alignItems: 'center',
  },
  createBtnText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  btnDisabled: { opacity: 0.6 },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  loader: {
    marginVertical: 32,
  },
  emptyWrap: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  reloadBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  reloadText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  ruleRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  ruleTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  ruleTitleGroup: { flex: 1 },
  ruleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  ruleAction: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  ruleEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  editLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  thresholdInput: {
    minWidth: 74,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  unitLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginRight: 'auto',
  },
  saveRuleBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.textPrimary,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  saveRuleText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  editFullBtn: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  editFullText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  deleteBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  deleteText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  confirmDelBtn: {
    backgroundColor: colors.danger,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  confirmDelText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.surface,
  },
  cancelDelBtn: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  cancelDelText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});
