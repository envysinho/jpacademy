import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DashboardShell } from '@/features/dashboard/components/DashboardShell';
import { colors, fontFamily, spacing } from '@/theme';

import { TeacherPortalSessionProvider } from '../data/TeacherPortalSession';

import { EvaluationsScreen } from './EvaluationsScreen';
import { StatisticsScreen } from './StatisticsScreen';

/**
 * Punto de composición temporal del portal docente. El shell se limita a la configuración
 * existente; Claude puede sustituir cada placeholder por sus módulos sin tocar el proveedor.
 */
export function TeacherPortalScreen({ onSignOut }: { onSignOut: () => void }) {
  const [activeKey, setActiveKey] = useState('home');
  return (
    <TeacherPortalSessionProvider>
      <DashboardShell
        activeKey={activeKey}
        onSelect={setActiveKey}
        onSignOut={onSignOut}
        role="TEACHER"
      >
        {activeKey === 'evaluations' ? <EvaluationsScreen /> : null}
        {activeKey === 'statistics' ? <StatisticsScreen /> : null}
        {!['evaluations', 'statistics'].includes(activeKey) && (
          <TeacherModulePlaceholder module={activeKey} />
        )}
      </DashboardShell>
    </TeacherPortalSessionProvider>
  );
}

function TeacherModulePlaceholder({ module }: { module: string }) {
  const labels: Record<string, string> = {
    attention: 'Atenciones',
    classroom: 'Aula en vivo',
    home: 'Inicio',
    students: 'Estudiantes',
  };
  return (
    <View style={styles.placeholder}>
      <Text style={styles.placeholderTitle}>{labels[module] ?? 'Portal docente'}</Text>
      <Text style={styles.placeholderCopy}>
        Módulo visual en integración. Las evaluaciones y estadísticas ya usan el estado demo
        compartido.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { flex: 1, justifyContent: 'center', padding: spacing.xxl },
  placeholderTitle: { color: colors.text, fontFamily: fontFamily.extrabold, fontSize: 28 },
  placeholderCopy: {
    color: colors.textMuted,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    marginTop: spacing.sm,
    maxWidth: 530,
  },
});
