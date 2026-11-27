import { Armchair, Presentation } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Raised3D } from '@/components/Raised3D';
import { brand, colors, fontFamily, radius, shadows, spacing, status } from '@/theme';

import type { Classroom, StudentRecord } from '../ui/portalContract';

import { connectionMeta, statusMeta } from './statusVisuals';

/** Posición individual: alumno (estado + conexión + nombre) o asiento libre. */
function Seat({
  deskLabel,
  onSelect,
  selected,
  side,
  student,
}: {
  deskLabel: string;
  onSelect: (studentId: string) => void;
  selected: boolean;
  side: 'izquierda' | 'derecha';
  student?: StudentRecord;
}) {
  if (!student) {
    return (
      <View
        accessibilityLabel={`${deskLabel}, ${side}: libre`}
        style={[styles.seat, styles.seatEmpty]}
      >
        <Armchair color={colors.trackFill} size={20} strokeWidth={2} />
        <Text style={styles.emptyText}>Libre</Text>
      </View>
    );
  }

  const meta = statusMeta[student.status];
  const palette = status[meta.color];
  const connection = connectionMeta[student.connection];
  const isOffline = student.connection !== 'ONLINE';

  return (
    <Pressable
      accessibilityLabel={`${student.name}, ${meta.label}, ${connection.label}, ${deskLabel} ${side}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => onSelect(student.id)}
      style={({ pressed }) => [
        styles.seat,
        { backgroundColor: palette.soft },
        selected && styles.seatSelected,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.connection}>
        <connection.icon
          color={isOffline ? colors.textMuted : colors.text}
          size={12}
          strokeWidth={2.4}
        />
      </View>
      <View style={[styles.avatar, { borderColor: palette.base }]}>
        <Text style={[styles.initials, { color: palette.ink }]}>{student.initials}</Text>
        <View style={[styles.statusBadge, { backgroundColor: palette.ink }]}>
          <meta.icon color={colors.surface} size={10} strokeWidth={2.8} />
        </View>
      </View>
      <Text numberOfLines={1} style={[styles.name, isOffline && styles.nameMuted]}>
        {student.name.split(' ')[0]}
      </Text>
    </Pressable>
  );
}

/**
 * Plano del aula en vista superior 2D: carpetas (con canto `Raised3D`, profundidad discreta)
 * de dos posiciones individuales. Número de carpetas y columnas según los datos.
 */
export function ClassroomPlan({
  classroom,
  onSelect,
  selectedStudentId,
  students,
}: {
  classroom: Classroom;
  onSelect: (studentId: string) => void;
  selectedStudentId?: string;
  students: StudentRecord[];
}) {
  const bySeat = new Map(students.map((student) => [student.seatId, student]));
  const rows = Math.max(0, ...classroom.desks.map((desk) => desk.row)) + 1;

  return (
    <View style={styles.plan}>
      <View style={styles.front}>
        <Presentation color={colors.textMuted} size={16} strokeWidth={2.2} />
        <Text style={styles.frontText}>Frente del aula</Text>
      </View>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={styles.deskRow}>
          {Array.from({ length: classroom.columns }, (_, col) => {
            const desk = classroom.desks.find((item) => item.row === row && item.col === col);
            if (!desk) return <View key={col} style={styles.deskSlot} />;
            return (
              <View key={desk.id} style={styles.deskSlot}>
                <Raised3D depth={4} faceStyle={styles.desk} radius={16} variant="white">
                  {desk.seatIds.map((seatId, index) => {
                    const student = bySeat.get(seatId);
                    return (
                      <Seat
                        key={seatId}
                        deskLabel={desk.label}
                        onSelect={onSelect}
                        selected={!!student && student.id === selectedStudentId}
                        side={index === 0 ? 'izquierda' : 'derecha'}
                        student={student}
                      />
                    );
                  })}
                </Raised3D>
                <Text style={styles.deskLabel}>{desk.label}</Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  plan: { gap: 10 },
  front: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: colors.track,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 6,
    height: 30,
    marginBottom: 2,
    paddingHorizontal: spacing.lg,
  },
  frontText: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 12 },
  deskRow: { flexDirection: 'row', gap: 12 },
  deskSlot: { flex: 1, gap: 4, minWidth: 0 },
  desk: { flexDirection: 'row', gap: 6, padding: 6 },
  deskLabel: {
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: 11,
    textAlign: 'center',
  },
  seat: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: 12,
    borderWidth: 2,
    flex: 1,
    gap: 4,
    height: 82,
    justifyContent: 'center',
    minWidth: 0,
    paddingHorizontal: 4,
  },
  seatEmpty: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderStyle: 'dashed',
    gap: 2,
  },
  seatSelected: { borderColor: brand.blue, ...shadows.card },
  pressed: { opacity: 0.8 },
  emptyText: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  connection: { position: 'absolute', right: 6, top: 6 },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 2,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  initials: { fontFamily: fontFamily.bold, fontSize: 13, includeFontPadding: false },
  statusBadge: {
    alignItems: 'center',
    borderColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    bottom: -4,
    height: 18,
    justifyContent: 'center',
    position: 'absolute',
    right: -6,
    width: 18,
  },
  name: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 12, maxWidth: '100%' },
  nameMuted: { color: colors.textMuted },
});
