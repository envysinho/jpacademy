> Copia de `Teacher_Atenciones_Evaluaciones/README.md` (paquete `EdTech_Atenciones_Evaluaciones_Refinamiento.zip`, raíz del repo, sin versionar). Las cuatro capturas de `referencias/` no se copian; las del resultado están en `Teacher_Atenciones_Evaluaciones/resultado/` (sin versionar). Implementación: [PORTAL_DOCENTE](PORTAL_DOCENTE.md) §9; estilo: [ESTILO_VISUAL](ESTILO_VISUAL.md) §10.4.

# EdTech Academy OS — Refinamiento focalizado de Atenciones y Evaluaciones

**Destinatario:** Claude Code. **Fase:** frontend navegable con datos simulados. **Alcance:** exclusivamente los dos módulos del portal docente indicados. Este documento sustituye las instrucciones de composición visual anteriores para estos módulos; conserva los requisitos funcionales compatibles del refinamiento previo.

## 1. Objetivo y diagnóstico

Las últimas capturas muestran que ambos módulos ya utilizan un listado ancho, pero siguen pareciendo la misma pantalla: cuatro tarjetas superiores de igual jerarquía, filas demasiado altas y un contenedor con mucho espacio vacío o contenido recortado. La estética no resulta natural ni la función principal se entiende de inmediato. Atenciones debe ser una bandeja de trabajo inmediata; Evaluaciones debe ser un centro de revisión académica. No limitarse a cambiar etiquetas o colores: reorganizar la jerarquía, densidad y navegación de ambas pantallas.

Referencias del estado actual (no son diseños objetivo): cuatro capturas en `Teacher_Atenciones_Evaluaciones/referencias/` (sin versionar).


## 2. Restricciones visuales obligatorias

- Preservar los modelos, ilustraciones e iconos 3D originales, incluido el headset, calendario, check, gráficos y símbolos por asignatura. Reutilizar los archivos y componentes existentes; no generar assets sustitutivos, emojis ni iconos planos en su lugar.
- Mantener paleta, degradados, sombras, tipografía, logotipo y carácter visual de la academia. No convertir el portal en una plantilla SaaS genérica.
- Refinar radios de borde localmente si son excesivos; mantener coherencia con los tokens existentes. No cambiar el tema global. Tarjetas individuales rectangulares horizontales, no cuadradas ni verticales.
- Mantener sidebar expandida/contraída y sus destinos. No modificar Inicio, Aula en vivo, Estudiantes, Estadísticas ni portal estudiante salvo integración de rutas estrictamente necesaria y coordinada.
- Diseñar para tablet horizontal en ambos estados de sidebar. Considerar safe areas y barras de Android. Evitar controles recortados, texto superpuesto y áreas táctiles demasiado pequeñas.
- No imponer alturas fijas que produzcan grandes espacios vacíos ni forzar el contenido a llenar toda una card. No introducir scroll dentro de tarjetas o scrolls verticales anidados. Una superficie principal de desplazamiento para cada listado o detalle; sidebar estable. En listados, usar virtualización compatible con la arquitectura existente.

## 3. Atenciones — centro operativo

### 3.1. Cabecera de dos tarjetas

Abandonar las cuatro tarjetas métricas iguales. Crear una tarjeta dominante de estado operativo y otra secundaria de próxima asesoría. Proporción inicial sugerida 60/40, adaptable; no es una medida rígida. Reutilizar el tratamiento visual azul de la bienvenida existente y su asset 3D de asistencia, sin duplicar una bienvenida completa. Mantener ambas tarjetas compactas para dar prioridad al listado.

Tarjeta dominante: estado Disponible / Ocupado / No disponible, número de solicitudes pendientes, nombre del estudiante atendido si corresponde, acción Ver solicitudes o Continuar atención. Respetar la gestión de disponibilidad existente; no introducir reglas nuevas de transición. Tarjeta secundaria: próxima asesoría realmente programada en los mocks, estudiante, tema, fecha/hora y Google Meet como modalidad cuando corresponda; acción Ver agenda que abre Programadas. Si no hay asesorías, mostrar estado vacío breve, no inventar una reunión.

### 3.2. Navegación segmentada

Debajo de la cabecera, una sola barra segmentada con el estilo de Cursos: En espera (contador), En atención (0/1), Programadas (contador), Mi historial (contador). El activo conserva el degradado azul y contraste de texto. No repetir una segunda barra de filtros ni conservar las cuatro métricas anteriores. En espera por defecto, salvo que una ruta explícita o la sesión activa indique otro destino.

```text
┌───────────────────────────────────┬──────────────────────┐
│ Disponible para atender           │ Próxima asesoría     │
│ 2 estudiantes esperan ayuda [3D] │ 10:30 · Lucía  [3D] │
│ Ver solicitudes                   │ Ver agenda           │
└───────────────────────────────────┴──────────────────────┘
[ En espera 2 | En atención 0 | Programadas 4 | Mi historial 5 ]
┌──────────────────────────────────────────────────────────┐
│ Cola de atención                                         │
│ 01 [3D] Mateo Ramírez · Matemática           12 min  >   │
│         Ecuaciones de primer grado · Solicitó ayuda      │
│ 02 [3D] Emilia Castro · Inglés                3 min  >   │
│         Past simple · Solicitó ayuda                     │
└──────────────────────────────────────────────────────────┘
```

