import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BarChart3, CheckCircle2, Clock3, UsersRound } from 'lucide-react-native';

import type { Modality } from '@academy/shared';
import { Card } from '@/components/Card';
import { IconChip } from '@/components/IconChip';
import { brand, categories, colors, fontFamily, radius, spacing } from '@/theme';

import { useTeacherPortalSession } from '../data/TeacherPortalSession';

type ModalityFilter = 'ALL' | Modality;

const filterLabels: Record<ModalityFilter, string> = {
  ALL: 'Todas las modalidades',
  REINFORCEMENT: 'Reforzamiento',
  SCHOOL_SUPPORT: 'Acompañamiento escolar',
};

/** Métricas operativas derivadas del mismo snapshot demo; no son fórmulas definitivas. */
export function StatisticsScreen() {
  const { isLoading, snapshot } = useTeacherPortalSession();
  const [modality, setModality] = useState<ModalityFilter>('ALL');
  const metrics = useMemo(() => {
    const students = (snapshot?.students ?? []).filter(
      (student) => modality === 'ALL' || student.modality === modality,
    );
    const studentIds = new Set(students.map((student) => student.id));
    const evaluations = (snapshot?.evaluations ?? []).filter((item) =>
      studentIds.has(item.studentId),
    );
    const requests = (snapshot?.helpRequests ?? []).filter((item) =>
      studentIds.has(item.studentId),
    );
    const graded = evaluations.filter((item) => item.effectiveGrade !== undefined);
    const average = graded.length
      ? graded.reduce((total, item) => total + (item.effectiveGrade ?? 0), 0) / graded.length
      : undefined;
    const approved = graded.filter((item) => (item.effectiveGrade ?? 0) >= 11).length;
    return {
      approved,
      average,
      evaluations: graded.length,
      openRequests: requests.filter((item) => item.status !== 'RESOLVED').length,
      resolved: requests.filter((item) => item.status === 'RESOLVED').length,
      students,
    };
  }, [modality, snapshot]);

  if (isLoading)
    return (
      <View style={styles.state}>
        <Text style={styles.muted}>Calculando indicadores demo…</Text>
      </View>
    );
  if (!metrics.students.length)
    return (
      <View style={styles.state}>
        <Text style={styles.muted}>No hay datos para este filtro.</Text>
      </View>
    );

  const topics = [
    { label: 'Ecuaciones lineales', value: 2 },
    { label: 'Fuentes y síntesis', value: 1 },
    { label: 'Fracciones', value: 1 },
  ];
  const maxTopic = Math.max(...topics.map((topic) => topic.value));

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Estadísticas</Text>
      <Text style={styles.subtitle}>
        Indicadores académicos y operativos simulados · periodo actual
      </Text>

      <View style={styles.filters}>
        {(Object.keys(filterLabels) as ModalityFilter[]).map((key) => (
          <Pressable
            key={key}
            onPress={() => setModality(key)}
            style={[styles.filter, modality === key && styles.filterActive]}
          >
            <Text style={[styles.filterText, modality === key && styles.filterTextActive]}>
              {filterLabels[key]}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.metrics}>
        <Metric
          icon={BarChart3}
          label="Promedio de evaluaciones"
          note={`sobre ${metrics.evaluations} evaluaciones`}
          value={metrics.average?.toFixed(1) ?? 'Sin datos'}
        />
        <Metric
          icon={CheckCircle2}
          label="Tareas aprobadas"
          note={`${metrics.evaluations ? Math.round((metrics.approved / metrics.evaluations) * 100) : 0}% de las evaluadas`}
          value={`${metrics.approved}/${metrics.evaluations}`}
          accent="green"
        />
        <Metric
          icon={UsersRound}
          label="Atenciones resueltas"
          note={`de ${metrics.resolved + metrics.openRequests} solicitudes demo`}
          value={String(metrics.resolved)}
          accent="orange"
        />
      </View>

      <View style={styles.grid}>
        <Card style={styles.evolution}>
          <Text style={styles.cardTitle}>Evolución de evaluaciones</Text>
          <Text style={styles.muted}>Nota vigente sobre 20 · muestra de 4 periodos</Text>
          <View style={styles.chart}>
            {[13, 15, 14, metrics.average ?? 0].map((value, index) => (
              <View key={index} style={styles.chartColumn}>
                <View style={styles.chartTrack}>
                  <View
                    style={[styles.chartBar, { height: `${Math.max(8, (value / 20) * 100)}%` }]}
                  />
                </View>
                <Text style={styles.chartValue}>{value ? value.toFixed(0) : '—'}</Text>
                <Text style={styles.chartLabel}>S{index + 1}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.caption}>
            Alcance: evaluaciones ficticias del grupo filtrado; no mide progreso curricular.
          </Text>
        </Card>

        <Card style={styles.topics}>
          <Text style={styles.cardTitle}>Temas con más solicitudes</Text>
          <Text style={styles.muted}>Solicitudes abiertas y resueltas · demo</Text>
          <View style={styles.topicList}>
            {topics.map((topic) => (
              <View key={topic.label} style={styles.topicRow}>
                <View style={styles.topicHeading}>
                  <Text style={styles.topicLabel}>{topic.label}</Text>
                  <Text style={styles.topicValue}>{topic.value}</Text>
                </View>
                <View style={styles.topicTrack}>
                  <View
                    style={[styles.topicFill, { width: `${(topic.value / maxTopic) * 100}%` }]}
                  />
                </View>
              </View>
            ))}
          </View>
        </Card>
      </View>

      <Card style={styles.attentionCard}>
        <IconChip icon={Clock3} />
        <View style={styles.attentionCopy}>
          <Text style={styles.cardTitle}>Atenciones</Text>
          <Text style={styles.bodyText}>
            {metrics.openRequests} solicitudes abiertas · tiempo de espera y duración no tienen
            fórmula definitiva.
          </Text>
        </View>
      </Card>
    </ScrollView>
  );
}

function Metric({
  accent = 'blue',
  icon,
  label,
  note,
  value,
}: {
  accent?: 'blue' | 'green' | 'orange';
  icon: typeof BarChart3;
  label: string;
  note: string;
  value: string;
}) {
  const palette =
    accent === 'blue'
      ? { base: brand.blue, soft: brand.blueSoft, ink: brand.blueDeep }
      : categories[accent];
  const Icon = icon;
  return (
    <Card style={styles.metric}>
      <View style={[styles.metricIcon, { backgroundColor: palette.soft }]}>
        <Icon color={palette.ink} size={20} />
      </View>
      <Text numberOfLines={1} style={styles.metricValue}>
        {value}
      </Text>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricNote}>{note}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.xl },
  title: {
    color: colors.text,
    fontFamily: fontFamily.extrabold,
    fontSize: 28,
    letterSpacing: -0.6,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fontFamily.regular,
    fontSize: 13,
    marginTop: -10,
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  filter: {
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    minHeight: 40,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  filterActive: { backgroundColor: brand.blueSoft, borderColor: brand.blue },
  filterText: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 12 },
  filterTextActive: { color: brand.blueDeep },
  metrics: { flexDirection: 'row', gap: spacing.md },
  metric: { flex: 1, padding: spacing.md },
  metricIcon: {
    alignItems: 'center',
    borderRadius: radius.chip,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  metricValue: {
    color: colors.text,
    fontFamily: fontFamily.extrabold,
    fontSize: 24,
    marginTop: spacing.sm,
  },
  metricLabel: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 12, marginTop: 3 },
  metricNote: {
    color: colors.textMuted,
    fontFamily: fontFamily.regular,
    fontSize: 11,
    marginTop: 3,
  },
  grid: { flexDirection: 'row', gap: spacing.md },
  evolution: { flex: 1.15 },
  topics: { flex: 1 },
  cardTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 16 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12, marginTop: 4 },
  chart: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    height: 180,
    justifyContent: 'space-around',
    marginTop: spacing.lg,
  },
  chartColumn: { alignItems: 'center', flex: 1, height: '100%', justifyContent: 'flex-end' },
  chartTrack: {
    backgroundColor: colors.track,
    borderRadius: radius.pill,
    height: 128,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    width: 26,
  },
  chartBar: { backgroundColor: brand.blueDeep, borderRadius: radius.pill, width: '100%' },
  chartValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 11, marginTop: 5 },
  chartLabel: {
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: 10,
    marginTop: 3,
  },
  caption: {
    color: colors.textMuted,
    fontFamily: fontFamily.regular,
    fontSize: 11,
    lineHeight: 16,
    marginTop: spacing.md,
  },
  topicList: { gap: spacing.md, marginTop: spacing.lg },
  topicRow: { gap: spacing.xs },
  topicHeading: { flexDirection: 'row', justifyContent: 'space-between' },
  topicLabel: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 12 },
  topicValue: { color: brand.blueDeep, fontFamily: fontFamily.bold, fontSize: 12 },
  topicTrack: {
    backgroundColor: colors.track,
    borderRadius: radius.pill,
    height: 9,
    marginTop: 7,
    overflow: 'hidden',
  },
  topicFill: { backgroundColor: categories.orange.base, borderRadius: radius.pill, height: '100%' },
  attentionCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
  },
  attentionCopy: { flex: 1 },
  bodyText: {
    color: colors.textMuted,
    fontFamily: fontFamily.regular,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  state: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
