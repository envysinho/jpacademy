import { CircleCheck, Headset, LogIn, PencilLine, ShieldAlert } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { Block } from '@/features/teacher/components/AttentionParts';
import { BackBar } from '@/features/teacher/components/BackBar';
import { StatusChip, Tag } from '@/features/teacher/components/Chips';
import { DetailBanner } from '@/features/teacher/components/DetailBanner';
import { LoadMoreFooter } from '@/features/teacher/components/LoadMoreFooter';
import { Notice } from '@/features/teacher/components/Notice';
import { PanelState } from '@/features/teacher/components/PanelState';
import { SceneFact } from '@/features/teacher/components/SceneFact';
import { SegmentedTabs } from '@/features/teacher/components/SegmentedTabs';
import {
  evaluationStatusMeta,
  requestStatusMeta,
  statusMeta,
} from '@/features/teacher/components/statusVisuals';
import { StudentThumb } from '@/features/teacher/components/StudentThumb';
import { usePersistentState } from '@/features/teacher/ui/moduleState';
import {
  dayLabel,
  duration,
  minutesBetween,
  relativeTime,
  shortDate,
  timeOf,
} from '@/features/teacher/ui/time';
import { usePagedList } from '@/features/teacher/ui/usePagedList';
import { brand, categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import {
  BRAND,
  Footnote,
  GradeRing,
  PresenceTag,
  presenceMeta,
  Row3D,
} from '../components/AdminParts';
import type { TeacherActivityKind } from '../data/adminContract';
import { useAdminPortal } from '../data/AdminPortalData';
import type { AdminEvaluationsFilter, AdminStatsPeriod, TeacherFileTab } from '../ui/navigation';
import {
  byId,
  displayTitle,
  loadLabels,
  loadLevel,
  NEEDS_ATTENTION,
  periodStartOf,
  RECURRENT_MIN,
  statsPeriodLabels,
  studentsOf,
  teacherMetrics,
} from '../ui/selectors';

import type { AdminScreenProps } from './AdminPortalScreen';

const PERIODS: AdminStatsPeriod[] = ['today', 'week', 'month', 'current'];
const PAGE = 10;

const ACTIVITY_VISUAL: Record<
  TeacherActivityKind,
  { icon: typeof LogIn; tone: keyof typeof status }
> = {
  ATTENTION_END: { icon: CircleCheck, tone: 'learning' },
  ATTENTION_START: { icon: Headset, tone: 'attention' },
  REVIEW: { icon: PencilLine, tone: 'practicing' },
  SESSION: { icon: LogIn, tone: 'idle' },
};

const fmtMinutes = (value?: number) => (value === undefined ? '—' : duration(Math.round(value)));

/**
 * Expediente del docente: cabecera con estado y carga, indicadores operativos del periodo
 * elegido (no son una calificación) y pestañas Resumen, Estudiantes, Atenciones, Evaluaciones
 * y Actividad. Una sola superficie de scroll; los listados largos crecen con «Cargar más».
 */
export function AdminTeacherFile({
  backLabel,
  navigate,
  onBack,
  params,
  teacherId,
}: AdminScreenProps & { teacherId: string }) {
  const api = useAdminPortal();
  const teacher = byId(api.teachers, teacherId);
  const [tab, setTab] = usePersistentState<TeacherFileTab>(
    `teachers.file.${teacherId}.tab`,
    params.teacherFileTab ?? 'summary',
  );
  const [period, setPeriod] = usePersistentState<AdminStatsPeriod>(
    `teachers.file.${teacherId}.period`,
    'month',
  );
  const [evalFilter, setEvalFilter] = usePersistentState<AdminEvaluationsFilter>(
    `teachers.file.${teacherId}.evals`,
    'ALL',
  );

  const students = studentsOf(api.students, teacherId).sort(
    (a, b) =>
      Number(NEEDS_ATTENTION.has(b.status)) - Number(NEEDS_ATTENTION.has(a.status)) ||
      a.name.localeCompare(b.name, 'es'),
  );
  const ids = new Set(students.map((student) => student.id));
  const requests = api.requests
    .filter(
      (request) =>
        request.teacherId === teacherId ||
        (request.status === 'PENDING' && ids.has(request.studentId)),
    )
    .sort((a, b) => {
      const rank = { ACTIVE: 0, PENDING: 1, RESOLVED: 2 } as const;
      return rank[a.status] - rank[b.status] || timeOf(b.createdAt) - timeOf(a.createdAt);
    });
  const evaluations = api.evaluations
    .filter((item) => ids.has(item.studentId))
    .sort((a, b) => timeOf(b.submittedAt) - timeOf(a.submittedAt));
  const shownEvaluations = evaluations.filter(
    (item) => evalFilter === 'ALL' || item.status === evalFilter,
  );
  const start = periodStartOf(period, api.now);
  const activity = api.teacherActivity.filter(
    (event) => event.teacherId === teacherId && (start === undefined || timeOf(event.at) >= start),
  );

  const studentList = usePagedList({
    items: students,
    pageSize: PAGE,
    resetKey: 's',
    stateKey: `teachers.file.${teacherId}.students`,
  });
  const requestList = usePagedList({
    items: requests,
    pageSize: PAGE,
    resetKey: 'r',
    stateKey: `teachers.file.${teacherId}.requests`,
  });
  const evaluationList = usePagedList({
    items: shownEvaluations,
    pageSize: PAGE,
    resetKey: evalFilter,
    stateKey: `teachers.file.${teacherId}.evaluations`,
  });
  const activityList = usePagedList({
    items: activity,
    pageSize: PAGE,
    resetKey: period,
    stateKey: `teachers.file.${teacherId}.activity`,
  });

  const back = <BackBar label={backLabel ?? 'Volver a Docentes'} onBack={onBack} />;
  if (!teacher) {
    return (
      <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
        {back}
        <Card>
          <PanelState
            message="El docente no existe."
            title="Expediente no disponible"
            visual="teacher"
          />
        </Card>
      </ScrollView>
    );
  }

  const m = teacherMetrics(api, teacherId, period);
  const level = loadLevel(m);
  const palette = status[presenceMeta[teacher.presence].color];

  const indicators = [
    { label: 'Solicitudes atendidas', palette: categories.green, value: String(m.resolved) },
    { label: 'Espera promedio', palette: BRAND, value: fmtMinutes(m.averageWait) },
    { label: 'Atención promedio', palette: status.attention, value: fmtMinutes(m.averageDuration) },
    {
      label: 'Resueltas / recibidas',
      palette: categories.green,
      value: m.resolvedRate === undefined ? '—' : `${Math.round(Math.min(100, m.resolvedRate))} %`,
    },
    { label: 'Evaluaciones revisadas', palette: categories.orange, value: String(m.reviewed) },
    { label: 'Tiempo de revisión', palette: categories.orange, value: fmtMinutes(m.averageReview) },
    { label: 'Con solicitudes recurrentes', palette: categories.red, value: String(m.recurrent) },
    { label: 'Acciones en el periodo', palette: BRAND, value: String(activity.length) },
  ];

  const summary = (
    <>
      <Block title={`Indicadores operativos · ${statsPeriodLabels[period]}`}>
        <View style={styles.grid}>
          {indicators.map((item) => (
            <View key={item.label} style={styles.gridCell}>
              <SceneFact label={item.label} palette={item.palette} value={item.value} />
            </View>
          ))}
        </View>
        <Notice icon={ShieldAlert} tone="practicing">
          Indicadores de seguimiento, no una calificación del docente. Solo son comparables con
          otros docentes en el mismo periodo y con cargas similares; un indicador compuesto requiere
          fórmulas y ponderaciones aprobadas.
        </Notice>
      </Block>
      <Block title="Actividad reciente">
        {activity.slice(0, 4).map((event) => {
          const visual = ACTIVITY_VISUAL[event.kind];
          return (
            <Row3D
              key={event.id}
              left={
                <View style={[styles.activityIcon, { backgroundColor: status[visual.tone].soft }]}>
                  <visual.icon color={status[visual.tone].ink} size={16} strokeWidth={2.4} />
                </View>
              }
              subtitle={`${event.detail ? `${event.detail} · ` : ''}${relativeTime(event.at, api.now)}`}
              title={event.title}
            />
          );
        })}
        {activity.length === 0 && <Text style={styles.muted}>Sin actividad en el periodo.</Text>}
      </Block>
    </>
  );

  const studentsTab = (
    <Block title={`Estudiantes asignados (${students.length})`}>
      {studentList.visible.map((student) => {
        const meta = statusMeta[student.status];
        return (
          <Row3D
            key={student.id}
            left={<StudentThumb size={40} tone={meta.color} />}
            onPress={() => navigate('students', { studentId: student.id })}
            right={<StatusChip short value={student.status} />}
            subtitle={`${student.connection === 'ONLINE' ? 'En línea' : 'Sin conexión'} · ${
              student.lastActivityAt
                ? relativeTime(student.lastActivityAt, api.now)
                : 'sin actividad'
            }`}
            title={student.name}
          />
        );
      })}
      {students.length === 0 && <Text style={styles.muted}>Sin estudiantes asignados.</Text>}
      <LoadMoreFooter list={studentList} noun="estudiantes" quiet />
    </Block>
  );

  const attentionTab = (
    <>
      <View style={styles.facts}>
        <SceneFact label="En espera" palette={categories.orange} value={String(m.pending)} />
        <SceneFact label="En atención" palette={status.attention} value={String(m.active)} />
        <SceneFact
          label={`Resueltas · ${statsPeriodLabels[period]}`}
          palette={categories.green}
          value={String(m.resolved)}
        />
      </View>
      <Block title="Solicitudes e historial">
        {requestList.visible.map((request) => {
          const student = byId(api.students, request.studentId);
          const meta = requestStatusMeta(request);
          const wait = minutesBetween(request.createdAt, request.startedAt ?? api.now);
          const length =
            request.startedAt && request.resolvedAt
              ? minutesBetween(request.startedAt, request.resolvedAt)
              : undefined;
          return (
            <Row3D
              key={request.id}
              onPress={() => navigate('attention', { requestId: request.id })}
              right={<Tag label={meta.label} tone={meta.color} />}
              subtitle={`${student?.name ?? 'Estudiante'} · ${dayLabel(request.createdAt, api.now)} · espera ${duration(wait)}${
                length === undefined ? '' : ` · atención ${duration(length)}`
              }`}
              title={request.topic}
            />
          );
        })}
        {requests.length === 0 && <Text style={styles.muted}>Sin solicitudes.</Text>}
        <LoadMoreFooter list={requestList} noun="solicitudes" quiet />
      </Block>
    </>
  );

  const evaluationsTab = (
    <>
      <SegmentedTabs
        accessibilityLabel="Filtrar evaluaciones"
        fill
        onChange={setEvalFilter}
        options={(['ALL', 'AI_GRADED', 'REVIEW_REQUESTED', 'TEACHER_CORRECTED'] as const).map(
          (key) => ({
            count:
              key === 'ALL'
                ? evaluations.length
                : evaluations.filter((item) => item.status === key).length,
            key,
            label: key === 'ALL' ? 'Todas' : evaluationStatusMeta[key].short,
          }),
        )}
        value={evalFilter}
      />
      <Block title="Evaluaciones de sus estudiantes">
        {evaluationList.visible.map((evaluation) => {
          const meta = evaluationStatusMeta[evaluation.status];
          return (
            <Row3D
              key={evaluation.id}
              left={<GradeRing value={evaluation.effectiveGrade} />}
              onPress={() => navigate('evaluations', { evaluationId: evaluation.id })}
              right={<Tag icon={meta.icon} label={meta.short} tone={meta.color} />}
              subtitle={`${byId(api.students, evaluation.studentId)?.name ?? 'Estudiante'} · ${shortDate(evaluation.submittedAt)}${
                evaluation.corrections.length
                  ? ` · IA ${evaluation.aiGrade ?? '—'} → ${evaluation.effectiveGrade ?? '—'}`
                  : ''
              }`}
              title={displayTitle(evaluation)}
            />
          );
        })}
        {shownEvaluations.length === 0 && (
          <Text style={styles.muted}>Sin evaluaciones para este filtro.</Text>
        )}
        <LoadMoreFooter list={evaluationList} noun="evaluaciones" quiet />
      </Block>
    </>
  );

  const activityTab = (
    <Block title={`Actividad en la plataforma · ${statsPeriodLabels[period]}`}>
      {activityList.visible.map((event) => {
        const visual = ACTIVITY_VISUAL[event.kind];
        return (
          <Row3D
            key={event.id}
            left={
              <View style={[styles.activityIcon, { backgroundColor: status[visual.tone].soft }]}>
                <visual.icon color={status[visual.tone].ink} size={16} strokeWidth={2.4} />
              </View>
            }
            onPress={
              event.studentId
                ? () => navigate('students', { studentId: event.studentId })
                : undefined
            }
            subtitle={`${event.detail ? `${event.detail} · ` : ''}${dayLabel(event.at, api.now)}, ${relativeTime(event.at, api.now)}`}
            title={event.title}
          />
        );
      })}
      {activity.length === 0 && <Text style={styles.muted}>Sin actividad en el periodo.</Text>}
      <LoadMoreFooter list={activityList} noun="eventos" quiet />
      <Footnote>
        Solo acciones registradas en la plataforma: inicios de sesión, atenciones y correcciones de
        nota.
      </Footnote>
    </Block>
  );

  const content = {
    activity: activityTab,
    attention: attentionTab,
    evaluations: evaluationsTab,
    students: studentsTab,
    summary,
  }[tab];

  return (
    <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
      {back}
      <Card style={styles.header}>
        <DetailBanner
          clay={{ kind: 'teacher', palette }}
          height={88}
          pill={{ color: brand.blueDeep, label: teacher.subjects.join(' · ') || 'Docente' }}
          uid={`adt-${teacher.id}`}
        />
        <View style={styles.headText}>
          <Text style={styles.name}>{teacher.name}</Text>
          <View style={styles.headTags}>
            <PresenceTag value={teacher.presence} />
            <Tag label={loadLabels[level]} tone={level === 'high' ? 'waiting' : undefined} />
            <Text style={styles.muted}>
              Última actividad:{' '}
              {teacher.lastActivityAt ? relativeTime(teacher.lastActivityAt, api.now) : 'sin datos'}
            </Text>
          </View>
        </View>
        <View style={styles.facts}>
          <SceneFact label="Estudiantes asignados" palette={BRAND} value={String(m.students)} />
          <SceneFact
            label="Requieren atención"
            palette={categories.red}
            value={String(m.needAttention)}
          />
          <SceneFact
            label="Atenciones pendientes"
            palette={categories.orange}
            value={String(m.pending)}
          />
          <SceneFact
            label="Evaluaciones en revisión"
            palette={status.ai}
            value={String(m.inReview)}
          />
        </View>
      </Card>

      <View style={styles.toolbar}>
        <SegmentedTabs
          accessibilityLabel="Secciones del expediente"
          onChange={setTab}
          options={[
            { key: 'summary', label: 'Resumen' },
            { count: students.length, key: 'students', label: 'Estudiantes' },
            { count: requests.length, key: 'attention', label: 'Atenciones' },
            { count: evaluations.length, key: 'evaluations', label: 'Evaluaciones' },
            { key: 'activity', label: 'Actividad' },
          ]}
          value={tab}
        />
        <SegmentedTabs
          accessibilityLabel="Periodo de los indicadores"
          onChange={setPeriod}
          options={PERIODS.map((key) => ({ key, label: statsPeriodLabels[key] }))}
          value={period}
        />
      </View>
      <Card style={styles.content}>{content}</Card>
      {m.recurrent > 0 && tab === 'summary' && (
        <Footnote>
          Solicitud recurrente = {RECURRENT_MIN} o más solicitudes del mismo estudiante en el
          periodo (criterio provisional).
        </Footnote>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1 },
  header: { gap: 12, padding: 12 },
  headText: { gap: 2, paddingHorizontal: 6 },
  headTags: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  name: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 22, letterSpacing: -0.4 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  facts: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: 2 },
  toolbar: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  content: { gap: spacing.md, padding: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  gridCell: { flexBasis: '23%', flexGrow: 1, minWidth: 170 },
  activityIcon: {
    alignItems: 'center',
    borderRadius: radius.chip,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
});
