# EdTech Academy OS — Especificación del portal docente
**Fase:** prototipo frontend navegable · noviembre 2026  
**Destinatarios:** Claude y GPT/Codex · **Backend real:** diciembre 2026, fuera de alcance actual.

## 1. Objetivo y restricciones
Implementar sobre el repositorio existente un centro de control académico para docentes que supervisan estudiantes de reforzamiento académico (ruta curricular individual) y acompañamiento escolar (tareas externas, búsqueda de temas y sesiones personalizadas). No es un LMS tradicional de clases colectivas ni un editor curricular.

- Inspeccionar arquitectura, rutas, componentes, tokens de diseño, dependencias y convenciones antes de modificar código. Usar Expo/React Native y pnpm si se confirma el stack existente; no migrar tecnologías.
- Mantener identidad visual aprobada del estudiante: sidebar azul, tarjetas redondeadas, iconografía consistente, ilustraciones existentes, fondos sobrios, jerarquía clara. Adaptar al docente, sin copiar innecesariamente el dashboard del estudiante.
- Priorizar tablet horizontal; usar dimensiones flexibles, áreas seguras Android, scroll interno cuando corresponda, sin desbordamiento horizontal. No imponer tamaño fijo ni reducir áreas táctiles para encajar.
- No modificar interfaces aprobadas del estudiante salvo integración de rutas estrictamente necesaria. No desarrollar portal administrador en este encargo.
- Todos los datos, estados en tiempo real, chat, evaluaciones y acciones son simulados. Identificar el entorno demo; no enviar datos ni solicitudes a servicios reales. No implementar endpoints, JWT, PostgreSQL, WebSockets, integración IA, Meet API ni almacenamiento de evidencias real.
- No introducir dependencias sin necesidad; no usar datos de menores reales en fixtures.

## 2. Decisiones aprobadas y pendientes
| Tema | Estado |
|---|---|
| Sidebar de seis módulos (opción B) | Aprobado |
| Agenda independiente | Eliminada; asesorías programadas dentro de Atenciones |
| Docente atiende ambas modalidades | Diseño común |
| Materias | Todas para prototipo; reglas reales en diciembre |
| Atención simultánea | Máximo un estudiante por docente |
| Selección de solicitudes | Representar selección manual demo, sin fijar política definitiva |
| Revisión | Intervenciones solicitadas/escaladas; consulta voluntaria de tareas calificadas por IA |
| Calificación | IA califica; docente puede corregir |
| Monitoreo | Conexión, actividad académica actual, avance, resumen e historial académico |
| Asignación, FIFO/prioridad y especialidades | Pendientes para diciembre |
| Cesión/transferencia de estudiantes | Futuro; no implementar ni ofrecer como acción operativa ahora |
| Generar ejercicios adicionales por docente | No confirmado; fuera de alcance hasta aprobación |
| Métricas, fórmulas y permisos definitivos | Pendientes |

## 3. Sidebar y navegación
Orden definitivo: Inicio, Aula en vivo, Estudiantes, Atenciones, Evaluaciones, Estadísticas. Perfil docente al pie. Atenciones puede mostrar un contador de solicitudes pendientes (mock). Sin Cursos, Agenda ni editor de contenido independiente. Reutilizar componente de sidebar si admite configuración por rol sin cambiar la versión estudiante.

```text
Docente
├── Inicio
├── Aula en vivo → detalle contextual → expediente / atención
├── Estudiantes → expediente individual
├── Atenciones → pendientes / activa / programadas / historial
├── Evaluaciones → detalle / corrección demo
└── Estadísticas
```
Mantener selección activa, navegación de regreso y acceso al caso activo desde cualquier pantalla. No crear pantallas duplicadas para el mismo expediente o atención.

## 4. Inicio — resumen operativo
Diseño propuesto: encabezado con saludo y disponibilidad simulada; cuatro tarjetas compactas (estudiantes conectados, solicitudes pendientes, requieren intervención, promedio del grupo). Debajo, dos columnas: estudiantes que requieren atención y actividad reciente del aula. Las tarjetas deben dirigir al módulo correspondiente con filtro inicial si procede. Añadir acceso visible a atención activa si existe. Priorizar información accionable sobre gráficas decorativas. Mostrar estados de carga/vacío/error y sin atención activa. Los números deben derivarse de los fixtures compartidos, no hardcodearse por pantalla.

## 5. Aula en vivo — supervisión académica
Layout sugerido: métricas y selector de aula arriba; plano de aula a la izquierda (aprox. 60–65%) y detalle del estudiante a la derecha. Cada carpeta contiene dos posiciones individuales con tablet; usar vista superior 2D como base, con profundidad visual discreta si encaja con assets existentes. El número de carpetas es configurable por datos, no fijo. No introducir motor 3D para este prototipo. Representar ocupación, asiento vacío y selección por estudiante, no solo por carpeta.

