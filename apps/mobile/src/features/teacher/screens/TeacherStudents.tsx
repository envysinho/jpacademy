import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { colors, fontFamily, spacing } from '@/theme';

import { BackBar } from '../components/BackBar';
import { StatusChip } from '../components/Chips';
import { LoadMoreFooter } from '../components/LoadMoreFooter';
import { PanelState } from '../components/PanelState';
import { RECORD_GAP, RecordCard } from '../components/RecordCard';
import { SearchField } from '../components/SearchField';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { connectionMeta, statusMeta } from '../components/statusVisuals';
import { StudentProfilePanel } from '../components/StudentProfilePanel';
import { StudentThumb } from '../components/StudentThumb';
import { ViewToggle, type ViewMode } from '../components/ViewToggle';
import { usePersistentState, useScrollMemory } from '../ui/moduleState';
import type { SectionParams, StudentsFilter, TeacherNavigate } from '../ui/navigation';
import type { StudentRecord } from '../ui/portalContract';
import { formatGrade, studentById } from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { relativeTime } from '../ui/time';
import { usePagedList } from '../ui/usePagedList';

import { ActivityHistory } from './ActivityHistory';

const PAGE_SIZE = 12;
/** Ancho mínimo legible de una tarjeta de la cuadrícula. */
const MIN_CARD = 300;
const MAX_COLUMNS = 4;
/** Por debajo, el buscador va en una fila y los filtros en otra. */
const WIDE_TOOLBAR = 940;

const normalize = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Filtros por estado (la conexión es otra dimensión). Definiciones ajustables al modelo, no
 * reglas definitivas:
 * - Requieren atención: espera ayuda, requiere intervención o está en atención.
 * - Sin intervención: conectados sin solicitud abierta.
 * - Sin conexión: desconectados (siguen en «Todos», pero no cuentan como conectados).
 */
const NEEDS_ATTENTION = new Set(['NEEDS_INTERVENTION', 'WAITING_HELP', 'IN_ATTENTION']);
const FILTERS: { key: StudentsFilter; label: string; match: (s: StudentRecord) => boolean }[] = [
  { key: 'all', label: 'Todos', match: () => true },
  { key: 'attention', label: 'Requieren atención', match: (s) => NEEDS_ATTENTION.has(s.status) },
  {
    key: 'calm',
    label: 'Sin intervención',
    match: (s) => s.connection === 'ONLINE' && !NEEDS_ATTENTION.has(s.status),
  },
  { key: 'offline', label: 'Sin conexión', match: (s) => s.connection !== 'ONLINE' },
];

function Average({ value }: { value?: number }) {
  if (value === undefined) {
    return (
      <View accessibilityLabel="Sin notas" style={styles.average}>
        <Text style={styles.noGrades}>Sin notas</Text>
      </View>
    );
  }
  return (
    <View accessibilityLabel={`Promedio ${formatGrade(value)} sobre 20`} style={styles.average}>
      <Text style={styles.averageValue}>{formatGrade(Math.round(value * 10) / 10)}</Text>
      <Text style={styles.averageUnit}>/20</Text>
    </View>
  );
}

/**
 * Tema o actividad reciente del alumno (sin inventar uno si no existe). En la cuadrícula solo el
 * tema, para que no se trunque; la lista añade cuándo fue.
 */
function recentLine(student: StudentRecord, now: string, withTime: boolean) {
  const topic = student.activity?.label ?? student.topic;
  const when = student.lastActivityAt ? relativeTime(student.lastActivityAt, now) : undefined;
  if (topic && when) return withTime ? `${topic} · ${when.toLowerCase()}` : topic;
  return topic ?? when ?? 'Sin actividad reciente';
}

