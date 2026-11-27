import { FlaskConical } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { Clay3DIcon } from '@/components/Clay3DIcon';
import { FadeIn } from '@/components/FadeIn';
import { SceneStatTile } from '@/components/SceneStatTile';
import { brand, colors, fontFamily, spacing, status } from '@/theme';

import { BackBar } from '../components/BackBar';
import { Tag } from '../components/Chips';
import { ClassroomPlan } from '../components/ClassroomPlan';
import { PanelState } from '../components/PanelState';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { connectionMeta, STATUS_ORDER, statusMeta } from '../components/statusVisuals';
import { StudentLivePanel } from '../components/StudentLivePanel';
import type { SectionParams, TeacherNavigate } from '../ui/navigation';
import { openRequestFor, seatLabel, timelineFor } from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };
const NARROW_WIDTH = 760;
const STAGGER = 70;

/**
 * Aula en vivo: resúmenes 3D, plano del aula (≈ 63 %) y detalle del alumno seleccionado.
 * Estado académico y conexión son dimensiones separadas; los cambios de estado son simulados.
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

  if (!room) {
    return (
      <PanelState
        message="No hay aulas configuradas en los datos demo."
        title="Sin aulas"
        visual="board"
      />
    );
  }

  const online = roomStudents.filter((student) => student.connection === 'ONLINE').length;
  const countOf = (value: string) =>
    roomStudents.filter((student) => student.status === value).length;
  const waiting = countOf('WAITING_HELP');
  const intervention = countOf('NEEDS_INTERVENTION');
  const seats = room.desks.length * 2;

  const tiles = [
    {
      caption: `${roomStudents.length - online} sin conexión`,
      key: 'online',
      kind: 'monitor' as const,
      label: 'En línea',
      palette: status.learning,
      value: `${online}/${roomStudents.length}`,
    },
    {
      caption: `${waiting} esperan · ${intervention} intervención`,
      key: 'support',
      kind: 'headset' as const,
      label: 'Necesitan apoyo',
      palette: status.waiting,
      value: waiting + intervention,
    },
    {
      caption: `de ${seats} posiciones`,
      key: 'free',
      kind: 'board' as const,
      label: 'Asientos libres',
      palette: BRAND,
      value: seats - roomStudents.length,
    },
  ];

  const plan = (
    <Card style={[styles.planCard, !isNarrow && styles.fill]}>
      <View style={styles.planHeader}>
        <Clay3DIcon kind="board" palette={BRAND} shadow={false} size={40} />
        <View style={styles.planTitleBox}>
          <Text style={styles.planTitle}>Plano · {room.name}</Text>
          <View style={styles.connectionLegend}>
            {(['ONLINE', 'OFFLINE', 'UNKNOWN'] as const).map((value) => {
              const meta = connectionMeta[value];
              return (
                <View key={value} style={styles.connectionItem}>
                  <meta.icon color={colors.textMuted} size={12} strokeWidth={2.4} />
                  <Text style={styles.connectionText}>{meta.label}</Text>
                </View>
              );
            })}
            <View style={styles.connectionItem}>
              <FlaskConical color={colors.textMuted} size={12} strokeWidth={2.4} />
              <Text style={styles.connectionText}>Simulado</Text>
            </View>
          </View>
        </View>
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
      </View>
      <ScrollView nestedScrollEnabled style={!isNarrow && styles.fill}>
        <ClassroomPlan
          classroom={room}
          onSelect={setSelectedId}
          selectedStudentId={selected?.id}
          students={roomStudents}
        />
      </ScrollView>
      {/* Leyenda de los estados presentes: color + icono + etiqueta corta (conexión bajo el título). */}
      <View style={styles.legend}>
        {STATUS_ORDER.filter((value) => countOf(value) > 0).map((value) => {
          const meta = statusMeta[value];
          return (
            <Tag
              key={value}
              icon={meta.icon}
              label={`${meta.short} ${countOf(value)}`}
              tone={meta.color}
            />
          );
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
      <BackBar label={backLabel} onBack={onBack} />
      <View style={[styles.row, isNarrow && styles.wrap]}>
        {tiles.map(({ key, ...tile }, index) => (
          <FadeIn key={key} delay={STAGGER * index} style={[styles.fill, isNarrow && styles.half]}>
            <SceneStatTile {...tile} chevron={false} compact />
          </FadeIn>
        ))}
      </View>
      <View style={[styles.row, !isNarrow && styles.fill, isNarrow && styles.stack]}>
        <FadeIn delay={STAGGER * 3} style={[styles.planColumn, isNarrow && styles.full]}>
          {plan}
        </FadeIn>
        <FadeIn
          delay={STAGGER * 4}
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
  wrap: { flexWrap: 'wrap' },
  half: { flexBasis: '45%' },
  stack: { flexDirection: 'column' },
  full: { width: '100%' },
  planColumn: { flex: 1.75, minWidth: 0 },
  detailColumn: { flex: 1, minWidth: 0 },
  detailNarrow: { height: 660 },
  planCard: { gap: 10, padding: spacing.md },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  planHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  planTitleBox: { flex: 1, gap: 2, minWidth: 0 },
  planTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 16 },
  connectionLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  connectionItem: { alignItems: 'center', flexDirection: 'row', gap: 3 },
  connectionText: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
});
