# Portal docente — implementación visual (Claude) e integración con Codex

Fuente: [`EdTech_Portal_Docente_Claude_Codex.md`](EdTech_Portal_Docente_Claude_Codex.md). Estilo: [ESTILO_VISUAL](ESTILO_VISUAL.md) §10. Base de Codex: [TEACHER_PORTAL_DEMO](TEACHER_PORTAL_DEMO.md). Decisiones D-24 a D-26 en [DECISIONS](DECISIONS.md).
Última revisión: 2026-11-27 (UTC). **Todo es demo**: sin API, WebSockets, IA, Meet ni almacenamiento de evidencias.

Cuenta: `teacher.demo@demo.test` / `DemoDocente26!` (con `EXPO_PUBLIC_DEMO_AUTH_ENABLED=true`).

## 1. Ramas y reparto

| Agente | Rama | Alcance |
| --- | --- | --- |
| Codex | `feat/teacher-demo-integration` | Contratos (`packages/shared/src/teacherPortal.ts`), servicio mock y `TeacherPortalSessionProvider`, ruta `/teacher`, Evaluaciones y Estadísticas |
| Claude | `feat/teacher-ui` (incluye la rama de Codex) | Tokens, sidebar, shell docente, Inicio, Aula en vivo, Estudiantes, Atenciones |

Unificado en `main` en local, sin push.

## 2. Arquitectura de datos (D-25)

```text
TeacherPortalSessionProvider (Codex)  ←  mockTeacherPortalService (regla de atención única)
        │  snapshot: students · helpRequests · evaluations  (@academy/shared)
        ▼
TeacherPortalDataProvider / useTeacherPortal()  (Claude, features/teacher/ui)
        │  + presentación: mocks/teacherDemoSeed.ts (aulas, perfiles, detalle de solicitudes,
        │    historial, asesorías) · chat demo, resultado, disponibilidad, control demo
        ▼
Inicio · Aula en vivo · Estudiantes · Atenciones          Evaluaciones · Estadísticas (Codex)
```

- **Una sola fuente de verdad**: alumnos, solicitudes y evaluaciones vienen del store de Codex. Las pantallas de Codex y las de Claude ven las mismas cifras.
- **Estado académico derivado**: solicitud `ACTIVE` → «En atención»; `PENDING` escalada por IA → «Requiere intervención»; `PENDING` del alumno → «Esperando ayuda»; si no, la `activity` del contrato. El control demo del aula solo simula actividad (aprendiendo, practicando, IA, inactivo).
- **Atención única**: `takeRequest` llama a `takeHelpRequest` del servicio, que rechaza una segunda activa (`ActiveAttentionExistsError`). La UI además deshabilita «Tomar atención» y explica el motivo.
- **Semilla común** (`mocks/teacherDemoSeed.ts`): 21 alumnos ficticios en 2 aulas (9 y 6 carpetas), 7 solicitudes (4 pendientes, 3 cerradas), 32 evaluaciones (3 con revisión solicitada, 1 corregida) y 6 asesorías. El promedio de cada alumno es la media de sus evaluaciones; quien no tiene evaluaciones queda sin promedio.

## 3. Módulos

| Módulo | Contenido |
| --- | --- |
| Shell | Sidebar existente con 6 ítems Lucide (`home`, `classroom`, `students`, `attention`, `evaluations`, `statistics`) y contador de pendientes en Atenciones. Pila de origen para «Volver». Barra azul «Atención activa» en todas las secciones salvo dentro de la atención. Estados de carga y error. |
| Inicio | Saludo, fecha y disponibilidad simulada; 4 indicadores (conectados, pendientes, intervención y promedio) que abren su módulo con filtro; acceso a pendientes si no hay atención activa; «Requieren atención» y «Actividad reciente del aula». |
| Aula en vivo | Selector de aula y métricas; plano 2D con carpetas de 2 asientos (columnas según los datos), asiento libre, selección por alumno, leyenda con contadores. Panel: estado, modalidad, asiento, conexión, última actividad, tema, actividad actual (avance del video), avance, promedio, intentos, actividad reciente y control demo. Acciones: expediente y abrir solicitud (nunca inicia una atención). |
| Estudiantes | Buscador (sin tildes), modalidad con contadores y filtro de estado; expediente con Resumen (cursos en reforzamiento; temas, tareas y «No aplica» en acompañamiento; observaciones de ejemplo), Actividad (historial académico), Tareas y notas (evaluaciones del store; «no son calificaciones oficiales del colegio» en acompañamiento) y Atenciones (solicitudes y asesorías del alumno). |
| Atenciones | 4 indicadores-selector: **Pendientes** (lista + detalle con motivo, tarea, intentos, evidencias ficticias y conversación IA; «Tomar atención» o bloqueo explicado), **Atención activa** (chat simulado, contexto, «Asesoría por Meet» como modal demo y «Finalizar» con resultado y resumen opcional), **Programadas** (agenda por día, solo consulta) e **Historial** (solo lectura: espera, duración, resultado, resumen y chat). |

