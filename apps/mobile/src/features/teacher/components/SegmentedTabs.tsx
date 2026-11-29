import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Raised3D } from '@/components/Raised3D';
import { brand, colors, fontFamily, radius, spacing } from '@/theme';

const RAISE = 3;

/**
 * Pestañas del portal docente con el mismo control 3D que Mis cursos: barra sobre
 * `colors.track`, la activa es un botón `Raised3D primary` (texto blanco) y las demás planas.
 */
export function SegmentedTabs<K extends string>({
  accessibilityLabel,
  fill = false,
  onChange,
  options,
  value,
}: {
  accessibilityLabel: string;
  /** Reparte el ancho entre las opciones (sin scroll horizontal). */
  fill?: boolean;
  onChange: (key: K) => void;
  options: { count?: number | string; key: K; label: string }[];
  value: K;
}) {
  const [width, setWidth] = useState(0);
  // Con `fill` y poco ancho por opción, se ocultan los contadores para no truncar etiquetas.
  const hideCounts = fill && width > 0 && width / options.length < 128;
  const bar = (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="tablist"
      onLayout={fill ? (event) => setWidth(event.nativeEvent.layout.width) : undefined}
      style={[styles.bar, fill && styles.barFill]}
    >
      {options.map((option) => {
        const isActive = option.key === value;
        const content = (
          <>
            <Text numberOfLines={1} style={[styles.label, isActive && styles.labelActive]}>
              {option.label}
            </Text>
            {option.count !== undefined && !hideCounts && (
              <View style={[styles.count, isActive && styles.countActive]}>
                <Text style={[styles.countText, isActive && styles.countTextActive]}>
                  {option.count}
                </Text>
              </View>
            )}
          </>
        );
        return (
          <Pressable
            key={option.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onChange(option.key)}
            style={fill && styles.optionFill}
          >
            {({ pressed }) =>
              isActive ? (
                <Raised3D
                  depth={RAISE}
                  faceStyle={styles.option}
                  pressed={pressed}
                  radius={radius.chip}
                  variant="primary"
                >
                  {content}
                </Raised3D>
              ) : (
                <View style={[styles.option, styles.flatRaise, pressed && styles.optionPressed]}>
                  {content}
                </View>
              )
            }
          </Pressable>
        );
      })}
    </View>
  );

  if (fill) return bar;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
      {bar}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  bar: {
    alignSelf: 'flex-start',
    backgroundColor: colors.track,
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
  },
  barFill: { alignSelf: 'stretch' },
  optionFill: { flex: 1 },
  option: {
    alignItems: 'center',
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: 6,
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  flatRaise: { marginBottom: RAISE },
  optionPressed: { backgroundColor: colors.border },
  label: { color: colors.text, flexShrink: 1, fontFamily: fontFamily.medium, fontSize: 14 },
  labelActive: { color: brand.onBlue, fontFamily: fontFamily.bold },
  count: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    justifyContent: 'center',
    minWidth: 22,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  countActive: { backgroundColor: brand.onBlueSubtle },
  countText: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 12 },
  countTextActive: { color: brand.onBlue },
});
