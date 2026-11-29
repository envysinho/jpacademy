import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DashboardShell } from '@/features/dashboard/components/DashboardShell';
import { roleNavigation } from '@/features/dashboard/config/roleNavigation';
import { PanelState } from '@/features/teacher/components/PanelState';
import { ModuleStateProvider, useResetModuleState } from '@/features/teacher/ui/moduleState';

import { AdminPortalDataProvider, useAdminPortal } from '../data/AdminPortalData';
import {
  adminBackLabel,
  type AdminNavigate,
  type AdminParams,
  type AdminSection,
} from '../ui/navigation';
import { pendingRequests } from '../ui/selectors';

import { AdminAiUsage } from './AdminAiUsage';
import { AdminAttentions } from './AdminAttentions';
import { AdminEvaluations } from './AdminEvaluations';
import { AdminHome } from './AdminHome';
import { AdminStatistics } from './AdminStatistics';
import { AdminStudents } from './AdminStudents';
import { AdminTeachers } from './AdminTeachers';

type Entry = { nonce: number; params: AdminParams; section: AdminSection };

export type AdminScreenProps = {
  backLabel?: string;
  navigate: AdminNavigate;
  onBack?: () => void;
  params: AdminParams;
};

function Portal({ onSignOut }: { onSignOut: () => void }) {
  const api = useAdminPortal();
  const resetModule = useResetModuleState();
  const [entry, setEntry] = useState<Entry>({ nonce: 0, params: {}, section: 'home' });
  // Pila de origen para «Volver» (listado → detalle y saltos entre módulos); el sidebar la
  // reinicia. Cada módulo recupera búsqueda, filtros y scroll desde `ModuleStateProvider`.
  const [history, setHistory] = useState<Entry[]>([]);

  const navigate = useCallback<AdminNavigate>(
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
    const section = key as AdminSection;
    setHistory([]);
    resetModule(section);
    setEntry({ nonce: entry.nonce + 1, params: {}, section });
  };

  const pendingCount = pendingRequests(api.requests).length;
  const items = useMemo(
    () =>
      roleNavigation.ADMIN.map((item) =>
        item.key === 'attention' ? { ...item, badge: pendingCount } : item,
      ),
    [pendingCount],
  );

  const previous = history[history.length - 1];
  const props: AdminScreenProps = {
    backLabel: previous ? adminBackLabel(previous.section, previous.params) : undefined,
    navigate,
    onBack: previous ? back : undefined,
    params: entry.params,
  };

  const content = (() => {
    if (api.loadState === 'loading') {
      return <PanelState kind="loading" title="Cargando datos demo de la academia…" />;
    }
    if (api.loadState === 'error') {
      return (
        <PanelState
          kind="error"
          message="No se pudieron cargar los datos simulados. Cierra sesión y vuelve a entrar."
          title="Algo salió mal"
        />
      );
    }
    switch (entry.section) {
      case 'students':
        return <AdminStudents key={entry.nonce} {...props} />;
      case 'teachers':
        return <AdminTeachers key={entry.nonce} {...props} />;
      case 'attention':
        return <AdminAttentions key={entry.nonce} {...props} />;
      case 'evaluations':
        return <AdminEvaluations key={entry.nonce} {...props} />;
      case 'statistics':
        return <AdminStatistics key={entry.nonce} {...props} />;
      case 'ai':
        return <AdminAiUsage key={entry.nonce} {...props} />;
      default:
        return <AdminHome key={entry.nonce} {...props} />;
    }
  })();

  return (
    <DashboardShell
      activeKey={entry.section}
      items={items}
      onSelect={selectFromSidebar}
      onSignOut={onSignOut}
      role="ADMIN"
    >
      <View style={styles.fill}>{content}</View>
    </DashboardShell>
  );
}

/**
 * Panel de administrador (Fase 1, datos simulados y solo lectura): Inicio, Estudiantes,
 * Docentes, Atenciones, Evaluaciones, Estadísticas y Uso de IA y tokens. Misma línea 3D que los
 * portales de alumno y docente.
 */
export function AdminPortalScreen({ onSignOut }: { onSignOut: () => void }) {
  return (
    <AdminPortalDataProvider>
      <ModuleStateProvider>
        <Portal onSignOut={onSignOut} />
      </ModuleStateProvider>
    </AdminPortalDataProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
