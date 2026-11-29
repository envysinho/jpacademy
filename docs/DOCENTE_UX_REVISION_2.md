> Copia de `Teacher_UX_Refinement/README.md` (paquete `EdTech_Docente_Refinamiento_UX_UI.zip`, raíz del repo, sin versionar). Las ocho capturas de `referencias/` no se copian. Implementación: [PORTAL_DOCENTE](PORTAL_DOCENTE.md) §8; estilo: [ESTILO_VISUAL](ESTILO_VISUAL.md) §10.3.

# EdTech Academy OS — Refinamiento UX/UI del portal docente

**Revisión 2 · 27 de noviembre de 2026 · Destinatario: Claude Code**

## 0. Mandato de implementación

Este documento especifica cambios incrementales sobre el portal docente YA desarrollado. No crear otra aplicación, no reconstruir el portal desde cero y no sustituir la identidad gráfica por una plantilla genérica. Las capturas adjuntas son evidencia del estado actual, no mockups de destino. Esta revisión prevalece sobre las instrucciones anteriores en los módulos modificados; las reglas funcionales previamente acordadas que no se contradigan siguen vigentes. El objetivo de noviembre es un frontend demo navegable, no un backend productivo.

**Preservación gráfica obligatoria:** conservar los assets 3D originales, sus materiales, colores, iluminación, sombras, iconografía, ilustraciones por materia, logotipo, fondos, degradados y estilo de tarjetas. No generar sustitutos, emojis ni iconos planos para reemplazarlos. Los esquemas de este documento describen composición, no nuevos assets. Se permite afinar moderadamente radios de borde de tarjetas que resulten demasiado redondas, reutilizando tokens existentes o introduciendo una variante local consistente; no cambiar globalmente los radios, ni alterar la sidebar o el portal estudiante. El cambio principal es contenido, jerarquía, distribución y navegación. No eliminar funcionalidades existentes útiles solo por cambiar su ubicación.

Antes de editar, inspeccionar rutas, layouts, componentes, tokens, assets, mocks, servicios y pruebas existentes. Confirmar el stack y las convenciones del repositorio (Expo/React Native y pnpm si siguen siendo los utilizados). Verificar git status y cambios de otros agentes; no revertirlos. Si Codex continúa trabajando en paralelo, acordar propiedad de archivos y contratos antes de editar; usar ramas/worktrees independientes. No duplicar servicios o datos simulados. Si existen instrucciones previas, resolver discrepancias a favor de esta revisión visual. Mantener las interfaces del estudiante y administrador fuera del alcance.

## 1. Alcance y prioridades

| Módulo | Acción |
|---|---|
| Sidebar expandida/contraída | Preservar |
| Inicio | Eliminar Promedio, redistribuir tarjetas inferiores, accesos a detalle |
| Aula en vivo | No modificar por ahora |
| Estudiantes | Directorio único, cuadrícula rectangular y lista, perfil independiente |
| Atenciones | Cola única, detalle y atención activa, programadas e historial propio |
| Evaluaciones | Listado único, carga incremental, detalle y corrección |
| Estadísticas | Separación académica/operativa, vistas analíticas independientes |

No añadir opciones a la sidebar. Orden: Inicio, Aula en vivo, Estudiantes, Atenciones, Evaluaciones, Estadísticas. Mantener perfil inferior y contador de atenciones. No introducir Agenda independiente; está integrada en Atenciones. Mantener la posibilidad de contraer/expandir sidebar y recalcular el layout de contenido.

## 2. Reglas transversales de UX/UI

### 2.1. Composición y scroll

