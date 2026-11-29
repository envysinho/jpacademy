import {
  BookOpen,
  ChartColumn,
  ChevronRight,
  Headset,
  School,
  TrendingDown,
  UsersRound,
} from 'lucide-react-native';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { ProgressBar } from '@/components/ProgressBar';
import { SceneStatTile } from '@/components/SceneStatTile';
import { CardHeader } from '@/features/dashboard/components/home/CardHeader';
import { BackBar } from '@/features/teacher/components/BackBar';
import { BarChart3D } from '@/features/teacher/components/BarChart3D';
import { Tag } from '@/features/teacher/components/Chips';
import { PanelState } from '@/features/teacher/components/PanelState';
import { SegmentedTabs } from '@/features/teacher/components/SegmentedTabs';
import { CardLink, SubjectRow, TopicRow } from '@/features/teacher/components/StatsParts';
import { StudentThumb } from '@/features/teacher/components/StudentThumb';
import { statusMeta } from '@/features/teacher/components/statusVisuals';
import { usePersistentState } from '@/features/teacher/ui/moduleState';
import { formatGrade } from '@/features/teacher/ui/selectors';
import { formatPercent } from '@/features/teacher/ui/statistics';
import { duration } from '@/features/teacher/ui/time';
import { brand, categories, colors, fontFamily, spacing, status } from '@/theme';

import { BRAND, FilterMenu, Footnote, Row3D, TeacherThumb } from '../components/AdminParts';
import { useAdminPortal } from '../data/AdminPortalData';
import type {
  AdminNavigate,
  AdminStatsPeriod,
  AdminStatsView,
  ModalityFilter,
  TeacherFilter,
} from '../ui/navigation';
import { PASSING_GRADE, statsPeriodLabels, teacherName } from '../ui/selectors';
import {
  computeAdminStats,
  courseProgress,
  schoolSupportFigures,
  scopeStudents,
  SUSTAINED_AVERAGE,
} from '../ui/statistics';

import type { AdminScreenProps } from './AdminPortalScreen';

const GOLD = categories.orange;
const PREVIEW = 5;
const NARROW = 860;
const PERIODS: AdminStatsPeriod[] = ['today', 'week', 'month', 'current'];
const VIEWS: { key: AdminStatsView; label: string }[] = [
  { key: 'overview', label: 'Resumen' },
  { key: 'academic', label: 'Académico' },
  { key: 'operations', label: 'Operación docente' },
  { key: 'reinforcement', label: 'Reforzamiento' },
  { key: 'school', label: 'Acompañamiento' },
];

const fmtMinutes = (value?: number) => (value === undefined ? '—' : duration(Math.round(value)));
const fmtGrade = (value?: number) =>
  value === undefined ? '—' : formatGrade(Math.round(value * 10) / 10);

/** Fila de tarjetas-indicador (se reparten en dos filas cuando el ancho es estrecho). */
function TileRow({ children, narrow }: { children: ReactNode; narrow: boolean }) {
  return <View style={[styles.row, narrow && styles.wrap]}>{children}</View>;
}

function Tile(props: {
  caption: string;
  kind: Parameters<typeof SceneStatTile>[0]['kind'];
  label: string;
  narrow: boolean;
  onPress?: () => void;
  palette: { base: string; ink: string; soft: string };
  value: number | string;
}) {
  const { narrow, ...rest } = props;
  return (
    <View style={[styles.fill, narrow && styles.half]}>
      <SceneStatTile chevron={Boolean(rest.onPress)} compact variant="filter" {...rest} />
    </View>
  );
}

/**
 * Estadísticas globales: cinco vistas (Resumen, Rendimiento académico, Operación docente,
 * Reforzamiento y Acompañamiento escolar) con periodo, modalidad y docente. Una sola superficie
 * de scroll; las tarjetas muestran vistas previas sin scroll y cada indicador abre su detalle.
 */
