# Panel de administrador — Fase 1 (estructura visual y datos demo)

Fuente: [`ADMIN_PANEL_ESPECIFICACION.md`](ADMIN_PANEL_ESPECIFICACION.md) (copia de `EdTech_Admin_Panel_Especificacion.md`). Estilo: misma línea 3D del alumno y del docente (D-24), ver [`ESTILO_VISUAL.md`](ESTILO_VISUAL.md) §11. Decisión: D-30.

Ruta `/admin` (rol `ADMIN`, cuenta demo `admin` / `123`). Todo es **solo lectura** y con **datos simulados**: no hay endpoints, ni permisos reales, ni acciones administrativas.

## 1. Navegación

Sidebar propio (`roleNavigation.ADMIN`), con iconos de arcilla y el contador de solicitudes en espera en Atenciones. Patrón del docente (D-27): **listado → detalle independiente → Volver**, con el texto de la pantalla de origen (`adminBackLabel`), y estado de búsqueda, filtros y scroll restaurado (`moduleState`).

```text
Inicio ── Alertas (Ver todas)
Estudiantes ── Expediente: Resumen · Actividad · Notas · Atenciones · Progreso (+ monitoreo en vivo)
Docentes ── Expediente: Resumen · Estudiantes · Atenciones · Evaluaciones · Actividad
Atenciones ── En espera · En atención · Programadas · Historial → detalle de solicitud / asesoría
Evaluaciones ── Todas · Por IA · En revisión · Corregidas → detalle (trazabilidad de la nota)
Estadísticas ── Resumen · Académico · Operación docente · Reforzamiento · Acompañamiento → métricas por materia
Uso de IA y tokens ── Resumen · Distribución · Por estudiante · Por docente · Límites y alertas · Historial → consumo de un estudiante
Perfil (zona inferior, igual que los otros roles)
```

## 2. Módulos

| Módulo                    | Qué muestra                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inicio                    | Tarjeta azul destacada, alertas (vista previa sin scroll + «Ver todas»), seis indicadores navegables, estado de estudiantes (barra 3D por estado, en vivo), equipo docente por presencia y accesos directos. Cabe en el viewport de la tablet.                                                                                                                                                                         |
| Estudiantes               | Un contenedor con buscador (nombre o código), filtros por estado/conexión, modalidad y docente (incluye «Sin docente asignado»), cuadrícula o lista, «Cargar más». Los casos que requieren intervención se resaltan.                                                                                                                                                                                                   |
| Expediente del estudiante | Docente, avance o tareas pendientes según la modalidad, última actividad, **monitoreo en vivo** (solo si está conectado; sello «En vivo · actualizado hh:mm» frente a «Histórico»). En acompañamiento escolar, Progreso muestra tareas y temas, nunca avance curricular.                                                                                                                                               |
| Docentes                  | Presencia (disponible, atendiendo, inactivo, sin conexión), carga, actividad reciente y nº de estudiantes como filtros. Cada tarjeta: estudiantes, requieren atención, en espera y resueltas en el mes (mismo periodo para todos).                                                                                                                                                                                     |
| Expediente del docente    | Indicadores operativos por periodo (atendidas, espera y atención promedio, resueltas/recibidas, evaluaciones revisadas, tiempo de revisión, solicitudes recurrentes) con aviso de que **no son una calificación**.                                                                                                                                                                                                     |
| Atenciones                | Cabecera de dos tarjetas (como el docente), selector segmentado, filtro por docente y origen (alumno / IA), marca «Recurrente». Detalle con seguimiento llegada → inicio → cierre, tarea, evidencias y conversación con la IA.                                                                                                                                                                                         |
| Evaluaciones              | Estados exclusivos (cada evaluación tiene uno y conserva su historial), filtros por texto, modalidad, docente y periodo. Detalle: entrega, resultado de la IA, nota vigente, historial de correcciones con quién corrigió y motivo de revisión.                                                                                                                                                                        |
| Estadísticas              | Periodo + modalidad + docente. Académicas (reutiliza `computeStats` del docente), operativas globales, reforzamiento y acompañamiento **por separado**. Cada indicador abre su detalle (materia, docente, Atenciones…).                                                                                                                                                                                                |
| Uso de IA y tokens        | Tokens (entrada / salida) y dinero separados; costo con tarifa configurada por modelo; presupuesto de referencia con umbrales que solo avisan; distribución por funcionalidad, modelo, modalidad e interacción; consumo por estudiante (sin contenido de conversaciones) y por docente (suma de sus estudiantes, sin duplicar); historial filtrable; conciliación con el proveedor marcada «No disponible en la demo». |

## 3. Datos

- **Contrato**: `features/admin/data/adminContract.ts` (`AdminPortalApi`). Reutiliza los tipos del portal docente y `Evaluation` de `@academy/shared`. Un adaptador HTTP futuro debe entregar el mismo objeto.
- **Semilla**: `features/admin/mocks/adminDemoSeed.ts`. El docente demo y sus 21 estudiantes salen tal cual de `teacherDemoSeed` (las cifras coinciden entre roles). Se generan de forma determinista cuatro docentes ficticios (Carmen Salinas, Jorge Villanueva, Patricia Olivares, Ricardo Mendoza) con 48 estudiantes, 3 estudiantes sin docente asignado, solicitudes, evaluaciones, asesorías y ~4 500 eventos de IA de 58 días.
- **Derivados** (`AdminPortalData.tsx`, `ui/selectors.ts`, `ui/statistics.ts`, `ui/aiUsage.ts`): estado académico, promedios, actividad docente, alertas y costos salen de los datos; nada se escribe a mano por pantalla.
- **Tarifas de IA**: tres modelos genéricos (A rápido, B general, C visión) con precios **ficticios** en USD por millón de tokens. Presupuesto de referencia: US$ 32/mes, umbrales 50/80/100 %.

