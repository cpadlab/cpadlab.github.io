Durante los últimos meses, en TRC, he estado trabajando en una plataforma interna de ciberseguridad basada en agentes. No voy a entrar en nombres ni en detalles de producto: lo interesante de este artículo no es la plataforma, sino las decisiones de arquitectura que tuvimos que tomar cuando el sistema dejó de ser una prueba de concepto.

El objetivo inicial era concreto: automatizar auditorías de políticas EDR para liberar a los analistas de revisiones manuales repetitivas. Con el tiempo, el alcance creció hacia otros dominios de seguridad, calidad, SLA y veredictos. Y fue al crecer cuando apareció la lección principal: conectar un modelo a unas cuantas herramientas no basta para construir un sistema fiable.

La primera versión funcionaba. El problema es que funcionaba en pequeño.


## El problema: un agente con herramientas no es un sistema

![De un agente monolítico a un sistema basado en agentes.](/images/blog/architecture-of-an-agent-based-soc/01-evolution-es.jpeg)

*De un agente monolítico a un sistema basado en agentes.*

La primera aproximación fue la más directa: un modelo conectado mediante MCP (Model Context Protocol) a los tenants que había que auditar, acompañado de herramientas de búsqueda y utilidades internas.

Enseguida vimos el primer fallo. El modelo podía consultar políticas, pero no necesariamente sabía cómo auditarlas. Sin una referencia oficial ni un procedimiento estructurado, completaba los huecos con criterios que sonaban razonables, pero que no eran necesariamente los correctos.

Añadimos una base de conocimiento vectorial con documentación oficial y procedimientos reutilizables en forma de skills. Eso mejoró el criterio, pero no resolvió la escala. Una auditoría real puede implicar hasta 40 políticas por tenant y decenas de líneas base. Si una única sesión tiene que extraer la información, recuperar la referencia, evaluar cada política y consolidar el resultado, el contexto se satura, los tiempos se disparan y cualquier fallo intermedio obliga a repetir demasiado trabajo.

En ese punto evaluamos tres arquitecturas:

1. Un agente monolítico con todas las herramientas y todo el contexto. Sencillo al principio, frágil en cuanto crece el caso de uso.
1. Varios agentes independientes sin coordinador central. Reparten el trabajo, pero duplican consultas, pierden trazabilidad global y dificultan consolidar veredictos consistentes.
1. Una arquitectura jerárquica en la que un orquestador descompone el objetivo en un grafo de tareas acotadas, con dependencias explícitas y consolidación final.
Elegimos la tercera. No porque fuera la más sofisticada, sino porque era la única que atacaba a la vez el contexto, la concurrencia, la recuperación y la trazabilidad.


## La restricción que lo cambió todo: inferencia local

Al trabajar con configuraciones reales de seguridad, la primera restricción fue la privacidad. Reglas de prevención, identificadores de tenants y políticas internas no debían enviarse a APIs externas. El cómputo de IA tenía que ejecutarse en infraestructura interna.

Esa decisión resuelve una parte del problema, pero impone otra: en local no hay elasticidad infinita. Cada llamada innecesaria y cada prompt sobredimensionado compiten por la misma capacidad y generan colas.

Ahí abandonamos la idea de usar un único modelo grande para todo. Empezamos a asignar a cada fase el tamaño de modelo mínimo necesario:

- Los SLM se encargan de gran parte de la recopilación, normalización y llamadas a herramientas.
- Los LLM de razonamiento se reservan para contrastar evidencias con líneas base, evaluar calidad y generar veredictos.
- Las validaciones conocidas se resuelven con reglas deterministas, sin gastar inferencia.
- El analista humano interviene cuando hay ambigüedad, impacto o una acción sensible.
Además, ningún agente queda atado a un único endpoint. Puede tener varios modelos asignados con política de fallback. Si un servidor local se satura o devuelve un error tipificado —timeout, falta de capacidad, JSON inválido o respuesta truncada—, el runtime puede conmutar al siguiente modelo disponible sin abortar toda la misión.

La idea no es buscar el «modelo ganador». Es construir un sistema de enrutamiento en el que cada tarea reciba el nivel de inteligencia justo.


## Arquitectura por capas

![Arquitectura por capas: cada capa posee una responsabilidad.](/images/blog/architecture-of-an-agent-based-soc/02-layered-architecture-es.jpeg)

*Arquitectura por capas: cada capa posee una responsabilidad.*

