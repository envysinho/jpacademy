import { StyleSheet, Text, View } from 'react-native';

import { colors, fontFamily } from '@/theme';

type Palette = { base: string; ink: string; soft: string };

export type BarDatum = { label: string; value: number; display?: string };

/**
 * Barras 3D (cara + canto, como la distribución de notas original): valor encima, etiqueta
 * debajo y la barra mayor resaltada. `max` fija la escala (p. ej. 20 para notas); sin él, la
 * escala es el mayor valor. Siempre con etiquetas: nada de gráficas decorativas.
 */
export function BarChart3D({
  data,
  height = 150,
  max,
  palette,
}: {
  data: BarDatum[];
  height?: number;
  max?: number;
  palette: Palette;
}) {
  const scale = max ?? Math.max(1, ...data.map((item) => item.value));
  const top = Math.max(...data.map((item) => item.value));
  return (
    <View accessibilityRole="image" style={[styles.chart, { height }]}>
      {data.map((item) => {
        const isTop = item.value === top && top > 0;
        return (
          <View
            key={item.label}
            accessibilityLabel={`${item.label}: ${item.display ?? item.value}`}
            style={styles.column}
          >
            <View style={styles.track}>
              {/* Valor justo encima de su barra. */}
              <Text numberOfLines={1} style={styles.value}>
                {item.display ?? item.value}
              </Text>
              <View
                style={[
                  styles.edge,
                  { backgroundColor: isTop ? palette.ink : colors.trackFill },
                  { height: `${Math.max(6, (item.value / scale) * 82)}%` },
                ]}
              >
                <View
                  style={[styles.face, { backgroundColor: isTop ? palette.base : palette.soft }]}
                />
              </View>
            </View>
            <Text numberOfLines={1} style={[styles.label, isTop && styles.labelTop]}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', gap: 12, justifyContent: 'center' },
  column: { alignItems: 'center', flex: 1, gap: 4, maxWidth: 140, minWidth: 0 },
  value: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 13, textAlign: 'center' },
  // La barra ocupa como máximo el 82 % del alto para dejar sitio al valor encima.
  track: {
    alignSelf: 'stretch',
    flex: 1,
    gap: 4,
    justifyContent: 'flex-end',
    paddingHorizontal: '15%',
  },
  edge: { borderRadius: 10, paddingBottom: 5 },
  face: { borderRadius: 10, flex: 1 },
  label: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12 },
  labelTop: { color: colors.text, fontFamily: fontFamily.semibold },
});
