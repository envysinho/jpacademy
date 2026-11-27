import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Clay3DIcon } from '@/components/Clay3DIcon';
import { Raised3D } from '@/components/Raised3D';
import { brand, colors, fontFamily, radius, shadows, spacing } from '@/theme';

import { duration } from '../ui/time';

const WHITE_CLAY = { base: colors.surface, ink: brand.blueSoft, soft: brand.blueSoft };

/**
 * Atención activa persistente: franja con el degradado de marca (es la única superficie azul
 * del área de trabajo del docente, ESTILO_VISUAL §10). Se muestra en todas las secciones salvo
 * dentro de la propia atención.
 */
export function ActiveAttentionBar({
  minutes,
  onOpen,
  studentName,
  topic,
}: {
  minutes?: number;
  onOpen: () => void;
  studentName: string;
  topic: string;
}) {
  return (
    <LinearGradient
      colors={[brand.blue, brand.blueDeep, brand.blueNight]}
      end={{ x: 1, y: 1 }}
      locations={[0, 0.55, 1]}
      start={{ x: 0, y: 0 }}
      style={styles.bar}
    >
      <Text pointerEvents="none" style={styles.symbol}>
        ∑
      </Text>
      <Clay3DIcon kind="headset" palette={WHITE_CLAY} shadow={false} size={44} />
      <View style={styles.text}>
        <Text style={styles.kicker}>Atención activa</Text>
        <Text numberOfLines={1} style={styles.title}>
          {studentName} · {topic}
        </Text>
      </View>
      {minutes !== undefined && (
        <View style={styles.chip}>
          <Text style={styles.chipText}>{duration(minutes)}</Text>
        </View>
      )}
      <Pressable
        accessibilityLabel="Ir a la atención activa"
        accessibilityRole="button"
        onPress={onOpen}
      >
        {({ pressed }) => (
          <Raised3D
            depth={3}
            faceStyle={styles.button}
            pressed={pressed}
            radius={radius.chip}
            variant="white"
          >
            <Text style={styles.buttonText}>Ir al caso</Text>
            <ArrowRight color={brand.blueDeep} size={16} strokeWidth={2.4} />
          </Raised3D>
        )}
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignItems: 'center',
    borderRadius: radius.card,
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
    paddingVertical: 10,
    ...shadows.card,
  },
  symbol: {
    color: brand.onBlue,
    fontFamily: fontFamily.bold,
    fontSize: 96,
    opacity: 0.06,
    position: 'absolute',
    right: 150,
    top: -28,
  },
  text: { flex: 1, minWidth: 0 },
  kicker: { color: brand.onBlueMuted, fontFamily: fontFamily.medium, fontSize: 12 },
  title: { color: brand.onBlue, fontFamily: fontFamily.bold, fontSize: 15 },
  chip: {
    backgroundColor: brand.onBlueSubtle,
    borderColor: brand.onBlueBorder,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: { color: brand.onBlue, fontFamily: fontFamily.semibold, fontSize: 12 },
  button: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    height: 44,
    paddingHorizontal: 14,
  },
  buttonText: { color: brand.blueDeep, fontFamily: fontFamily.bold, fontSize: 14 },
});