export function AdminStatistics({ backLabel, navigate, onBack, params }: AdminScreenProps) {
  const api = useAdminPortal();
  const [width, setWidth] = useState(0);
  const narrow = width > 0 && width < NARROW;
  const [view, setView] = usePersistentState<AdminStatsView>(
    'statistics.view',
    params.statsView ?? 'overview',
  );
  const [period, setPeriod] = usePersistentState<AdminStatsPeriod>(
    'statistics.period',
    params.period ?? 'month',
  );
  const [modality, setModality] = usePersistentState<ModalityFilter>(
    'statistics.modality',
    params.modality ?? 'all',
  );
  const [teacher, setTeacher] = usePersistentState<TeacherFilter>(
    'statistics.teacher',
    params.teacherFilter ?? 'all',
  );

  const subject = params.subject;
  const effectiveModality: ModalityFilter =
    view === 'reinforcement' ? 'REINFORCEMENT' : view === 'school' ? 'SCHOOL_SUPPORT' : modality;
  const stats = useMemo(
    () => computeAdminStats(api, { modality: effectiveModality, period, subject, teacher }),
    [api, effectiveModality, period, subject, teacher],
  );

  const teacherOptions = [
    { key: 'all', label: 'Todos los docentes' },
    ...api.teachers.map((item) => ({ key: item.id, label: item.name })),
  ];
  const scope = `${statsPeriodLabels[period]} · ${teacher === 'all' ? 'todos los docentes' : teacherName(api.teachers, teacher)} · cifras simuladas`;

  const toolbar = (
    <View style={styles.toolbar}>
      <SegmentedTabs
        accessibilityLabel="Periodo"
        onChange={setPeriod}
        options={PERIODS.map((key) => ({ key, label: statsPeriodLabels[key] }))}
        value={period}
      />
      <View style={styles.menus}>
        {(view === 'overview' || view === 'academic' || view === 'operations') && !subject && (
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
        )}
        <FilterMenu
          label="Docente"
          onChange={setTeacher}
          options={teacherOptions}
          value={teacher}
        />
      </View>
    </View>
  );

  const body = subject ? (
    <SubjectView
      narrow={narrow}
      navigate={navigate}
      scope={scope}
      stats={stats}
      subject={subject}
    />
  ) : view === 'academic' ? (
    <AcademicView narrow={narrow} navigate={navigate} period={period} scope={scope} stats={stats} />
  ) : view === 'operations' ? (
    <OperationsView narrow={narrow} navigate={navigate} scope={scope} stats={stats} />
  ) : view === 'reinforcement' ? (
    <ReinforcementView
      narrow={narrow}
      navigate={navigate}
      period={period}
      scope={scope}
      stats={stats}
    />
  ) : view === 'school' ? (
    <SchoolView narrow={narrow} period={period} scope={scope} stats={stats} teacher={teacher} />
  ) : (
    <OverviewView
      narrow={narrow}
      navigate={navigate}
      onView={setView}
      scope={scope}
      stats={stats}
    />
  );

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.flex}
    >
      <BackBar label={backLabel} onBack={onBack} />
      {!subject && (
        <SegmentedTabs
          accessibilityLabel="Vistas de Estadísticas"
          fill
          onChange={setView}
          options={VIEWS}
          value={view}
        />
      )}
      {toolbar}
      {stats.students.length === 0 ? (
        <Card>
          <PanelState
            message="No hay estudiantes para estos filtros."
            title="Sin datos"
            visual="chart"
          />
        </Card>
      ) : (
        body
      )}
    </ScrollView>
  );
}

type Stats = ReturnType<typeof computeAdminStats>;
type ViewProps = { narrow: boolean; navigate: AdminNavigate; scope: string; stats: Stats };

function Heading({ caption, title }: { caption: string; title: string }) {
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.headingTitle}>
        {title}
      </Text>
      <Text style={styles.caption}>{caption}</Text>
    </View>
  );
}

function DistributionCard({ stats }: { stats: Stats }) {
  return (
    <Card style={styles.card}>
      <CardHeader
        clay={{ kind: 'chart', palette: GOLD }}
        icon={ChartColumn}
        title="Distribución de calificaciones"
      />
      <Text style={styles.caption}>Nota vigente /20 · {stats.academic.graded} notas</Text>
      {stats.academic.graded === 0 ? (
        <PanelState compact message="Sin notas en este periodo." title="Sin datos" visual="chart" />
      ) : (
        <BarChart3D
          data={stats.academic.distribution.map((item) => ({
            label: item.label,
            value: item.count,
          }))}
          height={140}
          palette={GOLD}
        />
      )}
    </Card>
  );
}

