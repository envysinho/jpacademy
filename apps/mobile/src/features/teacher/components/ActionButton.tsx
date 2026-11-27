import type { LucideIcon } from 'lucide-react-native';
import {
  Children,
  cloneElement,
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Raised3D } from '@/components/Raised3D';
import { brand, colors, fontFamily, radius, spacing } from '@/theme';

type Palette = { base: string; ink: string; soft: string };

/**
 * Botón del portal docente: mismo botón 3D que Tareas del alumno (píldora `Raised3D`).
 * `primary` = acción principal de la zona · `white` = secundaria · `soft` = acción con escena
 * del color recibido. Deshabilitado: cara plana `track`, sin canto.
 */
export function ActionButton({
  accessibilityHint,
  disabled = false,
  icon: Icon,
  iconNode,
  label,
  onPress,
  palette,
  style,
  variant = 'white',
}: {
  accessibilityHint?: string;
  disabled?: boolean;
  icon?: LucideIcon;
  /** Icono propio (p. ej. marca de un tercero) en lugar de `icon`. */
  iconNode?: ReactNode;
  label: string;
  onPress: () => void;
  palette?: Palette;
  style?: StyleProp<ViewStyle>;
  variant?: 'primary' | 'white' | 'soft';
}) {
  const color = disabled
    ? colors.textMuted
    : variant === 'primary'
      ? brand.onBlue
      : variant === 'soft'
        ? (palette?.ink ?? brand.blueDeep)
        : colors.text;

  return (
    <Pressable
      accessibilityHint={accessibilityHint}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={style}
    >
      {({ pressed }) =>
        disabled ? (
          <Raised3D depth={0} faceStyle={[styles.face, styles.faceDisabled]} variant="white">
            {Icon && <Icon color={color} size={18} strokeWidth={2.2} />}
            <Text numberOfLines={1} style={[styles.label, { color }]}>
              {label}
            </Text>
          </Raised3D>
        ) : (
          <Raised3D
            faceStyle={styles.face}
            palette={palette ?? { base: brand.blue, soft: brand.blueSoft }}
            pressed={pressed}
            radius={radius.pill}
            variant={variant}
          >
            {iconNode ?? (Icon && <Icon color={color} size={18} strokeWidth={2.2} />)}
            <Text numberOfLines={1} style={[styles.label, { color }]}>
              {label}
            </Text>
          </Raised3D>
        )
      }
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
    paddingHorizontal: 18,
  },
  faceDisabled: { backgroundColor: colors.track, borderColor: colors.track, marginBottom: 4 },
  label: { flexShrink: 1, fontFamily: fontFamily.bold, fontSize: 15 },
});

/**
 * Fila de acciones del pie de un detalle: en horizontal si caben; apiladas cuando el panel es
 * estrecho (sidebar desplegado), para no truncar etiquetas.
 */
export function ActionRow({
  children,
  minWidth = 400,
}: {
  children: ReactNode;
  minWidth?: number;
}) {
  const [width, setWidth] = useState(0);
  const stacked = width > 0 && width < minWidth;
  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[rowStyles.row, stacked && rowStyles.stacked]}
    >
      {Children.map(children, (child) =>
        isValidElement(child)
          ? cloneElement(child as ReactElement<{ style?: StyleProp<ViewStyle> }>, {
              style: stacked ? rowStyles.stackedItem : rowStyles.item,
            })
          : child,
      )}
    </View>
  );
}

const rowStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  stacked: { flexDirection: 'column', gap: 6 },
  item: { flex: 1 },
  stackedItem: { alignSelf: 'stretch' },
});
