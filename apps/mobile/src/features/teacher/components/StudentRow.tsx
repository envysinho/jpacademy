import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { brand, colors, fontFamily, radius, spacing, type StatusColor } from '@/theme';

import { StudentAvatar } from './StudentAvatar';

/**
 * Fila de lista del portal docente (alumnos, solicitudes, historial): avatar, título, meta y
 * un elemento a la derecha. Seleccionada = fondo `blueSoft` + borde `blue` (sin escena 3D).
 */
export function StudentRow({
  accessibilityLabel,
  initials,
  meta,
  onPress,
  right,
  selected = false,
  subtitle,
  title,
  tone,
}: {
  accessibilityLabel?: string;
  initials: string;
  meta?: ReactNode;
  onPress?: () => void;
  right?: ReactNode;
  selected?: boolean;
  subtitle?: string;
  title: string;
  tone?: StatusColor;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}
    >
      <StudentAvatar initials={initials} size={40} tone={tone} />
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
    borderColor: 'transparent',
    borderRadius: radius.chip,
    borderWidth: 2,
    flexDirection: 'row',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 10,
    paddingVertical: spacing.sm,
  },
  selected: { backgroundColor: brand.blueSoft, borderColor: brand.blue },
  pressed: { backgroundColor: colors.track },
  body: { flex: 1, gap: 2, minWidth: 0 },
  title: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 15 },
  subtitle: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
});
