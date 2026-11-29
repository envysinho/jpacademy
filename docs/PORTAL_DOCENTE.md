# Portal docente — implementación visual (Claude) e integración con Codex

Fuente: [`EdTech_Portal_Docente_Claude_Codex.md`](EdTech_Portal_Docente_Claude_Codex.md). Estilo: [ESTILO_VISUAL](ESTILO_VISUAL.md) §10. Base de Codex: [TEACHER_PORTAL_DEMO](TEACHER_PORTAL_DEMO.md). Decisiones D-24 a D-26 en [DECISIONS](DECISIONS.md).
Última revisión: 2026-11-27 (UTC). **Todo es demo**: sin API, WebSockets, IA, Meet ni almacenamiento de evidencias.

Cuenta: `docente` / `123` (con `EXPO_PUBLIC_DEMO_AUTH_ENABLED=true`).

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

> **Revisión 2 (2026-11-27):** Inicio, Estudiantes, Atenciones, Evaluaciones y Estadísticas cambiaron de estructura; ver §8. La tabla describe la entrega anterior.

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

## 8. Revisión 2 — refinamiento UX (2026-11-27)

Fuente: [DOCENTE_UX_REVISION_2](DOCENTE_UX_REVISION_2.md). Estilo: [ESTILO_VISUAL](ESTILO_VISUAL.md) §10.3. Decisiones D-27 y D-28. **Sin cambios** en sidebar, Aula en vivo (`LiveClassroom`, `ClassroomPlan`, `StudentLivePanel`), portal del alumno, contratos (`packages/shared`) ni servicio/sesión de Codex (`features/teacher/data/*`). Ningún asset 3D reemplazado.

### 8.1 Módulos

> Atenciones y Evaluaciones: composición sustituida por la revisión 3 (§9).

| Módulo | Ahora |
| --- | --- |
| Inicio | Sin «Promedio» (sus métricas están en Estadísticas). Fila inferior en dos columnas iguales: **Requieren atención** (mismo orden que la cola; hasta 3 filas completas con nombre, tema, espera y estado; «Mostrando X de N» + «Ver todas» → cola) y **Actividad reciente** (hasta 3 eventos + «Ver actividad» → Historial general en Estudiantes). Sin scroll en ninguna tarjeta. Bienvenida y «Tu aula ahora» se conservan. |
| Estudiantes | Directorio en un único contenedor: buscador, filtros **Todos / Requieren atención / Sin intervención / Sin conexión** (sin Refuerzo/Escolar) y cuadrícula/lista. Tarjetas horizontales (figura 3D por estado, nombre, estado, conexión, tema o actividad reciente, promedio o «Sin notas»). Bloques de 12 con «Cargar más». Perfil en pantalla propia (cabecera + acciones, pestañas Resumen/Actividad/Notas/Atenciones, un solo scroll). Subvista **Historial general de actividad**. |
| Atenciones | Cuatro tarjetas-filtro: **Cola de atención, En atención, Programadas, Historial**. Cola en un contenedor de ancho completo (posición, portada de materia, nombre, tema, estado, origen, espera). **Detalle de solicitud** propio (motivo completo, tarea, evidencias, conversación IA; «Ver expediente» no consume la solicitud; «Tomar atención» o «Volver a atención activa»). **Atención activa**: cabecera con acciones fijas y dos regiones (chat con compositor fijo · contexto en pestañas Contexto/Tarea/Historial IA), cada una con un solo scroll. Programadas por Hoy/Mañana/Próximas/Anteriores con detalle propio (Meet demo deshabilitado y explicado). Historial propio con carga incremental y detalle de solo lectura. |
| Evaluaciones | Cuatro tarjetas-filtro (Todas/Por IA/En revisión/Corregidas, sin solaparse). Contenedor único con buscador por estudiante, materia o tema; entrega más reciente primero; bloques de 12. **Detalle** propio con pestañas Resumen/Evidencias/Retroalimentación/Historial, «Ver expediente» y «Corregir calificación» (0–20, un decimal como máximo, distinta de la vigente y con motivo obligatorio; conserva original IA, autor y fecha). |
| Estadísticas | Modalidad + **periodo** (Hoy, Esta semana, Este mes, Periodo actual; filtran por fecha real de los datos demo). Bloque **Rendimiento académico** (promedio por evaluación, aprobación con denominador, evaluaciones; evolución por día y top 3 de materias) y bloque **Mi desempeño como docente** (cerradas, espera y duración con n; top 3 de temas). Vistas analíticas propias: Rendimiento académico, Promedio por materia, Temas con más solicitudes y Mi desempeño docente (con «Por definir» para métricas de efectividad). Un solo scroll vertical. |

### 8.2 Navegación