- Tablet horizontal como objetivo primario; respetar áreas seguras, barras del sistema y espacio disponible real. Probar sidebar expandida y contraída. No asumir una resolución fija.
- Tarjetas de registros horizontales rectangulares: asset a la izquierda, información principal en el centro, estado/nota/acción a la derecha. La relación aproximada 3:1 es orientativa, no un requisito rígido. No convertirlas en grandes tarjetas cuadradas con ilustración superior.
- Directorios y colas: un único contenedor general, ocupando casi todo el ancho útil, sin un panel de detalle permanente que reduzca el espacio. Las tarjetas individuales pueden existir dentro de él.
- No utilizar scroll interno dentro de tarjetas de resumen, métricas o listados parciales. Inicio debe caber en el viewport objetivo. Limitar filas visibles antes de recortar contenido o esconder acciones.
- Para directorios y pantallas extensas, permitir una sola superficie principal de desplazamiento por vista. El detalle extenso debe abrirse en una pantalla propia con flecha Volver; evitar scrolls verticales anidados. En atención activa, si el chat requiere un historial desplazable, diseñar una única superficie de lectura por región funcional sin anidar scrolls de tarjetas; priorizar navegación por pestañas para contextos extensos y mantener accesibles el compositor y las acciones. No imponer un layout que vuelva imposible consultar mensajes largos.
- No reducir texto, márgenes ni objetivos táctiles hasta comprometer legibilidad. Mantener alineaciones, espacios equilibrados, alturas homogéneas y ausencia de gaps residuales. Evitar textos cortados sin opción de consultar el contenido completo.

### 2.2. Controles y navegación

Reutilizar el selector segmentado existente (véase Cursos/Estudiantes), con degradado azul para selección, fondo discreto, contadores consistentes y estados accesibles. Evitar barras duplicadas y filtros avanzados innecesarios. Las tarjetas superiores que actúan como filtro deben tener estados activo/inactivo claros, sin bordes desproporcionados. Las ilustraciones originales permanecen intactas.

Patrón general: listado → detalle independiente → Volver. Al regresar restaurar búsqueda, filtro, modo de vista, bloques cargados y posición de scroll. Usar identificadores estables, no nombres como clave. Mantener el módulo activo en sidebar y evitar rutas duplicadas a un mismo expediente. Una atención activa no se pierde al navegar a otro módulo.

### 2.3. Carga incremental

Para Evaluaciones y otros directorios extensos, usar Load More (Cargar más/Ver más), nunca paginación numérica visible. Tamaño orientativo de bloque inicial 10–15 registros, ajustable según viewport y repositorio. El botón se sitúa al final de la lista principal; al pulsarlo se agregan registros sin sustituir los anteriores. Mostrar cantidad visible/total, estado de carga, error recuperable, fin de resultados y vacío. Evitar duplicados y solicitudes simultáneas. Reiniciar correctamente al cambiar búsqueda/filtro; conservar estado al volver del detalle.

En React Native, preferir FlatList/SectionList o el mecanismo virtualizado ya existente; no envolver una lista vertical virtualizada en un ScrollView vertical. La virtualización y los datos incrementales son complementarios. Para la demo, obtener bloques desde mocks mediante una interfaz sustituible. En diciembre podrá conectarse paginación por cursor, sin cambiar la UI. No implementar endpoint ni cursor real ahora.

## 3. Inicio

Referencias: sidebar expandida (captura `01-inicio-expandido.png`, no versionada), contraída (captura `02-inicio-contraido.png`, no versionada), scroll de atención (captura `03-inicio-atenciones-scroll.png`, no versionada), scroll de actividad (captura `04-inicio-actividad-scroll.png`, no versionada).

### Conservar

Tarjeta grande de bienvenida (Docente demo, fecha, resumen operativo, asset de auriculares), selector de disponibilidad y sus acciones existentes, indicadores Pendientes/Intervención/Estado; tarjeta Tu aula ahora con estudiantes en línea, mapa resumido de estados, leyenda, desconectados, solicitudes y acceso Ver aula. No cambiar assets. Mantener datos coherentes entre tarjetas y módulos.

### Modificar

Eliminar por completo la tarjeta inferior Promedio; las métricas académicas corresponden a Estadísticas. Redistribuir Requieren atención y Actividad reciente como dos columnas equilibradas, misma altura, ocupando el espacio liberado. No dejar hueco reservado a Promedio.

```text
┌──────────────────────────────┬──────────────────┐
│ Bienvenida / disponibilidad  │ Tu aula ahora    │
├────────────────────────┬─────┴──────────────────┤
│ Requieren atención     │ Actividad reciente    │
│ Vista previa: hasta 3  │ Vista previa: hasta 3 │
│ Mostrando X de N       │ Eventos recientes     │
│ Ver todas →            │ Ver actividad →       │
└────────────────────────┴────────────────────────┘
```

