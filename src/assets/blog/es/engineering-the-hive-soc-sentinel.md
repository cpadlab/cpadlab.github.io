# Por qué un solo modelo no bastaba: ingeniería detrás del Hive de SOC Sentinel

Este artículo documenta los retos de arquitectura, decisiones de diseño y cuellos de botella reales que estamos resolviendo al construir el **Hive**, el motor de orquestación de **SOC Sentinel**, una plataforma interna que desarrollamos en **TRC**.

Conviene aclarar algo desde el inicio: **SOC Sentinel es una plataforma interna de TRC y sigue en desarrollo activo**. No es un producto cerrado ni una arquitectura definitiva; iteramos sobre ella cada semana conforme ampliamos cobertura y ajustamos la concurrencia en infraestructura local.

El proyecto nació con un objetivo concreto: **automatizar auditorías de políticas EDR en CrowdStrike Falcon** —en especial *Prevention Policies*— para liberar a los analistas de revisiones manuales repetitivas. Hoy el alcance abarca también **ITP**, **Cloud**, auditorías de **Calidad**, **SLAs** y **Veredictos**, con la idea de seguir incorporando nuevos dominios.

---

## 1. El problema: por qué un único agente no bastaba

La primera versión funcional era directa: un modelo conectado mediante **MCP (Model Context Protocol)** a *tenants* de Falcon, acompañado de herramientas de búsqueda y utilidades internas. Enseguida quedó claro que **conectar herramientas no basta**: sin referencia oficial, el modelo inventaba criterios de auditoría. Añadimos entonces una base de conocimiento vectorial (**RAG**) con documentación oficial y procedimientos estructurados (**Skills**).

Aun así, al pasar a auditorías reales con **hasta 40 políticas por *tenant* y decenas de *baselines***, el enfoque de un único agente se rompía. Al evaluar cómo escalar el sistema, analizamos tres alternativas arquitectónicas:

1. **Un agente monolítico con todas las herramientas y todo el contexto:** sencillo al principio, pero inviable en cuanto crecen las políticas; la ventana de contexto se satura, los tiempos se disparan y un fallo a mitad de sesión obliga a repetir todo.
2. **Varios agentes independientes sin coordinador central:** reparten trabajo, pero pierden trazabilidad global, duplican consultas a la API y dificultan consolidar veredictos consistentes.
3. **Una arquitectura jerárquica basada en DAGs y *Runbooks*:** un orquestador descompone cada auditoría en un grafo acíclico dirigido (DAG) de tareas acotadas con dependencias explícitas, ejecución paralela controlada y consolidación final.

Optamos por la tercera vía. Así nació el **Hive**.

---

## 2. Inferencia local con prioridad en la privacidad

Al auditar configuraciones reales de seguridad, la primera restricción fue no enviar datos sensibles —reglas de prevención, identificadores de *tenants* o políticas internas— a APIs externas en la nube. Todo el cómputo de IA corre en **infraestructura interna de TRC**.

Esa decisión resuelve la parte de privacidad, pero impone una regla de hierro: **en local no hay elasticidad infinita**. Cada llamada innecesaria y cada *prompt* sobredimensionado compiten por la misma capacidad de cómputo y generan colas.

Eso nos llevó a abandonar la idea de usar un único modelo grande para todo. En nuestras pruebas y desarrollo hemos evaluado distintas familias —entre ellas **Qwen 3**, **Gemma 4-26B-A4B** (llegando a ejecutarlo en CPU), **Kimi**, **LLaVA** y **SLMs especializados en ciberseguridad**— no tanto para buscar un «modelo ganador», sino para **asignar a cada fase el tamaño de modelo mínimo necesario**.

---

## 3. Una arquitectura por capas para operaciones autónomas

La plataforma corre en Python asíncrono y separa responsabilidades en cinco capas para evitar acoplar acceso a datos, conocimiento, herramientas y orquestación:

1. **Capa de acceso y aislamiento multi-*tenant*:** autenticación, verificación de permisos por *tenant* en cada petición y gestión cifrada de credenciales.
2. **Capa de herramientas e integración MCP:** *pool* de clientes para Falcon con detección de rotación de credenciales, enrutamiento dinámico al *tenant* activo y registro de servidores MCP externos.
3. **Capa de conocimiento y *Skills*:** ingesta documental con deduplicación, búsqueda vectorial en **Qdrant** para recuperar *baselines* y *Skills* con ejecución aislada en contenedor.
4. **Capa de orquestación (Hive):** planificación por *Runbooks* en DAG, cola persistente de tareas, especialización de modelos y almacenamiento externo de artefactos.
5. **Capa transversal de observabilidad y seguridad:** trazabilidad de ejecuciones, redacción automática de información sensible y políticas de control sobre herramientas.

