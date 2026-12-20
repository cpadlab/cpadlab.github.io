# De llamadas MCP a programas Python: construyendo CodeModePy

Un agente necesita revisar un directorio con un servidor MCP de filesystem: listar los archivos, leer los que interesan y contar cuántos contienen una marca. Con el enfoque habitual, cada paso es una llamada del modelo: genera los argumentos, espera la respuesta, interpreta el resultado y decide qué hacer a continuación. La lógica que coordina las herramientas vive en el prompt, y cada resultado intermedio vuelve al contexto aunque al modelo solo le importe la respuesta final.

El problema no es MCP. Es dónde vive esa lógica de coordinación.

## De llamadas sueltas a Code Mode

![Llamadas MCP sueltas frente a un programa Python](/images/blog/code-mode-py/01-tool-calls-vs-code-mode-es.jpeg)

Cloudflare puso nombre a la alternativa: Code Mode. En lugar de darle al modelo una lista de herramientas para que las invoque de una en una, le das una API de código. El modelo escribe un programa corto que llama a esas herramientas como funciones, con variables, bucles y condicionales, y ese programa se ejecuta en un entorno aislado. Las llamadas a herramientas cruzan de vuelta al anfitrión, que es quien mantiene la conexión y las credenciales.

En la implementación de Cloudflare el código del modelo es TypeScript y se ejecuta en un aislado V8 nuevo por ejecución, sin sistema de archivos, sin variables de entorno y sin red salvo concesión explícita. Es un diseño muy limpio, y es TypeScript porque su plataforma es JavaScript.

Gran parte del ecosistema de agentes, sin embargo, vive en Python: los SDK, los frameworks, la gente que entrena y evalúa modelos pequeños en local. Si tu agente es Python, Code Mode en TypeScript te obliga a montar un segundo runtime solo para ejecutar el código que genera el modelo. Quería llevar el mismo modelo al ecosistema Python, y de ahí nace CodeModePy.

Con Code Mode, la tarea del principio deja de ser una conversación y pasa a ser un programa:

```python
listing = list_directory(path=".")
entries = listing["content"].splitlines()
result = {"count": len(entries), "sample": entries[:5]}
```

Las llamadas MCP no desaparecen. Lo que desaparece es la necesidad de que el modelo intervenga en cada paso intermedio: expresa el flujo una vez, el programa lo ejecuta y solo vuelve el resultado.

## Construir CodeModePy: tres responsabilidades separadas

La primera decisión fue separar tres cosas que suelen mezclarse: generar la API, enlazarla a una conexión y ejecutar código. Cada una tiene su capa, y esa separación permite usar la librería sin modelo de por medio, como generador de clientes MCP tipados para aplicaciones Python convencionales.

### Generación: de JSON Schema a interfaces Python

![De esquema MCP a una API Python tipada](/images/blog/code-mode-py/02-mcp-to-python-es.jpeg)

CodeModePy se conecta a servidores MCP por stdio o por Streamable HTTP, lee sus herramientas y genera un módulo Python normal: una función asíncrona por herramienta, con parámetros keyword-only tipados desde el JSON Schema, documentación tomada de las descripciones del servidor y tipo de retorno generado cuando el servidor publica esquema de salida.

Dos detalles resultaron importar más de lo previsto. El primero es que la mayoría de servidores MCP definen sus objetos en línea, sin `$defs`, así que sin trabajo extra los parámetros complejos degradan a `list[dict[str, Any]]`. El conversor sintetiza TypedDict con nombre para esos objetos, conservando las claves originales del servidor en el payload aunque el nombre Python sea snake_case. El segundo es el determinismo: regenerar el módulo de un servidor que no ha cambiado produce exactamente el mismo archivo, byte a byte. Eso permite versionar el código generado y revisarlo en diffs como cualquier otro archivo del repositorio, en lugar de tratarlo como un artefacto efímero dentro del prompt.

Probarlo es un comando:

```bash
pip install codemodepy
pycodemode generate --command "npx -y @modelcontextprotocol/server-filesystem ." --output filesystem_api.py
```

### Binding: separar la definición de la conexión

![Proceso anfitrión, broker y runtime de ejecución](/images/blog/code-mode-py/03-host-and-runtime-es.jpeg)