Requieren atención: conservar contador total, nombre, tema, tiempo de espera y estado (intervención/espera). Mostrar hasta tres filas completas, o menos si el viewport no permite tres, sin scroll ni recorte. Botón fijo visible Ver todas abre Atenciones → Cola. No definir prioridad real; usar el orden del fixture demo acordado. Actividad reciente: mantener línea temporal, nombre, actividad académica y tiempo; mostrar hasta tres eventos recientes y acceso Ver actividad. Destino recomendado: subvista Historial general de actividad dentro de Estudiantes, para no modificar Aula en vivo. Esta última ruta es propuesta de cierre, no una decisión individual explícitamente validada; reutilizar ruta equivalente si existe. Ver aula conserva destino Aula en vivo. Sin datos: mostrar mensaje breve, no filas ficticias adicionales.

## 4. Aula en vivo — congelado

No modificar su layout, mapa, iconos, assets, lógica mock ni navegación interna durante esta revisión. Preservar selección de aula/estudiante y vínculos existentes. No incorporar historial general aquí. Solo permitir ajustes mínimos de enlaces desde otros módulos si son indispensables y no alteran la interfaz. Si no existe una ruta para enfocar al estudiante, documentarlo como pendiente en vez de rediseñar el aula.

## 5. Estudiantes

Referencia: vista maestro-detalle actual (captura `05-estudiantes.png`, no versionada).

### 5.1. Directorio

Eliminar los dos paneles generales actuales (lista izquierda, perfil derecho). Un único contenedor rectangular de ancho completo. Barra superior con buscador por nombre, selector segmentado por estado y conmutador cuadrícula/lista. Si el ancho lo permite, disponer buscador a la izquierda, filtros y conmutador a la derecha, en línea con la estética del catálogo Cursos; permitir adaptación a dos filas cuando sea imprescindible. No colocar otra barra de filtros.

Cuadrícula predeterminada de tarjetas horizontales. Orientación sugerida: 3 columnas con sidebar expandida, hasta 4 contraída si siguen siendo legibles; usar menos columnas si el ancho disponible lo exige. Vista lista alternativa con filas de ancho completo. Ambas representan los mismos datos y permiten abrir perfil. Cada registro: ilustración 3D original del estudiante según estado, nombre, estado, tema/actividad reciente y promedio si existe. Mostrar «Sin notas» o guion inequívoco cuando no haya calificaciones; no convertir ausencia en cero. Evitar gráficas y datos extensos en las tarjetas.

### 5.2. Filtros

| Selector | Significado |
|---|---|
| Todos | Directorio autorizado completo |
| Requieren atención | Espera ayuda o intervención, diferenciadas por etiquetas/colores |
| Sin intervención | Estudiantes conectados sin solicitud que requiera intervención |
| Sin conexión | Estudiantes desconectados |

Eliminar Refuerzo/Escolar de la barra principal; la modalidad se muestra en el perfil. No excluir desconectados del directorio general, pero no contabilizarlos como conectados. La conexión y el estado académico son dimensiones separadas; no inferir conexión a partir de color o de la última nota. Contadores derivados de la fuente mock; búsqueda combinada con filtro y vista. Conservar filtro al regresar. Definiciones exactas de estados y eventual atención activa dentro de los filtros son ajustables al modelo existente, no una nueva regla de negocio definitiva.

### 5.3. Perfil independiente

Al seleccionar una tarjeta abrir el expediente individual en el área completa de contenido. Reutilizar el contenido del panel derecho actual: cabecera con nombre, modalidad, aula/carpeta/asiento, estado/conexión; promedio, avance, última actividad; pestañas Resumen, Actividad, Notas, Atenciones; botón Ver en el aula y retorno. Para reforzamiento, avance curricular y notas por curso. Para acompañamiento, temas consultados, tareas escolares resueltas/pendientes, sesiones, búsquedas académicas y notas de prácticas si existen. No inventar avance curricular o nota oficial del colegio. Mostrar historial académico de aplicación solamente, no historial del navegador ni transmisión de pantalla. La información extensa de cada pestaña usa scroll principal o detalle independiente, no pequeñas tarjetas desplazables.

### 5.4. Historial general de actividad (propuesta de navegación)

Subvista independiente accesible desde Inicio, sin nueva opción de sidebar. Lista cronológica de eventos académicos de estudiantes autorizados: nombre, acción, tema, fecha/hora, tipo (video, búsqueda, práctica, consulta IA, entrega). Permitir abrir expediente, regresar al origen y cargar más cuando corresponda. Reutilizar componentes de actividad existentes. No implementar telemetría real; los eventos son mocks. No modificar Aula en vivo.

