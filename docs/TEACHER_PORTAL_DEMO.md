# Portal docente: integración demo

Estado: prototipo local, sin red ni persistencia. El módulo vive en `apps/mobile/src/features/teacher`.

## Contratos y propiedad

- `packages/shared/src/teacherPortal.ts` es la única fuente de contratos portables: alumnado, solicitudes, evaluaciones y el puerto `TeacherPortalService`.
- `features/teacher/data/mockTeacherPortalService.ts` es el adaptador local reemplazable. No realiza solicitudes HTTP ni almacena datos.
- `TeacherPortalSessionProvider` mantiene el snapshot de la sesión visual. Las pantallas de Claude deben consumir `useTeacherPortalSession()`; no crear otro store.
- El shell/sidebar sigue siendo el componente existente. Las claves de navegación docente son `home`, `classroom`, `students`, `attention`, `evaluations` y `statistics`.

## Reglas demostradas

- `takeHelpRequest` comprueba en el servicio (no solo en la UI) que no exista otra solicitud `ACTIVE`; en ese caso arroja `ActiveAttentionExistsError` y no cambia el snapshot.
- `resolveActiveAttention` lleva la solicitud a `RESOLVED` y libera el cupo.
- `correctEvaluation` valida escala 0–20 y motivo, conserva `aiGrade` y añade una entrada de corrección con docente y fecha de sesión simulada.
- Evaluaciones y Estadísticas derivan sus contadores del mismo snapshot. Las métricas y fechas son demostrativas, no reglas de producto.

## Rutas y credenciales

La ruta docente es `/teacher`, protegida por `PortalGuard` para el rol `TEACHER`. Se conserva la credencial de desarrollo ya documentada: `teacher.demo@demo.test` / `DemoDocente26!`, habilitada solo con `EXPO_PUBLIC_DEMO_AUTH_ENABLED=true` y `__DEV__`. No se guardan contraseñas en la sesión.

## Integración pendiente de Claude

Claude sustituye los placeholders `home`, `classroom`, `students` y `attention` dentro de `TeacherPortalScreen`, conservando el proveedor y sus claves. No hay backend, enlaces externos ni políticas de asignación/FIFO en esta fase.

## Validaciones ejecutadas

- `pnpm --filter @academy/shared build`
- `pnpm --filter @academy/mobile typecheck`
- `pnpm --filter @academy/mobile lint`
- `pnpm --filter @academy/mobile build` (exportación Android de Expo)
- Prueba de integración local del servicio: segunda atención rechazada, cierre que libera cupo y corrección que mantiene la nota IA e historial.

No se hizo revisión visual en emulador/dispositivo en este entorno.
