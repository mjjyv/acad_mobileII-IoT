import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing } from '@/core/theme/tokens';
import type { SceneId } from '../../domain/entities';

interface SmartScenesCardProps {
  relayState: boolean;
  securityArmed: boolean;
  scenePending: SceneId | null;
  onRunScene: (sceneId: SceneId) => void;
}

const SCENES: {
  id: SceneId;
  icon: string;
  title: string;
  desc: string;
  matchRelay: boolean;
  matchArmed: boolean;
}[] = [
  {
    id: 'HOME',
    icon: '🏠',
    title: 'Về nhà',
    desc: 'Bật đèn • Mở khóa',
    matchRelay: true,
    matchArmed: false,
  },
  {
    id: 'AWAY',
    icon: '🚪',
    title: 'Ra ngoài',
    desc: 'Tắt tải • Bật bảo vệ',
    matchRelay: false,
    matchArmed: true,
  },
  {
    id: 'NIGHT',
    icon: '🌙',
    title: 'Ban đêm',
    desc: 'Tắt đèn • Bật bảo vệ',
    matchRelay: false,
    matchArmed: true,
  },
];

export function SmartScenesCard({
  relayState,
  securityArmed,
  scenePending,
  onRunScene,
}: SmartScenesCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Kịch bản Sống 1 chạm (Smart Scenes)</Text>
      <View style={styles.row}>
        {SCENES.map((scene) => {
          const isCurrent =
            scene.id !== 'NIGHT' &&
            relayState === scene.matchRelay &&
            securityArmed === scene.matchArmed;
          const isLoading = scenePending === scene.id;

          return (
            <TouchableOpacity
              key={scene.id}
              style={[styles.sceneBtn, isCurrent && styles.sceneBtnActive]}
              onPress={() => onRunScene(scene.id)}
              disabled={scenePending !== null}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 4 }} />
              ) : (
                <Text style={styles.icon}>{scene.icon}</Text>
              )}
              <Text style={[styles.sceneTitle, isCurrent && { color: colors.primary }]}>
                {scene.title}
              </Text>
              <Text style={styles.sceneDesc}>{scene.desc}</Text>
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
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  heading: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  sceneBtn: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  sceneBtnActive: {
    borderColor: colors.primary,
    backgroundColor: colors.infoBg,
  },
  icon: { fontSize: 18, marginBottom: 4 },
  sceneTitle: { fontSize: 13, fontWeight: '800', color: colors.textPrimary },
  sceneDesc: { fontSize: 10, color: colors.textSecondary, marginTop: 2, textAlign: 'center' },
});
