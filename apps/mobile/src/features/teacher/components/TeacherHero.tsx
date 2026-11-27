import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowRight,
  CalendarDays,
  CircleAlert,
  FlaskConical,
  Hand,
  Headset,
} from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Clay3DIcon } from '@/components/Clay3DIcon';
import { Raised3D } from '@/components/Raised3D';
import { brand, categories, colors, fontFamily, radius, shadows, spacing, status } from '@/theme';

/** Arcilla blanca con canto lavanda (mismo tratamiento que la π de «Continúa aprendiendo»). */
const WHITE_CLAY = { base: colors.surface, ink: brand.blueSoft, soft: brand.blueSoft };

/**
 * Tarjeta destacada del Inicio docente (bloque azul único de la vista, como «Continúa
 * aprendiendo» del alumno): saludo, situación del momento, chips de vidrio y acceso directo
 * al caso activo o a las solicitudes pendientes.
 */
export function TeacherHero({
  activeLabel,
  available,
  dateLabel,
  greeting,
  intervention,
  isCompact,
  name,
  onOpen,
  onToggleAvailable,
  pending,
}: {
  /** «Nombre · tema» si hay atención activa. */
  activeLabel?: string;
  available: boolean;
  dateLabel: string;
  greeting: string;
  name: string;
  intervention: number;
  isCompact: boolean;
  onOpen: () => void;
  onToggleAvailable: () => void;
  pending: number;
}) {
  const subtitle = activeLabel
    ? `Atendiendo ahora: ${activeLabel}`
    : pending > 0
      ? `${pending} ${pending === 1 ? 'solicitud espera' : 'solicitudes esperan'} tu atención.`
      : 'No hay solicitudes esperando. Tu aula está en orden.';

  return (
    <LinearGradient
      colors={[brand.blue, brand.blueDeep, brand.blueNight]}
      end={{ x: 1, y: 1 }}
      locations={[0, 0.55, 1]}
      start={{ x: 0, y: 0 }}
      style={styles.card}
    >
      <View pointerEvents="none" style={styles.glow} />
      <View pointerEvents="none" style={[styles.object, isCompact && styles.objectCompact]}>
        <Clay3DIcon kind="headset" palette={WHITE_CLAY} size={isCompact ? 132 : 168} />
      </View>
      <Text pointerEvents="none" style={styles.symbol}>
        ∑
      </Text>

      <View style={styles.top}>
        <View style={styles.eyebrowRow}>
          <View style={styles.eyebrow}>
            <CalendarDays color={brand.onBlueMuted} size={14} strokeWidth={2} />
            <Text style={styles.eyebrowText}>{dateLabel}</Text>
          </View>
          <View style={styles.demo}>
            <FlaskConical color={brand.onBlue} size={12} strokeWidth={2.4} />
            <Text style={styles.demoText}>Entorno demo</Text>
          </View>
        </View>
        <Text style={styles.greeting}>{greeting},</Text>
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          numberOfLines={1}
          style={[styles.title, isCompact && styles.titleCompact]}
        >
          {name}
        </Text>
        <Text numberOfLines={2} style={[styles.subtitle, isCompact && styles.subtitleCompact]}>
          {subtitle}
        </Text>
      </View>

      <View style={styles.bottom}>
        <View style={styles.chips}>
          <View style={styles.chip}>
            <View style={styles.chipIcon}>
              <Hand color={categories.orange.ink} size={17} strokeWidth={2.2} />
            </View>
            <View>
              <Text style={styles.chipLabel}>Pendientes</Text>
              <Text style={styles.chipValue}>{pending}</Text>
            </View>
          </View>
          <View style={styles.chip}>
            <View style={styles.chipIcon}>
              <CircleAlert color={categories.red.ink} size={17} strokeWidth={2.2} />
            </View>
            <View>
              <Text style={styles.chipLabel}>Intervención</Text>
              <Text style={styles.chipValue}>{intervention}</Text>
            </View>
          </View>
          <Pressable
            accessibilityLabel={`Disponibilidad simulada: ${available ? 'disponible' : 'no disponible'}`}
            accessibilityRole="switch"
            accessibilityState={{ checked: available }}
            hitSlop={6}
            onPress={onToggleAvailable}
            style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
          >
            <View style={styles.chipIcon}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: available ? status.learning.base : status.idle.base },
                ]}
              />
            </View>
            <View>
              <Text style={styles.chipLabel}>Estado</Text>
              <Text style={styles.chipValue}>{available ? 'Disponible' : 'No disponible'}</Text>
            </View>
          </Pressable>
        </View>

        <Pressable
          accessibilityLabel={
            activeLabel ? 'Ir a la atención activa' : 'Ver solicitudes pendientes'
          }
          accessibilityRole="button"
          onPress={onOpen}
        >
          {({ pressed }) => (
            <Raised3D depth={5} faceStyle={styles.action} pressed={pressed} variant="white">
              {activeLabel ? (
                <Headset color={brand.blueDeep} size={26} strokeWidth={2.4} />
              ) : (
                <ArrowRight color={brand.blueDeep} size={28} strokeWidth={2.6} />
              )}
            </Raised3D>
          )}
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    flex: 1,
    justifyContent: 'space-between',
    overflow: 'hidden',
    padding: spacing.lg,
    ...shadows.card,
  },
  glow: {
    backgroundColor: brand.onBlueSubtle,
    borderRadius: radius.pill,
    height: 300,
    position: 'absolute',
    right: -40,
    top: -90,
    width: 300,
  },
  object: { position: 'absolute', right: 112, top: 70 },
  objectCompact: { right: 100, top: 84 },
  symbol: {
    bottom: -40,
    color: brand.onBlue,
    fontFamily: fontFamily.bold,
    fontSize: 180,
    left: '40%',
    opacity: 0.06,
    position: 'absolute',
  },
  top: { gap: spacing.xs },
  eyebrowRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  eyebrow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  eyebrowText: { color: brand.onBlueMuted, fontFamily: fontFamily.medium, fontSize: 13 },
  demo: {
    alignItems: 'center',
    backgroundColor: brand.onBlueSubtle,
    borderColor: brand.onBlueBorder,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  demoText: { color: brand.onBlue, fontFamily: fontFamily.semibold, fontSize: 11 },
  title: {
    color: brand.onBlue,
    fontFamily: fontFamily.regular,
    fontSize: 44,
    letterSpacing: -1,
    lineHeight: 52,
    maxWidth: '56%',
  },
  greeting: { color: brand.onBlueMuted, fontFamily: fontFamily.medium, fontSize: 18, marginTop: 6 },
  titleCompact: { fontSize: 36, lineHeight: 44 },
  subtitle: {
    color: brand.onBlueMuted,
    fontFamily: fontFamily.medium,
    fontSize: 15,
    maxWidth: '56%',
  },
  subtitleCompact: { maxWidth: '52%' },
  bottom: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  chips: {
    backgroundColor: brand.onBlueSubtle,
    borderColor: brand.onBlueBorder,
    borderRadius: radius.chip,
    borderWidth: 1,
    flexDirection: 'row',
    flexShrink: 1,
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  chip: { alignItems: 'center', borderRadius: radius.chip, flexDirection: 'row', gap: spacing.sm },
  chipPressed: { opacity: 0.75 },
  chipIcon: {
    alignItems: 'center',
    backgroundColor: brand.onBlue,
    borderRadius: radius.pill,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  dot: { borderRadius: radius.pill, height: 12, width: 12 },
  chipLabel: { color: brand.onBlueMuted, fontFamily: fontFamily.regular, fontSize: 11 },
  chipValue: { color: brand.onBlue, fontFamily: fontFamily.semibold, fontSize: 13 },
  action: { alignItems: 'center', height: 64, justifyContent: 'center', width: 64 },
});