function LoadCard({ navigate, stats }: { navigate: AdminNavigate; stats: Stats }) {
  return (
    <Card style={styles.card}>
      <CardHeader
        clay={{ kind: 'teacher', palette: categories.red }}
        icon={UsersRound}
        title="Carga por docente"
      />
      <Text style={styles.caption}>
        Atenciones cerradas en el periodo · toca un docente para ver su expediente
      </Text>
      <BarChart3D
        data={stats.operational.load.map((item) => ({
          label: item.teacher.name.split(' ')[0] ?? item.teacher.name,
          value: item.resolved,
        }))}
        height={130}
        palette={status.attention}
      />
      <View style={styles.chips}>
        {stats.operational.load.map((item) => (
          <Pressable
            key={item.teacher.id}
            accessibilityRole="button"
            onPress={() => navigate('teachers', { teacherId: item.teacher.id })}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Tag
              label={`${item.teacher.name.split(' ')[0]}: ${item.waiting} en espera`}
              tone={item.waiting >= 3 ? 'waiting' : undefined}
            />
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

function OverviewView({
  narrow,
  navigate,
  onView,
  scope,
  stats,
}: ViewProps & { onView: (view: AdminStatsView) => void }) {
  const { academic, operational } = stats;
  return (
    <>
      <Heading caption={scope} title="Resumen global" />
      <TileRow narrow={narrow}>
        <Tile
          caption={`De ${stats.students.length} estudiantes`}
          kind="student"
          label="Estudiantes activos"
          narrow={narrow}
          onPress={() => navigate('students', { studentsFilter: 'online' })}
          palette={categories.orange}
          value={academic.activeStudents}
        />
        <Tile
          caption={`Sobre 20 · ${academic.graded} notas`}
          kind="trophy"
          label="Promedio general"
          narrow={narrow}
          onPress={() => onView('academic')}
          palette={GOLD}
          value={fmtGrade(academic.average)}
        />
        <Tile
          caption={`Nota ≥ ${PASSING_GRADE} (provisional)`}
          kind="badge"
          label="Aprobación"
          narrow={narrow}
          onPress={() => onView('academic')}
          palette={categories.green}
          value={academic.approvalRate === undefined ? '—' : formatPercent(academic.approvalRate)}
        />
      </TileRow>
      <TileRow narrow={narrow}>
        <Tile
          caption={`De ${operational.received} recibidas`}
          kind="headset"
          label="Atenciones resueltas"
          narrow={narrow}
          onPress={() => onView('operations')}
          palette={status.attention}
          value={operational.resolved}
        />
        <Tile
          caption={`n = ${operational.waitSample}`}
          kind="clock"
          label="Espera promedio"
          narrow={narrow}
          onPress={() => onView('operations')}
          palette={BRAND}
          value={fmtMinutes(operational.averageWait)}
        />
        <Tile
          caption="Ahora, en toda la academia"
          kind="flame"
          label="Solicitudes pendientes"
          narrow={narrow}
          onPress={() => navigate('attention', { attentionsView: 'pending' })}
          palette={categories.red}
          value={operational.pendingNow}
        />
      </TileRow>
      <View style={[styles.row, narrow && styles.stack]}>
        <FadeIn style={styles.fill}>
          <DistributionCard stats={stats} />
        </FadeIn>
        <FadeIn delay={60} style={styles.fill}>
          <LoadCard navigate={navigate} stats={stats} />
        </FadeIn>
      </View>
      <View style={[styles.row, narrow && styles.stack]}>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'book', palette: BRAND }}
            icon={BookOpen}
            title="Reforzamiento académico"
          />
          <Text style={styles.caption}>
            Avance por curso, promedios por materia y temas con dificultad.
          </Text>
          <CardLink label="Ver reforzamiento" onPress={() => onView('reinforcement')} />
        </Card>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'clipboard', palette: categories.green }}
            icon={School}
            title="Acompañamiento escolar"
          />
          <Text style={styles.caption}>
            Tareas resueltas y pendientes, temas y materias con más actividad.
          </Text>
          <CardLink label="Ver acompañamiento" onPress={() => onView('school')} />
        </Card>
      </View>
      <Footnote>
        Cada cifra responde a una pregunta y abre su detalle. Aprobada = nota ≥ {PASSING_GRADE}{' '}
        (umbral provisional). Espera = llegada → inicio de la atención. Las fórmulas están
        pendientes de aprobación.
      </Footnote>
    </>
  );
}

function AcademicView({
  narrow,
  navigate,
  period,
  scope,
  stats,
}: ViewProps & { period: AdminStatsPeriod }) {
  const api = useAdminPortal();
  const { academic } = stats;
  return (
    <>
      <Heading caption={scope} title="Rendimiento académico" />
      <TileRow narrow={narrow}>
        <Tile
          caption={`${academic.graded} notas · ${academic.evaluated} estudiantes`}
          kind="trophy"
          label="Promedio general"
          narrow={narrow}
          palette={GOLD}
          value={fmtGrade(academic.average)}
        />
        <Tile
          caption={statsPeriodLabels[period]}
          kind="chart"
          label="Evaluaciones realizadas"
          narrow={narrow}
          onPress={() => navigate('evaluations')}
          palette={BRAND}
          value={academic.evaluations}
        />
        <Tile
          caption={`De ${academic.graded} calificadas`}
          kind="badge"
          label="Aprobadas"
          narrow={narrow}
          palette={categories.green}
          value={academic.approved}
        />
      </TileRow>
      <TileRow narrow={narrow}>
        <Tile
          caption={`Promedio ≥ ${SUSTAINED_AVERAGE} con 2+ notas`}
          kind="flame"
          label="Progreso sostenido"
          narrow={narrow}
          palette={categories.green}
          value={academic.sustained}
        />
        <Tile
          caption="Bajo el umbral o piden ayuda"
          kind="student"
          label="Requieren seguimiento"
          narrow={narrow}
          onPress={() => navigate('students', { studentsFilter: 'attention' })}
          palette={categories.red}
          value={academic.followUp.length}
        />
      </TileRow>
      <View style={[styles.row, narrow && styles.stack]}>
        <View style={styles.fill}>
          <DistributionCard stats={stats} />
        </View>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'chart', palette: GOLD }}
            icon={ChartColumn}
            title="Evolución académica"
          />
          <Text style={styles.caption}>
            Promedio de la nota vigente por día de entrega · solo días con datos
          </Text>
          {academic.evolution.length === 0 ? (
            <PanelState
              compact
              message="Sin evaluaciones en este periodo."
              title="Sin datos"
              visual="chart"
            />
          ) : (
            <BarChart3D
              data={academic.evolution
                .slice(-8)
                .map((item) => ({
                  display: fmtGrade(item.average),
                  label: item.label,
                  value: item.average,
                }))}
              height={140}
              max={20}
              palette={GOLD}
            />
          )}
        </Card>
      </View>
      <View style={[styles.row, narrow && styles.stack]}>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'book', palette: BRAND }}
            icon={BookOpen}
            title="Promedio por materia"
          />
          <Text style={styles.caption}>Toca una materia para ver sus métricas</Text>
          {academic.subjects.map((item) => (
            <Pressable
              key={item.subject}
              accessibilityHint="Abre las métricas de la materia"
              accessibilityRole="button"
              onPress={() =>
                navigate('statistics', { statsView: 'academic', subject: item.subject })
              }
              style={({ pressed }) => [styles.subjectRow, pressed && styles.pressed]}
            >
              <View style={styles.fill}>
                <SubjectRow item={item} uid={`as-${item.subject}`} />
              </View>
              <ChevronRight color={colors.textMuted} size={18} strokeWidth={2.2} />
            </Pressable>
          ))}
        </Card>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'student', palette: categories.red }}
            icon={TrendingDown}
            title="Requieren seguimiento"
          />
          <Text style={styles.caption}>
            {Math.min(PREVIEW, academic.followUp.length)} de {academic.followUp.length} · señales
            orientativas, no diagnósticos
          </Text>
          {academic.followUp.slice(0, PREVIEW).map(({ average, student }) => (
            <Row3D
              key={student.id}
              left={<StudentThumb size={36} tone={statusMeta[student.status].color} />}
              onPress={() =>
                navigate('students', { studentFileTab: 'grades', studentId: student.id })
              }
              right={
                <Tag
                  label={
                    average === undefined
                      ? statusMeta[student.status].short
                      : `${fmtGrade(average)}/20`
                  }
                  tone={average !== undefined ? 'intervention' : statusMeta[student.status].color}
                />
              }
              subtitle={teacherName(api.teachers, student.teacherId)}
              title={student.name}
            />
          ))}
          {academic.followUp.length > PREVIEW && (
            <CardLink
              label="Ver todos en Estudiantes"
              onPress={() => navigate('students', { studentsFilter: 'attention' })}
            />
          )}
        </Card>
      </View>
    </>
  );
}

