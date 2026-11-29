/**
 * Piezas del panel de administrador. Se construyen con los mismos componentes 3D del alumno y
 * del docente (`Raised3D`, `SoftScene`, `Clay3DIcon`, `Tag`, `RecordCard`…); aquí solo vive lo
 * que no existía: presencia del docente, selector de filtros, contenedor de listado y sellos
 * de tiempo real / histórico.
 */
import {
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  Headset,
  History,
  Pause,
  Radio,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { Clay3DIcon, type Clay3DKind, type ClayPalette } from '@/components/Clay3DIcon';
import { ProgressRing } from '@/components/ProgressRing';
import { Raised3D } from '@/components/Raised3D';
import { SoftScene } from '@/components/SoftScene';
import { Tag } from '@/features/teacher/components/Chips';
import { formatGrade } from '@/features/teacher/ui/selectors';
import { clock } from '@/features/teacher/ui/time';
import {
  brand,
  categories,
  colors,
  fontFamily,
  radius,
  spacing,
  status,
  type StatusColor,
} from '@/theme';

import type { TeacherPresence } from '../data/adminContract';
import { PASSING_GRADE } from '../ui/selectors';

export const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };

/** Presencia del docente: color + icono + etiqueta (no depende solo del color). */
export const presenceMeta: Record<
  TeacherPresence,
  { color: StatusColor; icon: LucideIcon; label: string; short: string }
> = {
  ATTENDING: { color: 'attention', icon: Headset, label: 'Atendiendo', short: 'Atendiendo' },
  AVAILABLE: { color: 'learning', icon: Circle, label: 'Disponible', short: 'Disponible' },
  IDLE: { color: 'waiting', icon: Pause, label: 'Inactivo', short: 'Inactivo' },
  OFFLINE: { color: 'idle', icon: WifiOff, label: 'Desconectado', short: 'Sin conexión' },
};

export const PRESENCE_ORDER: TeacherPresence[] = ['AVAILABLE', 'ATTENDING', 'IDLE', 'OFFLINE'];

export function PresenceTag({ short = false, value }: { short?: boolean; value: TeacherPresence }) {
  const meta = presenceMeta[value];
  return <Tag icon={meta.icon} label={short ? meta.short : meta.label} tone={meta.color} />;
}

/** Miniatura 3D del docente (mismo tratamiento que `StudentThumb`). */
export function TeacherThumb({
  presence,
  size = 56,
}: {
  presence?: TeacherPresence;
  size?: number;
}) {
  const palette = presence ? status[presenceMeta[presence].color] : BRAND;
  return (
    <View
      style={[
        styles.thumb,
        {
          backgroundColor: palette.soft,
          borderRadius: size > 48 ? radius.chip : 12,
          height: size,
          width: size,
        },
      ]}
    >
      <SoftScene base={palette.base} />
      <Clay3DIcon kind="teacher" palette={palette} size={Math.round(size * 0.84)} />
    </View>
  );
}

/** Nota /20 en anillo (verde si alcanza el umbral provisional). */
export function GradeRing({ size = 44, value }: { size?: number; value?: number }) {
  const passed = value !== undefined && value >= PASSING_GRADE;
  return (
    <ProgressRing
      color={passed ? categories.green.base : categories.red.base}
      size={size}
      strokeWidth={size > 50 ? 7 : 5}
      trackColor={colors.track}
      value={((value ?? 0) / 20) * 100}
    >
      <Text style={[styles.ringValue, size > 50 && styles.ringValueLarge]}>
        {value === undefined ? '—' : formatGrade(Math.round(value * 10) / 10)}
      </Text>
    </ProgressRing>
  );
}

/** Opción de un selector de filtro. */
export type FilterOption<K extends string> = { count?: number; key: K; label: string };

/**
 * Selector de filtro compacto: botón 3D blanco «Etiqueta: valor ▾» que abre una hoja con las
 * opciones (Docente, Modalidad, Conexión…). Ahorra la fila de pestañas cuando hay muchas
 * opciones y mantiene el lenguaje visual del resto del portal.
 */
