import { Headset } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { GoogleMeetIcon } from '@/components/brand/GoogleMeetIcon';
import { Card } from '@/components/Card';
import { Clay3DIcon } from '@/components/Clay3DIcon';
import { FadeIn } from '@/components/FadeIn';
import { SoftScene } from '@/components/SoftScene';
import { brand, categories, colors, fontFamily, spacing, status } from '@/theme';

import { SubjectThumb, WaitChip } from '../components/AttentionParts';
import { BackBar } from '../components/BackBar';
import { Tag } from '../components/Chips';
import { LoadMoreFooter } from '../components/LoadMoreFooter';
import {
  CardLabel,
  CardLink,
  CardValue,
  HeaderRow,
  HeroStatusCard,
  SceneCard,
} from '../components/ModuleHeader';
import { Notice } from '../components/Notice';
import { PanelState } from '../components/PanelState';
import { RECORD_GAP, RecordCard } from '../components/RecordCard';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { appointmentMeta, queueLabelMeta, requestStatusMeta } from '../components/statusVisuals';
import { usePersistentState, useScrollMemory } from '../ui/moduleState';
import type { AttentionsView, SectionParams, TeacherNavigate } from '../ui/navigation';
import type { Appointment, HelpRequest } from '../ui/portalContract';
import {
  attentionMinutes,
  pendingRequests,
  resolvedRequests,
  studentById,
  upcomingAppointments,
  waitingMinutes,
} from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { clock, dayLabel, duration, isSameDay, shortDate, timeOf } from '../ui/time';
import { usePagedList } from '../ui/usePagedList';

import { ActiveAttention } from './ActiveAttention';
import { AppointmentDetail, HistoryDetail, RequestDetail } from './AttentionDetails';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };
const PAGE_SIZE = 12;
/** Alto mínimo de un registro compacto (dos líneas de texto y asset de 44 dp). */
const ROW_HEIGHT = 64;
const ASSET = 44;

type ModuleProps = {
  backLabel?: string;
  defaultView: AttentionsView;
  navigate: TeacherNavigate;
  onBack?: () => void;
  onViewChange: (view: AttentionsView) => void;
  params: SectionParams;
};

/**
 * Contenedor general de un listado: título y un único `FlatList`. No se estira: con pocos
 * registros mide lo que su contenido y el resto es fondo de pantalla; con muchos se limita al
 * alto disponible y el listado es la única superficie de scroll.
 */
function ListContainer({
  children,
  notice,
  right,
  title,
}: {
  children: ReactNode;
  notice?: ReactNode;
  right?: ReactNode;
  title: string;
}) {
  return (
    <Card style={styles.container}>
      <View style={styles.containerHeader}>
        <Text style={styles.containerTitle}>{title}</Text>
        {right}
      </View>
      {notice}
      {children}
    </Card>
  );
}

/** Identificación discreta del entorno simulado. */
function DemoNote({ children }: { children: string }) {
  return <Text style={styles.demoNote}>{children}</Text>;
}

/** «Google Meet» como modalidad de la asesoría (sin enlaces reales). */
function MeetTag() {
  return (
    <View accessibilityLabel="Modalidad: Google Meet (demo)" style={styles.meet}>
      <GoogleMeetIcon size={15} />
      <Text style={styles.meetText}>Google Meet</Text>
    </View>
  );
}