![Flujo de ejecución global de SOC Sentinel](/images/blog/engineering-the-hive-soc-sentinel/01-execution-flow-es.jpeg)

![Arquitectura modular por capas y escala operativa](/images/blog/engineering-the-hive-soc-sentinel/02-architecture-stack-es.jpeg)

---

## 4. Dentro del Hive: orquestación DAG y especialización de modelos

Cuando entra una solicitud de auditoría, un *Runbook* traduce el objetivo en un **DAG de tareas acotadas** con dependencias claras:

1. **Extracción (`extract`):** consulta las políticas del *tenant* vía MCP y las normaliza en un manifiesto.
2. **Asignaciones (`assignments`):** verifica miembros y grupos de hosts en lotes acotados cuando la política lo requiere.
3. **Referencia (`baseline`):** recupera de Qdrant la línea base oficial aplicable a cada tipo de política.
4. **Auditoría por lotes (`fan-out` → `batch` → *fallback* 1-a-1):** divide la evaluación en lotes pequeños de **2 políticas** (con un presupuesto acotado de caracteres). Si un lote falla por *timeout*, omisión de identificadores o salida truncada, el motor cae automáticamente a **evaluación individual 1-a-1** para no descartar ninguna política.
5. **Consolidación y veredictos:** agrega hallazgos, puntuaciones y métricas de calidad o SLA.

### Especialización SLM vs. LLM y *fallback* multi-modelo

Al escalar el flujo detectamos un desperdicio evidente: usar modelos pesados para tareas mecánicas (formatear parámetros o lanzar llamadas MCP) bloqueaba la cola durante minutos.

Por eso separamos el enrutamiento por rol:
- **SLMs (*Small Language Models*):** ejecutan prácticamente toda la recopilación de datos, normalización y llamadas a herramientas MCP.
- **LLMs de razonamiento:** se reservan para el análisis contra *baselines*, evaluación de calidad, SLAs y generación de veredictos.

Además, ningún agente queda atado a un único *endpoint*: puede tener **varios modelos asignados con política de *fallback***. Si un servidor local se satura o devuelve un error tipificado (*timeout*, falta de capacidad, JSON inválido o respuesta truncada), el *runtime* conmuta al siguiente modelo disponible para absorber la carga sin abortar la misión.

![Grafo DAG del Hive y enrutamiento SLM vs LLM](/images/blog/engineering-the-hive-soc-sentinel/03-hive-dag-models-es.jpeg)

---

## 5. Concurrencia, *leases* y recuperación ante fallos

Ejecutar agentes en paralelo sobre infraestructura local con capacidad finita exige un planificador estricto. Nuestro *dispatcher* coordina las tareas mediante **cola persistente y *leases* renovables**:

- **Reclamo atómico:** un *worker* solo toma una tarea cuando todas sus dependencias han terminado y adquiere la propiedad de forma atómica con un identificador único de ejecución y fecha de expiración del *lease*.
- **Renovación por *heartbeats*:** mientras trabaja, el *worker* renueva su *lease* antes de que transcurra un tercio de su duración. Si el proceso cae o se queda colgado, un bucle periódico de recuperación detecta el *lease* caducado y reencola la tarea con *backoff* exponencial.
- **Qué pasa si un *lease* expira mientras el *worker* original sigue vivo:** cada renovación comprueba no solo el identificador de la tarea, sino también el **identificador del *worker* propietario y que el *lease* siga vigente**. Si el *lease* ya caducó y otro *worker* reclamó la tarea, el *worker* rezagado pierde la propiedad y no puede seguir renovándola ni sobrescribir el estado. Sumado a que las tareas de extracción y auditoría están diseñadas de forma **idempotente** (apoyadas en manifiestos y *checkpoints*), se minimiza el riesgo de ejecuciones duplicadas o inconsistencias.
- **Estados intermedios explícitos:** una tarea puede ceder ejecución mientras espera a subtareas hijas que ella misma generó (*fan-out*) o pausarse si solicita una acción externa que requiere aprobación humana.

![Ciclo de vida del Dispatcher, leases y recuperación ante fallos](/images/blog/engineering-the-hive-soc-sentinel/04-dispatcher-leases-es.jpeg)

---

