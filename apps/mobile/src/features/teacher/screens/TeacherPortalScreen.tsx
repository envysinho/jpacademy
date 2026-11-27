import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DashboardShell } from '@/features/dashboard/components/DashboardShell';
import { roleNavigation } from '@/features/dashboard/config/roleNavigation';

import { ActiveAttentionBar } from '../components/ActiveAttentionBar';
import { PanelState } from '../components/PanelState';
import { attentionMinutes, pendingRequests, studentById } from '../ui/selectors';
import {
  sectionLabels,
  type SectionParams,
  type TeacherNavigate,
  type TeacherSection,
} from '../ui/navigation';
import { TeacherPortalDataProvider, useTeacherPortal } from '../ui/TeacherPortalData';

import { Attentions } from './Attentions';
import { LiveClassroom } from './LiveClassroom';
import { TeacherHome } from './TeacherHome';
import { TeacherStudents } from './TeacherStudents';

type Entry = { nonce: number; params: SectionParams; section: TeacherSection };

function Portal({ onSignOut }: { onSignOut: () => void }) {
  const api = useTeacherPortal();
  const [entry, setEntry] = useState<Entry>({ nonce: 0, params: {}, section: 'home' });
  // Pila de origen para «Volver» cuando se navega entre módulos (no desde el sidebar).
  const [history, setHistory] = useState<Entry[]>([]);

  const navigate = useCallback<TeacherNavigate>(
    (section, params = {}) => {
      setHistory((stack) => [...stack, entry]);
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
    setHistory([]);
    setEntry({ nonce: entry.nonce + 1, params: {}, section: key as TeacherSection });
  };

  const pendingCount = pendingRequests(api.requests).length;
  const items = useMemo(
    () =>
      roleNavigation.TEACHER.map((item) =>
        item.key === 'attentions' ? { ...item, badge: pendingCount } : item,
      ),
    [pendingCount],
  );

  const previous = history[history.length - 1];
  const backProps = previous
    ? { backLabel: sectionLabels[previous.section], onBack: back }
    : { backLabel: undefined, onBack: undefined };

  const active = api.activeRequest;
  const activeStudent = studentById(api.students, active?.studentId);
  const isInsideActive =
    entry.section === 'attentions' &&
    (entry.params.attentionsView ?? 'pending') === 'active';

  const content = (() => {
    if (api.loadState === 'loading') return <PanelState kind="loading" title="Cargando datos demo…" />;
    if (api.loadState === 'error') {
      return (
        <PanelState
          action={{ label: 'Reintentar', onPress: api.reload }}
          kind="error"
          message="No se pudieron cargar los datos simulados del portal."
          title="Algo salió mal"
        />
      );
    }
    switch (entry.section) {
      case 'classroom':
        return <LiveClassroom key={entry.nonce} navigate={navigate} params={entry.params} {...backProps} />;
      case 'students':
        return <TeacherStudents key={entry.nonce} navigate={navigate} params={entry.params} {...backProps} />;
      case 'attentions':
        return (
          <Attentions
            key={entry.nonce}
            navigate={navigate}
            onViewChange={(view) =>
              setEntry((current) => ({ ...current, params: { ...current.params, attentionsView: view } }))
            }
            params={entry.params}
            {...backProps}
          />
        );
      case 'evaluations':
      case 'statistics':
        // Módulos de Codex: se montan aquí al integrar (no se desarrollan en esta rama).
        return (
          <PanelState
            message="Este módulo lo desarrolla Codex en paralelo y se integrará en esta sección."
            title={`${sectionLabels[entry.section]} · en integración`}
            visual={entry.section === 'evaluations' ? 'clipboard' : 'monitor'}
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
          onOpen={() => navigate('attentions', { attentionsView: 'active' })}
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
export function TeacherPortalScreen({
  displayName = 'Docente',
  onSignOut,
}: {
  displayName?: string;
  onSignOut: () => void;
}) {
  return (
    <TeacherPortalDataProvider displayName={displayName}>
      <Portal onSignOut={onSignOut} />
    </TeacherPortalDataProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
