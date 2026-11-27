import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Raised3D } from '@/components/Raised3D';
import { colors, fontFamily, spacing } from '@/theme';

/** Cabecera compacta de las vistas docentes: volver (si hay origen), título, subtítulo y extra. */
export function ScreenHeader({
  backLabel,
  onBack,
  right,
  subtitle,
  title,
}: {
  backLabel?: string;
  onBack?: () => void;
  right?: ReactNode;
  subtitle?: string;
  title: string;
}) {
  return (
    <View style={styles.header}>
      {onBack && (
        <Pressable
          accessibilityLabel={backLabel ? `Volver a ${backLabel}` : 'Volver'}
          accessibilityRole="button"
          onPress={onBack}
        >
          {({ pressed }) => (
            <Raised3D depth={3} faceStyle={styles.back} pressed={pressed} variant="white">
              <ArrowLeft color={colors.text} size={20} strokeWidth={2.4} />
            </Raised3D>
          )}
        </Pressable>
      )}
      <View style={styles.text}>
        {onBack && backLabel && <Text style={styles.backLabel}>Desde {backLabel}</Text>}
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        {subtitle && (
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        )}
      </View>
      {right && <View style={styles.right}>{right}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', flexDirection: 'row', gap: 12, minHeight: 52 },
  back: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  text: { flex: 1, minWidth: 0 },
  backLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12 },
  title: {
    color: colors.text,
    fontFamily: fontFamily.bold,
    fontSize: 22,
    letterSpacing: -0.4,
  },
  subtitle: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 13 },
  right: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
});
