/**
 * Derivaciones globales del panel de administrador. Todas las cifras salen del estado demo
 * común (`AdminPortalApi`); ninguna se escribe a mano por pantalla.
 *
 * Los indicadores de docentes son **operativos** (no califican al docente) y se miden siempre
 * en el mismo periodo para que sean comparables (especificación §5.4).
 */
import { PROVISIONAL_PASSING_GRADE } from '@/features/dashboard/data/studentSelectors';
import type { HelpRequest } from '@/features/teacher/ui/portalContract';
import { minutesBetween, timeOf } from '@/features/teacher/ui/time';

import type { AdminPortalApi, AdminStudent, AdminTeacher, Evaluation } from '../data/adminContract';

import { aiRange, costOf, inRange, rateTable } from './aiUsage';
import type { AdminNavigate, AdminParams, AdminSection, AdminStatsPeriod } from './navigation';

export const PASSING_GRADE = PROVISIONAL_PASSING_GRADE;
const DAY_MS = 86_400_000;

const normalizeText = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const normalize = normalizeText;

export const average = (values: number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined;

/** Necesita intervención o ayuda: espera ayuda, requiere intervención o está en atención. */
export const NEEDS_ATTENTION = new Set(['NEEDS_INTERVENTION', 'WAITING_HELP', 'IN_ATTENTION']);

export const byId = <T extends { id: string }>(items: T[], id?: string) =>
  id ? items.find((item) => item.id === id) : undefined;

export const teacherName = (teachers: AdminTeacher[], id?: string) =>
  byId(teachers, id)?.name ?? 'Sin docente asignado';

export const studentsOf = (students: AdminStudent[], teacherId: string) =>
  students.filter((student) => student.teacherId === teacherId);

/** Docente responsable de una solicitud: quien la tomó o, si sigue en espera, el asignado. */
export function responsibleOf(request: HelpRequest, students: AdminStudent[]) {
  return request.teacherId ?? byId(students, request.studentId)?.teacherId;
}

/** Docente responsable de una evaluación: el asignado al estudiante. */
export const evaluationTeacher = (evaluation: Evaluation, students: AdminStudent[]) =>
  byId(students, evaluation.studentId)?.teacherId;

export const subjectOf = (evaluation: Evaluation) => evaluation.topic.split(' · ')[0] ?? '';
export const topicOnly = (evaluation: Evaluation) =>
  evaluation.topic.split(' · ').slice(1).join(' · ') || evaluation.topic;
export const displayTitle = (evaluation: Evaluation) =>
  evaluation.title.replace(/^Evaluación:\s*/i, '');

export function pendingRequests(requests: HelpRequest[]) {
  return requests
    .filter((request) => request.status === 'PENDING')
    .sort((a, b) => timeOf(a.createdAt) - timeOf(b.createdAt));
}

export const activeRequests = (requests: HelpRequest[]) =>
  requests
    .filter((request) => request.status === 'ACTIVE')
    .sort((a, b) => timeOf(a.startedAt) - timeOf(b.startedAt));

export const resolvedRequests = (requests: HelpRequest[]) =>
  requests
    .filter((request) => request.status === 'RESOLVED')
    .sort((a, b) => timeOf(b.resolvedAt) - timeOf(a.resolvedAt));

/** Inicio del periodo (hora de la academia); «periodo actual» = todo el periodo de la demo. */
export function periodStartOf(period: AdminStatsPeriod, now: string): number | undefined {
  const offset = now.slice(19) || '-05:00';
  const date = now.slice(0, 10);
  const startOfDay = Date.parse(`${date}T00:00:00${offset}`);
  if (period === 'today') return startOfDay;
  if (period === 'week') {
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    return startOfDay - ((weekday + 6) % 7) * DAY_MS;
  }
  if (period === 'month') return Date.parse(`${date.slice(0, 8)}01T00:00:00${offset}`);
  return undefined;
}

export const statsPeriodLabels: Record<AdminStatsPeriod, string> = {
  current: 'Periodo actual',
  month: 'Este mes',
  today: 'Hoy',
  week: 'Esta semana',
};

/** Solicitudes del mismo estudiante en el periodo (≥ 3 = recurrente, criterio provisional). */
export const RECURRENT_MIN = 3;

/**
 * Indicadores operativos de un docente en un periodo. Espera = llegada → inicio; atención =
 * inicio → cierre (la activa no cuenta). Tiempo de revisión = entrega → corrección.
 */
export function teacherMetrics(
  api: Pick<AdminPortalApi, 'evaluations' | 'now' | 'requests' | 'students'>,
  teacherId: string,
  period: AdminStatsPeriod = 'month',
) {
  const start = periodStartOf(period, api.now);
  const inPeriod = (iso?: string) => start === undefined || (!!iso && timeOf(iso) >= start);
  const students = studentsOf(api.students, teacherId);
  const ids = new Set(students.map((student) => student.id));
  const pending = api.requests.filter(
    (request) => request.status === 'PENDING' && ids.has(request.studentId),
  );
  const active = api.requests.filter(
    (request) => request.status === 'ACTIVE' && request.teacherId === teacherId,
  );
  const own = api.requests.filter((request) => request.teacherId === teacherId);
  const resolved = own.filter(
    (request) => request.status === 'RESOLVED' && inPeriod(request.resolvedAt),
  );
  const received = api.requests.filter(
    (request) => ids.has(request.studentId) && inPeriod(request.createdAt),
  );
  const waits = own
    .filter((request) => request.startedAt && inPeriod(request.createdAt))
    .map((request) => minutesBetween(request.createdAt, request.startedAt ?? request.createdAt));
  const durations = resolved
    .filter((request) => request.startedAt && request.resolvedAt)
    .map((request) => minutesBetween(request.startedAt ?? '', request.resolvedAt ?? ''));

  const reviews = api.evaluations.flatMap((evaluation) =>
    evaluation.corrections
      .filter((correction) => correction.teacherId === teacherId && inPeriod(correction.at))
      .map((correction) => minutesBetween(evaluation.submittedAt, correction.at)),
  );
  const inReview = api.evaluations.filter(
    (evaluation) => evaluation.status === 'REVIEW_REQUESTED' && ids.has(evaluation.studentId),
  );

  const perStudent = new Map<string, number>();
  received.forEach((request) =>
    perStudent.set(request.studentId, (perStudent.get(request.studentId) ?? 0) + 1),
  );
  const recurrent = [...perStudent.entries()].filter(([, count]) => count >= RECURRENT_MIN);

  return {
    active: active.length,
    averageDuration: average(durations),
    averageReview: average(reviews),
    averageWait: average(waits),
    durationSample: durations.length,
    inReview: inReview.length,
    needAttention: students.filter((student) => NEEDS_ATTENTION.has(student.status)).length,
    pending: pending.length,
    received: received.length,
    recurrent: recurrent.length,
    resolved: resolved.length,
    resolvedRate: received.length ? (resolved.length / received.length) * 100 : undefined,
    reviewed: reviews.length,
    students: students.length,
    waitSample: waits.length,
  };
}

export type TeacherMetrics = ReturnType<typeof teacherMetrics>;

/**
 * Nivel de carga orientativo (umbral provisional, sin regla aprobada): alta con 3 o más
 * solicitudes en espera o abiertas sobre una cuarta parte de sus estudiantes.
 */
export function loadLevel(metrics: Pick<TeacherMetrics, 'active' | 'pending' | 'students'>) {
  const open = metrics.pending + metrics.active;
  if (open === 0) return 'none' as const;
  if (metrics.pending >= 3 || (metrics.students > 0 && open / metrics.students >= 0.25)) {
    return 'high' as const;
  }
  return 'normal' as const;
}

export const loadLabels = { high: 'Carga alta', none: 'Sin solicitudes', normal: 'Carga normal' };

// ── Alertas del Inicio ──────────────────────────────────────────────────────

export type AdminAlert = {
  detail: string;
  id: string;
  kind: 'student' | 'teacher' | 'evaluation' | 'ai' | 'operation';
  /** Orden: mayor = más relevante. */
  rank: number;
  target: { params: AdminParams; section: AdminSection };
  title: string;
  tone: 'intervention' | 'waiting' | 'ai' | 'practicing';
};

/** Evaluaciones en revisión desde hace más de este número de días (criterio provisional). */
export const STALE_REVIEW_DAYS = 3;

export function adminAlerts(api: AdminPortalApi): AdminAlert[] {
  const alerts: AdminAlert[] = [];
  const now = Date.parse(api.now);

  // Estudiantes que acumulan solicitudes (últimos 10 días, incluidas las abiertas).
  const recentStart = now - 10 * DAY_MS;
  const counts = new Map<string, number>();
  api.requests.forEach((request) => {
    if (timeOf(request.createdAt) < recentStart) return;
    counts.set(request.studentId, (counts.get(request.studentId) ?? 0) + 1);
  });
  [...counts.entries()]
    .filter(([, count]) => count >= RECURRENT_MIN)
    .forEach(([studentId, count]) => {
      const student = byId(api.students, studentId);
      if (!student) return;
      alerts.push({
        detail: `${count} solicitudes de ayuda en 10 días · ${teacherName(api.teachers, student.teacherId)}`,
        id: `acc-${studentId}`,
        kind: 'student',
        rank: 70 + count,
        target: { params: { studentFileTab: 'attention', studentId }, section: 'students' },
        title: `${student.name} acumula solicitudes`,
        tone: 'waiting',
      });
    });

  // Docentes con carga elevada o desconectados con solicitudes en espera.
  api.teachers.forEach((teacher) => {
    const metrics = teacherMetrics(api, teacher.id);
    if (teacher.presence === 'OFFLINE' && metrics.pending > 0) {
      alerts.push({
        detail: `${metrics.pending} ${metrics.pending === 1 ? 'solicitud espera' : 'solicitudes esperan'} y el docente figura desconectado`,
        id: `off-${teacher.id}`,
        kind: 'teacher',
        rank: 90,
        target: {
          params: { teacherFileTab: 'attention', teacherId: teacher.id },
          section: 'teachers',
        },
        title: `${teacher.name}: solicitudes sin atender`,
        tone: 'intervention',
      });
    } else if (loadLevel(metrics) === 'high') {
      alerts.push({
        detail: `${metrics.pending} en espera · ${metrics.active} en atención · ${metrics.students} estudiantes`,
        id: `load-${teacher.id}`,
        kind: 'teacher',
        rank: 80,
        target: {
          params: { teacherFileTab: 'attention', teacherId: teacher.id },
          section: 'teachers',
        },
        title: `${teacher.name} tiene carga de atención alta`,
        tone: 'waiting',
      });
    }
  });

  // Estudiantes sin docente asignado (incidencia operativa).
  const unassigned = api.students.filter((student) => !student.teacherId);
  if (unassigned.length) {
    alerts.push({
      detail: 'Recién inscritos; la asignación se definirá con los permisos del administrador',
      id: 'unassigned',
      kind: 'operation',
      rank: 60,
      target: { params: { teacherFilter: 'none' }, section: 'students' },
      title: `${unassigned.length} estudiantes sin docente asignado`,
      tone: 'practicing',
    });
  }

  // Evaluaciones que llevan demasiado tiempo en revisión.
  const stale = api.evaluations.filter(
    (evaluation) =>
      evaluation.status === 'REVIEW_REQUESTED' &&
      now - timeOf(evaluation.submittedAt) > STALE_REVIEW_DAYS * DAY_MS,
  );
  if (stale.length) {
    alerts.push({
      detail: `Revisión solicitada hace más de ${STALE_REVIEW_DAYS} días; la nota de IA sigue vigente`,
      id: 'stale-reviews',
      kind: 'evaluation',
      rank: 65,
      target: { params: { evaluationsFilter: 'REVIEW_REQUESTED' }, section: 'evaluations' },
      title: `${stale.length} evaluaciones pendientes de revisión`,
      tone: 'intervention',
    });
  }

  // Consumo de IA: último umbral del mes e incrementos inusuales.
  const range = aiRange('month', api.now);
  const threshold = api.ai.alerts.find(
    (alert) => alert.kind === 'THRESHOLD' && timeOf(alert.at) >= range.start,
  );
  if (threshold) {
    const rates = rateTable(api.ai.models);
    const spent = api.ai.events
      .filter((event) => inRange(event, range.start, range.end))
      .reduce((sum, event) => sum + costOf(event, rates), 0);
    alerts.push({
      detail: `${Math.round((spent / api.ai.budget.monthlyLimit) * 100)} % del presupuesto de referencia del mes`,
      id: 'ai-threshold',
      kind: 'ai',
      rank: threshold.level === 'critical' ? 95 : 75,
      target: { params: { aiView: 'limits' }, section: 'ai' },
      title: 'El consumo de IA se acerca al límite',
      tone: 'ai',
    });
  }
  api.ai.alerts
    .filter((alert) => alert.kind === 'SPIKE')
    .forEach((alert) => {
      const student = byId(api.students, alert.studentId);
      alerts.push({
        detail: student ? `${student.name} · últimos 3 días` : 'Últimos 3 días',
        id: alert.id,
        kind: 'ai',
        rank: 68,
        target: { params: { aiStudentId: alert.studentId, aiView: 'students' }, section: 'ai' },
        title: alert.title,
        tone: 'ai',
      });
    });

  return alerts.sort((a, b) => b.rank - a.rank);
}

/** Navega al destino de una alerta. */
export const openAlert = (navigate: AdminNavigate, alert: AdminAlert) =>
  navigate(alert.target.section, alert.target.params);

/** ¿Aprobada? Umbral provisional (11/20), igual que el portal docente. */
export const isApproved = (grade?: number) => grade !== undefined && grade >= PASSING_GRADE;