## 6. Rompiendo la ventana de contexto: artefactos y *checkpoints*

En auditorías complejas —combinando hasta 40 políticas, asignaciones de grupos y decenas de *baselines*—, **los artefactos intermedios pueden alcanzar hasta 1.000.000 de tokens**. Pasar ese volumen en el historial conversacional de un modelo local es inviable, y cualquier corte de red obligaría a repetir toda la extracción contra Falcon.

Para resolverlo sacamos los datos pesados del contexto conversacional:

- **Manifiestos idempotentes:** cada extracción genera un identificador determinista vinculado a los parámetros normalizados de la consulta.
- **Almacenamiento externo en GridFS:** los *payloads* JSON completos se persisten de forma inmutable fuera de la memoria del agente. Entre pasos del DAG, los agentes solo intercambian **referencias ligeras** y leen únicamente el bloque que necesitan evaluar.
- **Reanudación con *checkpoints*:** el progreso queda registrado por misión y tarea. Si una conexión se interrumpe o expira un *lease*, el sistema reanuda desde el último *checkpoint* válido sin repetir llamadas MCP ya completadas.

![Comparativa de huella en contexto y persistencia externa con GridFS y checkpoints](/images/blog/engineering-the-hive-soc-sentinel/05-artifacts-context-scale-es.jpeg)

---

## 7. LLMOps, observabilidad y seguridad de agentes

Operar agentes autónomos en un entorno de ciberseguridad requiere visibilidad y controles sobre la propia IA, no solo sobre los sistemas auditados. Alrededor del Hive mantenemos dos capas transversales:

- **LLMOps interno:** registro asíncrono de trazas por ejecución y *span*, clasificación de riesgo de herramientas, **redacción automática de secretos e información personal** antes de persistir datos, comprobaciones deterministas sobre trazas, reconciliación entre el estado de la misión y sus trazas, y capacidad de hacer ***replay* de una llamada concreta** sin re-ejecutar herramientas.
- **Seguridad y *guardrails*:** controles de ejecución y políticas que acotan qué herramientas puede invocar cada agente y dentro de qué alcance de *tenant* autorizado.

---

## 8. Resultados de diseño, lecciones de ingeniería y limitaciones actuales

Todavía no contamos con *benchmarks* comparativos formales de latencia o coste publicados; lo que sigue resume los **resultados de diseño** observados al migrar desde un enfoque monolítico hacia el Hive:

| Antes (Enfoque monolítico) | Después (Arquitectura Hive) |
| --- | --- |
| Contexto único saturado | Ejecución fragmentada por DAG |
| Una sola sesión de análisis | Tareas acotadas con dependencias y *fan-out* |
| Dependencia de un único modelo | Especialización SLM/LLM y *fallback* multi-modelo |
| Artefactos completos en el *prompt* | Referencias ligeras + persistencia en GridFS |
| Recuperación manual tras cortes | *Leases* renovables y *checkpoints* idempotentes |

### Lecciones de ingeniería construyendo sistemas autónomos de IA

1. **La inferencia local elimina el margen para el derroche:** en la nube es fácil ocultar un mal diseño pagando más concurrencia o ventanas enormes. En infraestructura interna, cada *prompt* sobredimensionado bloquea la cola. Dividir en lotes de 2 políticas y mover tareas mecánicas a SLMs nació directamente de esa restricción.
2. **Orquestar es un problema de sistemas distribuidos, no solo de *prompting*:** en cuanto hay paralelismo, aparecen *timeouts*, *leases* caducados, reintentos y riesgo de doble ejecución. Sin reclamos atómicos, propiedad verificada por *worker* e idempotencia, un sistema multi-agente se vuelve frágil.
3. **El estado pesado no pertenece a la ventana de contexto:** con artefactos que llegan al millón de tokens, el *prompt* debe transportar punteros y resúmenes; la verdad operativa tiene que vivir en almacenamiento externo y *checkpoints*.
4. **La observabilidad y los controles son parte del diseño inicial:** poder inspeccionar trazas redactadas, clasificar el riesgo de cada herramienta y repetir un paso sin efectos secundarios es lo que permite depurar agentes en producción con tranquilidad.

### Limitaciones y estado actual

**SOC Sentinel** sigue siendo una plataforma interna de **TRC** en evolución constante. A día de hoy seguimos ajustando el límite óptimo de concurrencia con SLMs en hardware local, afinando políticas de reintento y ampliando la cobertura de auditorías más allá de EDR hacia calidad, SLAs y nuevos dominios.
