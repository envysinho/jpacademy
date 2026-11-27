import { CalendarClock, Clock3, Headset, SendHorizontal, UserRound } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { GoogleMeetIcon } from '@/components/brand/GoogleMeetIcon';
import { Card } from '@/components/Card';
import { Clay3DIcon } from '@/components/Clay3DIcon';
import { FadeIn } from '@/components/FadeIn';
import { Raised3D } from '@/components/Raised3D';
import { SceneStatTile } from '@/components/SceneStatTile';
import { SoftScene } from '@/components/SoftScene';
import { CourseBanner } from '@/features/dashboard/components/courses/CourseBanner';
import { brand, categories, colors, fontFamily, radius, shadows, spacing, status } from '@/theme';

import { ActionButton, ActionRow } from '../components/ActionButton';
import {
  Block,
  ChatBubble,
  EvidenceBlock,
  FinishAttentionModal,
  MeetDemoModal,
  Quote,
  TaskBlock,
} from '../components/AttentionParts';
import { BackBar } from '../components/BackBar';
import { DemoTag, ModalityTag, Tag } from '../components/Chips';
import { CountChip } from '../components/CountChip';
import { DetailBanner } from '../components/DetailBanner';
import { Notice } from '../components/Notice';
import { PanelState } from '../components/PanelState';
import { SceneFact } from '../components/SceneFact';
import { appointmentMeta, reasonMeta, requestStatusMeta } from '../components/statusVisuals';
import { StudentRow } from '../components/StudentRow';
import { StudentThumb } from '../components/StudentThumb';
import { subjectVisual } from '../components/subjectVisuals';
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

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };
const NARROW_WIDTH = 760;
const STAGGER = 70;

const APPOINTMENT_VISUAL = {
  CANCELLED: { kind: 'calendar' as const, palette: status.idle },
  DONE: { kind: 'badge' as const, palette: categories.green },
  SCHEDULED: { kind: 'calendar' as const, palette: BRAND },
};

/** Miniatura de la materia (portada 3D, como en las filas de Tareas). */
function SubjectThumb({ id, subject }: { id: string; subject: string }) {
  const visual = subjectVisual(subject);
  return (
    <CourseBanner
      compact
      color={visual.color}
      icon={visual.icon}
      style={styles.thumb}
      uid={`at-${id}`}
    />
  );
}

function WaitChip({ minutes }: { minutes: number }) {
  const long = minutes >= 15;
  return (
    <View
      style={[styles.waitChip, { backgroundColor: long ? categories.orange.soft : colors.track }]}
    >
      <Clock3 color={long ? categories.orange.ink : colors.text} size={13} strokeWidth={2.4} />
      <Text style={[styles.waitText, long && { color: categories.orange.ink }]}>
        {duration(minutes)}
      </Text>
    </View>
  );
}

