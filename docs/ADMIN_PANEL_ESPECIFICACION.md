# EdTech Academy OS --- Especificación UX/UI del panel de Administrador

**Versión:** 1.0\
**Estado:** Propuesta funcional y estructural para diseño e
implementación visual\
**Alcance:** Rol Administrador\
**Prioridad:** Definir estructura, contenido, navegación y criterios
UX/UI. La lógica avanzada y el backend se implementarán en una fase
posterior.

------------------------------------------------------------------------

## 1. Propósito del rol Administrador

El administrador es el responsable de supervisar el funcionamiento
global de EdTech Academy OS.

A diferencia del docente, que trabaja principalmente con sus estudiantes
asignados y atiende sus solicitudes, el administrador necesita una
visión transversal de toda la academia:

-   Supervisar a todos los estudiantes.
-   Supervisar a todos los docentes.
-   Consultar el desempeño académico y operativo.
-   Revisar atenciones y evaluaciones a nivel global.
-   Monitorear el uso de inteligencia artificial y el consumo de tokens.
-   Identificar incidencias, comportamientos inusuales y necesidades de
    intervención.

**Principio central:** el panel de administrador debe permitir entender
rápidamente qué está ocurriendo en la academia y acceder al detalle de
cualquier alumno, docente, atención, evaluación o consumo de IA.

No debe ser una copia ampliada del panel docente. Debe reutilizar
patrones y componentes visuales ya definidos, pero presentar información
agregada y herramientas de supervisión global.

## 2. Estructura propuesta de la sidebar

La siguiente estructura es una propuesta inicial:

1.  **Inicio**
2.  **Estudiantes**
3.  **Docentes**
4.  **Atenciones**
5.  **Evaluaciones**
6.  **Estadísticas**
7.  **Uso de IA y tokens**
8.  **Perfil / configuración** (acceso desde la zona inferior, siguiendo
    el patrón de los otros roles)

### 2.1. Relación con el panel docente

El administrador tendrá vistas equivalentes a las del docente para
Estudiantes, Atenciones, Evaluaciones y Estadísticas, pero con alcance
global.

  -----------------------------------------------------------------------
  Módulo                  Docente                 Administrador
  ----------------------- ----------------------- -----------------------
  Estudiantes             Sus estudiantes         Todos los estudiantes
                          asignados               de la academia

  Docentes                No aplica como módulo   Todos los docentes
                          de supervisión          

  Atenciones              Solicitudes que debe    Solicitudes de toda la
                          atender                 academia y su estado

  Evaluaciones            Entregas de sus         Entregas de todos los
                          estudiantes             estudiantes

  Estadísticas            Métricas de su          Métricas globales y
                          actividad y estudiantes comparativas

  Uso de IA y tokens      No necesariamente       Supervisión de consumo
                          visible                 y costos
  -----------------------------------------------------------------------

Compartir una vista no significa compartir automáticamente todos los
permisos. Las acciones de tomar una atención, corregir una nota,
reasignar estudiantes o modificar configuraciones deben definirse
mediante permisos explícitos.

------------------------------------------------------------------------

## 3. Módulo Inicio --- Dashboard administrativo

### Objetivo

Ofrecer una fotografía general del estado de la academia al ingresar.

### 3.1. Resumen superior

Mostrar tarjetas horizontales y compactas con indicadores como:

-   Total de estudiantes registrados.
-   Estudiantes conectados en ese momento.
-   Total de docentes.
-   Docentes activos o disponibles.
-   Atenciones pendientes.
-   Evaluaciones que requieren revisión.

Las tarjetas deben ser navegables: al seleccionarlas, deben llevar al
módulo correspondiente con el filtro aplicado. Priorizar indicadores que
permitan detectar situaciones que requieren atención.

### 3.2. Estado de la academia

Proponer una sección que resuma:

-   Estudiantes aprendiendo, practicando o utilizando el asistente de
    IA.
-   Estudiantes sin conexión.
-   Estudiantes que requieren ayuda.
-   Docentes conectados y disponibles.
-   Docentes atendiendo estudiantes.
-   Docentes inactivos o desconectados.