Cada detalle es una entrada de la pila del portal (`navigate(section, params)`), así que «Volver» regresa al origen real. Parámetros: `studentId` (perfil), `studentsView: 'activity'`, `requestId` + `attentionsView` (detalle de solicitud o de historial), `appointmentId`, `evaluationId`, `statsView` + `modality` + `period`. Tomar atención usa `navigate(..., { replace: true })`: al volver de la atención activa se llega a la cola, no a una solicitud ya tomada. El estado de cada listado (búsqueda, filtro, vista, bloques cargados, pestaña y scroll) vive en `ui/moduleState.tsx` y se restaura al volver; entrar desde el sidebar lo reinicia.

| Origen | Acción | Destino |
| --- | --- | --- |
| Inicio | Ver todas · fila | Atenciones → Cola · Detalle de solicitud |
| Inicio | Ver actividad | Estudiantes → Historial general |
| Estudiantes / Historial general | Registro | Perfil |
| Perfil | Ver en el aula | Aula en vivo (selecciona al alumno, ya soportado) |
| Cola | Fila → Tomar atención | Detalle → Atención activa |
| Atención activa | Ver expediente | Perfil (la atención sigue activa; barra azul visible) |
| Programadas · Historial | Registro | Detalle de asesoría · Detalle de solo lectura |
| Evaluaciones | Registro → Ver expediente | Detalle → Perfil |
| Estadísticas | Ver detalle · estudiante | Vista analítica · Perfil |

### 8.3 Archivos

- Nuevos: `ui/{moduleState.tsx,usePagedList.ts,statistics.ts}`; `components/{RecordCard,LoadMoreFooter,ViewToggle,ActivityRow,BarChart3D,StatsParts}.tsx`; `screens/{ActivityHistory,ActiveAttention,AttentionDetails,StatisticsViews}.tsx`.
- Rehechos: `screens/{TeacherHome,TeacherStudents,Attentions,EvaluationsScreen,StatisticsScreen}.tsx`.
- Modificados: `screens/TeacherPortalScreen.tsx` (navegación con `replace`, «Volver» con origen, reinicio desde el sidebar), `ui/navigation.ts` (parámetros de detalle, `backLabelFor`), `components/StudentProfilePanel.tsx` (página con un solo scroll), `components/AttentionParts.tsx` (`SubjectThumb`, `WaitChip`, `CaseHead`, `AiConversation`), `components/BackBar.tsx` (texto completo).
- Eliminado: `components/StudentRow.tsx` (sustituido por `RecordCard`).
- Compartido, aditivo: `components/SceneStatTile.tsx` (`variant="filter"`).
- Reutilizados: `Card`, `FadeIn`, `Raised3D`, `SceneStatTile`, `SoftScene`, `Clay3DIcon`, `CourseBanner`, `CardHeader`, `ProgressBar`, `ProgressRing`, `GoogleMeetIcon`, `SegmentedTabs`, `SearchField`, `PanelState`, `Notice`, `SceneFact`, `DetailBanner`, `StudentThumb`, `TimelineList`, `ActionButton`, `CountChip`, `Chips`, `statusVisuals`, `subjectVisuals` y `PROVISIONAL_PASSING_GRADE`.

### 8.4 Pruebas (2026-11-27)

- `pnpm --filter @academy/mobile typecheck`, `lint` y `build` (exportación Android) correctos; Prettier limpio en `features/teacher` y `SceneStatTile`. No hay pruebas automatizadas en el workspace móvil.
- Emulador `Tablet_Academy_8_7`, cuenta `docente`: Inicio (3 + 3 filas, plegado y desplegado), Ver todas → cola → detalle → Tomar atención → Ver expediente (atención sigue activa) → Volver → Finalizar (historial 4, cupo libre, contador 3); Estudiantes (cuadrícula 3/2 columnas, Cargar más hasta «Fin de resultados», perfil y vuelta con bloques y scroll restaurados, lista + «Sin conexión»); Evaluaciones (En revisión → detalle → corrección 10,5 → 12; contadores 2/2; filtro conservado al volver); Estadísticas (vista general, «Hoy» sin datos, vista académica); Programadas → detalle; Ver actividad → Historial general; Aula en vivo sin cambios. Portal del alumno (`estudianteR`): Inicio y Tareas sin cambios.
- No verificado: vistas < 760 dp, teclado abierto sobre el chat, error de carga real (el adaptador demo no falla), listas de cientos de registros y tablet física.

### 8.5 Pendientes y límites

