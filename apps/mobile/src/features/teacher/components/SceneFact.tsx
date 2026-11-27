import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SoftScene } from '@/components/SoftScene';
import { colors, fontFamily, radius } from '@/theme';

type Palette = { base: string; ink: string; soft: string };

/** Dato breve con escena (bloque `soft` + escena, como los resúmenes del alumno). */
export function SceneFact({
  children,
  label,
  palette,
  value,
}: {
  children?: ReactNode;
  label: string;
  palette: Palette;
  value: string;
}) {
  return (
    <View style={[styles.fact, { backgroundColor: palette.soft }]}>
      <SoftScene base={palette.base} />
      <Text numberOfLines={1} style={styles.label}>
        {label}
      </Text>
      <Text numberOfLines={1} style={[styles.value, { color: palette.ink }]}>
        {value}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fact: {
    borderRadius: radius.chip,
    flex: 1,
    gap: 2,
    minWidth: 0,
    overflow: 'hidden',
    padding: 10,
  },
  label: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 12 },
  value: { fontFamily: fontFamily.extrabold, fontSize: 16 },
});
