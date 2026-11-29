import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '@/components/ProgressBar';
import { Raised3D } from '@/components/Raised3D';
import { CourseBanner } from '@/features/dashboard/components/courses/CourseBanner';
import { brand, colors, fontFamily, radius, spacing, status } from '@/theme';

import type { StatsModality, StatsPeriod } from '../ui/navigation';
import { formatGrade } from '../ui/selectors';
import { modalityLabels, periodLabels, type SubjectStat, type TopicStat } from '../ui/statistics';

import { DemoTag, Tag } from './Chips';
import { subjectVisual } from './subjectVisuals';

/** Título de bloque de la página («Rendimiento académico», «Mi desempeño como docente»). */
export function SectionHeading({
  caption,
  right,
  title,
}: {
  caption?: string;
  right?: ReactNode;
  title: string;
}) {
  return (
    <View style={styles.heading}>
      <View style={styles.flex}>
        <Text accessibilityRole="header" style={styles.headingTitle}>
          {title}
        </Text>
        {caption && <Text style={styles.caption}>{caption}</Text>}
      </View>
      {right}
    </View>
  );
}

/** Acceso visible a una vista de detalle (botón 3D blanco compacto). */
export function CardLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.linkWrap}>
      {({ pressed }) => (
        <Raised3D
          depth={3}
          faceStyle={styles.link}
          pressed={pressed}
          radius={radius.chip}
          variant="white"
        >
          <Text style={styles.linkText}>{label}</Text>
          <ChevronRight color={brand.blueDeep} size={16} strokeWidth={2.4} />
        </Raised3D>
      )}
    </Pressable>
  );
}

/** Alcance heredado por las vistas analíticas (modalidad y periodo de origen). */
export function ScopeTags({ modality, period }: { modality: StatsModality; period: StatsPeriod }) {
  return (
    <View style={styles.scope}>
      <Tag label={modalityLabels[modality]} />
      <Tag label={periodLabels[period]} />
      <DemoTag label="Cifras simuladas" />
    </View>
  );
}

/** Materia: portada 3D original, barra /20, nota y número de evaluaciones. */
export function SubjectRow({ item, uid }: { item: SubjectStat; uid: string }) {
  const visual = subjectVisual(item.subject);
  const value = Math.round(item.average * 10) / 10;
  return (
    <View
      accessibilityLabel={`${item.subject}: ${formatGrade(value)} sobre 20, ${item.count} evaluaciones`}
      style={styles.subject}
    >
      <CourseBanner
        compact
        color={visual.color}
        icon={visual.icon}
        style={styles.subjectThumb}
        uid={uid}
      />
      <View style={styles.rowBody}>
        <View style={styles.rowHeader}>
          <Text numberOfLines={1} style={styles.rowTitle}>
            {item.subject}
          </Text>
          <Text style={styles.rowValue}>
            {formatGrade(value)}
            <Text style={styles.unit}> /20</Text>
          </Text>
        </View>
        <ProgressBar trackColor={colors.track} value={(item.average / 20) * 100} />
        <Text style={styles.caption}>
          {item.count} {item.count === 1 ? 'evaluación' : 'evaluaciones'}
        </Text>
      </View>
    </View>
  );
}

/** Tema con solicitudes: barra relativa, solicitudes y estudiantes únicos. */
export function TopicRow({ item, max }: { item: TopicStat; max: number }) {
  return (
    <View
      accessibilityLabel={`${item.topic}, ${item.subject}: ${item.count} solicitudes, ${item.studentIds.length} estudiantes`}
      style={styles.topic}
    >
      <View style={styles.rowHeader}>
        <Text numberOfLines={1} style={styles.rowTitle}>
          {item.topic}
        </Text>
        <Text style={styles.rowValue}>{item.count}</Text>
      </View>
      <Text numberOfLines={1} style={styles.caption}>
        {item.subject} · {item.studentIds.length}{' '}
        {item.studentIds.length === 1 ? 'estudiante' : 'estudiantes'}
      </Text>
      <View style={styles.hTrack}>
        <View style={[styles.hEdge, { width: `${(item.count / Math.max(1, max)) * 100}%` }]}>
          <View style={styles.hFace} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heading: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  headingTitle: {
    color: colors.text,
    fontFamily: fontFamily.bold,
    fontSize: 18,
    letterSpacing: -0.2,
  },
  caption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  linkWrap: { alignSelf: 'flex-start' },
  link: { alignItems: 'center', flexDirection: 'row', gap: 4, height: 40, paddingHorizontal: 14 },
  linkText: { color: brand.blueDeep, fontFamily: fontFamily.semibold, fontSize: 13 },
  scope: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  subject: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  subjectThumb: { height: 48, width: 48 },
  rowBody: { flex: 1, gap: 4, minWidth: 0 },
  rowHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  rowTitle: { color: colors.text, flex: 1, fontFamily: fontFamily.semibold, fontSize: 14 },
  rowValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 15 },
  unit: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  topic: { gap: 4 },
  hTrack: {
    backgroundColor: colors.track,
    borderRadius: radius.pill,
    height: 14,
    overflow: 'hidden',
  },
  hEdge: {
    backgroundColor: status.attention.ink,
    borderRadius: radius.pill,
    height: 14,
    paddingBottom: 3,
  },
  hFace: { backgroundColor: status.attention.base, borderRadius: radius.pill, flex: 1 },
});