No utilizar únicamente colores para representar estados: acompañarlos
con texto o etiquetas.

### 3.3. Alertas y actividad reciente

Presentar un resumen breve de eventos relevantes:

-   Estudiantes que acumulan solicitudes de ayuda.
-   Docentes con carga de atención elevada.
-   Evaluaciones que llevan demasiado tiempo pendientes.
-   Consumo de IA que se aproxima a un límite configurado.
-   Incidencias operativas relevantes.

No crear tarjetas con scroll interno. Mostrar pocos elementos y utilizar
**Ver más** para navegar al módulo de detalle.

### 3.4. Accesos directos

Permitir acceder rápidamente a Estudiantes, Docentes, Atenciones,
Evaluaciones y Uso de IA y tokens.

------------------------------------------------------------------------

## 4. Módulo Estudiantes --- Supervisión global

### Objetivo

Permitir al administrador consultar y monitorear a todos los
estudiantes, independientemente del docente que tengan asignado.

### 4.1. Vista general

Usar una única superficie principal amplia, preferentemente rectangular
horizontal, con:

-   Buscador por nombre o identificador interno.
-   Vista de cuadrícula como presentación inicial.
-   Alternativa de vista de lista.
-   Filtros por estado académico y conexión.
-   Filtros por modalidad: reforzamiento académico o acompañamiento
    escolar, si corresponde.
-   Filtro por docente asignado.
-   Indicadores de estudiantes que requieren intervención.

Los filtros deben respetar el lenguaje visual del panel docente.

### 4.2. Información visible en cada estudiante

En cuadrícula, mostrar únicamente información esencial:

-   Nombre del estudiante.
-   Estado actual: aprendiendo, practicando, consultando IA, requiere
    atención, inactivo o desconectado.
-   Docente asignado.
-   Última actividad.
-   Indicador breve de avance o situación académica.

En lista se puede mostrar información adicional sin convertir cada
registro en una tarjeta excesivamente alta.

### 4.3. Expediente del estudiante

Al seleccionar un alumno, abrir una pantalla de detalle con navegación
de retorno.

Secciones sugeridas:

-   **Resumen:** modalidad, docente asignado, estado, promedio cuando
    aplique y última actividad.
-   **Actividad:** actividad reciente, temas consultados, búsquedas y
    uso de recursos.
-   **Notas:** calificaciones, evaluaciones y evolución académica.
-   **Atenciones:** solicitudes realizadas, atendidas y pendientes.
-   **Progreso:** avance por curso o seguimiento de temas consultados,
    según la modalidad.

Para acompañamiento escolar, no mostrar métricas de avance curricular
que no apliquen. En su lugar, mostrar tareas resueltas, pendientes y
temas consultados.

### 4.4. Monitoreo en vivo

Cuando exista información disponible, el administrador podrá consultar:

-   Estado de conexión.
-   Actividad actual.
-   Tema o tarea que está trabajando.
-   Estado de la interacción con IA.
-   Solicitudes de ayuda pendientes.
-   Resumen de actividad reciente.

La interfaz debe distinguir información en tiempo real de información
histórica y mostrar cuándo fue actualizada.

------------------------------------------------------------------------

## 5. Módulo Docentes --- Supervisión del equipo docente

### Objetivo

Permitir al administrador evaluar cómo está trabajando cada docente y
cómo se distribuye la atención dentro de la academia.

### 5.1. Vista general de docentes

Mostrar todos los docentes en una superficie principal amplia.

Incluir:

-   Buscador.
-   Vista de cuadrícula y vista de lista.
-   Filtro por estado: disponible, atendiendo, inactivo o desconectado.
-   Filtro por carga de atención.
-   Filtro por actividad reciente.
-   Filtro por cantidad de estudiantes asignados.

No mostrar demasiadas métricas en cada tarjeta. La tarjeta debe permitir
identificar al docente y entender su estado de un vistazo.

### 5.2. Información resumida por docente

Cada registro puede mostrar:

