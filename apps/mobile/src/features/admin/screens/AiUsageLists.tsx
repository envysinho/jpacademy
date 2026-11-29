import { Lock, Sparkles, UserRound } from 'lucide-react-native';
import { useMemo } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { Raised3D } from '@/components/Raised3D';
import { SceneStatTile } from '@/components/SceneStatTile';
import { CardHeader } from '@/features/dashboard/components/home/CardHeader';
import { ActionButton } from '@/features/teacher/components/ActionButton';
import { BackBar } from '@/features/teacher/components/BackBar';
import { BarChart3D } from '@/features/teacher/components/BarChart3D';
import { ModalityTag, Tag } from '@/features/teacher/components/Chips';
import { LoadMoreFooter } from '@/features/teacher/components/LoadMoreFooter';
import { Notice } from '@/features/teacher/components/Notice';
import { PanelState } from '@/features/teacher/components/PanelState';
import { RECORD_GAP, RecordCard } from '@/features/teacher/components/RecordCard';
import { SearchField } from '@/features/teacher/components/SearchField';
import { SegmentedTabs } from '@/features/teacher/components/SegmentedTabs';
import { StudentThumb } from '@/features/teacher/components/StudentThumb';
import { statusMeta } from '@/features/teacher/components/statusVisuals';
import { usePersistentState, useScrollMemory } from '@/features/teacher/ui/moduleState';
import { clock, dayLabel } from '@/features/teacher/ui/time';
import { usePagedList } from '@/features/teacher/ui/usePagedList';
import { categories, colors, fontFamily, spacing, status } from '@/theme';

import { BRAND, FilterMenu, Footnote, ListShell, TeacherThumb } from '../components/AdminParts';
import type { AdminStudent, AiEventStatus, AiFeature, AiUsageEvent } from '../data/adminContract';
import { useAdminPortal } from '../data/AdminPortalData';
import {
  aiPeriodLabels,
  costOf,
  dailySeries,
  eventStatusMeta,
  FEATURE_ORDER,
  featureMeta,
  formatTokens,
  formatUsd,
  groupUsage,
  summarize,
  type AiPeriod,
} from '../ui/aiUsage';
import type { AdminNavigate, AdminParams, TeacherFilter } from '../ui/navigation';
import { byId, normalize, teacherName } from '../ui/selectors';

import { FeatureBars, ShareBar, useAiData, type AiData } from './AdminAiUsage';

const PAGE_SIZE = 15;

/** Cifras compactas a la derecha de un registro (tokens, interacciones, costo). */
function UsageFigures({ cost, events, tokens }: { cost: number; events: number; tokens: number }) {
  return (
    <View style={styles.figures}>
      <View style={styles.figure}>
        <Text style={styles.figureValue}>{formatTokens(tokens)}</Text>
        <Text style={styles.figureLabel}>tokens</Text>
      </View>
      <View style={styles.figure}>
        <Text style={styles.figureValue}>{events}</Text>
        <Text style={styles.figureLabel}>interacciones</Text>
      </View>
      <View style={[styles.figure, styles.costFigure]}>
        <Text style={styles.figureValue}>{formatUsd(cost)}</Text>
        <Text style={styles.figureLabel}>costo estimado</Text>
      </View>
    </View>
  );
}

// ── Por estudiante ──────────────────────────────────────────────────────────

type StudentUsage = { cost: number; events: number; student: AdminStudent; tokens: number };

