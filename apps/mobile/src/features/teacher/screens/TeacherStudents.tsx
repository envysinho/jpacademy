import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { Raised3D } from '@/components/Raised3D';
import { brand, colors, fontFamily, radius, spacing } from '@/theme';

import { BackBar } from '../components/BackBar';
import { StatusChip } from '../components/Chips';
import { PanelState } from '../components/PanelState';
import { SearchField } from '../components/SearchField';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { connectionMeta, statusMeta } from '../components/statusVisuals';
import { StudentProfilePanel } from '../components/StudentProfilePanel';
import { StudentRow } from '../components/StudentRow';
import { StudentThumb } from '../components/StudentThumb';
import type { SectionParams, StudentsFilter, TeacherNavigate } from '../ui/navigation';
import type { Modality, StudentRecord } from '../ui/portalContract';
import { formatGrade } from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';

const NARROW_WIDTH = 760;

const normalize = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const STATE_FILTERS: { key: StudentsFilter; label: string }[] = [
  { key: 'all', label: 'Todos' },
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

/** Estudiantes: buscador y lista (filas como Tareas) a la izquierda, expediente a la derecha. */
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
        fill
        onChange={setModality}
        options={[
          { count: byModality('all').length, key: 'all', label: 'Todos' },
          { count: byModality('REINFORCEMENT').length, key: 'REINFORCEMENT', label: 'Refuerzo' },
          { count: byModality('SCHOOL_SUPPORT').length, key: 'SCHOOL_SUPPORT', label: 'Escolar' },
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
            >
              {({ pressed }) => (
                <Raised3D
                  depth={3}
                  faceStyle={styles.stateFilter}
                  pressed={pressed}
                  radius={radius.pill}
                  variant={isActive ? 'soft' : 'white'}
                >
                  <Text style={[styles.stateFilterText, isActive && styles.stateFilterTextActive]}>
                    {filter.label}
                  </Text>
                </Raised3D>
              )}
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
          {visible.map((student) => {
            const meta = statusMeta[student.status];
            const connection = connectionMeta[student.connection];
            return (
              <StudentRow
                key={student.id}
                accessibilityLabel={`${student.name}, ${meta.label}, ${connection.label}`}
                meta={
                  <View style={styles.rowMeta}>
                    <StatusChip value={student.status} />
                    {student.connection !== 'ONLINE' && (
                      <connection.icon color={colors.textMuted} size={14} strokeWidth={2.4} />
                    )}
                  </View>
                }
                onPress={() => setSelectedId(student.id)}
                right={
                  <View style={styles.average}>
                    <Text style={styles.averageValue}>
                      {student.average === undefined ? '—' : formatGrade(student.average)}
                    </Text>
                    {student.average !== undefined && <Text style={styles.averageUnit}>/20</Text>}
                  </View>
                }
                selected={student.id === selected?.id}
                thumb={<StudentThumb tone={meta.color} />}
                title={student.name}
              />
            );
          })}
        </ScrollView>
      )}
    </Card>
  );

  const body = (
    <>
      <BackBar label={backLabel} onBack={onBack} />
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
  listColumn: { flex: 1, maxWidth: 420, minWidth: 0 },
  detailColumn: { flex: 1.5, minWidth: 0 },
  detailNarrow: { height: 700 },
  listCard: { gap: 12, padding: spacing.md },
  list: { gap: 4 },
  rowMeta: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, marginTop: 2 },
  average: { alignItems: 'flex-end' },
  averageValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 16 },
  averageUnit: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  stateFilters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stateFilter: {
    alignItems: 'center',
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  stateFilterText: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 12 },
  stateFilterTextActive: { color: brand.blueDeep, fontFamily: fontFamily.bold },
});