La plataforma está construida con Python asíncrono y separa responsabilidades en cinco capas. La separación no es estética: evita acoplar acceso a datos, conocimiento, herramientas y orquestación, y permite aplicar controles distintos en cada punto.

| Capa | Responsabilidad |
|---|---|
| Acceso y aislamiento multi-tenant | Autenticación, permisos por tenant en cada petición y gestión cifrada de credenciales. |
| Herramientas e integración MCP | Pool de clientes, enrutamiento al tenant activo, detección de rotación de credenciales y registro de servidores MCP. |
| Conocimiento y skills | Ingesta documental, deduplicación, búsqueda vectorial en Qdrant y procedimientos reutilizables. |
| Orquestación | Planificación mediante runbooks y DAG, cola persistente, especialización de modelos y artefactos externos. |
| Observabilidad y seguridad | Trazabilidad, redacción de información sensible, clasificación de riesgo y políticas sobre herramientas. |

Esta estructura permite que un agente no tenga acceso directo a todo. Recibe una tarea, un conjunto limitado de herramientas, el contexto necesario y un alcance de tenant autorizado. Si algo falla, también sabemos en qué capa ha fallado.


## Dentro del orquestador: runbooks y DAG

![Orquestación de una misión como DAG de tareas acotadas.](/images/blog/architecture-of-an-agent-based-soc/03-dag-orchestration-es.jpeg)

*Orquestación de una misión como DAG de tareas acotadas.*

Cuando entra una solicitud de auditoría, un runbook traduce el objetivo en un DAG: un grafo acíclico dirigido de tareas con dependencias claras.

El flujo simplificado es este:

```text
Solicitud
  -> extracción y normalización
  -> comprobación de asignaciones
  -> recuperación de línea base
  -> auditoría por lotes
  -> consolidación y veredicto
```
En detalle:

1. Extracción: se consultan las políticas del tenant mediante MCP y se normalizan en un manifiesto.
1. Asignaciones: se verifican miembros y grupos de hosts en lotes acotados cuando la política lo requiere.
1. Línea base: se recupera de Qdrant la referencia oficial aplicable a cada tipo de política.
1. Auditoría por lotes: la evaluación se divide en lotes pequeños, actualmente de dos políticas, con un presupuesto acotado de caracteres.
1. Consolidación: se agregan hallazgos, puntuaciones y métricas de calidad o SLA.
El tamaño del lote no es un detalle menor. Si un lote falla por timeout, omisión de identificadores o salida truncada, el motor cae automáticamente a evaluación individual uno a uno. Así no se descarta una política solo porque el lote completo haya fallado.

Este patrón —fan-out, batch y fallback individual— nos permitió equilibrar velocidad y fiabilidad. Paralelizar sin control satura la infraestructura local; procesar todo secuencialmente hace el sistema demasiado lento. La arquitectura tiene que encontrar el punto intermedio y, sobre todo, recuperarse bien cuando se equivoca.


## Concurrencia, leases y recuperación ante fallos

![Leases, heartbeat y recuperación: la propiedad expira, el trabajo sobrevive.](/images/blog/architecture-of-an-agent-based-soc/04-leases-and-recovery-es.jpeg)

*Leases, heartbeat y recuperación: la propiedad expira, el trabajo sobrevive.*

Ejecutar agentes en paralelo sobre infraestructura local exige un planificador estricto. Nuestro dispatcher coordina las tareas mediante una cola persistente y leases renovables.

Un worker solo reclama una tarea cuando todas sus dependencias han terminado. El reclamo es atómico y genera un identificador único de ejecución con fecha de expiración. Mientras trabaja, el worker renueva el lease mediante heartbeats antes de que transcurra un tercio de su duración.

Si el proceso cae o se queda colgado, un bucle de recuperación detecta el lease caducado y reencola la tarea con backoff exponencial.

El caso delicado es qué ocurre si el lease expira mientras el worker original sigue vivo. Cada renovación comprueba el identificador de la tarea, el worker propietario y que el lease continúe vigente. Si otro worker ya reclamó la tarea, el rezagado pierde la propiedad y no puede seguir renovándola ni sobrescribir el estado.

A eso se suma que las tareas de extracción y auditoría están diseñadas para ser idempotentes, apoyadas en manifiestos y checkpoints. El objetivo es minimizar ejecuciones duplicadas e inconsistencias.

