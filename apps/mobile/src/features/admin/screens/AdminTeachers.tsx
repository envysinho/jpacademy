import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { BackBar } from '@/features/teacher/components/BackBar';
import { Tag } from '@/features/teacher/components/Chips';
import { PanelState } from '@/features/teacher/components/PanelState';
import { RECORD_GAP, RecordCard } from '@/features/teacher/components/RecordCard';
import { SearchField } from '@/features/teacher/components/SearchField';
import { SegmentedTabs } from '@/features/teacher/components/SegmentedTabs';
import { ViewToggle, type ViewMode } from '@/features/teacher/components/ViewToggle';
import { usePersistentState, useScrollMemory } from '@/features/teacher/ui/moduleState';
import { relativeTime } from '@/features/teacher/ui/time';
import { colors, fontFamily, spacing, status } from '@/theme';

import {
  FilterMenu,
  Footnote,
  PresenceTag,
  presenceMeta,
  TeacherThumb,
} from '../components/AdminParts';
import type { AdminTeacher } from '../data/adminContract';
import { useAdminPortal } from '../data/AdminPortalData';
import type { AdminTeachersFilter } from '../ui/navigation';
import {
  loadLabels,
  loadLevel,
  normalize,
  teacherMetrics,
  type TeacherMetrics,
} from '../ui/selectors';

import { AdminTeacherFile } from './AdminTeacherFile';
import type { AdminScreenProps } from './AdminPortalScreen';

const MIN_CARD = 330;
const MAX_COLUMNS = 3;

type LoadFilter = 'all' | 'high' | 'normal' | 'none';
type ActivityFilter = 'all' | 'hour' | 'today' | 'older';
type SizeFilter = 'all' | 'small' | 'large';

const FILTERS: { key: AdminTeachersFilter; label: string; match: (t: AdminTeacher) => boolean }[] =
  [
    { key: 'all', label: 'Todos', match: () => true },
    {
      key: 'active',
      label: 'Activos',
      match: (t) => t.presence === 'AVAILABLE' || t.presence === 'ATTENDING',
    },
    { key: 'AVAILABLE', label: 'Disponibles', match: (t) => t.presence === 'AVAILABLE' },
    { key: 'ATTENDING', label: 'Atendiendo', match: (t) => t.presence === 'ATTENDING' },
    { key: 'IDLE', label: 'Inactivos', match: (t) => t.presence === 'IDLE' },
    { key: 'OFFLINE', label: 'Sin conexión', match: (t) => t.presence === 'OFFLINE' },
  ];

/** Cifra compacta de la tarjeta (mismo periodo para todos los docentes). */
function Stat({ label, tone, value }: { label: string; tone?: string; value: number }) {
  return (
    <View accessibilityLabel={`${label}: ${value}`} style={styles.stat}>
      <Text style={[styles.statValue, tone ? { color: tone } : null]}>{value}</Text>
      <Text numberOfLines={2} style={styles.statLabel}>
        {label}
      </Text>
    </View>
  );
}

