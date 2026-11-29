/**
 * Métricas de Estadísticas derivadas del estado demo común (store de Codex + adaptador de la
 * UI). La vista general y las vistas analíticas llaman a `computeStats` con el mismo alcance
 * (modalidad + periodo), así que todas las cifras coinciden. Ninguna fórmula es definitiva:
 * promedio, aprobación, espera y duración se aprobarán en diciembre.
 *
 * Reglas de presentación:
 * - Académicas: solo evaluaciones de estudiantes asignados; pendientes ≠ desaprobadas; sin nota
 *   → no cuenta (nunca como cero).
 * - Operativas: solo atenciones de este docente. Espera = llegada → inicio (las que aún no se
 *   iniciaron se informan aparte). Duración = inicio → cierre (la activa no cuenta).
 */
import { PROVISIONAL_PASSING_GRADE } from '@/features/dashboard/data/studentSelectors';

import type { StatsModality, StatsPeriod } from './navigation';
import type { HelpRequest, StudentRecord, TeacherPortalApi } from './portalContract';
import { minutesBetween, shortDate, timeOf, toAcademyIso } from './time';

export const PASSING_GRADE = PROVISIONAL_PASSING_GRADE;

export const periodLabels: Record<StatsPeriod, string> = {
  current: 'Periodo actual',
  month: 'Este mes',
  today: 'Hoy',
  week: 'Esta semana',
};

export const modalityLabels: Record<StatsModality, string> = {
  REINFORCEMENT: 'Reforzamiento',
  SCHOOL_SUPPORT: 'Acompañamiento',
  all: 'Todas las modalidades',
};

const DAY_MS = 86_400_000;

/** Inicio del periodo en la hora de la academia (`now` lleva su desplazamiento). */
export function periodStart(period: StatsPeriod, now: string): number | undefined {
  const offset = now.slice(19) || '-05:00';
  const date = now.slice(0, 10);
  const startOfDay = Date.parse(`${date}T00:00:00${offset}`);
  if (period === 'today') return startOfDay;
  if (period === 'week') {
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    return startOfDay - ((weekday + 6) % 7) * DAY_MS;
  }
  if (period === 'month') return Date.parse(`${date.slice(0, 8)}01T00:00:00${offset}`);
  // «Periodo actual» = todo el periodo académico de la demo.
  return undefined;
}