## 6. Atenciones

Referencia: pantalla actual (captura `06-atenciones.png`, no versionada).

### 6.1. Navegación superior

Cuatro tarjetas rectangulares uniformes, conservando colores y assets de Pendientes (clipboard), Activa (auriculares), Programadas (calendario), Historial (check). Refinar altura, espaciado, alineación, radios y selección para que encajen con el resto del portal. Etiquetas propuestas: Cola de atención (o Pendientes si es más legible), En atención, Programadas, Historial. Cada tarjeta selecciona una vista dentro del mismo módulo. No añadir selector duplicado. Contadores coherentes con fixtures.

### 6.2. Cola

Un único contenedor general de ancho completo, sin detalle derecho persistente. Filas horizontales: posición, asset existente de asignatura/estudiante, nombre, materia/tema, origen (escalado por IA o solicitud del alumno), etiqueta de intervención/espera, tiempo transcurrido y acceso a detalle. Rojo para intervención y naranja para espera según identidad actual. No ordenar por gravedad como política definitiva: representar casos críticos y un orden demo explícito, sin fijar FIFO o prioridad real. Si hay más solicitudes, usar lista principal virtualizada/carga incremental. Mostrar vacío y disponibilidad cuando corresponda.

### 6.3. Detalle de solicitud

Abrir pantalla propia con Volver, reutilizando datos del panel derecho: materia, tema, estudiante, modalidad, aula/asiento, origen, espera, motivo, Ver expediente, Tomar atención. Un modal breve de confirmación es aceptable solo si cabe íntegramente sin scroll; preferir pantalla independiente para contenido extenso. No ocultar motivos largos. Si ya existe atención activa, impedir tomar otra y ofrecer Volver a atención activa. Ver expediente no debe consumir ni cerrar la solicitud.

### 6.4. Atención activa

Un estudiante a la vez por docente. Al tomar atención simulada, retirar solicitud de pendientes, establecer atención activa y sincronizar contador/sidebar/disponibilidad. Mostrar cabecera con estudiante, tema y estado, duración ilustrativa; contexto de tarea, evidencias, intentos, historial IA y dificultad; conversación con docente; acciones de adjuntar/escribir simuladas, asesoría Meet simulada, Ver expediente y Finalizar atención. Se permite dos regiones complementarias en este espacio especializado (contexto y conversación), no dos paneles de listado/detalle permanentes en la cola. Usar pestañas o pantallas de detalle para material largo. Mantener compositor y acción de cierre accesibles. No enviar mensajes reales ni abrir una reunión ficticia como si fuera real.

Cerrar atención debe agregar registro al historial propio, actualizar contadores y liberar disponibilidad. No perder atención al salir de pantalla. No añadir cesión/transferencia operativa ni selección automática real. Estados vacíos: sin atención activa con acceso a cola; sin pendientes con mensaje contextual.

### 6.5. Programadas

Listado de asesorías por fecha (Hoy, Mañana, posteriores), con tarjetas horizontales: fecha/hora, estudiante, tema, modalidad de reunión y estado. Selección abre detalle independiente y regreso. Representar reuniones Google Meet sin generar enlaces reales; mostrar CTA demo claramente identificado o deshabilitado con explicación. No crear calendario separado. Reglas de disponibilidad, agenda, confirmación y cancelación real pendientes de diciembre.

### 6.6. Historial

Exclusivamente atenciones del docente autenticado en el entorno demo. Filas con estudiante, tema, fecha, duración, resultado; orden reciente, carga incremental. Detalle histórico de solo lectura: contexto, conversación, evidencias y resultado si existen. No inventar métricas ni historiales faltantes. Distinguir historial personal de historial académico de un estudiante, que puede incluir otras intervenciones autorizadas.

## 7. Evaluaciones

Referencia: pantalla actual (captura `07-evaluaciones.png`, no versionada).

### 7.1. Listado general