Estados visuales sugeridos: verde aprendiendo, azul practicando, violeta consultando IA, naranja esperando ayuda, rojo requiere intervención, turquesa en atención, gris inactivo/desconectado. Conexión es una dimensión independiente del estado académico; usar etiqueta/icono además del color. No presentar rojo como indicador de capacidad o valor del alumno.

Panel contextual: nombre ficticio, modalidad, aula/asiento, conexión, última actualización, curso/tema activo, actividad actual (video, recurso, búsqueda, ejercicio, chat IA), avance del video cuando aplique, progreso académico, nota cuando exista, intentos y actividad reciente. Acciones: ver expediente; abrir solicitud existente si corresponde. No iniciar una segunda atención cuando hay una activa. Simular cambios de estado con controles de demo o fixtures; no presentar el estado como telemetría real. No transmitir pantalla, monitorizar navegación externa, cámara o micrófono. Historial limitado a actividad académica dentro de la aplicación.

## 6. Estudiantes — expediente individual
Layout maestro-detalle: buscador y lista de estudiantes a la izquierda, perfil a la derecha. Filtros mínimos por modalidad y estado si aportan valor; evitar duplicidad de controles. Mostrar nombre, modalidad, aula, estado de conexión, promedio, avance y resumen. Proponer secciones internas Resumen, Actividad, Tareas/Notas y Atenciones (pueden ser pestañas si el espacio lo exige).

- Reforzamiento: avance por curso/unidad/lección, notas, tareas, intentos, fortalezas y dificultades observadas.
- Acompañamiento escolar: temas consultados, tareas escolares resueltas/pendientes, sesiones personalizadas, búsquedas, notas de prácticas cuando existan; no inventar porcentaje curricular ni nota oficial del colegio.
- Historial académico: búsquedas internas, videos consultados, recursos, tareas, consultas IA relevantes, evaluaciones y atenciones; fecha y tipo de evento. Evidencias ficticias y acceso contextual, no vigilancia indiscriminada.
- Mostrar ausencia de datos como «Sin evaluaciones» o «No aplica», nunca como cero automáticamente. Observaciones y dificultades deben basarse en datos de ejemplo identificados, no diagnósticos.
- Reutilizar detalle de evaluación y atención con navegación contextual. Sin transferencia ni edición de matrícula ahora.

## 7. Atenciones — centro operativo
Sin agenda independiente. Cuatro vistas internas: Pendientes, Atención activa, Asesorías programadas, Historial. Pueden implementarse como selector superior o tarjetas interactivas, evitando dos controles para el mismo filtro.

### 7.1 Pendientes
Lista maestro-detalle, tiempo de espera simulado, nombre, modalidad, materia, tema, motivo (solicitud explícita o escalamiento IA), estado. El orden de muestra no implica FIFO ni prioridad definitiva. Al seleccionar, mostrar tarea, fotos ficticias, intentos, contexto y conversación IA previa. CTA «Tomar atención». Si ya existe atención activa, deshabilitar CTA con explicación y acceso al caso activo. Seleccionar/consultar otros casos no equivale a atenderlos.

### 7.2 Atención activa
Chat estudiante-docente simulado, contexto de la tarea, archivos de ejemplo, historial IA, intentos y resumen. Mostrar estado activo persistente durante navegación. Acciones: enviar mensaje local de demo, visualizar evidencia, finalizar atención con resumen opcional, abrir simulación de asesoría por Meet. No crear enlace real ni fingir envío externo; mostrar estado claramente demo. Al finalizar, trasladar al historial y liberar cupo. No permitir dos atenciones activas incluso desde rutas distintas. No implementar transferencia, selección automática ni política de reasignación.

### 7.3 Asesorías programadas
Lista de asesorías acordadas con fecha/hora, alumno, modalidad, tema y estado (programada, realizada, cancelada). Vista de agenda compacta opcional dentro del módulo, no calendario curricular. Las solicitudes inmediatas siguen en Pendientes, no se convierten en eventos automáticamente. La programación real, conflictos horarios y enlaces se definen en diciembre. Prototipo de consulta, sin notificaciones reales.

### 7.4 Historial
Casos cerrados con estudiante, tema, motivo, tiempo de espera y atención (si hay datos), resultado y resumen. Acceso de solo lectura al detalle. No reabrir automáticamente un caso finalizado.

## 8. Evaluaciones — supervisión de calificación IA
Tarjetas superiores sugeridas: Evaluadas por IA, Requieren revisión, Corregidas por docente. Usar como filtros del listado si se implementan, sin barra redundante. Listado con estudiante, modalidad, tarea, curso/tema, fecha, nota y origen de evaluación. La revisión obligatoria corresponde a casos que requieren intervención; el resto es consultable voluntariamente.

