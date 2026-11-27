import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { brand, colors, fontFamily, radius, spacing } from '@/theme';

import { ConnectionTag, DemoTag, StatusChip } from '../components/Chips';
import { PanelState } from '../components/PanelState';
import { ScreenHeader } from '../components/ScreenHeader';
import { SearchField } from '../components/SearchField';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { modalityMeta, statusMeta } from '../components/statusVisuals';
import { StudentProfilePanel } from '../components/StudentProfilePanel';
import { StudentRow } from '../components/StudentRow';
import type { SectionParams, StudentsFilter, TeacherNavigate } from '../ui/navigation';
import type { Modality, StudentRecord } from '../ui/portalContract';
import { formatGrade } from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';

const NARROW_WIDTH = 760;

const normalize = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const STATE_FILTERS: { key: StudentsFilter; label: string }[] = [
  { key: 'all', label: 'Todos los estados' },
  { key: 'attention', label: 'Requieren atención' },
  { key: 'offline', label: 'Sin conexión' },
];

const matchesState = (student: StudentRecord, filter: StudentsFilter) => {
  if (filter === 'attention') {
    return student.status === 'NEEDS_INTERVENTION' || student.status === 'WAITING_HELP';
  }
  if (filter === 'offline') return student.connection !== 'ONLINE';
  return true;
};

/** Estudiantes: buscador y lista a la izquierda, expediente individual a la derecha. */
export function TeacherStudents({
  backLabel,
  navigate,
  onBack,
  params,
}: {
  backLabel?: string;
  navigate: TeacherNavigate;
  onBack?: () => void;
  params: SectionParams;
}) {
  const api = useTeacherPortal();
  const [width, setWidth] = useState(0);
  const isNarrow = width > 0 && width < NARROW_WIDTH;
  const [search, setSearch] = useState('');
  const [modality, setModality] = useState<Modality | 'all'>(params.modality ?? 'all');
  const [stateFilter, setStateFilter] = useState<StudentsFilter>(params.studentsFilter ?? 'all');
  const [selectedId, setSelectedId] = useState(params.studentId);

  const query = normalize(search.trim());
  const byModality = (value: Modality | 'all') =>
    api.students.filter(
      (student) =>
        (value === 'all' || student.modality === value) &&
        matchesState(student, stateFilter) &&
        (!query || normalize(student.name).includes(query)),
    );
  const visible = byModality(modality).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  // El seleccionado puede venir de otro módulo aunque no pase el filtro actual.
  const selected = api.students.find((student) => student.id === selectedId) ?? visible[0];

  const list = (
    <Card style={[styles.listCard, !isNarrow && styles.fill]}>
      <SearchField onChange={setSearch} placeholder="Buscar estudiante" value={search} />
      <SegmentedTabs
        accessibilityLabel="Modalidad"
        onChange={setModality}
        options={[
          { count: byModality('all').length, key: 'all', label: 'Todos' },
          {
            count: byModality('REINFORCEMENT').length,
            key: 'REINFORCEMENT',
            label: 'Reforzamiento',
          },
          {
            count: byModality('SCHOOL_SUPPORT').length,
            key: 'SCHOOL_SUPPORT',
            label: 'Acompañamiento',
          },
        ]}
        value={modality}
      />
      <View style={styles.stateFilters}>
        {STATE_FILTERS.map((filter) => {
          const isActive = filter.key === stateFilter;
          return (
            <Pressable
              key={filter.key}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              onPress={() => setStateFilter(filter.key)}
              style={[styles.stateFilter, isActive && styles.stateFilterActive]}
            >
              <Text style={[styles.stateFilterText, isActive && styles.stateFilterTextActive]}>
                {filter.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {visible.length === 0 ? (
        <PanelState
          action={{
            label: 'Quitar filtros',
            onPress: () => {
              setSearch('');
              setModality('all');
              setStateFilter('all');
            },
          }}
          compact
          message="Ningún estudiante coincide con la búsqueda o los filtros."
          title="Sin resultados"
          visual="student"
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          nestedScrollEnabled
          style={!isNarrow && styles.fill}
        >
          {visible.map((student) => (
            <StudentRow
              key={student.id}
              accessibilityLabel={`${student.name}, ${statusMeta[student.status].label}`}
              initials={student.initials}
              meta={
                <View style={styles.rowMeta}>
                  <StatusChip value={student.status} />
                  <ConnectionTag showLabel={false} value={student.connection} />
                </View>
              }
              onPress={() => setSelectedId(student.id)}
              right={
                <Text style={styles.average}>
                  {student.average === undefined ? '—' : formatGrade(student.average)}
                </Text>
              }
              selected={student.id === selected?.id}
              subtitle={`${modalityMeta[student.modality].short} · ${
                api.classrooms.find((room) => room.id === student.classroomId)?.name ?? 'Sin aula'
              }`}
              title={student.name}
              tone={statusMeta[student.status].color}
            />
          ))}
        </ScrollView>
      )}
    </Card>
  );

  const body = (
    <>
      <ScreenHeader
        backLabel={backLabel}
        onBack={onBack}
        right={<DemoTag label="Datos ficticios" />}
        subtitle={`${api.students.length} estudiantes · ambas modalidades`}
        title="Estudiantes"
      />
      <View style={[styles.row, !isNarrow && styles.fill, isNarrow && styles.stack]}>
        <FadeIn style={[styles.listColumn, isNarrow && styles.full]}>{list}</FadeIn>
        <FadeIn
          delay={90}
          style={[styles.detailColumn, isNarrow && styles.full, isNarrow && styles.detailNarrow]}
        >
          {selected ? (
            <StudentProfilePanel
              key={selected.id}
              api={api}
              initialTab={selected.id === params.studentId ? params.profileTab : undefined}
              navigate={navigate}
              student={selected}
            />
          ) : (
            <Card style={styles.fill}>
              <PanelState
                message="Selecciona un estudiante de la lista."
                title="Sin selección"
                visual="student"
              />
            </Card>
          )}
        </FadeIn>
      </View>
    </>
  );

  return isNarrow ? (
    <ScrollView
      contentContainerStyle={styles.screen}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {body}
    </ScrollView>
  ) : (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.screen, styles.fill]}
    >
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  row: { flexDirection: 'row', gap: spacing.md },
  stack: { flexDirection: 'column' },
  full: { width: '100%' },
  listColumn: { flex: 1, maxWidth: 400, minWidth: 0 },
  detailColumn: { flex: 1.6, minWidth: 0 },
  detailNarrow: { height: 680 },
  listCard: { gap: spacing.sm, padding: spacing.md },
  list: { gap: 2 },
  rowMeta: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, marginTop: 2 },
  average: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  stateFilters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  stateFilter: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 36,
    paddingHorizontal: 12,
  },
  stateFilterActive: { backgroundColor: brand.blueSoft, borderColor: brand.blue },
  stateFilterText: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 12 },
  stateFilterTextActive: { color: brand.blueDeep, fontFamily: fontFamily.semibold },
});