-   Nombre del docente.
-   Estado de conexión.
-   Cantidad de estudiantes asignados.
-   Estudiantes que requieren atención.
-   Atenciones pendientes.
-   Atenciones resueltas en el período.
-   Última actividad.

Los indicadores deben ser comparables entre docentes y utilizar el mismo
período de medición.

### 5.3. Expediente del docente

Al seleccionar un docente, abrir una vista de detalle con:

**Resumen** - Estado actual. - Estudiantes asignados. - Atenciones
pendientes. - Atenciones resueltas. - Evaluaciones revisadas. -
Actividad reciente.

**Estudiantes** - Listado de estudiantes asignados. - Estado académico y
de conexión. - Estudiantes que requieren intervención. - Acceso al
expediente individual del alumno.

**Atenciones** - Solicitudes recibidas. - Tiempo de espera. - Tiempo de
atención, si se registra. - Atenciones resueltas y pendientes. -
Historial del docente.

**Evaluaciones** - Evaluaciones de sus estudiantes. - Evaluaciones
calificadas por IA. - Evaluaciones en revisión. - Calificaciones
corregidas por el docente.

**Actividad** - Actividad reciente del docente dentro de la
plataforma. - Sesiones de atención. - Revisiones realizadas. - Última
conexión.

### 5.4. Indicadores de desempeño docente

Indicadores propuestos:

-   Solicitudes atendidas.
-   Tiempo promedio de espera.
-   Tiempo promedio de atención.
-   Porcentaje de solicitudes resueltas.
-   Evaluaciones revisadas.
-   Tiempo de revisión.
-   Estudiantes con solicitudes recurrentes.
-   Actividad durante el período seleccionado.

Estas métricas no deben interpretarse automáticamente como una
calificación del docente. Deben presentarse como indicadores operativos
y de seguimiento. Para construir un indicador de desempeño compuesto
será necesario definir fórmulas, ponderaciones y contexto en una fase
posterior.

No comparar docentes si los períodos, cargas de estudiantes o
condiciones de trabajo no son equivalentes.

------------------------------------------------------------------------

## 6. Módulo Atenciones --- Supervisión global

### Objetivo

Dar al administrador visibilidad de las solicitudes de ayuda de toda la
academia.

Se reutilizará la estructura visual del módulo Atenciones del docente,
adaptándola a un alcance global.

### 6.1. Vista principal

Mostrar una cabecera resumida con:

-   Solicitudes pendientes.
-   Solicitudes en atención.
-   Atenciones programadas.
-   Atenciones cerradas.

Debajo, utilizar navegación segmentada:

1.  **En espera:** solicitudes pendientes de atención.
2.  **En atención:** solicitudes que un docente está atendiendo.
3.  **Programadas:** asesorías o reuniones agendadas.
4.  **Historial:** solicitudes cerradas.

### 6.2. Información por solicitud

Mostrar:

-   Estudiante.
-   Docente asignado, cuando exista.
-   Materia o tema.
-   Motivo de la solicitud.
-   Tiempo de espera.
-   Estado.
-   Modalidad de atención: solicitud del alumno, escalamiento por IA u
    otra causa disponible.

### 6.3. Supervisión y detalle

El administrador debe poder identificar:

-   Solicitudes con mayor tiempo de espera.
-   Solicitudes recurrentes.
-   Docentes que tienen atenciones activas.
-   Solicitudes sin docente asignado, si el modelo lo permite.
-   Casos cerrados y su historial.

Al entrar a una solicitud, mostrar el expediente correspondiente y la
información de seguimiento.

Las acciones de asignar, reasignar, tomar o cerrar atenciones deberán
definirse posteriormente. No asumir que todas estarán habilitadas en la
primera versión.

------------------------------------------------------------------------

## 7. Módulo Evaluaciones --- Supervisión académica global

### Objetivo

Permitir al administrador supervisar las entregas de todos los
estudiantes y conocer cómo se están calificando.

Se reutilizarán los patrones visuales de Evaluaciones del panel docente,
pero se incorporarán filtros globales.

