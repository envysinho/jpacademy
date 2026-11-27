import { Armchair, Presentation } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Clay3DIcon } from '@/components/Clay3DIcon';
import { Raised3D } from '@/components/Raised3D';
import { SoftScene } from '@/components/SoftScene';
import { brand, colors, fontFamily, radius, shadows, spacing, status } from '@/theme';

import type { Classroom, StudentRecord } from '../ui/portalContract';

import { connectionMeta, statusMeta } from './statusVisuals';

/** Posición individual: figura 3D del alumno en el color de su estado, o asiento libre. */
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
        <Armchair color={colors.trackFill} size={22} strokeWidth={2} />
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
      <SoftScene base={palette.base} />
      <View style={styles.statusBadge}>
        <meta.icon color={palette.ink} size={11} strokeWidth={2.8} />
      </View>
      <View style={styles.connection}>
        <connection.icon
          color={isOffline ? colors.textMuted : colors.text}
          size={12}
          strokeWidth={2.6}
        />
      </View>
      <View style={isOffline && styles.dimmed}>
        <Clay3DIcon kind="student" palette={palette} size={34} />
      </View>
      <Text numberOfLines={1} style={[styles.name, isOffline && styles.nameMuted]}>
        {student.name.split(' ')[0]}
      </Text>
    </Pressable>
  );
}

/**
 * Plano del aula en vista superior: «suelo» con escena, pizarra 3D al frente y carpetas
 * `Raised3D` de dos posiciones. Número de carpetas y columnas según los datos.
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
    <View style={styles.floor}>
      <SoftScene base={brand.blue} glow="left" />
      <Raised3D depth={4} faceStyle={styles.front} style={styles.frontWrap} variant="primary">
        <Presentation color={brand.onBlue} size={16} strokeWidth={2.2} />
        <Text style={styles.frontText}>Pizarra · frente del aula</Text>
      </Raised3D>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={styles.deskRow}>
          {Array.from({ length: classroom.columns }, (_, col) => {
            const desk = classroom.desks.find((item) => item.row === row && item.col === col);
            if (!desk) return <View key={col} style={styles.deskSlot} />;
            return (
              <View key={desk.id} style={styles.deskSlot}>
                <Raised3D depth={5} faceStyle={styles.desk} radius={18} variant="white">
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
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  floor: {
    backgroundColor: brand.blueSoft,
    borderRadius: radius.chip,
    gap: 8,
    overflow: 'hidden',
    padding: 12,
  },
  frontWrap: { alignSelf: 'center' },
  front: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    height: 30,
    paddingHorizontal: spacing.lg,
  },
  frontText: { color: brand.onBlue, fontFamily: fontFamily.semibold, fontSize: 12 },
  deskRow: { flexDirection: 'row', gap: 14 },
  deskSlot: { flex: 1, minWidth: 0 },
  desk: { flexDirection: 'row', gap: 6, padding: 6 },
  seat: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: 13,
    borderWidth: 2,
    flex: 1,
    height: 68,
    justifyContent: 'center',
    minWidth: 0,
    overflow: 'hidden',
    paddingHorizontal: 4,
  },
  seatEmpty: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderStyle: 'dashed',
    gap: 2,
  },
  seatSelected: { borderColor: brand.blue, ...shadows.card },
  pressed: { opacity: 0.85 },
  emptyText: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  statusBadge: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    height: 20,
    justifyContent: 'center',
    left: 5,
    position: 'absolute',
    top: 5,
    width: 20,
  },
  connection: { position: 'absolute', right: 7, top: 8 },
  dimmed: { opacity: 0.55 },
  name: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 12, maxWidth: '100%' },
  nameMuted: { color: colors.textMuted },
});