/** Cola de atención: filas compactas en el orden simulado; cada una abre su detalle. */
function QueueView({ navigate }: { navigate: TeacherNavigate }) {
  const api = useTeacherPortal();
  const pending = pendingRequests(api.requests);
  const list = usePagedList({
    items: pending,
    pageSize: PAGE_SIZE,
    resetKey: 'queue',
    stateKey: 'attention.queue',
  });
  const scroll = useScrollMemory<HelpRequest>('attention.queue');
  const active = api.activeRequest;
  const activeStudent = studentById(api.students, active?.studentId);

  const renderItem = ({ index, item }: { index: number; item: HelpRequest }) => {
    const student = studentById(api.students, item.studentId);
    const label = queueLabelMeta[item.reasonKind];
    const minutes = waitingMinutes(item, api.now);
    const position = String(index + 1).padStart(2, '0');
    return (
      <RecordCard
        accessibilityLabel={`Posición ${index + 1}: ${student?.name ?? 'Estudiante'}, ${item.subject}, ${item.topic}, ${label.label}, espera ${duration(minutes)}`}
        asset={<SubjectThumb id={item.id} size={ASSET} subject={item.subject} />}
        leading={<Text style={styles.position}>{position}</Text>}
        minHeight={ROW_HEIGHT}
        onPress={() => navigate('attention', { attentionsView: 'pending', requestId: item.id })}
        right={
          <View style={styles.right}>
            <Tag icon={label.icon} label={label.label} tone={label.color} />
            <View style={styles.waitSlot}>
              <WaitChip minutes={minutes} />
            </View>
          </View>
        }
        subtitle={`${item.subject} · ${item.topic}`}
        title={student?.name ?? 'Estudiante'}
      />
    );
  };

  return (
    <ListContainer
      notice={
        active ? (
          <Notice icon={Headset} tone="attention">
            Atiendes a {activeStudent?.name ?? 'un estudiante'}. Puedes revisar la cola y los
            expedientes; podrás tomar otra solicitud al finalizar la actual.
          </Notice>
        ) : undefined
      }
      right={<DemoNote>Orden de llegada simulado</DemoNote>}
      title="Cola de atención"
    >
      <FlatList
        {...scroll}
        contentContainerStyle={styles.listContent}
        data={list.visible}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <PanelState
            compact
            message={
              api.teacher.available
                ? 'Nadie espera ayuda ahora. Las nuevas solicitudes aparecerán aquí.'
                : 'Nadie espera ayuda ahora. Figuras como no disponible.'
            }
            title="Cola vacía"
            visual="badge"
          />
        }
        ListFooterComponent={<LoadMoreFooter list={list} noun="solicitudes" quiet />}
        renderItem={renderItem}
        style={styles.list}
      />
    </ListContainer>
  );
}

type AgendaRow =
  | { key: string; kind: 'section'; label: string }
  | { key: string; kind: 'day'; label: string }
  | { item: Appointment; key: string; kind: 'item'; past: boolean };

const APPOINTMENT_VISUAL = {
  CANCELLED: { kind: 'calendar' as const, palette: status.idle },
  DONE: { kind: 'badge' as const, palette: categories.green },
  SCHEDULED: { kind: 'calendar' as const, palette: BRAND },
};

const dayHeading = (iso: string, now: string) => {
  const label = dayLabel(iso, now);
  if (['Hoy', 'Mañana', 'Ayer'].includes(label)) return `${label} · ${shortDate(iso)}`;
  return label.charAt(0).toUpperCase() + label.slice(1);
};

