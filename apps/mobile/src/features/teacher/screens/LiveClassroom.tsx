import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { colors, fontFamily, spacing } from '@/theme';

import { DemoTag, Tag } from '../components/Chips';
import { ClassroomPlan } from '../components/ClassroomPlan';
import { PanelState } from '../components/PanelState';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { connectionMeta, STATUS_ORDER, statusMeta } from '../components/statusVisuals';
import { StudentLivePanel } from '../components/StudentLivePanel';
import type { SectionParams, TeacherNavigate } from '../ui/navigation';
import { openRequestFor, seatLabel, timelineFor } from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';

const NARROW_WIDTH = 760;

/**
 * Aula en vivo: plano del aula (≈ 63 %) y detalle del alumno seleccionado. Estado académico y
 * conexión son dimensiones separadas. Los cambios de estado son simulados (control demo).
 */
export function LiveClassroom({
  backLabel,
  navigate,
  onBack,
  params,
}: {
  backLabel?: string;
  navigate: TeacherNavigate;
  onBack?: () => void;
  params: SectionParams;
}) {
  const api = useTeacherPortal();
  const [width, setWidth] = useState(0);
  const isNarrow = width > 0 && width < NARROW_WIDTH;
  const [roomId, setRoomId] = useState(params.classroomId ?? api.classrooms[0]?.id ?? '');
  const room = api.classrooms.find((item) => item.id === roomId) ?? api.classrooms[0];
  const roomStudents = api.students.filter((student) => student.classroomId === room?.id);
  const [selectedId, setSelectedId] = useState(params.studentId);
  const selected =
    roomStudents.find((student) => student.id === selectedId) ??
    roomStudents.find((student) => student.status === 'NEEDS_INTERVENTION') ??
    roomStudents[0];

  const online = roomStudents.filter((student) => student.connection === 'ONLINE').length;
  const countOf = (value: string) =>
    roomStudents.filter((student) => student.status === value).length;
  const seats = room ? room.desks.length * 2 : 0;

  if (!room) {
    return (
      <PanelState
        message="No hay aulas configuradas en los datos demo."
        title="Sin aulas"
        visual="monitor"
      />
    );
  }

  const plan = (
    <Card style={[styles.planCard, !isNarrow && styles.fill]}>
      <ScrollView
        contentContainerStyle={styles.planScroll}
        nestedScrollEnabled
        style={!isNarrow && styles.fill}
      >
        <ClassroomPlan
          classroom={room}
          onSelect={setSelectedId}
          selectedStudentId={selected?.id}
          students={roomStudents}
        />
      </ScrollView>
      {/* Leyenda: color + icono + etiqueta; conexión aparte, en monocromo. */}
      <View style={styles.legend}>
        {STATUS_ORDER.map((value) => {
          const meta = statusMeta[value];
          return (
            <Tag
              key={value}
              icon={meta.icon}
              label={`${meta.label} ${countOf(value)}`}
              tone={meta.color}
            />
          );
        })}
        {(['ONLINE', 'OFFLINE', 'UNKNOWN'] as const).map((value) => {
          const meta = connectionMeta[value];
          return <Tag key={value} icon={meta.icon} label={meta.label} />;
        })}
      </View>
    </Card>
  );

  const detail = selected ? (
    <StudentLivePanel
      events={timelineFor(api.timeline, selected.id).slice(0, 4)}
      now={api.now}
      onOpenProfile={() => navigate('students', { studentId: selected.id })}
      onOpenRequest={(request) =>
        navigate('attention', {
          attentionsView: request.status === 'ACTIVE' ? 'active' : 'pending',
          requestId: request.id,
        })
      }
      onSimulate={(value) => api.setStudentActivity(selected.id, value)}
      request={openRequestFor(api.requests, selected.id)}
      seat={seatLabel(selected, api.classrooms)}
      student={selected}
    />
  ) : (
    <Card style={styles.fill}>
      <PanelState
        message="Esta aula no tiene estudiantes asignados."
        title="Aula vacía"
        visual="student"
      />
    </Card>
  );

  const body = (
    <>
      <ScreenHeader
        backLabel={backLabel}
        onBack={onBack}
        right={<DemoTag label="Estados simulados" />}
        subtitle="Supervisión académica dentro de la aplicación"
        title="Aula en vivo"
      />
      <View style={styles.toolbar}>
        <SegmentedTabs
          accessibilityLabel="Aula"
          onChange={(key) => {
            setRoomId(key);
            setSelectedId(undefined);
          }}
          options={api.classrooms.map((item) => ({
            count: api.students.filter((student) => student.classroomId === item.id).length,
            key: item.id,
            label: item.name,
          }))}
          value={room.id}
        />
        <View style={styles.metrics}>
          <Text style={styles.metric}>
            <Text style={styles.metricValue}>{online}</Text> en línea de {roomStudents.length}
          </Text>
          <Text style={styles.metric}>
            <Text style={styles.metricValue}>{seats - roomStudents.length}</Text> asientos libres
          </Text>
          <Text style={styles.metric}>
            <Text style={styles.metricValue}>
              {countOf('WAITING_HELP') + countOf('NEEDS_INTERVENTION')}
            </Text>{' '}
            necesitan apoyo
          </Text>
        </View>
      </View>
      <View style={[styles.row, !isNarrow && styles.fill, isNarrow && styles.stack]}>
        <FadeIn style={[styles.planColumn, isNarrow && styles.full]}>{plan}</FadeIn>
        <FadeIn
          delay={90}
          style={[styles.detailColumn, isNarrow && styles.full, isNarrow && styles.detailNarrow]}
        >
          {detail}
        </FadeIn>
      </View>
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
  stack: { flexDirection: 'column' },
  full: { width: '100%' },
  planColumn: { flex: 1.7, minWidth: 0 },
  detailColumn: { flex: 1, minWidth: 0 },
  detailNarrow: { height: 640 },
  planCard: { gap: spacing.sm, padding: spacing.md },
  planScroll: { paddingBottom: spacing.xs },
  legend: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: spacing.sm,
  },
  toolbar: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginLeft: 'auto' },
  metric: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 13 },
  metricValue: { color: colors.text, fontFamily: fontFamily.bold },
});