export function AiStudentsView({
  data,
  navigate,
  params,
}: {
  data: AiData;
  navigate: AdminNavigate;
  params: AdminParams;
}) {
  const api = useAdminPortal();
  const [search, setSearch] = usePersistentState('ai.students.search', '');
  const [teacher, setTeacher] = usePersistentState<TeacherFilter>(
    'ai.students.teacher',
    params.teacherFilter ?? 'all',
  );
  const query = normalize(search.trim());
  const resetKey = `${query}|${teacher}|${data.range.start}`;
  const scroll = useScrollMemory<StudentUsage>('ai.students', resetKey);
  const rows = useMemo(() => {
    const groups = groupUsage(data.events, data.rates, (event) => event.studentId);
    return groups
      .map((group) => ({
        cost: group.cost,
        events: group.events,
        student: byId(api.students, group.key),
        tokens: group.total,
      }))
      .filter((row): row is StudentUsage => Boolean(row.student));
  }, [api.students, data]);
  const items = rows.filter(
    (row) =>
      (!query || normalize(row.student.name).includes(query)) &&
      (teacher === 'all' ||
        (teacher === 'none' ? !row.student.teacherId : row.student.teacherId === teacher)),
  );
  const list = usePagedList({ items, pageSize: PAGE_SIZE, resetKey, stateKey: 'ai.students' });
  const spikes = new Set(
    api.ai.alerts.filter((alert) => alert.kind === 'SPIKE').map((alert) => alert.studentId),
  );

  return (
    <ListShell
      right={
        <FilterMenu
          label="Docente"
          onChange={setTeacher}
          options={[
            { key: 'all', label: 'Todos los docentes' },
            ...api.teachers.map((item) => ({ key: item.id, label: item.name })),
            { key: 'none', label: 'Sin docente asignado' },
          ]}
          value={teacher}
        />
      }
      subtitle="Mayor costo primero"
      title="Consumo por estudiante"
      toolbar={<SearchField onChange={setSearch} placeholder="Buscar estudiante" value={search} />}
    >
      <FlatList
        {...scroll}
        contentContainerStyle={styles.listContent}
        data={list.visible}
        keyExtractor={(item) => item.student.id}
        ListEmptyComponent={
          <PanelState
            compact
            message="Sin consumo para este filtro."
            title="Sin datos"
            visual="ai"
          />
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <LoadMoreFooter list={list} noun="estudiantes" quiet />
            <Footnote>
              Solo cifras de uso: no se muestra el contenido de las conversaciones. El acceso por
              estudiante requerirá permisos y auditoría (pendiente).
            </Footnote>
          </View>
        }
        renderItem={({ item }) => (
          <RecordCard
            accessibilityLabel={`${item.student.name}: ${formatTokens(item.tokens)} tokens, ${item.events} interacciones, ${formatUsd(item.cost)}`}
            asset={<StudentThumb size={44} tone={statusMeta[item.student.status].color} />}
            highlight={spikes.has(item.student.id) ? status.ai : undefined}
            meta={
              spikes.has(item.student.id) ? (
                <Tag icon={Sparkles} label="Incremento inusual" tone="ai" />
              ) : undefined
            }
            minHeight={66}
            onPress={() => navigate('ai', { aiStudentId: item.student.id, aiView: 'students' })}
            right={<UsageFigures cost={item.cost} events={item.events} tokens={item.tokens} />}
            subtitle={`${teacherName(api.teachers, item.student.teacherId)} · ${item.student.modality === 'REINFORCEMENT' ? 'Reforzamiento' : 'Acompañamiento'}`}
            title={item.student.name}
          />
        )}
        style={styles.list}
      />
    </ListShell>
  );
}

// ── Por docente ─────────────────────────────────────────────────────────────

export function AiTeachersView({
  data,
  narrow,
  navigate,
  period,
}: {
  data: AiData;
  narrow: boolean;
  navigate: AdminNavigate;
  period: AiPeriod;
}) {
  const api = useAdminPortal();
  const teacherOf = (event: AiUsageEvent) => {
    if (!event.studentId) return 'SYSTEM';
    return byId(api.students, event.studentId)?.teacherId ?? 'NONE';
  };
  const groups = groupUsage(data.events, data.rates, teacherOf);
  const days = dailySeries(data.events, data.rates, data.range.start, data.range.end).slice(-5);
  const cards = [...api.teachers.map((teacher) => teacher.id), 'NONE', 'SYSTEM']
    .map((key) => ({ group: groups.find((item) => item.key === key), key }))
    .filter((item) => item.group);

  return (
    <ScrollView contentContainerStyle={styles.embedded}>
      <Notice tone="practicing">
        Atribución: cada evento pertenece a un estudiante (o al sistema). El consumo de un docente
        es la suma de sus estudiantes asignados; ningún evento se cuenta dos veces.
      </Notice>
      <View style={styles.grid}>
        {cards.map(({ group, key }) => {
          if (!group) return null;
          const teacher = byId(api.teachers, key);
          const own = data.events.filter((event) => teacherOf(event) === key);
          const byModality = groupUsage(
            own,
            data.rates,
            (event) => byId(api.students, event.studentId)?.modality,
          );
          const series = days.map((day) => ({
            display: undefined as string | undefined,
            label: String(Number(day.day.slice(8, 10))),
            value: own
              .filter((event) => event.at.slice(0, 10) === day.day)
              .reduce((sum, event) => sum + event.inputTokens + event.outputTokens, 0),
          }));
          const title =
            teacher?.name ?? (key === 'NONE' ? 'Sin docente asignado' : 'Sistema (sin estudiante)');
          return (
            <Card key={key} style={[styles.teacherCard, narrow && styles.teacherCardNarrow]}>
              <View style={styles.teacherHead}>
                {teacher ? (
                  <TeacherThumb presence={teacher.presence} size={44} />
                ) : (
                  <View style={styles.systemThumb}>
                    <Sparkles color={status.ai.ink} size={20} strokeWidth={2.2} />
                  </View>
                )}
                <View style={styles.fill}>
                  <Text numberOfLines={1} style={styles.teacherName}>
                    {title}
                  </Text>
                  <Text style={styles.caption}>
                    {formatTokens(group.total)} tokens · {group.events} interacciones
                  </Text>
                </View>
                <Text style={styles.cost}>{formatUsd(group.cost)}</Text>
              </View>
              <BarChart3D
                data={series.map((item) => ({
                  ...item,
                  display: `${Math.round(item.value / 1000)}k`,
                }))}
                height={96}
                palette={status.ai}
              />
              <View style={styles.tags}>
                {byModality.map((item) => (
                  <Tag
                    key={item.key}
                    label={`${item.key === 'REINFORCEMENT' ? 'Reforzamiento' : 'Acompañamiento'} ${formatUsd(item.cost)}`}
                  />
                ))}
              </View>
              {teacher && (
                <ActionButton
                  icon={UserRound}
                  label="Ver estudiantes"
                  onPress={() => navigate('ai', { aiView: 'students', teacherFilter: teacher.id })}
                />
              )}
            </Card>
          );
        })}
      </View>
      <Footnote>
        Evolución: tokens por día en los últimos 5 días del periodo (
        {aiPeriodLabels[period].toLowerCase()}).
      </Footnote>
    </ScrollView>
  );
}

