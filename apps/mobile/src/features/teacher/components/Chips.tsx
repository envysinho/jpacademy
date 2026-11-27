import { FlaskConical, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fontFamily, radius, status, type StatusColor } from '@/theme';

import type { AcademicStatus, Connection, Modality } from '../ui/portalContract';

import { connectionMeta, modalityMeta, statusMeta } from './statusVisuals';

/** Píldora con icono y texto. `tone` = color de `theme.status`; sin él, neutra. */
export function Tag({
  icon: Icon,
  label,
  size = 'sm',
  style,
  tone,
}: {
  icon?: LucideIcon;
  label: string;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
  tone?: StatusColor;
}) {
  const palette = tone ? status[tone] : undefined;
  const ink = palette?.ink ?? colors.text;
  return (
    <View
      style={[
        styles.tag,
        size === 'md' && styles.tagMd,
        { backgroundColor: palette?.soft ?? colors.track },
        style,
      ]}
    >
      {Icon && <Icon color={ink} size={size === 'md' ? 16 : 13} strokeWidth={2.4} />}
      <Text
        numberOfLines={1}
        style={[styles.tagText, size === 'md' && styles.tagTextMd, { color: ink }]}
      >
        {label}
      </Text>
    </View>
  );
}

/** Estado académico: color + icono + etiqueta (no depende solo del color). */
export function StatusChip({
  short = false,
  size,
  value,
}: {
  /** Etiqueta corta para filas estrechas (la completa queda en accesibilidad). */
  short?: boolean;
  size?: 'sm' | 'md';
  value: AcademicStatus;
}) {
  const meta = statusMeta[value];
  return (
    <Tag icon={meta.icon} label={short ? meta.short : meta.label} size={size} tone={meta.color} />
  );
}

export function ModalityTag({ short = true, value }: { short?: boolean; value: Modality }) {
  const meta = modalityMeta[value];
  return <Tag icon={meta.icon} label={short ? meta.short : meta.label} />;
}

/** Conexión en monocromo (icono + texto opcional). */
export function ConnectionTag({
  showLabel = true,
  value,
}: {
  showLabel?: boolean;
  value: Connection;
}) {
  const meta = connectionMeta[value];
  const color = value === 'ONLINE' ? colors.text : colors.textMuted;
  return (
    <View accessibilityLabel={`Conexión: ${meta.label}`} style={styles.connection}>
      <meta.icon color={color} size={14} strokeWidth={2.4} />
      {showLabel && <Text style={[styles.connectionText, { color }]}>{meta.label}</Text>}
    </View>
  );
}

/** Marca de entorno o dato simulado. */
export function DemoTag({ label = 'Demo' }: { label?: string }) {
  return <Tag icon={FlaskConical} label={label} />;
}

const styles = StyleSheet.create({
  tag: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 5,
    height: 24,
    paddingHorizontal: 9,
  },
  tagMd: { gap: 6, height: 32, paddingHorizontal: 12 },
  tagText: { fontFamily: fontFamily.semibold, fontSize: 12, includeFontPadding: false },
  tagTextMd: { fontSize: 13 },
  connection: { alignItems: 'center', flexDirection: 'row', gap: 4 },
  connectionText: { fontFamily: fontFamily.medium, fontSize: 12 },
});
