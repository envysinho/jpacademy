import { StyleSheet, Text, View } from 'react-native';

import { colors, fontFamily, radius, spacing } from '@/theme';

import type { StudentRecord, TimelineEvent } from '../ui/portalContract';
import { relativeTime } from '../ui/time';

import { timelineMeta } from './statusVisuals';

/**
 * Historial académico: icono por tipo, título, detalle, tipo y fecha. Solo actividad dentro
 * de la app (no hay navegación externa, cámara ni micrófono).
 */
export function TimelineList({
  events,
  now,
  students,
}: {
  events: TimelineEvent[];
  now: string;
  /** Si se pasa, muestra el nombre del alumno (vista del aula). */
  students?: StudentRecord[];
}) {
  return (
    <View style={styles.list}>
      {events.map((event, index) => {
        const meta = timelineMeta[event.kind];
        const student = students?.find((item) => item.id === event.studentId);
        return (
          <View key={event.id} style={styles.row}>
            <View style={styles.rail}>
              <View style={styles.icon}>
                <meta.icon color={colors.text} size={15} strokeWidth={2.2} />
              </View>
              {index < events.length - 1 && <View style={styles.line} />}
            </View>
            <View style={styles.body}>
              <Text numberOfLines={2} style={styles.title}>
                {student && <Text style={styles.student}>{student.name} · </Text>}
                {event.title}
              </Text>
              <Text numberOfLines={1} style={styles.meta}>
                {meta.label} · {relativeTime(event.at, now)}
                {event.detail ? ` · ${event.detail}` : ''}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0 },
  row: { flexDirection: 'row', gap: 12, minHeight: 56 },
  rail: { alignItems: 'center', width: 32 },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.track,
    borderRadius: radius.pill,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  line: { backgroundColor: colors.border, flex: 1, marginVertical: 2, width: 2 },
  body: { flex: 1, gap: 2, paddingBottom: spacing.sm, paddingTop: 5 },
  title: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 14, lineHeight: 19 },
  student: { fontFamily: fontFamily.bold },
  meta: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
});