Aplicar el patrón de Atenciones. Mantener las cuatro tarjetas superiores horizontales (Todas, Por IA, En revisión, Corregidas), sus assets y colores actuales; pulir proporciones y selección. No añadir otra barra de filtros. Debajo, un único contenedor de ancho completo con buscador por estudiante, materia o tema, orden por entrega más reciente y filas rectangulares horizontales. Cada fila muestra asset de materia, título de evaluación, nombre del estudiante, fecha, estado y nota vigente con indicador circular existente. La selección abre detalle independiente; eliminar el panel derecho persistente. Usar carga incremental con botón Cargar más, contador visible y lista virtualizada. No introducir scroll dentro de las cards.

El alcance de datos es el conjunto de estudiantes asignados/autorizados al docente, mediante mocks durante esta fase. Mantener notas decimales y formato español; no convertir notas faltantes a cero. Diferenciar estado de evaluación de estado de atención. Todas incluye el conjunto completo; Por IA muestra las evaluaciones con nota vigente emitida por IA; En revisión muestra solicitudes pendientes de revisión humana; Corregidas muestra notas modificadas por docente. Confirmar los contratos existentes antes de redefinir estados, evitando doble conteo no explicado. Una evaluación en revisión puede conservar una nota IA vigente. Los contadores deben expresar claramente su alcance.

### 7.2. Revisión — propuesta no definitiva

Una solicitud de ayuda para comprender un ejercicio pertenece a Atenciones, no necesariamente a Evaluaciones. La revisión de nota puede originarse en una solicitud del estudiante, incertidumbre de la IA o iniciativa docente. Estas tres fuentes son escenarios demo propuestos; no implementar detección automática, reclamaciones reales ni reglas definitivas. Nota baja por sí sola no significa error de calificación. No obligar al docente a validar toda evaluación de IA. El docente puede consultar voluntariamente evaluaciones ya realizadas.

### 7.3. Detalle y corrección

Pantalla completa con botón Volver. Reutilizar encabezado/asset, nombre, modalidad, tema, fecha, intentos, nota vigente y nota original IA. Presentar secciones Resumen, Evidencias, Retroalimentación e Historial, mediante pestañas existentes o layout equivalente. Mostrar tarea original, fotos/archivos, intentos, resultado y observaciones cuando estén disponibles. No inventar rúbricas ni criterios de evaluación. Acciones Ver expediente y Corregir calificación. El detalle no debe perder el estado del listado al volver.

Corrección simulada mediante formulario sencillo: nota anterior, nueva nota en escala 0–20, motivo y confirmación. Validar número/rango y cambios efectivos; permitir cancelar. El paso decimal y la obligatoriedad definitiva del motivo son decisiones pendientes; para demo se recomienda motivo obligatorio y respetar precisión actual. Conservar original IA, nota vigente, motivo, docente y fecha/hora de la modificación en el estado mock. Actualizar listado, filtros, perfil y estadísticas desde la misma fuente demo cuando proceda. No sobrescribir la evidencia histórica ni fingir persistencia real. Evitar imponer un slider como único mecanismo: campo numérico accesible y consistente con diseño actual.

## 8. Estadísticas

Referencia: pantalla actual (captura `08-estadisticas.png`, no versionada).

### 8.1. Objetivo y composición

El docente debe poder entender cómo van sus estudiantes, qué temas concentran dificultades y cómo está siendo su trabajo. Separar rendimiento académico de desempeño operativo; no mezclar números sin contexto ni presentar una puntuación global de calidad docente inventada.

Mantener selector segmentado Todas las modalidades, Reforzamiento, Acompañamiento con estética y contadores existentes. Incorporar selector temporal compacto (Hoy, Esta semana, Este mes, Periodo actual), si existen datos demo coherentes; si no, implementar estados de selección con dataset ilustrativo explícito y documentar limitación. Mantener el alcance visible. Las métricas académicas se limitan a estudiantes autorizados; las operativas propias a intervenciones del docente. No comparar avance curricular con sesiones escolares como si fueran la misma unidad.

```text
[ Todas las modalidades | Reforzamiento | Acompañamiento ] [ Periodo ▾ ]

Rendimiento académico
[ Promedio /20 ] [ Tasa de aprobación ] [ Evaluaciones ]
[ Evolución académica          ] [ Promedio por materia      ]
[ Gráfica breve · Ver detalle  ] [ Top 3 · Ver todas         ]

Mi desempeño como docente
[ Atenciones resueltas ] [ Espera promedio ] [ Duración promedio ]
[ Temas con más solicitudes · Top 3 · Ver análisis completo ]
```

