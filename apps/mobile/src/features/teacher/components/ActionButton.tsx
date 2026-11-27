import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Raised3D } from '@/components/Raised3D';
import { brand, colors, fontFamily, radius, spacing } from '@/theme';

/**
 * Botón del portal docente sobre `Raised3D` (mismo canto que el alumno):
 * `primary` = acción principal de la zona (una por zona), `white` = secundaria.
 * Deshabilitado: cara plana atenuada y sin canto hundible.
 */
export function ActionButton({
  accessibilityHint,
  disabled = false,
  icon: Icon,
  label,
  onPress,
  style,
  variant = 'white',
}: {
  accessibilityHint?: string;
  disabled?: boolean;
  icon?: LucideIcon;
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  variant?: 'primary' | 'white';
}) {
  const isPrimary = variant === 'primary' && !disabled;
  const color = disabled ? colors.textMuted : isPrimary ? brand.onBlue : brand.blueDeep;

  return (
    <Pressable
      accessibilityHint={accessibilityHint}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={style}
    >
      {({ pressed }) => (
        <Raised3D
          depth={disabled ? 0 : 4}
          faceStyle={[styles.face, disabled && styles.faceDisabled]}
          pressed={pressed}
          radius={radius.chip}
          variant={isPrimary ? 'primary' : 'white'}
        >
          {Icon && <Icon color={color} size={18} strokeWidth={2.2} />}
          <Text numberOfLines={1} style={[styles.label, { color }]}>
            {label}
          </Text>
        </Raised3D>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  face: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    height: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  faceDisabled: { backgroundColor: colors.track, borderColor: colors.track },
  label: { fontFamily: fontFamily.bold, fontSize: 15 },
});
