import { StyleSheet, View } from 'react-native';

import { Clay3DIcon } from '@/components/Clay3DIcon';
import { SoftScene } from '@/components/SoftScene';
import { brand, radius, status, type StatusColor } from '@/theme';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };

/**
 * Miniatura 3D del alumno (mismo lenguaje que las portadas de curso de las filas de Tareas):
 * fondo `soft` con escena y figura de arcilla en el color de su estado académico.
 */
export function StudentThumb({ size = 56, tone }: { size?: number; tone?: StatusColor }) {
  const palette = tone ? status[tone] : BRAND;
  return (
    <View
      style={[
        styles.tile,
        {
          backgroundColor: palette.soft,
          borderRadius: size > 48 ? radius.chip : 12,
          height: size,
          width: size,
        },
      ]}
    >
      <SoftScene base={palette.base} />
      <Clay3DIcon kind="student" palette={palette} size={Math.round(size * 0.82)} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
