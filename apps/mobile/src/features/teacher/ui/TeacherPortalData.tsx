/**
 * Adaptador de la UI del portal docente sobre el store de Codex.
 *
 * - Dominio (alumnado, solicitudes, evaluaciones y la regla de **una sola atención activa**):
 *   `useTeacherPortalSession()` + `mockTeacherPortalService` (Codex). No hay un store rival.
 * - Presentación (aulas, perfiles, detalle de solicitudes, historial, asesorías): semilla
 *   `mocks/teacherDemoSeed.ts`, combinada por id.
 * - Solo en la sesión visual: chat demo, resultado de la atención, disponibilidad y el control
 *   demo de actividad del aula. Nada sale del dispositivo (sin API, WebSockets, IA ni Meet).
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { TeacherPortalSnapshot } from '@academy/shared';

import { ActiveAttentionExistsError } from '../data/mockTeacherPortalService';
import { useTeacherPortalSession } from '../data/TeacherPortalSession';
import {
  appointmentsSeed,
  classroomsSeed,
  DEMO_NOW,
  outcomesSeed,
  requestDetailsSeed,
  studentProfilesSeed,
  timelineSeed,
} from '../mocks/teacherDemoSeed';

import type {
  AcademicStatus,
  AttentionOutcome,
  ChatLine,
  HelpRequest,
  RequestDetail,
  SimulableStatus,
  StudentProfile,
  StudentRecord,
  TakeRequestResult,
  TeacherPortalApi,
  TimelineEvent,
} from './portalContract';
import { toAcademyIso } from './time';

/** Id del docente de la cuenta demo (`teacher.demo`). */
export const DEMO_TEACHER_ID = 'demo-teacher';

const Context = createContext<TeacherPortalApi | null>(null);

const EMPTY_PROFILE: StudentProfile = {
  initials: '?',
  observations: { difficulties: [], strengths: [] },
  pendingTasks: [],
  summary: 'Sin resumen disponible.',
};

const EMPTY_DETAIL: RequestDetail = {
  aiConversation: [],
  evidence: [],
  reasonKind: 'EXPLICIT',
  subject: 'Sin materia',
  task: { statement: 'Sin enunciado disponible.', title: 'Solicitud de ayuda' },
};

function toUiRequests(
  snapshot: TeacherPortalSnapshot,
  outcomes: Record<string, AttentionOutcome>,
): HelpRequest[] {
  return snapshot.helpRequests.map((request) => ({
    ...(requestDetailsSeed[request.id] ?? EMPTY_DETAIL),
    createdAt: request.createdAt,
    id: request.id,
    outcome: request.status === 'RESOLVED' ? (outcomes[request.id] ?? 'RESOLVED') : undefined,
    reasonText: request.reason,
    resolvedAt: request.resolvedAt,
    startedAt: request.startedAt,
    status: request.status,
    studentId: request.studentId,
    summary: request.resolutionSummary,
    teacherId: request.teacherId,
    topic: request.topic,
  }));
}

/** Estado que ve el docente: la ayuda sale de las solicitudes; si no, de la actividad. */
function deriveStatus(
  activity: TeacherPortalSnapshot['students'][number]['activity'],
  requests: HelpRequest[],
  studentId: string,
): AcademicStatus {
  const open = requests.filter(
    (request) => request.studentId === studentId && request.status !== 'RESOLVED',
  );
  if (open.some((request) => request.status === 'ACTIVE')) return 'IN_ATTENTION';
  if (open.some((request) => request.reasonKind === 'AI_ESCALATION')) return 'NEEDS_INTERVENTION';
  if (open.length) return 'WAITING_HELP';
  return activity === 'UNKNOWN' ? 'IDLE' : activity;
}