/** Programadas: asesorías agrupadas por fecha; primero las próximas, después las pasadas. */
function ScheduledView({ navigate }: { navigate: TeacherNavigate }) {
  const api = useTeacherPortal();
  const scroll = useScrollMemory<AgendaRow>('attention.scheduled');
  const startOfToday = timeOf(`${api.now.slice(0, 10)}T00:00:00${api.now.slice(19)}`);
  const upcoming = api.appointments
    .filter((item) => timeOf(item.startsAt) >= startOfToday)
    .sort((a, b) => timeOf(a.startsAt) - timeOf(b.startsAt));
  const past = api.appointments
    .filter((item) => timeOf(item.startsAt) < startOfToday)
    .sort((a, b) => timeOf(b.startsAt) - timeOf(a.startsAt));

  const rows: AgendaRow[] = [];
  const pushGroup = (items: Appointment[], isPast: boolean) => {
    let lastDay = '';
    items.forEach((item) => {
      if (!lastDay || !isSameDay(lastDay, item.startsAt)) {
        rows.push({ key: `d-${item.id}`, kind: 'day', label: dayHeading(item.startsAt, api.now) });
        lastDay = item.startsAt;
      }
      rows.push({ item, key: item.id, kind: 'item', past: isPast });
    });
  };
  pushGroup(upcoming, false);
  if (past.length) {
    rows.push({ key: 's-past', kind: 'section', label: 'Pasadas' });
    pushGroup(past, true);
  }

  const renderItem = ({ item: row }: { item: AgendaRow }) => {
    if (row.kind === 'section') {
      return <Text style={styles.sectionLabel}>{row.label}</Text>;
    }
    if (row.kind === 'day') return <Text style={styles.dayLabel}>{row.label}</Text>;
    const { item } = row;
    const student = studentById(api.students, item.studentId);
    const meta = appointmentMeta[item.status];
    const visual = APPOINTMENT_VISUAL[item.status];
    return (
      <RecordCard
        accessibilityLabel={`${dayLabel(item.startsAt, api.now)} ${clock(item.startsAt)}, ${student?.name ?? 'Estudiante'}, ${item.topic}, Google Meet, ${meta.label}`}
        asset={
          <View style={[styles.agendaTile, { backgroundColor: visual.palette.soft }]}>
            <SoftScene base={visual.palette.base} />
            <Clay3DIcon kind={visual.kind} palette={visual.palette} size={34} />
          </View>
        }
        leading={
          <View style={styles.time}>
            <Text style={styles.timeValue}>{clock(item.startsAt)}</Text>
            <Text style={styles.timeCaption}>{item.durationMin} min</Text>
          </View>
        }
        minHeight={ROW_HEIGHT}
        onPress={() =>
          navigate('attention', { appointmentId: item.id, attentionsView: 'scheduled' })
        }
        right={
          <View style={styles.right}>
            {row.past && <Tag label={meta.label} tone={meta.color} />}
            <MeetTag />
          </View>
        }
        subtitle={`${item.subject} · ${item.topic}`}
        title={student?.name ?? 'Estudiante'}
      />
    );
  };

  return (
    <ListContainer right={<DemoNote>Asesorías simuladas</DemoNote>} title="Asesorías programadas">
      <FlatList
        {...scroll}
        contentContainerStyle={styles.listContent}
        data={rows}
        keyExtractor={(row) => row.key}
        ListEmptyComponent={
          <PanelState
            compact
            message="No tienes asesorías acordadas. Cuando acuerdes una, aparecerá aquí por fecha."
            title="Sin asesorías"
            visual="calendar"
          />
        }
        renderItem={renderItem}
        style={styles.list}
      />
    </ListContainer>
  );
}

/** Historial propio: atenciones cerradas por el docente autenticado, recientes primero. */
function HistoryView({ navigate }: { navigate: TeacherNavigate }) {
  const api = useTeacherPortal();
  const history = ownHistory(api.requests, api.teacher.id);
  const list = usePagedList({
    items: history,
    pageSize: PAGE_SIZE,
    resetKey: 'history',
    stateKey: 'attention.history',
  });
  const scroll = useScrollMemory<HelpRequest>('attention.history');

  const renderItem = ({ item }: { item: HelpRequest }) => {
    const student = studentById(api.students, item.studentId);
    const outcome = requestStatusMeta(item);
    const minutes = attentionMinutes(item, api.now);
    return (
      <RecordCard
        accessibilityLabel={`${student?.name ?? 'Estudiante'}, ${item.topic}, ${outcome.label}${
          minutes === undefined ? '' : `, duración ${duration(minutes)}`
        }`}
        asset={<SubjectThumb id={item.id} size={ASSET} subject={item.subject} />}
        minHeight={ROW_HEIGHT}
        onPress={() => navigate('attention', { attentionsView: 'history', requestId: item.id })}
        right={
          <View style={styles.right}>
            <Tag label={outcome.label} tone={outcome.color} />
            <View style={styles.when}>
              <Text style={styles.whenValue}>
                {item.resolvedAt ? dayLabel(item.resolvedAt, api.now) : 'Sin fecha'}
              </Text>
              <Text style={styles.timeCaption}>
                {minutes === undefined ? 'Sin duración' : `Duró ${duration(minutes)}`}
              </Text>
            </View>
          </View>
        }
        subtitle={`${item.subject} · ${item.topic}`}
        title={student?.name ?? 'Estudiante'}
      />
    );
  };

  return (
    <ListContainer right={<DemoNote>Solo tus atenciones</DemoNote>} title="Mi historial">
      <FlatList
        {...scroll}
        contentContainerStyle={styles.listContent}
        data={list.visible}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <PanelState
            compact
            message="Aún no has cerrado atenciones. Al finalizar una, quedará registrada aquí."
            title="Historial vacío"
            visual="badge"
          />
        }
        ListFooterComponent={<LoadMoreFooter list={list} noun="atenciones" quiet />}
        renderItem={renderItem}
        style={styles.list}
      />
    </ListContainer>
  );
}