const average = (values: number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined;

/**
 * Rangos de notas sin huecos ni solapamientos para notas decimales:
 * [0, 11) · [11, 14) · [14, 17) · [17, 20].
 */
export const GRADE_BUCKETS = [
  { label: '0 a < 11', max: 11, min: 0 },
  { label: '11 a < 14', max: 14, min: 11 },
  { label: '14 a < 17', max: 17, min: 14 },
  { label: '17 a 20', max: 20.0001, min: 17 },
] as const;

/** Día en la hora de la academia (el servicio demo escribe algunas fechas en UTC). */
const dayKey = (iso: string) => toAcademyIso(Date.parse(iso)).slice(0, 10);

export type SubjectStat = { average: number; count: number; subject: string };
export type TopicStat = {
  count: number;
  studentIds: string[];
  subject: string;
  topic: string;
};

export function computeStats(
  api: Pick<
    TeacherPortalApi,
    'activeRequest' | 'evaluations' | 'now' | 'requests' | 'students' | 'teacher'
  >,
  scope: { modality: StatsModality; period: StatsPeriod },
) {
  const start = periodStart(scope.period, api.now);
  const inPeriod = (iso?: string) => start === undefined || (!!iso && timeOf(iso) >= start);

  const students = api.students.filter(
    (student) => scope.modality === 'all' || student.modality === scope.modality,
  );
  const ids = new Set(students.map((student) => student.id));

  // ── Académicas ────────────────────────────────────────────────────────────
  const evaluations = api.evaluations.filter(
    (item) => ids.has(item.studentId) && inPeriod(item.submittedAt),
  );
  const graded = evaluations.filter((item) => item.effectiveGrade !== undefined);
  const grades = graded.map((item) => item.effectiveGrade ?? 0);
  const approved = grades.filter((value) => value >= PASSING_GRADE).length;

  const byStudent = new Map<string, number[]>();
  graded.forEach((item) =>
    byStudent.set(item.studentId, [
      ...(byStudent.get(item.studentId) ?? []),
      item.effectiveGrade ?? 0,
    ]),
  );
  const studentAverages = [...byStudent.entries()].map(([id, values]) => ({
    average: average(values) ?? 0,
    id,
  }));

  const distribution = GRADE_BUCKETS.map((bucket) => ({
    count: grades.filter((value) => value >= bucket.min && value < bucket.max).length,
    label: bucket.label,
  }));

  const byDay = new Map<string, number[]>();
  graded.forEach((item) => {
    const key = dayKey(item.submittedAt);
    byDay.set(key, [...(byDay.get(key) ?? []), item.effectiveGrade ?? 0]);
  });
  // Solo días con datos (no se extrapolan días sin evaluaciones).
  const evolution = [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, values]) => ({
      average: average(values) ?? 0,
      count: values.length,
      label: shortDate(`${day}T12:00:00-05:00`),
    }));

  const subjectMap = new Map<string, number[]>();
  graded.forEach((item) => {
    const subject = item.topic.split(' · ')[0];
    subjectMap.set(subject, [...(subjectMap.get(subject) ?? []), item.effectiveGrade ?? 0]);
  });
  const subjects: SubjectStat[] = [...subjectMap.entries()]
    .map(([subject, values]) => ({ average: average(values) ?? 0, count: values.length, subject }))
    .sort((a, b) => b.average - a.average || a.subject.localeCompare(b.subject, 'es'));

  // Señales orientativas (no diagnósticos): promedio del periodo por debajo del umbral.
  const reinforcementSignals = studentAverages
    .filter((item) => item.average < PASSING_GRADE)
    .sort((a, b) => a.average - b.average)
    .map((item) => ({
      average: item.average,
      student: students.find((student) => student.id === item.id) as StudentRecord,
    }))
    .filter((item) => item.student);

  // ── Operativas (solo atenciones de este docente) ─────────────────────────
  const mine = (request: HelpRequest) => !request.teacherId || request.teacherId === api.teacher.id;
  const requests = api.requests.filter(
    (item) => ids.has(item.studentId) && inPeriod(item.createdAt),
  );
  const closed = requests.filter((item) => item.status === 'RESOLVED' && mine(item));
  const resolvedOutcome = closed.filter((item) => item.outcome !== 'FOLLOW_UP').length;
  const started = requests.filter((item) => item.startedAt && mine(item));
  const waits = started.map((item) =>
    minutesBetween(item.createdAt, item.startedAt ?? item.createdAt),
  );
  const notStarted = requests.filter((item) => item.status === 'PENDING').length;
  const durations = closed
    .filter((item) => item.startedAt && item.resolvedAt)
    .map((item) => minutesBetween(item.startedAt ?? '', item.resolvedAt ?? ''));
  const attendedStudents = new Set(closed.map((item) => item.studentId)).size;

  const topicMap = new Map<string, TopicStat>();
  requests.forEach((item) => {
    const current = topicMap.get(item.topic) ?? {
      count: 0,
      studentIds: [],
      subject: item.subject,
      topic: item.topic,
    };
    current.count += 1;
    if (!current.studentIds.includes(item.studentId)) current.studentIds.push(item.studentId);
    topicMap.set(item.topic, current);
  });
  const topics = [...topicMap.values()].sort(
    (a, b) => b.count - a.count || a.topic.localeCompare(b.topic, 'es'),
  );

  const closedByDay = new Map<string, { count: number; durations: number[] }>();
  closed.forEach((item) => {
    if (!item.resolvedAt) return;
    const key = dayKey(item.resolvedAt);
    const current = closedByDay.get(key) ?? { count: 0, durations: [] };
    current.count += 1;
    if (item.startedAt) current.durations.push(minutesBetween(item.startedAt, item.resolvedAt));
    closedByDay.set(key, current);
  });
  const attentionsByDay = [...closedByDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, value]) => ({
      averageDuration: average(value.durations),
      count: value.count,
      label: shortDate(`${day}T12:00:00-05:00`),
    }));

  return {
    academic: {
      approvalRate: grades.length ? (approved / grades.length) * 100 : undefined,
      approved,
      average: average(grades),
      averageByStudent: average(studentAverages.map((item) => item.average)),
      distribution,
      evaluated: byStudent.size,
      evaluations: evaluations.length,
      evolution,
      graded: grades.length,
      reinforcementSignals,
      subjects,
    },
    operational: {
      active: api.activeRequest && ids.has(api.activeRequest.studentId) ? 1 : 0,
      attendedStudents,
      attentionsByDay,
      averageDuration: average(durations),
      averageWait: average(waits),
      closed: closed.length,
      durationSample: durations.length,
      notStarted,
      requests: requests.length,
      resolvedOutcome,
      topics,
      waitSample: waits.length,
    },
    students,
  };
}

export type Stats = ReturnType<typeof computeStats>;

/** «13,9», «85 %». */
export const formatPercent = (value: number) => `${Math.round(value)} %`;
