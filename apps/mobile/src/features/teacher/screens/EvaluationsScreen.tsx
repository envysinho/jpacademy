import {
  CalendarClock,
  FileText,
  Pencil,
  Repeat,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Card } from '@/components/Card';
import { Clay3DIcon } from '@/components/Clay3DIcon';
import { FadeIn } from '@/components/FadeIn';
import { ProgressRing } from '@/components/ProgressRing';
import { Raised3D } from '@/components/Raised3D';
import { SoftScene } from '@/components/SoftScene';
import { PROVISIONAL_PASSING_GRADE } from '@/features/dashboard/data/studentSelectors';
import { brand, categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import { ActionButton, ActionRow } from '../components/ActionButton';
import { Block, SubjectThumb } from '../components/AttentionParts';
import { BackBar } from '../components/BackBar';
import { ModalityTag, Tag } from '../components/Chips';
import { DetailBanner } from '../components/DetailBanner';
import { LoadMoreFooter } from '../components/LoadMoreFooter';
import { CardLabel, CardLink, CardValue, HeaderRow, SceneCard } from '../components/ModuleHeader';
import { Notice } from '../components/Notice';
import { PanelState } from '../components/PanelState';
import { RECORD_GAP, RecordCard } from '../components/RecordCard';
import { SceneFact } from '../components/SceneFact';
import { SearchField } from '../components/SearchField';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { evaluationStatusMeta } from '../components/statusVisuals';
import { subjectVisual } from '../components/subjectVisuals';
import { useTeacherPortalSession } from '../data/TeacherPortalSession';
import { usePersistentState, useScrollMemory } from '../ui/moduleState';
import type { SectionParams, TeacherNavigate } from '../ui/navigation';
import type { Evaluation } from '../ui/portalContract';
import { formatGrade, studentById } from '../ui/selectors';
import { DEMO_TEACHER_ID, useTeacherPortal } from '../ui/TeacherPortalData';
import { clock, dayLabel, shortDate, timeOf } from '../ui/time';
import { usePagedList } from '../ui/usePagedList';

type Filter = 'ALL' | Evaluation['status'];
type DetailTab = 'summary' | 'evidence' | 'feedback' | 'history';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };
const PAGE_SIZE = 12;
/** Ancho del contenedor a partir del cual buscador y filtros van en una sola fila. */
const INLINE_TOOLBAR = 960;

const normalize = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function GradeRing({ size = 48, value }: { size?: number; value?: number }) {
  const passed = value !== undefined && value >= PROVISIONAL_PASSING_GRADE;
  return (
    <ProgressRing
      color={passed ? categories.green.base : categories.red.base}
      size={size}
      strokeWidth={size > 50 ? 7 : 5}
      trackColor={colors.track}
      value={((value ?? 0) / 20) * 100}
    >
      <Text style={[styles.ringValue, size > 50 && styles.ringValueLarge]}>
        {value === undefined ? '—' : formatGrade(value)}
      </Text>
    </ProgressRing>
  );
}

