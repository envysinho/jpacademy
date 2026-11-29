import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { BackBar } from '@/features/teacher/components/BackBar';
import { StatusChip } from '@/features/teacher/components/Chips';
import { LoadMoreFooter } from '@/features/teacher/components/LoadMoreFooter';
import { PanelState } from '@/features/teacher/components/PanelState';
import { RECORD_GAP, RecordCard } from '@/features/teacher/components/RecordCard';
import { SearchField } from '@/features/teacher/components/SearchField';
import { SegmentedTabs } from '@/features/teacher/components/SegmentedTabs';
import {
  connectionMeta,
  modalityMeta,
  statusMeta,
} from '@/features/teacher/components/statusVisuals';
import { StudentThumb } from '@/features/teacher/components/StudentThumb';
import { ViewToggle, type ViewMode } from '@/features/teacher/components/ViewToggle';
import { usePersistentState, useScrollMemory } from '@/features/teacher/ui/moduleState';
import { formatGrade } from '@/features/teacher/ui/selectors';
import { relativeTime } from '@/features/teacher/ui/time';
import { usePagedList } from '@/features/teacher/ui/usePagedList';
import { colors, fontFamily, spacing, status } from '@/theme';

import { FilterMenu } from '../components/AdminParts';
import type { AdminStudent } from '../data/adminContract';
import { useAdminPortal } from '../data/AdminPortalData';
import type { AdminStudentsFilter, ModalityFilter, TeacherFilter } from '../ui/navigation';
import { NEEDS_ATTENTION, normalize, teacherName } from '../ui/selectors';

import { AdminStudentFile } from './AdminStudentFile';
import type { AdminScreenProps } from './AdminPortalScreen';

const PAGE_SIZE = 16;
const MIN_CARD = 290;
const MAX_COLUMNS = 4;
const WIDE_TOOLBAR = 980;

/**
 * Filtros por estado (la conexión es otra dimensión; definiciones ajustables, no reglas):
 * - Requieren atención: espera ayuda, requiere intervención o está en atención.
 * - En línea / Sin conexión: conexión actual.
 */
const FILTERS: { key: AdminStudentsFilter; label: string; match: (s: AdminStudent) => boolean }[] =
  [
    { key: 'all', label: 'Todos', match: () => true },
    { key: 'attention', label: 'Requieren atención', match: (s) => NEEDS_ATTENTION.has(s.status) },
    { key: 'online', label: 'En línea', match: (s) => s.connection === 'ONLINE' },
    { key: 'offline', label: 'Sin conexión', match: (s) => s.connection !== 'ONLINE' },
  ];

function Indicator({ student }: { student: AdminStudent }) {
  // Indicador breve: promedio /20 si hay notas; si no, avance curricular (reforzamiento).
  if (student.average !== undefined) {
    return (
      <View
        accessibilityLabel={`Promedio ${formatGrade(student.average)} sobre 20`}
        style={styles.indicator}
      >
        <Text style={styles.indicatorValue}>
          {formatGrade(Math.round(student.average * 10) / 10)}
        </Text>
        <Text style={styles.indicatorUnit}>/20</Text>
      </View>
    );
  }
  if (student.curricularProgress !== undefined) {
    return (
      <View accessibilityLabel={`Avance ${student.curricularProgress} %`} style={styles.indicator}>
        <Text style={styles.indicatorValue}>{student.curricularProgress} %</Text>
        <Text style={styles.indicatorUnit}>avance</Text>
      </View>
    );
  }
  return (
    <View style={styles.indicator}>
      <Text style={styles.noData}>Sin notas</Text>
    </View>
  );
}

