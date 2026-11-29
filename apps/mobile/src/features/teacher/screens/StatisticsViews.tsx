import { ChartColumn, CircleDashed, Headset, UserRound } from 'lucide-react-native';
import { useMemo, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { SceneStatTile } from '@/components/SceneStatTile';
import { CardHeader } from '@/features/dashboard/components/home/CardHeader';
import { brand, categories, colors, fontFamily, spacing, status } from '@/theme';

import { ActionButton } from '../components/ActionButton';
import { BackBar } from '../components/BackBar';
import { BarChart3D } from '../components/BarChart3D';
import { StatusChip } from '../components/Chips';
import { Notice } from '../components/Notice';
import { PanelState } from '../components/PanelState';
import { RECORD_GAP, RecordCard } from '../components/RecordCard';
import { ScopeTags, SubjectRow, TopicRow } from '../components/StatsParts';
import { statusMeta } from '../components/statusVisuals';
import { StudentThumb } from '../components/StudentThumb';
import type { StatsModality, StatsPeriod, StatsView, TeacherNavigate } from '../ui/navigation';
import { formatGrade, studentById } from '../ui/selectors';
import { computeStats, formatPercent, PASSING_GRADE, type Stats } from '../ui/statistics';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { duration } from '../ui/time';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };
const GOLD = categories.orange;

const TITLES: Record<Exclude<StatsView, 'overview'>, string> = {
  academic: 'Rendimiento académico',
  performance: 'Mi desempeño docente',
  subjects: 'Promedio por materia',
  topics: 'Temas con más solicitudes',
};

type ViewProps = { navigate: TeacherNavigate; stats: Stats };