export function FilterMenu<K extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (key: K) => void;
  options: FilterOption<K>[];
  value: K;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.key === value) ?? options[0];
  const isDefault = value === options[0]?.key;
  return (
    <>
      <Pressable
        accessibilityHint="Abre las opciones del filtro"
        accessibilityLabel={`${label}: ${selected?.label ?? ''}`}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
      >
        {({ pressed }) => (
          <Raised3D
            depth={3}
            faceStyle={styles.menuFace}
            palette={BRAND}
            pressed={pressed}
            radius={radius.chip}
            variant={isDefault ? 'white' : 'soft'}
          >
            <Text numberOfLines={1} style={styles.menuLabel}>
              {label}:
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.menuValue, !isDefault && { color: brand.blueDeep }]}
            >
              {selected?.label}
            </Text>
            <ChevronDown color={colors.text} size={16} strokeWidth={2.4} />
          </Raised3D>
        )}
      </Pressable>
      <Modal animationType="fade" onRequestClose={() => setOpen(false)} transparent visible={open}>
        <View style={styles.backdrop}>
          <Pressable
            accessibilityLabel="Cerrar"
            onPress={() => setOpen(false)}
            style={styles.scrim}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <Pressable
                accessibilityLabel="Cerrar"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setOpen(false)}
                style={styles.close}
              >
                <X color={colors.text} size={20} strokeWidth={2.4} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.options} style={styles.optionsScroll}>
              {options.map((option) => {
                const active = option.key === value;
                return (
                  <Pressable
                    key={option.key}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      onChange(option.key);
                      setOpen(false);
                    }}
                  >
                    {({ pressed }) => (
                      <Raised3D
                        depth={3}
                        faceStyle={styles.option}
                        pressed={pressed}
                        radius={radius.chip}
                        variant={active ? 'primary' : 'white'}
                      >
                        <Text
                          numberOfLines={1}
                          style={[styles.optionText, active && styles.optionTextActive]}
                        >
                          {option.label}
                        </Text>
                        {option.count !== undefined && (
                          <Text style={[styles.optionCount, active && styles.optionTextActive]}>
                            {option.count}
                          </Text>
                        )}
                        {active && <Check color={brand.onBlue} size={18} strokeWidth={2.6} />}
                      </Raised3D>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

/**
 * Contenedor de un listado: título, nota a la derecha y un único listado debajo. No se estira:
 * con pocos registros mide su contenido; con muchos, el listado es la única superficie de scroll.
 */
export function ListShell({
  children,
  right,
  subtitle,
  title,
  toolbar,
}: {
  children: ReactNode;
  right?: ReactNode;
  subtitle?: string;
  title?: string;
  toolbar?: ReactNode;
}) {
  return (
    <Card style={styles.shell}>
      {toolbar}
      {title ? (
        <View style={styles.shellHeader}>
          <Text numberOfLines={1} style={styles.shellTitle}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.shellSubtitle}>{subtitle}</Text> : null}
          <View style={styles.flex} />
          {right}
        </View>
      ) : null}
      {children}
    </Card>
  );
}

/** Fila 3D blanca (como las filas del expediente docente). */
export function Row3D({
  left,
  onPress,
  right,
  subtitle,
  title,
}: {
  left?: ReactNode;
  onPress?: () => void;
  right?: ReactNode;
  subtitle?: string;
  title: string;
}) {
  return (
    <Pressable
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
    >
      {({ pressed }) => (
        <Raised3D
          depth={3}
          faceStyle={styles.row}
          pressed={pressed}
          radius={radius.chip}
          variant="white"
        >
          {left}
          <View style={styles.rowBody}>
            <Text numberOfLines={1} style={styles.rowTitle}>
              {title}
            </Text>
            {subtitle ? (
              <Text numberOfLines={1} style={styles.muted}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {right}
        </Raised3D>
      )}
    </Pressable>
  );
}

/**
 * Sello de frescura (especificación §4.4): distingue el dato en tiempo real del histórico y
 * dice cuándo se actualizó.
 */
export function FreshnessTag({ kind, now }: { kind: 'live' | 'history'; now: string }) {
  return kind === 'live' ? (
    <Tag icon={Radio} label={`En vivo · actualizado ${clock(now)}`} tone="learning" />
  ) : (
    <Tag icon={History} label="Histórico" />
  );
}

/** Cifra pequeña con punto de color (desgloses dentro de tarjetas). */
export function Figure({
  color,
  label,
  onPress,
  value,
}: {
  color: string;
  label: string;
  onPress?: () => void;
  value: number | string;
}) {
  return (
    <Pressable
      accessibilityLabel={`${value} ${label}`}
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.figure, pressed && styles.pressed]}
    >
      <View style={[styles.figureDot, { backgroundColor: color }]} />
      <Text style={styles.figureValue}>{value}</Text>
      <Text numberOfLines={1} style={styles.figureLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Indicador compacto y navegable (Inicio): escena `soft` con cifra a la izquierda y objeto 3D
 * pequeño a la derecha. Versión estrecha de `SceneStatTile` para seis indicadores en una fila.
 */
export function KpiTile({
  caption,
  kind,
  label,
  onPress,
  palette,
  value,
}: {
  caption: string;
  kind: Clay3DKind;
  label: string;
  onPress: () => void;
  palette: ClayPalette;
  value: number | string;
}) {
  return (
    <Pressable
      accessibilityHint="Abre el módulo con este filtro"
      accessibilityLabel={`${label}: ${value}, ${caption}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.kpi,
        { backgroundColor: palette.soft },
        pressed && styles.kpiPressed,
      ]}
    >
      <SoftScene base={palette.base} />
      <View pointerEvents="none" style={styles.kpiIcon}>
        <Clay3DIcon kind={kind} palette={palette} size={46} />
      </View>
      <Text numberOfLines={1} style={styles.kpiLabel}>
        {label}
      </Text>
      <Text numberOfLines={1} style={styles.kpiValue}>
        {value}
      </Text>
      <View style={styles.kpiCaptionRow}>
        <Text numberOfLines={1} style={[styles.kpiCaption, { color: palette.ink }]}>
          {caption}
        </Text>
        <ChevronRight color={palette.ink} size={13} strokeWidth={2.6} />
      </View>
    </Pressable>
  );
}

/** Nota al pie de una vista (alcance, definiciones provisionales). */
export function Footnote({ children }: { children: ReactNode }) {
  return <Text style={styles.footnote}>{children}</Text>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  thumb: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ringValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 12.5 },
  ringValueLarge: { fontSize: 20 },
  menuFace: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    height: 44,
    maxWidth: 280,
    paddingHorizontal: 14,
  },
  menuLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 13 },
  menuValue: { color: colors.text, flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 14 },
  backdrop: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: spacing.lg },
  scrim: {
    backgroundColor: brand.blueNight,
    bottom: 0,
    left: 0,
    opacity: 0.4,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    gap: 12,
    maxHeight: '86%',
    maxWidth: 440,
    padding: spacing.lg,
    width: '100%',
  },
  sheetHeader: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  sheetTitle: { color: colors.text, flex: 1, fontFamily: fontFamily.bold, fontSize: 18 },
  close: { alignItems: 'center', height: 44, justifyContent: 'center', width: 44 },
  optionsScroll: { flexGrow: 0 },
  options: { gap: 6 },
  option: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    height: 48,
    paddingHorizontal: 16,
  },
  optionText: { color: colors.text, flex: 1, fontFamily: fontFamily.semibold, fontSize: 14 },
  optionTextActive: { color: brand.onBlue },
  optionCount: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 13 },
  shell: { flexShrink: 1, gap: 12, padding: spacing.md },
  shellHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  shellTitle: { color: colors.text, flexShrink: 1, fontFamily: fontFamily.bold, fontSize: 16 },
  shellSubtitle: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rowBody: { flex: 1, gap: 3, minWidth: 0 },
  rowTitle: { color: colors.text, flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 14 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  figure: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  figureDot: { borderRadius: 999, height: 10, width: 10 },
  figureValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 15 },
  figureLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 13 },
  pressed: { opacity: 0.7 },
  kpi: {
    borderRadius: 16,
    flex: 1,
    gap: 1,
    minHeight: 88,
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: brand.blueNight,
    shadowOffset: { height: 6, width: 0 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  kpiPressed: { opacity: 0.85 },
  kpiIcon: { bottom: 4, position: 'absolute', right: 6 },
  kpiLabel: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13, paddingRight: 28 },
  kpiValue: {
    color: colors.text,
    fontFamily: fontFamily.extrabold,
    fontSize: 28,
    letterSpacing: -0.8,
    lineHeight: 34,
  },
  kpiCaptionRow: { alignItems: 'center', flexDirection: 'row', gap: 2, paddingRight: 40 },
  kpiCaption: { flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 11.5 },
  footnote: {
    color: colors.textMuted,
    fontFamily: fontFamily.regular,
    fontSize: 11.5,
    lineHeight: 17,
  },
});