/** Atenciones cerradas por el docente (las que no registran docente se asumen propias). */
const ownHistory = (requests: HelpRequest[], teacherId: string) =>
  resolvedRequests(requests).filter(
    (request) => !request.teacherId || request.teacherId === teacherId,
  );

/**
 * Atenciones (revisión 3): centro operativo. Cabecera de dos tarjetas (estado operativo y
 * próxima asesoría), una sola barra segmentada (En espera, En atención, Programadas, Mi
 * historial) y, debajo, un único listado o la vista de trabajo de la atención activa. Cada
 * registro abre su detalle en una pantalla propia con «Volver».
 */
export function Attentions(props: ModuleProps) {
  const { backLabel, defaultView, navigate, onBack, onViewChange, params } = props;
  const api = useTeacherPortal();
  const [storedView, setStoredView] = usePersistentState<AttentionsView>(
    'attention.view',
    defaultView,
  );
  const view = params.attentionsView ?? storedView;
  const back = { backLabel, onBack };

  // Pantallas de detalle independientes.
  if (params.appointmentId) {
    return (
      <AppointmentDetail appointmentId={params.appointmentId} back={back} navigate={navigate} />
    );
  }
  if (params.requestId && view !== 'active') {
    const request = api.requests.find((item) => item.id === params.requestId);
    if (request?.status === 'RESOLVED') {
      return <HistoryDetail back={back} navigate={navigate} requestId={params.requestId} />;
    }
    return <RequestDetail back={back} navigate={navigate} requestId={params.requestId} />;
  }

  const pending = pendingRequests(api.requests);
  const history = ownHistory(api.requests, api.teacher.id);
  const upcoming = upcomingAppointments(api.appointments, api.now);
  const next = upcoming[0];
  const nextStudent = studentById(api.students, next?.studentId);
  const active = api.activeRequest;
  const activeStudent = studentById(api.students, active?.studentId);
  const intervention = pending.filter((item) => item.reasonKind === 'AI_ESCALATION').length;

  const changeView = (nextView: AttentionsView) => {
    setStoredView(nextView);
    onViewChange(nextView);
  };

  // Estado operativo: se muestra la disponibilidad existente (se cambia desde Inicio); con una
  // atención activa el docente figura como ocupado. No hay reglas nuevas de transición.
  const operative = active
    ? {
        action: { label: 'Continuar atención', onPress: () => changeView('active') },
        detail: `${active.topic} · ${duration(attentionMinutes(active, api.now) ?? 0)}`,
        dotColor: categories.orange.base,
        statusLabel: 'Ocupado · en atención',
        title: `Atiendes a ${activeStudent?.name ?? 'un estudiante'}`,
      }
    : {
        action: { label: 'Ver solicitudes', onPress: () => changeView('pending') },
        detail:
          intervention > 0
            ? `${intervention} ${intervention === 1 ? 'requiere' : 'requieren'} intervención`
            : undefined,
        dotColor: api.teacher.available ? categories.green.base : status.idle.base,
        statusLabel: api.teacher.available ? 'Disponible para atender' : 'No disponible',
        title:
          pending.length === 0
            ? 'Nadie espera ayuda ahora'
            : `${pending.length} ${pending.length === 1 ? 'estudiante espera' : 'estudiantes esperan'} ayuda`,
      };

  const content = {
    active: (
      <ActiveAttention
        navigate={navigate}
        onGoQueue={() => changeView('pending')}
        pendingCount={pending.length}
      />
    ),
    history: <HistoryView navigate={navigate} />,
    pending: <QueueView navigate={navigate} />,
    scheduled: <ScheduledView navigate={navigate} />,
  }[view];

  return (
    <View style={styles.screen}>
      <BackBar label={backLabel} onBack={onBack} />
      {/* Con una atención en curso, su vista de trabajo ya muestra el estado: la cabecera se
          oculta para dejar el alto al chat y al contexto. */}
      {!(view === 'active' && active) && (
        <FadeIn>
          <HeaderRow>
            <HeroStatusCard {...operative} />
            <SceneCard kind="calendar" palette={categories.green}>
              <CardLabel>Próxima asesoría</CardLabel>
              {next ? (
                <>
                  <View>
                    <CardValue
                      value={`${dayLabel(next.startsAt, api.now)} · ${clock(next.startsAt)}`}
                    />
                    <Text numberOfLines={1} style={styles.cardLine}>
                      {nextStudent?.name ?? 'Estudiante'} · {next.topic}
                    </Text>
                  </View>
                  <View style={styles.cardFooter}>
                    <MeetTag />
                    <CardLink
                      color={categories.green.ink}
                      label="Ver agenda"
                      onPress={() => changeView('scheduled')}
                    />
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.cardEmpty}>No hay asesorías programadas.</Text>
                  <CardLink
                    color={categories.green.ink}
                    label="Ver agenda"
                    onPress={() => changeView('scheduled')}
                  />
                </>
              )}
            </SceneCard>
          </HeaderRow>
        </FadeIn>
      )}

      <FadeIn delay={70}>
        <SegmentedTabs
          accessibilityLabel="Vistas de Atenciones"
          fill
          onChange={changeView}
          options={[
            { count: pending.length, key: 'pending', label: 'En espera' },
            { count: `${active ? 1 : 0}/1`, key: 'active', label: 'En atención' },
            { count: upcoming.length, key: 'scheduled', label: 'Programadas' },
            { count: history.length, key: 'history', label: 'Mi historial' },
          ]}
          value={view}
        />
      </FadeIn>

      <FadeIn delay={140} style={styles.fill}>
        {content}
      </FadeIn>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  container: { flexShrink: 1, gap: 12, padding: spacing.md },
  containerHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  containerTitle: {
    color: colors.text,
    flex: 1,
    fontFamily: fontFamily.bold,
    fontSize: 16,
    paddingHorizontal: spacing.xs,
  },
  demoNote: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12 },
  list: { flexGrow: 0 },
  listContent: { gap: RECORD_GAP },
  right: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  /** Ancho fijo: los tiempos de espera quedan alineados entre filas. */
  waitSlot: { alignItems: 'flex-end', width: 112 },
  position: {
    color: colors.textMuted,
    fontFamily: fontFamily.bold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    width: 24,
  },
  sectionLabel: {
    color: colors.textMuted,
    fontFamily: fontFamily.bold,
    fontSize: 12,
    letterSpacing: 0.6,
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.sm,
    textTransform: 'uppercase',
  },
  dayLabel: {
    color: colors.text,
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    paddingHorizontal: spacing.xs,
  },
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
  timeCaption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 11.5 },
  when: { alignItems: 'flex-end', minWidth: 72 },
  whenValue: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  meet: {
    alignItems: 'center',
    backgroundColor: colors.track,
    borderRadius: 999,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  meetText: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 12 },
  cardLine: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 13 },
  cardEmpty: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 13 },
  cardFooter: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
