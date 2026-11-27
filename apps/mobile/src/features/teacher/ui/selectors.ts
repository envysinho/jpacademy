/**
 * Derivaciones de presentación del portal docente: todas las cifras salen del estado común
 * (nunca se escriben a mano por pantalla). Al integrar, si Codex publica selectores
 * equivalentes en `features/teacher/data/`, estas funciones delegan en ellos.
 */
import type {
  Appointment,
  HelpRequest,
  StudentRecord,
  TeacherPortalApi,
  TimelineEvent,
} from './portalContract';
import { minutesBetween, timeOf } from './time';

/**
 * Promedio del grupo = media de las notas vigentes de todas las evaluaciones (misma definición
 * en Inicio y Estadísticas). Sin evaluaciones → `undefined`, nunca cero.
 */
export function gradesAverage(evaluations: TeacherPortalApi['evaluations']) {
  const grades = evaluations
    .map((item) => item.effectiveGrade)
    .filter((value): value is number => value !== undefined);
  return grades.length ? grades.reduce((sum, value) => sum + value, 0) / grades.length : undefined;
}

/** Promedio sin contar a quien no tiene evaluaciones (nunca como cero). */
export function groupAverage(students: StudentRecord[]) {
  const graded = students.filter((student) => student.average !== undefined);
  if (graded.length === 0) return undefined;
  return graded.reduce((sum, student) => sum + (student.average ?? 0), 0) / graded.length;
}

export const formatGrade = (value: number) =>
  Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',');

export function pendingRequests(requests: HelpRequest[]) {
  // Orden de muestra por antigüedad: no implica FIFO ni prioridad definitiva.
  return requests
    .filter((request) => request.status === 'PENDING')
    .sort((a, b) => timeOf(a.createdAt) - timeOf(b.createdAt));
}

export function resolvedRequests(requests: HelpRequest[]) {
  return requests
    .filter((request) => request.status === 'RESOLVED')
    .sort((a, b) => timeOf(b.resolvedAt) - timeOf(a.resolvedAt));
}

export function homeMetrics(api: Pick<TeacherPortalApi, 'evaluations' | 'requests' | 'students'>) {
  const { evaluations, requests, students } = api;
  return {
    average: gradesAverage(evaluations),
    gradedCount: students.filter((student) => student.average !== undefined).length,
    intervention: students.filter((student) => student.status === 'NEEDS_INTERVENTION').length,
    online: students.filter((student) => student.connection === 'ONLINE').length,
    pending: pendingRequests(requests).length,
    total: students.length,
  };
}

/** Alumnos que requieren atención: intervención primero, luego esperando ayuda. */
export function studentsNeedingAttention(students: StudentRecord[]) {
  const rank = { NEEDS_INTERVENTION: 0, WAITING_HELP: 1 } as const;
  return students
    .filter(
      (student) => student.status === 'NEEDS_INTERVENTION' || student.status === 'WAITING_HELP',
    )
    .sort(
      (a, b) =>
        rank[a.status as keyof typeof rank] - rank[b.status as keyof typeof rank] ||
        timeOf(a.lastActivityAt) - timeOf(b.lastActivityAt),
    );
}

export const studentById = (students: StudentRecord[], id?: string) =>
  students.find((student) => student.id === id);

export function openRequestFor(requests: HelpRequest[], studentId: string) {
  return requests.find(
    (request) =>
      request.studentId === studentId &&
      (request.status === 'PENDING' || request.status === 'ACTIVE'),
  );
}

export function requestsFor(requests: HelpRequest[], studentId: string) {
  return requests
    .filter((request) => request.studentId === studentId)
    .sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt));
}

export function timelineFor(timeline: TimelineEvent[], studentId?: string) {
  return timeline
    .filter((event) => !studentId || event.studentId === studentId)
    .sort((a, b) => timeOf(b.at) - timeOf(a.at));
}

export function waitingMinutes(request: HelpRequest, now: string) {
  return minutesBetween(request.createdAt, request.startedAt ?? now);
}

export function attentionMinutes(request: HelpRequest, now: string) {
  if (!request.startedAt) return undefined;
  return minutesBetween(request.startedAt, request.resolvedAt ?? now);
}

export function upcomingAppointments(appointments: Appointment[], now: string) {
  return appointments
    .filter(
      (item) => item.status === 'SCHEDULED' && timeOf(item.startsAt) >= timeOf(now) - 3600_000,
    )
    .sort((a, b) => timeOf(a.startsAt) - timeOf(b.startsAt));
}

/** «Carpeta 3 · izquierda» a partir del asiento. */
export function seatLabel(
  student: Pick<StudentRecord, 'classroomId' | 'seatId'>,
  classrooms: TeacherPortalApi['classrooms'],
) {
  const room = classrooms.find((item) => item.id === student.classroomId);
  const desk = room?.desks.find((item) => student.seatId && item.seatIds.includes(student.seatId));
  if (!room) return 'Sin aula asignada';
  if (!desk || !student.seatId) return `${room.name} · sin asiento`;
  const side = desk.seatIds[0] === student.seatId ? 'izquierda' : 'derecha';
  return `${room.name} · ${desk.label} · ${side}`;
}
