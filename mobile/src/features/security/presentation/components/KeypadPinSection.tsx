import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { extractApiErrorMessage } from '@/core/network/apiClient';
import { KeyIcon } from '@/core/components/AppIcons';
import { colors, radius, spacing } from '@/core/theme/tokens';
import { pinSchema } from '@/core/utils/validators';
import { useAuthStore } from '@/features/auth/useAuthStore';
import { useDashboardStore } from '@/features/dashboard/presentation/viewmodels/useDashboardStore';

type FeedbackState = {
  kind: 'success' | 'error';
  message: string;
} | null;

export function KeypadPinSection() {
  const { deviceCode } = useAuthStore();
  const { updateKeypadPin } = useDashboardStore();

  const [newPin, setNewPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  const handleSavePin = async () => {
    const parsed = pinSchema.safeParse(newPin);
    if (!parsed.success) {
      setFeedback({
        kind: 'error',
        message: parsed.error.issues[0]?.message || 'Mã PIN Keypad 3x4 phải gồm đúng 4 chữ số',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await updateKeypadPin(deviceCode, parsed.data);
      setNewPin('');
      setFeedback({
        kind: 'success',
        message: `Đã cập nhật mã PIN Keypad 3x4 cho ${deviceCode}. Thử nhập ${parsed.data}# trên Wokwi.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: extractApiErrorMessage(err),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.titleRow}>
        <KeyIcon size={15} color={colors.textPrimary} />
        <Text style={styles.sectionTitle}>Mã PIN cửa</Text>
      </View>
      <Text style={styles.sectionSub}>
        Nhập 4 chữ số kèm phím `#` trên bàn phím cửa (sai 3 lần khóa 30 giây).
      </Text>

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

      <View style={styles.card}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={newPin}
            onChangeText={(text) => {
              setNewPin(text.replace(/[^0-9]/g, '').slice(0, 4));
              if (feedback) setFeedback(null);
            }}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
            placeholder="Nhập 4 chữ số mới (mặc định 2580)"
            placeholderTextColor={colors.textMuted}
          />
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.btnDisabled]}
            disabled={saving}
            onPress={() => void handleSavePin()}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.surface} />
            ) : (
              <Text style={styles.saveBtnText}>Cập nhật PIN</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.xl,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
    marginBottom: spacing.md,
    lineHeight: 19,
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
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  input: {
    flex: 1,
    minWidth: 180,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingHorizontal: 18,
    paddingVertical: 11,
    alignItems: 'center',
  },
  saveBtnText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
