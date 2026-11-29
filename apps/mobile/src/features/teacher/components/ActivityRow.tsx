import { StyleSheet, Text, View } from 'react-native';

import { Raised3D } from '@/components/Raised3D';
import { colors, fontFamily, status } from '@/theme';

import type { TimelineEvent } from '../ui/portalContract';
import { relativeTime } from '../ui/time';

import { timelineMeta } from './statusVisuals';

/**
 * Evento académico en una línea de tiempo (mismo icono 3D por tipo que `TimelineList`), con
 * alto fijo para las vistas previas sin scroll. `rail` dibuja la línea hacia el siguiente.
 */
export function ActivityRow({
  event,
  now,
  rail = false,
  studentName,
}: {
  event: TimelineEvent;
  now: string;
  rail?: boolean;
  studentName?: string;
}) {
  const meta = timelineMeta[event.kind];
  const palette = status[meta.color];
  return (
    <View style={styles.row}>
      <View style={styles.railColumn}>
        <Raised3D depth={3} faceStyle={styles.icon} palette={palette} radius={12} variant="soft">
          <meta.icon color={palette.ink} size={16} strokeWidth={2.4} />
        </Raised3D>
        {rail && <View style={styles.line} />}
      </View>
      <View style={styles.body}>
        <Text numberOfLines={1} style={styles.title}>
          {studentName && <Text style={styles.student}>{studentName} · </Text>}
          {event.title}
        </Text>
        <Text numberOfLines={1} style={styles.meta}>
          {meta.label} · {relativeTime(event.at, now)}
          {event.detail ? ` · ${event.detail}` : ''}
        </Text>
      </View>
    </View>
  );
}

/** Alto de una fila (para calcular cuántas caben sin scroll). */
export const ACTIVITY_ROW_HEIGHT = 50;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, height: ACTIVITY_ROW_HEIGHT },
  railColumn: { alignItems: 'center', width: 36 },
  icon: { alignItems: 'center', height: 32, justifyContent: 'center', width: 32 },
  line: { backgroundColor: colors.border, flex: 1, marginTop: 3, width: 2 },
  body: { flex: 1, gap: 1, minWidth: 0, paddingTop: 2 },
  title: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 14 },
  student: { fontFamily: fontFamily.bold },
  meta: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
});
