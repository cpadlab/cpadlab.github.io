# Code Mode con números reales: el mismo modelo, ocho veces menos tokens

Un agente tiene que decirme qué hosts llevan más de 48 horas sin reportar y además tienen alguna detección abierta. Son dos consultas y un cruce. Llamando herramientas una a una, tardó 17 minutos y 31 segundos, consumió 506.900 tokens y no entregó la lista. Escribiendo un programa, 2 minutos y 3 segundos, 35.200 tokens y la respuesta.

El modelo era el mismo. Lo que cambió fue dónde vivía la lógica que coordina las herramientas.

Hace poco conté cómo construí [CodeModePy](https://cpadlab.github.io/posts/py-code-mode), una librería que lleva Code Mode a Python. Desde entonces he aplicado esa idea en un proyecto interno de TRC: una plataforma de automatización con un sistema Hive de agentes de IA, modelos locales pequeños y mucho contexto por tarea. Conviene precisarlo: en la plataforma apliqué el concepto, no el runtime de la librería. La imagen de ejecución es Python 3.14 sin dependencias de terceros; el proxy y el transporte están implementados en el runner.

---

## El problema: el modelo hace de fontanero

Con tool calls, cada resultado vuelve al contexto. El modelo lo lee, razona, pide la siguiente llamada y vuelve a empezar. La paginación, la agregación, el cruce y el conteo ocurren razonando sobre texto, a veces truncado.

En una de las misiones, una sola extracción devolvió 551.000 caracteres al contexto. Con una ventana de 256k, le estamos pidiendo al modelo que sea paginador, hoja de cálculo y base de datos, además de razonar.

La plataforma ya tenía formas de contenerlo, como agentes especializados y artefactos para guardar resultados fuera del contexto. Aun así, todo seguía pasando por el modelo, llamada a llamada.

![Con tool calls cada resultado vuelve al modelo; con Code Mode solo vuelve el resultado calculado](/images/blog/code-mode-real-numbers/03-tool-calls-vs-code-mode-es.jpeg)


Code Mode cambia el reparto. El modelo escribe un programa Python contra una API tipada generada desde el catálogo de herramientas. El programa pagina, filtra, cruza y cuenta; al modelo vuelve el resultado ya calculado. Simplificado y con nombres ficticios, el cruce anterior tiene esta forma:

```python
stale = search_hosts(last_seen_before=cutoff(hours=48))
open_by_host = count_open_detections(group_by="hostname")

result = [
    {"host": h.name, "open": open_by_host[h.name.lower()]}
    for h in stale
    if h.name.lower() in open_by_host
]
```

---

## Cómo lo medí

Cinco misiones reales contra el mismo tenant, con el mismo modelo local (un Qwen de 27B cuantizado), el mismo texto exacto y un chat nuevo por misión:

1. Resumen del tenant: hosts, detecciones abiertas por severidad y las más recientes.
2. Detecciones abiertas medias y altas por host, cruzadas con el inventario de software.
3. Siete días de detecciones por día y severidad, con su tendencia.
4. Hosts que no reportan y tienen detecciones abiertas.
5. Comparación de esta semana con la anterior por severidad.

Antes de los números, tres matices que cambian cómo leerlos:

- **No es un laboratorio.** Entre una pasada y otra entraron reparaciones del sistema que el propio benchmark destapó. Se compara la plataforma antes y después, no el mecanismo aislado.
- **La pasada de Code Mode es la final.** Las corridas de desarrollo, en las que encontré y arreglé fallos, no están en los totales.
- **Los datos estaban vivos.** Las ventanas temporales y algunas definiciones de estado difieren entre pasadas, así que comparo coste y calidad de la respuesta, no las cifras absolutas de detecciones.

---

## Antes y después

![Tiempo, tokens y tareas con tool calls y con Code Mode](/images/blog/code-mode-real-numbers/01-totals-es.jpeg)


| Misión | Tool calls | Code Mode |
|---|---|---|
| Resumen del tenant | 7 min 39 s · 485,5 k · 6 tareas | 1 min 36 s · 32,1 k · 1 tarea |
| Detecciones por host | 21 min 7 s · 861,7 k · 7 tareas · parcial | 7 min 56 s · 85,2 k · 2 tareas · parcial |
| Serie de 7 días | 7 min 10 s · 143,7 k · 2 tareas · congelada | 5 min 2 s · 66,6 k · 2 tareas |
| Hosts sin reportar | 17 min 31 s · 506,9 k · 6 tareas · sin respuesta | 2 min 3 s · 35,2 k · 1 tarea |
| Comparación semanal | 5 min 14 s · 198,1 k · 3 tareas | 3 min 14 s · 47,9 k · 1 tarea |
| **Total** | **~59 min · 2,20 M · 24 tareas** | **19 min 51 s · 267 k · 7 tareas** |

Unas tres veces menos tiempo y unas ocho veces menos tokens. Con tool calls, dos misiones terminaron con una respuesta útil completa; con Code Mode, cuatro, más una parcial.

![Tokens consumidos en cada una de las cinco misiones](/images/blog/code-mode-real-numbers/02-tokens-by-mission-es.jpeg)


### Lo que pasaba con tool calls

El resumen del tenant, la misión más simple, necesitó 6 tareas. Un agente sin permiso para la herramienta de hosts, tres totales engañosos por la precedencia del filtro de búsqueda y el mismo conteo repetido. Las tres tareas que intentaron contar por severidad sumaron el 68 % de los tokens.

El cruce por host pidió tres aprobaciones humanas para operaciones de **lectura**. La serie de siete días quedó esperando una reconciliación manual por una llamada que ni siquiera había pasado la validación de parámetros. Y en los hosts sin reportar, el cruce nunca tuvo datos válidos de ambos lados.

La comparación semanal fue la corrida más limpia, y aun así costó 198.100 tokens para doce conteos.

### Lo que cambió con Code Mode

En el resumen del tenant, un solo programa en una sola ronda obtuvo hosts, severidades y detecciones recientes. La tarea en sí costó 5.300 tokens; el resto de los 32.100 fue, por diferencia, planificación y síntesis.

El cruce de hosts se resolvió en una tarea: 89 hosts sin reportar, 10 con detecciones abiertas y 4 en la intersección.

La serie de siete días terminó con la ventana verificada contra los datos y el día en curso excluido. La comparación semanal declaró que la semana estaba incompleta y normalizó por día.

---

## Lo que tuve que acertar: un error que parecía un cero

Code Mode no salió bien a la primera, y los fallos más interesantes fueron silenciosos.

En el cruce de hosts, los primeros programas usaron un filtro de fecha con una sintaxis que no era válida. La API devolvió un error, el programa lo convirtió en **cero hosts** y siguió. El detector de incoherencias saltó, pero la corrección repitió el mismo filtro porque el error nunca llegó al modelo. Esa corrida acabó entregando el resultado, con tres tareas fallidas por el camino: 12 minutos y 15 segundos y 141.900 tokens. Tras inyectar una referencia temporal determinista y corregir el contrato de fechas, la misma misión quedó en una tarea, con idéntico resultado.

La serie de siete días falló de otra forma. Una primera versión respondió con seguridad un total de 6.652 detecciones. Al revisar las marcas de tiempo, la serie abarcaba unos cien días, no siete. El programa había pedido una ventana y nadie había comprobado que se aplicara.

De ahí salió la regla que hoy guía el diseño: **el modelo propone, el sistema verifica y, cuando no puede verificar, debe decirlo**.

- La ventana temporal se contrasta con las fechas que devuelven los datos.
- Un error de herramienta no puede disfrazarse de resultado vacío.
- Los artefactos se guardan completos y se leen por páginas acotadas.
- Una síntesis hecha sobre una vista truncada no puede presentarse como autoritativa.

Que un programa se ejecute sin excepciones no dice nada sobre si responde a la pregunta.

![El modelo propone y el sistema verifica](/images/blog/code-mode-real-numbers/05-model-proposes-system-verifies.jpeg)


---

## Ejecutar código generado sin fiarse de él

CodeModePy ofrece tres ejecutores (en proceso, Monty y subproceso de CPython), cada uno con garantías distintas. En la plataforma la elección fue otra: cada programa corre en un **contenedor Docker efímero**, sin red, sin credenciales ni variables de entorno, con el sistema de archivos en solo lectura, usuario sin privilegios, capacidades retiradas y límites de memoria, CPU y procesos. Si Docker no está disponible, no se ejecuta nada en el host.

![El programa corre aislado y cada llamada pasa por una pasarela en el backend](/images/blog/code-mode-real-numbers/04-sandbox-es.jpeg)


El programa solo ve las operaciones que el agente tiene permitidas. Antes de ejecutarlo, un validador bloquea imports fuera de una lista corta, builtins peligrosos y operaciones no autorizadas. Después, cada llamada pasa por una pasarela en el backend que comprueba presupuesto, tenant y si es de lectura o de escritura. Lo desconocido se trata como escritura, y escribir siempre exige confirmación humana, ligada al hash del programa y con caducidad de diez minutos.

El límite hay que decirlo claro: **el validador no es una frontera de seguridad fuerte por sí solo**. La frontera real es el contenedor endurecido y una pasarela que no se fía del programa. Las credenciales se quedan en el backend. El programa pide; la plataforma decide.

---

## Lo que sigue sin funcionar

La misión de detecciones por host es **parcial en las dos pasadas**. Con Code Mode el total de 185 detecciones abiertas medias y altas queda declarado, pero la agregación por host devuelve vacío y no hay desglose ni cruce con el software instalado. La síntesis lo dice, con un 45 % de confianza, en lugar de inventar hosts. El detector de incoherencias, en cambio, no saltó ante 185 detecciones y cero hosts.

Mi hipótesis principal es que buena parte de esas detecciones no tienen hostname, pero no está verificada. En una corrida de desarrollo anterior, el sistema repitió la misma tarea cuatro veces ante ese vacío, durante 23 minutos. Falta un límite de reintentos y una estrategia distinta: extraer registros por lotes, ver qué campos traen y agrupar en local.

Tampoco está todo resuelto en las misiones que sí terminan:

- En la serie de siete días, solo 66 de 435 detecciones tenían severidad clasificada en la escala usada. La tendencia por severidad describe ese subconjunto.
- El análisis de esa serie volvió a consultar la fuente en vez de leer el artefacto de la extracción.
- En la comparación semanal, la síntesis afirmó que una proporción era del 92,6 % en ambas semanas. En la anterior era del 83,1 %.

Las cifras las calculaba bien el programa. La interpretación sigue pasando por el modelo y todavía puede equivocarse.

---

## Cuándo usaría Code Mode y cuándo no

Lo usaría cuando la tarea combina varias herramientas con lógica en medio: paginar, filtrar, cruzar fuentes o agregar. Para una sola llamada simple, el programa es ceremonia. Y no lo pondría a ejecutar sin un aislamiento real, permisos mínimos y aprobación para escribir: el sandbox protege al host del código, pero no protege tus datos de una herramienta demasiado poderosa.

---

## Conclusiones

Code Mode no hace al modelo más listo. Le quita trabajo que no debería hacer razonando y se lo da a código que se puede leer, ejecutar y verificar. En este benchmark, eso supuso pasar de 2,20 millones de tokens a 267.000 y de misiones congeladas a misiones que terminan.

También cambió la clase de problema. Quedan un campo que no agrega, una escala de severidad por cerrar y un porcentaje mal interpretado: errores de datos y de interpretación que ahora puedo ver. Ejecutar no es verificar. El modelo propone, el sistema verifica y, cuando no puede verificar, debe decirlo. El siguiente paso es la misión que sigue a medias.