export function TeacherPortalDataProvider({
  children,
  displayName,
}: {
  children: ReactNode;
  displayName: string;
}) {
  const session = useTeacherPortalSession();
  // Reloj demo: parte de DEMO_NOW y avanza con el tiempo real.
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(DEMO_NOW);
  const [available, setAvailable] = useState(true);
  const [messages, setMessages] = useState<Record<string, ChatLine[]>>({});
  const [outcomes, setOutcomes] = useState<Record<string, AttentionOutcome>>(outcomesSeed);
  const [activityOverrides, setActivityOverrides] = useState<Record<string, SimulableStatus>>({});
  const [extraEvents, setExtraEvents] = useState<TimelineEvent[]>([]);

  const currentIso = useCallback(
    () => toAcademyIso(Date.parse(DEMO_NOW) + (Date.now() - startedAt)),
    [startedAt],
  );

  useEffect(() => {
    const interval = setInterval(() => setNow(currentIso()), 30_000);
    return () => clearInterval(interval);
  }, [currentIso]);

  const snapshot = session.snapshot;
  const requests = useMemo(
    () => (snapshot ? toUiRequests(snapshot, outcomes) : []),
    [outcomes, snapshot],
  );

  // Promedio por alumno desde las notas vigentes (se actualiza al corregir una evaluación).
  const averages = useMemo(() => {
    const grades = new Map<string, number[]>();
    (snapshot?.evaluations ?? []).forEach((item) => {
      if (item.effectiveGrade === undefined) return;
      grades.set(item.studentId, [...(grades.get(item.studentId) ?? []), item.effectiveGrade]);
    });
    return new Map(
      [...grades.entries()].map(([id, values]) => [
        id,
        values.reduce((sum, value) => sum + value, 0) / values.length,
      ]),
    );
  }, [snapshot]);

  const students = useMemo<StudentRecord[]>(
    () =>
      (snapshot?.students ?? []).map((student) => ({
        ...(studentProfilesSeed[student.id] ?? EMPTY_PROFILE),
        average: averages.get(student.id),
        classroomId: student.classroomId,
        connection: student.connection,
        curricularProgress: student.curricularProgress,
        id: student.id,
        lastActivityAt: student.lastActivityAt,
        modality: student.modality,
        name: student.name,
        seatId: student.seatId,
        status: deriveStatus(
          activityOverrides[student.id] ?? student.activity,
          requests,
          student.id,
        ),
        topic: student.topic,
      })),
    [activityOverrides, averages, requests, snapshot],
  );

  const activeRequest = requests.find((request) => request.status === 'ACTIVE');

  const takeRequest = useCallback(
    async (requestId: string): Promise<TakeRequestResult> => {
      const request = requests.find((item) => item.id === requestId);
      if (!request || request.status !== 'PENDING') return { ok: false, reason: 'NOT_PENDING' };
      try {
        // El servicio rechaza una segunda atención activa (no depende de la UI).
        await session.takeHelpRequest(requestId, DEMO_TEACHER_ID);
      } catch (cause: unknown) {
        return {
          ok: false,
          reason: cause instanceof ActiveAttentionExistsError ? 'ACTIVE_EXISTS' : 'FAILED',
        };
      }
      const at = currentIso();
      setMessages((threads) => ({
        ...threads,
        [requestId]: threads[requestId] ?? [
          { at, from: 'system', id: `${requestId}-start`, text: 'Atención iniciada (demo)' },
          {
            at: request.createdAt,
            from: 'student',
            id: `${requestId}-q`,
            text: request.reasonText,
          },
        ],
      }));
      return { ok: true };
    },
    [currentIso, requests, session],
  );

  const finishActive = useCallback(
    async ({ outcome, summary }: { outcome: AttentionOutcome; summary?: string }) => {
      if (!activeRequest) return false;
      try {
        await session.resolveActiveAttention(activeRequest.id, summary);
      } catch {
        return false;
      }
      setOutcomes((current) => ({ ...current, [activeRequest.id]: outcome }));
      setExtraEvents((events) => [
        {
          at: currentIso(),
          detail: activeRequest.topic,
          id: `ev-${activeRequest.id}-end`,
          kind: 'ATTENTION',
          studentId: activeRequest.studentId,
          title: 'Atención docente finalizada',
        },
        ...events,
      ]);
      return true;
    },
    [activeRequest, currentIso, session],
  );

  const sendMessage = useCallback(
    (requestId: string, text: string) => {
      const value = text.trim();
      if (!value) return;
      setMessages((threads) => ({
        ...threads,
        [requestId]: [
          ...(threads[requestId] ?? []),
          { at: currentIso(), from: 'teacher', id: `${requestId}-${Date.now()}`, text: value },
        ],
      }));
    },
    [currentIso],
  );

  const setStudentActivity = useCallback((studentId: string, status: SimulableStatus) => {
    setActivityOverrides((current) => ({ ...current, [studentId]: status }));
  }, []);

  const timeline = useMemo(() => [...extraEvents, ...timelineSeed], [extraEvents]);

  const api = useMemo<TeacherPortalApi>(
    () => ({
      activeRequest,
      appointments: appointmentsSeed,
      classrooms: classroomsSeed,
      evaluations: snapshot?.evaluations ?? [],
      finishActive,
      loadState: session.isLoading ? 'loading' : snapshot ? 'ready' : 'error',
      messages,
      now,
      requests,
      sendMessage,
      setAvailable,
      setStudentActivity,
      students,
      takeRequest,
      teacher: { available, displayName, id: DEMO_TEACHER_ID },
      timeline,
    }),
    [
      activeRequest,
      available,
      displayName,
      finishActive,
      messages,
      now,
      requests,
      sendMessage,
      session.isLoading,
      setStudentActivity,
      snapshot,
      students,
      takeRequest,
      timeline,
    ],
  );

  return <Context.Provider value={api}>{children}</Context.Provider>;
}

export function useTeacherPortal(): TeacherPortalApi {
  const value = useContext(Context);
  if (!value) throw new Error('useTeacherPortal debe usarse dentro de TeacherPortalDataProvider');
  return value;
}
