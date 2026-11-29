import { SendHorizontal, UserRound } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { GoogleMeetIcon } from '@/components/brand/GoogleMeetIcon';
import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { Raised3D } from '@/components/Raised3D';
import { brand, categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import { ActionButton } from '../components/ActionButton';
import {
  AiConversation,
  Block,
  ChatBubble,
  EvidenceBlock,
  FinishAttentionModal,
  MeetDemoModal,
  Quote,
  TaskBlock,
} from '../components/AttentionParts';
import { DemoTag, Tag } from '../components/Chips';
import { PanelState } from '../components/PanelState';
import { SceneFact } from '../components/SceneFact';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { reasonMeta } from '../components/statusVisuals';
import { StudentThumb } from '../components/StudentThumb';
import { usePersistentState } from '../ui/moduleState';
import type { TeacherNavigate } from '../ui/navigation';
import { attentionMinutes, studentById, waitingMinutes } from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { duration } from '../ui/time';

type ContextTab = 'context' | 'task' | 'ai';

/** Por debajo, chat y contexto se apilan (cada uno con alto propio). */
const NARROW_WIDTH = 760;

/**
 * Atención activa (un estudiante a la vez): cabecera con estudiante, tema, duración y acciones
 * siempre visibles; dos regiones complementarias debajo, cada una con **una sola** superficie
 * de lectura: la conversación (con el compositor fijo) y el contexto por pestañas. Chat, envío
 * y Meet son simulados.
 */
export function ActiveAttention({
  navigate,
  onGoQueue,
  pendingCount,
}: {
  navigate: TeacherNavigate;
  onGoQueue: () => void;
  pendingCount: number;
}) {
  const api = useTeacherPortal();
  const [width, setWidth] = useState(0);
  const isNarrow = width > 0 && width < NARROW_WIDTH;
  const [draft, setDraft] = useState('');
  const [meetOpen, setMeetOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [tab, setTab] = usePersistentState<ContextTab>('attention.active.tab', 'context');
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
      <Card>
        <PanelState
          action={
            pendingCount > 0 ? { label: 'Ir a la cola de atención', onPress: onGoQueue } : undefined
          }
          message={
            pendingCount > 0
              ? `Tu cupo está libre. Hay ${pendingCount} ${pendingCount === 1 ? 'solicitud' : 'solicitudes'} en la cola.`
              : 'Tu cupo está libre y no hay solicitudes en la cola.'
          }
          compact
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
  const reason = reasonMeta[active.reasonKind];

  const header = (
    <Card style={styles.header}>
      <StudentThumb size={48} tone="attention" />
      <View style={styles.headerText}>
        <Text numberOfLines={1} style={styles.name}>
          {student?.name ?? 'Estudiante'}
        </Text>
        <Text numberOfLines={1} style={styles.muted}>
          {active.subject} · {active.topic}
        </Text>
        <View style={styles.tags}>
          <Tag
            label={`En atención · ${duration(attentionMinutes(active, api.now) ?? 0)}`}
            tone="attention"
          />
          <Tag icon={reason.icon} label={reason.label} tone={reason.color} />
        </View>
      </View>
      <View style={styles.headerActions}>
        {student && (
          <ActionButton
            accessibilityHint="Abre el expediente; la atención sigue activa"
            icon={UserRound}
            label="Expediente"
            onPress={() => navigate('students', { profileTab: 'attention', studentId: student.id })}
          />
        )}
        <ActionButton
          iconNode={<GoogleMeetIcon size={18} />}
          label="Meet (demo)"
          onPress={() => setMeetOpen(true)}
        />
        <ActionButton
          label="Finalizar atención"
          onPress={() => setFinishOpen(true)}
          variant="primary"
        />
      </View>
    </Card>
  );

  const chat = (
    <Card style={[styles.region, !isNarrow && styles.fill, isNarrow && styles.regionNarrow]}>
      <View style={styles.regionHeader}>
        <Text style={styles.regionTitle}>Conversación con el estudiante</Text>
        <DemoTag label="Chat simulado" />
      </View>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.chatList}
        style={[styles.chatScroll, styles.fill]}
      >
        {thread.map((line) => (
          <ChatBubble key={line.id} line={line} />
        ))}
      </ScrollView>
      <Text style={styles.muted}>El estudiante no recibe estos mensajes en la demo.</Text>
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

  const contextContent = {
    ai: <AiConversation request={active} />,
    context: (
      <>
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
        </View>
        <Block title="Motivo">
          <Quote>{active.reasonText}</Quote>
        </Block>
        {student && student.observations.difficulties.length > 0 && (
          <Block title="Dificultad observada">
            {student.observations.difficulties.map((item) => (
              <Text key={item} style={styles.body}>
                • {item}
              </Text>
            ))}
          </Block>
        )}
      </>
    ),
    task: (
      <>
        <TaskBlock request={active} />
        <EvidenceBlock evidence={active.evidence} />
      </>
    ),
  }[tab];

  const context = (
    <Card style={[styles.region, !isNarrow && styles.fill, isNarrow && styles.regionNarrow]}>
      <SegmentedTabs
        accessibilityLabel="Contexto de la atención"
        fill
        onChange={setTab}
        options={[
          { key: 'context', label: 'Contexto' },
          { key: 'task', label: 'Tarea' },
          { key: 'ai', label: 'Historial IA' },
        ]}
        value={tab}
      />
      <ScrollView contentContainerStyle={styles.contextScroll} style={styles.fill}>
        {contextContent}
      </ScrollView>
    </Card>
  );

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.fill}>
      {isNarrow ? (
        <ScrollView contentContainerStyle={styles.stack}>
          {header}
          {chat}
          {context}
        </ScrollView>
      ) : (
        <View style={[styles.stack, styles.fill]}>
          <FadeIn>{header}</FadeIn>
          <View style={[styles.row, styles.fill]}>
            <FadeIn delay={70} style={styles.chatColumn}>
              {chat}
            </FadeIn>
            <FadeIn delay={140} style={styles.contextColumn}>
              {context}
            </FadeIn>
          </View>
        </View>
      )}
      {meetOpen && <MeetDemoModal onClose={() => setMeetOpen(false)} />}
      {finishOpen && (
        <FinishAttentionModal
          onClose={() => setFinishOpen(false)}
          onConfirm={api.finishActive}
          studentName={student?.name ?? 'Estudiante'}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
  stack: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  chatColumn: { flex: 1.15, minWidth: 0 },
  contextColumn: { flex: 1, minWidth: 0 },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: 12,
  },
  headerText: { flex: 1, gap: 3, minWidth: 200 },
  headerActions: { flexDirection: 'row', gap: spacing.sm },
  name: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 18 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  region: { gap: 12, padding: 12 },
  regionNarrow: { height: 560 },
  regionHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  regionTitle: { color: colors.text, flex: 1, fontFamily: fontFamily.bold, fontSize: 14 },
  chatScroll: { backgroundColor: colors.background, borderRadius: radius.chip },
  chatList: { gap: 12, padding: spacing.sm },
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
  facts: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: 6 },
  contextScroll: { gap: spacing.md, paddingBottom: spacing.sm },
});
