import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AwaySceneIcon, HomeSceneIcon, NightSceneIcon } from '@/core/components/AppIcons';
import { colors, radius, spacing } from '@/core/theme/tokens';
import type { SceneId } from '@/features/dashboard/domain/entities';

interface SmartScenesBarProps {
  activeSceneId: SceneId | null;
  scenePending: SceneId | null;
  controlsDisabled?: boolean;
  onSelectScene: (sceneId: SceneId) => Promise<void>;
}

const SCENE_ITEMS: {
  id: SceneId;
  title: string;
  summary: string;
  accent: string;
}[] = [
  {
    id: 'HOME',
    title: 'Về nhà',
    summary: 'Tắt an ninh · Bật đèn ấm · Mở rèm',
    accent: colors.success,
  },
  {
    id: 'AWAY',
    title: 'Ra ngoài',
    summary: 'Bật an ninh · Tắt đèn & tải · Đóng rèm',
    accent: colors.danger,
  },
  {
    id: 'NIGHT',
    title: 'Ban đêm',
    summary: 'Bật an ninh · Đèn ngủ 25% · Đóng rèm',
    accent: colors.accent,
  },
];

function renderSceneIcon(id: SceneId, color: string) {
  if (id === 'HOME') return <HomeSceneIcon size={15} color={color} />;
  if (id === 'AWAY') return <AwaySceneIcon size={15} color={color} />;
  return <NightSceneIcon size={15} color={color} />;
}

export function SmartScenesBar({
  activeSceneId,
  scenePending,
  controlsDisabled = false,
  onSelectScene,
}: SmartScenesBarProps) {
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleRun = async (item: (typeof SCENE_ITEMS)[number]) => {
    setFeedback(null);
    await onSelectScene(item.id);
    setFeedback(`Đã kích hoạt kịch bản "${item.title}".`);
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Ngữ cảnh</Text>
      </View>

      {feedback ? (
        <View style={styles.feedbackBanner}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      ) : null}

      <View style={styles.list}>
        {SCENE_ITEMS.map((item, idx) => {
          const isActive = activeSceneId === item.id;
          const isLoading = scenePending === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.sceneRow,
                idx === SCENE_ITEMS.length - 1 && styles.rowLast,
                isActive && styles.sceneRowActive,
                controlsDisabled && styles.rowDisabled,
              ]}
              disabled={controlsDisabled || scenePending !== null}
              onPress={() => void handleRun(item)}
            >
              <View style={styles.sceneInfo}>
                <View style={styles.titleRow}>
                  {renderSceneIcon(item.id, item.accent)}
                  <Text style={styles.sceneTitle}>{item.title}</Text>
                </View>
                <Text style={styles.sceneSummary}>{item.summary}</Text>
              </View>
              <View style={[styles.runPill, isActive && styles.runPillActive]}>
                {isLoading ? (
                  <ActivityIndicator size="small" color={isActive ? colors.surface : colors.textPrimary} />
                ) : (
                  <Text style={[styles.runText, isActive && styles.runTextActive]}>
                    {isActive ? 'Đang chạy' : 'Kích hoạt'}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: 4,
  },
  headerRow: { marginBottom: 8 },
  heading: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  feedbackBanner: {
    backgroundColor: colors.successBg,
    borderLeftWidth: 3,
    borderLeftColor: colors.success,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 8,
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.success,
  },
  list: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sceneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sceneRowActive: {
    backgroundColor: colors.bg,
    marginHorizontal: -spacing.md,
    paddingHorizontal: spacing.md,
  },
  rowLast: { borderBottomWidth: 0 },
  rowDisabled: { opacity: 0.55 },
  sceneInfo: { flex: 1 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sceneTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sceneSummary: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  runPill: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 82,
    alignItems: 'center',
  },
  runPillActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  runText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  runTextActive: {
    color: colors.surface,
  },
});
