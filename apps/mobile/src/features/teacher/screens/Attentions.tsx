import {
  CalendarClock,
  Hand,
  Headset,
  History,
  Info,
  SendHorizontal,
  UserRound,
  Video,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { Raised3D } from '@/components/Raised3D';
import { brand, colors, fontFamily, radius, spacing, status } from '@/theme';

import { ActionButton } from '../components/ActionButton';
import {
  Block,
  ChatBubble,
  EvidenceBlock,
  FinishAttentionModal,
  MeetDemoModal,
  TaskBlock,
} from '../components/AttentionParts';
import { DemoTag, ModalityTag, Tag } from '../components/Chips';
import { MetricTile } from '../components/MetricTile';
import { PanelState } from '../components/PanelState';
import { ScreenHeader } from '../components/ScreenHeader';
import {
  appointmentMeta,
  modalityMeta,
  reasonMeta,
  requestStatusMeta,
} from '../components/statusVisuals';
import { StudentAvatar } from '../components/StudentAvatar';
import { StudentRow } from '../components/StudentRow';
import type { AttentionsView, SectionParams, TeacherNavigate } from '../ui/navigation';
import type { Appointment, HelpRequest, StudentRecord } from '../ui/portalContract';
import {
  attentionMinutes,
  pendingRequests,
  resolvedRequests,
  seatLabel,
  studentById,
  upcomingAppointments,
  waitingMinutes,
} from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { clock, dayLabel, duration, relativeTime, timeOf } from '../ui/time';

const NARROW_WIDTH = 760;

function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warning' }) {
  const palette = tone === 'warning' ? status.waiting : status.practicing;
  return (
    <View style={[styles.notice, { backgroundColor: palette.soft }]}>
      <Info color={palette.ink} size={16} strokeWidth={2.4} />
      <Text style={[styles.noticeText, { color: palette.ink }]}>{children}</Text>
    </View>
  );
}

function CaseHeader({
  classrooms,
  right,
  student,
}: {
  classrooms: Parameters<typeof seatLabel>[1];
  right?: ReactNode;
  student?: StudentRecord;
}) {
  if (!student) return null;
  return (
    <View style={styles.caseHeader}>
      <StudentAvatar initials={student.initials} size={48} />
      <View style={styles.caseHeaderText}>
        <Text numberOfLines={1} style={styles.caseName}>
          {student.name}
        </Text>
        <Text numberOfLines={1} style={styles.muted}>
          {seatLabel(student, classrooms)}
        </Text>
      </View>
      <ModalityTag value={student.modality} />
      {right}
    </View>
  );
}

function AiConversation({ request }: { request: HelpRequest }) {
  return (
    <Block right={<Tag label="Solo lectura" />} title="Conversación previa con la IA">
      {request.aiConversation.length ? (
        <View style={styles.chatList}>
          {request.aiConversation.map((line) => (
            <ChatBubble key={line.id} line={line} />
          ))}
        </View>
      ) : (
        <Text style={styles.muted}>Sin conversación previa registrada.</Text>
      )}
    </Block>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.factValue}>
        {value}
      </Text>
    </View>
  );
}