function OperationsView({ narrow, navigate, scope, stats }: ViewProps) {
  const { operational } = stats;
  const maxTopic = Math.max(1, ...operational.topics.map((item) => item.count));
  return (
    <>
      <Heading caption={scope} title="Operación docente" />
      <TileRow narrow={narrow}>
        <Tile
          caption="En el periodo"
          kind="headset"
          label="Atenciones recibidas"
          narrow={narrow}
          palette={BRAND}
          value={operational.received}
        />
        <Tile
          caption="Cerradas en el periodo"
          kind="badge"
          label="Atenciones resueltas"
          narrow={narrow}
          onPress={() => navigate('attention', { attentionsView: 'history' })}
          palette={categories.green}
          value={operational.resolved}
        />
        <Tile
          caption="Ahora"
          kind="flame"
          label="Pendientes"
          narrow={narrow}
          onPress={() => navigate('attention', { attentionsView: 'pending' })}
          palette={categories.red}
          value={operational.pendingNow}
        />
      </TileRow>
      <TileRow narrow={narrow}>
        <Tile
          caption={`Llegada → inicio · n = ${operational.waitSample}`}
          kind="clock"
          label="Espera promedio"
          narrow={narrow}
          palette={BRAND}
          value={fmtMinutes(operational.averageWait)}
        />
        <Tile
          caption={`Inicio → cierre · n = ${operational.durationSample}`}
          kind="clock"
          label="Atención promedio"
          narrow={narrow}
          palette={status.attention}
          value={fmtMinutes(operational.averageDuration)}
        />
      </TileRow>
      <LoadCard navigate={navigate} stats={stats} />
      <Card style={styles.card}>
        <CardHeader
          clay={{ kind: 'teacher', palette: categories.red }}
          icon={UsersRound}
          title="Distribución de carga por docente"
        />
        <Text style={styles.caption}>
          Mismo periodo para todos · indicadores operativos, no una calificación
        </Text>
        {operational.load.map((item) => (
          <Row3D
            key={item.teacher.id}
            left={<TeacherThumb presence={item.teacher.presence} size={40} />}
            onPress={() =>
              navigate('teachers', { teacherFileTab: 'attention', teacherId: item.teacher.id })
            }
            right={
              <View style={styles.loadRight}>
                <Tag
                  label={`${item.waiting} en espera`}
                  tone={item.waiting >= 3 ? 'waiting' : undefined}
                />
                <Tag label={`${item.resolved} resueltas`} tone="learning" />
              </View>
            }
            subtitle={`${item.assigned} estudiantes · espera promedio ${fmtMinutes(item.averageWait)}`}
            title={item.teacher.name}
          />
        ))}
      </Card>
      <Card style={styles.card}>
        <CardHeader
          clay={{ kind: 'headset', palette: status.attention }}
          icon={Headset}
          title="Temas con más solicitudes"
        />
        <Text style={styles.caption}>
          {Math.min(6, operational.topics.length)} de {operational.topics.length} temas · una
          solicitud no confirma una dificultad
        </Text>
        <View style={[styles.topics, !narrow && styles.topicsGrid]}>
          {operational.topics.slice(0, 6).map((item) => (
            <View key={item.topic} style={!narrow && styles.topicCell}>
              <TopicRow item={item} max={maxTopic} />
            </View>
          ))}
        </View>
      </Card>
    </>
  );
}

