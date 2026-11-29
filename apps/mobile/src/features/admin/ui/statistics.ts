/**
 * Estadísticas globales del administrador. La parte académica reutiliza `computeStats` del
 * portal docente (mismas definiciones: nota vigente, aprobación ≥ 11 provisional, sin nota no
 * cuenta como cero); la operativa se calcula aquí con alcance de toda la academia.
 *
 * Reforzamiento y acompañamiento escolar se calculan por separado: no se mezclan métricas de
 * avance curricular con métricas de acompañamiento.
 */
import { computeStats } from '@/features/teacher/ui/statistics';
import { minutesBetween, timeOf } from '@/features/teacher/ui/time';

import type { AdminPortalApi, AdminStudent, Modality } from '../data/adminContract';

import type { AdminStatsPeriod, ModalityFilter, TeacherFilter } from './navigation';
import {
  average,
  NEEDS_ATTENTION,
  PASSING_GRADE,
  periodStartOf,
  RECURRENT_MIN,
  subjectOf,
} from './selectors';

export type AdminScope = {
  modality: ModalityFilter;
  period: AdminStatsPeriod;
  subject?: string;
  teacher: TeacherFilter;
};

/** Progreso sostenido (provisional): promedio ≥ 14 con 2 o más evaluaciones en el periodo. */
export const SUSTAINED_AVERAGE = 14;

export function scopeStudents(
  api: AdminPortalApi,
  scope: Pick<AdminScope, 'modality' | 'teacher'>,
) {
  return api.students.filter(
    (student) =>
      (scope.modality === 'all' || student.modality === scope.modality) &&
      (scope.teacher === 'all' ||
        (scope.teacher === 'none' ? !student.teacherId : student.teacherId === scope.teacher)),
  );
}

export function computeAdminStats(api: AdminPortalApi, scope: AdminScope) {
  const students = scopeStudents(api, scope);
  const ids = new Set(students.map((student) => student.id));
  const start = periodStartOf(scope.period, api.now);
  const inPeriod = (iso?: string) => start === undefined || (!!iso && timeOf(iso) >= start);
  const evaluations = api.evaluations.filter(
    (item) => ids.has(item.studentId) && (!scope.subject || subjectOf(item) === scope.subject),
  );

  // ── Académicas (definiciones del portal docente) ──────────────────────────
  const base = computeStats(
    {
      activeRequest: undefined,
      evaluations,
      now: api.now,
      requests: api.requests.filter((item) => ids.has(item.studentId)),
      students,
      teacher: { available: true, displayName: 'Administración', id: '__admin__' },
    },
    { modality: 'all', period: scope.period },
  );

  const periodEvaluations = evaluations.filter((item) => inPeriod(item.submittedAt));
  const byStudent = new Map<string, number[]>();
  periodEvaluations.forEach((item) => {
    if (item.effectiveGrade === undefined) return;
    byStudent.set(item.studentId, [...(byStudent.get(item.studentId) ?? []), item.effectiveGrade]);
  });
  const sustained = [...byStudent.entries()].filter(
    ([, values]) => values.length >= 2 && (average(values) ?? 0) >= SUSTAINED_AVERAGE,
  ).length;
  const followUp = students
    .map((student) => ({ average: average(byStudent.get(student.id) ?? []), student }))
    .filter(
      (item) =>
        (item.average !== undefined && item.average < PASSING_GRADE) ||
        NEEDS_ATTENTION.has(item.student.status),
    )
    .sort((a, b) => (a.average ?? 99) - (b.average ?? 99));
  const activeStudents = students.filter(
    (student) => student.connection === 'ONLINE' || inPeriod(student.lastActivityAt),
  ).length;

  // Temas con mayor dificultad: menor promedio (mínimo 2 notas), una solicitud no confirma nada.
  const topicGrades = new Map<string, { subject: string; values: number[] }>();
  periodEvaluations.forEach((item) => {
    if (item.effectiveGrade === undefined) return;
    const topic = item.topic.split(' · ').slice(1).join(' · ') || item.topic;
    const current = topicGrades.get(topic) ?? { subject: subjectOf(item), values: [] };
    current.values.push(item.effectiveGrade);
    topicGrades.set(topic, current);
  });
  const hardTopics = [...topicGrades.entries()]
    .filter(([, value]) => value.values.length >= 2)
    .map(([topic, value]) => ({
      average: average(value.values) ?? 0,
      count: value.values.length,
      subject: value.subject,
      topic,
    }))
    .sort((a, b) => a.average - b.average)
    .slice(0, 6);

  // ── Operativas (toda la academia) ─────────────────────────────────────────
  const requests = api.requests.filter(
    (item) => ids.has(item.studentId) && inPeriod(item.createdAt),
  );
  const resolved = requests.filter((item) => item.status === 'RESOLVED');
  const waits = requests
    .filter((item) => item.startedAt)
    .map((item) => minutesBetween(item.createdAt, item.startedAt ?? item.createdAt));
  const durations = resolved
    .filter((item) => item.startedAt && item.resolvedAt)
    .map((item) => minutesBetween(item.startedAt ?? '', item.resolvedAt ?? ''));
  const pendingNow = api.requests.filter(
    (item) => item.status === 'PENDING' && ids.has(item.studentId),
  ).length;

  const load = api.teachers
    .map((teacher) => {
      const own = requests.filter((item) => item.teacherId === teacher.id);
      const waiting = api.requests.filter(
        (item) =>
          item.status === 'PENDING' &&
          ids.has(item.studentId) &&
          students.find((student) => student.id === item.studentId)?.teacherId === teacher.id,
      ).length;
      return {
        assigned: students.filter((student) => student.teacherId === teacher.id).length,
        averageWait: average(
          own
            .filter((item) => item.startedAt)
            .map((item) => minutesBetween(item.createdAt, item.startedAt ?? '')),
        ),
        resolved: own.filter((item) => item.status === 'RESOLVED').length,
        teacher,
        waiting,
      };
    })
    .filter((item) => scope.teacher === 'all' || item.teacher.id === scope.teacher);

  const perStudent = new Map<string, number>();
  requests.forEach((item) =>
    perStudent.set(item.studentId, (perStudent.get(item.studentId) ?? 0) + 1),
  );
  const recurrentStudents = [...perStudent.entries()]
    .filter(([, count]) => count >= RECURRENT_MIN)
    .map(([id, count]) => ({
      count,
      student: students.find((student) => student.id === id) as AdminStudent,
    }))
    .filter((item) => item.student)
    .sort((a, b) => b.count - a.count);

  return {
    academic: { ...base.academic, activeStudents, followUp, hardTopics, sustained },
    operational: {
      averageDuration: average(durations),
      averageWait: average(waits),
      durationSample: durations.length,
      load,
      pendingNow,
      received: requests.length,
      recurrentStudents,
      resolved: resolved.length,
      topics: base.operational.topics,
      waitSample: waits.length,
    },
    students,
  };
}