/** Atención activa: chat simulado + contexto, Meet demo y finalizar. */
function ActiveWorkspace({
  isNarrow,
  navigate,
  onGoPending,
  pendingCount,
}: {
  isNarrow: boolean;
  navigate: TeacherNavigate;
  onGoPending: () => void;
  pendingCount: number;
}) {
  const api = useTeacherPortal();
  const [draft, setDraft] = useState('');
  const [meetOpen, setMeetOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const active = api.activeRequest;
  const student = studentById(api.students, active?.studentId);
  const thread = active ? (api.messages[active.id] ?? []) : [];

  useEffect(() => {
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(timer);
  }, [thread.length]);

  if (!active) {
    return (
      <Card style={styles.fill}>
        <PanelState
          action={pendingCount > 0 ? { label: 'Ver pendientes', onPress: onGoPending } : undefined}
          message={
            pendingCount > 0
              ? `Tu cupo está libre. Hay ${pendingCount} ${pendingCount === 1 ? 'solicitud' : 'solicitudes'} esperando.`
              : 'Tu cupo está libre y no hay solicitudes esperando.'
          }
          title="Sin atención activa"
          visual="student"
        />
      </Card>
    );
  }

  const send = () => {
    api.sendMessage(active.id, draft);
    setDraft('');
  };

  const chat = (
    <Card style={[styles.panel, !isNarrow && styles.fill]}>
      <CaseHeader
        classrooms={api.classrooms}
        right={
          <Tag
            icon={Headset}
            label={duration(attentionMinutes(active, api.now) ?? 0)}
            tone="attention"
          />
        }
        student={student}
      />
      <View style={styles.chatHeader}>
        <Text style={styles.blockTitle}>Chat con el estudiante</Text>
        <DemoTag label="Chat simulado" />
      </View>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.chatList}
        nestedScrollEnabled
        style={[styles.chatScroll, !isNarrow && styles.fill]}
      >
        {thread.map((line) => (
          <ChatBubble key={line.id} line={line} />
        ))}
      </ScrollView>
      <Text style={styles.muted}>
        Los mensajes se guardan solo en esta sesión demo; el estudiante no los recibe.
      </Text>
      <View style={styles.composer}>
        <TextInput
          accessibilityLabel="Escribir mensaje al estudiante"
          onChangeText={setDraft}
          onSubmitEditing={send}
          placeholder="Escribe al estudiante…"
          placeholderTextColor={colors.textMuted}
          returnKeyType="send"
          style={styles.input}
          value={draft}
        />
        <Pressable
          accessibilityLabel="Enviar mensaje"
          accessibilityRole="button"
          accessibilityState={{ disabled: !draft.trim() }}
          disabled={!draft.trim()}
          onPress={send}
        >
          {({ pressed }) => (
            <Raised3D
              depth={draft.trim() ? 4 : 0}
              faceStyle={styles.send}
              pressed={pressed}
              variant={draft.trim() ? 'primary' : 'white'}
            >
              <SendHorizontal
                color={draft.trim() ? brand.onBlue : colors.textMuted}
                size={20}
                strokeWidth={2.2}
              />
            </Raised3D>
          )}
        </Pressable>
      </View>
    </Card>
  );

  const context = (
    <Card style={[styles.panel, !isNarrow && styles.fill]}>
      <ScrollView
        contentContainerStyle={styles.detailScroll}
        nestedScrollEnabled
        style={!isNarrow && styles.fill}
      >
        <View style={styles.facts}>
          <Fact label="Espera" value={duration(waitingMinutes(active, api.now))} />
          <Fact label="En atención" value={duration(attentionMinutes(active, api.now) ?? 0)} />
          <Fact label="Motivo" value={reasonMeta[active.reasonKind].label} />
        </View>
        <Block title="Resumen de la solicitud">
          <Text style={styles.quote}>«{active.reasonText}»</Text>
        </Block>
        <TaskBlock request={active} />
        <EvidenceBlock evidence={active.evidence} />
        <AiConversation request={active} />
      </ScrollView>
      <View style={styles.actions}>
        <ActionButton
          icon={Video}
          label="Asesoría por Meet"
          onPress={() => setMeetOpen(true)}
          style={styles.fill}
        />
        <ActionButton
          label="Finalizar atención"
          onPress={() => setFinishOpen(true)}
          style={styles.fill}
          variant="primary"
        />
      </View>
      {student && (
        <ActionButton
          icon={UserRound}
          label="Ver expediente"
          onPress={() => navigate('students', { profileTab: 'attention', studentId: student.id })}
        />
      )}
    </Card>
  );

  return (
    <>
      <View style={[styles.row, !isNarrow && styles.fill, isNarrow && styles.stack]}>
        <FadeIn style={[styles.chatColumn, isNarrow && styles.narrowPanel]}>{chat}</FadeIn>
        <FadeIn delay={90} style={[styles.contextColumn, isNarrow && styles.narrowPanel]}>
          {context}
        </FadeIn>
      </View>
      {meetOpen && <MeetDemoModal onClose={() => setMeetOpen(false)} />}
      {finishOpen && (
        <FinishAttentionModal
          onClose={() => setFinishOpen(false)}
          onConfirm={api.finishActive}
          studentName={student?.name ?? 'Estudiante'}
        />
      )}
    </>
  );
}