function Directory({ backLabel, navigate, onBack, params }: AdminScreenProps) {
  const api = useAdminPortal();
  const [width, setWidth] = useState(0);
  const [search, setSearch] = usePersistentState('teachers.search', '');
  const [filter, setFilter] = usePersistentState<AdminTeachersFilter>(
    'teachers.filter',
    params.teachersFilter ?? 'all',
  );
  const [load, setLoad] = usePersistentState<LoadFilter>('teachers.load', 'all');
  const [activity, setActivity] = usePersistentState<ActivityFilter>('teachers.activity', 'all');
  const [size, setSize] = usePersistentState<SizeFilter>('teachers.size', 'all');
  const [mode, setMode] = usePersistentState<ViewMode>('teachers.mode', 'grid');
  const query = normalize(search.trim());
  const scroll = useScrollMemory<AdminTeacher>(
    `teachers.${mode}`,
    `${filter}|${load}|${activity}|${size}|${query}`,
  );

  const metrics = new Map<string, TeacherMetrics>(
    api.teachers.map((teacher) => [teacher.id, teacherMetrics(api, teacher.id, 'month')]),
  );
  const nowMs = Date.parse(api.now);
  const minutesSince = (teacher: AdminTeacher) =>
    teacher.lastActivityAt ? (nowMs - Date.parse(teacher.lastActivityAt)) / 60_000 : Infinity;
  const median = (() => {
    const sizes = api.teachers
      .map((teacher) => metrics.get(teacher.id)?.students ?? 0)
      .sort((a, b) => a - b);
    return sizes[Math.floor(sizes.length / 2)] ?? 0;
  })();

  const scoped = api.teachers.filter((teacher) => {
    const m = metrics.get(teacher.id);
    if (!m) return false;
    if (query && !normalize(teacher.name).includes(query)) return false;
    if (load !== 'all' && loadLevel(m) !== load) return false;
    const since = minutesSince(teacher);
    if (activity === 'hour' && since > 60) return false;
    if (activity === 'today' && since > 24 * 60) return false;
    if (activity === 'older' && since <= 24 * 60) return false;
    if (size === 'small' && m.students > median) return false;
    if (size === 'large' && m.students <= median) return false;
    return true;
  });
  const match = FILTERS.find((item) => item.key === filter)?.match ?? (() => true);
  const items = scoped.filter(match).sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const columns =
    mode === 'grid' && width > 0
      ? Math.max(
          1,
          Math.min(MAX_COLUMNS, Math.floor((width + RECORD_GAP) / (MIN_CARD + RECORD_GAP))),
        )
      : 1;
  const cellWidth = columns > 1 ? (width - RECORD_GAP * (columns - 1)) / columns : undefined;

  const renderItem = ({ item }: { item: AdminTeacher }) => {
    const m = metrics.get(item.id) as TeacherMetrics;
    const level = loadLevel(m);
    const when = item.lastActivityAt ? relativeTime(item.lastActivityAt, api.now) : 'Sin actividad';
    const stats = (
      <View style={styles.stats}>
        <Stat label="estudiantes" value={m.students} />
        <Stat
          label="requieren atención"
          tone={m.needAttention ? status.intervention.ink : undefined}
          value={m.needAttention}
        />
        <Stat
          label="en espera"
          tone={m.pending ? status.waiting.ink : undefined}
          value={m.pending}
        />
        <Stat label="resueltas este mes" value={m.resolved} />
      </View>
    );
    return (
      <RecordCard
        accessibilityLabel={`${item.name}, ${presenceMeta[item.presence].label}, ${m.students} estudiantes, ${m.pending} solicitudes en espera, última actividad ${when}`}
        asset={<TeacherThumb presence={item.presence} size={mode === 'grid' ? 60 : 52} />}
        meta={
          mode === 'grid' ? (
            <View style={styles.gridMeta}>
              <View style={styles.metaRow}>
                <PresenceTag value={item.presence} />
                {level === 'high' && <Tag label={loadLabels.high} tone="waiting" />}
                <Text numberOfLines={1} style={styles.when}>
                  {when}
                </Text>
              </View>
              {stats}
            </View>
          ) : (
            <View style={styles.metaRow}>
              <PresenceTag value={item.presence} />
              <Tag label={loadLabels[level]} tone={level === 'high' ? 'waiting' : undefined} />
              <Text numberOfLines={1} style={styles.when}>
                {when}
              </Text>
            </View>
          )
        }
        minHeight={mode === 'grid' ? 150 : 76}
        onPress={() => navigate('teachers', { teacherId: item.id })}
        right={mode === 'list' ? stats : undefined}
        style={cellWidth ? { width: cellWidth } : undefined}
        subtitle={item.subjects.join(' · ')}
        title={item.name}
      />
    );
  };

  const tabs = (
    <SegmentedTabs
      accessibilityLabel="Filtrar por estado"
      fill
      onChange={setFilter}
      options={FILTERS.map((item) => ({
        count: scoped.filter(item.match).length,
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
          <View style={styles.toolbar}>
            <View style={styles.toolbarRow}>
              <View style={styles.search}>
                <SearchField onChange={setSearch} placeholder="Buscar docente" value={search} />
              </View>
              <FilterMenu
                label="Carga"
                onChange={setLoad}
                options={[
                  { key: 'all', label: 'Todas' },
                  { key: 'high', label: 'Carga alta' },
                  { key: 'normal', label: 'Carga normal' },
                  { key: 'none', label: 'Sin solicitudes' },
                ]}
                value={load}
              />
              <FilterMenu
                label="Actividad"
                onChange={setActivity}
                options={[
                  { key: 'all', label: 'Cualquiera' },
                  { key: 'hour', label: 'Última hora' },
                  { key: 'today', label: 'Últimas 24 h' },
                  { key: 'older', label: 'Hace más de 24 h' },
                ]}
                value={activity}
              />
              <FilterMenu
                label="Estudiantes"
                onChange={setSize}
                options={[
                  { key: 'all', label: 'Cualquier cantidad' },
                  { key: 'small', label: `Hasta ${median}` },
                  { key: 'large', label: `Más de ${median}` },
                ]}
                value={size}
              />
            </View>
            <View style={styles.tabsRow}>
              <View style={styles.flex}>{tabs}</View>
              <ViewToggle onChange={setMode} value={mode} />
            </View>
          </View>
          <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.fill}>
            {width > 0 && (
              <FlatList
                key={`${mode}-${columns}`}
                {...scroll}
                columnWrapperStyle={columns > 1 ? styles.gridRow : undefined}
                contentContainerStyle={styles.listContent}
                data={items}
                keyExtractor={(item) => item.id}
                ListEmptyComponent={
                  <PanelState
                    action={{
                      label: 'Quitar filtros',
                      onPress: () => {
                        setSearch('');
                        setFilter('all');
                        setLoad('all');
                        setActivity('all');
                        setSize('all');
                      },
                    }}
                    compact
                    message="Ningún docente coincide con la búsqueda o los filtros."
                    title="Sin resultados"
                    visual="teacher"
                  />
                }
                ListFooterComponent={
                  <Footnote>
                    Cifras de este mes para todos los docentes (mismo periodo). Son indicadores
                    operativos, no una calificación del docente. Carga alta = 3 o más solicitudes en
                    espera, o abiertas sobre la cuarta parte de sus estudiantes (criterio
                    provisional).
                  </Footnote>
                }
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

/** Docentes (supervisión del equipo): vista general → expediente → Volver. */
export function AdminTeachers(props: AdminScreenProps) {
  if (props.params.teacherId)
    return <AdminTeacherFile {...props} teacherId={props.params.teacherId} />;
  return <Directory {...props} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  container: { flex: 1, gap: spacing.md, padding: spacing.md },
  toolbar: { gap: spacing.sm },
  toolbarRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  search: { flexGrow: 1, minWidth: 200 },
  listContent: { gap: RECORD_GAP, paddingBottom: spacing.sm },
  gridRow: { gap: RECORD_GAP },
  gridMeta: { gap: 10, marginTop: 4 },
  metaRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  when: { color: colors.textMuted, flexShrink: 1, fontFamily: fontFamily.medium, fontSize: 12 },
  flex: { flex: 1, minWidth: 0 },
  tabsRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, minWidth: 0 },
  statValue: { color: colors.text, fontFamily: fontFamily.extrabold, fontSize: 18 },
  statLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
});
