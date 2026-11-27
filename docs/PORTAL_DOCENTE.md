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

## 3. Módulos (línea 3D del alumno, D-24)

| Módulo | Contenido |
| --- | --- |
| Shell | Sidebar existente con iconos de arcilla para los 6 módulos (`home`, `classroom`, `students`, `attention`, `evaluations`, `statistics`) y contador de pendientes. Pila de origen para «Volver a…». Barra azul «Atención activa» en todas las secciones salvo Inicio y la propia atención. Estados de carga y error. |
| Inicio | Tarjeta destacada azul (saludo, situación, chips de vidrio con pendientes/intervención/disponibilidad simulada, botón 3D al caso o a pendientes). «Tu aula ahora» (cuadrícula 3D de asientos por estado). «Requieren atención» (filas 3D). «Actividad reciente». «Promedio» (distribución 3D de notas). |
| Aula en vivo | 3 `SceneStatTile` (en línea, necesitan apoyo, asientos libres). Plano sobre «suelo» con escena: pizarra 3D, carpetas `Raised3D` de dos asientos con figura de arcilla del color del estado, icono de estado y conexión, asiento libre. Selector de aula 3D. Leyenda de los estados presentes. Panel: portada 3D, nombre, asiento, modalidad, conexión, actividad actual (avance del video), avance/promedio/intentos con escena, actividad reciente, control demo y acciones. |
| Estudiantes | Buscador, modalidad (pestañas 3D) y filtro de estado (píldoras 3D). Filas con figura 3D por estado y promedio. Expediente con portada 3D, datos con escena y pestañas Resumen / Actividad / Notas / Atenciones, distintas por modalidad. |
| Atenciones | Selector de 4 `SceneStatTile`: **Pendientes** (filas con portada de la materia, espera, motivo; detalle con portada, motivo, tarea, evidencias 3D, conversación IA, «Tomar atención» o bloqueo explicado), **Activa** (chat con burbujas del alumno, contexto con escena, «Asesoría por Meet» demo con icono de Meet, «Finalizar» con resultado 3D y resumen), **Programadas** (agenda tipo calendario: hoy y lo próximo primero) e **Historial** (resultado con escena, tiempos, resumen, chat, solo lectura). |
| Evaluaciones | Lógica y contrato de Codex; presentación rehecha. 4 `SceneStatTile` como filtro. Filas con portada de la materia y anillo de nota. Detalle con portada, nota vigente con escena (verde ≥ 11 / roja < 11) y nota original de IA. Evidencia 3D, retroalimentación IA, historial de correcciones. Modal «Corregir calificación» (0–20 + motivo; conserva original, autor y fecha). |
| Estadísticas | Lógica de Codex sustituida por métricas **derivadas** del estado común: 4 `SceneStatTile` (promedio, aprobadas, atenciones resueltas, espera media), distribución 3D de notas, temas con más solicitudes y promedio por materia con portadas. Filtro de modalidad 3D. Unidad y denominador en cada cifra. |

## 4. Archivos

**Claude**, en `apps/mobile/src/features/teacher/`:

- `screens/`: `TeacherPortalScreen`, `TeacherHome`, `LiveClassroom`, `TeacherStudents`, `Attentions`; también `EvaluationsScreen` y `StatisticsScreen` (presentación rehecha sobre la lógica y los contratos de Codex).
- `components/`: `ActionButton` (+ `ActionRow`), `ActiveAttentionBar`, `AttentionParts`, `BackBar`, `Chips`, `ClassroomPlan`, `CountChip`, `DetailBanner`, `Notice`, `PanelState`, `SceneFact`, `SearchField`, `SegmentedTabs`, `StudentAvatar`, `StudentLivePanel`, `StudentProfilePanel`, `StudentRow`, `StudentThumb`, `TeacherHero`, `TimelineList`, `statusVisuals.ts` y `subjectVisuals.ts`.
- `ui/`: `portalContract.ts`, `TeacherPortalData.tsx` (adaptador), `selectors.ts`, `navigation.ts` y `time.ts`.
- `mocks/teacherDemoSeed.ts`.

**Compartidos** (cambios aditivos):

- `components/Clay3DIcon.tsx`: figuras `headset`, `board`, `chart` y `chat`.
- `theme/index.ts`: `status`.
- `features/dashboard/components/Sidebar.tsx`: `badge`.
- `features/dashboard/config/roleNavigation.ts`: ítems `TEACHER` con `clay`.

**Codex sin cambios de lógica:** `data/TeacherPortalSession.tsx`, `data/mockTeacherPortalService.ts` (solo usa la semilla común) y `packages/shared/src/teacherPortal.ts`.

## 5. Componentes reutilizados del alumno

`DashboardShell`, `Sidebar`, `Card`, `FadeIn`, `Raised3D`, `SceneStatTile`, `SoftScene`, `Clay3DIcon`, `ProgressBar`, `ProgressRing`, `CardHeader` (con `clay`), `CourseBanner` (portadas de materia), `GoogleMeetIcon`, `PROVISIONAL_PASSING_GRADE` y los tokens `brand`, `colors`, `categories`, `radius`, `shadows` y `spacing`.

## 6. Pruebas realizadas (2026-11-27)

- `pnpm --filter @academy/mobile typecheck` y `lint`: sin errores ni avisos. Prettier aplicado a los archivos del portal docente.
- Prueba de lógica con Node (servicio de Codex + semilla común): coherencia de la semilla, segunda atención rechazada por el servicio, finalizar libera el cupo.
- Emulador `Tablet_Academy_8_7` (horizontal), con el Metro del usuario (8081) sobre `main`, varias rondas de corrección:
  - Inicio, Aula en vivo, Estudiantes (expediente y Notas), Atenciones (Pendientes, Activa, Programadas, Historial), Evaluaciones y Estadísticas, con el sidebar plegado y desplegado.
  - Flujos completos: **tomar atención → chat → finalizar** (el cupo se libera, el historial y los contadores se actualizan) y **corregir calificación** (el contador de revisión baja, se conserva la nota original y el promedio del grupo se recalcula igual en Inicio y Estadísticas).
- Corregido en esas rondas: título tapado en la tarjeta destacada, chips largos, cuadrícula de asientos aplastada, leyenda que tapaba carpetas, botones truncados en paneles estrechos (`ActionRow`), pestañas truncadas, tarjetas de cuatro con texto desbordado, agenda que empezaba por el pasado, color de la nota desaprobada y promedio del grupo distinto entre Inicio y Estadísticas.
- No verificado: vistas apiladas < 760 dp (el AVD no llega a ese ancho) y tablet física.

## 7. Pendientes y límites

- Confirmar D-26 (botón Meet demo) frente a D-17.
- Al recargar en caliente se reinician el chat demo y la navegación (el estado del servicio se conserva).
- Contrato compartido sin tipo de motivo, sin resultado de atención y sin datos de presentación (hoy en la semilla y en la sesión visual). Las horas de tomar y finalizar son fijas en el servicio demo (14:30 y 14:48 UTC), por eso el reloj demo arranca a las 09:30 de la academia.
- El chat, la disponibilidad, el resultado y el control demo viven solo en la sesión visual; al recargar, el servicio de Codex conserva su estado en memoria, pero el chat no.
- Para diciembre (no implementado): asignación y FIFO, especialidades, transferencias, generación de ejercicios por el docente, métricas definitivas y backend.