También hay estados intermedios explícitos. Una tarea puede ceder ejecución mientras espera a subtareas hijas generadas por fan-out, o pausarse si solicita una acción externa que requiere aprobación humana.

En este punto, el sistema deja de parecerse a un chatbot con herramientas. Se parece mucho más a un sistema distribuido.

Queda un caso límite que merece mención: el worker obsoleto. Si un worker pierde su lease, otro reclama la tarea y el primero termina tarde, ¿puede su escritura pisar el resultado bueno? En nuestro caso no, y no hizo falta un fencing token: toda escritura de cierre es condicional. Solo se aplica si coinciden el worker propietario, el estado en ejecución y un lease todavía vigente; si algo no cuadra, la actualización no modifica nada. El efecto es el mismo que busca el fencing, conseguido con un predicado en la propia escritura.


## Romper la ventana de contexto: artefactos y checkpoints

![El prompt lleva punteros, no la verdad operativa.](/images/blog/architecture-of-an-agent-based-soc/05-context-vs-artifacts-es.jpeg)

*El prompt lleva punteros, no la verdad operativa.*

En auditorías complejas, los artefactos intermedios pueden alcanzar un volumen equivalente a un millón de tokens. Pasar todo eso por el historial conversacional de un modelo local es inviable. Además, cualquier corte obligaría a repetir la extracción completa.

La solución fue sacar los datos pesados del contexto:

- Cada extracción genera un manifiesto idempotente vinculado a los parámetros normalizados de la consulta.
- Los payloads JSON completos se persisten en GridFS, fuera de la memoria del agente.
- Entre pasos del DAG circulan referencias ligeras; cada agente lee únicamente el bloque que necesita evaluar.
- El progreso se registra mediante checkpoints por misión y tarea.
Si una conexión se interrumpe o expira un lease, el sistema reanuda desde el último checkpoint válido sin repetir llamadas MCP ya completadas.

Esta decisión cambió la forma de pensar el contexto. El prompt no debe transportar la verdad operativa completa; debe transportar punteros, resúmenes y la información mínima para decidir el siguiente paso. La verdad vive en almacenamiento externo, inmutable y recuperable.


## LLMOps, observabilidad y seguridad de agentes

Operar agentes en ciberseguridad requiere controles sobre la propia IA, no solo sobre los sistemas auditados.

