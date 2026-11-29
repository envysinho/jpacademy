import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { Raised3D } from '@/components/Raised3D';
import { colors, fontFamily, spacing, status } from '@/theme';

import { BackBar } from '../components/BackBar';
import { DemoTag, Tag } from '../components/Chips';
import { LoadMoreFooter } from '../components/LoadMoreFooter';
import { PanelState } from '../components/PanelState';
import { RECORD_GAP, RecordCard } from '../components/RecordCard';
import { timelineMeta } from '../components/statusVisuals';
import { useScrollMemory } from '../ui/moduleState';
import type { SectionParams, TeacherNavigate } from '../ui/navigation';
import type { TimelineEvent } from '../ui/portalContract';
import { studentById, timelineFor } from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { clock, dayLabel } from '../ui/time';
import { usePagedList } from '../ui/usePagedList';

const PAGE_SIZE = 12;

/**
 * Historial general de actividad (subvista de Estudiantes, accesible desde «Ver actividad» de
 * Inicio): eventos académicos simulados de los estudiantes asignados, del más reciente al más
 * antiguo. Cada evento abre el expediente. Solo actividad dentro de la aplicación; no hay
 * telemetría real ni historial del navegador.
 */
export function ActivityHistory({
  backLabel,
  navigate,
  onBack,
}: {
  backLabel?: string;
  navigate: TeacherNavigate;
  onBack?: () => void;
  params: SectionParams;
}) {
  const api = useTeacherPortal();
  const events = timelineFor(api.timeline).filter((event) =>
    api.students.some((student) => student.id === event.studentId),
  );
  const list = usePagedList({
    items: events,
    pageSize: PAGE_SIZE,
    resetKey: 'all',
    stateKey: 'students.activity',
  });
  const scroll = useScrollMemory<TimelineEvent>('students.activity');

  const renderItem = ({ item }: { item: TimelineEvent }) => {
    const meta = timelineMeta[item.kind];
    const palette = status[meta.color];
    const student = studentById(api.students, item.studentId);
    return (
      <RecordCard
        accessibilityLabel={`${student?.name ?? 'Estudiante'}: ${item.title}. ${meta.label}, ${dayLabel(item.at, api.now)} ${clock(item.at)}`}
        asset={
          <Raised3D depth={3} faceStyle={styles.icon} palette={palette} radius={14} variant="soft">
            <meta.icon color={palette.ink} size={22} strokeWidth={2.2} />
          </Raised3D>
        }
        meta={<Tag icon={meta.icon} label={meta.label} tone={meta.color} />}
        minHeight={84}
        onPress={student ? () => navigate('students', { studentId: student.id }) : undefined}
        right={
          <View style={styles.when}>
            <Text style={styles.day}>{dayLabel(item.at, api.now)}</Text>
            <Text style={styles.clock}>{clock(item.at)}</Text>
          </View>
        }
        subtitle={item.detail}
        title={`${student?.name ?? 'Estudiante'} · ${item.title}`}
      />
    );
  };

  return (
    <View style={styles.screen}>
      <BackBar label={backLabel} onBack={onBack} />
      <FadeIn style={styles.fill}>
        <Card style={styles.container}>
          <View style={styles.header}>
            <View style={styles.fill}>
              <Text style={styles.title}>Historial general de actividad</Text>
              <Text style={styles.muted}>
                Videos, búsquedas, prácticas, consultas a la IA y entregas de tus estudiantes · más
                recientes primero
              </Text>
            </View>
            <DemoTag label="Eventos simulados" />
          </View>
          <FlatList
            {...scroll}
            contentContainerStyle={styles.listContent}
            data={list.visible}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={
              <PanelState
                compact
                message="Aún no hay eventos académicos registrados."
                title="Sin actividad"
                visual="monitor"
              />
            }
            ListFooterComponent={<LoadMoreFooter list={list} noun="eventos" />}
            renderItem={renderItem}
            style={styles.fill}
          />
        </Card>
      </FadeIn>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  container: { flex: 1, gap: spacing.md, padding: spacing.md },
  header: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, paddingHorizontal: 4 },
  title: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 18, letterSpacing: -0.2 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12.5 },
  listContent: { gap: RECORD_GAP, paddingBottom: spacing.sm },
  icon: { alignItems: 'center', height: 52, justifyContent: 'center', width: 52 },
  when: { alignItems: 'flex-end', minWidth: 64 },
  day: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  clock: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
});