function ReinforcementView({
  narrow,
  navigate,
  period,
  scope,
  stats,
}: ViewProps & { period: AdminStatsPeriod }) {
  const courses = courseProgress(stats.students);
  return (
    <>
      <Heading
        caption={`Solo reforzamiento académico · ${scope}`}
        title="Reforzamiento académico"
      />
      <TileRow narrow={narrow}>
        <Tile
          caption={`${stats.students.length} en la modalidad`}
          kind="student"
          label="Estudiantes activos"
          narrow={narrow}
          palette={categories.orange}
          value={stats.academic.activeStudents}
        />
        <Tile
          caption={statsPeriodLabels[period]}
          kind="chart"
          label="Evaluaciones realizadas"
          narrow={narrow}
          palette={BRAND}
          value={stats.academic.evaluations}
        />
        <Tile
          caption="Sobre 20"
          kind="trophy"
          label="Promedio"
          narrow={narrow}
          palette={GOLD}
          value={fmtGrade(stats.academic.average)}
        />
      </TileRow>
      <View style={[styles.row, narrow && styles.stack]}>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'book', palette: BRAND }}
            icon={BookOpen}
            title="Avance por curso"
          />
          <Text style={styles.caption}>Media del avance de los estudiantes en cada curso</Text>
          {courses.map((course) => (
            <View key={course.title} style={styles.course}>
              <View style={styles.courseHeader}>
                <Text style={styles.courseTitle}>{course.title}</Text>
                <Text style={styles.courseValue}>{Math.round(course.average)} %</Text>
              </View>
              <ProgressBar trackColor={colors.track} value={course.average} />
              <Text style={styles.caption}>{course.students} estudiantes</Text>
            </View>
          ))}
        </Card>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'trophy', palette: GOLD }}
            icon={ChartColumn}
            title="Promedios por materia"
          />
          {stats.academic.subjects.map((item) => (
            <Pressable
              key={item.subject}
              accessibilityRole="button"
              onPress={() =>
                navigate('statistics', { statsView: 'reinforcement', subject: item.subject })
              }
              style={({ pressed }) => pressed && styles.pressed}
            >
              <SubjectRow item={item} uid={`ar-${item.subject}`} />
            </Pressable>
          ))}
        </Card>
      </View>
      <View style={[styles.row, narrow && styles.stack]}>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'flame', palette: categories.red }}
            icon={TrendingDown}
            title="Temas con mayor dificultad"
          />
          <Text style={styles.caption}>Menor promedio con 2 o más notas · orientativo</Text>
          {stats.academic.hardTopics.map((item) => (
            <Row3D
              key={item.topic}
              right={
                <Tag
                  label={`${fmtGrade(item.average)}/20`}
                  tone={item.average < PASSING_GRADE ? 'intervention' : 'waiting'}
                />
              }
              subtitle={`${item.subject} · ${item.count} notas`}
              title={item.topic}
            />
          ))}
          {stats.academic.hardTopics.length === 0 && (
            <Text style={styles.caption}>Sin datos suficientes.</Text>
          )}
        </Card>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'headset', palette: status.attention }}
            icon={Headset}
            title="Solicitudes de ayuda recurrentes"
          />
          <Text style={styles.caption}>3 o más solicitudes del mismo estudiante en el periodo</Text>
          {stats.operational.recurrentStudents.slice(0, PREVIEW).map(({ count, student }) => (
            <Row3D
              key={student.id}
              left={<StudentThumb size={36} tone={statusMeta[student.status].color} />}
              onPress={() =>
                navigate('students', { studentFileTab: 'attention', studentId: student.id })
              }
              right={<Tag label={`${count} solicitudes`} tone="waiting" />}
              title={student.name}
            />
          ))}
          {stats.operational.recurrentStudents.length === 0 && (
            <Text style={styles.caption}>Sin solicitudes recurrentes.</Text>
          )}
        </Card>
      </View>
    </>
  );
}

