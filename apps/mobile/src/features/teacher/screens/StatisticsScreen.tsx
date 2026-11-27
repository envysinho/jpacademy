import { BookOpen, ChartColumn, Headset } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { ProgressBar } from '@/components/ProgressBar';
import { SceneStatTile } from '@/components/SceneStatTile';
import { CardHeader } from '@/features/dashboard/components/home/CardHeader';
import { CourseBanner } from '@/features/dashboard/components/courses/CourseBanner';
import { PROVISIONAL_PASSING_GRADE } from '@/features/dashboard/data/studentSelectors';
import { brand, categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import { BackBar } from '../components/BackBar';
import { DemoTag } from '../components/Chips';
import { PanelState } from '../components/PanelState';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { subjectVisual } from '../components/subjectVisuals';
import type { Modality } from '../ui/portalContract';
import { formatGrade } from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { minutesBetween } from '../ui/time';

type ModalityFilter = 'all' | Modality;

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };
const GOLD = categories.orange;
const STAGGER = 70;
const COMPACT_WIDTH = 1000;

const average = (values: number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined;

/**
 * Estadísticas: indicadores académicos y operativos derivados del estado demo común (Codex:
 * contratos; Claude: presentación 3D). Cada cifra indica unidad, alcance y denominador; las
 * fórmulas no son definitivas.
 */
export function StatisticsScreen({
  backLabel,
  onBack,
}: {
  backLabel?: string;
  onBack?: () => void;
}) {
  const api = useTeacherPortal();
  const [width, setWidth] = useState(0);
  const isCompact = width > 0 && width < COMPACT_WIDTH;
  const [modality, setModality] = useState<ModalityFilter>('all');

  const metrics = useMemo(() => {
    const students = api.students.filter(
      (student) => modality === 'all' || student.modality === modality,
    );
    const ids = new Set(students.map((student) => student.id));
    const evaluations = api.evaluations.filter((item) => ids.has(item.studentId));
    const grades = evaluations
      .map((item) => item.effectiveGrade)
      .filter((value): value is number => value !== undefined);
    const requests = api.requests.filter((item) => ids.has(item.studentId));
    const resolved = requests.filter((item) => item.status === 'RESOLVED');
    const waits = requests
      .filter((item) => item.startedAt)
      .map((item) => minutesBetween(item.createdAt, item.startedAt ?? item.createdAt));
    const durations = resolved
      .filter((item) => item.startedAt && item.resolvedAt)
      .map((item) => minutesBetween(item.startedAt ?? '', item.resolvedAt ?? ''));

    const buckets = [
      { label: '0–10', max: 10.99, min: 0 },
      { label: '11–13', max: 13.99, min: 11 },
      { label: '14–16', max: 16.99, min: 14 },
      { label: '17–20', max: 20, min: 17 },
    ].map((bucket) => ({
      ...bucket,
      count: grades.filter((value) => value >= bucket.min && value <= bucket.max).length,
    }));

    const topicMap = new Map<string, { count: number; subject: string }>();
    requests.forEach((item) => {
      const current = topicMap.get(item.topic);
      topicMap.set(item.topic, { count: (current?.count ?? 0) + 1, subject: item.subject });
    });
    const topics = [...topicMap.entries()]
      .map(([topic, value]) => ({ topic, ...value }))
      .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic, 'es'))
      .slice(0, 5);

    const subjectMap = new Map<string, number[]>();
    evaluations.forEach((item) => {
      if (item.effectiveGrade === undefined) return;
      const subject = item.topic.split(' · ')[0];
      subjectMap.set(subject, [...(subjectMap.get(subject) ?? []), item.effectiveGrade]);
    });
    const subjects = [...subjectMap.entries()]
      .map(([subject, values]) => ({
        average: average(values) ?? 0,
        count: values.length,
        subject,
      }))
      .sort((a, b) => b.average - a.average);

    return {
      approved: grades.filter((value) => value >= PROVISIONAL_PASSING_GRADE).length,
      average: average(grades),
      avgDuration: average(durations),
      avgWait: average(waits),
      buckets,
      graded: grades.length,
      open: requests.length - resolved.length,
      requests: requests.length,
      resolved: resolved.length,
      students,
      subjects,
      topics,
    };
  }, [api.evaluations, api.requests, api.students, modality]);

  const maxBucket = Math.max(1, ...metrics.buckets.map((bucket) => bucket.count));
  const topBucket = metrics.buckets.findIndex((bucket) => bucket.count === maxBucket);
  const maxTopic = Math.max(1, ...metrics.topics.map((topic) => topic.count));

  const tiles = [
    {
      caption: `Sobre 20 · ${metrics.graded} notas`,
      key: 'average',
      kind: 'trophy' as const,
      label: 'Promedio',
      palette: GOLD,
      value: metrics.average === undefined ? '—' : formatGrade(metrics.average),
    },
    {
      caption: `de ${metrics.graded} · nota ≥ ${PROVISIONAL_PASSING_GRADE}`,
      key: 'approved',
      kind: 'badge' as const,
      label: 'Aprobadas',
      palette: categories.green,
      value: metrics.approved,
    },
    {
      caption: `de ${metrics.requests} · ${metrics.open} abiertas`,
      key: 'resolved',
      kind: 'headset' as const,
      label: 'Resueltas',
      palette: status.attention,
      value: metrics.resolved,
    },
    {
      caption:
        metrics.avgDuration === undefined
          ? 'Minutos hasta ser atendido'
          : `Atención ${Math.round(metrics.avgDuration)} min`,
      key: 'wait',
      kind: 'clock' as const,
      label: 'Espera promedio',
      palette: BRAND,
      value: metrics.avgWait === undefined ? '—' : `${Math.round(metrics.avgWait)} min`,
    },
  ];

  const empty = metrics.students.length === 0;

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.screen}>
      <BackBar label={backLabel} onBack={onBack} />
      <View style={styles.toolbar}>
        <SegmentedTabs
          accessibilityLabel="Modalidad"
          onChange={setModality}
          options={[
            { count: api.students.length, key: 'all', label: 'Todas las modalidades' },
            {
              count: api.students.filter((student) => student.modality === 'REINFORCEMENT').length,
              key: 'REINFORCEMENT',
              label: 'Reforzamiento',
            },
            {
              count: api.students.filter((student) => student.modality === 'SCHOOL_SUPPORT').length,
              key: 'SCHOOL_SUPPORT',
              label: 'Acompañamiento',
            },
          ]}
          value={modality}
        />
        <DemoTag label="Periodo actual · cifras simuladas" />
      </View>

      {empty ? (
        <Card style={styles.fill}>
          <PanelState
            message="No hay estudiantes para este filtro."
            title="Sin datos"
            visual="chart"
          />
        </Card>
      ) : (
        <>
          <View style={styles.row}>
            {tiles.map(({ key, ...tile }, index) => (
              <FadeIn key={key} delay={STAGGER * index} style={styles.fill}>
                <SceneStatTile {...tile} chevron={false} compact />
              </FadeIn>
            ))}
          </View>

          <View style={[styles.row, styles.fill]}>
            <FadeIn delay={STAGGER * 4} style={styles.column}>
              <Card style={styles.card}>
                <CardHeader
                  clay={{ kind: 'chart', palette: GOLD }}
                  icon={ChartColumn}
                  title="Distribución de notas"
                />
                <Text style={styles.caption}>
                  Nota vigente /20 · {metrics.graded} evaluaciones de práctica
                </Text>
                {metrics.graded === 0 ? (
                  <PanelState
                    compact
                    message="Aún no hay evaluaciones."
                    title="Sin notas"
                    visual="clipboard"
                  />
                ) : (
                  <View style={styles.bars}>
                    {metrics.buckets.map((bucket, index) => {
                      const isTop = index === topBucket;
                      return (
                        <View key={bucket.label} style={styles.barColumn}>
                          <Text style={styles.barValue}>{bucket.count}</Text>
                          <View style={styles.barTrack}>
                            <View
                              style={[
                                styles.barEdge,
                                isTop && styles.barEdgeTop,
                                { height: `${Math.max(6, (bucket.count / maxBucket) * 100)}%` },
                              ]}
                            >
                              <View style={[styles.barFace, isTop && styles.barFaceTop]} />
                            </View>
                          </View>
                          <Text style={[styles.barLabel, isTop && styles.barLabelTop]}>
                            {bucket.label}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}
              </Card>
            </FadeIn>

            <FadeIn delay={STAGGER * 5} style={styles.column}>
              <Card style={styles.card}>
                <CardHeader
                  clay={{ kind: 'headset', palette: status.attention }}
                  icon={Headset}
                  title="Temas con más solicitudes"
                />
                <Text style={styles.caption}>
                  Solicitudes abiertas y cerradas · {metrics.requests} en total
                </Text>
                {metrics.topics.length === 0 ? (
                  <PanelState
                    compact
                    message="Sin solicitudes en este filtro."
                    title="Sin solicitudes"
                    visual="headset"
                  />
                ) : (
                  <ScrollView
                    contentContainerStyle={styles.topics}
                    nestedScrollEnabled
                    style={styles.fill}
                  >
                    {metrics.topics.map((topic) => (
                      <View key={topic.topic} style={styles.topic}>
                        <View style={styles.topicHeader}>
                          <Text numberOfLines={1} style={styles.topicLabel}>
                            {topic.topic}
                          </Text>
                          <Text style={styles.topicValue}>{topic.count}</Text>
                        </View>
                        <Text numberOfLines={1} style={styles.caption}>
                          {topic.subject}
                        </Text>
                        <View style={styles.hTrack}>
                          <View
                            style={[styles.hEdge, { width: `${(topic.count / maxTopic) * 100}%` }]}
                          >
                            <View style={styles.hFace} />
                          </View>
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                )}
              </Card>
            </FadeIn>

            <FadeIn delay={STAGGER * 6} style={[styles.column, isCompact && styles.columnCompact]}>
              <Card style={styles.card}>
                <CardHeader
                  clay={{ kind: 'book', palette: BRAND }}
                  icon={BookOpen}
                  title="Promedio por materia"
                />
                <Text style={styles.caption}>Nota vigente /20 por materia de práctica</Text>
                <ScrollView
                  contentContainerStyle={styles.subjects}
                  nestedScrollEnabled
                  style={styles.fill}
                >
                  {metrics.subjects.map((item) => {
                    const visual = subjectVisual(item.subject);
                    return (
                      <View key={item.subject} style={styles.subject}>
                        <CourseBanner
                          compact
                          color={visual.color}
                          icon={visual.icon}
                          style={styles.subjectThumb}
                          uid={`stat-${item.subject}`}
                        />
                        <View style={styles.subjectBody}>
                          <View style={styles.topicHeader}>
                            <Text numberOfLines={1} style={styles.topicLabel}>
                              {item.subject}
                            </Text>
                            <Text style={styles.topicValue}>
                              {formatGrade(Math.round(item.average * 10) / 10)}
                            </Text>
                          </View>
                          <ProgressBar
                            trackColor={colors.track}
                            value={(item.average / 20) * 100}
                          />
                          <Text style={styles.caption}>{item.count} evaluaciones</Text>
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              </Card>
            </FadeIn>
          </View>
          <Text style={styles.footnote}>
            Alcance: estudiantes ficticios del filtro. Aprobada = nota ≥ {PROVISIONAL_PASSING_GRADE}{' '}
            (umbral provisional). No se mezclan avances curriculares con sesiones de acompañamiento
            escolar; métricas y fórmulas pendientes de aprobación.
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  row: { flexDirection: 'row', gap: spacing.md },
  toolbar: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  column: { flex: 1, minWidth: 0 },
  columnCompact: { flex: 0.95 },
  card: { flex: 1, gap: 8, padding: 20 },
  caption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  bars: { flex: 1, flexDirection: 'row', gap: 12, minHeight: 0, paddingTop: spacing.sm },
  barColumn: { alignItems: 'center', flex: 1, gap: 4 },
  barValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 13 },
  barTrack: { flex: 1, justifyContent: 'flex-end', width: '70%' },
  barEdge: { backgroundColor: colors.trackFill, borderRadius: 10, paddingBottom: 5 },
  barEdgeTop: { backgroundColor: GOLD.ink },
  barFace: { backgroundColor: GOLD.soft, borderRadius: 10, flex: 1 },
  barFaceTop: { backgroundColor: GOLD.base },
  barLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12 },
  barLabelTop: { color: colors.text, fontFamily: fontFamily.semibold },
  topics: { gap: 14, paddingTop: 4 },
  topic: { gap: 4 },
  topicHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  topicLabel: { color: colors.text, flex: 1, fontFamily: fontFamily.semibold, fontSize: 14 },
  topicValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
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
  subjects: { gap: 12, paddingTop: 4 },
  subject: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  subjectThumb: { height: 48, width: 48 },
  subjectBody: { flex: 1, gap: 4, minWidth: 0 },
  footnote: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 11 },
});