### 7.1. Vista principal

Incluir:

-   Buscador por estudiante, docente, materia o tema.
-   Filtro por modalidad.
-   Filtro por docente.
-   Filtro por período.
-   Navegación segmentada por estado.

Estados propuestos:

1.  **Todas:** todas las evaluaciones recibidas.
2.  **Por IA:** evaluaciones calificadas por inteligencia artificial.
3.  **En revisión:** evaluaciones que requieren revisión humana o tienen
    una revisión solicitada.
4.  **Corregidas:** evaluaciones cuya nota fue modificada o validada por
    el docente.

La definición de estados debe evitar duplicados y solapamientos. Cada
evaluación debe tener un estado principal identificable, aunque conserve
su historial de calificación.

### 7.2. Registro de evaluación

Cada fila o tarjeta horizontal debe mostrar:

-   Nombre de la evaluación.
-   Estudiante.
-   Docente responsable.
-   Materia y tema.
-   Fecha de entrega.
-   Estado de revisión.
-   Nota vigente.

### 7.3. Detalle de evaluación

Al seleccionar una evaluación, mostrar:

-   Entrega original del estudiante.
-   Resultado de la IA.
-   Nota vigente.
-   Historial de correcciones.
-   Docente que realizó la corrección, si corresponde.
-   Motivo de revisión, cuando exista.

El administrador debe poder supervisar la trazabilidad de las
calificaciones. Las acciones de modificar notas o invalidar evaluaciones
requieren permisos y reglas explícitas que se definirán después.

------------------------------------------------------------------------

## 8. Módulo Estadísticas --- Visión global de la academia

### Objetivo

Ofrecer indicadores claros sobre el funcionamiento académico y operativo
de EdTech Academy OS. Cada métrica debe responder una pregunta concreta
y ayudar al administrador a tomar decisiones.

### 8.1. Filtros globales

-   Período.
-   Modalidad: reforzamiento académico o acompañamiento escolar.
-   Curso o materia, cuando aplique.
-   Docente.
-   Grupo o academia, si el modelo de datos lo contempla.

### 8.2. Indicadores académicos

-   Cantidad de estudiantes activos.
-   Promedio general, cuando las notas sean comparables.
-   Distribución de calificaciones.
-   Evaluaciones realizadas.
-   Evaluaciones aprobadas según el umbral configurado.
-   Estudiantes con progreso sostenido.
-   Estudiantes que requieren seguimiento.

### 8.3. Indicadores operativos

-   Atenciones recibidas.
-   Atenciones resueltas.
-   Tiempo promedio de espera.
-   Tiempo promedio de atención.
-   Solicitudes pendientes.
-   Distribución de carga por docente.

### 8.4. Indicadores por modalidad

**Reforzamiento académico** - Avance por curso. - Evaluaciones
realizadas. - Promedios por materia. - Temas con mayor dificultad. -
Solicitudes de ayuda recurrentes.

**Acompañamiento escolar** - Tareas resueltas. - Tareas pendientes. -
Temas consultados. - Sesiones de aprendizaje. - Materias con mayor
actividad.

No mezclar métricas de avance curricular con métricas de acompañamiento
escolar.

### 8.5. Navegación hacia el detalle

Cada gráfico o indicador debe permitir abrir una pantalla de detalle.
Por ejemplo, seleccionar solicitudes abre Atenciones; seleccionar una
materia abre sus métricas; seleccionar un docente abre su expediente.

Evitar listas extensas y scrolls dentro de las tarjetas del dashboard.

------------------------------------------------------------------------

## 9. Módulo Uso de IA y tokens --- Supervisión del consumo

### Objetivo

Este módulo es exclusivo del administrador y permitirá supervisar el uso
de los servicios de inteligencia artificial dentro de la plataforma.

La IA interviene en distintas partes de la experiencia educativa:

-   Asistencia y explicación de temas.
-   Análisis de fotografías y tareas entregadas.
-   Orientación al estudiante cuando una respuesta es incorrecta.
-   Generación de ejercicios similares.
-   Calificación automática.
-   Otras interacciones que se incorporen posteriormente.

