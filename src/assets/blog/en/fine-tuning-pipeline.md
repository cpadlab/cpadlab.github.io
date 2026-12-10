# When RAG Falls Short: Engineering, Failures, and Reality Behind Fine Tuning Pipeline

Lately, the default answer to almost any problem involving internal documentation seems to be building a **RAG** pipeline: chunk PDFs, generate embeddings, push them into a vector database, and hope *top-k* retrieval grabs the right paragraphs.

That works great for looking up isolated facts, yet in several real scenarios RAG started to feel too small for what I needed. There are questions where knowledge doesn't live in a single paragraph—it is spread across sections—or where you need the model to internalize **a vocabulary, structure, or reasoning style** that vector similarity simply fails to reach.

That's why I built **[Fine Tuning Pipeline (`ft-pipeline`)](https://github.com/cpadlab/ft-pipeline)**: a Python toolkit to adapt **Small Language Models (SLMs)** locally—from raw PDFs all the way to Ollama deployment—without relying on brittle glue scripts or external inference APIs. This post covers the architecture behind it, what worked smoothly, what broke hard, and the hours it took just to get the model to answer two simple questions.

---

## 1. Why an SLM, and where RAG hits a wall

A classic RAG setup depends on the user's query sharing enough semantic proximity with the exact chunk holding the answer. Whenever that breaks—because the question uses different phrasing, requires synthesizing rules scattered across a document, or chunking sliced the context in half—the model receives incomplete fragments or noise.

A **fine-tuned SLM** (`<= 4.5B` parameters, running locally) solves a different side of the problem:

- **Knowledge in the weights, not just the prompt:** the model learns domain patterns during training rather than depending solely on whichever 4 or 5 chunks fit into the context window.
- **Privacy and zero per-token cost locally:** once trained and exported to Ollama, inference runs entirely on your own machine without sending sensitive docs outside.
- **Predictable latency:** compact models (`0.5B` to `3B`–`4B`) respond fast even on modest hardware.

![Comparison between RAG retrieval and a QLoRA fine-tuned SLM](/images/blog/fine-tuning-pipeline/01-rag-vs-slm-en.jpeg)

On paper, it sounds clean. In practice, going from the idea to a working local model gave me far more trouble than I anticipated.

---

## 2. The engineering behind `ft-pipeline`

To avoid ending up with an unmaintainable Jupyter notebook, I split the project into two main phases and an orchestration layer (`SLMPipelineOrchestrator`) backed by **Pydantic** configuration schemas and a dedicated CLI (`ft`).

![Internal five-stage architecture of ft-pipeline](/images/blog/fine-tuning-pipeline/02-pipeline-architecture-en.jpeg)

### Phase 1: From messy PDFs to a conversational dataset (`ft.datasets`)

This stage is divided into three decoupled components:

1. **Layout-aware ingestion (`PDFIngestor`):** built on **PyMuPDF**, it doesn't just dump raw text. It measures relative font sizes (`heading_size_ratio = 1.12`) to detect section headings, filters out isolated diagram labels, and reconstructs paragraphs broken across lines or pages.
2. **Asynchronous synthesis (`DatasetSynthesizer`):** sends clean chunks to any OpenAI-compatible endpoint (`AI_BASE_URL`, `AI_MODEL`) with bounded concurrency (`AI_MAX_CONCURRENCY`) and strict Pydantic schema validation to generate conversational Q&A pairs.
3. **Validated serialization (`JSONLSerializer`):** writes `.jsonl` records with a `"messages"` column, deduplicating identical user prompts and optionally attaching source provenance metadata.

### Phase 2: Quantized loading, QLoRA, and lossless merging (`ft.models` & `ft.training`)

This is where the heavy PyTorch and Hugging Face machinery lives:

- **Parameter-bounded registry (`SLMRegistry`):** before downloading gigabytes of weights, it queries Hugging Face Hub and enforces `max_params_b = 4.5`.
- **Quantized loader (`SLMModelLoader`):** configures `bitsandbytes` in `4bit` (NF4) or `8bit`, prepares gradient flow with `prepare_model_for_kbit_training`, and **dynamically introspects** linear layers (excluding `lm_head`) so LoRA adapts to different architectures without hardcoded module names.
- **SFT training (`SLMTrainer`):** wraps `trl.SFTTrainer` with `LoRASettings` and `SFTTrainingSettings`, automatically splitting out an evaluation set whenever the dataset has at least `10` samples.
- **Lossless export (`SLMAdapterExporter`):** once training finishes, the orchestrator explicitly reclaims VRAM (`gc.collect()` + `torch.cuda.empty_cache()`), reloads the **unquantized** base model in `bfloat16`/`float16`, runs `merge_and_unload()`, saves `SafeTensors` shards, and emits an Ollama `Modelfile`.