Alrededor del orquestador mantenemos una capa de LLMOps —idea y diseño de mi compañero [Daniel Lillo Barrado](https://www.linkedin.com/in/daniellillo/)— con registro asíncrono de trazas por ejecución y span, clasificación de riesgo de herramientas, redacción automática de secretos e información personal antes de persistir datos y comprobaciones deterministas sobre las trazas. Sin esa observabilidad, depurar agentes con modelos locales habría sido trabajar a ciegas.

También es posible reconciliar el estado de una misión con sus trazas y hacer replay de una llamada concreta sin reejecutar herramientas. Eso es fundamental para depurar: cuando un agente produce un resultado extraño, necesitas saber qué datos vio, qué skill aplicó, qué modelo respondió y qué herramienta se ejecutó.

La segunda capa es de seguridad y guardrails. Las políticas acotan qué herramientas puede invocar cada agente y dentro de qué tenant autorizado. No es lo mismo permitir una consulta de lectura que una acción que modifica un sistema. Cuanta más autonomía se concede, más explícitos deben ser los permisos, la trazabilidad y la aprobación humana.


## Una misión de principio a fin

Todo lo anterior suena bien en abstracto. Veamos cómo se comporta junto ante una misión concreta. El ejemplo es ilustrativo y está anonimizado, pero sigue el flujo real del sistema: una auditoría de políticas de endpoint de un tenant.

1. Solicitud. Un analista pide revisar las políticas de un tenant. La petición no lanza un prompt gigante: crea una misión persistida, con su runbook, su tenant y su trazabilidad desde el primer segundo.

2. Extracción. Una tarea de extracción, apoyada en herramientas MCP, obtiene las políticas y las guarda como artefactos inmutables con integridad verificada. Lo que viaja al resto de la misión no son los registros completos, sino un manifiesto con punteros a esos artefactos.

3. Descomposición. El orquestador expande el runbook en un DAG: una tarea de evaluación por lote de políticas, cada una con contexto acotado a su lote y a la línea base que le corresponde. Ninguna tarea ve todo el tenant; cada una ve exactamente lo que necesita para decidir.

4. Evaluación en paralelo. Los agentes especialistas evalúan sus lotes con modelos locales. Cada tarea reclama su lease, renueva con heartbeat y produce su propio artefacto de resultado. Si una tarea falla —un timeout del modelo, una salida que no valida—, se reintenta sola con backoff; el resto de la misión ni se entera.

5. Consolidación determinista. Cuando el DAG termina, la agregación no la hace otro modelo opinando sobre resúmenes: código determinista lee los artefactos de evaluación, empareja identificadores, calcula puntuaciones y detecta truncamientos. El modelo juzga casos; la aritmética la hace el sistema.

6. Informe. El resultado es un informe con hallazgos, evidencias enlazadas a los artefactos originales y métricas de la misión. Si un analista marca un resultado como incorrecto, ese feedback queda anclado a la fila exacta y alimenta la mejora de los agentes, sin reescribir el informe.

La diferencia con el agente monolítico no es que ahora haya más modelos. Es que cada fallo tiene un radio de impacto de una tarea, cada decisión tiene evidencia enlazada y cada paso puede reanudarse sin repetir la misión entera.


## Antes y después

Todavía no tenemos benchmarks comparativos formales de latencia o coste que podamos publicar. Lo que sí podemos describir son los resultados de diseño observados al migrar desde el enfoque monolítico:

| Antes | Después |
|---|---|
| Contexto único saturado | Ejecución fragmentada por DAG |
| Una sola sesión de análisis | Tareas acotadas con dependencias y fan-out |
| Dependencia de un único modelo | Especialización SLM/LLM y fallback multi-modelo |
| Artefactos completos en el prompt | Referencias ligeras y persistencia externa |
| Recuperación manual tras cortes | Leases renovables y checkpoints idempotentes |
| Herramientas conectadas sin criterio suficiente | Skills, conocimiento y validaciones deterministas |

La mejora no vino de un modelo concreto. Vino de repartir responsabilidades.


## Lecciones de ingeniería

La primera lección es que la inferencia local elimina el margen para el derroche. En la nube es fácil ocultar un mal diseño pagando más concurrencia o ventanas de contexto enormes. En infraestructura interna, cada prompt sobredimensionado bloquea la cola.

La segunda es que orquestar agentes es un problema de sistemas distribuidos, no solo de prompting. En cuanto hay paralelismo aparecen timeouts, leases caducados, reintentos y riesgo de doble ejecución. Sin reclamos atómicos, propiedad verificada e idempotencia, el sistema se vuelve frágil.

La tercera es que el estado pesado no pertenece a la ventana de contexto. Los agentes deben intercambiar referencias y resúmenes; los artefactos completos deben vivir fuera, con checkpoints que permitan reanudar.

La cuarta es que la observabilidad y los controles forman parte del diseño inicial. Poder inspeccionar trazas redactadas, clasificar el riesgo de cada herramienta y repetir un paso sin efectos secundarios es lo que permite operar agentes con tranquilidad.

Y la quinta es que la ventaja no está solo en el modelo. Está en las skills, los conectores, el conocimiento interno, la validación y la capacidad de orquestación que lo rodean.


## Limitaciones y trabajo pendiente

La plataforma sigue en evolución. Todavía estamos ajustando el límite óptimo de concurrencia con modelos locales, afinando políticas de reintento y ampliando la cobertura más allá del caso inicial.

También queda trabajo importante en medición. No basta con saber si el modelo acierta; hay que medir coste por auditoría o incidente, tiempo hasta el veredicto, porcentaje de casos resueltos sin escalado, reintentos, consistencia entre ejecuciones y tiempo de analista liberado.

Esa es probablemente la siguiente frontera: pasar de una arquitectura que funciona a una arquitectura que puede demostrar, con datos, cuánto cuesta y cuánto valor aporta cada decisión automatizada.


## Conclusión

Cuando empezamos, la pregunta parecía ser qué modelo debíamos utilizar. Con el tiempo, la pregunta cambió: qué arquitectura permite que varios modelos, skills, herramientas y personas trabajen juntos sin perder control.

Un solo modelo no bastaba porque el problema nunca fue solo de inteligencia. Era un problema de escala, contexto, concurrencia, privacidad, recuperación y gobierno.

La inteligencia central decide. Los agentes especializados ejecutan. Y la arquitectura es lo que hace que todo eso sea operable.
