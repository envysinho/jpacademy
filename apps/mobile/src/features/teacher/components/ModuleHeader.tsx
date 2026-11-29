import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Clay3DIcon, type Clay3DKind, type ClayPalette } from '@/components/Clay3DIcon';
import { Raised3D } from '@/components/Raised3D';
import { SoftScene } from '@/components/SoftScene';
import { brand, colors, fontFamily, shadows, spacing } from '@/theme';

/**
 * Cabecera compacta de dos tarjetas de los módulos de trabajo del portal docente (revisión 3:
 * Atenciones y Evaluaciones). Sustituye a las cuatro tarjetas-filtro iguales.
 *
 * Radio local de 18 dp (entre el de las tarjetas generales, 20, y el de los registros, 16) para
 * que las tarjetas horizontales bajas no parezcan píldoras. No cambia el tema.
 */
export const HEADER_RADIUS = 18;

/** Arcilla blanca con canto lavanda (mismo tratamiento que el headset del Inicio). */
const WHITE_CLAY = { base: colors.surface, ink: brand.blueSoft, soft: brand.blueSoft };

/** Fila de la cabecera: la tarjeta dominante ocupa ~60 % y la secundaria ~40 %. */
export function HeaderRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

/**
 * Tarjeta dominante azul (tratamiento de la tarjeta destacada del Inicio, sin repetir la
 * bienvenida): estado en una píldora de vidrio, cifra o frase principal, acción y headset 3D.
 */
export function HeroStatusCard({
  action,
  detail,
  dotColor,
  statusLabel,
  title,
}: {
  action: { accessibilityHint?: string; label: string; onPress: () => void };
  /** Texto breve junto a la acción. */
  detail?: string;
  dotColor: string;
  statusLabel: string;
  title: string;
}) {
  return (
    <LinearGradient
      colors={[brand.blue, brand.blueDeep, brand.blueNight]}
      end={{ x: 1, y: 1 }}
      locations={[0, 0.6, 1]}
      start={{ x: 0, y: 0 }}
      style={[styles.card, styles.dominant]}
    >
      <View pointerEvents="none" style={styles.glow} />
      <Text pointerEvents="none" style={styles.symbol}>
        ∑
      </Text>
      <View pointerEvents="none" style={styles.heroObject}>
        <Clay3DIcon kind="headset" palette={WHITE_CLAY} size={104} />
      </View>

      <View style={styles.heroBody}>
        <View accessibilityLabel={`Estado: ${statusLabel}`} style={styles.pill}>
          <View style={[styles.dot, { backgroundColor: dotColor }]} />
          <Text numberOfLines={1} style={styles.pillText}>
            {statusLabel}
          </Text>
        </View>
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          numberOfLines={1}
          style={styles.heroTitle}
        >
          {title}
        </Text>
        <View style={styles.heroFooter}>
          <Pressable
            accessibilityHint={action.accessibilityHint}
            accessibilityLabel={action.label}
            accessibilityRole="button"
            onPress={action.onPress}
          >
            {({ pressed }) => (
              <Raised3D depth={4} faceStyle={styles.heroAction} pressed={pressed} variant="white">
                <Text numberOfLines={1} style={styles.heroActionText}>
                  {action.label}
                </Text>
                <ArrowRight color={brand.blueDeep} size={18} strokeWidth={2.6} />
              </Raised3D>
            )}
          </Pressable>
          {detail ? (
            <Text numberOfLines={1} style={styles.heroDetail}>
              {detail}
            </Text>
          ) : null}
        </View>
      </View>
    </LinearGradient>
  );
}

/**
 * Tarjeta con escena 3D (fondo `soft`, luz y colinas como las portadas de Cursos) y el modelo
 * 3D original a la derecha. Contenido libre a la izquierda.
 */