El esquema es estructural; no sustituye la estética real ni obliga a las dimensiones dibujadas.

### 3.3. Cola de solicitudes

Un solo listado general, sin panel de detalle permanente. Fila compacta horizontal con posición, asset original por materia, estudiante, materia/tema, motivo de asistencia, tiempo de espera y chevron. Evitar duplicar «Espera ayuda» y «Solicitud del alumno»: usar una etiqueta clara «Solicitó ayuda». Para escalamiento usar «Requiere intervención · IA» o equivalente con el color de intervención existente. Mantener estado y origen como campos distintos en los datos aunque se presenten juntos. No inferir urgencia de una nota baja. La posición refleja el orden simulado, no una prioridad clínica ni un algoritmo real. Retirar el encabezado técnico largo de demo; conservar una identificación discreta del entorno simulado si corresponde.

La fila abre un detalle independiente con flecha Volver (o modal compacto si cabe sin scroll; preferir pantalla para contenido extenso). Mostrar motivo completo, contexto, tiempo de espera, modalidad, ubicación, expediente y Tomar atención. Una acción rápida en la primera fila puede ser útil si no duplica controles ni elude el detalle necesario; no imponer que solo la primera pueda seleccionarse hasta definir reglas de asignación.

### 3.4. Atención activa

Una atención simultánea por docente. Tomar una solicitud simulada actualiza cola, contador y estado de forma consistente. Mientras exista una atención activa, bloquear tomar otra y explicar el motivo; permitir consultar expedientes sin cerrar la sesión. Continuar atención lleva siempre a la misma sesión. Reutilizar la vista de trabajo actual si existe: tarea original, evidencias, intentos e historial IA junto a conversación docente. Dos columnas solo si resultan funcionales en esta pantalla de trabajo; no trasladar el doble panel al listado principal. Chat con su desplazamiento funcional propio si es imprescindible, sin anidarlo en un listado desplazable. Acciones de expediente, Meet simulado y finalizar. Finalizar registra el caso en el historial del docente autenticado y libera el cupo; no eliminar evidencias. No enviar mensajes ni crear enlaces reales.

### 3.5. Programadas e historial

Programadas: filas horizontales agrupadas por fecha, hora, estudiante, tema y modalidad de reunión. Abrir detalle con retorno; distinguir próximas y pasadas cuando corresponda. No añadir calendario independiente a sidebar. Historial: exclusivamente atenciones del docente autenticado, fecha, tema, estudiante, duración y resultado cuando existan; detalle con contexto y evidencias de solo lectura. Usar búsqueda o carga incremental si el volumen lo requiere. Estados vacíos específicos, sin contadores ficticios contradictorios.

## 4. Evaluaciones — centro de revisión académica

### 4.1. Cabecera diferenciada

Sustituir las cuatro tarjetas iguales por dos bloques horizontales compactos. Izquierda: Seguimiento académico, total de evaluaciones, cifras Por IA y Corregidas. Derecha: Requieren revisión, cantidad pendiente, descripción clara y acción Revisar evaluaciones. Reutilizar assets 3D y colores existentes; el estado de revisión debe ser distinguible mediante texto además del color. La acción selecciona el filtro En revisión; no crear otra bandeja duplicada.

```text
┌───────────────────────────────────┬──────────────────────┐
│ Seguimiento académico      [3D]  │ Requieren revisión  │
│ 32 evaluaciones                   │ 2              [3D] │
│ 28 Por IA     2 Corregidas        │ Revisar evaluaciones │
└───────────────────────────────────┴──────────────────────┘
┌──────────────────────────────────────────────────────────┐
│ Buscar estudiante, materia o tema...                     │
│ [ Todas | Por IA | En revisión | Corregidas ]           │
│ Evaluaciones recientes                    Más recientes  │
│ [3D] Comprensión lectora inferencial      Por IA  18 >  │
│      Valentina Cruz · Comunicación · 26 nov              │
│ [3D] Ecosistemas                          Por IA  17 >  │
│      Sofía Quispe · Ciencia · 26 nov                      │
│                  Cargar más                              │
└──────────────────────────────────────────────────────────┘
```

Cifras del ejemplo tomadas de las capturas, no codificarlas como constantes de UI. Derivar todos los contadores y filtros del mismo conjunto de mocks.

### 4.2. Listado y filtros