Detalle: enunciado, evidencias de entrega, procedimiento, retroalimentación IA, nota original, intentos y contexto. Acción «Corregir calificación» abre formulario demo con nota nueva y motivo. Usar escala vigente del prototipo (0–20 si corresponde), validar rango y conservar nota original y corrección en historial local con autor y fecha ficticios/de sesión. No confundir nota de práctica de apoyo escolar con calificación oficial del colegio. No alterar el progreso curricular real ni desbloquear lecciones en esta fase; efecto simulado si se necesita demostrar la interacción. Los estados de evaluación y atención son distintos, aunque puedan enlazarse.

## 9. Estadísticas — información académica y operativa
Diseño sobrio, no repetir Inicio: indicadores agregados, evolución por periodo, dificultades por tema y métricas de atención. Propuesta: promedio del grupo, tareas aprobadas, atenciones resueltas; gráfica de evolución, barras de temas con más solicitudes; tiempos de espera/atención y solicitudes abiertas. Filtro de periodo y modalidad si aporta valor. Cada indicador debe indicar unidad, alcance y denominador cuando aplique. No mezclar porcentajes curriculares con sesiones de apoyo escolar sin metodología aprobada. No establecer ranking de docentes ni fórmulas definitivas. Usar gráficos/componentes existentes y estados sin datos; cifras simuladas coherentes.

## 10. Contratos mínimos y autenticación demo (GPT/Codex)
Reutilizar el contrato de sesión ya acordado para las cuentas `student.refuerzo`, `student.escolar`, `teacher.demo`, `admin.demo`. No crear credenciales nuevas si ya existen. El login único enruta por rol; modalidad pertenece a matrícula, no a contraseña. La cuenta docente debe acceder únicamente a rutas docentes en la demo. Las restricciones cliente no constituyen seguridad real. Desactivar mock auth en producción; no guardar contraseñas en sesión ni persistir secretos.

Contratos orientativos, adaptar a convenciones actuales sin duplicar tipos:
```ts
type Modality = 'REINFORCEMENT' | 'SCHOOL_SUPPORT';
type Connection = 'ONLINE' | 'OFFLINE' | 'UNKNOWN';
type Activity = 'LEARNING' | 'PRACTICING' | 'AI_ASSISTANCE' | 'IDLE' | 'UNKNOWN';
type RequestStatus = 'PENDING' | 'ACTIVE' | 'RESOLVED';
interface StudentSummary {
  id: string; name: string; modality: Modality;
  classroomId: string; seatId?: string; connection: Connection;
  activity: Activity; topic?: string; lastActivityAt?: string;
  average?: number; curricularProgress?: number;
}
interface HelpRequest {
  id: string; studentId: string; topic: string;
  reason: string; createdAt: string; status: RequestStatus;
  teacherId?: string; startedAt?: string; resolvedAt?: string;
}
interface Evaluation {
  id: string; studentId: string; taskId: string;
  aiGrade?: number; effectiveGrade?: number;
  status: 'AI_GRADED' | 'REVIEW_REQUESTED' | 'TEACHER_CORRECTED';
  corrections: { grade: number; reason: string; teacherId: string; at: string }[];
}
```
Crear o adaptar interfaces de lectura/escritura locales y un proveedor mock compartido. Modelar agenda y eventos académicos con IDs y fechas ISO. Derivar contadores y métricas del estado común; separar datos de presentación y reglas. La restricción de atención única debe aplicarse en el servicio/store demo, no solo deshabilitando el botón. Evitar simular reglas de negocio no aprobadas como si fueran definitivas. No se exige una biblioteca de estado nueva.

## 11. Reparto de trabajo paralelo (Claude y GPT/Codex)
**Antes de trabajar simultáneamente:** una única revisión corta del repositorio y acuerdo de rutas, contratos, propiedad de archivos y componentes reutilizables. Si ya hay contratos del MD de fase visual, extenderlos sin romperlos. El usuario conserva aprobación de cambios. No ejecutar dos agentes sobre el mismo working tree con archivos compartidos.

| Agente | Responsabilidad | Entregables |
|---|---|---|
| Claude | Diseño visual principal: shell/sidebar docente, Inicio, Aula en vivo, Estudiantes, Atenciones | Pantallas y componentes específicos, estados visuales, coherencia con estudiante |
| GPT/Codex | Base frontend simulada: rutas, sesión demo, contratos, fixtures, store/servicio local, restricción de atención única, tests | Contratos compartidos, mocks, guards demo, pruebas |
| GPT/Codex (segunda tarea visual en paralelo) | Evaluaciones y Estadísticas siguiendo tokens y componentes aprobados, sin redefinir el sistema visual | Dos módulos completos, revisión/corrección local, gráficas y estados vacíos |

