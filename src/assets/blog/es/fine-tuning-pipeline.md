# Cuando el RAG se queda corto: ingeniería, errores y realidad detrás de Fine Tuning Pipeline

Últimamente parece que la respuesta por defecto a cualquier problema con documentación interna es montar un **RAG**: troceas PDFs, generas embeddings, los metes en una base de datos vectorial y cruzas los dedos para que el *top-k* recupere los párrafos correctos.

Funciona muy bien para buscar datos concretos, pero en varios casos reales el RAG se me empezó a quedar pequeño. Hay preguntas donde el conocimiento no vive en un único fragmento, sino repartido entre varias secciones, o donde necesitas que el modelo interiorice **un vocabulario, una estructura o una forma de razonar** a la que los vectores simplemente no terminan llegando.

Por eso decidí montar **[Fine Tuning Pipeline (`ft-pipeline`)](https://github.com/cpadlab/ft-pipeline)**: un toolkit en Python para adaptar **Small Language Models (SLMs)** en local —desde el PDF en bruto hasta el despliegue en Ollama— sin depender de scripts sueltos ni de APIs externas en inferencia. Este artículo cuenta la arquitectura que construí, las cosas buenas, las malas y las horas que me costó conseguir que el modelo respondiera bien a dos simples preguntas.

---

## 1. Por qué un SLM y dónde empieza a cojear el RAG

Un sistema RAG clásico depende de que la consulta del usuario comparta suficiente cercanía semántica con el fragmento exacto donde está la respuesta. Cuando eso falla —porque la pregunta usa términos distintos, porque la respuesta requiere sintetizar reglas dispersas por todo el documento o porque el *chunking* cortó el contexto— el modelo recibe piezas incompletas o ruido.

Un **SLM adaptado mediante fine-tuning** (`<= 4.5B` parámetros, ejecutándose en local) resuelve otro ángulo del problema:

- **Conocimiento en los pesos, no solo en el prompt:** el modelo aprende patrones del dominio durante el entrenamiento en lugar de depender únicamente de los 4 o 5 fragmentos que entren en la ventana de contexto.
- **Privacidad y coste cero por token en local:** una vez entrenado y exportado a Ollama, la inferencia corre en tu propia máquina sin enviar documentación sensible fuera.
- **Latencia predecible:** al ser modelos compactos (`0.5B` a `3B`–`4B`), responden rápido incluso en hardware modesto.

![Comparativa entre recuperación RAG y un SLM adaptado con QLoRA](/images/blog/fine-tuning-pipeline/01-rag-vs-slm-es.jpeg)

Eso sí, sobre el papel suena limpio. En la práctica, pasar de la idea a un modelo funcionando en local me dio bastante más guerra de la que esperaba.

---

## 2. La ingeniería detrás de `ft-pipeline`

Para no acabar con un cuaderno de Jupyter imposible de mantener, separé el proyecto en dos grandes bloques y una capa de orquestación (`SLMPipelineOrchestrator`) con configuración tipada mediante **Pydantic** y un CLI propio (`ft`).

![Arquitectura interna de ft-pipeline en cinco etapas](/images/blog/fine-tuning-pipeline/02-pipeline-architecture-es.jpeg)

### Fase 1: De PDFs rotos a un dataset conversacional (`ft.datasets`)

Esta parte está dividida en tres piezas independientes:

1. **Ingesta consciente del layout (`PDFIngestor`):** usando **PyMuPDF**, no me limité a volcar texto plano. El ingestor mide el tamaño de fuente relativo (`heading_size_ratio = 1.12`) para detectar encabezados, filtra etiquetas aisladas de diagramas y reconstruye párrafos partidos entre líneas o páginas.
2. **Síntesis asíncrona (`DatasetSynthesizer`):** envía los fragmentos limpios a cualquier endpoint compatible con OpenAI (`AI_BASE_URL`, `AI_MODEL`) usando concurrencia acotada (`AI_MAX_CONCURRENCY`) y validación estricta de esquemas Pydantic para generar pares pregunta-respuesta en formato conversacional.
3. **Serialización validada (`JSONLSerializer`):** guarda el resultado en `.jsonl` con columna `"messages"`, deduplicando prompts repetidos y permitiendo añadir metadatos de trazabilidad opcionales.

### Fase 2: Carga cuantizada, QLoRA y fusión sin pérdida (`ft.models` y `ft.training`)

Aquí es donde vive la parte pesada de PyTorch y Hugging Face:

- **Registro con techo de parámetros (`SLMRegistry`):** antes de descargar gigas innecesarios, consulta Hugging Face Hub y valida que el modelo no supere `max_params_b = 4.5`.
- **Carga cuantizada (`SLMModelLoader`):** configura `bitsandbytes` en `4bit` (NF4) o `8bit`, prepara el flujo de gradientes con `prepare_model_for_kbit_training` e **introspecciona dinámicamente** las capas lineales del modelo (excluyendo `lm_head`) para inyectar LoRA sin tener que hardcodear nombres de módulos según la arquitectura.
- **Entrenamiento SFT (`SLMTrainer`):** envuelve `trl.SFTTrainer` con `LoRASettings` y `SFTTrainingSettings`, separando automáticamente un conjunto de evaluación cuando el dataset tiene al menos `10` muestras.
- **Exportación limpia (`SLMAdapterExporter`):** al terminar el entrenamiento, el orquestador libera explícitamente la memoria (`gc.collect()` + `torch.cuda.empty_cache()`), vuelve a cargar el modelo base **sin cuantizar** en `bfloat16`/`float16`, ejecuta `merge_and_unload()`, guarda los pesos en `SafeTensors` y genera el `Modelfile` listo para Ollama.

![Memoria estimada por modo de carga en SLMs compactos](/images/blog/fine-tuning-pipeline/03-vram-comparison-es.jpeg)

---

## 3. Lo bueno, lo malo y el muro del entrenamiento

Si tuviera que resumir la experiencia en una frase: **la Fase 1 iba como la seda; la Fase 2 me golpeó con la realidad**.

### Lo que funcionó a la primera
La ingesta de PDFs, la síntesis de pares Q&A con LLM y la validación/deduplicación del JSONL salieron rápidas y predecibles. En pocos minutos tenía datasets limpios, bien estructurados y reproducibles.

### Donde empezaron los errores
En cuanto pasé a entrenar de verdad con `torch`, `transformers`, `peft`, `trl` y `bitsandbytes`, me di cuenta de que **desconocía gran parte de lo que realmente exigía el fine-tuning** por debajo:

1. **El entorno y las dependencias:** encajar versiones compatibles de Python (`3.14`), PyTorch con CUDA, `bitsandbytes` y `trl` fue una fuente constante de errores antes siquiera de ver la primera barra de progreso.
2. **VRAM y tipos de dato (`bfloat16` vs `float16`):** pedir `bfloat16` en hardware sin soporte nativo rompía la carga, así que tuve que programar un *fallback* automático a `float16` tanto en `SLMModelLoader` como en `SLMAdapterExporter`.
3. **La trampa del `merge_and_unload()` en 4-bit:** intentar fusionar el adaptador LoRA directamente sobre el modelo cuantizado en 4-bit degradaba o rompía la exportación. La única vía limpia fue liberar toda la VRAM del entrenamiento, recargar el modelo base en precisión completa (`bf16`/`fp16`) y entonces hacer el merge a `SafeTensors`.
4. **Tokenizadores y capas distintas según el modelo:** cada familia de SLM (`Qwen`, `Gemma`, `Llama`) nombra distinto sus proyecciones lineales o llega sin `pad_token` configurado, lo que obligó a añadir detección automática en el loader.

---

## 4. La prueba real: horas de pruebas para meterle dos preguntas

La anécdota que mejor resume este proyecto es lo que me costó la prueba final: **me tiré bastantes horas investigando varias vías solo para conseguir meterle dos preguntas reales al modelo y que respondiera bien**.

Con el pipeline ya montado y el dataset sintético generado a partir de un PDF técnico, el flujo completo pasaba por:

```bash
# 1. Generar dataset conversacional desde PDFs
poetry run ft dataset --pdf-dir upload --dataset-out data/dataset.jsonl --overwrite

# 2. Entrenar con QLoRA 4-bit y exportar pesos fusionados + Modelfile
poetry run ft train --dataset data/dataset.jsonl --model Qwen/Qwen2.5-0.5B-Instruct --workspace-dir outputs/run

# 3. Cargar el modelo resultante en Ollama y probar en local
ollama create mi-slm -f outputs/run/merged/Modelfile
ollama run mi-slm
```

Sobre el papel eran tres comandos. En la realidad, estuve dando vueltas durante horas:
- Probando si el problema estaba en el tamaño de los *chunks* o en cuántas parejas Q&A generaba por fragmento (`--pairs-per-chunk`).
- Ajustando el rango `r` y `lora_alpha` de LoRA porque el modelo o bien ignoraba el conocimiento nuevo o bien memorizaba respuestas literales y rompía el formato de conversación.
- Depurando el `Modelfile` y la plantilla de chat para que Ollama no devolviera tokens de parada ni repitiera el prompt.

![Distribución real del tiempo y fricción entre Fase 1 y Fase 2](/images/blog/fine-tuning-pipeline/04-effort-breakdown-es.jpeg)

Cuando por fin conseguí lanzar mis **dos preguntas de prueba** en local y el SLM respondió con el contenido específico del documento —sin RAG, sin vector database y sin salir de mi máquina— quedó claro por qué todo ese trabajo de ingeniería había merecido la pena.

---

## 5. Cuándo repetiría (y cuándo me quedaría con RAG)

Después de construir `ft-pipeline` y pasar por todos los fallos, mi criterio hoy es mucho más pragmático:

- **Usa RAG** si tu documentación cambia cada día, si necesitas citas exactas a páginas concretas o si solo buscas recuperar datos puntuales.
- **Usa fine-tuning de un SLM** cuando necesites que un modelo pequeño y local adopte un dominio estable, un estilo de respuesta específico o un conocimiento que los vectores no terminan de capturar bien.

El código completo —con tests unitarios, CLI y ejemplos por fase— está abierto en **[github.com/cpadlab/ft-pipeline](https://github.com/cpadlab/ft-pipeline)**. Si te metes a adaptar SLMs en local, al menos ya sabes dónde están las piedras con las que me tropecé primero.
