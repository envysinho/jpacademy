import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuthSession } from '@/features/auth/AuthSession';
import { DashboardShell } from '@/features/dashboard/components/DashboardShell';
import { roleNavigation } from '@/features/dashboard/config/roleNavigation';

import { TeacherPortalSessionProvider } from '../data/TeacherPortalSession';
import { ActiveAttentionBar } from '../components/ActiveAttentionBar';
import { PanelState } from '../components/PanelState';
import { attentionMinutes, pendingRequests, studentById } from '../ui/selectors';
import { ModuleStateProvider, useResetModuleState } from '../ui/moduleState';
import {
  backLabelFor,
  type SectionParams,
  type TeacherNavigate,
  type TeacherSection,
} from '../ui/navigation';
import { TeacherPortalDataProvider, useTeacherPortal } from '../ui/TeacherPortalData';

import { Attentions } from './Attentions';
import { EvaluationsScreen } from './EvaluationsScreen';
import { LiveClassroom } from './LiveClassroom';
import { StatisticsScreen } from './StatisticsScreen';
import { TeacherHome } from './TeacherHome';
import { TeacherStudents } from './TeacherStudents';

type Entry = { nonce: number; params: SectionParams; section: TeacherSection };

/** Entrada que muestra un registro concreto (no un listado). */
const isDetail = (params: SectionParams) =>
  Boolean(params.requestId || params.appointmentId || params.evaluationId || params.studentId);

function Portal({ onSignOut }: { onSignOut: () => void }) {
  const api = useTeacherPortal();
  const resetModule = useResetModuleState();
  const [entry, setEntry] = useState<Entry>({ nonce: 0, params: {}, section: 'home' });
  // Pila de origen para «Volver»: listado → detalle y saltos entre módulos (no el sidebar).
  // Cada módulo recupera su búsqueda, filtros, bloques y scroll desde `ModuleStateProvider`.
  const [history, setHistory] = useState<Entry[]>([]);

  const navigate = useCallback<TeacherNavigate>(
    (section, params = {}, options = {}) => {
      if (!options.replace) setHistory((stack) => [...stack, entry]);
      else {
        // Sustituir un detalle por otra vista del mismo listado (p. ej. tomar una solicitud →
        // atención activa): si debajo está ese mismo listado, «Volver» ya no aporta nada.
        setHistory((stack) => {
          const previous = stack[stack.length - 1];
          const sameList =
            previous?.section === section && !isDetail(previous.params) && !isDetail(params);
          return sameList ? stack.slice(0, -1) : stack;
        });
      }
      setEntry({ nonce: entry.nonce + 1, params, section });
    },
    [entry],
  );

  const back = useCallback(() => {
    const previous = history[history.length - 1];
    if (!previous) return;
    setHistory((stack) => stack.slice(0, -1));
    setEntry({ ...previous, nonce: entry.nonce + 1 });
  }, [entry.nonce, history]);

  const selectFromSidebar = (key: string) => {
    const section = key as TeacherSection;
    setHistory([]);
    resetModule(section);
    setEntry({ nonce: entry.nonce + 1, params: {}, section });
  };

  const pendingCount = pendingRequests(api.requests).length;
  const items = useMemo(
    () =>
      roleNavigation.TEACHER.map((item) =>
        item.key === 'attention' ? { ...item, badge: pendingCount } : item,
      ),
    [pendingCount],
  );

  const previous = history[history.length - 1];
  const backProps = previous
    ? { backLabel: backLabelFor(previous.section, previous.params), onBack: back }
    : { backLabel: undefined, onBack: undefined };

  const active = api.activeRequest;
  const activeStudent = studentById(api.students, active?.studentId);
  // Atenciones abre en la atención activa si existe; si no, en Pendientes.
  const defaultView = active ? 'active' : 'pending';
  // En Inicio y en los listados de Atenciones la tarjeta destacada ya muestra la atención
  // activa; ahí la barra sobra (en los detalles sí se muestra).
  const isInsideActive =
    entry.section === 'home' ||
    (entry.section === 'attention' &&
      !entry.params.appointmentId &&
      (!entry.params.requestId || entry.params.attentionsView === 'active'));

  const content = (() => {
    if (api.loadState === 'loading')
      return <PanelState kind="loading" title="Cargando datos demo…" />;
    if (api.loadState === 'error') {
      return (
        <PanelState
          kind="error"
          message="No se pudieron cargar los datos simulados del portal. Cierra sesión y vuelve a entrar."
          title="Algo salió mal"
        />
      );
    }
    switch (entry.section) {
      case 'classroom':
        return (
          <LiveClassroom
            key={entry.nonce}
            navigate={navigate}
            params={entry.params}
            {...backProps}
          />
        );
      case 'students':
        return (
          <TeacherStudents
            key={entry.nonce}
            navigate={navigate}
            params={entry.params}
            {...backProps}
          />
        );
      case 'attention':
        return (
          <Attentions
            key={entry.nonce}
            defaultView={defaultView}
            navigate={navigate}
            onViewChange={(view) =>
              setEntry((current) => ({
                ...current,
                params: { ...current.params, attentionsView: view },
              }))
            }
            params={entry.params}
            {...backProps}
          />
        );
      // Evaluaciones y Estadísticas: lógica y contratos de Codex; presentación de Claude.
      case 'evaluations':
        return (
          <EvaluationsScreen
            key={entry.nonce}
            navigate={navigate}
            params={entry.params}
            {...backProps}
          />
        );
      case 'statistics':
        return (
          <StatisticsScreen
            key={entry.nonce}
            navigate={navigate}
            params={entry.params}
            {...backProps}
          />
        );
      default:
        return <TeacherHome key={entry.nonce} navigate={navigate} />;
    }
  })();

  return (
    <DashboardShell
      activeKey={entry.section}
      items={items}
      onSelect={selectFromSidebar}
      onSignOut={onSignOut}
      role="TEACHER"
    >
      {active && activeStudent && !isInsideActive && api.loadState === 'ready' && (
        <ActiveAttentionBar
          minutes={attentionMinutes(active, api.now)}
          onOpen={() => navigate('attention', { attentionsView: 'active' })}
          studentName={activeStudent.name}
          topic={active.topic}
        />
      )}
      <View style={styles.fill}>{content}</View>
    </DashboardShell>
  );
}

/**
 * Portal docente (prototipo, datos simulados): Inicio, Aula en vivo, Estudiantes, Atenciones,
 * Evaluaciones y Estadísticas. Diseño común para ambas modalidades.
 */
export function TeacherPortalScreen({ onSignOut }: { onSignOut: () => void }) {
  const { session } = useAuthSession();
  return (
    // Store de Codex (fuente de verdad) → adaptador de presentación de la UI.
    <TeacherPortalSessionProvider>
      <TeacherPortalDataProvider displayName={session?.displayName ?? 'Docente'}>
        <ModuleStateProvider>
          <Portal onSignOut={onSignOut} />
        </ModuleStateProvider>
      </TeacherPortalDataProvider>
    </TeacherPortalSessionProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
