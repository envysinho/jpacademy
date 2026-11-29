import { BookOpen, ChartColumn, Headset } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { SceneStatTile } from '@/components/SceneStatTile';
import { CardHeader } from '@/features/dashboard/components/home/CardHeader';
import { brand, categories, colors, fontFamily, spacing, status } from '@/theme';

import { BackBar } from '../components/BackBar';
import { BarChart3D } from '../components/BarChart3D';
import { PanelState } from '../components/PanelState';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { CardLink, SectionHeading, SubjectRow, TopicRow } from '../components/StatsParts';
import { usePersistentState } from '../ui/moduleState';
import type {
  SectionParams,
  StatsModality,
  StatsPeriod,
  StatsView,
  TeacherNavigate,
} from '../ui/navigation';
import { formatGrade } from '../ui/selectors';
import {
  computeStats,
  formatPercent,
  modalityLabels,
  PASSING_GRADE,
  periodLabels,
} from '../ui/statistics';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { duration } from '../ui/time';

import { AnalyticsView } from './StatisticsViews';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };
const GOLD = categories.orange;
const STAGGER = 60;
const PREVIEW = 3;
const NARROW_WIDTH = 820;

const PERIODS: StatsPeriod[] = ['today', 'week', 'month', 'current'];

/**
 * Estadísticas (revisión 2): rendimiento académico separado de «Mi desempeño como docente»,
 * con modalidad y periodo. Una sola superficie de scroll vertical; las tarjetas muestran
 * vistas previas sin scroll y abren su vista analítica con «Volver». No hay puntuación global
 * de calidad docente ni ranking de profesores.
 */
export function StatisticsScreen({
  backLabel,
  navigate,
  onBack,
  params = {},
}: {
  backLabel?: string;
  navigate: TeacherNavigate;
  onBack?: () => void;
  params?: SectionParams;
}) {
  if (params.statsView && params.statsView !== 'overview') {
    return (
      <AnalyticsView
        backLabel={backLabel}
        modality={params.modality ?? 'all'}
        navigate={navigate}
        onBack={onBack}
        period={params.period ?? 'current'}
        view={params.statsView}
      />
    );
  }
  return <Overview backLabel={backLabel} navigate={navigate} onBack={onBack} />;
}

