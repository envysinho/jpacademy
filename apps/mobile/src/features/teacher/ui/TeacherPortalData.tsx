/**
 * Punto único por el que la UI del portal docente lee y modifica el estado demo.
 *
 * STUB TEMPORAL (Claude): mientras Codex no publique su store (`features/teacher/data/`), este
 * proveedor guarda los datos ficticios de `devFixtures.ts` en memoria. Al integrar, el cuerpo
 * de `TeacherPortalDataProvider`/`useTeacherPortal` delega en el store de Codex y se borran
 * este stub y `devFixtures.ts` (docs/PORTAL_DOCENTE.md §3). Las pantallas no cambian.
 *
 * Nada se envía fuera del dispositivo: no hay API, WebSockets, IA ni Meet.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  appointmentsSeed,
  classroomsSeed,
  DEMO_NOW,
  requestsSeed,
  studentsSeed,
  timelineSeed,
} from './devFixtures';
import type {
  AcademicStatus,
  AttentionOutcome,
  ChatLine,
  HelpRequest,
  LoadState,
  StudentRecord,
  TakeRequestResult,
  TeacherPortalApi,
  TimelineEvent,
} from './portalContract';
import { toAcademyIso } from './time';

const Context = createContext<TeacherPortalApi | null>(null);

/** Simula una carga breve para poder ver el estado «Cargando». */
const LOAD_MS = 450;

export function TeacherPortalDataProvider({
  children,
  displayName,
}: {
  children: ReactNode;
  displayName: string;
}) {
  // Reloj demo: parte de DEMO_NOW y avanza con el tiempo real.
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(DEMO_NOW);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [available, setAvailable] = useState(true);
  const [students, setStudents] = useState<StudentRecord[]>(studentsSeed);
  const [timeline, setTimeline] = useState<TimelineEvent[]>(timelineSeed);
  const [messages, setMessages] = useState<Record<string, ChatLine[]>>({});
  const [requests, setRequests] = useState<HelpRequest[]>(requestsSeed);
  // Copia síncrona para aplicar la regla de atención única sin carreras entre pantallas.
  const requestsRef = useRef(requests);

  useEffect(() => {
    const tick = () => setNow(toAcademyIso(Date.parse(DEMO_NOW) + (Date.now() - startedAt)));
    const interval = setInterval(tick, 30_000);
    return () => clearInterval(interval);
  }, [startedAt]);

  useEffect(() => {
    if (loadState !== 'loading') return;
    const timer = setTimeout(() => setLoadState('ready'), LOAD_MS);
    return () => clearTimeout(timer);
  }, [loadState]);

  const currentIso = useCallback(
    () => toAcademyIso(Date.parse(DEMO_NOW) + (Date.now() - startedAt)),
    [startedAt],
  );

  const commitRequests = useCallback((next: HelpRequest[]) => {
    requestsRef.current = next;
    setRequests(next);
  }, []);

  const setStudentStatus = useCallback((studentId: string, status: AcademicStatus) => {
    setStudents((current) =>
      current.map((student) => (student.id === studentId ? { ...student, status } : student)),
    );
  }, []);

  const takeRequest = useCallback(
    (requestId: string): TakeRequestResult => {
      const current = requestsRef.current;
      if (current.some((request) => request.status === 'ACTIVE')) {
        return { ok: false, reason: 'ACTIVE_EXISTS' };
      }
      const request = current.find((item) => item.id === requestId);
      if (!request || request.status !== 'PENDING') return { ok: false, reason: 'NOT_PENDING' };

      const at = currentIso();
      commitRequests(
        current.map((item) =>
          item.id === requestId
            ? { ...item, startedAt: at, status: 'ACTIVE', teacherId: 'demo-teacher' }
            : item,
        ),
      );
      setStudentStatus(request.studentId, 'IN_ATTENTION');
      setMessages((threads) => ({
        ...threads,
        [requestId]: threads[requestId] ?? [
          { at, from: 'system', id: `${requestId}-start`, text: 'Atención iniciada (demo).' },
          { at: request.createdAt, from: 'student', id: `${requestId}-q`, text: request.reasonText },
        ],
      }));
      return { ok: true };
    },
    [commitRequests, currentIso, setStudentStatus],
  );

  const finishActive = useCallback(
    ({ outcome, summary }: { outcome: AttentionOutcome; summary?: string }) => {
      const current = requestsRef.current;
      const active = current.find((request) => request.status === 'ACTIVE');
      if (!active) return;
      const at = currentIso();
      commitRequests(
        current.map((item) =>
          item.id === active.id
            ? { ...item, outcome, resolvedAt: at, status: 'RESOLVED', summary: summary?.trim() || undefined }
            : item,
        ),
      );
      setStudentStatus(active.studentId, 'PRACTICING');
      setTimeline((events) => [
        {
          at,
          detail: active.topic,
          id: `ev-${active.id}-end`,
          kind: 'ATTENTION',
          studentId: active.studentId,
          title: 'Atención docente finalizada',
        },
        ...events,
      ]);
    },
    [commitRequests, currentIso, setStudentStatus],
  );

  const sendMessage = useCallback(
    (requestId: string, text: string) => {
      const value = text.trim();
      if (!value) return;
      const at = currentIso();
      setMessages((threads) => ({
        ...threads,
        [requestId]: [
          ...(threads[requestId] ?? []),
          { at, from: 'teacher', id: `${requestId}-${Date.now()}`, text: value },
        ],
      }));
    },
    [currentIso],
  );

  const api = useMemo<TeacherPortalApi>(
    () => ({
      activeRequest: requests.find((request) => request.status === 'ACTIVE'),
      appointments: appointmentsSeed,
      classrooms: classroomsSeed,
      finishActive,
      loadState,
      messages,
      now,
      reload: () => setLoadState('loading'),
      requests,
      sendMessage,
      setAvailable,
      setStudentStatus,
      students,
      takeRequest,
      teacher: { available, displayName, id: 'demo-teacher' },
      timeline,
    }),
    [
      available,
      displayName,
      finishActive,
      loadState,
      messages,
      now,
      requests,
      sendMessage,
      setStudentStatus,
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
