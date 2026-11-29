import { GraduationCap, Repeat } from 'lucide-react-native';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Clay3DIcon } from '@/components/Clay3DIcon';
import { FadeIn } from '@/components/FadeIn';
import { SoftScene } from '@/components/SoftScene';
import { SubjectThumb, WaitChip } from '@/features/teacher/components/AttentionParts';
import { BackBar } from '@/features/teacher/components/BackBar';
import { Tag } from '@/features/teacher/components/Chips';
import { LoadMoreFooter } from '@/features/teacher/components/LoadMoreFooter';
import {
  CardLabel,
  CardLink,
  CardValue,
  HeaderRow,
  HeroStatusCard,
  SceneCard,
} from '@/features/teacher/components/ModuleHeader';
import { PanelState } from '@/features/teacher/components/PanelState';
import { RECORD_GAP, RecordCard } from '@/features/teacher/components/RecordCard';
import { SegmentedTabs } from '@/features/teacher/components/SegmentedTabs';
import {
  appointmentMeta,
  reasonMeta,
  requestStatusMeta,
} from '@/features/teacher/components/statusVisuals';
import { usePersistentState, useScrollMemory } from '@/features/teacher/ui/moduleState';
import type { HelpRequest } from '@/features/teacher/ui/portalContract';
import { clock, dayLabel, duration, minutesBetween, timeOf } from '@/features/teacher/ui/time';
import { usePagedList } from '@/features/teacher/ui/usePagedList';
import { brand, categories, colors, fontFamily, spacing, status } from '@/theme';

import { FilterMenu, ListShell } from '../components/AdminParts';
import type { AdminAppointment } from '../data/adminContract';
import { useAdminPortal } from '../data/AdminPortalData';
import type { AdminAttentionsView, TeacherFilter } from '../ui/navigation';
import {
  activeRequests,
  average,
  byId,
  pendingRequests,
  RECURRENT_MIN,
  resolvedRequests,
  responsibleOf,
  teacherName,
} from '../ui/selectors';

import { AdminAppointmentDetail, AdminRequestDetail } from './AdminAttentionDetail';
import type { AdminScreenProps } from './AdminPortalScreen';

const PAGE_SIZE = 14;
const ROW_HEIGHT = 72;
const ASSET = 44;
const DAY_MS = 86_400_000;

type Origin = 'all' | 'EXPLICIT' | 'AI_ESCALATION';

/**
 * Atenciones (supervisión global): cabecera de dos tarjetas, selector En espera / En atención /
 * Programadas / Historial y un único listado filtrable por docente y origen. Cada registro abre
 * su detalle con «Volver». El administrador no toma, asigna ni cierra atenciones en esta fase.
 */
