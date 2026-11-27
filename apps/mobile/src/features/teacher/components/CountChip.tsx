import { StyleSheet, Text } from 'react-native';

import { Raised3D } from '@/components/Raised3D';
import { fontFamily, radius } from '@/theme';

type Palette = { base: string; ink: string; soft: string };

/** Contador 3D de cabecera de tarjeta (mismo chip que «#3 de 60» del ranking del alumno). */
export function CountChip({
  label,
  palette,
  value,
}: {
  label?: string;
  palette: Palette;
  value: number | string;
}) {
  return (
    <Raised3D
      depth={3}
      faceStyle={styles.chip}
      palette={palette}
      radius={radius.pill}
      variant="soft"
    >
      <Text style={[styles.value, { color: palette.ink }]}>
        {value}
        {label ? <Text style={styles.label}> {label}</Text> : null}
      </Text>
    </Raised3D>
  );
}

const styles = StyleSheet.create({
  chip: { justifyContent: 'center', minHeight: 32, paddingHorizontal: 12 },
  value: { fontFamily: fontFamily.extrabold, fontSize: 16 },
  label: { fontFamily: fontFamily.medium, fontSize: 12 },
});
