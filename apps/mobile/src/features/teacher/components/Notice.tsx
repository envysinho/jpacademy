import { Info, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SoftScene } from '@/components/SoftScene';
import { fontFamily, radius, spacing, status, type StatusColor } from '@/theme';

/** Aviso con escena (mismo bloque que «Plazo vencido» / «Por calificar» del alumno). */
export function Notice({
  children,
  icon: Icon = Info,
  tone = 'practicing',
}: {
  children: ReactNode;
  icon?: LucideIcon;
  tone?: StatusColor;
}) {
  const palette = status[tone];
  return (
    <View style={[styles.notice, { backgroundColor: palette.soft }]}>
      <SoftScene base={palette.base} />
      <Icon color={palette.ink} size={18} strokeWidth={2.4} />
      <Text style={[styles.text, { color: palette.ink }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    alignItems: 'flex-start',
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.sm,
    overflow: 'hidden',
    padding: 14,
  },
  text: { flex: 1, fontFamily: fontFamily.medium, fontSize: 13, lineHeight: 19 },
});
