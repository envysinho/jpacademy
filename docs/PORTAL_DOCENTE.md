# Portal docente — coordinación Claude ↔ Codex e implementación visual

Fuente: [`EdTech_Portal_Docente_Claude_Codex.md`](../EdTech_Portal_Docente_Claude_Codex.md) (en la raíz).
Estilo: [ESTILO_VISUAL.md](ESTILO_VISUAL.md) §10 «Portal docente».
Última revisión: 2026-11-27 (UTC).

## 1. Ramas

| Agente | Rama / worktree                                               |
| ------ | ------------------------------------------------------------- |
| Claude | `feat/teacher-ui` en `../jpacademy-teacher-ui`                |
| Codex  | `feat/teacher-demo-integration` (worktree propio)             |

Base común: `main` (`fec6b67`). Al final se unifica en `main` en local, **sin push**.

## 2. Propiedad de archivos (`apps/mobile/src`)

| Responsable | Archivos |
| ----------- | -------- |
| **Claude** | `theme/index.ts` (tokens `status`), `features/dashboard/components/Sidebar.tsx` (contador opcional, aditivo), `features/dashboard/config/roleNavigation.ts` (ítems `TEACHER`), `features/teacher/screens/{TeacherPortalScreen,TeacherHome,LiveClassroom,TeacherStudents,Attentions}.tsx`, `features/teacher/components/**`, `features/teacher/ui/**`, `docs/ESTILO_VISUAL.md`, este archivo |
| **Codex** | `features/teacher/contracts.ts`, `features/teacher/mocks/**`, `features/teacher/data/**` (store, selectores, regla de atención única), `features/teacher/screens/{TeacherEvaluations,TeacherStatistics}.tsx`, tests, `features/auth/**` |
| Compartido (cambio mínimo) | `app/(app)/teacher.tsx`: Claude lo cambia en una línea para montar `TeacherPortalScreen`; al integrar, Codex puede envolverlo con su proveedor. |

## 3. Contrato que consume la UI (propuesta para Codex)

La UI de Claude **solo** importa desde `features/teacher/ui/portalContract.ts` (tipos) y
`features/teacher/ui/TeacherPortalData.tsx` (hook `useTeacherPortal()`).

Mientras Codex no publique su store, `TeacherPortalData.tsx` contiene un **stub temporal**
(fixtures y acciones en memoria) para poder diseñar y validar en el emulador. **No es un
store rival**: al integrar, su cuerpo se reemplaza por una delegación al store de Codex y se
borra el stub. Los tipos de `portalContract.ts` pasan a reexportarse desde `../contracts`.

Forma que necesita la UI (ver el archivo para el detalle):

```ts
useTeacherPortal(): {
  loadState: 'loading' | 'ready' | 'error';
  now: string;                       // ISO; reloj demo
  teacher: { id; displayName; available: boolean };
  classrooms: Classroom[];           // desks[] con dos seatIds; columnas por datos
  students: StudentRecord[];         // StudentSummary + expediente por modalidad
  timeline: TimelineEvent[];         // historial académico (solo dentro de la app)
  requests: HelpRequest[];           // PENDING | ACTIVE | RESOLVED
  appointments: Appointment[];       // SCHEDULED | DONE | CANCELLED
  messages: Record<string, ChatLine[]>; // chat docente–estudiante por solicitud
  activeRequest?: HelpRequest;       // derivado: como máximo uno
  takeRequest(id): { ok: true } | { ok: false; reason: 'ACTIVE_EXISTS' | 'NOT_PENDING' };
  finishActive(input: { outcome: 'RESOLVED' | 'FOLLOW_UP'; summary?: string }): void;
  sendMessage(requestId, text): void;
  setStudentStatus(studentId, status): void;   // controles demo del aula
  setAvailable(value: boolean): void;
  reload(): void;
}
```

- `AcademicStatus` amplía `Activity` del MD: `LEARNING | PRACTICING | AI_ASSISTANCE |
  WAITING_HELP | NEEDS_INTERVENTION | IN_ATTENTION | IDLE`. `Connection` es independiente.
- Ausencia de datos = `undefined` (la UI muestra «Sin evaluaciones» / «No aplica»), nunca `0`.
- La regla de **una sola atención activa** vive en `takeRequest` (store), no en la UI.
- Tomar un caso pasa al alumno a `IN_ATTENTION`; finalizar lo devuelve a `PRACTICING`,
  pasa la solicitud a `RESOLVED` con `resolvedAt` y libera el cupo.

Codex puede renombrar internamente; lo único que pide la UI es esta forma.

## 4. Estado de la implementación

Ver §5 (se completa al cerrar la tarea).