function Overview({
  backLabel,
  navigate,
  onBack,
}: {
  backLabel?: string;
  navigate: TeacherNavigate;
  onBack?: () => void;
}) {
  const api = useTeacherPortal();
  const [width, setWidth] = useState(0);
  const isNarrow = width > 0 && width < NARROW_WIDTH;
  const [modality, setModality] = usePersistentState<StatsModality>('statistics.modality', 'all');
  const [period, setPeriod] = usePersistentState<StatsPeriod>('statistics.period', 'current');
  const stats = useMemo(() => computeStats(api, { modality, period }), [api, modality, period]);
  const { academic, operational } = stats;

  const open = (view: StatsView) => navigate('statistics', { modality, period, statsView: view });
  const scopeCaption = `${modalityLabels[modality]} · ${periodLabels[period]} · cifras simuladas`;
  const maxTopic = Math.max(1, ...operational.topics.map((item) => item.count));

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.fill}
    >
      <BackBar label={backLabel} onBack={onBack} />
      <View style={styles.toolbar}>
        <SegmentedTabs
          accessibilityLabel="Modalidad"
          onChange={setModality}
          options={(['all', 'REINFORCEMENT', 'SCHOOL_SUPPORT'] as const).map((key) => ({
            count: api.students.filter((student) => key === 'all' || student.modality === key)
              .length,
            key,
            label: modalityLabels[key],
          }))}
          value={modality}
        />
        <SegmentedTabs
          accessibilityLabel="Periodo"
          onChange={setPeriod}
          options={PERIODS.map((key) => ({ key, label: periodLabels[key] }))}
          value={period}
        />
      </View>

      {stats.students.length === 0 ? (
        <Card>
          <PanelState
            message="No hay estudiantes para este filtro."
            title="Sin datos"
            visual="chart"
          />
        </Card>
      ) : (
        <>
          <SectionHeading
            caption={`Estudiantes asignados · ${scopeCaption}`}
            right={<CardLink label="Ver detalle académico" onPress={() => open('academic')} />}
            title="Rendimiento académico"
          />
          <View style={[styles.row, isNarrow && styles.wrap]}>
            <FadeIn style={[styles.fill, isNarrow && styles.half]}>
              <SceneStatTile
                caption={`Sobre 20 · ${academic.graded} notas · ${academic.evaluated} estudiantes`}
                chevron={false}
                compact
                kind="trophy"
                label="Promedio por evaluación"
                palette={GOLD}
                value={academic.average === undefined ? '—' : formatGrade(academic.average)}
                variant="filter"
              />
            </FadeIn>
            <FadeIn delay={STAGGER} style={[styles.fill, isNarrow && styles.half]}>
              <SceneStatTile
                caption={`${academic.approved} de ${academic.graded} calificadas · nota ≥ ${PASSING_GRADE} (provisional)`}
                chevron={false}
                compact
                kind="badge"
                label="Aprobación"
                palette={categories.green}
                value={
                  academic.approvalRate === undefined ? '—' : formatPercent(academic.approvalRate)
                }
                variant="filter"
              />
            </FadeIn>
            <FadeIn delay={STAGGER * 2} style={[styles.fill, isNarrow && styles.half]}>
              <SceneStatTile
                caption={`Calificadas · ${periodLabels[period]}`}
                chevron={false}
                compact
                kind="chart"
                label="Evaluaciones"
                palette={BRAND}
                value={academic.graded}
                variant="filter"
              />
            </FadeIn>
          </View>

          <View style={[styles.row, isNarrow && styles.stack]}>
            <FadeIn delay={STAGGER * 3} style={styles.fill}>
              <Card style={styles.card}>
                <CardHeader
                  clay={{ kind: 'chart', palette: GOLD }}
                  icon={ChartColumn}
                  title="Evolución académica"
                />
                <Text style={styles.caption}>
                  Promedio de la nota vigente /20 por día de entrega · solo días con datos
                </Text>
                {academic.evolution.length === 0 ? (
                  <PanelState
                    compact
                    message="Sin evaluaciones en este periodo."
                    title="Sin datos"
                    visual="chart"
                  />
                ) : (
                  <BarChart3D
                    data={academic.evolution.map((item) => ({
                      display: formatGrade(Math.round(item.average * 10) / 10),
                      label: item.label,
                      value: item.average,
                    }))}
                    height={140}
                    max={20}
                    palette={GOLD}
                  />
                )}
                <CardLink label="Ver detalle" onPress={() => open('academic')} />
              </Card>
            </FadeIn>
            <FadeIn delay={STAGGER * 4} style={styles.fill}>
              <Card style={styles.card}>
                <CardHeader
                  clay={{ kind: 'book', palette: BRAND }}
                  icon={BookOpen}
                  title="Promedio por materia"
                />
                <Text style={styles.caption}>
                  Nota vigente /20 · {Math.min(PREVIEW, academic.subjects.length)} de{' '}
                  {academic.subjects.length} materias, de mayor a menor promedio
                </Text>
                {academic.subjects.length === 0 ? (
                  <PanelState
                    compact
                    message="Sin notas en este periodo."
                    title="Sin datos"
                    visual="book"
                  />
                ) : (
                  <View style={styles.list}>
                    {academic.subjects.slice(0, PREVIEW).map((item) => (
                      <SubjectRow key={item.subject} item={item} uid={`ov-${item.subject}`} />
                    ))}
                  </View>
                )}
                <CardLink label="Ver todas las materias" onPress={() => open('subjects')} />
              </Card>
            </FadeIn>
          </View>

          <SectionHeading
            caption={`Solo tus atenciones · ${scopeCaption}`}
            right={<CardLink label="Ver mi desempeño" onPress={() => open('performance')} />}
            title="Mi desempeño como docente"
          />
          <View style={[styles.row, isNarrow && styles.wrap]}>
            <FadeIn delay={STAGGER * 5} style={[styles.fill, isNarrow && styles.half]}>
              <SceneStatTile
                caption={`${operational.resolvedOutcome} resueltas · ${
                  operational.closed - operational.resolvedOutcome
                } con seguimiento`}
                chevron={false}
                compact
                kind="headset"
                label="Atenciones cerradas"
                palette={status.attention}
                value={operational.closed}
                variant="filter"
              />
            </FadeIn>
            <FadeIn delay={STAGGER * 6} style={[styles.fill, isNarrow && styles.half]}>
              <SceneStatTile
                caption={`n = ${operational.waitSample}${
                  operational.notStarted ? ` · ${operational.notStarted} sin iniciar` : ''
                }`}
                chevron={false}
                compact
                kind="clock"
                label="Espera promedio"
                palette={BRAND}
                value={
                  operational.averageWait === undefined
                    ? '—'
                    : duration(Math.round(operational.averageWait))
                }
                variant="filter"
              />
            </FadeIn>
            <FadeIn delay={STAGGER * 7} style={[styles.fill, isNarrow && styles.half]}>
              <SceneStatTile
                caption={`n = ${operational.durationSample}${
                  operational.active ? ' · activa no incluida' : ''
                }`}
                chevron={false}
                compact
                kind="clock"
                label="Duración promedio"
                palette={categories.green}
                value={
                  operational.averageDuration === undefined
                    ? '—'
                    : duration(Math.round(operational.averageDuration))
                }
                variant="filter"
              />
            </FadeIn>
          </View>

          <FadeIn delay={STAGGER * 8}>
            <Card style={styles.card}>
              <CardHeader
                clay={{ kind: 'headset', palette: status.attention }}
                icon={Headset}
                title="Temas con más solicitudes"
              />
              <Text style={styles.caption}>
                {Math.min(PREVIEW, operational.topics.length)} de {operational.topics.length} temas
                · {operational.requests} solicitudes. Una solicitud no confirma una dificultad.
              </Text>
              {operational.topics.length === 0 ? (
                <PanelState
                  compact
                  message="Sin solicitudes en este periodo."
                  title="Sin solicitudes"
                  visual="headset"
                />
              ) : (
                <View style={[styles.topics, !isNarrow && styles.topicsRow]}>
                  {operational.topics.slice(0, PREVIEW).map((item) => (
                    <View key={item.topic} style={!isNarrow && styles.fill}>
                      <TopicRow item={item} max={maxTopic} />
                    </View>
                  ))}
                </View>
              )}
              <CardLink label="Ver análisis completo" onPress={() => open('topics')} />
            </Card>
          </FadeIn>

          <Text style={styles.footnote}>
            Alcance: estudiantes ficticios asignados y tus propias atenciones. Aprobada = nota ≥{' '}
            {PASSING_GRADE} (umbral provisional). Espera = llegada → inicio de la atención; duración
            = inicio → cierre (la activa no cuenta). No se mezclan avances curriculares con sesiones
            de acompañamiento escolar. El volumen o la rapidez de las atenciones no miden la calidad
            pedagógica. Fórmulas pendientes de aprobación (diciembre).
          </Text>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', gap: spacing.md },
  wrap: { flexWrap: 'wrap' },
  half: { flexBasis: '45%' },
  stack: { flexDirection: 'column' },
  toolbar: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  card: { flex: 1, gap: 12, padding: 20 },
  caption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  list: { gap: 12 },
  topics: { gap: 14 },
  topicsRow: { flexDirection: 'row', gap: spacing.lg },
  footnote: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 11.5 },
});