Claude es responsable del diseño compartido; Codex no modifica tokens/sidebar sin coordinación. Codex es responsable de contratos y datos demo; Claude consume esos contratos y no crea un store rival. Si una pantalla depende de un contrato aún no publicado, acordar primero la interfaz mínima; no bloquearse por backend real.

### Estrategia Git sugerida
1. Crear base común desde rama estable; commit de contratos/rutas y acuerdo de propiedad antes de dividir.
2. Crear ramas o worktrees independientes `feat/teacher-ui` y `feat/teacher-demo-integration` (nombres sugeridos); no compartir archivos en edición simultánea. Rutas centrales y contratos tienen un único responsable, Codex; shell visual tiene un único responsable, Claude.
3. Claude trabaja en sus cuatro módulos y shell; Codex en mocks, pruebas y sus dos módulos. Comunicar cambios de contratos mediante commits pequeños; integrar actualizaciones de base de forma controlada.
4. Integrar primero contratos y navegación, después módulos visuales; resolver conflictos conscientemente, sin sobrescribir trabajo ajeno. Ejecutar lint/typecheck/tests y revisar tablet. No hacer reset, force push ni borrar archivos ajenos.
5. Entregar lista de archivos, cambios, pruebas ejecutadas, limitaciones y pendientes. No afirmar pruebas no realizadas.

## 12. Criterios de aceptación
- [ ] Login demo docente abre portal con exactamente seis opciones y perfil.
- [ ] Sidebar de estudiante y pantallas existentes permanecen intactas.
- [ ] Inicio usa métricas coherentes y enlaces al módulo correcto.
- [ ] Aula muestra dos posiciones por carpeta, conexión y actividad separadas; seleccionar alumno cambia detalle.
- [ ] Expediente muestra información diferenciada para ambas modalidades, con búsqueda e historial académico.
- [ ] Atenciones contiene pendientes, activa, programadas e historial; no hay Agenda independiente.
- [ ] Tomar un caso bloquea una segunda atención desde cualquier entrada; finalizar libera cupo y actualiza historial/contadores.
- [ ] Chat, archivos y Meet son claramente simulados; ninguna llamada externa.
- [ ] Evaluaciones permite consultar tareas IA y corregir nota localmente conservando original y motivo.
- [ ] Estadísticas presentan datos coherentes y no confunden modalidades; estados vacíos funcionales.
- [ ] No se implementan cesión, FIFO definitivo, especialidades, generación docente de ejercicios ni backend real.
- [ ] Layout horizontal tablet sin clipping; scroll interno razonable, controles táctiles accesibles, estados distinguibles sin depender solo del color.
- [ ] Typecheck/lint/tests disponibles ejecutados; validación visual en emulador o dispositivo si está disponible, con limitaciones documentadas.

## 13. Pendientes para diciembre y decisiones de producto
Asignación de alumnos, FIFO/prioridades, disponibilidad y materias por docente, transferencias, permisos reales, persistencia, autorización backend, eventos en tiempo real, integración IA/Meet, trazabilidad definitiva, retención/privacidad de datos académicos, cálculos de indicadores, tratamiento de notas y desbloqueo curricular. Confirmar si el docente podrá generar y asignar ejercicios adicionales. No resolver estos temas unilateralmente en el prototipo.

## 14. Prompts de ejecución
### Para Claude
Lee este MD y los documentos previos de estudiante y fase visual. Inspecciona el repositorio y preserva identidad visual. Implementa shell/sidebar docente, Inicio, Aula en vivo, Estudiantes y Atenciones siguiendo las especificaciones. Consume contratos y datos mock acordados con Codex. No edites sus módulos Evaluaciones/Estadísticas, contratos centrales ni backend. Usa rama/worktree independiente. Documenta cambios y valida visualmente en tablet.

### Para GPT/Codex
Lee este MD y los documentos previos. Inspecciona el repositorio, coordina contratos/rutas con Claude y conserva autenticación demo existente. Implementa mocks, estado compartido, navegación, restricción de una atención activa y pruebas. Para descargar trabajo visual de Claude, implementa también Evaluaciones y Estadísticas usando el sistema visual existente. No modifiques shell ni los cuatro módulos asignados a Claude. No desarrolles backend ni integración externa. Trabaja en rama/worktree independiente y documenta cambios y validaciones.

## 15. Nota de alcance
Los layouts, nombres internos de tipos, colores y división de archivos son propuestas de implementación; las seis opciones de navegación y las reglas explícitamente aprobadas son requisitos. No se ha inspeccionado el repositorio al redactar este documento; adaptar rutas y componentes a su estructura real. Las pantallas y datos deben validarse con el usuario antes de considerar el diseño definitivo.
