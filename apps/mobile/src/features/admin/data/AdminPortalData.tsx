/**
 * Proveedor de datos del panel de administrador (Fase 1, solo lectura).
 *
 * Construye una única vez el estado demo global a partir de `mocks/adminDemoSeed.ts` y deriva
 * lo que en el portal docente también se deriva (mismo criterio, D-25):
 * - Estado académico: solicitud activa → «En atención»; pendiente escalada por IA → «Requiere
 *   intervención»; pendiente → «Esperando ayuda»; si no, la actividad del estudiante.
 * - Promedio: media de las notas vigentes (sin nota no cuenta como cero).
 * - Actividad docente: inicios de sesión + atenciones iniciadas/cerradas + correcciones.
 *
 * Al integrar el backend se sustituye `createAdminDemoState` por un adaptador que entregue el
 * mismo `AdminPortalApi`; las pantallas no cambian.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { AcademicStatus, HelpRequest } from '@/features/teacher/ui/portalContract';

import {
  aiBudgetSeed,
  aiEventsSeed,
  aiModelsSeed,
  appointmentsSeedAdmin,
  DEMO_NOW,
  evaluationsSeedAdmin,
  requestsSeed,
  studentDrafts,
  teacherSessionsSeed,
  teachersSeed,
  timelineSeedAdmin,
} from '../mocks/adminDemoSeed';
import { computeAiAlerts } from '../ui/aiUsage';

import type {
  AdminPortalApi,
  AdminStudent,
  AdminTeacher,
  TeacherActivityEvent,
} from './adminContract';

const DEMO_LATENCY_MS = 320;

function deriveStatus(
  base: AcademicStatus,
  requests: HelpRequest[],
  studentId: string,
): AcademicStatus {
  const open = requests.filter(
    (request) => request.studentId === studentId && request.status !== 'RESOLVED',
  );
  if (open.some((request) => request.status === 'ACTIVE')) return 'IN_ATTENTION';
  if (open.some((request) => request.reasonKind === 'AI_ESCALATION')) return 'NEEDS_INTERVENTION';
  if (open.length) return 'WAITING_HELP';
  return base;
}

function createAdminDemoState(): Omit<AdminPortalApi, 'loadState'> {
  const requests = requestsSeed;
  const evaluations = evaluationsSeedAdmin;

  const grades = new Map<string, number[]>();
  evaluations.forEach((item) => {
    if (item.effectiveGrade === undefined) return;
    grades.set(item.studentId, [...(grades.get(item.studentId) ?? []), item.effectiveGrade]);
  });

  const students: AdminStudent[] = studentDrafts.map(({ baseActivity, ...student }) => {
    const values = grades.get(student.id);
    return {
      ...student,
      average: values ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined,
      status: deriveStatus(baseActivity, requests, student.id),
    };
  });

  // Un docente con una atención activa figura como «Atendiendo» (mismo criterio del docente).
  const teachers: AdminTeacher[] = teachersSeed.map((teacher) =>
    requests.some((request) => request.status === 'ACTIVE' && request.teacherId === teacher.id)
      ? { ...teacher, presence: 'ATTENDING' }
      : teacher,
  );

  const studentName = new Map(students.map((student) => [student.id, student.name]));
  const teacherActivity: TeacherActivityEvent[] = [
    ...teacherSessionsSeed.map((session): TeacherActivityEvent => ({
      at: session.at,
      id: session.id,
      kind: 'SESSION',
      teacherId: session.teacherId,
      title: 'Inició sesión en la plataforma',
    })),
    ...requests.flatMap((request): TeacherActivityEvent[] => {
      if (!request.teacherId) return [];
      const name = studentName.get(request.studentId) ?? 'un estudiante';
      const events: TeacherActivityEvent[] = [];
      if (request.startedAt) {
        events.push({
          at: request.startedAt,
          detail: request.topic,
          id: `${request.id}-start`,
          kind: 'ATTENTION_START',
          studentId: request.studentId,
          teacherId: request.teacherId,
          title: `Tomó la solicitud de ${name}`,
        });
      }
      if (request.resolvedAt) {
        events.push({
          at: request.resolvedAt,
          detail: request.topic,
          id: `${request.id}-end`,
          kind: 'ATTENTION_END',
          studentId: request.studentId,
          teacherId: request.teacherId,
          title: `Cerró la atención de ${name}`,
        });
      }
      return events;
    }),
    ...evaluations.flatMap((evaluation) =>
      evaluation.corrections.map((correction, index): TeacherActivityEvent => ({
        at: correction.at,
        detail: evaluation.title,
        id: `${evaluation.id}-rev-${index}`,
        kind: 'REVIEW',
        studentId: evaluation.studentId,
        teacherId: correction.teacherId,
        title: `Corrigió una nota de ${studentName.get(evaluation.studentId) ?? 'un estudiante'}`,
      })),
    ),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return {
    ai: {
      alerts: computeAiAlerts(aiEventsSeed, aiModelsSeed, aiBudgetSeed, DEMO_NOW),
      budget: aiBudgetSeed,
      events: aiEventsSeed,
      models: aiModelsSeed,
      provider: { billedCost: undefined, reportedTokens: undefined },
    },
    appointments: appointmentsSeedAdmin,
    evaluations,
    now: DEMO_NOW,
    requests,
    students: students.sort((a, b) => a.name.localeCompare(b.name, 'es')),
    teacherActivity,
    teachers,
    timeline: timelineSeedAdmin,
  };
}

const Context = createContext<AdminPortalApi | null>(null);

export function AdminPortalDataProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const state = useMemo(() => createAdminDemoState(), []);

  // Latencia breve simulada: existe el estado de carga, como tendrá el adaptador HTTP.
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), DEMO_LATENCY_MS);
    return () => clearTimeout(timer);
  }, []);

  const api = useMemo<AdminPortalApi>(
    () => ({ ...state, loadState: ready ? 'ready' : 'loading' }),
    [ready, state],
  );
  return <Context.Provider value={api}>{children}</Context.Provider>;
}

export function useAdminPortal(): AdminPortalApi {
  const value = useContext(Context);
  if (!value) throw new Error('useAdminPortal debe usarse dentro de AdminPortalDataProvider');
  return value;
}
