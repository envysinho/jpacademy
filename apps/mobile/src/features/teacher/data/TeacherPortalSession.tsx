import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type {
  EvaluationCorrectionInput,
  TeacherPortalService,
  TeacherPortalSnapshot,
} from '@academy/shared';

import { mockTeacherPortalService } from './mockTeacherPortalService';

type TeacherPortalSessionValue = {
  error: Error | null;
  isLoading: boolean;
  snapshot: TeacherPortalSnapshot | null;
  takeHelpRequest: (requestId: string, teacherId: string) => Promise<void>;
  resolveActiveAttention: (requestId: string, summary?: string) => Promise<void>;
  correctEvaluation: (evaluationId: string, input: EvaluationCorrectionInput) => Promise<void>;
};

const TeacherPortalSessionContext = createContext<TeacherPortalSessionValue | null>(null);

export function TeacherPortalSessionProvider({
  children,
  service = mockTeacherPortalService,
}: {
  children: ReactNode;
  service?: TeacherPortalService;
}) {
  const [snapshot, setSnapshot] = useState<TeacherPortalSnapshot | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    void service
      .getSnapshot()
      .then((next) => mounted && setSnapshot(next))
      .catch(
        (cause: unknown) =>
          mounted &&
          setError(cause instanceof Error ? cause : new Error('No se pudo cargar la demo')),
      )
      .finally(() => mounted && setIsLoading(false));
    return () => {
      mounted = false;
    };
  }, [service]);

  const run = useCallback(async (operation: () => Promise<TeacherPortalSnapshot>) => {
    setError(null);
    try {
      setSnapshot(await operation());
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause : new Error('No se pudo actualizar la demo'));
      throw cause;
    }
  }, []);

  const value = useMemo(
    () => ({
      correctEvaluation: (evaluationId: string, input: EvaluationCorrectionInput) =>
        run(() => service.correctEvaluation(evaluationId, input)),
      error,
      isLoading,
      resolveActiveAttention: (requestId: string, summary?: string) =>
        run(() => service.resolveActiveAttention(requestId, summary)),
      snapshot,
      takeHelpRequest: (requestId: string, teacherId: string) =>
        run(() => service.takeHelpRequest(requestId, teacherId)),
    }),
    [error, isLoading, run, service, snapshot],
  );

  return (
    <TeacherPortalSessionContext.Provider value={value}>
      {children}
    </TeacherPortalSessionContext.Provider>
  );
}

export function useTeacherPortalSession() {
  const value = useContext(TeacherPortalSessionContext);
  if (!value) {
    throw new Error('useTeacherPortalSession debe usarse dentro de TeacherPortalSessionProvider');
  }
  return value;
}