Las funciones generadas reciben el cliente como primer argumento, así que pueden usarse directamente en código Python normal. Para ejecutar programas de un modelo, el binding las enlaza a una conexión viva y las expone como funciones sin cliente, en asíncrono o con una fachada síncrona que esconde el bucle de eventos en su propio hilo. La conexión y las credenciales permanecen en el proceso anfitrión: el código ejecutado no necesita recibirlas, porque sus llamadas pasan por esa conexión.

### Ejecución: tres estrategias, garantías distintas

![Tres ejecutores con garantías de aislamiento distintas](/images/blog/code-mode-py/04-executors-es.jpeg)

Python no tiene un equivalente ligero a los aislados V8, y llamar sandbox a un `exec` con builtins recortados es como se producen los incidentes. Por eso hay tres ejecutores y la documentación dice qué protege cada uno:

- **En proceso**, con validación AST, builtins restringidos y timeout. Es contención para código cooperativo, no una frontera de seguridad frente a código hostil.
- **Monty**, el intérprete restringido de Pydantic escrito en Rust: ejecuta un subconjunto de Python, sin acceso directo a filesystem, red ni entorno, con límites obligatorios de tiempo y memoria. Las llamadas a herramientas se delegan al anfitrión.
- **Subproceso CPython desechable**, Python completo confinado por el sistema operativo: bubblewrap en Linux, Seatbelt en macOS y Job Objects en Windows, estos últimos con límites de recursos pero sin el aislamiento de filesystem y red de los otros entornos. Un broker en el anfitrión valida cada llamada, puede pedir aprobación humana por herramienta, redacta patrones de secretos de forma best-effort y limita el presupuesto total de bytes y de llamadas.

Y lo que ningún sandbox resuelve: si expones una herramienta destructiva con credenciales amplias, el código del modelo puede usarla. El aislamiento protege el anfitrión del código, no las herramientas del modelo. De ahí el hook de aprobación y la recomendación de credenciales de mínimo privilegio.

## Lo que hubo que hacer bien: el tracer que pisaba a coverage

![Ejecución completa de un programa escrito por un modelo](/images/blog/code-mode-py/05-end-to-end-es.jpeg)

La suite pasaba en mi máquina con Python 3.14 y cobertura del 100%, y el CI falló en 3.11, 3.12 y 3.13 con trece líneas del sandbox sin cubrir. No faltaban tests: el ejecutor en proceso instala su propio tracer con `sys.settrace` para imponer el timeout, y al hacerlo pisaba el tracer que coverage usa en esas versiones, dejando ciegas las líneas que se ejecutaban dentro. En 3.14 coverage usa `sys.monitoring` y el problema era invisible.

El arreglo fue encadenar el tracer anterior en lugar de sustituirlo, filtrando los frames sintéticos del sandbox para que el timeout siga cortando en bucles apretados, y formatear los errores después de restaurar el tracer original. Es el tipo de bug que solo aparece cuando ejecutas la misma suite en cuatro versiones de Python con la puerta de cobertura al 100%, y es la razón de que esa puerta exista en el CI: no como trofeo, como detector.

## Cuándo usaría Code Mode, y cuándo no

Lo usaría cuando la tarea combina varias herramientas con lógica entre medias: filtrar, cruzar resultados, repetir una operación sobre una lista. Ahí el programa ahorra idas y vueltas al modelo y saca los resultados intermedios del contexto. También usaría solo la generación, sin ejecución, cuando quiero un cliente MCP tipado y revisable en una aplicación Python normal.

No lo usaría para una sola llamada simple, donde el programa es ceremonia sin beneficio, ni expondría herramientas destructivas a código de un modelo sin hook de aprobación y credenciales acotadas, por muy aislado que esté el ejecutor. Monty cuando el subconjunto de Python basta y quiero aislamiento fuerte con poco coste; subproceso cuando necesito CPython completo y acepto las diferencias de confinamiento entre plataformas; en proceso solo para código de confianza.

## Estado

CodeModePy 0.1.0 está publicado en [PyPI](https://pypi.org/project/codemodepy/), requiere Python 3.11 o superior y el ejecutor Monty viene como extra opcional, `pip install "codemodepy[monty]"`. El [repositorio](https://github.com/cpadlab/pycodemode) incluye ejemplos ejecutables de generación, binding y ejecutores, la política de seguridad con las garantías exactas de cada ejecutor, y publicación por trusted publishing desde GitHub Actions. La CI exige cobertura del 100% en Python 3.11 a 3.14.

Es una primera versión, pero no un prototipo: está probada contra servidores MCP reales. Lo siguiente es escuchar qué echa en falta la gente que lo pruebe.