/** Corrección demo: nota 0–20 y motivo; conserva la nota original y el historial. */
function CorrectionModal({
  evaluation,
  isSchool,
  onClose,
}: {
  evaluation: Evaluation;
  isSchool: boolean;
  onClose: () => void;
}) {
  const { correctEvaluation } = useTeacherPortalSession();
  const [grade, setGrade] = useState(() => {
    const initial = evaluation.effectiveGrade ?? evaluation.aiGrade;
    return initial === undefined ? '' : formatGrade(initial);
  });
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const value = Number(grade.replace(',', '.'));
  // Precisión actual de las notas: como mucho un decimal (p. ej. 16,5).
  const valid =
    /^\d{1,2}([.,]\d)?$/.test(grade.trim()) && Number.isFinite(value) && value >= 0 && value <= 20;
  const unchanged = valid && value === evaluation.effectiveGrade;

  const save = async () => {
    if (!valid) return setError('La nota debe estar entre 0 y 20, con un decimal como máximo.');
    if (unchanged) return setError('La nueva nota es igual a la vigente: no hay cambios.');
    if (!reason.trim()) return setError('Escribe el motivo de la corrección (obligatorio).');
    setBusy(true);
    try {
      await correctEvaluation(evaluation.id, { grade: value, reason, teacherId: DEMO_TEACHER_ID });
      onClose();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar la corrección.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible>
      <View style={styles.backdrop}>
        <View pointerEvents="none" style={styles.scrim} />
        <Pressable accessibilityLabel="Cerrar" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetIcon}>
              <SoftScene base={brand.blue} />
              <Clay3DIcon kind="clipboard" palette={BRAND} size={44} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.sheetTitle}>Corregir calificación</Text>
              <Text numberOfLines={1} style={styles.muted}>
                {displayTitle(evaluation)}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Cerrar"
              accessibilityRole="button"
              onPress={onClose}
              style={styles.close}
            >
              <X color={colors.text} size={20} strokeWidth={2.4} />
            </Pressable>
          </View>
          <View style={styles.facts}>
            <SceneFact
              label="Nota original IA"
              palette={status.ai}
              value={
                evaluation.aiGrade === undefined ? '—' : `${formatGrade(evaluation.aiGrade)}/20`
              }
            />
            <SceneFact
              label="Nota vigente"
              palette={
                evaluation.effectiveGrade !== undefined &&
                evaluation.effectiveGrade >= PROVISIONAL_PASSING_GRADE
                  ? categories.green
                  : categories.red
              }
              value={
                evaluation.effectiveGrade === undefined
                  ? '—'
                  : `${formatGrade(evaluation.effectiveGrade)}/20`
              }
            />
          </View>
          <Text style={styles.label}>Nueva nota (0–20, un decimal como máximo)</Text>
          <TextInput
            accessibilityLabel="Nueva calificación entre 0 y 20"
            keyboardType="decimal-pad"
            maxLength={5}
            onChangeText={(text) => {
              setGrade(text);
              setError(undefined);
            }}
            placeholder="Ej. 15"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, !valid && grade.trim() !== '' && styles.inputError]}
            value={grade}
          />
          <Text style={styles.label}>Motivo (obligatorio)</Text>
          <TextInput
            accessibilityLabel="Motivo de la corrección"
            multiline
            onChangeText={(text) => {
              setReason(text);
              setError(undefined);
            }}
            placeholder="Por qué se corrige la nota…"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, styles.textarea]}
            value={reason}
          />
          <Text style={styles.note}>
            Corrección local de demostración: se guarda con la nota original, autor y fecha; no
            altera el avance curricular ni desbloquea lecciones.
            {isSchool ? ' Es una nota de práctica, no una calificación oficial del colegio.' : ''}
          </Text>
          {error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          )}
          <ActionRow>
            <ActionButton label="Cancelar" onPress={onClose} style={styles.flex} />
            <ActionButton
              disabled={busy || unchanged}
              label="Guardar corrección"
              onPress={save}
              style={styles.flex}
              variant="primary"
            />
          </ActionRow>
        </View>
      </View>
    </Modal>
  );
}

const subjectOf = (evaluation: Evaluation) => evaluation.topic.split(' · ')[0];

/** Tema sin el prefijo repetitivo «Evaluación:» (el módulo ya indica que son evaluaciones). */
const displayTitle = (evaluation: Evaluation) => evaluation.title.replace(/^Evaluación:\s*/i, '');