export function SceneCard({
  children,
  dominant = false,
  iconSize = 76,
  kind,
  palette,
  style,
}: {
  children: ReactNode;
  /** Ocupa la parte ancha de la cabecera (~60 %). */
  dominant?: boolean;
  iconSize?: number;
  kind: Clay3DKind;
  palette: ClayPalette;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        styles.card,
        dominant ? styles.dominant : styles.secondary,
        { backgroundColor: palette.soft },
        style,
      ]}
    >
      <SoftScene base={palette.base} />
      <View style={styles.sceneBody}>{children}</View>
      <View pointerEvents="none" style={styles.sceneIcon}>
        <Clay3DIcon kind={kind} palette={palette} size={iconSize} />
      </View>
    </View>
  );
}

/** Rótulo de la tarjeta (p. ej. «Próxima asesoría»). */
export function CardLabel({ children }: { children: string }) {
  return (
    <Text numberOfLines={1} style={styles.label}>
      {children}
    </Text>
  );
}

/** Cifra o frase principal de la tarjeta, con unidad opcional en tono suave. */
export function CardValue({ unit, value }: { unit?: string; value: string }) {
  return (
    <Text numberOfLines={1} style={styles.value}>
      {value}
      {unit ? <Text style={styles.unit}> {unit}</Text> : null}
    </Text>
  );
}

/** Enlace de acción de la tarjeta («Ver agenda ›»), con área táctil ampliada. */
export function CardLink({
  accessibilityHint,
  color = brand.blueDeep,
  label,
  onPress,
}: {
  accessibilityHint?: string;
  color?: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityHint={accessibilityHint}
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={{ bottom: 10, left: 8, right: 8, top: 10 }}
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Text style={[styles.linkText, { color }]}>{label}</Text>
      <ChevronRight color={color} size={16} strokeWidth={2.6} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  card: {
    borderRadius: HEADER_RADIUS,
    minHeight: 116,
    overflow: 'hidden',
    ...shadows.card,
  },
  dominant: { flex: 3 },
  secondary: { flex: 2 },
  glow: {
    backgroundColor: brand.onBlueSubtle,
    borderRadius: 999,
    height: 240,
    position: 'absolute',
    right: -50,
    top: -110,
    width: 240,
  },
  symbol: {
    bottom: -46,
    color: brand.onBlue,
    fontFamily: fontFamily.bold,
    fontSize: 150,
    left: '46%',
    opacity: 0.06,
    position: 'absolute',
  },
  heroObject: { bottom: -6, position: 'absolute', right: 14 },
  // `flexGrow` (no `flex: 1`): el contenido aporta su alto y la tarjeta nunca lo recorta.
  heroBody: {
    flexGrow: 1,
    gap: 8,
    justifyContent: 'space-between',
    paddingLeft: 18,
    paddingRight: 128,
    paddingVertical: 12,
  },
  pill: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: brand.onBlueSubtle,
    borderColor: brand.onBlueBorder,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  dot: { borderRadius: 999, height: 9, width: 9 },
  pillText: { color: brand.onBlue, fontFamily: fontFamily.semibold, fontSize: 12 },
  heroTitle: {
    color: brand.onBlue,
    fontFamily: fontFamily.bold,
    fontSize: 22,
    letterSpacing: -0.4,
  },
  heroFooter: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  heroAction: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
  },
  heroActionText: { color: brand.blueDeep, fontFamily: fontFamily.bold, fontSize: 14 },
  heroDetail: {
    color: brand.onBlueMuted,
    flexShrink: 1,
    fontFamily: fontFamily.medium,
    fontSize: 13,
  },
  sceneBody: {
    flexGrow: 1,
    gap: 4,
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 96,
    paddingVertical: 12,
  },
  sceneIcon: { bottom: 6, position: 'absolute', right: 12 },
  label: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
  value: {
    color: colors.text,
    fontFamily: fontFamily.extrabold,
    fontSize: 24,
    letterSpacing: -0.6,
  },
  unit: {
    color: colors.textMuted,
    fontFamily: fontFamily.semibold,
    fontSize: 15,
    letterSpacing: 0,
  },
  link: { alignItems: 'center', alignSelf: 'flex-start', flexDirection: 'row', gap: 2 },
  linkText: { fontFamily: fontFamily.bold, fontSize: 13.5 },
  pressed: { opacity: 0.7 },
});
