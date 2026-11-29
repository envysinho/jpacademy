import {
  CalendarClock,
  FileText,
  GraduationCap,
  Repeat,
  Sparkles,
  UserRound,
} from 'lucide-react-native';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { Raised3D } from '@/components/Raised3D';
import { SoftScene } from '@/components/SoftScene';
import { ActionButton, ActionRow } from '@/features/teacher/components/ActionButton';
import { Block, SubjectThumb } from '@/features/teacher/components/AttentionParts';
import { BackBar } from '@/features/teacher/components/BackBar';
import { ModalityTag, Tag } from '@/features/teacher/components/Chips';
import { DetailBanner } from '@/features/teacher/components/DetailBanner';
import { LoadMoreFooter } from '@/features/teacher/components/LoadMoreFooter';
import {
  CardLabel,
  CardLink,
  CardValue,
  HeaderRow,
  SceneCard,
} from '@/features/teacher/components/ModuleHeader';
import { Notice } from '@/features/teacher/components/Notice';
import { PanelState } from '@/features/teacher/components/PanelState';
import { RECORD_GAP, RecordCard } from '@/features/teacher/components/RecordCard';
import { SceneFact } from '@/features/teacher/components/SceneFact';
import { SearchField } from '@/features/teacher/components/SearchField';
import { SegmentedTabs } from '@/features/teacher/components/SegmentedTabs';
import { evaluationStatusMeta } from '@/features/teacher/components/statusVisuals';
import { subjectVisual } from '@/features/teacher/components/subjectVisuals';
import { usePersistentState, useScrollMemory } from '@/features/teacher/ui/moduleState';
import { formatGrade } from '@/features/teacher/ui/selectors';
import { clock, dayLabel, shortDate, timeOf } from '@/features/teacher/ui/time';
import { usePagedList } from '@/features/teacher/ui/usePagedList';
import { brand, categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import { BRAND, FilterMenu, Figure, GradeRing } from '../components/AdminParts';
import type { Evaluation } from '../data/adminContract';
import { useAdminPortal } from '../data/AdminPortalData';
import type {
  AdminEvaluationsFilter,
  AdminStatsPeriod,
  ModalityFilter,
  TeacherFilter,
} from '../ui/navigation';
import {
  byId,
  displayTitle,
  evaluationTeacher,
  isApproved,
  normalize,
  periodStartOf,
  STALE_REVIEW_DAYS,
  statsPeriodLabels,
  subjectOf,
  teacherName,
  topicOnly,
} from '../ui/selectors';

import type { AdminScreenProps } from './AdminPortalScreen';

const PAGE_SIZE = 14;
const DAY_MS = 86_400_000;

const FILTERS: { key: AdminEvaluationsFilter; label: string }[] = [
  { key: 'ALL', label: 'Todas' },
  { key: 'AI_GRADED', label: 'Por IA' },
  { key: 'REVIEW_REQUESTED', label: 'En revisión' },
  { key: 'TEACHER_CORRECTED', label: 'Corregidas' },
];

const TITLES: Record<AdminEvaluationsFilter, string> = {
  AI_GRADED: 'Calificadas por IA',
  ALL: 'Todas las evaluaciones',
  REVIEW_REQUESTED: 'Con revisión solicitada',
  TEACHER_CORRECTED: 'Corregidas o validadas por docente',
};

/**
 * Evaluaciones (supervisión académica global). Estados exclusivos, como en el portal docente:
 * cada evaluación tiene un único estado principal (Por IA, En revisión o Corregida) y conserva
 * su historial de calificación. Juntas suman «Todas».
 */
export function AdminEvaluations(props: AdminScreenProps) {
  if (props.params.evaluationId)
    return <EvaluationDetail {...props} evaluationId={props.params.evaluationId} />;
  return <EvaluationsList {...props} />;
}

function EvaluationsList({ backLabel, navigate, onBack, params }: AdminScreenProps) {
  const api = useAdminPortal();
  const [filter, setFilter] = usePersistentState<AdminEvaluationsFilter>(
    'evaluations.filter',
    params.evaluationsFilter ?? 'ALL',
  );
  const [search, setSearch] = usePersistentState('evaluations.search', '');
  const [modality, setModality] = usePersistentState<ModalityFilter>('evaluations.modality', 'all');
  const [teacher, setTeacher] = usePersistentState<TeacherFilter>(
    'evaluations.teacher',
    params.teacherFilter ?? 'all',
  );
  const [period, setPeriod] = usePersistentState<AdminStatsPeriod>('evaluations.period', 'current');
  const query = normalize(search.trim());
  const resetKey = `${filter}|${query}|${modality}|${teacher}|${period}`;
  const scroll = useScrollMemory<Evaluation>('evaluations.list', resetKey);
  const start = periodStartOf(period, api.now);

  const scoped = api.evaluations
    .filter((item) => {
      const student = byId(api.students, item.studentId);
      if (!student) return false;
      if (modality !== 'all' && student.modality !== modality) return false;
      const teacherId = student.teacherId;
      if (teacher !== 'all' && (teacher === 'none' ? teacherId : teacherId !== teacher))
        return false;
      if (start !== undefined && timeOf(item.submittedAt) < start) return false;
      if (!query) return true;
      return normalize(
        `${student.name} ${teacherName(api.teachers, teacherId)} ${item.topic} ${item.title}`,
      ).includes(query);
    })
    .sort(
      (a, b) => timeOf(b.submittedAt) - timeOf(a.submittedAt) || a.title.localeCompare(b.title),
    );
  const countOf = (key: AdminEvaluationsFilter) =>
    key === 'ALL' ? scoped.length : scoped.filter((item) => item.status === key).length;
  const items = scoped.filter((item) => filter === 'ALL' || item.status === filter);
  const list = usePagedList({ items, pageSize: PAGE_SIZE, resetKey, stateKey: 'evaluations.list' });

  const allReview = api.evaluations.filter((item) => item.status === 'REVIEW_REQUESTED');
  const stale = allReview.filter(
    (item) => Date.parse(api.now) - timeOf(item.submittedAt) > STALE_REVIEW_DAYS * DAY_MS,
  );

  const renderItem = ({ item }: { item: Evaluation }) => {
    const student = byId(api.students, item.studentId);
    const meta = evaluationStatusMeta[item.status];
    const teacherId = evaluationTeacher(item, api.students);
    return (
      <RecordCard
        accessibilityLabel={`${displayTitle(item)}, ${student?.name ?? 'Estudiante'}, ${teacherName(api.teachers, teacherId)}, ${meta.short}, ${
          item.effectiveGrade === undefined
            ? 'sin calificar'
            : `nota ${formatGrade(item.effectiveGrade)} sobre 20`
        }`}
        asset={<SubjectThumb id={item.id} size={44} subject={subjectOf(item)} />}
        meta={
          <View style={styles.metaRow}>
            <GraduationCap color={colors.textMuted} size={13} strokeWidth={2.4} />
            <Text numberOfLines={1} style={styles.metaText}>
              {teacherName(api.teachers, teacherId)} · entregada {shortDate(item.submittedAt)}
            </Text>
          </View>
        }
        minHeight={72}
        onPress={() => navigate('evaluations', { evaluationId: item.id })}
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
        subtitle={`${student?.name ?? 'Estudiante'} · ${subjectOf(item)} · ${topicOnly(item)}`}
        title={displayTitle(item)}
      />
    );
  };

  const teacherOptions = [
    { key: 'all', label: 'Todos los docentes' },
    ...api.teachers.map((item) => ({ key: item.id, label: item.name })),
    { key: 'none', label: 'Sin docente asignado' },
  ];
  const menus = (
    <>
      <FilterMenu
        label="Modalidad"
        onChange={setModality}
        options={[
          { key: 'all', label: 'Todas' },
          { key: 'REINFORCEMENT', label: 'Reforzamiento' },
          { key: 'SCHOOL_SUPPORT', label: 'Acompañamiento' },
        ]}
        value={modality}
      />
      <FilterMenu label="Docente" onChange={setTeacher} options={teacherOptions} value={teacher} />
      <FilterMenu
        label="Periodo"
        onChange={setPeriod}
        options={(['current', 'month', 'week', 'today'] as const).map((key) => ({
          key,
          label: statsPeriodLabels[key],
        }))}
        value={period}
      />
    </>
  );

  return (
    <View style={styles.screen}>
      <BackBar label={backLabel} onBack={onBack} />
      <FadeIn>
        <HeaderRow>
          <SceneCard dominant kind="chart" palette={BRAND}>
            <CardLabel>Supervisión académica · toda la academia</CardLabel>
            <CardValue unit="evaluaciones" value={String(api.evaluations.length)} />
            <View style={styles.breakdown}>
              {(['AI_GRADED', 'REVIEW_REQUESTED', 'TEACHER_CORRECTED'] as const).map((key) => (
                <Figure
                  key={key}
                  color={status[evaluationStatusMeta[key].color].base}
                  label={
                    FILTERS.find((item) => item.key === key)?.label ??
                    evaluationStatusMeta[key].short
                  }
                  onPress={() => setFilter(key)}
                  value={api.evaluations.filter((item) => item.status === key).length}
                />
              ))}
            </View>
          </SceneCard>
          <SceneCard kind="flame" palette={categories.red}>
            <CardLabel>Revisiones pendientes</CardLabel>
            <View>
              <CardValue
                unit={allReview.length === 1 ? 'pendiente' : 'pendientes'}
                value={String(allReview.length)}
              />
              <Text numberOfLines={1} style={styles.cardLine}>
                {stale.length} desde hace más de {STALE_REVIEW_DAYS} días
              </Text>
            </View>
            <CardLink
              color={categories.red.ink}
              label="Ver en revisión"
              onPress={() => setFilter('REVIEW_REQUESTED')}
            />
          </SceneCard>
        </HeaderRow>
      </FadeIn>

      <FadeIn delay={70} style={styles.fill}>
        <View style={styles.fill}>
          <Card style={styles.container}>
            <View style={styles.toolbar}>
              <View style={styles.search}>
                <SearchField
                  onChange={setSearch}
                  placeholder="Buscar estudiante, docente o tema"
                  value={search}
                />
              </View>
              {menus}
            </View>
            <SegmentedTabs
              accessibilityLabel="Filtrar evaluaciones por estado"
              fill
              onChange={setFilter}
              options={FILTERS.map((item) => ({ ...item, count: countOf(item.key) }))}
              value={filter}
            />
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>{TITLES[filter]}</Text>
              <Text style={styles.caption}>Más recientes primero</Text>
            </View>
            <FlatList
              {...scroll}
              contentContainerStyle={styles.listContent}
              data={list.visible}
              keyExtractor={(item) => item.id}
              ListEmptyComponent={
                <PanelState
                  action={{
                    label: 'Quitar filtros',
                    onPress: () => {
                      setSearch('');
                      setFilter('ALL');
                      setModality('all');
                      setTeacher('all');
                      setPeriod('current');
                    },
                  }}
                  compact
                  message="No hay evaluaciones para esta búsqueda o estos filtros."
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

/** Detalle: entrega, resultado de la IA, nota vigente e historial de correcciones (trazabilidad). */
function EvaluationDetail({
  backLabel,
  evaluationId,
  navigate,
  onBack,
}: AdminScreenProps & { evaluationId: string }) {
  const api = useAdminPortal();
  const evaluation = api.evaluations.find((item) => item.id === evaluationId);
  const back = <BackBar label={backLabel ?? 'Volver a Evaluaciones'} onBack={onBack} />;
  if (!evaluation) {
    return (
      <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
        {back}
        <Card>
          <PanelState message="La evaluación no existe." title="No disponible" visual="clipboard" />
        </Card>
      </ScrollView>
    );
  }
  const student = byId(api.students, evaluation.studentId);
  const teacher = byId(api.teachers, student?.teacherId);
  const isSchool = student?.modality === 'SCHOOL_SUPPORT';
  const meta = evaluationStatusMeta[evaluation.status];
  const resultPalette = isApproved(evaluation.effectiveGrade) ? categories.green : categories.red;

  return (
    <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
      {back}
      <Card style={styles.header}>
        <DetailBanner
          course={subjectVisual(subjectOf(evaluation))}
          height={100}
          pill={{ color: status[meta.color].ink, label: meta.label }}
          uid={`ade-${evaluation.id}`}
        />
        <View style={styles.headRow}>
          <View style={styles.headText}>
            <Text style={styles.title}>{displayTitle(evaluation)}</Text>
            <View style={styles.chips}>
              <Text style={styles.strong}>{student?.name ?? 'Estudiante'}</Text>
              {student && <ModalityTag value={student.modality} />}
            </View>
            <View style={styles.chips}>
              <Tag label={evaluation.topic} />
              <Tag
                icon={Repeat}
                label={`${evaluation.attemptCount} ${evaluation.attemptCount === 1 ? 'intento' : 'intentos'}`}
              />
              <Tag
                icon={CalendarClock}
                label={`${dayLabel(evaluation.submittedAt, api.now)}, ${clock(evaluation.submittedAt)}`}
              />
            </View>
          </View>
          <View style={styles.headGrade}>
            <GradeRing size={66} value={evaluation.effectiveGrade} />
            <Text style={styles.caption}>Vigente</Text>
          </View>
        </View>
        <View style={styles.facts}>
          <SceneFact
            label="Docente responsable"
            palette={categories.red}
            value={teacher?.name ?? 'Sin docente'}
          />
          <SceneFact
            label="Nota original de IA"
            palette={status.ai}
            value={
              evaluation.aiGrade === undefined
                ? 'Sin nota'
                : `${formatGrade(evaluation.aiGrade)}/20`
            }
          />
          <SceneFact
            label="Correcciones"
            palette={BRAND}
            value={String(evaluation.corrections.length)}
          />
        </View>
        <ActionRow>
          {student && (
            <ActionButton
              icon={UserRound}
              label="Expediente del estudiante"
              onPress={() => navigate('students', { studentId: student.id })}
            />
          )}
          {teacher && (
            <ActionButton
              icon={GraduationCap}
              label="Expediente del docente"
              onPress={() => navigate('teachers', { teacherId: teacher.id })}
              variant="primary"
            />
          )}
        </ActionRow>
      </Card>

      <Notice tone="practicing">
        Vista de supervisión. Modificar notas o invalidar evaluaciones desde el panel de
        administrador requiere permisos y reglas que se definirán después.
      </Notice>

      <Card style={styles.section}>
        <View style={[styles.result, { backgroundColor: resultPalette.soft }]}>
          <SoftScene base={resultPalette.base} />
          <GradeRing size={64} value={evaluation.effectiveGrade} />
          <View style={styles.flex}>
            <Text style={styles.blockTitle}>
              {isSchool ? 'Nota de práctica vigente' : 'Nota vigente'}
            </Text>
            <Text style={styles.body}>
              {evaluation.corrections.length
                ? `Corregida por ${teacherName(api.teachers, evaluation.corrections.at(-1)?.teacherId)}`
                : 'Nota emitida por la IA, sin correcciones'}
            </Text>
            {isSchool && (
              <Text style={styles.note}>No es una calificación oficial del colegio.</Text>
            )}
          </View>
        </View>
        {evaluation.status === 'REVIEW_REQUESTED' && (
          <Notice tone="waiting">
            Motivo de revisión: revisión humana solicitada sobre la nota de la IA (escenario demo).
            La nota de la IA sigue vigente hasta que un docente la corrija.
          </Notice>
        )}
        <Block right={<Tag label="Simulada" />} title="Entrega original del estudiante">
          <Raised3D depth={3} faceStyle={styles.evidence} radius={radius.chip} variant="white">
            <View style={styles.evidenceIcon}>
              <FileText color={categories.red.ink} size={16} strokeWidth={2.2} />
            </View>
            <Text style={styles.body}>{evaluation.evidenceLabel}</Text>
          </Raised3D>
        </Block>
        <Block title="Resultado de la IA">
          <View style={styles.feedback}>
            <Raised3D depth={2} faceStyle={styles.aiAvatar} variant="primary">
              <Sparkles color={brand.onBlue} size={14} strokeWidth={2.2} />
            </Raised3D>
            <Text style={[styles.body, styles.flex]}>{evaluation.aiFeedback}</Text>
          </View>
        </Block>
        <Block title="Historial de calificación">
          <Raised3D depth={3} faceStyle={styles.history} radius={radius.chip} variant="white">
            <GradeRing value={evaluation.aiGrade} />
            <View style={styles.flex}>
              <Text style={styles.body}>Nota original emitida por la IA</Text>
              <Text style={styles.caption}>
                {dayLabel(evaluation.submittedAt, api.now)} · {clock(evaluation.submittedAt)}
              </Text>
            </View>
          </Raised3D>
          {evaluation.corrections.map((correction) => (
            <Raised3D
              key={`${correction.at}-${correction.grade}`}
              depth={3}
              faceStyle={styles.history}
              radius={radius.chip}
              variant="white"
            >
              <GradeRing value={correction.grade} />
              <View style={styles.flex}>
                <Text style={styles.body}>{correction.reason}</Text>
                <Text style={styles.caption}>
                  Corregida por {teacherName(api.teachers, correction.teacherId)} ·{' '}
                  {shortDate(correction.at)}, {clock(correction.at)}
                </Text>
              </View>
            </Raised3D>
          ))}
          {evaluation.corrections.length === 0 && (
            <Text style={styles.caption}>Sin correcciones: la nota vigente es la de la IA.</Text>
          )}
        </Block>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  page: { gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  flex: { flex: 1 },
  container: { flexShrink: 1, gap: 12, padding: spacing.md },
  toolbar: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  search: { flexBasis: 180, flexGrow: 1 },
  list: { flexGrow: 0 },
  listContent: { gap: RECORD_GAP },
  listHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  listTitle: { color: colors.text, flex: 1, fontFamily: fontFamily.bold, fontSize: 16 },
  caption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  metaRow: { alignItems: 'center', flexDirection: 'row', gap: 6, marginTop: 2 },
  metaText: { color: colors.textMuted, flexShrink: 1, fontFamily: fontFamily.medium, fontSize: 12 },
  rowRight: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  gradeSlot: { alignItems: 'center', width: 76 },
  ungraded: {
    color: colors.textMuted,
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    textAlign: 'center',
  },
  breakdown: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  cardLine: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 12.5 },
  header: { gap: 12, padding: 12 },
  headRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, paddingHorizontal: 6 },
  headText: { flex: 1, gap: 6 },
  headGrade: { alignItems: 'center', gap: 4 },
  title: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 22, letterSpacing: -0.4 },
  chips: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  strong: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
  facts: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: 2 },
  section: { gap: spacing.md, padding: spacing.md },
  result: {
    alignItems: 'center',
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.md,
    overflow: 'hidden',
    padding: 14,
  },
  blockTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  note: {
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: 12,
    fontStyle: 'italic',
  },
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
  feedback: { alignItems: 'flex-start', flexDirection: 'row', gap: 10 },
  aiAvatar: { alignItems: 'center', height: 30, justifyContent: 'center', width: 30 },
  history: { alignItems: 'center', flexDirection: 'row', gap: 12, padding: 10 },
});