El esquema es una guía de jerarquía, no un diseño fijo. Adaptar alturas y columnas a la tablet. No exigir que todo el dashboard de Estadísticas quepa en un viewport si resulta ilegible: permitir una sola superficie vertical principal, sin scroll interno en cards. Tarjetas horizontales y resúmenes breves; preservar assets de trofeo, check, auriculares, reloj, barras y materias. Todas las cards con información extensa deben ofrecer acceso visible a detalle y navegación de retorno. Evitar gráficas decorativas sin etiquetas, escalas ni periodo.

### 8.2. Indicadores académicos

- Promedio académico: nota vigente sobre 20, cantidad de evaluaciones y estudiantes evaluados como contexto. Distinguir promedio por evaluación de promedio por estudiante; no fijar fórmula final ahora.
- Aprobación: número y porcentaje de evaluaciones aprobadas sobre evaluaciones calificadas elegibles; umbral provisional 11 solo si ya existe en los mocks y se identifica como provisional. No mezclar pendientes con desaprobadas.
- Evaluaciones: volumen de actividades calificadas, con alcance temporal/modalidad.
- Evolución: serie temporal del promedio, con periodos y escala claros; no extrapolar datos ausentes.
- Promedio por materia: tres registros completos como vista previa, nota y cantidad de evaluaciones, enlace Ver todas las materias. No scroll interno. La lista completa abre una vista propia.
- Distribución de notas: trasladar al detalle académico; usar rangos sin huecos ni solapamientos para notas decimales y conservar denominador. No asumir intervalos enteros incompatibles con 10,5 o 16,5.

### 8.3. Indicadores operativos

- Atenciones resueltas: distinguir casos cerrados de dificultades efectivamente resueltas si los datos lo permiten; mostrar periodo y denominador relevante.
- Espera promedio: intervalo desde ingreso de solicitud hasta inicio de atención; excluir o identificar pendientes que todavía no tienen inicio. Mostrar minutos y tamaño de muestra.
- Duración promedio: desde inicio hasta cierre de atención terminada; no incluir activa como si hubiera finalizado.
- Estudiantes atendidos: individuos únicos, no número de solicitudes.
- Temas con más solicitudes: top 3 con materia, cantidad y enlace Ver análisis completo. No scroll dentro de card. En detalle, mostrar lista/gráfica completa, estudiantes únicos y acceso a estudiantes relacionados si están autorizados.
- Comparación temporal: mostrar evolución y periodo anterior solo si son comparables. No utilizar velocidad o volumen como prueba de calidad pedagógica.

### 8.4. Vistas analíticas independientes

**Rendimiento académico:** promedio, evaluaciones, estudiantes evaluados, distribución de calificaciones, evolución, materias y estudiantes que podrían necesitar refuerzo. Las sugerencias de refuerzo deben expresarse como señales orientativas basadas en datos, no diagnósticos. Permitir acceso a expediente.

**Promedio por materia:** lista completa con barras, nota, número de evaluaciones, periodo y filtro de modalidad heredado. Mostrar sin datos cuando no existen notas. No ordenar arbitrariamente ni fingir datos.

**Temas con más solicitudes:** lista completa con materia, solicitudes, alumnos únicos y detalle de estudiantes asociados; gráficos legibles y retorno. No asumir que una solicitud equivale a una dificultad validada.

**Mi desempeño docente:** atenciones completadas, estudiantes únicos, espera, duración, tendencia de atenciones por día y evolución de tiempos. Las métricas futuras de efectividad (dificultad resuelta, repetición de solicitudes, mejora posterior) pueden quedar como pendientes documentados o una sección discreta «Por definir»; no generar porcentajes ficticios de impacto. La mejora del alumno depende de múltiples factores y no debe atribuirse automáticamente al docente. No crear ranking de profesores ni nota de desempeño no solicitados.

Cada vista debe conservar el periodo y modalidad de origen, tener flecha Volver, una única superficie de scroll y estados de carga/vacío/error. Si una card no tiene datos suficientes para un detalle real, mostrar el estado correspondiente, no una gráfica genérica inventada. Todas las cifras demo deben proceder de datos consistentes, no hardcodearse independientemente en cada pantalla.

## 9. Mapa de navegación consolidado