/** Reforzamiento: avance por curso (media del avance de los estudiantes en cada curso). */
export function courseProgress(students: AdminStudent[]) {
  const map = new Map<string, number[]>();
  students.forEach((student) =>
    student.courses?.forEach((course) =>
      map.set(course.title, [...(map.get(course.title) ?? []), course.progress]),
    ),
  );
  return [...map.entries()]
    .map(([title, values]) => ({ average: average(values) ?? 0, students: values.length, title }))
    .sort((a, b) => b.average - a.average);
}

/** Acompañamiento escolar: tareas, temas, sesiones y materias con más actividad. */
export function schoolSupportFigures(
  api: AdminPortalApi,
  students: AdminStudent[],
  period: AdminStatsPeriod,
) {
  const start = periodStartOf(period, api.now);
  const inPeriod = (iso?: string) => start === undefined || (!!iso && timeOf(iso) >= start);
  const ids = new Set(students.map((student) => student.id));
  const evaluations = api.evaluations.filter(
    (item) => ids.has(item.studentId) && inPeriod(item.submittedAt),
  );
  const submitted = students.reduce(
    (sum, student) =>
      sum + student.pendingTasks.filter((task) => task.status === 'SUBMITTED').length,
    0,
  );
  const pending = students.reduce(
    (sum, student) => sum + student.pendingTasks.filter((task) => task.status === 'PENDING').length,
    0,
  );
  const topics = students.flatMap((student) =>
    (student.schoolTopics ?? []).filter((topic) => inPeriod(topic.lastAt)),
  );
  const sessions = topics.reduce((sum, topic) => sum + topic.sessions, 0);
  const bySubject = new Map<string, number>();
  topics.forEach((topic) =>
    bySubject.set(topic.subject, (bySubject.get(topic.subject) ?? 0) + topic.sessions),
  );
  const subjects = [...bySubject.entries()]
    .map(([subject, value]) => ({ subject, value }))
    .sort((a, b) => b.value - a.value);
  const topTopics = [...topics].sort((a, b) => b.sessions - a.sessions).slice(0, 6);
  return {
    pending,
    resolved: evaluations.length + submitted,
    sessions,
    subjects,
    topics: topics.length,
    topTopics,
  };
}

export const modalityOf = (filter: ModalityFilter): Modality | undefined =>
  filter === 'all' ? undefined : filter;
