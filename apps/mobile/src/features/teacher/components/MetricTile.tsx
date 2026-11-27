import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  brand,
  colors,
  fontFamily,
  radius,
  shadows,
  spacing,
  status,
  type StatusColor,
} from '@/theme';

/**
 * Indicador compacto del portal docente: tarjeta blanca (sin escena 3D), icono en cuadro
 * suave, cifra 28 y pie con unidad o alcance. Con `selected` funciona como selector (borde
 * de 2 dp y barra inferior, como `SceneStatTile`; no depende solo del color).
 */
export function MetricTile({
  caption,
  icon: Icon,
  label,
  onPress,
  selected,
  tone,
  value,
}: {
  caption: string;
  icon: LucideIcon;
  label: string;
  onPress?: () => void;
  /** `undefined` = no es seleccionable. */
  selected?: boolean;
  tone?: StatusColor;
  value: number | string;
}) {
  const palette = tone
    ? status[tone]
    : { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };
  const isSelectable = selected !== undefined;

  return (
    <Pressable
      accessibilityLabel={`${label}: ${value}. ${caption}`}
      accessibilityRole={isSelectable ? 'tab' : onPress ? 'button' : 'summary'}
      accessibilityState={isSelectable ? { selected } : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        isSelectable && styles.selectable,
        selected && { borderColor: palette.ink },
        pressed && styles.pressed,
      ]}
    >
      {selected && <View style={[styles.selectedBar, { backgroundColor: palette.ink }]} />}
      <View style={[styles.icon, { backgroundColor: palette.soft }]}>
        <Icon color={palette.ink} size={20} strokeWidth={2.2} />
      </View>
      <View style={styles.text}>
        {/* Sin truncar (ESTILO_VISUAL §6.1): con el sidebar desplegado pasa a dos líneas. */}
        <Text numberOfLines={2} style={styles.label}>
          {label}
        </Text>
        <Text numberOfLines={1} style={styles.value}>
          {value}
        </Text>
        <View style={styles.captionRow}>
          <Text numberOfLines={2} style={styles.caption}>
            {caption}
          </Text>
          {onPress && !isSelectable && (
            <ChevronRight color={colors.textMuted} size={14} strokeWidth={2.4} />
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    flex: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 96,
    overflow: 'hidden',
    padding: spacing.md,
    ...shadows.card,
  },
  selectable: { borderColor: 'transparent', borderWidth: 2 },
  selectedBar: { bottom: 0, height: 4, left: 0, position: 'absolute', right: 0 },
  pressed: { opacity: 0.85 },
  icon: {
    alignItems: 'center',
    borderRadius: radius.chip,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  text: { flex: 1, gap: 1, minWidth: 0 },
  label: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 13 },
  value: {
    color: colors.text,
    fontFamily: fontFamily.extrabold,
    fontSize: 28,
    letterSpacing: -0.8,
    lineHeight: 34,
  },
  captionRow: { alignItems: 'center', flexDirection: 'row', gap: 2 },
  caption: { color: colors.textMuted, flexShrink: 1, fontFamily: fontFamily.medium, fontSize: 12 },
});