El administrador necesita saber cuánto se consume, dónde se consume y
cuánto representa económicamente.

### 9.1. Dashboard de consumo

Mostrar indicadores principales:

-   Tokens consumidos en el período.
-   Tokens de entrada (input).
-   Tokens de salida (output).
-   Costo estimado del período.
-   Costo acumulado del mes.
-   Presupuesto o límite configurado.
-   Consumo restante, si existe un límite.
-   Variación frente al período anterior.

No mezclar tokens con dinero: deben ser métricas separadas y con
unidades visibles.

### 9.2. Distribución del consumo

Mostrar el consumo por:

-   Funcionalidad de IA.
-   Modelo utilizado.
-   Período.
-   Modalidad de estudiante.
-   Tipo de interacción.

Categorías iniciales:

  Funcionalidad              Qué representa
  -------------------------- ---------------------------------------------
  Asistente IA               Conversaciones y explicaciones
  Análisis de tareas         Procesamiento de imágenes y respuestas
  Generación de ejercicios   Creación de ejercicios similares
  Calificación IA            Evaluación automática de entregas
  Otras funciones            Servicios de IA incorporados posteriormente

La distribución debe basarse en eventos de consumo reales. No estimar
cantidades sin indicar que son estimaciones.

### 9.3. Consumo por estudiante

Permitir consultar, con los permisos y controles de privacidad
correspondientes:

-   Consumo total de tokens.
-   Cantidad de interacciones.
-   Funcionalidades utilizadas.
-   Evolución del consumo en el tiempo.
-   Costo estimado asociado.

El objetivo es detectar patrones anormales y entender qué
funcionalidades generan mayor consumo. No se debe utilizar esta vista
para exponer innecesariamente el contenido privado de las
conversaciones.

### 9.4. Consumo por docente

Permitir consultar:

-   Consumo asociado a las actividades de sus estudiantes.
-   Distribución por modalidad.
-   Cantidad de interacciones de IA de los estudiantes asignados.
-   Evolución del consumo.

Debe quedar claro si el consumo se atribuye al estudiante, a la
funcionalidad que lo generó o al docente responsable. No contabilizar el
mismo evento varias veces.

### 9.5. Límites y alertas

Proponer controles administrativos para:

-   Definir un presupuesto mensual de referencia.
-   Configurar umbrales de alerta.
-   Advertir cuando el consumo alcance determinados porcentajes.
-   Identificar incrementos inusuales.
-   Consultar el historial de alertas.

La posibilidad de limitar o bloquear automáticamente el uso de IA queda
pendiente de definir. No implementar bloqueos automáticos sin una
política aprobada.

### 9.6. Historial de consumo

Mostrar un registro consultable con:

-   Fecha y hora.
-   Funcionalidad.
-   Modelo utilizado.
-   Tokens de entrada.
-   Tokens de salida.
-   Costo estimado.
-   Usuario o contexto al que se atribuye.
-   Estado del registro.

Debe existir búsqueda y filtrado por período, funcionalidad, modelo y
usuario, según los datos disponibles.

### 9.7. Costos y modelos

El módulo debe estar preparado para mostrar distintos modelos y tarifas.

El costo se calculará utilizando las tarifas configuradas para cada
modelo y período. No fijar precios directamente en la interfaz ni asumir
que todos los modelos tienen el mismo costo.

Si se utilizan servicios externos, distinguir entre: - Tokens reportados
por el proveedor. - Tokens registrados internamente. - Costo calculado
por la plataforma. - Costo facturado por el proveedor, si se dispone de
ese dato.

------------------------------------------------------------------------

## 10. Criterios UX/UI obligatorios

El panel administrativo debe mantener la identidad visual que ya se
viene trabajando en los roles de estudiante y docente.

### 10.1. Identidad visual

-   Conservar el lenguaje visual actual.
-   Respetar los iconos, ilustraciones y elementos 3D existentes.
-   Mantener degradados, sombras y profundidad.
-   Mantener la paleta cromática y los estados visuales.
-   Afinar moderadamente radios de borde, espaciados y proporciones
    cuando sea necesario.