/** Vista global: un único contenedor con buscador, filtros y cuadrícula o lista. */
function Directory({ backLabel, navigate, onBack, params }: AdminScreenProps) {
  const api = useAdminPortal();
  const [width, setWidth] = useState(0);
  const [search, setSearch] = usePersistentState('students.search', '');
  const [filter, setFilter] = usePersistentState<AdminStudentsFilter>(
    'students.filter',
    params.studentsFilter ?? 'all',
  );
  const [modality, setModality] = usePersistentState<ModalityFilter>(
    'students.modality',
    params.modality ?? 'all',
  );
  const [teacher, setTeacher] = usePersistentState<TeacherFilter>(
    'students.teacher',
    params.teacherFilter ?? 'all',
  );
  const [mode, setMode] = usePersistentState<ViewMode>('students.mode', 'grid');
  const query = normalize(search.trim());
  const resetKey = `${filter}|${modality}|${teacher}|${query}`;
  const scroll = useScrollMemory<AdminStudent>(`students.${mode}`, resetKey);

  const scoped = api.students.filter(
    (student) =>
      (!query || normalize(`${student.name} ${student.id}`).includes(query)) &&
      (modality === 'all' || student.modality === modality) &&
      (teacher === 'all' ||
        (teacher === 'none' ? !student.teacherId : student.teacherId === teacher)),
  );
  const match = FILTERS.find((item) => item.key === filter)?.match ?? (() => true);
  const items = scoped.filter(match);
  const list = usePagedList({
    items,
    pageSize: PAGE_SIZE,
    resetKey,
    stateKey: 'students.directory',
  });

  const columns =
    mode === 'grid' && width > 0
      ? Math.max(
          1,
          Math.min(MAX_COLUMNS, Math.floor((width + RECORD_GAP) / (MIN_CARD + RECORD_GAP))),
        )
      : 1;
  const cellWidth = columns > 1 ? (width - RECORD_GAP * (columns - 1)) / columns : undefined;
  const wide = width >= WIDE_TOOLBAR;

  const renderItem = ({ item }: { item: AdminStudent }) => {
    const meta = statusMeta[item.status];
    const connection = connectionMeta[item.connection];
    const offline = item.connection !== 'ONLINE';
    const when = item.lastActivityAt ? relativeTime(item.lastActivityAt, api.now) : 'Sin actividad';
    const teacherLabel = teacherName(api.teachers, item.teacherId);
    const subtitle =
      mode === 'grid'
        ? teacherLabel
        : `${teacherLabel} · ${modalityMeta[item.modality].short} · ${item.topic ?? 'Sin tema'}`;
    return (
      <RecordCard
        accessibilityLabel={`${item.name}, ${meta.label}, ${connection.label}, ${teacherLabel}, ${when}`}
        asset={<StudentThumb size={mode === 'grid' ? 54 : 50} tone={meta.color} />}
        highlight={item.status === 'NEEDS_INTERVENTION' ? status.intervention : undefined}
        meta={
          <View style={styles.metaRow}>
            <StatusChip short={mode === 'grid'} value={item.status} />
            {offline && <connection.icon color={colors.textMuted} size={14} strokeWidth={2.4} />}
            <Text numberOfLines={1} style={styles.when}>
              {when}
            </Text>
          </View>
        }
        minHeight={mode === 'grid' ? 96 : 76}
        onPress={() => navigate('students', { studentId: item.id })}
        right={<Indicator student={item} />}
        style={cellWidth ? { width: cellWidth } : undefined}
        subtitle={subtitle}
        title={item.name}
      />
    );
  };

  const tabs = (
    <SegmentedTabs
      accessibilityLabel="Filtrar por estado"
      fill={!wide}
      onChange={setFilter}
      options={FILTERS.map((item) => ({
        count: scoped.filter(item.match).length,
        key: item.key,
        label: item.label,
      }))}
      value={filter}
    />
  );

  const teacherOptions = [
    { count: api.students.length, key: 'all', label: 'Todos los docentes' },
    ...api.teachers.map((item) => ({
      count: api.students.filter((student) => student.teacherId === item.id).length,
      key: item.id,
      label: item.name,
    })),
    {
      count: api.students.filter((student) => !student.teacherId).length,
      key: 'none',
      label: 'Sin docente asignado',
    },
  ];

  return (
    <View style={styles.screen}>
      <BackBar label={backLabel} onBack={onBack} />
      <FadeIn style={styles.fill}>
        <Card style={styles.container}>
          <View style={styles.toolbar}>
            <View style={styles.toolbarRow}>
              <View style={styles.search}>
                <SearchField
                  onChange={setSearch}
                  placeholder="Buscar por nombre o código"
                  value={search}
                />
              </View>
              <FilterMenu
                label="Modalidad"
                onChange={setModality}
                options={[
                  { key: 'all', label: 'Todas' },
                  { key: 'REINFORCEMENT', label: 'Reforzamiento' },
                  { key: 'SCHOOL_SUPPORT', label: 'Acompañamiento' },
                ]}
                value={modality}
              />
              <FilterMenu
                label="Docente"
                onChange={setTeacher}
                options={teacherOptions}
                value={teacher}
              />
              <ViewToggle onChange={setMode} value={mode} />
            </View>
            {tabs}
          </View>

          <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.fill}>
            {width > 0 && (
              <FlatList
                key={`${mode}-${columns}`}
                {...scroll}
                columnWrapperStyle={columns > 1 ? styles.gridRow : undefined}
                contentContainerStyle={styles.listContent}
                data={list.visible}
                keyExtractor={(item) => item.id}
                ListEmptyComponent={
                  <PanelState
                    action={{
                      label: 'Quitar filtros',
                      onPress: () => {
                        setSearch('');
                        setFilter('all');
                        setModality('all');
                        setTeacher('all');
                      },
                    }}
                    compact
                    message="Ningún estudiante coincide con la búsqueda o los filtros."
                    title="Sin resultados"
                    visual="student"
                  />
                }
                ListFooterComponent={<LoadMoreFooter list={list} noun="estudiantes" />}
                numColumns={columns}
                renderItem={renderItem}
              />
            )}
          </View>
        </Card>
      </FadeIn>
    </View>
  );
}

/** Estudiantes (supervisión global): vista general → expediente → Volver. */
export function AdminStudents(props: AdminScreenProps) {
  if (props.params.studentId)
    return <AdminStudentFile {...props} studentId={props.params.studentId} />;
  return <Directory {...props} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  container: { flex: 1, gap: spacing.md, padding: spacing.md },
  toolbar: { gap: spacing.sm },
  toolbarRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  search: { flex: 1, minWidth: 180 },
  listContent: { gap: RECORD_GAP, paddingBottom: spacing.sm },
  gridRow: { gap: RECORD_GAP },
  metaRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, marginTop: 2 },
  when: { color: colors.textMuted, flexShrink: 1, fontFamily: fontFamily.medium, fontSize: 12 },
  indicator: { alignItems: 'flex-end', minWidth: 48 },
  indicatorValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 17 },
  indicatorUnit: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  noData: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 12 },
});