/** Cabecera del caso: nombre, asiento, modalidad y elemento a la derecha. */
function CaseHead({
  classrooms,
  right,
  student,
  title,
}: {
  classrooms: Parameters<typeof seatLabel>[1];
  right?: ReactNode;
  student?: StudentRecord;
  title: string;
}) {
  return (
    <View style={styles.caseHead}>
      <Text style={styles.caseTitle}>{title}</Text>
      {student && (
        <View style={styles.caseMeta}>
          <Text numberOfLines={1} style={styles.caseStudent}>
            {student.name}
          </Text>
          <Text style={styles.muted}>· {seatLabel(student, classrooms)}</Text>
          <ModalityTag value={student.modality} />
          {right}
        </View>
      )}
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
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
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
          visual="headset"
        />
      </Card>
    );
  }

  const canSend = draft.trim().length > 0;
  const send = () => {
    if (!canSend) return;
    api.sendMessage(active.id, draft);
    setDraft('');
  };

  const chat = (
    <Card style={[styles.panel, !isNarrow && styles.fill]}>
      <View style={styles.chatHeader}>
        <StudentThumb size={48} tone="attention" />
        <View style={styles.chatHeaderText}>
          <Text numberOfLines={1} style={styles.chatName}>
            {student?.name ?? 'Estudiante'}
          </Text>
          <Text numberOfLines={1} style={styles.muted}>
            {active.subject} · {active.topic}
          </Text>
        </View>
        <CountChip
          palette={status.attention}
          value={duration(attentionMinutes(active, api.now) ?? 0)}
        />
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
      <View style={styles.chatFooter}>
        <DemoTag label="Chat simulado" />
        <Text style={[styles.muted, styles.flexShrink]}>
          El estudiante no recibe estos mensajes en la demo.
        </Text>
      </View>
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
          accessibilityState={{ disabled: !canSend }}
          disabled={!canSend}
          onPress={send}
        >
          {({ pressed }) => (
            <Raised3D
              depth={canSend ? 4 : 0}
              faceStyle={[styles.send, !canSend && styles.sendDisabled]}
              pressed={pressed}
              variant={canSend ? 'primary' : 'white'}
            >
              <SendHorizontal
                color={canSend ? brand.onBlue : colors.textMuted}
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
        <DetailBanner
          course={subjectVisual(active.subject)}
          height={88}
          pill={{ color: status.attention.ink, label: 'En atención' }}
          uid={`active-${active.id}`}
        />
        <View style={styles.facts}>
          <SceneFact
            label="Espera"
            palette={categories.orange}
            value={duration(waitingMinutes(active, api.now))}
          />
          <SceneFact
            label="En atención"
            palette={status.attention}
            value={duration(attentionMinutes(active, api.now) ?? 0)}
          />
          <SceneFact
            label="Motivo"
            palette={status[reasonMeta[active.reasonKind].color]}
            value={reasonMeta[active.reasonKind].label}
          />
        </View>
        <Block title="Motivo">
          <Quote>{active.reasonText}</Quote>
        </Block>
        <TaskBlock request={active} />
        <EvidenceBlock evidence={active.evidence} />
        <AiConversation request={active} />
        {student && (
          <View style={styles.inline}>
            <ActionButton
              icon={UserRound}
              label="Ver expediente"
              onPress={() =>
                navigate('students', { profileTab: 'attention', studentId: student.id })
              }
            />
          </View>
        )}
      </ScrollView>
      <ActionRow>
        <ActionButton
          iconNode={<GoogleMeetIcon size={18} />}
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
      </ActionRow>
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
  // Agenda: hoy y lo próximo primero (ascendente); después las anteriores (más recientes antes).
  const startOfToday = timeOf(`${api.now.slice(0, 10)}T00:00:00${api.now.slice(19)}`);
  const appointments = [
    ...api.appointments
      .filter((item) => timeOf(item.startsAt) >= startOfToday)
      .sort((a, b) => timeOf(a.startsAt) - timeOf(b.startsAt)),
    ...api.appointments
      .filter((item) => timeOf(item.startsAt) < startOfToday)
      .sort((a, b) => timeOf(b.startsAt) - timeOf(a.startsAt)),
  ];
  const active = api.activeRequest;
  const activeStudent = studentById(api.students, active?.studentId);

  const changeView = (next: AttentionsView) => {
    setView(next);
    setSelectedId(undefined);
    setTakeError(undefined);
    onViewChange(next);
  };

  const tiles = [
    {
      caption: 'Por atender',
      key: 'pending' as const,
      kind: 'clipboard' as const,
      label: 'Pendientes',
      palette: BRAND,
      value: pending.length,
    },
    {
      caption: active ? 'Cupo 1 de 1' : 'Cupo libre',
      key: 'active' as const,
      kind: 'headset' as const,
      label: 'Activa',
      palette: status.attention,
      value: active ? 1 : 0,
    },
    {
      caption: 'Asesorías',
      key: 'scheduled' as const,
      kind: 'calendar' as const,
      label: 'Programadas',
      palette: categories.green,
      value: upcoming.length,
    },
    {
      caption: 'Casos cerrados',
      key: 'history' as const,
      kind: 'badge' as const,
      label: 'Historial',
      palette: categories.orange,
      value: history.length,
    },
  ];

  const listDetail = (list: ReactNode, detail: ReactNode) => (
    <View style={[styles.row, !isNarrow && styles.fill, isNarrow && styles.stack]}>
      <FadeIn delay={STAGGER * 4} style={[styles.listColumn, isNarrow && styles.full]}>
        <Card style={[styles.listCard, !isNarrow && styles.fill]}>{list}</Card>
      </FadeIn>
      <FadeIn delay={STAGGER * 5} style={[styles.detailColumn, isNarrow && styles.narrowPanel]}>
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
        <Text style={styles.sectionTitle}>Por orden de llegada · no define prioridad</Text>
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
                meta={<Tag icon={reason.icon} label={reason.label} tone={reason.color} />}
                onPress={() => {
                  setSelectedId(request.id);
                  setTakeError(undefined);
                }}
                right={<WaitChip minutes={waitingMinutes(request, api.now)} />}
                selected={request.id === selected?.id}
                subtitle={`${request.subject} · ${request.topic}`}
                thumb={<SubjectThumb id={request.id} subject={request.subject} />}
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
          <DetailBanner
            course={subjectVisual(selected.subject)}
            height={104}
            pill={{ color: brand.blueDeep, label: selected.subject }}
            uid={`pending-${selected.id}`}
          />
          <CaseHead classrooms={api.classrooms} student={student} title={selected.topic} />
          <View style={styles.chips}>
            <Tag
              icon={reasonMeta[selected.reasonKind].icon}
              label={reasonMeta[selected.reasonKind].label}
              tone={reasonMeta[selected.reasonKind].color}
            />
            <Tag icon={Clock3} label={`Espera ${duration(waitingMinutes(selected, api.now))}`} />
            <Tag label={`Recibida ${relativeTime(selected.createdAt, api.now).toLowerCase()}`} />
          </View>
          <Block title="Motivo">
            <Quote>{selected.reasonText}</Quote>
          </Block>
          <TaskBlock request={selected} />
          <EvidenceBlock evidence={selected.evidence} />
          <AiConversation request={selected} />
        </ScrollView>
        {active ? (
          <Notice icon={Headset} tone="waiting">
            Ya atiendes a {activeStudent?.name ?? 'otro estudiante'}. Solo puedes tener una atención
            activa: finalízala para tomar esta. Consultar este caso no lo asigna.
          </Notice>
        ) : (
          takeError && <Notice tone="waiting">{takeError}</Notice>
        )}
        <ActionRow>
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
              label="Ir a mi atención"
              onPress={() => changeView('active')}
              style={styles.fill}
              variant="primary"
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
        </ActionRow>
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
        contentContainerStyle={styles.agenda}
        nestedScrollEnabled
        style={!isNarrow && styles.fill}
      >
        {groups.map((group) => (
          <View key={group.label} style={styles.group}>
            <Text style={styles.sectionTitle}>{group.label}</Text>
            {group.items.map((item) => {
              const rowStudent = studentById(api.students, item.studentId);
              const meta = appointmentMeta[item.status];
              const visual = APPOINTMENT_VISUAL[item.status];
              const isSelected = item.id === selected.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityLabel={`${clock(item.startsAt)}, ${rowStudent?.name ?? ''}, ${item.topic}, ${meta.label}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setSelectedId(item.id)}
                  style={styles.agendaRow}
                >
                  <Text style={styles.agendaTime}>{clock(item.startsAt)}</Text>
                  <View
                    style={[
                      styles.agendaCard,
                      { backgroundColor: visual.palette.soft },
                      isSelected && styles.agendaSelected,
                    ]}
                  >
                    <SoftScene base={visual.palette.base} />
                    <Clay3DIcon kind={visual.kind} palette={visual.palette} size={42} />
                    <View style={styles.agendaBody}>
                      <Text numberOfLines={1} style={styles.agendaTitle}>
                        {rowStudent?.name ?? 'Estudiante'}
                      </Text>
                      <Text numberOfLines={1} style={styles.muted}>
                        {item.topic} · {item.durationMin} min
                      </Text>
                    </View>
                    <View style={styles.whitePill}>
                      <Text style={[styles.whitePillText, { color: status[meta.color].ink }]}>
                        {meta.label}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    );

    const meta = appointmentMeta[selected.status];
    const visual = APPOINTMENT_VISUAL[selected.status];
    const detail = (
      <Card style={[styles.panel, styles.fill]}>
        <ScrollView
          contentContainerStyle={styles.detailScroll}
          nestedScrollEnabled
          style={styles.fill}
        >
          <DetailBanner
            clay={{ kind: visual.kind, palette: visual.palette }}
            height={104}
            pill={{ color: status[meta.color].ink, label: meta.label }}
            uid={`appointment-${selected.id}`}
          />
          <CaseHead classrooms={api.classrooms} student={student} title={selected.topic} />
          <View style={styles.facts}>
            <SceneFact
              label={dayLabel(selected.startsAt, api.now)}
              palette={BRAND}
              value={clock(selected.startsAt)}
            />
            <SceneFact
              label="Duración"
              palette={categories.green}
              value={`${selected.durationMin} min`}
            />
            <SceneFact label="Materia" palette={categories.orange} value={selected.subject} />
          </View>
          {selected.note && (
            <Block title="Nota">
              <Text style={styles.bodyMuted}>{selected.note}</Text>
            </Block>
          )}
          <Notice icon={CalendarClock}>
            Prototipo de consulta: la programación real, los conflictos de horario y los enlaces se
            definirán en diciembre. No se envían notificaciones; las solicitudes inmediatas siguen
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
            visual="badge"
          />
        </Card>
      );
    }
    const selected = history.find((request) => request.id === selectedId) ?? history[0];
    const student = studentById(api.students, selected?.studentId);
    const transcript = selected ? (api.messages[selected.id] ?? []) : [];

    const list = (
      <>
        <Text style={styles.sectionTitle}>Más recientes primero</Text>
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
                meta={<Tag label={meta.label} tone={meta.color} />}
                onPress={() => setSelectedId(request.id)}
                right={
                  <Text style={styles.muted}>
                    {request.resolvedAt ? relativeTime(request.resolvedAt, api.now) : '—'}
                  </Text>
                }
                selected={request.id === selected?.id}
                subtitle={`${request.subject} · ${request.topic}`}
                thumb={<SubjectThumb id={request.id} subject={request.subject} />}
                title={rowStudent?.name ?? 'Estudiante'}
              />
            );
          })}
        </ScrollView>
      </>
    );

    const outcome = selected ? requestStatusMeta(selected) : undefined;
    const outcomePalette = outcome?.color === 'learning' ? categories.green : BRAND;
    const detail = selected && outcome && (
      <Card style={[styles.panel, styles.fill]}>
        <ScrollView
          contentContainerStyle={styles.detailScroll}
          nestedScrollEnabled
          style={styles.fill}
        >
          <DetailBanner
            course={subjectVisual(selected.subject)}
            height={88}
            pill={{ color: brand.blueDeep, label: selected.subject }}
            uid={`history-${selected.id}`}
          />
          <CaseHead classrooms={api.classrooms} student={student} title={selected.topic} />
          <View style={[styles.result, { backgroundColor: outcomePalette.soft }]}>
            <SoftScene base={outcomePalette.base} />
            <Clay3DIcon kind="badge" palette={outcomePalette} size={56} />
            <View style={styles.resultText}>
              <Text style={[styles.resultTitle, { color: outcomePalette.ink }]}>
                {outcome.label}
              </Text>
              <Text style={styles.body}>{selected.summary ?? 'Sin resumen registrado.'}</Text>
            </View>
          </View>
          <View style={styles.facts}>
            <SceneFact
              label="Espera"
              palette={categories.orange}
              value={duration(waitingMinutes(selected, api.now))}
            />
            <SceneFact
              label="Atención"
              palette={status.attention}
              value={
                attentionMinutes(selected, api.now) === undefined
                  ? 'Sin datos'
                  : duration(attentionMinutes(selected, api.now) ?? 0)
              }
            />
            <SceneFact
              label="Motivo"
              palette={status[reasonMeta[selected.reasonKind].color]}
              value={reasonMeta[selected.reasonKind].label}
            />
          </View>
          <Block title="Motivo de la solicitud">
            <Quote>{selected.reasonText}</Quote>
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
      <BackBar label={backLabel} onBack={onBack} />
      <View accessibilityRole="tablist" style={[styles.row, isNarrow && styles.wrap]}>
        {tiles.map(({ key, ...tile }, index) => (
          <FadeIn key={key} delay={STAGGER * index} style={[styles.fill, isNarrow && styles.half]}>
            <SceneStatTile
              {...tile}
              compact
              onPress={() => changeView(key)}
              selected={view === key}
            />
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
  flexShrink: { flexShrink: 1 },
  row: { flexDirection: 'row', gap: spacing.md },
  wrap: { flexWrap: 'wrap' },
  half: { flexBasis: '45%' },
  stack: { flexDirection: 'column' },
  full: { width: '100%' },
  narrowPanel: { height: 640, width: '100%' },
  listColumn: { flex: 1.15, minWidth: 0 },
  detailColumn: { flex: 1, minWidth: 0 },
  chatColumn: { flex: 1.2, minWidth: 0 },
  contextColumn: { flex: 1, minWidth: 0 },
  listCard: { gap: 8, padding: spacing.md },
  panel: { gap: spacing.md, padding: 12 },
  list: { gap: 6 },
  sectionTitle: {
    color: colors.textMuted,
    fontFamily: fontFamily.bold,
    fontSize: 12,
    letterSpacing: 0.6,
    paddingHorizontal: spacing.xs,
    textTransform: 'uppercase',
  },
  thumb: { height: 56, width: 56 },
  waitChip: {
    alignItems: 'center',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  waitText: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 12 },
  detailScroll: { gap: spacing.md, paddingBottom: spacing.sm },
  caseHead: { gap: 6, paddingHorizontal: 6 },
  caseTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 20, letterSpacing: -0.4 },
  caseMeta: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  caseStudent: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 6 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  bodyMuted: {
    color: colors.textMuted,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  facts: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: 6 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  inline: { alignItems: 'flex-start', paddingHorizontal: 6 },
  chatHeader: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  chatHeaderText: { flex: 1, minWidth: 0 },
  chatName: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 18 },
  chatScroll: { backgroundColor: colors.background, borderRadius: radius.chip, minHeight: 160 },
  chatList: { gap: 12, padding: spacing.sm },
  chatFooter: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  composer: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
    borderRadius: radius.pill,
    borderWidth: 1,
    color: colors.text,
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    height: 52,
    paddingHorizontal: 18,
  },
  send: { alignItems: 'center', height: 52, justifyContent: 'center', width: 52 },
  sendDisabled: { backgroundColor: colors.track, borderColor: colors.track, marginBottom: 4 },
  agenda: { gap: spacing.md },
  group: { gap: 8 },
  agendaRow: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  agendaTime: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 13, width: 44 },
  agendaCard: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: radius.chip,
    borderWidth: 2,
    flex: 1,
    flexDirection: 'row',
    gap: 10,
    minHeight: 68,
    overflow: 'hidden',
    paddingHorizontal: 10,
  },
  agendaSelected: { borderColor: brand.blue, ...shadows.card },
  agendaBody: { flex: 1, minWidth: 0 },
  agendaTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  whitePill: {
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  whitePillText: { fontFamily: fontFamily.semibold, fontSize: 12 },
  result: {
    alignItems: 'center',
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.md,
    marginHorizontal: 6,
    overflow: 'hidden',
    padding: 14,
  },
  resultText: { flex: 1, gap: 4 },
  resultTitle: { fontFamily: fontFamily.bold, fontSize: 15 },
});