## 4. Criterios provisionales (no son reglas aprobadas)

| Criterio                             | Valor demo                                                                              | Dónde               |
| ------------------------------------ | --------------------------------------------------------------------------------------- | ------------------- |
| Aprobada                             | nota ≥ 11/20 (igual que el docente)                                                     | `PASSING_GRADE`     |
| Solicitudes recurrentes / acumuladas | 3 o más del mismo estudiante (periodo o 10 días)                                        | `RECURRENT_MIN`     |
| Carga alta de un docente             | 3 o más en espera, o abiertas ≥ 25 % de sus estudiantes                                 | `loadLevel`         |
| Evaluación demorada                  | más de 3 días en revisión                                                               | `STALE_REVIEW_DAYS` |
| Progreso sostenido                   | promedio ≥ 14 con 2+ notas en el periodo                                                | `SUSTAINED_AVERAGE` |
| Incremento inusual de IA             | últimos 3 días ≥ 4× su media de 14 días y > 50 000 tokens                               | `computeAiAlerts`   |
| Periodo anterior de IA               | mismo tramo y duración (ayer a esta hora, 7 días previos, mismo tramo del mes anterior) | `aiRange`           |

## 5. Decisiones pendientes de backend (especificación §13)

1. ¿El administrador podrá tomar atenciones o solo supervisarlas? (hoy: solo supervisa).
2. ¿Podrá reasignar estudiantes entre docentes? (botón «Asignar docente (pendiente)» deshabilitado).
3. ¿Podrá corregir o invalidar calificaciones? (hoy: solo lectura de la trazabilidad).
4. ¿Podrá crear, suspender o desactivar cuentas?
5. ¿Habrá varios niveles de administrador?
6. ¿El límite de IA será por academia, modalidad, estudiante o presupuesto global?
7. ¿Qué ocurre al alcanzar el presupuesto? (hoy: solo aviso; sin bloqueo).
8. ¿Qué proveedor y modelos se usarán por funcionalidad, y con qué tarifas?
9. ¿Qué periodo por defecto en estadísticas? (hoy: «Este mes»).
10. ¿Qué información sensible del estudiante puede ver el administrador y qué acciones se auditan? (hoy: el consumo por estudiante no muestra contenido de conversaciones).

Además: aprobar los criterios de §4, la fórmula de un indicador compuesto de desempeño docente (no existe), la asignación de estudiantes recién inscritos, el registro real de eventos de consumo (tokens del proveedor frente a tokens internos y costo facturado) y la persistencia de alertas.

## 6. Archivos

- Nuevos: `apps/mobile/src/features/admin/` — `data/{adminContract.ts,AdminPortalData.tsx}`, `mocks/adminDemoSeed.ts`, `ui/{navigation,selectors,statistics,aiUsage}.ts`, `components/AdminParts.tsx`, `screens/{AdminPortalScreen,AdminHome,AdminStudents,AdminStudentFile,AdminTeachers,AdminTeacherFile,AdminAttentions,AdminAttentionDetail,AdminEvaluations,AdminStatistics,AdminAiUsage,AiUsageLists}.tsx`.
- Modificados (cambios aditivos): `app/(app)/admin.tsx` (pantalla provisional → panel), `features/dashboard/config/roleNavigation.ts` (`ADMIN`), `components/Clay3DIcon.tsx` (iconos `teacher`, `ai`, `coin`), `features/teacher/ui/moduleState.tsx` (`useResetModuleState` acepta secciones de otros portales; solo tipo).
- Sin tocar: pantallas, datos y contratos del alumno y del docente. `ProvisionalPortalScreen.tsx` queda sin uso.

## 7. Componentes reutilizados

Del docente: `RecordCard`, `ModuleHeader` (`HeaderRow`, `HeroStatusCard`, `SceneCard`…), `SegmentedTabs`, `ViewToggle`, `SearchField`, `LoadMoreFooter` + `usePagedList`, `Chips`, `BackBar`, `DetailBanner`, `Notice`, `SceneFact`, `PanelState`, `ActionButton`/`ActionRow`, `StudentThumb`, `TimelineList`, `BarChart3D`, `StatsParts`, `AttentionParts` (tarea, evidencias, conversación IA, `WaitChip`, `SubjectThumb`), `statusVisuals`, `computeStats`, `moduleState`, `time`. Del alumno: `Card`, `FadeIn`, `Raised3D`, `SoftScene`, `SceneStatTile`, `ProgressBar`, `ProgressRing`, `CardHeader`, `CourseBanner`, `Clay3DIcon`. Nuevos en `AdminParts`: `FilterMenu` (selector 3D con hoja de opciones), `KpiTile`, `TeacherThumb`, `PresenceTag`, `GradeRing`, `ListShell`, `Row3D`, `FreshnessTag`, `Figure`, `Footnote`.

## 7.1 Pruebas (2026-11-29)

- `tsc --noEmit` y `eslint .` de `@academy/mobile` sin errores; Prettier aplicado; `expo export --platform android` correcto.
- Emulador `Tablet_Academy_8_7` (1340×800, densidad 180): login admin; Inicio sin scroll con sidebar contraído y desplegado; Estudiantes (cuadrícula) y expediente (acompañamiento: Progreso sin avance curricular); Docentes y expediente; Atenciones y detalle de solicitud escalada por IA; Evaluaciones y detalle; Estadísticas (Resumen y Reforzamiento); Uso de IA (Resumen, Por estudiante, Por docente, Límites, Historial). Portal docente comprobado intacto después.
- No verificado: tablet física, vistas < 760 dp, lista de Estudiantes/Docentes en modo lista con muchos registros, Distribución de IA y Acompañamiento en pantalla.
