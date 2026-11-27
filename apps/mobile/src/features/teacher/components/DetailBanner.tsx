import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Clay3DIcon, type Clay3DKind } from '@/components/Clay3DIcon';
import { SoftScene } from '@/components/SoftScene';
import { CourseBanner } from '@/features/dashboard/components/courses/CourseBanner';
import type { CourseColor, CourseIcon } from '@/features/dashboard/mocks/studentCourses';
import { colors, fontFamily, radius, shadows } from '@/theme';

type Palette = { base: string; ink: string; soft: string };

/**
 * Portada del detalle (igual que la de Tareas del alumno): escena `soft` con objeto 3D a la
 * derecha y píldora blanca arriba a la izquierda. Con `course`, usa la portada de la materia.
 */
export function DetailBanner({
  clay,
  course,
  height = 104,
  pill,
  right,
  uid,
}: {
  clay?: { kind: Clay3DKind; palette: Palette };
  course?: { color: CourseColor; icon: CourseIcon };
  height?: number;
  pill?: { color: string; label: string };
  right?: ReactNode;
  uid: string;
}) {
  return (
    <View>
      {course ? (
        <CourseBanner color={course.color} icon={course.icon} style={{ height }} uid={uid} />
      ) : (
        clay && (
          <View style={[styles.banner, { backgroundColor: clay.palette.soft, height }]}>
            <SoftScene base={clay.palette.base} />
            <View style={styles.object}>
              <Clay3DIcon kind={clay.kind} palette={clay.palette} size={height - 12} />
            </View>
          </View>
        )
      )}
      {pill && (
        <View style={styles.pill}>
          <Text style={[styles.pillText, { color: pill.color }]}>{pill.label}</Text>
        </View>
      )}
      {right && <View style={styles.right}>{right}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: radius.chip, overflow: 'hidden' },
  object: { bottom: 2, position: 'absolute', right: 24 },
  pill: {
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    left: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    position: 'absolute',
    top: 12,
    ...shadows.card,
  },
  pillText: { fontFamily: fontFamily.semibold, fontSize: 12 },
  right: { bottom: 12, left: 12, position: 'absolute' },
});