export function AdminAttentions(props: AdminScreenProps) {
  const { backLabel, navigate, onBack, params } = props;
  const api = useAdminPortal();
  const [view, setView] = usePersistentState<AdminAttentionsView>(
    'attention.view',
    params.attentionsView ?? 'pending',
  );
  const [teacher, setTeacher] = usePersistentState<TeacherFilter>(
    'attention.teacher',
    params.teacherFilter ?? 'all',
  );
  const [origin, setOrigin] = usePersistentState<Origin>('attention.origin', 'all');
  const resetKey = `${view}|${teacher}|${origin}`;
  const scroll = useScrollMemory<HelpRequest | AdminAppointment>(`attention.${view}`, resetKey);

  const nowMs = Date.parse(api.now);
  const recentCount = new Map<string, number>();
  api.requests.forEach((request) => {
    if (timeOf(request.createdAt) < nowMs - 10 * DAY_MS) return;
    recentCount.set(request.studentId, (recentCount.get(request.studentId) ?? 0) + 1);
  });

  const matchesTeacher = (teacherId?: string) =>
    teacher === 'all' || (teacher === 'none' ? !teacherId : teacherId === teacher);
  const matches = (request: HelpRequest) =>
    matchesTeacher(responsibleOf(request, api.students)) &&
    (origin === 'all' || request.reasonKind === origin);

  const pending = pendingRequests(api.requests);
  const active = activeRequests(api.requests);
  const history = resolvedRequests(api.requests);
  const startOfToday = Date.parse(`${api.now.slice(0, 10)}T00:00:00${api.now.slice(19)}`);
  const scheduled = api.appointments
    .filter((item) => timeOf(item.startsAt) >= startOfToday && item.status === 'SCHEDULED')
    .sort((a, b) => timeOf(a.startsAt) - timeOf(b.startsAt));
  const pastAppointments = api.appointments
    .filter((item) => timeOf(item.startsAt) < startOfToday || item.status !== 'SCHEDULED')
    .sort((a, b) => timeOf(b.startsAt) - timeOf(a.startsAt));

  const requestItems = { active, history, pending, scheduled: [] }[view].filter(matches);
  const appointmentItems = [...scheduled, ...pastAppointments].filter((item) =>
    matchesTeacher(item.teacherId),
  );
  const requestList = usePagedList({
    items: requestItems,
    pageSize: PAGE_SIZE,
    resetKey,
    stateKey: `attention.${view}`,
  });

  if (params.appointmentId) {
    return <AdminAppointmentDetail {...props} appointmentId={params.appointmentId} />;
  }
  if (params.requestId) return <AdminRequestDetail {...props} requestId={params.requestId} />;

  const oldest = pending[0];
  const longestWait = oldest ? minutesBetween(oldest.createdAt, api.now) : undefined;
  const unassigned = pending.filter((item) => !responsibleOf(item, api.students)).length;
  const monthStart = Date.parse(`${api.now.slice(0, 8)}01T00:00:00${api.now.slice(19)}`);
  const closedMonth = history.filter((item) => timeOf(item.resolvedAt) >= monthStart);
  const waitMonth = average(
    closedMonth
      .filter((item) => item.startedAt)
      .map((item) => minutesBetween(item.createdAt, item.startedAt ?? '')),
  );

  const renderRequest = ({ item }: { item: HelpRequest }) => {
    const student = byId(api.students, item.studentId);
    const responsible = responsibleOf(item, api.students);
    const reason = reasonMeta[item.reasonKind];
    const recurrent = (recentCount.get(item.studentId) ?? 0) >= RECURRENT_MIN;
    const wait = minutesBetween(item.createdAt, item.startedAt ?? api.now);
    const length = item.startedAt
      ? minutesBetween(item.startedAt, item.resolvedAt ?? api.now)
      : undefined;
    const outcome = requestStatusMeta(item);
    return (
      <RecordCard
        accessibilityLabel={`${student?.name ?? 'Estudiante'}, ${item.subject}, ${item.topic}, ${reason.label}, docente ${teacherName(api.teachers, responsible)}, ${outcome.label}`}
        asset={<SubjectThumb id={item.id} size={ASSET} subject={item.subject} />}
        highlight={
          item.status === 'PENDING' && item.reasonKind === 'AI_ESCALATION'
            ? status.intervention
            : undefined
        }
        meta={
          <View style={styles.metaRow}>
            <GraduationCap
              color={responsible ? colors.textMuted : status.intervention.ink}
              size={13}
              strokeWidth={2.4}
            />
            <Text
              numberOfLines={1}
              style={[styles.metaText, !responsible && { color: status.intervention.ink }]}
            >
              {teacherName(api.teachers, responsible)}
              {item.status === 'PENDING' && responsible ? ' · asignado' : ''}
            </Text>
            <Tag icon={reason.icon} label={reason.label} tone={reason.color} />
            {recurrent && <Tag icon={Repeat} label="Recurrente" tone="waiting" />}
          </View>
        }
        minHeight={ROW_HEIGHT}
        onPress={() => navigate('attention', { attentionsView: view, requestId: item.id })}
        right={
          <View style={styles.right}>
            {view === 'history' ? (
              <>
                <Tag label={outcome.label} tone={outcome.color} />
                <View style={styles.when}>
                  <Text style={styles.whenValue}>
                    {item.resolvedAt ? dayLabel(item.resolvedAt, api.now) : 'Sin fecha'}
                  </Text>
                  <Text style={styles.caption}>
                    Espera {duration(wait)}
                    {length === undefined ? '' : ` · ${duration(length)}`}
                  </Text>
                </View>
              </>
            ) : view === 'active' ? (
              <View style={styles.when}>
                <Text style={styles.whenValue}>En curso · {duration(length ?? 0)}</Text>
                <Text style={styles.caption}>Esperó {duration(wait)}</Text>
              </View>
            ) : (
              <View style={styles.waitSlot}>
                <WaitChip minutes={wait} />
              </View>
            )}
          </View>
        }
        subtitle={`${item.subject} · ${item.topic}`}
        title={student?.name ?? 'Estudiante'}
      />
    );
  };

  const renderAppointment = ({ item }: { item: AdminAppointment }) => {
    const student = byId(api.students, item.studentId);
    const meta = appointmentMeta[item.status];
    const palette =
      item.status === 'SCHEDULED'
        ? { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft }
        : status.idle;
    return (
      <RecordCard
        accessibilityLabel={`${dayLabel(item.startsAt, api.now)} ${clock(item.startsAt)}, ${student?.name ?? 'Estudiante'}, ${item.topic}, ${teacherName(api.teachers, item.teacherId)}, ${meta.label}`}
        asset={
          <View style={[styles.agendaTile, { backgroundColor: palette.soft }]}>
            <SoftScene base={palette.base} />
            <Clay3DIcon kind="calendar" palette={palette} size={34} />
          </View>
        }
        leading={
          <View style={styles.time}>
            <Text style={styles.timeValue}>{clock(item.startsAt)}</Text>
            <Text style={styles.caption}>{item.durationMin} min</Text>
          </View>
        }
        meta={
          <View style={styles.metaRow}>
            <GraduationCap color={colors.textMuted} size={13} strokeWidth={2.4} />
            <Text numberOfLines={1} style={styles.metaText}>
              {teacherName(api.teachers, item.teacherId)}
            </Text>
          </View>
        }
        minHeight={ROW_HEIGHT}
        onPress={() =>
          navigate('attention', { appointmentId: item.id, attentionsView: 'scheduled' })
        }
        right={
          <View style={styles.right}>
            <Text style={styles.whenValue}>{dayLabel(item.startsAt, api.now)}</Text>
            <Tag label={meta.label} tone={meta.color} />
          </View>
        }
        subtitle={`${item.subject} · ${item.topic}`}
        title={student?.name ?? 'Estudiante'}
      />
    );
  };

  const teacherOptions = [
    { key: 'all', label: 'Todos los docentes' },
    ...api.teachers.map((item) => ({ key: item.id, label: item.name })),
    { key: 'none', label: 'Sin docente asignado' },
  ];
  const filters = (
    <View style={styles.filters}>
      <FilterMenu label="Docente" onChange={setTeacher} options={teacherOptions} value={teacher} />
      {view !== 'scheduled' && (
        <FilterMenu
          label="Origen"
          onChange={setOrigin}
          options={[
            { key: 'all', label: 'Todos' },
            { key: 'EXPLICIT', label: 'Solicitud del alumno' },
            { key: 'AI_ESCALATION', label: 'Escalado por IA' },
          ]}
          value={origin}
        />
      )}
    </View>
  );

  const titles: Record<AdminAttentionsView, string> = {
    active: 'Atenciones en curso',
    history: 'Historial de atenciones',
    pending: 'Solicitudes en espera',
    scheduled: 'Asesorías programadas',
  };
  const captions: Record<AdminAttentionsView, string> = {
    active: 'Docentes con atención activa',
    history: 'Cerradas, recientes primero',
    pending: 'Más antiguas primero',
    scheduled: 'Próximas y después las pasadas',
  };

  return (
    <View style={styles.screen}>
      <BackBar label={backLabel} onBack={onBack} />
      <FadeIn>
        <HeaderRow>
          <HeroStatusCard
            action={{
              accessibilityHint: 'Abre la solicitud que más tiempo lleva esperando',
              label: oldest ? 'Ver la más antigua' : 'Ver historial',
              onPress: () =>
                oldest
                  ? navigate('attention', { attentionsView: 'pending', requestId: oldest.id })
                  : setView('history'),
            }}
            detail={
              oldest
                ? `Espera máx. ${duration(longestWait ?? 0)}${unassigned ? ` · ${unassigned} sin docente` : ''}`
                : undefined
            }
            dotColor={pending.length ? categories.orange.base : categories.green.base}
            statusLabel={`Academia · ${active.length} en atención ahora`}
            title={
              pending.length === 0
                ? 'Nadie espera ayuda ahora'
                : `${pending.length} ${pending.length === 1 ? 'solicitud espera' : 'solicitudes esperan'} atención`
            }
          />
          <SceneCard kind="badge" palette={categories.green}>
            <CardLabel>Cerradas este mes</CardLabel>
            <View>
              <CardValue unit="atenciones" value={String(closedMonth.length)} />
              <Text numberOfLines={1} style={styles.cardLine}>
                Espera promedio {waitMonth === undefined ? '—' : duration(Math.round(waitMonth))} ·{' '}
                {scheduled.length} asesorías próximas
              </Text>
            </View>
            <CardLink
              color={categories.green.ink}
              label="Ver historial"
              onPress={() => setView('history')}
            />
          </SceneCard>
        </HeaderRow>
      </FadeIn>

      <FadeIn delay={70}>
        <SegmentedTabs
          accessibilityLabel="Vistas de Atenciones"
          fill
          onChange={setView}
          options={[
            { count: pending.length, key: 'pending', label: 'En espera' },
            { count: active.length, key: 'active', label: 'En atención' },
            { count: scheduled.length, key: 'scheduled', label: 'Programadas' },
            { count: history.length, key: 'history', label: 'Historial' },
          ]}
          value={view}
        />
      </FadeIn>

      <FadeIn delay={140} style={styles.fill}>
        <ListShell right={filters} subtitle={captions[view]} title={titles[view]}>
          {view === 'scheduled' ? (
            <FlatList
              {...(scroll as object)}
              contentContainerStyle={styles.listContent}
              data={appointmentItems}
              keyExtractor={(item) => item.id}
              ListEmptyComponent={
                <PanelState
                  compact
                  message="No hay asesorías para este filtro."
                  title="Sin asesorías"
                  visual="calendar"
                />
              }
              renderItem={renderAppointment}
              style={styles.list}
            />
          ) : (
            <FlatList
              {...(scroll as object)}
              contentContainerStyle={styles.listContent}
              data={requestList.visible}
              keyExtractor={(item) => item.id}
              ListEmptyComponent={
                <PanelState
                  action={
                    teacher !== 'all' || origin !== 'all'
                      ? {
                          label: 'Quitar filtros',
                          onPress: () => {
                            setTeacher('all');
                            setOrigin('all');
                          },
                        }
                      : undefined
                  }
                  compact
                  message={
                    view === 'pending'
                      ? 'Nadie espera ayuda con este filtro.'
                      : 'No hay registros para este filtro.'
                  }
                  title="Sin solicitudes"
                  visual="headset"
                />
              }
              ListFooterComponent={<LoadMoreFooter list={requestList} noun="solicitudes" quiet />}
              renderItem={renderRequest}
              style={styles.list}
            />
          )}
        </ListShell>
      </FadeIn>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  list: { flexGrow: 0 },
  listContent: { gap: RECORD_GAP },
  filters: { flexDirection: 'row', gap: spacing.sm },
  metaRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  metaText: { color: colors.textMuted, flexShrink: 1, fontFamily: fontFamily.medium, fontSize: 12 },
  right: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  waitSlot: { alignItems: 'flex-end', width: 112 },
  when: { alignItems: 'flex-end', minWidth: 96 },
  whenValue: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  caption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 11.5 },
  cardLine: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 13 },
  agendaTile: {
    alignItems: 'center',
    borderRadius: 12,
    height: ASSET,
    justifyContent: 'center',
    overflow: 'hidden',
    width: ASSET,
  },
  time: { alignItems: 'center', width: 48 },
  timeValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 15 },
});