![Estimated SLM memory footprint by loading mode](/images/blog/fine-tuning-pipeline/03-vram-comparison-en.jpeg)

---

## 3. The good, the bad, and the training wall

If I had to summarize the experience in one sentence: **Phase 1 went smoothly; Phase 2 hit me with reality**.

### What worked right away
PDF ingestion, synthetic Q&A generation via LLM, and JSONL validation/deduplication were fast and predictable. Within minutes I had clean, structured, reproducible datasets.

### Where the errors started piling up
The moment I moved into actual training with `torch`, `transformers`, `peft`, `trl`, and `bitsandbytes`, I realized **I had underestimated everything QLoRA really requires** under the hood:

1. **Environment and dependency friction:** aligning compatible versions of Python (`3.14`), PyTorch with CUDA, `bitsandbytes`, and `trl` caused a steady stream of errors before even seeing the first progress bar.
2. **VRAM and dtypes (`bfloat16` vs `float16`):** requesting `bfloat16` on hardware without native BF16 support crashed model loading, forcing me to add automatic fallback to `float16` in both `SLMModelLoader` and `SLMAdapterExporter`.
3. **The 4-bit `merge_and_unload()` trap:** trying to merge a LoRA adapter directly onto a 4-bit quantized base model degraded or broke the exported weights. The only clean path was reclaiming all training VRAM, reloading the full-precision base model, and merging into `SafeTensors`.
4. **Tokenizer and architecture quirks:** different SLM families (`Qwen`, `Gemma`, `Llama`) name their linear projections differently or ship without a `pad_token`, requiring automatic detection in the loader.

---

## 4. The real test: hours of debugging just to ask two questions

The story that best captures this project is how hard the final validation was: **I spent hours investigating multiple approaches just to ask the model two real questions and get coherent answers**.

With the pipeline built and the synthetic dataset generated from a technical PDF, the full workflow came down to:

```bash
# 1. Synthesize a conversational JSONL dataset from PDFs
poetry run ft dataset --pdf-dir upload --dataset-out data/dataset.jsonl --overwrite

# 2. Fine-tune with 4-bit QLoRA and export merged weights + Modelfile
poetry run ft train --dataset data/dataset.jsonl --model Qwen/Qwen2.5-0.5B-Instruct --workspace-dir outputs/run

# 3. Load the resulting model into Ollama and test locally
ollama create my-slm -f outputs/run/merged/Modelfile
ollama run my-slm
```

On paper, it was three commands. In reality, I spent hours iterating:
- Testing whether the issue was chunk sizing or how many Q&A pairs were synthesized per chunk (`--pairs-per-chunk`).
- Tuning LoRA rank `r` and `lora_alpha` because the model either ignored the new domain knowledge or overfit verbatim and broke the chat template.
- Debugging the `Modelfile` and chat template so Ollama wouldn't leak stop tokens or echo the prompt.

![Where the time actually went between Phase 1 and Phase 2](/images/blog/fine-tuning-pipeline/04-effort-breakdown-en.jpeg)

When I finally ran my **two test questions** locally and the SLM answered with the specific knowledge from the document—no RAG, no vector database, and completely offline—it became clear why all that engineering effort was worth it.

---

## 5. When I'd do it again (and when I'd stick with RAG)

After building `ft-pipeline` and hitting every rough edge along the way, my rule of thumb is much more pragmatic now:

- **Use RAG** when your documentation changes daily, when you need exact page-level citations, or when you mostly need factual lookup.
- **Fine-tune an SLM** when you need a compact, local model to internalize a stable domain, a specific response structure, or knowledge that vector retrieval struggles to surface.

The full codebase—including unit tests, CLI, and per-stage examples—is open-source at **[github.com/cpadlab/ft-pipeline](https://github.com/cpadlab/ft-pipeline)**. If you decide to adapt SLMs locally, at least you know where the potholes are before stepping into them.