Un único contenedor general. Buscador por estudiante, materia o tema y selector segmentado (Todas, Por IA, En revisión, Corregidas). Conservar orden más reciente primero. Todas por defecto; Revisar evaluaciones abre En revisión. Mantener los filtros exclusivos según el comportamiento actual: Por IA = nota vigente de IA sin revisión pendiente; En revisión = revisión pendiente, conserva nota vigente mientras no se corrija; Corregidas = nota modificada por docente sin revisión pendiente. Todas incluye las tres categorías. No confundir procedencia de la nota con estado de revisión en el modelo. Si el repositorio maneja otros estados, conservarlos y documentar la correspondencia, sin inventar reglas nuevas. Solo estudiantes autorizados/asignados según los mocks actuales. Eliminar el texto técnico explicativo del pie de la interfaz; documentarlo aquí o en el código.

Cada fila: asset original, tema sin prefijo repetitivo «Evaluación:», nombre, materia, fecha, estado y nota vigente /20 con indicador circular original compactado y chevron. Reducir altura y padding redundante sin sacrificar legibilidad. Mostrar varias filas completas y evitar recorte de la última por un footer superpuesto. No ocultar notas bajas ni convertirlas automáticamente en revisiones. Si no hay nota, mostrar Sin calificar, no cero.

### 4.3. Detalle y corrección

Seleccionar una fila abre pantalla independiente con Volver. Reutilizar detalle existente: estudiante, modalidad, tema, fecha, nota original de IA y vigente, intentos, evidencias, retroalimentación e historial. Acciones Ver expediente y Corregir calificación. Conservar la capacidad de revisar voluntariamente una evaluación de IA. Corrección simulada: validar nota en rango 0–20, conservar valor original, registrar nuevo valor, motivo, docente y fecha en el estado mock. Actualizar listado, detalle y contadores desde la misma fuente; no duplicar estados. No definir rúbricas ni umbrales nuevos. El origen definitivo de revisiones (estudiante, IA o docente) queda pendiente; representar los casos ya presentes en los mocks.

## 5. Carga incremental y retorno

No usar paginación numérica. Preferir «Cargar más» al final del listado cuando existan más registros. Bloque inicial orientativo 10–15, ajustable a la infraestructura actual. Mostrar indicador de carga, error con reintento y estado vacío apropiado; ocultar botón al agotar resultados, evitando un pie técnico permanente que reste espacio. Mantener los registros cargados, búsqueda, filtro y posición al volver del detalle. Reiniciar bloque y posición al cambiar búsqueda/filtro; evitar duplicados. Usar FlatList u otro componente virtualizado ya disponible, sin anidarlo en ScrollView vertical. Para listados cortos, el contenedor no necesita estirarse artificialmente; el espacio restante puede ser fondo natural de pantalla.

## 6. Integración y límites de fase

Inspeccionar primero rutas, componentes, tokens, assets, mocks y servicios existentes. Reutilizar el store de atención y evaluación, no crear una segunda fuente de verdad. Trabajar en la rama asignada y coordinar archivos compartidos con Codex si está activo. No instalar dependencias sin justificación. Sin backend real, APIs, PostgreSQL, WebSockets, IA real, Google Meet real ni autenticación productiva. No implementar FIFO definitivo, algoritmo de prioridades, transferencia, asignación real, reglas de revisión o rúbricas. Mantener credenciales demo y navegación actual. Estos cambios son UX/UI y comportamiento frontend simulado.

## 7. Criterios de aceptación

- [ ] Atenciones y Evaluaciones tienen composiciones diferenciadas, sin las cuatro tarjetas iguales anteriores.
- [ ] Cabeceras compactas y selectores segmentados consistentes con el sistema visual existente.
- [ ] Todos los assets 3D originales preservados y reutilizados; ningún reemplazo plano ni cambios globales de tema.
- [ ] Listados horizontales de ancho completo sin scroll interno de cards ni scroll anidado.
- [ ] Sidebar expandida y contraída: verificar ambos estados en tablet horizontal, sin recortes ni superposiciones.
- [ ] Cola, atención activa, programadas e historial navegables; una sola atención simultánea, contadores coherentes tras tomar/finalizar.
- [ ] Revisar evaluaciones abre el filtro correcto; búsqueda, categorías y carga incremental funcionan con datos mock coherentes.
- [ ] Detalles independientes con retorno que restaura estado; corrección simulada conserva trazabilidad.
- [ ] Casos de cero, dos y muchos registros; nombres/temas largos; sin notas; sin asesorías; docente ocupado; probar al menos 100 registros mock para observar comportamiento de lista.
- [ ] No se alteran los demás módulos ni se implementa backend real.
- [ ] Ejecutar typecheck, lint y pruebas disponibles según scripts del repositorio; documentar resultados y limitaciones, no afirmar pruebas no ejecutadas.

## 8. Entrega esperada

Implementar sobre el código existente, no crear aplicación paralela. Entregar resumen de cambios por módulo, archivos modificados, componentes/assets reutilizados, capturas antes/después con sidebar en ambos estados si el entorno lo permite, validaciones y pendientes. Si una proporción, radio, nombre de ruta o detalle no está definido, elegir el ajuste mínimo compatible y documentarlo. Las proporciones 60/40, densidad exacta y tamaño de bloque son recomendaciones, no requisitos de píxeles. Las reglas de negocio pendientes deben mantenerse simuladas y explícitas.