/** Atenciones: centro operativo con Pendientes, Atención activa, Programadas e Historial. */
export function Attentions({
  backLabel,
  defaultView,
  navigate,
  onBack,
  onViewChange,
  params,
}: {
  backLabel?: string;
  defaultView: AttentionsView;
  navigate: TeacherNavigate;
  onBack?: () => void;
  onViewChange: (view: AttentionsView) => void;
  params: SectionParams;
}) {
  const api = useTeacherPortal();
  const [width, setWidth] = useState(0);
  const isNarrow = width > 0 && width < NARROW_WIDTH;
  const [view, setView] = useState<AttentionsView>(params.attentionsView ?? defaultView);
  const [selectedId, setSelectedId] = useState(params.requestId);
  const [takeError, setTakeError] = useState<string>();
  const [taking, setTaking] = useState(false);

  const pending = pendingRequests(api.requests);
  const history = resolvedRequests(api.requests);
  const upcoming = upcomingAppointments(api.appointments, api.now);
  const appointments = [...api.appointments].sort(
    (a, b) => timeOf(a.startsAt) - timeOf(b.startsAt),
  );
  const active = api.activeRequest;
  const activeStudent = studentById(api.students, active?.studentId);

  const changeView = (next: AttentionsView) => {
    setView(next);
    setSelectedId(undefined);
    setTakeError(undefined);
    onViewChange(next);
  };

  const tiles: {
    caption: string;
    icon: typeof Hand;
    key: AttentionsView;
    label: string;
    tone: 'waiting' | 'attention' | 'practicing' | 'idle';
    value: number;
  }[] = [
    {
      caption: 'Por atender',
      icon: Hand,
      key: 'pending',
      label: 'Pendientes',
      tone: 'waiting',
      value: pending.length,
    },
    {
      caption: active ? 'Cupo ocupado · 1 de 1' : 'Cupo libre · 0 de 1',
      icon: Headset,
      key: 'active',
      label: 'Atención activa',
      tone: 'attention',
      value: active ? 1 : 0,
    },
    {
      caption: 'Próximas asesorías',
      icon: CalendarClock,
      key: 'scheduled',
      label: 'Programadas',
      tone: 'practicing',
      value: upcoming.length,
    },
    {
      caption: 'Casos cerrados',
      icon: History,
      key: 'history',
      label: 'Historial',
      tone: 'idle',
      value: history.length,
    },
  ];

  const listDetail = (list: ReactNode, detail: ReactNode) => (
    <View style={[styles.row, !isNarrow && styles.fill, isNarrow && styles.stack]}>
      <FadeIn style={[styles.listColumn, isNarrow && styles.full]}>
        <Card style={[styles.listCard, !isNarrow && styles.fill]}>{list}</Card>
      </FadeIn>
      <FadeIn delay={90} style={[styles.detailColumn, isNarrow && styles.narrowPanel]}>
        {detail}
      </FadeIn>
    </View>
  );

  const pendingView = (() => {
    if (pending.length === 0) {
      return (
        <Card style={styles.fill}>
          <PanelState
            message="No hay solicitudes esperando atención."
            title="Sin pendientes"
            visual="badge"
          />
        </Card>
      );
    }
    const selected = pending.find((request) => request.id === selectedId) ?? pending[0];
    const student = studentById(api.students, selected?.studentId);
    const take = async () => {
      if (!selected) return;
      setTaking(true);
      const result = await api.takeRequest(selected.id);
      setTaking(false);
      if (result.ok) {
        changeView('active');
      } else {
        setTakeError(
          result.reason === 'ACTIVE_EXISTS'
            ? 'Ya tienes una atención activa. Finalízala para tomar otra.'
            : 'No se pudo tomar la solicitud. Puede que ya no esté pendiente.',
        );
      }
    };

    const list = (
      <>
        <Text style={styles.muted}>
          Orden de llegada solo como referencia; no define prioridad.
        </Text>
        <ScrollView
          contentContainerStyle={styles.list}
          nestedScrollEnabled
          style={!isNarrow && styles.fill}
        >
          {pending.map((request) => {
            const rowStudent = studentById(api.students, request.studentId);
            const reason = reasonMeta[request.reasonKind];
            return (
              <StudentRow
                key={request.id}
                accessibilityLabel={`${rowStudent?.name ?? 'Estudiante'}, ${request.topic}, ${reason.label}`}
                initials={rowStudent?.initials ?? '?'}
                meta={
                  <View style={styles.rowMeta}>
                    <Tag icon={reason.icon} label={reason.label} tone={reason.color} />
                    <Text style={styles.muted}>
                      Espera {duration(waitingMinutes(request, api.now))}
                    </Text>
                  </View>
                }
                onPress={() => {
                  setSelectedId(request.id);
                  setTakeError(undefined);
                }}
                selected={request.id === selected?.id}
                subtitle={`${rowStudent ? modalityMeta[rowStudent.modality].short : ''} · ${request.subject} · ${request.topic}`}
                title={rowStudent?.name ?? 'Estudiante'}
              />
            );
          })}
        </ScrollView>
      </>
    );

    const detail = selected && (
      <Card style={[styles.panel, styles.fill]}>
        <ScrollView
          contentContainerStyle={styles.detailScroll}
          nestedScrollEnabled
          style={styles.fill}
        >
          <CaseHeader classrooms={api.classrooms} student={student} />
          <View style={styles.chips}>
            <Tag
              icon={reasonMeta[selected.reasonKind].icon}
              label={reasonMeta[selected.reasonKind].label}
              size="md"
              tone={reasonMeta[selected.reasonKind].color}
            />
            <Tag label={`Espera ${duration(waitingMinutes(selected, api.now))}`} size="md" />
            <Tag
              label={`Recibida ${relativeTime(selected.createdAt, api.now).toLowerCase()}`}
              size="md"
            />
          </View>
          <Block title="Motivo">
            <Text style={styles.quote}>«{selected.reasonText}»</Text>
          </Block>
          <TaskBlock request={selected} />
          <EvidenceBlock evidence={selected.evidence} />
          <AiConversation request={selected} />
        </ScrollView>
        {active ? (
          <Notice tone="warning">
            Ya atiendes a {activeStudent?.name ?? 'otro estudiante'}. Solo puedes tener una atención
            activa: finalízala para tomar esta solicitud. Consultar este caso no lo asigna.
          </Notice>
        ) : (
          takeError && <Notice tone="warning">{takeError}</Notice>
        )}
        <View style={styles.actions}>
          {student && (
            <ActionButton
              icon={UserRound}
              label="Ver expediente"
              onPress={() => navigate('students', { studentId: student.id })}
              style={styles.fill}
            />
          )}
          {active ? (
            <ActionButton
              icon={Headset}
              label="Ir a la atención activa"
              onPress={() => changeView('active')}
              style={styles.fill}
            />
          ) : (
            <ActionButton
              accessibilityHint="Pasa a ser tu atención activa"
              disabled={taking}
              icon={Headset}
              label="Tomar atención"
              onPress={take}
              style={styles.fill}
              variant="primary"
            />
          )}
        </View>
      </Card>
    );

    return listDetail(list, detail);
  })();

  const scheduledView = (() => {
    if (appointments.length === 0) {
      return (
        <Card style={styles.fill}>
          <PanelState
            message="No hay asesorías acordadas."
            title="Sin asesorías"
            visual="calendar"
          />
        </Card>
      );
    }
    const selected: Appointment =
      appointments.find((item) => item.id === selectedId) ?? upcoming[0] ?? appointments[0];
    const student = studentById(api.students, selected.studentId);
    const groups = appointments.reduce<{ items: Appointment[]; label: string }[]>((acc, item) => {
      const label = dayLabel(item.startsAt, api.now);
      const last = acc[acc.length - 1];
      if (last && last.label === label) last.items.push(item);
      else acc.push({ items: [item], label });
      return acc;
    }, []);

    const list = (
      <ScrollView
        contentContainerStyle={styles.list}
        nestedScrollEnabled
        style={!isNarrow && styles.fill}
      >
        {groups.map((group) => (
          <View key={group.label} style={styles.group}>
            <Text style={styles.groupLabel}>{group.label}</Text>
            {group.items.map((item) => {
              const rowStudent = studentById(api.students, item.studentId);
              const meta = appointmentMeta[item.status];
              const isSelected = item.id === selected.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityLabel={`${clock(item.startsAt)}, ${rowStudent?.name ?? ''}, ${item.topic}, ${meta.label}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setSelectedId(item.id)}
                  style={({ pressed }) => [
                    styles.appointment,
                    isSelected && styles.appointmentSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.appointmentTime}>{clock(item.startsAt)}</Text>
                  <View style={styles.appointmentBody}>
                    <Text numberOfLines={1} style={styles.appointmentTitle}>
                      {rowStudent?.name ?? 'Estudiante'}
                    </Text>
                    <Text numberOfLines={1} style={styles.muted}>
                      {item.topic} · {item.durationMin} min
                    </Text>
                  </View>
                  <Tag label={meta.label} tone={meta.color} />
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    );

    const meta = appointmentMeta[selected.status];
    const detail = (
      <Card style={[styles.panel, styles.fill]}>
        <ScrollView
          contentContainerStyle={styles.detailScroll}
          nestedScrollEnabled
          style={styles.fill}
        >
          <CaseHeader classrooms={api.classrooms} student={student} />
          <View style={styles.chips}>
            <Tag label={meta.label} size="md" tone={meta.color} />
            <Tag
              icon={CalendarClock}
              label={`${dayLabel(selected.startsAt, api.now)} · ${clock(selected.startsAt)}`}
              size="md"
            />
          </View>
          <View style={styles.facts}>
            <Fact label="Duración" value={`${selected.durationMin} min`} />
            <Fact label="Materia" value={selected.subject} />
            <Fact label="Modalidad" value={student ? modalityMeta[student.modality].short : '—'} />
          </View>
          <Block title="Tema">
            <Text style={styles.body}>{selected.topic}</Text>
            {selected.note && <Text style={styles.muted}>{selected.note}</Text>}
          </Block>
          <Notice>
            Prototipo de consulta: la programación real, los conflictos de horario y los enlaces se
            definirán en diciembre. No se envían notificaciones. Las solicitudes inmediatas siguen
            en Pendientes.
          </Notice>
        </ScrollView>
        {student && (
          <ActionButton
            icon={UserRound}
            label="Ver expediente"
            onPress={() => navigate('students', { profileTab: 'attention', studentId: student.id })}
          />
        )}
      </Card>
    );

    return listDetail(list, detail);
  })();

  const historyView = (() => {
    if (history.length === 0) {
      return (
        <Card style={styles.fill}>
          <PanelState
            message="Aún no hay atenciones cerradas."
            title="Historial vacío"
            visual="clipboard"
          />
        </Card>
      );
    }
    const selected = history.find((request) => request.id === selectedId) ?? history[0];
    const student = studentById(api.students, selected?.studentId);
    const transcript = selected ? (api.messages[selected.id] ?? []) : [];

    const list = (
      <ScrollView
        contentContainerStyle={styles.list}
        nestedScrollEnabled
        style={!isNarrow && styles.fill}
      >
        {history.map((request) => {
          const rowStudent = studentById(api.students, request.studentId);
          const meta = requestStatusMeta(request);
          return (
            <StudentRow
              key={request.id}
              initials={rowStudent?.initials ?? '?'}
              meta={
                <View style={styles.rowMeta}>
                  <Tag label={meta.label} tone={meta.color} />
                  <Text style={styles.muted}>
                    {request.resolvedAt ? relativeTime(request.resolvedAt, api.now) : '—'}
                  </Text>
                </View>
              }
              onPress={() => setSelectedId(request.id)}
              selected={request.id === selected?.id}
              subtitle={`${request.subject} · ${request.topic}`}
              title={rowStudent?.name ?? 'Estudiante'}
            />
          );
        })}
      </ScrollView>
    );

    const detail = selected && (
      <Card style={[styles.panel, styles.fill]}>
        <ScrollView
          contentContainerStyle={styles.detailScroll}
          nestedScrollEnabled
          style={styles.fill}
        >
          <CaseHeader
            classrooms={api.classrooms}
            right={
              <Tag
                label={requestStatusMeta(selected).label}
                size="md"
                tone={requestStatusMeta(selected).color}
              />
            }
            student={student}
          />
          <View style={styles.facts}>
            <Fact label="Espera" value={duration(waitingMinutes(selected, api.now))} />
            <Fact
              label="Atención"
              value={
                attentionMinutes(selected, api.now) === undefined
                  ? 'Sin datos'
                  : duration(attentionMinutes(selected, api.now) ?? 0)
              }
            />
            <Fact label="Motivo" value={reasonMeta[selected.reasonKind].label} />
          </View>
          <Block title="Resumen">
            <Text style={styles.body}>{selected.summary ?? 'Sin resumen registrado.'}</Text>
          </Block>
          <Block title="Motivo de la solicitud">
            <Text style={styles.quote}>«{selected.reasonText}»</Text>
          </Block>
          <TaskBlock request={selected} />
          <Block title="Chat con el docente">
            {transcript.length ? (
              <View style={styles.chatList}>
                {transcript.map((line) => (
                  <ChatBubble key={line.id} line={line} />
                ))}
              </View>
            ) : (
              <Text style={styles.muted}>Sin mensajes registrados en esta sesión demo.</Text>
            )}
          </Block>
          <AiConversation request={selected} />
          <Notice>Solo lectura: un caso cerrado no se reabre automáticamente.</Notice>
        </ScrollView>
        {student && (
          <ActionButton
            icon={UserRound}
            label="Ver expediente"
            onPress={() => navigate('students', { profileTab: 'attention', studentId: student.id })}
          />
        )}
      </Card>
    );

    return listDetail(list, detail);
  })();

  const content = {
    active: (
      <ActiveWorkspace
        isNarrow={isNarrow}
        navigate={navigate}
        onGoPending={() => changeView('pending')}
        pendingCount={pending.length}
      />
    ),
    history: historyView,
    pending: pendingView,
    scheduled: scheduledView,
  }[view];

  const body = (
    <>
      <ScreenHeader
        backLabel={backLabel}
        onBack={onBack}
        right={<DemoTag label="Simulado" />}
        subtitle="Máximo una atención activa por docente"
        title="Atenciones"
      />
      <View accessibilityRole="tablist" style={[styles.row, isNarrow && styles.wrap]}>
        {tiles.map(({ key, ...tile }, index) => (
          <FadeIn key={key} delay={60 * index} style={[styles.fill, isNarrow && styles.half]}>
            <MetricTile {...tile} onPress={() => changeView(key)} selected={view === key} />
          </FadeIn>
        ))}
      </View>
      {content}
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
  wrap: { flexWrap: 'wrap' },
  half: { flexBasis: '45%' },
  stack: { flexDirection: 'column' },
  full: { width: '100%' },
  narrowPanel: { height: 620, width: '100%' },
  listColumn: { flex: 1, maxWidth: 400, minWidth: 0 },
  detailColumn: { flex: 1.6, minWidth: 0 },
  chatColumn: { flex: 1.25, minWidth: 0 },
  contextColumn: { flex: 1, minWidth: 0 },
  listCard: { gap: spacing.sm, padding: spacing.md },
  panel: { gap: 12, padding: spacing.md },
  list: { gap: 2 },
  rowMeta: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 2,
  },
  detailScroll: { gap: spacing.md, paddingBottom: spacing.sm },
  caseHeader: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  caseHeaderText: { flex: 1, minWidth: 0 },
  caseName: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  quote: {
    borderLeftColor: brand.blue,
    borderLeftWidth: 3,
    color: colors.text,
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    paddingLeft: 10,
  },
  blockTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  facts: { flexDirection: 'row', gap: spacing.sm },
  fact: {
    backgroundColor: colors.background,
    borderRadius: radius.chip,
    flex: 1,
    gap: 2,
    minWidth: 0,
    padding: 10,
  },
  factLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  factValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  notice: {
    alignItems: 'flex-start',
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.sm,
    padding: 12,
  },
  noticeText: { flex: 1, fontFamily: fontFamily.medium, fontSize: 13, lineHeight: 18 },
  chatHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  chatScroll: {
    backgroundColor: colors.background,
    borderRadius: radius.chip,
    minHeight: 160,
  },
  chatList: { gap: 10, padding: spacing.sm },
  composer: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
    borderRadius: radius.chip,
    borderWidth: 1,
    color: colors.text,
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    height: 48,
    paddingHorizontal: 14,
  },
  send: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  group: { gap: 4, marginBottom: spacing.sm },
  groupLabel: {
    color: colors.textMuted,
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    paddingHorizontal: 4,
    textTransform: 'capitalize',
  },
  appointment: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: radius.chip,
    borderWidth: 2,
    flexDirection: 'row',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 10,
  },
  appointmentSelected: { backgroundColor: brand.blueSoft, borderColor: brand.blue },
  pressed: { backgroundColor: colors.track },
  appointmentTime: { color: brand.blueDeep, fontFamily: fontFamily.bold, fontSize: 14, width: 46 },
  appointmentBody: { flex: 1, minWidth: 0 },
  appointmentTitle: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
});