-   No sustituir los assets 3D por iconos planos genéricos.

### 10.2. Composición

-   Priorizar tarjetas rectangulares horizontales.
-   Aprovechar el viewport de la tablet.
-   Evitar interfaces saturadas.
-   Mantener jerarquía visual clara.
-   Evitar dos paneles estrechos cuando una superficie horizontal amplia
    facilite la lectura.
-   Usar cuadrícula y lista cuando aporten valor.
-   Mantener consistencia entre módulos equivalentes.

### 10.3. Scroll y navegación

-   No utilizar scroll interno dentro de tarjetas.
-   Los listados extensos deben tener una pantalla propia.
-   Utilizar carga incremental mediante **Ver más**, evitando paginación
    tradicional cuando no sea necesaria.
-   Los detalles deben contar con una forma clara de regresar.
-   Las tarjetas de resumen deben navegar al detalle correspondiente.
-   No presentar información recortada ni crear espacios vacíos
    artificiales.

### 10.4. Densidad de información

El administrador necesita más información que el docente, pero eso no
significa mostrar todo simultáneamente. La portada debe priorizar
indicadores globales, alertas y accesos directos. Los registros
extensos, historiales, gráficos detallados y expedientes deben abrirse
en pantallas específicas.

------------------------------------------------------------------------

## 11. Navegación propuesta

``` text
ADMINISTRADOR
│
├── Inicio
│   ├── Resumen general
│   ├── Estado de la academia
│   └── Alertas y actividad reciente
│
├── Estudiantes
│   ├── Vista general
│   └── Expediente del estudiante
│       ├── Resumen
│       ├── Actividad
│       ├── Notas
│       ├── Atenciones
│       └── Progreso
│
├── Docentes
│   ├── Vista general
│   └── Expediente del docente
│       ├── Resumen
│       ├── Estudiantes
│       ├── Atenciones
│       ├── Evaluaciones
│       └── Actividad
│
├── Atenciones
│   ├── En espera
│   ├── En atención
│   ├── Programadas
│   ├── Historial
│   └── Detalle de atención
│
├── Evaluaciones
│   ├── Todas
│   ├── Por IA
│   ├── En revisión
│   ├── Corregidas
│   └── Detalle de evaluación
│
├── Estadísticas
│   ├── Resumen global
│   ├── Rendimiento académico
│   ├── Operación docente
│   ├── Reforzamiento
│   └── Acompañamiento escolar
│
└── Uso de IA y tokens
    ├── Resumen de consumo
    ├── Distribución
    ├── Consumo por estudiante
    ├── Consumo por docente
    ├── Límites y alertas
    └── Historial de consumo
```

------------------------------------------------------------------------

## 12. Alcance de implementación por fases

### Fase 1 --- Estructura visual y datos de demostración

Objetivo: construir y validar el panel administrativo sin adelantar la
lógica compleja del backend.

-   Crear la sidebar del administrador.
-   Construir el dashboard administrativo.
-   Crear las vistas globales de estudiantes y docentes.
-   Construir expedientes de estudiantes y docentes.
-   Adaptar Atenciones, Evaluaciones y Estadísticas al alcance global.
-   Crear el módulo Uso de IA y tokens.
-   Utilizar datos simulados coherentes.
-   Preparar componentes y contratos de datos para la futura
    integración.
-   Mantener consistencia con los roles existentes.

### Fase 2 --- Lógica y backend

Pendiente de implementación y definición:

-   Autorización y permisos del administrador.
-   Acceso global a estudiantes y docentes.
-   Asignación y reasignación de estudiantes.
-   Reglas para acciones administrativas sobre atenciones.
-   Trazabilidad de calificaciones.
-   Registro de eventos de consumo de IA.
-   Cálculo de tokens y costos.
-   Configuración de presupuestos y alertas.
-   Persistencia de estadísticas y reportes.
-   Auditoría de acciones administrativas.

No implementar estas reglas de negocio durante la primera fase salvo que
ya exista una base funcional en el proyecto.