## 4. Archivos

**Nuevos (Claude)**, en `apps/mobile/src/features/teacher/`:

- `screens/`: `TeacherPortalScreen.tsx` (reemplaza el placeholder de Codex y conserva su proveedor y sus claves), `TeacherHome.tsx`, `LiveClassroom.tsx`, `TeacherStudents.tsx` y `Attentions.tsx`.
- `components/`: `ActionButton`, `ActiveAttentionBar`, `AttentionParts` (bloques, chat y modales Meet/Finalizar), `Chips` (`Tag`, `StatusChip`, `ModalityTag`, `ConnectionTag`, `DemoTag`), `ClassroomPlan`, `MetricTile`, `PanelState`, `ScreenHeader`, `SearchField`, `SegmentedTabs`, `StudentAvatar`, `StudentLivePanel`, `StudentProfilePanel`, `StudentRow`, `TimelineList` y `statusVisuals.ts`.
- `ui/`: `portalContract.ts` (modelo de vista), `TeacherPortalData.tsx` (adaptador), `selectors.ts`, `navigation.ts` y `time.ts`.
- `mocks/teacherDemoSeed.ts`: semilla común.

**Modificados (Claude):**

- `theme/index.ts`: tokens `status`, aditivo.
- `features/dashboard/components/Sidebar.tsx`: `badge` opcional; sin cambio para el alumno.
- `features/dashboard/config/roleNavigation.ts`: ítems `TEACHER` y campo `badge`.
- `features/teacher/data/mockTeacherPortalService.ts` (Codex): solo `initialSnapshot` pasa a la semilla común; la lógica no cambia.
- Documentación: `ESTILO_VISUAL.md` §10, `DECISIONS.md`, `PENDIENTES.md`, `HANDOFF.md` y este archivo. La especificación pasó a `docs/`.

**Sin cambios:** pantallas del alumno (ambas modalidades), login, `AuthSession` y Evaluaciones/Estadísticas de Codex.

## 5. Componentes reutilizados

`DashboardShell`, `Sidebar`, `Card`, `FadeIn`, `Raised3D`, `ProgressBar`, `SoftScene` y `Clay3DIcon` (solo en estados vacíos), `CardHeader` (Inicio), `CourseBanner` (miniaturas 3D de cursos en el expediente), `GoogleMeetIcon` (modal demo), tokens `brand`, `colors`, `categories`, `radius`, `shadows` y `spacing`. Mismos patrones de pestañas, buscador y lista + detalle que el alumno (ESTILO_VISUAL §6.1).

## 6. Pruebas realizadas

- `pnpm --filter @academy/shared build`, `pnpm --filter @academy/mobile typecheck` y `lint`: sin errores. Prettier aplicado solo a los archivos de Claude.
- Prueba de lógica con Node (servicio de Codex + semilla común): 21 alumnos con perfil y asiento válido sin duplicados, promedios entre 0 y 20, acompañamiento sin avance curricular, promedio solo si hay evaluaciones, segunda atención rechazada, una sola activa, finalizar libera el cupo y quedan 2 pendientes.
- Emulador `Tablet_Academy_8_7` (horizontal): login docente, Inicio (sidebar plegado y desplegado), Aula en vivo (plano, panel y leyenda) y Atenciones → Pendientes. A raíz de la revisión se corrigieron etiquetas truncadas de los indicadores y del botón del panel del aula.
- **No verificado en pantalla**: tomar atención → chat → finalizar (Expo Go se recargó por el emulador compartido; la lógica sí está probada), Estudiantes, Programadas, Historial, Evaluaciones/Estadísticas con la semilla nueva y vistas apiladas < 760 dp.

## 7. Pendientes y límites

- Confirmar D-26 (botón Meet demo) frente a D-17.
- Contrato compartido sin tipo de motivo, sin resultado de atención y sin datos de presentación (hoy en la semilla y en la sesión visual). Las horas de tomar y finalizar son fijas en el servicio demo (14:30 y 14:48 UTC), por eso el reloj demo arranca a las 09:30 de la academia.
- El chat, la disponibilidad, el resultado y el control demo viven solo en la sesión visual; al recargar, el servicio de Codex conserva su estado en memoria, pero el chat no.
- Para diciembre (no implementado): asignación y FIFO, especialidades, transferencias, generación de ejercicios por el docente, métricas definitivas y backend.