// ── Historial ───────────────────────────────────────────────────────────────

export function AiHistoryView({ data, navigate }: { data: AiData; navigate: AdminNavigate }) {
  const api = useAdminPortal();
  const [search, setSearch] = usePersistentState('ai.history.search', '');
  const [feature, setFeature] = usePersistentState<'all' | AiFeature>('ai.history.feature', 'all');
  const [model, setModel] = usePersistentState<string>('ai.history.model', 'all');
  const [state, setState] = usePersistentState<'all' | AiEventStatus>('ai.history.status', 'all');
  const query = normalize(search.trim());
  const resetKey = `${query}|${feature}|${model}|${state}|${data.range.start}`;
  const scroll = useScrollMemory<AiUsageEvent>('ai.history', resetKey);
  const items = data.events.filter((event) => {
    if (feature !== 'all' && event.feature !== feature) return false;
    if (model !== 'all' && event.modelId !== model) return false;
    if (state !== 'all' && event.status !== state) return false;
    if (!query) return true;
    const name = byId(api.students, event.studentId)?.name ?? 'sistema';
    return normalize(name).includes(query);
  });
  const list = usePagedList({ items, pageSize: 20, resetKey, stateKey: 'ai.history' });

  const toolbar = (
    <View style={styles.toolbar}>
      <View style={styles.search}>
        <SearchField onChange={setSearch} placeholder="Buscar por usuario" value={search} />
      </View>
      <FilterMenu
        label="Funcionalidad"
        onChange={setFeature}
        options={[
          { key: 'all', label: 'Todas' },
          ...FEATURE_ORDER.map((key) => ({ key, label: featureMeta[key].label })),
        ]}
        value={feature}
      />
      <FilterMenu
        label="Modelo"
        onChange={setModel}
        options={[
          { key: 'all', label: 'Todos' },
          ...api.ai.models.map((item) => ({ key: item.id, label: item.label })),
        ]}
        value={model}
      />
      <FilterMenu
        label="Estado"
        onChange={setState}
        options={[
          { key: 'all', label: 'Todos' },
          { key: 'RECORDED', label: 'Registrado' },
          { key: 'ESTIMATED', label: 'Estimado' },
          { key: 'FAILED', label: 'Fallido' },
        ]}
        value={state}
      />
    </View>
  );

  return (
    <ListShell
      subtitle={`${items.length} eventos · más recientes primero`}
      title="Historial de consumo"
      toolbar={toolbar}
    >
      <FlatList
        {...scroll}
        contentContainerStyle={styles.historyContent}
        data={list.visible}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <PanelState
            compact
            message="No hay eventos para estos filtros."
            title="Sin eventos"
            visual="ai"
          />
        }
        ListFooterComponent={<LoadMoreFooter list={list} noun="eventos" quiet />}
        renderItem={({ item }) => {
          const student = byId(api.students, item.studentId);
          const meta = eventStatusMeta[item.status];
          return (
            <Pressable
              accessibilityLabel={`${dayLabel(item.at, api.now)} ${clock(item.at)}, ${featureMeta[item.feature].label}, ${formatTokens(item.inputTokens)} de entrada, ${formatTokens(item.outputTokens)} de salida, ${formatUsd(costOf(item, data.rates), true)}, ${student?.name ?? 'Sistema'}, ${meta.label}`}
              accessibilityRole={student ? 'button' : undefined}
              disabled={!student}
              onPress={() =>
                student && navigate('ai', { aiStudentId: student.id, aiView: 'history' })
              }
            >
              {({ pressed }) => (
                <Raised3D
                  depth={2}
                  faceStyle={styles.event}
                  pressed={pressed}
                  radius={12}
                  variant="white"
                >
                  <View style={styles.colWhen}>
                    <Text style={styles.cellStrong}>{clock(item.at)}</Text>
                    <Text style={styles.caption}>{dayLabel(item.at, api.now)}</Text>
                  </View>
                  <View style={styles.colFeature}>
                    <Text numberOfLines={1} style={styles.cellStrong}>
                      {featureMeta[item.feature].label}
                    </Text>
                    <Text numberOfLines={1} style={styles.caption}>
                      {data.rates.get(item.modelId)?.label ?? item.modelId}
                    </Text>
                  </View>
                  <View style={styles.colUser}>
                    <Text numberOfLines={1} style={styles.cell}>
                      {student?.name ?? 'Sistema'}
                    </Text>
                    <Text numberOfLines={1} style={styles.caption}>
                      {student ? teacherName(api.teachers, student.teacherId) : 'Sin estudiante'}
                    </Text>
                  </View>
                  <View style={styles.colNumber}>
                    <Text style={styles.cell}>{formatTokens(item.inputTokens)}</Text>
                    <Text style={styles.caption}>entrada</Text>
                  </View>
                  <View style={styles.colNumber}>
                    <Text style={styles.cell}>{formatTokens(item.outputTokens)}</Text>
                    <Text style={styles.caption}>salida</Text>
                  </View>
                  <View style={styles.colCost}>
                    <Text style={styles.cellStrong}>
                      {formatUsd(costOf(item, data.rates), true)}
                    </Text>
                    <Text style={styles.caption}>estimado</Text>
                  </View>
                  <View style={styles.colStatus}>
                    <Tag label={meta.label} tone={meta.tone} />
                  </View>
                </Raised3D>
              )}
            </Pressable>
          );
        }}
        style={styles.list}
      />
    </ListShell>
  );
}