------------------------------------------------------------------------

## 13. Decisiones pendientes de definición

No inventar estas reglas. Dejar la estructura preparada y documentar las
decisiones necesarias.

1.  ¿El administrador tendrá permisos para tomar atenciones o solamente
    supervisarlas?
2.  ¿Podrá reasignar estudiantes entre docentes?
3.  ¿Podrá corregir o modificar calificaciones?
4.  ¿Podrá crear, suspender o desactivar cuentas de docentes y
    estudiantes?
5.  ¿Existirán varios niveles de administrador?
6.  ¿El consumo de IA se limitará por academia, modalidad, estudiante o
    presupuesto global?
7.  ¿Qué ocurre cuando se alcanza el presupuesto o límite de tokens?
8.  ¿Qué proveedor y modelos de IA se utilizarán en cada funcionalidad?
9.  ¿Qué período se utilizará por defecto en las estadísticas?
10. ¿Qué información sensible del estudiante podrá consultar el
    administrador y qué acciones quedarán auditadas?

------------------------------------------------------------------------

## 14. Instrucciones para Claude Code

Antes de implementar:

1.  Inspecciona la estructura actual del repositorio.
2.  Identifica los componentes, layouts, assets y patrones utilizados en
    los paneles de estudiante y docente.
3.  Revisa las rutas y el sistema actual de roles.
4.  Reutiliza los componentes existentes siempre que sea razonable.
5.  Identifica qué vistas del docente pueden adaptarse para el
    administrador sin duplicar innecesariamente código.
6.  Presenta la estructura de navegación propuesta y los componentes que
    se reutilizarán.

Durante la implementación:

-   Crear exclusivamente el rol y las vistas administrativas descritas.
-   Mantener intactos los módulos existentes de estudiante y docente.
-   No cambiar el diseño general de la aplicación.
-   No sustituir assets 3D.
-   No inventar endpoints ni servicios backend.
-   Utilizar datos simulados cuando sea necesario.
-   Preparar interfaces de datos para una futura integración.
-   Evitar lógica de negocio no aprobada.

Al finalizar:

-   Indicar todos los archivos creados y modificados.
-   Explicar qué componentes se reutilizaron.
-   Mostrar capturas de las pantallas administrativas.
-   Verificar sidebar expandida y contraída.
-   Comprobar que los listados y detalles no presentan scrolls internos
    innecesarios.
-   Comprobar que la interfaz se adapta al viewport de la tablet.
-   Documentar las decisiones pendientes de backend.

------------------------------------------------------------------------

## 15. Criterios de aceptación

-   [ ] El administrador tiene una sidebar independiente y coherente.
-   [ ] Inicio muestra el estado global de la academia.
-   [ ] Se pueden consultar todos los estudiantes desde una vista
    global.
-   [ ] Se puede abrir el expediente de cada estudiante.
-   [ ] Se puede consultar a todos los docentes.
-   [ ] Cada docente tiene un expediente con indicadores de actividad y
    desempeño.
-   [ ] Atenciones permite supervisar solicitudes globales.
-   [ ] Evaluaciones permite supervisar entregas globales y sus estados.
-   [ ] Estadísticas distingue correctamente reforzamiento y
    acompañamiento escolar.
-   [ ] Uso de IA y tokens muestra consumo, distribución y costos
    estimados.
-   [ ] Los módulos extensos tienen pantallas de detalle propias.
-   [ ] No existen scrolls internos dentro de tarjetas.
-   [ ] Se conserva la identidad visual y los elementos 3D.
-   [ ] La primera fase funciona con datos de demostración sin requerir
    backend real.

------------------------------------------------------------------------

## 16. Principio final

El administrador debe poder responder tres preguntas fundamentales desde
su panel:

1.  ¿Cómo están avanzando los estudiantes?
2.  ¿Cómo está funcionando el equipo docente?
3.  ¿Cuánto está consumiendo y costando la inteligencia artificial?

Todo el diseño y la navegación deben girar alrededor de esas tres
necesidades.
