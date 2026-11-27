import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SoftScene } from '@/components/SoftScene';
import { brand, colors, fontFamily, radius, shadows, spacing } from '@/theme';

/**
 * Fila de lista del portal docente, idéntica a la fila de Tareas del alumno: miniatura 3D,
 * título, subtítulo y elemento a la derecha. Seleccionada = `blueSoft` + escena + sombra.
 */
export function StudentRow({
  accessibilityLabel,
  meta,
  onPress,
  right,
  selected = false,
  subtitle,
  thumb,
  title,
}: {
  accessibilityLabel?: string;
  meta?: ReactNode;
  onPress?: () => void;
  right?: ReactNode;
  selected?: boolean;
  subtitle?: string;
  thumb: ReactNode;
  title: string;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        selected && styles.selected,
        pressed && !selected && styles.pressed,
      ]}
    >
      {selected && <SoftScene base={brand.blue} />}
      {thumb}
      <View style={styles.body}>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        {subtitle && (
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        )}
        {meta}
      </View>
      {right}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 76,
    overflow: 'hidden',
    padding: 10,
  },
  selected: { backgroundColor: brand.blueSoft, ...shadows.card },
  pressed: { backgroundColor: colors.track },
  body: { flex: 1, gap: 3, minWidth: 0 },
  title: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 16 },
  subtitle: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 13 },
});