// ── Detalle de un estudiante ────────────────────────────────────────────────

export function AiStudentDetail({
  backLabel,
  navigate,
  onBack,
  period,
  setPeriod,
  studentId,
}: {
  backLabel?: string;
  navigate: AdminNavigate;
  onBack?: () => void;
  period: AiPeriod;
  setPeriod: (period: AiPeriod) => void;
  studentId: string;
}) {
  const api = useAdminPortal();
  const data = useAiData(period);
  const student = byId(api.students, studentId);
  const back = <BackBar label={backLabel ?? 'Volver a Uso de IA'} onBack={onBack} />;
  if (!student) {
    return (
      <ScrollView contentContainerStyle={styles.page}>
        {back}
        <Card>
          <PanelState message="El estudiante no existe." title="No disponible" visual="ai" />
        </Card>
      </ScrollView>
    );
  }
  const own = data.events.filter((event) => event.studentId === studentId);
  const summary = summarize(own, data.rates);
  const ownData: AiData = { ...data, events: own, summary };
  const features = new Set(own.map((event) => event.feature)).size;
  const history = api.ai.events.filter((event) => event.studentId === studentId);
  const end = Date.parse(api.now);
  const series = dailySeries(history, data.rates, end - 13 * 86_400_000, end);
  const spike = api.ai.alerts.find(
    (alert) => alert.kind === 'SPIKE' && alert.studentId === studentId,
  );

  return (
    <ScrollView contentContainerStyle={styles.page}>
      {back}
      <Card style={styles.detailHeader}>
        <StudentThumb size={64} tone={statusMeta[student.status].color} />
        <View style={styles.fill}>
          <Text style={styles.detailName}>{student.name}</Text>
          <View style={styles.tags}>
            <ModalityTag value={student.modality} />
            <Tag label={teacherName(api.teachers, student.teacherId)} />
            <Tag icon={Lock} label="Sin contenido de conversaciones" />
          </View>
        </View>
        <ActionButton
          icon={UserRound}
          label="Ver expediente"
          onPress={() => navigate('students', { studentId })}
        />
      </Card>
      {spike && (
        <Notice icon={Sparkles} tone="ai">
          {spike.title}: {spike.detail}
        </Notice>
      )}
      <SegmentedTabs
        accessibilityLabel="Periodo"
        onChange={setPeriod}
        options={(['today', 'week', 'month'] as const).map((key) => ({
          key,
          label: aiPeriodLabels[key],
        }))}
        value={period}
      />
      <View style={styles.row}>
        {[
          {
            caption: aiPeriodLabels[period],
            kind: 'ai' as const,
            label: 'Tokens',
            palette: status.ai,
            value: formatTokens(summary.total),
          },
          {
            caption: `${formatTokens(summary.input)} entrada · ${formatTokens(summary.output)} salida`,
            kind: 'chat' as const,
            label: 'Interacciones',
            palette: BRAND,
            value: summary.events,
          },
          {
            caption: 'Tarifas configuradas',
            kind: 'coin' as const,
            label: 'Costo estimado',
            palette: categories.orange,
            value: formatUsd(summary.cost),
          },
          {
            caption: 'De 5 disponibles',
            kind: 'board' as const,
            label: 'Funcionalidades usadas',
            palette: categories.green,
            value: features,
          },
        ].map((tile) => (
          <View key={tile.label} style={styles.fill}>
            <SceneStatTile chevron={false} compact variant="filter" {...tile} />
          </View>
        ))}
      </View>
      <View style={styles.row}>
        <Card style={[styles.card, styles.wide]}>
          <CardHeader
            clay={{ kind: 'chart', palette: status.ai }}
            icon={Sparkles}
            title="Evolución del consumo"
          />
          <Text style={styles.caption}>Tokens por día · últimos 14 días</Text>
          <BarChart3D
            data={series.map((day) => ({
              display: formatTokens(day.tokens),
              label: String(Number(day.day.slice(8, 10))),
              value: day.tokens,
            }))}
            height={150}
            palette={status.ai}
          />
        </Card>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'ai', palette: status.ai }}
            icon={Sparkles}
            title="Funcionalidades utilizadas"
          />
          {own.length ? (
            <FeatureBars data={ownData} />
          ) : (
            <Text style={styles.caption}>Sin consumo en el periodo.</Text>
          )}
        </Card>
      </View>
      <Card style={styles.card}>
        <CardHeader clay={{ kind: 'monitor', palette: BRAND }} icon={Sparkles} title="Por modelo" />
        {groupUsage(own, data.rates, (event) => event.modelId).map((group) => (
          <ShareBar
            key={group.key}
            caption={`${formatTokens(group.total)} tokens · ${group.events} interacciones`}
            label={data.rates.get(group.key)?.label ?? group.key}
            palette={BRAND}
            share={summary.cost ? group.cost / summary.cost : 0}
            value={formatUsd(group.cost)}
          />
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.md, padding: spacing.lg },
  embedded: { gap: spacing.md, paddingBottom: spacing.lg },
  fill: { flex: 1, minWidth: 0 },
  wide: { flex: 1.5, minWidth: 0 },
  row: { flexDirection: 'row', gap: spacing.md },
  list: { flexGrow: 0 },
  listContent: { gap: RECORD_GAP },
  historyContent: { gap: 6 },
  footer: { gap: spacing.sm },
  toolbar: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  search: { flexGrow: 1, minWidth: 200 },
  caption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 11.5 },
  card: { gap: 12, padding: 20 },
  figures: { alignItems: 'center', flexDirection: 'row', gap: spacing.md },
  figure: { alignItems: 'flex-end', minWidth: 60 },
  costFigure: { minWidth: 86 },
  figureValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 15 },
  figureLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  teacherCard: { flexBasis: '31%', flexGrow: 1, gap: 10, padding: 16 },
  teacherCardNarrow: { flexBasis: '45%' },
  teacherHead: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  teacherName: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 15 },
  cost: { color: colors.text, fontFamily: fontFamily.extrabold, fontSize: 16 },
  systemThumb: {
    alignItems: 'center',
    backgroundColor: status.ai.soft,
    borderRadius: 12,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  tags: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  event: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  colWhen: { width: 62 },
  colFeature: { flex: 1.3, minWidth: 0 },
  colUser: { flex: 1.2, minWidth: 0 },
  colNumber: { alignItems: 'flex-end', width: 58 },
  colCost: { alignItems: 'flex-end', width: 92 },
  colStatus: { alignItems: 'flex-end', width: 96 },
  cell: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 13 },
  cellStrong: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  detailHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
  },
  detailName: {
    color: colors.text,
    fontFamily: fontFamily.bold,
    fontSize: 22,
    letterSpacing: -0.4,
  },
});