| Origen | Acción | Destino |
|---|---|---|
| Inicio | Ver todas (Requieren atención) | Atenciones → Cola |
| Inicio | Ver actividad | Estudiantes → Historial general (propuesta recomendada) |
| Inicio | Ver aula | Aula en vivo existente |
| Estudiantes | Seleccionar registro | Perfil académico individual |
| Perfil | Ver en el aula | Aula en vivo existente; enfocar si ya está soportado |
| Atenciones | Seleccionar solicitud | Detalle de solicitud |
| Detalle | Tomar atención | Atención activa |
| Atención activa | Ver expediente | Perfil académico; atención permanece activa |
| Programadas | Seleccionar asesoría | Detalle de asesoría |
| Historial | Seleccionar caso | Detalle histórico de solo lectura |
| Evaluaciones | Seleccionar evaluación | Detalle de evaluación |
| Detalle de evaluación | Ver expediente | Perfil académico |
| Estadísticas | Ver detalle | Vista analítica correspondiente |
| Estadísticas | Seleccionar estudiante | Perfil académico |
| Pantallas secundarias | Volver | Origen real, con estado restaurado |

La ruta de Actividad reciente se propone dentro de Estudiantes porque Aula en vivo queda congelada. No introducir un séptimo módulo. Los destinos exactos y nombres de rutas deben adaptarse al router existente. No implementar navegación duplicada.

## 10. Contratos y estado mock

Reutilizar los contratos existentes, no introducir modelos incompatibles. Si faltan campos, extender de forma mínima y acordar con Codex antes de cambiar tipos compartidos. Separar representación de UI de reglas de negocio y proveedores de datos. Conceptos requeridos: studentId, teacherId, modalidad, conexión, actividad académica, solicitud con identificador/estado/origen/fecha, atención activa, evaluación con nota original y vigente, correcciones, eventos académicos y periodo de estadísticas. Nombres ilustrativos, no prescripción de esquema de base de datos.

Usar la sesión docente demo ya existente. No modificar credenciales sin necesidad. Respetar que un docente solo tiene una atención simultánea. Asegurar consistencia de contador en sidebar, Inicio y Atenciones; de notas en Evaluaciones, Estudiantes y Estadísticas. Mostrar datos mock como simulados; no utilizar información real de menores. No ampliar el monitoreo a búsquedas externas, cámara, micrófono ni capturas de pantalla.

Fuera de alcance: backend, APIs, PostgreSQL, migraciones, autenticación productiva, asignación real, permisos definitivos, FIFO/prioridad real, especialidades, cesión de alumnos, IA real, WebSockets, Meet real, generación automática de ejercicios por docente. Las reglas y fórmulas definitivas se tratarán en diciembre. No incorporar funcionalidades futuras como si estuvieran listas.

## 11. Secuencia sugerida de implementación

1. Auditar repositorio y localizar assets, componentes, rutas y mocks. Identificar componentes congelados y archivos compartidos; registrar plan de cambios.
2. Implementar patrón de listado/detalle, tarjetas horizontales y navegación de retorno reutilizando primitivas existentes. Evitar refactor global innecesario.
3. Refinar Inicio y Estudiantes; implementar destinos de navegación aprobados y ruta de actividad propuesta si no contradice convenciones existentes.
4. Refinar Atenciones y verificar continuidad de atención activa.
5. Refinar Evaluaciones y carga incremental; conservar corrección mock y trazabilidad.
6. Refinar Estadísticas y detalles analíticos con los mismos fixtures.
7. Validar tablet horizontal con sidebar expandida/contraída, estados vacíos, muchas filas, navegación de regreso y ausencia de regresiones. Ejecutar scripts existentes de lint, typecheck, tests y build según disponibilidad. No afirmar que se ejecutó una prueba que no se pudo ejecutar.

Si otro agente está trabajando en Evaluaciones/Estadísticas, coordinar antes de editar esos módulos. Este paquete describe el resultado esperado, no autoriza a sobrescribir trabajo en curso. Los cambios de archivos compartidos requieren una única persona/agente responsable y revisión de integración.

## 12. Criterios de aceptación

