import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Raised3D } from '@/components/Raised3D';
import { colors, fontFamily, spacing } from '@/theme';

type Palette = { base: string; ink: string; soft: string };

/**
 * Radio local de los registros del portal docente (revisión 2): algo menor que las tarjetas
 * generales (20) para que las filas rectangulares no parezcan píldoras. No cambia el tema.
 */
export const RECORD_RADIUS = 16;

/**
 * Registro horizontal rectangular: asset 3D a la izquierda, información principal en el centro
 * y estado/nota/acción a la derecha. Cara blanca con canto (`Raised3D white`); con `highlight`,
 * cara `soft` con escena (p. ej. casos que requieren intervención).
 */
export function RecordCard({
  accessibilityLabel,
  asset,
  highlight,
  leading,
  meta,
  minHeight = 84,
  onPress,
  right,
  style,
  subtitle,
  title,
  titleLines = 1,
}: {
  accessibilityLabel?: string;
  asset: ReactNode;
  highlight?: Palette;
  /** Elemento antes del asset (p. ej. posición en la cola). */
  leading?: ReactNode;
  meta?: ReactNode;
  minHeight?: number;
  onPress?: () => void;
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
  subtitle?: string;
  title: string;
  titleLines?: number;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={style}
    >
      {({ pressed }) => (
        <Raised3D
          depth={3}
          faceStyle={[styles.face, { minHeight }]}
          palette={highlight}
          pressed={pressed}
          radius={RECORD_RADIUS}
          variant={highlight ? 'soft' : 'white'}
        >
          {leading}
          {asset}
          <View style={styles.body}>
            <Text numberOfLines={titleLines} style={styles.title}>
              {title}
            </Text>
            {subtitle ? (
              <Text numberOfLines={1} style={styles.subtitle}>
                {subtitle}
              </Text>
            ) : null}
            {meta}
          </View>
          {right}
          {onPress && <ChevronRight color={colors.textMuted} size={18} strokeWidth={2.2} />}
        </Raised3D>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  face: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  body: { flex: 1, gap: 3, minWidth: 0 },
  title: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 15 },
  subtitle: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12.5 },
});

/** Separación vertical estándar entre registros. */
export const RECORD_GAP = spacing.sm + 2;