- Las horas de tomar y finalizar siguen fijas en el servicio de Codex (14:30 y 14:48 UTC): la espera y la duración de la atención activa no coinciden con el reloj demo de la cola. Requiere que el servicio reciba la hora (contrato de Codex).
- El tamaño de bloque y el adaptador `fetchDemoPage` son demo; en diciembre, cursor del API detrás de `usePagedList`.
- Definiciones de los filtros de Estudiantes (p. ej. «En atención» cuenta como «Requieren atención»; conexión desconocida cuenta como «Sin conexión»), orden de la cola, fórmulas de promedio, aprobación, espera y duración: provisionales (diciembre).
- «Ver en el aula» ya selecciona al alumno; no se tocó Aula en vivo.
- Métricas de efectividad docente: «Por definir», sin porcentajes.


## 9. Revisión 3 — Atenciones y Evaluaciones (2026-11-27)

Fuente: [DOCENTE_UX_REVISION_3](DOCENTE_UX_REVISION_3.md) (sustituye la composición de §8.1 para estos dos módulos; los requisitos funcionales de la revisión 2 siguen). Estilo: [ESTILO_VISUAL](ESTILO_VISUAL.md) §10.4. Decisión D-29. **Sin cambios** en Inicio, Aula en vivo, Estudiantes, Estadísticas, portal del alumno, sidebar, contratos (`packages/shared`) ni servicio/sesión de Codex (`features/teacher/data/*`). Ningún asset 3D reemplazado.

### 9.1 Módulos

| Módulo | Ahora |
| --- | --- |
| Atenciones (centro operativo) | Cabecera de **dos tarjetas** (~60/40): tarjeta azul de estado (degradado y headset 3D de la tarjeta destacada del Inicio; píldora Disponible / Ocupado · en atención / No disponible; «N estudiantes esperan ayuda» o «Atiendes a …»; acción «Ver solicitudes» o «Continuar atención»; detalle breve) y **Próxima asesoría** (escena verde con el calendario 3D; día y hora, estudiante, tema, Google Meet y «Ver agenda» → Programadas; vacío: «No hay asesorías programadas»). Debajo, **una sola barra segmentada** (estilo Mis cursos): **En espera (n) · En atención (0/1) · Programadas (n) · Mi historial (n)**. Cola: filas compactas de 64 dp (posición 01…, portada de materia, nombre, materia · tema, etiqueta única «Solicitó ayuda» o «Requiere intervención · IA», espera alineada, chevron); identificación discreta «Orden de llegada simulado». Programadas: agrupadas por día («Hoy · 27 nov», «Mañana · 28 nov», «Mar 1 dic»), primero las próximas y luego **Pasadas** con su resultado. Mi historial: solo las del docente autenticado, resultado, día y duración. Con una atención en curso, la pestaña En atención oculta la cabecera y deja todo el alto a la vista de trabajo (chat + contexto). |
| Evaluaciones (centro de revisión) | Cabecera de **dos bloques**: **Seguimiento académico** (escena azul con el gráfico 3D; total de evaluaciones y cifras «Por IA» y «Corregidas», que filtran al tocarlas) y **Requieren revisión** (escena roja con la llama 3D; pendientes, «La nota de IA sigue vigente.» y «Revisar evaluaciones» → filtro En revisión; sin revisiones, sin acción). Contenedor único: buscador, selector **Todas · Por IA · En revisión · Corregidas** con contadores, título del listado («Evaluaciones recientes» o el del filtro) y «Más recientes primero». En ancho ≥ 960 dp buscador y filtros comparten fila; si no, el título va junto al buscador y los filtros debajo. Filas de 64 dp: portada de materia, **tema sin «Evaluación:»**, estudiante · materia · fecha, estado corto con icono (Por IA / En revisión / Corregida) y anillo de nota compacto (40 dp) o «Sin calificar». Sin nota al pie. |

Filtros de Evaluaciones (sin cambios de regla): Por IA = nota vigente de IA sin revisión pendiente (`AI_GRADED`); En revisión = revisión pendiente, conserva la nota vigente (`REVIEW_REQUESTED`); Corregidas = nota del docente sin revisión pendiente (`TEACHER_CORRECTED`). Exclusivos y juntos suman Todas. El contrato de Codex solo tiene esos tres estados.

### 9.2 Comportamiento

- Contenedores **sin estirarse**: con pocos registros miden su contenido y el resto es fondo; con muchos, el `FlatList` es la única superficie de scroll.
- «Cargar más» (bloques de 12) sin pie permanente: el conteo solo aparece mientras quedan registros (`LoadMoreFooter quiet`).
- Buscar o cambiar de filtro reinicia bloque **y** posición (`useScrollMemory(key, resetKey)`); al volver de un detalle se conservan búsqueda, filtro, bloques y posición.
- Tomar una solicitud sustituye el detalle por la atención activa y, si debajo estaba la misma cola, ya no queda un «Volver a la cola» redundante (`TeacherPortalScreen.navigate` con `replace`).
- La barra azul de atención activa no se muestra en los listados de Atenciones (la tarjeta de estado ya la indica); sí en sus detalles y en los demás módulos.
- La disponibilidad se muestra, no se cambia aquí (se cambia desde Inicio); «Ocupado» se deriva de la atención activa. Sin reglas nuevas de transición.

