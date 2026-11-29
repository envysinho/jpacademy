import { LayoutGrid, List } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Raised3D } from '@/components/Raised3D';
import { brand, colors, radius, spacing } from '@/theme';

export type ViewMode = 'grid' | 'list';

const RAISE = 3;

/** Conmutador cuadrícula/lista con el mismo control 3D que «Mis cursos» del alumno. */
export function ViewToggle({
  onChange,
  value,
}: {
  onChange: (mode: ViewMode) => void;
  value: ViewMode;
}) {
  return (
    <View style={styles.toggle}>
      {(
        [
          { icon: LayoutGrid, label: 'Ver en cuadrícula', mode: 'grid' },
          { icon: List, label: 'Ver en lista', mode: 'list' },
        ] as const
      ).map(({ icon: Icon, label, mode }) => {
        const isActive = value === mode;
        return (
          <Pressable
            key={mode}
            accessibilityLabel={label}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            hitSlop={4}
            onPress={() => onChange(mode)}
          >
            {({ pressed }) =>
              isActive ? (
                <Raised3D
                  depth={RAISE}
                  faceStyle={styles.button}
                  pressed={pressed}
                  radius={10}
                  variant="primary"
                >
                  <Icon color={brand.onBlue} size={18} strokeWidth={2.2} />
                </Raised3D>
              ) : (
                <View style={[styles.button, styles.flat]}>
                  <Icon color={colors.text} size={18} strokeWidth={2} />
                </View>
              )
            }
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    backgroundColor: colors.track,
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
  },
  button: { alignItems: 'center', height: 44, justifyContent: 'center', width: 44 },
  flat: { marginBottom: RAISE },
});
