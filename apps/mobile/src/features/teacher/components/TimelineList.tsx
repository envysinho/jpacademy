import { StyleSheet, Text, View } from 'react-native';

import { Raised3D } from '@/components/Raised3D';
import { colors, fontFamily, spacing, status } from '@/theme';

import type { StudentRecord, TimelineEvent } from '../ui/portalContract';
import { relativeTime } from '../ui/time';

import { timelineMeta } from './statusVisuals';

/**
 * Historial académico: icono 3D por tipo (canto del color), título, detalle, tipo y fecha.
 * Solo actividad dentro de la app (no hay navegación externa, cámara ni micrófono).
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
    <View>
      {events.map((event, index) => {
        const meta = timelineMeta[event.kind];
        const palette = status[meta.color];
        const student = students?.find((item) => item.id === event.studentId);
        return (
          <View key={event.id} style={styles.row}>
            <View style={styles.rail}>
              <Raised3D
                depth={3}
                faceStyle={styles.icon}
                palette={palette}
                radius={12}
                variant="soft"
              >
                <meta.icon color={palette.ink} size={16} strokeWidth={2.4} />
              </Raised3D>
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
  row: { flexDirection: 'row', gap: 12, minHeight: 60 },
  rail: { alignItems: 'center', width: 36 },
  icon: { alignItems: 'center', height: 34, justifyContent: 'center', width: 34 },
  line: { backgroundColor: colors.border, flex: 1, marginVertical: 3, width: 2 },
  body: { flex: 1, gap: 2, paddingBottom: spacing.sm, paddingTop: 6 },
  title: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 14, lineHeight: 19 },
  student: { fontFamily: fontFamily.bold },
  meta: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
});