### 9.3 Escenarios de volumen (solo desarrollo)

`EXPO_PUBLIC_TEACHER_DEMO_SCENARIO` (en `mocks/teacherDemoSeed.ts`, requiere reiniciar Metro y `__DEV__`):

| Valor | Datos |
| --- | --- |
| `default` (sin variable) | Semilla normal: 4 en cola (2 intervención), 4 asesorías próximas + 2 pasadas, 3 cerradas, 32 evaluaciones. |
| `empty` | Sin solicitudes pendientes, sin asesorías y sin evaluaciones (estados vacíos). |
| `many` | +120 solicitudes en cola, +120 atenciones cerradas, +120 evaluaciones (temas largos, algunas sin nota, algunas en revisión). |

Pasan por el servicio de Codex como el resto de la semilla (tomar, finalizar y corregir funcionan igual).

### 9.4 Archivos

- Nuevo: `components/ModuleHeader.tsx` (`HeaderRow`, `HeroStatusCard`, `SceneCard`, `CardLabel`, `CardValue`, `CardLink`; radio local 18).
- Rehechos: `screens/Attentions.tsx`, listado de `screens/EvaluationsScreen.tsx` (el detalle y la corrección se conservan; el título del detalle también sin «Evaluación:»).
- Modificados: `screens/AttentionDetails.tsx` (etiqueta única en el detalle de solicitud pendiente), `screens/ActiveAttention.tsx` (estado vacío sin estirarse), `screens/TeacherPortalScreen.tsx` (barra activa y `replace`), `components/statusVisuals.ts` (`queueLabelMeta`; `evaluationStatusMeta` con icono y `short`), `components/SegmentedTabs.tsx` (contador de texto, p. ej. «0/1»), `components/LoadMoreFooter.tsx` (`quiet`), `components/AttentionParts.tsx` (`WaitChip` en una línea), `ui/moduleState.tsx` (`resetKey`), `mocks/teacherDemoSeed.ts` (escenarios).
- Reutilizados: `Clay3DIcon` (headset, calendar, chart, flame, badge), `SoftScene`, `Raised3D`, `LinearGradient` de la tarjeta destacada, `CourseBanner`/`SubjectThumb`, `GoogleMeetIcon`, `RecordCard`, `SegmentedTabs`, `SearchField`, `PanelState`, `Notice`, `Tag`, `WaitChip`, `ProgressRing`, `usePagedList`, `moduleState`, `ActiveAttention`, `AttentionDetails`, `CorrectionModal`.

### 9.5 Pruebas (2026-11-27)

- `pnpm --filter @academy/mobile typecheck`, `lint` y `build` correctos; Prettier limpio en `features/teacher`. No hay pruebas automatizadas en el workspace móvil.
- Emulador `Tablet_Academy_8_7`, cuenta `docente`, sidebar **plegado y desplegado**: cola (4) → detalle → Tomar atención (contadores 3 · 1/1, cabecera «Ocupado», cola con aviso) → Finalizar (Mi historial 3 → 4, cupo 0/1); Programadas (Hoy, Mañana, Mar 1 dic, Pasadas); Mi historial; «Revisar evaluaciones» → En revisión → detalle → corrección 10,5 → 12 (En revisión 3 → 2, Corregidas 1 → 2; filtro conservado al volver); barra de atención activa + sidebar desplegado (peor caso: 3 filas visibles).
- Escenario `many`: 124 en cola con esperas de más de 2 h y temas largos (truncados con «…»), «Cargar más» (12 → 24, numeración continua, sin duplicados), retorno de detalle; Evaluaciones con 152 registros, búsqueda sin tildes («comprobacion»), «Sin calificar», sin resultados + «Quitar filtros». Escenario `empty`: cola, Programadas, Próxima asesoría y Evaluaciones vacías con mensajes específicos.
- Capturas del resultado: `Teacher_Atenciones_Evaluaciones/resultado/` (sin versionar).
- No verificado: vistas < 760 dp, tablet física, teclado sobre el chat, error real de carga.

### 9.6 Pendientes y límites

- Siguen fijas en el servicio de Codex las horas de tomar y finalizar (la espera del contexto de la atención activa no coincide con la de la cola).
- Origen definitivo de las revisiones (estudiante, IA o docente), FIFO/prioridad y asignación: diciembre.
- Los contadores de los filtros de Evaluaciones son del total (no se recalculan con la búsqueda), igual que las cifras de la cabecera.