/** Detalle de una evaluación: pantalla completa con pestañas, Ver expediente y corrección. */
function EvaluationDetail({
  backLabel,
  evaluationId,
  navigate,
  onBack,
}: {
  backLabel?: string;
  evaluationId: string;
  navigate?: TeacherNavigate;
  onBack?: () => void;
}) {
  const api = useTeacherPortal();
  const [tab, setTab] = usePersistentState<DetailTab>(
    `evaluations.detail.${evaluationId}.tab`,
    'summary',
  );
  const [editing, setEditing] = useState(false);
  const selected = api.evaluations.find((item) => item.id === evaluationId);
  const back = <BackBar label={backLabel ?? 'Volver a Evaluaciones'} onBack={onBack} />;

  if (!selected) {
    return (
      <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
        {back}
        <Card>
          <PanelState
            message="La evaluación no existe o no pertenece a tus estudiantes."
            title="No disponible"
            visual="clipboard"
          />
        </Card>
      </ScrollView>
    );
  }

  const student = studentById(api.students, selected.studentId);
  const isSchool = student?.modality === 'SCHOOL_SUPPORT';
  const meta = evaluationStatusMeta[selected.status];
  const passed =
    selected.effectiveGrade !== undefined && selected.effectiveGrade >= PROVISIONAL_PASSING_GRADE;
  const resultPalette = passed ? categories.green : categories.red;

  const content = {
    evidence: (
      <>
        <Block title="Tarea original">
          <Text style={styles.body}>{selected.title}</Text>
          <Text style={styles.muted}>{selected.topic}</Text>
        </Block>
        <Block right={<Tag label="Simulada" />} title="Evidencia de entrega">
          <Raised3D depth={3} faceStyle={styles.evidence} radius={radius.chip} variant="white">
            <View style={styles.evidenceIcon}>
              <FileText color={categories.red.ink} size={16} strokeWidth={2.2} />
            </View>
            <Text style={styles.evidenceText}>{selected.evidenceLabel}</Text>
          </Raised3D>
        </Block>
        <Block title="Intentos">
          <Text style={styles.body}>
            {selected.attemptCount} {selected.attemptCount === 1 ? 'intento' : 'intentos'}{' '}
            registrados
          </Text>
        </Block>
      </>
    ),
    feedback: (
      <Block title="Retroalimentación de la IA">
        <View style={styles.feedback}>
          <Raised3D depth={2} faceStyle={styles.aiAvatar} variant="primary">
            <Sparkles color={brand.onBlue} size={14} strokeWidth={2.2} />
          </Raised3D>
          <Text style={[styles.body, styles.flex]}>{selected.aiFeedback}</Text>
        </View>
      </Block>
    ),
    history: (
      <Block title="Historial de calificación">
        <Raised3D depth={3} faceStyle={styles.history} radius={radius.chip} variant="white">
          <GradeRing size={44} value={selected.aiGrade} />
          <View style={styles.flex}>
            <Text style={styles.body}>Nota original emitida por la IA</Text>
            <Text style={styles.muted}>
              {dayLabel(selected.submittedAt, api.now)} · {clock(selected.submittedAt)}
            </Text>
          </View>
        </Raised3D>
        {selected.corrections.map((correction) => (
          <Raised3D
            key={`${correction.at}-${correction.grade}`}
            depth={3}
            faceStyle={styles.history}
            radius={radius.chip}
            variant="white"
          >
            <GradeRing size={44} value={correction.grade} />
            <View style={styles.flex}>
              <Text style={styles.body}>{correction.reason}</Text>
              <Text style={styles.muted}>
                Corregida por{' '}
                {correction.teacherId === DEMO_TEACHER_ID ? 'Docente demo' : 'docente'} ·{' '}
                {shortDate(correction.at)}, {clock(correction.at)}
              </Text>
            </View>
          </Raised3D>
        ))}
        {selected.corrections.length === 0 && (
          <Text style={styles.muted}>Sin correcciones: la nota vigente es la de la IA.</Text>
        )}
      </Block>
    ),
    summary: (
      <>
        <View style={[styles.result, { backgroundColor: resultPalette.soft }]}>
          <SoftScene base={resultPalette.base} />
          <GradeRing size={72} value={selected.effectiveGrade} />
          <View style={styles.resultText}>
            <Text style={styles.blockTitle}>
              {isSchool ? 'Nota de práctica vigente' : 'Nota vigente'}
            </Text>
            <Text style={styles.body}>
              Original de IA:{' '}
              {selected.aiGrade === undefined ? '—' : `${formatGrade(selected.aiGrade)}/20`}
              {selected.corrections.length > 0 ? ' · corregida por docente' : ''}
            </Text>
            {isSchool && (
              <Text style={styles.note}>No es una calificación oficial del colegio.</Text>
            )}
          </View>
        </View>
        {selected.status === 'REVIEW_REQUESTED' && (
          <Notice icon={Pencil} tone="waiting">
            Revisión humana solicitada (escenario demo). La nota de la IA sigue vigente hasta que
            decidas corregirla; no es obligatorio validar todas las evaluaciones de la IA.
          </Notice>
        )}
      </>
    ),
  }[tab];

  return (
    <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
      {back}
      <Card style={styles.header}>
        <DetailBanner
          course={subjectVisual(subjectOf(selected))}
          height={104}
          pill={{ color: status[meta.color].ink, label: meta.label }}
          uid={`eval-${selected.id}`}
        />
        <View style={styles.headRow}>
          <View style={styles.headText}>
            <Text style={styles.title}>{displayTitle(selected)}</Text>
            <View style={styles.chips}>
              <Text style={styles.studentName}>{student?.name ?? 'Estudiante'}</Text>
              {student && <ModalityTag value={student.modality} />}
            </View>
            <View style={styles.chips}>
              <Tag label={selected.topic} />
              <Tag
                icon={Repeat}
                label={`${selected.attemptCount} ${selected.attemptCount === 1 ? 'intento' : 'intentos'}`}
              />
              <Tag
                icon={CalendarClock}
                label={`${dayLabel(selected.submittedAt, api.now)}, ${clock(selected.submittedAt)}`}
              />
            </View>
          </View>
          <View style={styles.headGrade}>
            <GradeRing size={64} value={selected.effectiveGrade} />
            <Text style={styles.muted}>
              IA: {selected.aiGrade === undefined ? '—' : formatGrade(selected.aiGrade)}
            </Text>
          </View>
        </View>
        <ActionRow>
          {student && navigate && (
            <ActionButton
              icon={UserRound}
              label="Ver expediente"
              onPress={() => navigate('students', { profileTab: 'tasks', studentId: student.id })}
            />
          )}
          <ActionButton
            icon={Pencil}
            label="Corregir calificación"
            onPress={() => setEditing(true)}
            variant="primary"
          />
        </ActionRow>
      </Card>

      <SegmentedTabs
        accessibilityLabel="Secciones de la evaluación"
        fill
        onChange={setTab}
        options={[
          { key: 'summary', label: 'Resumen' },
          { key: 'evidence', label: 'Evidencias' },
          { key: 'feedback', label: 'Retroalimentación' },
          { count: selected.corrections.length + 1, key: 'history', label: 'Historial' },
        ]}
        value={tab}
      />
      <Card style={styles.section}>{content}</Card>

      {editing && (
        <CorrectionModal
          evaluation={selected}
          isSchool={isSchool}
          onClose={() => setEditing(false)}
        />
      )}
    </ScrollView>
  );
}