function SchoolView({
  narrow,
  period,
  scope,
  stats,
  teacher,
}: Omit<ViewProps, 'navigate'> & { period: AdminStatsPeriod; teacher: TeacherFilter }) {
  const api = useAdminPortal();
  const students = scopeStudents(api, { modality: 'SCHOOL_SUPPORT', teacher });
  const figures = schoolSupportFigures(api, students, period);
  return (
    <>
      <Heading caption={`Solo acompañamiento escolar · ${scope}`} title="Acompañamiento escolar" />
      <TileRow narrow={narrow}>
        <Tile
          caption="Prácticas calificadas y entregas"
          kind="badge"
          label="Tareas resueltas"
          narrow={narrow}
          palette={categories.green}
          value={figures.resolved}
        />
        <Tile
          caption="Sin entregar"
          kind="clipboard"
          label="Tareas pendientes"
          narrow={narrow}
          palette={categories.orange}
          value={figures.pending}
        />
      </TileRow>
      <TileRow narrow={narrow}>
        <Tile
          caption={statsPeriodLabels[period]}
          kind="book"
          label="Temas consultados"
          narrow={narrow}
          palette={BRAND}
          value={figures.topics}
        />
        <Tile
          caption="Con el asistente o un docente"
          kind="monitor"
          label="Sesiones de aprendizaje"
          narrow={narrow}
          palette={status.ai}
          value={figures.sessions}
        />
      </TileRow>
      <View style={[styles.row, narrow && styles.stack]}>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'chart', palette: categories.green }}
            icon={ChartColumn}
            title="Materias con mayor actividad"
          />
          <Text style={styles.caption}>Sesiones por materia</Text>
          {figures.subjects.length ? (
            <BarChart3D
              data={figures.subjects.map((item) => ({
                label: item.subject.split(' ')[0] ?? item.subject,
                value: item.value,
              }))}
              height={140}
              palette={categories.green}
            />
          ) : (
            <PanelState
              compact
              message="Sin sesiones en este periodo."
              title="Sin datos"
              visual="chart"
            />
          )}
        </Card>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'book', palette: BRAND }}
            icon={BookOpen}
            title="Temas más consultados"
          />
          {figures.topTopics.map((topic, index) => (
            <Row3D
              key={`${topic.topic}-${index}`}
              right={<Tag label={`${topic.sessions} sesiones`} />}
              subtitle={topic.subject}
              title={topic.topic}
            />
          ))}
          {figures.topTopics.length === 0 && (
            <Text style={styles.caption}>Sin temas en este periodo.</Text>
          )}
        </Card>
      </View>
      <Footnote>
        Acompañamiento escolar no tiene avance curricular: se miden tareas, temas y sesiones. Las
        notas de práctica no son calificaciones oficiales del colegio.
      </Footnote>
    </>
  );
}