/** Directorio: un único contenedor con buscador, filtros por estado y cuadrícula o lista. */
function StudentDirectory({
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
  const [search, setSearch] = usePersistentState('students.search', '');
  const [filter, setFilter] = usePersistentState<StudentsFilter>(
    'students.filter',
    params.studentsFilter ?? 'all',
  );
  const [mode, setMode] = usePersistentState<ViewMode>('students.mode', 'grid');
  const scroll = useScrollMemory<StudentRecord>(`students.${mode}`);

  const query = normalize(search.trim());
  const searched = api.students
    .filter((student) => !query || normalize(student.name).includes(query))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const match = FILTERS.find((item) => item.key === filter)?.match ?? (() => true);
  const items = searched.filter(match);
  const list = usePagedList({
    items,
    pageSize: PAGE_SIZE,
    resetKey: `${filter}|${query}`,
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

  const open = (student: StudentRecord) => navigate('students', { studentId: student.id });

  const renderItem = ({ item }: { item: StudentRecord }) => {
    const meta = statusMeta[item.status];
    const connection = connectionMeta[item.connection];
    const offline = item.connection !== 'ONLINE';
    const label = `${item.name}, ${meta.label}, ${connection.label}`;
    const status = (
      <View style={styles.statusRow}>
        <StatusChip short={mode === 'grid'} value={item.status} />
        {offline && (
          <View accessibilityLabel={connection.label} style={styles.connection}>
            <connection.icon color={colors.textMuted} size={14} strokeWidth={2.4} />
            {mode === 'list' && <Text style={styles.connectionText}>{connection.label}</Text>}
          </View>
        )}
      </View>
    );
    return (
      <RecordCard
        accessibilityLabel={label}
        asset={<StudentThumb size={mode === 'grid' ? 56 : 52} tone={meta.color} />}
        meta={status}
        minHeight={mode === 'grid' ? 96 : 76}
        onPress={() => open(item)}
        right={<Average value={item.average} />}
        style={cellWidth ? { width: cellWidth } : undefined}
        subtitle={recentLine(item, api.now, mode === 'list')}
        title={item.name}
      />
    );
  };

  const filters = (
    <SegmentedTabs
      accessibilityLabel="Filtrar por estado"
      fill={!wide}
      onChange={setFilter}
      options={FILTERS.map((item) => ({
        count: searched.filter(item.match).length,
        key: item.key,
        label: item.label,
      }))}
      value={filter}
    />
  );

  return (
    <View style={styles.screen}>
      <BackBar label={backLabel} onBack={onBack} />
      <FadeIn style={styles.fill}>
        <Card style={styles.container}>
          <View style={[styles.toolbar, !wide && styles.toolbarStacked]}>
            <View style={styles.toolbarRow}>
              <View style={styles.search}>
                <SearchField onChange={setSearch} placeholder="Buscar por nombre" value={search} />
              </View>
              {wide && filters}
              <ViewToggle onChange={setMode} value={mode} />
            </View>
            {!wide && filters}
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
                      },
                    }}
                    compact
                    message="Ningún estudiante coincide con la búsqueda o el filtro."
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

/** Expediente individual en el área completa (una sola superficie de scroll). */
function StudentProfileScreen({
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
  const student = studentById(api.students, params.studentId);
  if (!student) {
    return (
      <View style={styles.screen}>
        <BackBar label={backLabel} onBack={onBack} />
        <Card style={styles.fill}>
          <PanelState
            message="El estudiante no existe o no está asignado a este docente."
            title="Expediente no disponible"
            visual="student"
          />
        </Card>
      </View>
    );
  }
  return (
    <StudentProfilePanel
      api={api}
      backBar={<BackBar label={backLabel ?? 'Volver a Estudiantes'} onBack={onBack} />}
      initialTab={params.profileTab}
      navigate={navigate}
      student={student}
    />
  );
}

/**
 * Estudiantes (revisión 2): directorio → perfil independiente → Volver. Subvista «Historial
 * general de actividad» accesible desde Inicio (sin opción nueva en el sidebar).
 */
export function TeacherStudents(props: {
  backLabel?: string;
  navigate: TeacherNavigate;
  onBack?: () => void;
  params: SectionParams;
}) {
  if (props.params.studentId) return <StudentProfileScreen {...props} />;
  if (props.params.studentsView === 'activity') return <ActivityHistory {...props} />;
  return <StudentDirectory {...props} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  container: { flex: 1, gap: spacing.md, padding: spacing.md },
  toolbar: { gap: spacing.sm },
  toolbarStacked: {},
  toolbarRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  search: { flex: 1, minWidth: 200 },
  listContent: { gap: RECORD_GAP, paddingBottom: spacing.sm },
  gridRow: { gap: RECORD_GAP },
  statusRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, marginTop: 2 },
  connection: { alignItems: 'center', flexDirection: 'row', gap: 4 },
  connectionText: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12 },
  average: { alignItems: 'flex-end', minWidth: 44 },
  averageValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 18 },
  averageUnit: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  noGrades: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 12 },
});