/**
 * Evaluaciones (revisión 3): centro de revisión académica. Cabecera de dos bloques (Seguimiento
 * académico y Requieren revisión) y un único contenedor con buscador, selector segmentado,
 * orden por entrega más reciente, filas compactas y «Cargar más». Cada fila abre su detalle.
 * Lógica y contratos de Codex (corrección con nota original, autor y fecha); las notas no son
 * oficiales. Alcance: evaluaciones de los estudiantes asignados al docente (datos simulados).
 */
export function EvaluationsScreen({
  backLabel,
  navigate,
  onBack,
  params = {},
}: {
  backLabel?: string;
  navigate?: TeacherNavigate;
  onBack?: () => void;
  params?: SectionParams;
}) {
  const evaluationId = params.evaluationId;
  if (evaluationId) {
    return (
      <EvaluationDetail
        backLabel={backLabel}
        evaluationId={evaluationId}
        navigate={navigate}
        onBack={onBack}
      />
    );
  }
  return <EvaluationsList backLabel={backLabel} navigate={navigate} onBack={onBack} />;
}

function EvaluationsList({
  backLabel,
  navigate,
  onBack,
}: {
  backLabel?: string;
  navigate?: TeacherNavigate;
  onBack?: () => void;
}) {
  const api = useTeacherPortal();
  const [width, setWidth] = useState(0);
  // Con ancho suficiente, buscador y filtros comparten fila (más filas visibles).
  const inline = width >= INLINE_TOOLBAR;
  const [filter, setFilter] = usePersistentState<Filter>('evaluations.filter', 'ALL');
  const [search, setSearch] = usePersistentState('evaluations.search', '');
  const query = normalize(search.trim());
  const resetKey = `${filter}|${query}`;
  const scroll = useScrollMemory<Evaluation>('evaluations.list', resetKey);

  // Alcance: solo evaluaciones de estudiantes asignados (mocks). Todas las cifras, filtros y
  // filas salen de este mismo conjunto.
  const assigned = new Set(api.students.map((student) => student.id));
  const evaluations = api.evaluations
    .filter((item) => assigned.has(item.studentId))
    .sort(
      (a, b) => timeOf(b.submittedAt) - timeOf(a.submittedAt) || a.title.localeCompare(b.title),
    );
  // Categorías exclusivas (estado de revisión, no procedencia de la nota): Por IA = nota de IA
  // vigente sin revisión pendiente; En revisión = revisión pendiente, conserva la nota vigente
  // hasta que se corrija; Corregidas = nota del docente sin revisión pendiente. Juntas suman
  // Todas.
  const countOf = (value: Filter) =>
    value === 'ALL'
      ? evaluations.length
      : evaluations.filter((item) => item.status === value).length;
  const reviewCount = countOf('REVIEW_REQUESTED');

  const items = evaluations.filter((item) => {
    if (filter !== 'ALL' && item.status !== filter) return false;
    if (!query) return true;
    const name = studentById(api.students, item.studentId)?.name ?? '';
    return normalize(`${name} ${item.topic} ${item.title}`).includes(query);
  });
  const list = usePagedList({
    items,
    pageSize: PAGE_SIZE,
    resetKey,
    stateKey: 'evaluations.list',
  });

  const listTitle = filter === 'ALL' ? 'Evaluaciones recientes' : FILTER_TITLES[filter];
  const searchField = (
    <SearchField
      onChange={setSearch}
      placeholder="Buscar estudiante, materia o tema"
      value={search}
    />
  );
  const tabs = (
    <SegmentedTabs
      accessibilityLabel="Filtrar evaluaciones"
      fill
      onChange={setFilter}
      options={FILTERS.map((item) => ({ ...item, count: countOf(item.key) }))}
      value={filter}
    />
  );

  const renderItem = ({ item }: { item: Evaluation }) => {
    const student = studentById(api.students, item.studentId);
    const meta = evaluationStatusMeta[item.status];
    const title = displayTitle(item);
    return (
      <RecordCard
        accessibilityLabel={`${title}, ${student?.name ?? 'Estudiante'}, ${meta.short}, ${
          item.effectiveGrade === undefined
            ? 'sin calificar'
            : `nota ${formatGrade(item.effectiveGrade)} sobre 20`
        }`}
        asset={<SubjectThumb id={item.id} size={44} subject={subjectOf(item)} />}
        minHeight={64}
        onPress={() => navigate?.('evaluations', { evaluationId: item.id })}
        right={
          <View style={styles.rowRight}>
            <Tag icon={meta.icon} label={meta.short} tone={meta.color} />
            <View style={styles.gradeSlot}>
              {item.effectiveGrade === undefined ? (
                <Text style={styles.ungraded}>Sin calificar</Text>
              ) : (
                <GradeRing size={40} value={item.effectiveGrade} />
              )}
            </View>
          </View>
        }
        subtitle={`${student?.name ?? 'Estudiante'} · ${subjectOf(item)} · ${shortDate(item.submittedAt)}`}
        title={title}
      />
    );
  };

  return (
    <View style={styles.screen}>
      <BackBar label={backLabel} onBack={onBack} />
      <FadeIn>
        <HeaderRow>
          <SceneCard dominant kind="chart" palette={BRAND}>
            <CardLabel>Seguimiento académico</CardLabel>
            <CardValue
              unit={evaluations.length === 1 ? 'evaluación' : 'evaluaciones'}
              value={String(evaluations.length)}
            />
            <View style={styles.breakdown}>
              {(['AI_GRADED', 'TEACHER_CORRECTED'] as const).map((key) => {
                const meta = evaluationStatusMeta[key];
                return (
                  <Pressable
                    key={key}
                    accessibilityHint="Filtra el listado"
                    accessibilityLabel={`${countOf(key)} ${meta.short}`}
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => setFilter(key)}
                    style={({ pressed }) => [styles.figure, pressed && styles.pressed]}
                  >
                    <View
                      style={[styles.figureDot, { backgroundColor: status[meta.color].base }]}
                    />
                    <Text style={styles.figureValue}>{countOf(key)}</Text>
                    <Text style={styles.figureLabel}>
                      {key === 'AI_GRADED' ? 'Por IA' : 'Corregidas'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </SceneCard>
          <SceneCard kind="flame" palette={categories.red}>
            <CardLabel>Requieren revisión</CardLabel>
            <View>
              <CardValue
                unit={reviewCount === 1 ? 'pendiente' : 'pendientes'}
                value={String(reviewCount)}
              />
              <Text numberOfLines={1} style={styles.reviewText}>
                {reviewCount > 0
                  ? 'La nota de IA sigue vigente.'
                  : 'No hay revisiones solicitadas.'}
              </Text>
            </View>
            {reviewCount > 0 && (
              <CardLink
                accessibilityHint="Muestra solo las evaluaciones en revisión"
                color={categories.red.ink}
                label="Revisar evaluaciones"
                onPress={() => setFilter('REVIEW_REQUESTED')}
              />
            )}
          </SceneCard>
        </HeaderRow>
      </FadeIn>

      <FadeIn delay={70} style={styles.fill}>
        <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.measure}>
          <Card style={styles.container}>
            {/* Ancho: buscador + filtros en una fila y el título debajo. Estrecho: título +
                buscador en una fila y los filtros debajo. */}
            {inline ? (
              <>
                <View style={styles.toolbarInline}>
                  <View style={styles.searchInline}>{searchField}</View>
                  <View style={styles.tabsInline}>{tabs}</View>
                </View>
                <View style={styles.listHeader}>
                  <Text style={styles.listTitle}>{listTitle}</Text>
                  <Text style={styles.listCaption}>Más recientes primero</Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.toolbarInline}>
                  <View style={styles.headingStacked}>
                    <Text numberOfLines={1} style={styles.listTitle}>
                      {listTitle}
                    </Text>
                    <Text style={styles.listCaption}>Más recientes primero</Text>
                  </View>
                  <View style={styles.searchStacked}>{searchField}</View>
                </View>
                {tabs}
              </>
            )}
            <FlatList
              {...scroll}
              contentContainerStyle={styles.listContent}
              data={list.visible}
              keyExtractor={(item) => item.id}
              ListEmptyComponent={
                <PanelState
                  action={
                    query || filter !== 'ALL'
                      ? {
                          label: 'Quitar filtros',
                          onPress: () => {
                            setSearch('');
                            setFilter('ALL');
                          },
                        }
                      : undefined
                  }
                  compact
                  message={
                    evaluations.length === 0
                      ? 'Tus estudiantes aún no tienen evaluaciones calificadas.'
                      : filter === 'REVIEW_REQUESTED' && !query
                        ? 'No hay evaluaciones con revisión solicitada.'
                        : 'No hay evaluaciones para esta búsqueda o filtro.'
                  }
                  title="Sin evaluaciones"
                  visual="clipboard"
                />
              }
              ListFooterComponent={<LoadMoreFooter list={list} noun="evaluaciones" quiet />}
              renderItem={renderItem}
              style={styles.list}
            />
          </Card>
        </View>
      </FadeIn>
    </View>
  );
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'ALL', label: 'Todas' },
  { key: 'AI_GRADED', label: 'Por IA' },
  { key: 'REVIEW_REQUESTED', label: 'En revisión' },
  { key: 'TEACHER_CORRECTED', label: 'Corregidas' },
];

const FILTER_TITLES: Record<Exclude<Filter, 'ALL'>, string> = {
  AI_GRADED: 'Calificadas por IA',
  REVIEW_REQUESTED: 'Con revisión solicitada',
  TEACHER_CORRECTED: 'Corregidas por ti',
};

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  page: { gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  flex: { flex: 1 },
  // Sin estirarse: con pocas filas mide su contenido; con muchas, el listado hace scroll.
  measure: { flex: 1, minHeight: 0 },
  container: { flexShrink: 1, gap: 12, padding: spacing.md },
  toolbarInline: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  searchInline: { flex: 1, minWidth: 240 },
  /** Ancho suficiente para mostrar los contadores de los cuatro filtros sin truncar. */
  tabsInline: { width: 600 },
  headingStacked: { gap: 1, paddingHorizontal: spacing.xs, width: 220 },
  searchStacked: { flex: 1 },
  list: { flexGrow: 0 },
  listContent: { gap: RECORD_GAP },
  listHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  listTitle: { color: colors.text, flex: 1, fontFamily: fontFamily.bold, fontSize: 16 },
  listCaption: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12 },
  rowRight: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  /** Ancho fijo: las notas quedan alineadas entre filas. */
  gradeSlot: { alignItems: 'center', width: 76 },
  ungraded: {
    color: colors.textMuted,
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    textAlign: 'center',
  },
  breakdown: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  figure: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  figureDot: { borderRadius: 999, height: 10, width: 10 },
  figureValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 15 },
  figureLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 13 },
  pressed: { opacity: 0.7 },
  reviewText: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 12.5 },
  header: { gap: spacing.md, padding: 12 },
  section: { gap: spacing.md, padding: spacing.md },
  headRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.md },
  headText: { flex: 1, gap: 6 },
  headGrade: { alignItems: 'center', gap: 4 },
  studentName: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
  thumb: { height: 56, width: 56 },
  ringValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 13 },
  ringValueLarge: { fontSize: 20 },
  title: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 22, letterSpacing: -0.4 },
  chips: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  note: {
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: 12,
    fontStyle: 'italic',
  },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  blockTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  result: {
    alignItems: 'center',
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.md,
    overflow: 'hidden',
    padding: 14,
  },
  resultText: { flex: 1, gap: 4 },
  evidence: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  evidenceIcon: {
    alignItems: 'center',
    backgroundColor: categories.red.soft,
    borderRadius: 8,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  evidenceText: { color: colors.text, flexShrink: 1, fontFamily: fontFamily.medium, fontSize: 13 },
  feedback: { alignItems: 'flex-start', flexDirection: 'row', gap: 10 },
  aiAvatar: { alignItems: 'center', height: 30, justifyContent: 'center', width: 30 },
  history: { alignItems: 'center', flexDirection: 'row', gap: 12, padding: 10 },
  facts: { flexDirection: 'row', gap: spacing.sm },
  backdrop: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: spacing.lg },
  scrim: {
    backgroundColor: brand.blueNight,
    bottom: 0,
    left: 0,
    opacity: 0.4,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    gap: 12,
    maxWidth: 560,
    padding: spacing.lg,
    width: '100%',
  },
  sheetHeader: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  sheetIcon: {
    alignItems: 'center',
    backgroundColor: brand.blueSoft,
    borderRadius: radius.chip,
    height: 56,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 56,
  },
  sheetTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 18 },
  close: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  label: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  input: {
    borderColor: colors.borderStrong,
    borderRadius: radius.chip,
    borderWidth: 1,
    color: colors.text,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    height: 52,
    paddingHorizontal: 14,
  },
  inputError: { borderColor: colors.danger },
  textarea: { height: 88, paddingTop: 12, textAlignVertical: 'top' },
  error: { color: colors.danger, fontFamily: fontFamily.medium, fontSize: 13 },
});
