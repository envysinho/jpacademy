import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { brand, colors, fontFamily, radius, spacing } from '@/theme';

/**
 * Pestañas de filtro agrupadas (mismo patrón que Mis cursos, ESTILO_VISUAL §6.1): barra sobre
 * `colors.track`, opciones de 44–48 dp, activa blanca con texto `blueDeep` y contador `blueSoft`.
 */
export function SegmentedTabs<K extends string>({
  accessibilityLabel,
  onChange,
  options,
  value,
}: {
  accessibilityLabel: string;
  onChange: (key: K) => void;
  options: { count?: number; key: K; label: string }[];
  value: K;
}) {
  return (
    <ScrollView
      horizontal
      contentContainerStyle={styles.scroll}
      showsHorizontalScrollIndicator={false}
      style={styles.flexNone}
    >
      <View accessibilityLabel={accessibilityLabel} accessibilityRole="tablist" style={styles.bar}>
        {options.map((option) => {
          const isActive = option.key === value;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              onPress={() => onChange(option.key)}
              style={[styles.option, isActive && styles.optionActive]}
            >
              <Text style={[styles.label, isActive && styles.labelActive]}>{option.label}</Text>
              {option.count !== undefined && (
                <View style={[styles.count, isActive && styles.countActive]}>
                  <Text style={[styles.countText, isActive && styles.labelActive]}>
                    {option.count}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flexNone: { flexGrow: 0 },
  scroll: { flexGrow: 0 },
  bar: {
    backgroundColor: colors.track,
    borderRadius: radius.chip + 2,
    flexDirection: 'row',
    gap: 2,
    padding: 3,
  },
  option: {
    alignItems: 'center',
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: 6,
    height: 44,
    paddingHorizontal: spacing.md,
  },
  optionActive: { backgroundColor: colors.surface },
  label: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 14 },
  labelActive: { color: brand.blueDeep, fontFamily: fontFamily.semibold },
  count: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  countActive: { backgroundColor: brand.blueSoft },
  countText: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 12 },
});