### General
- [ ] Iconografía, ilustraciones 3D, assets por materia y marca originales preservados; ningún reemplazo genérico.
- [ ] Radios solo ajustados local y moderadamente si mejora consistencia.
- [ ] Sidebar y Aula en vivo sin rediseño; portal estudiante sin regresiones.
- [ ] Layout horizontal adaptable con ambas configuraciones de sidebar, sin clipping ni overflow horizontal.
- [ ] Tarjetas de registro rectangulares horizontales; directorios con un único contenedor principal.
- [ ] Sin scroll interno en cards de resumen; sin scrolls verticales anidados en listas.
- [ ] Detalles extensos en pantallas independientes y retorno preservando estado.
- [ ] Listados extensos con Cargar más y virtualización compatible; sin paginación numérica visible.
- [ ] Estados vacíos, carga y error representados sin datos inventados.
- [ ] Sin nuevas integraciones/backend ni modificaciones de reglas de negocio pendientes.

### Por módulo
- [ ] Inicio: Promedio eliminado, dos tarjetas inferiores equilibradas, hasta tres filas completas y botones visibles; bienvenida y Tu aula ahora conservados.
- [ ] Estudiantes: búsqueda, cuadrícula predeterminada, lista, filtros por estado, desconectados identificados, sin filtros por modalidad; perfil independiente conserva información original.
- [ ] Atenciones: cuatro vistas superiores, cola sin panel derecho persistente, detalle completo, una sola atención activa, cierre registrado en historial propio, programadas demo.
- [ ] Evaluaciones: cuatro categorías, registros autorizados, buscador, carga incremental, detalle, corrección demo trazable y nota vigente sincronizada.
- [ ] Estadísticas: rendimiento académico separado de desempeño docente; filtros coherentes, vistas previas sin scroll, detalles analíticos con Volver; no presentar tiempos/volumen como calidad educativa demostrada.
- [ ] Navegación cruzada no pierde atención activa ni estado del listado.

### Entrega de Claude Code
Entregar resumen de implementación, lista de archivos modificados, componentes y assets reutilizados, decisiones locales de layout (incluidos radios), rutas, pruebas ejecutadas con resultado real, capturas antes/después si el entorno lo permite, limitaciones y pendientes. Si falta un asset o contrato, identificarlo en vez de inventar una sustitución. No afirmar que la implementación está completa si no se ha podido verificar.

## 13. Referencias y decisiones pendientes

Las ocho capturas incluidas corresponden a la interfaz docente existente durante esta revisión. No hay captura nueva de Aula en vivo porque se decidió no modificarlo. Los esquemas de texto describen estructura únicamente. No se ha inspeccionado el repositorio en esta conversación: tamaños concretos, nombres de componentes, rutas, librerías y disponibilidad de fixtures deberán verificarse localmente. Se recomienda ajustar número de columnas, tamaño de bloque y radios según viewport. El destino de actividad reciente y el detalle exacto de indicadores son propuestas de implementación derivadas de la revisión, no reglas de negocio cerradas. Las fórmulas de ranking, aprobación, prioridad, evaluación e impacto y las asignaciones reales permanecen pendientes.

Documentación previa de contexto (si está disponible en el proyecto): EdTech_Portal_Docente_Claude_Codex.md y EdTech_Fase_Visual_Claude_Codex.md. Esta revisión reemplaza las recomendaciones anteriores de maestro-detalle en Estudiantes, Atenciones y Evaluaciones y scroll interno de cards de resumen. No sustituye las restricciones generales de fase demo.

## 14. Prompt de ejecución para Claude Code

Lee íntegramente este README y las ocho capturas de `referencias/`. Inspecciona primero el repositorio existente, sus rutas, mocks, componentes y assets. Implementa el refinamiento de Inicio, Estudiantes, Atenciones, Evaluaciones y Estadísticas siguiendo los criterios de aceptación. Conserva intactos la sidebar, Aula en vivo y el portal estudiante. Respeta estrictamente las ilustraciones 3D e iconografía existentes; modifica estructura, contenido, navegación y proporciones, no la identidad gráfica. Puedes reducir moderadamente radios de tarjetas cuando sea necesario, sin refactor global. Usa tarjetas rectangulares horizontales, listados únicos, carga incremental y detalles independientes con retorno. Coordina con Codex si existen cambios paralelos. No implementes backend real ni reglas pendientes de diciembre. Ejecuta las validaciones disponibles y documenta cambios, resultados y limitaciones. No crees una aplicación nueva.