function Tiles({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

function AcademicView({ navigate, stats }: ViewProps) {
  const { academic } = stats;
  if (academic.graded === 0) {
    return (
      <Card>
        <PanelState
          message="No hay evaluaciones calificadas para este alcance."
          title="Sin datos académicos"
          visual="chart"
        />
      </Card>
    );
  }
  return (
    <>
      <Tiles>
        <SceneStatTile
          caption={`Sobre 20 · ${academic.graded} notas`}
          chevron={false}
          compact
          kind="trophy"
          label="Promedio por evaluación"
          palette={GOLD}
          value={academic.average === undefined ? '—' : formatGrade(academic.average)}
          variant="filter"
        />
        <SceneStatTile
          caption={`Media de ${academic.evaluated} promedios individuales`}
          chevron={false}
          compact
          kind="student"
          label="Promedio por estudiante"
          palette={BRAND}
          value={
            academic.averageByStudent === undefined ? '—' : formatGrade(academic.averageByStudent)
          }
          variant="filter"
        />
        <SceneStatTile
          caption={`${academic.approved} de ${academic.graded} · nota ≥ ${PASSING_GRADE} (provisional)`}
          chevron={false}
          compact
          kind="badge"
          label="Aprobación"
          palette={categories.green}
          value={academic.approvalRate === undefined ? '—' : formatPercent(academic.approvalRate)}
          variant="filter"
        />
      </Tiles>

      <View style={styles.row}>
        <Card style={styles.card}>
          <CardHeader
            clay={{ kind: 'chart', palette: GOLD }}
            icon={ChartColumn}
            title="Distribución de notas"
          />
          <Text style={styles.caption}>
            Nota vigente /20 · rangos sin huecos para decimales · denominador: {academic.graded}{' '}
            evaluaciones calificadas
          </Text>
          <BarChart3D
            data={academic.distribution.map((bucket) => ({
              display: `${bucket.count} · ${formatPercent((bucket.count / academic.graded) * 100)}`,
              label: bucket.label,
              value: bucket.count,
            }))}
            height={170}
            palette={GOLD}
          />
        </Card>
        <Card style={styles.card}>
          <CardHeader
            clay={{ kind: 'clock', palette: BRAND }}
            icon={ChartColumn}
            title="Evolución del promedio"
          />
          <Text style={styles.caption}>
            Promedio /20 por día de entrega (escala 0–20) · solo días con evaluaciones, sin
            extrapolar
          </Text>
          <BarChart3D
            data={academic.evolution.map((item) => ({
              display: `${formatGrade(Math.round(item.average * 10) / 10)} · n=${item.count}`,
              label: item.label,
              value: item.average,
            }))}
            height={170}
            max={20}
            palette={BRAND}
          />
        </Card>
      </View>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Materias</Text>
        <View style={styles.list}>
          {academic.subjects.map((item) => (
            <SubjectRow key={item.subject} item={item} uid={`ac-${item.subject}`} />
          ))}
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Estudiantes que podrían necesitar refuerzo</Text>
        <Text style={styles.caption}>
          Señal orientativa: promedio del periodo por debajo de {PASSING_GRADE}/20. No es un
          diagnóstico; revisa el expediente antes de decidir.
        </Text>
        {academic.reinforcementSignals.length === 0 ? (
          <Text style={styles.muted}>Ningún estudiante por debajo del umbral en este alcance.</Text>
        ) : (
          <View style={styles.records}>
            {academic.reinforcementSignals.map(({ average, student }) => (
              <RecordCard
                key={student.id}
                asset={<StudentThumb size={48} tone={statusMeta[student.status].color} />}
                meta={<StatusChip short value={student.status} />}
                minHeight={72}
                onPress={() => navigate('students', { profileTab: 'tasks', studentId: student.id })}
                right={
                  <Text style={styles.grade}>
                    {formatGrade(Math.round(average * 10) / 10)}
                    <Text style={styles.unit}> /20</Text>
                  </Text>
                }
                title={student.name}
              />
            ))}
          </View>
        )}
      </Card>
    </>
  );
}

function SubjectsView({ stats }: ViewProps) {
  const { subjects, graded } = stats.academic;
  if (subjects.length === 0) {
    return (
      <Card>
        <PanelState message="No hay notas para este alcance." title="Sin datos" visual="book" />
      </Card>
    );
  }
  return (
    <Card style={styles.card}>
      <Text style={styles.caption}>
        {subjects.length} materias · {graded} evaluaciones calificadas · ordenadas de mayor a menor
        promedio de la nota vigente
      </Text>
      <View style={styles.list}>
        {subjects.map((item) => (
          <SubjectRow key={item.subject} item={item} uid={`sv-${item.subject}`} />
        ))}
      </View>
    </Card>
  );
}

function TopicsView({ navigate, stats }: ViewProps) {
  const api = useTeacherPortal();
  const { topics, requests } = stats.operational;
  if (topics.length === 0) {
    return (
      <Card>
        <PanelState
          message="No hay solicitudes para este alcance."
          title="Sin solicitudes"
          visual="headset"
        />
      </Card>
    );
  }
  const max = Math.max(...topics.map((item) => item.count));
  return (
    <>
      <Notice>
        {requests} solicitudes (abiertas y cerradas) en {topics.length} temas. Una solicitud de
        ayuda no equivale a una dificultad validada.
      </Notice>
      {topics.map((item) => (
        <Card key={item.topic} style={styles.card}>
          <TopicRow item={item} max={max} />
          <View style={styles.chips}>
            {item.studentIds.map((id) => {
              const student = studentById(api.students, id);
              if (!student) return null;
              return (
                <ActionButton
                  key={id}
                  icon={UserRound}
                  label={student.name}
                  onPress={() => navigate('students', { profileTab: 'attention', studentId: id })}
                />
              );
            })}
          </View>
        </Card>
      ))}
    </>
  );
}

function PerformanceView({ stats }: ViewProps) {
  const { operational } = stats;
  return (
    <>
      <Tiles>
        <SceneStatTile
          caption={`${operational.resolvedOutcome} resueltas · ${operational.closed - operational.resolvedOutcome} con seguimiento`}
          chevron={false}
          compact
          kind="headset"
          label="Atenciones cerradas"
          palette={status.attention}
          value={operational.closed}
          variant="filter"
        />
        <SceneStatTile
          caption="Personas distintas, no solicitudes"
          chevron={false}
          compact
          kind="student"
          label="Estudiantes atendidos"
          palette={BRAND}
          value={operational.attendedStudents}
          variant="filter"
        />
        <SceneStatTile
          caption={`n = ${operational.waitSample}${operational.notStarted ? ` · ${operational.notStarted} sin iniciar` : ''}`}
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
        <SceneStatTile
          caption={`n = ${operational.durationSample}${operational.active ? ' · activa no incluida' : ''}`}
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
      </Tiles>

      <View style={styles.row}>
        <Card style={styles.card}>
          <CardHeader
            clay={{ kind: 'headset', palette: status.attention }}
            icon={Headset}
            title="Atenciones cerradas por día"
          />
          <Text style={styles.caption}>Cantidad de atenciones cerradas · solo días con datos</Text>
          {operational.attentionsByDay.length === 0 ? (
            <PanelState
              compact
              message="Sin atenciones cerradas en este periodo."
              title="Sin datos"
              visual="headset"
            />
          ) : (
            <BarChart3D
              data={operational.attentionsByDay.map((item) => ({
                label: item.label,
                value: item.count,
              }))}
              height={160}
              palette={status.attention}
            />
          )}
        </Card>
        <Card style={styles.card}>
          <CardHeader
            clay={{ kind: 'clock', palette: categories.green }}
            icon={Headset}
            title="Duración media por día"
          />
          <Text style={styles.caption}>Minutos de inicio a cierre · solo días con datos</Text>
          {operational.attentionsByDay.every((item) => item.averageDuration === undefined) ? (
            <PanelState
              compact
              message="Sin duraciones registradas en este periodo."
              title="Sin datos"
              visual="clock"
            />
          ) : (
            <BarChart3D
              data={operational.attentionsByDay.map((item) => ({
                display:
                  item.averageDuration === undefined
                    ? '—'
                    : duration(Math.round(item.averageDuration)),
                label: item.label,
                value: item.averageDuration ?? 0,
              }))}
              height={160}
              palette={categories.green}
            />
          )}
        </Card>
      </View>

      <Card style={styles.card}>
        <View style={styles.pendingHeader}>
          <CircleDashed color={colors.textMuted} size={18} strokeWidth={2.2} />
          <Text style={styles.cardTitle}>Por definir</Text>
        </View>
        <Text style={styles.muted}>
          Dificultad efectivamente resuelta, repetición de solicitudes sobre el mismo tema y mejora
          posterior del estudiante se definirán con la academia (diciembre). No se muestran
          porcentajes de impacto: la mejora de un alumno depende de muchos factores y no se atribuye
          automáticamente al docente. No hay ranking ni nota de desempeño docente.
        </Text>
      </Card>
    </>
  );
}

/** Vista analítica independiente: hereda modalidad y periodo, «Volver» y un solo scroll. */
export function AnalyticsView({
  backLabel,
  modality,
  navigate,
  onBack,
  period,
  view,
}: {
  backLabel?: string;
  modality: StatsModality;
  navigate: TeacherNavigate;
  onBack?: () => void;
  period: StatsPeriod;
  view: Exclude<StatsView, 'overview'>;
}) {
  const api = useTeacherPortal();
  const stats = useMemo(() => computeStats(api, { modality, period }), [api, modality, period]);
  const body = {
    academic: <AcademicView navigate={navigate} stats={stats} />,
    performance: <PerformanceView navigate={navigate} stats={stats} />,
    subjects: <SubjectsView navigate={navigate} stats={stats} />,
    topics: <TopicsView navigate={navigate} stats={stats} />,
  }[view];

  return (
    <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
      <BackBar label={backLabel ?? 'Volver a Estadísticas'} onBack={onBack} />
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {TITLES[view]}
        </Text>
        <ScopeTags modality={modality} period={period} />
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
        <FadeIn style={styles.stack}>{body}</FadeIn>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { gap: spacing.md, padding: spacing.lg },
  stack: { gap: spacing.md },
  header: { gap: spacing.sm },
  title: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 22, letterSpacing: -0.4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  card: { flex: 1, gap: 12, minWidth: 300, padding: 20 },
  cardTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 16 },
  caption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 19 },
  list: { gap: 14 },
  records: { gap: RECORD_GAP },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  grade: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 18 },
  unit: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  pendingHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
});