function SubjectView({ narrow, navigate, scope, stats, subject }: ViewProps & { subject: string }) {
  const { academic } = stats;
  return (
    <>
      <Heading caption={scope} title={`Métricas de ${subject}`} />
      <TileRow narrow={narrow}>
        <Tile
          caption={`${academic.graded} notas`}
          kind="trophy"
          label="Promedio"
          narrow={narrow}
          palette={GOLD}
          value={fmtGrade(academic.average)}
        />
        <Tile
          caption={`Nota ≥ ${PASSING_GRADE}`}
          kind="badge"
          label="Aprobación"
          narrow={narrow}
          palette={categories.green}
          value={academic.approvalRate === undefined ? '—' : formatPercent(academic.approvalRate)}
        />
        <Tile
          caption="Con nota en la materia"
          kind="student"
          label="Estudiantes"
          narrow={narrow}
          palette={categories.orange}
          value={academic.evaluated}
        />
      </TileRow>
      <View style={[styles.row, narrow && styles.stack]}>
        <View style={styles.fill}>
          <DistributionCard stats={stats} />
        </View>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'flame', palette: categories.red }}
            icon={TrendingDown}
            title="Temas con menor promedio"
          />
          {academic.hardTopics.map((item) => (
            <Row3D
              key={item.topic}
              right={
                <Tag
                  label={`${fmtGrade(item.average)}/20`}
                  tone={item.average < PASSING_GRADE ? 'intervention' : 'waiting'}
                />
              }
              subtitle={`${item.count} notas`}
              title={item.topic}
            />
          ))}
          {academic.hardTopics.length === 0 && (
            <Text style={styles.caption}>Sin datos suficientes.</Text>
          )}
          <CardLink label="Ver evaluaciones" onPress={() => navigate('evaluations')} />
        </Card>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.md, padding: spacing.lg },
  flex: { flex: 1 },
  fill: { flex: 1, minWidth: 0 },
  half: { flexBasis: '45%' },
  row: { flexDirection: 'row', gap: spacing.md },
  wrap: { flexWrap: 'wrap' },
  stack: { flexDirection: 'column' },
  toolbar: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  menus: { flexDirection: 'row', gap: spacing.sm },
  heading: { gap: 2, paddingTop: spacing.xs },
  headingTitle: {
    color: colors.text,
    fontFamily: fontFamily.bold,
    fontSize: 18,
    letterSpacing: -0.2,
  },
  caption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  card: { gap: 12, padding: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pressed: { opacity: 0.7 },
  subjectRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  loadRight: { flexDirection: 'row', gap: 6 },
  topics: { gap: 14 },
  topicsGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  topicCell: { flexBasis: '33%', paddingRight: spacing.lg },
  course: { gap: 4 },
  courseHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  courseTitle: { color: colors.text, flex: 1, fontFamily: fontFamily.semibold, fontSize: 14 },
  courseValue: { color: brand.blueDeep, fontFamily: fontFamily.bold, fontSize: 13 },
});
