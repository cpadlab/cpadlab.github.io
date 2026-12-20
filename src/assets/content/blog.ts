import type { Locale } from "next-intl";
import type { BlogPostList } from "@/types/blog";

export const blogPosts: Record<Locale, BlogPostList> = {
	en: [
		{
			id: "py-code-mode",
			title: "From MCP Tool Calls to Python Programs: Building CodeModePy",
			date: "Dec 20, 2026",
			description:
				"Code Mode for Python: typed APIs generated from MCP tools and model-written programs run in three executors with honest isolation guarantees.",
			category: "Article",
			cover: "/images/blog/code-mode-py/01-tool-calls-vs-code-mode-en.jpeg",
			tags: ["Python", "MCP", "AI Agents", "Code Mode", "Sandboxing", "Open Source"],
			url: "/posts/py-code-mode",
		},
		/* {
			id: "architecture-of-an-agent-based-soc",
			title: "Why One Model Was Not Enough: Architecture of an Agent-Based SOC",
			date: "Dec 17, 2026",
			description:
				"DAG orchestration, local models, skills, artifacts and observability to automate security operations without losing control.",
			category: "Article",
			cover: "/images/blog/engineering-the-hive-soc-sentinel/01-evolution-en.jpeg",
			tags: [
				"Multi-Agent Systems",
				"Local AI",
				"Cybersecurity",
				"Python",
				"RAG",
				"LLMOps",
			],
			url: "/posts/architecture-of-an-agent-based-soc",
		}, */
		{
			id: "fine-tuning-pipeline",
			title: "When RAG Falls Short: Engineering, Failures, and Reality Behind Fine Tuning Pipeline",
			date: "Dec 4, 2026",
			description: "Why I built a local Python toolkit to fine-tune SLMs with QLoRA and Ollama—where Phase 1 flew, where Phase 2 broke, and what it took to ask two questions.",
			category: "Article",
			cover: "/images/blog/fine-tuning-pipeline/02-pipeline-architecture-en.jpeg",
			tags: [
				"Python",
				"SLM",
				"QLoRA",
				"Ollama",
				"RAG",
				"Fine-Tuning",
			],
			url: "/posts/fine-tuning-pipeline",
		},
		{
			id: "pattern-discovery-engine",
			title: "From Machine Learning Experiments to a Python Pattern Discovery Library",
			date: "Nov 11, 2026",
			description: "The development of Pattern Discovery Engine: clustering, anomaly detection, conformal calibration, and pattern learning.",
			category: "Article",
			cover: "/images/blog/pattern-discovery-engine/01-clustering-pca-hdbscan-en.png",
			tags: [
				"Python",
				"Machine Learning",
				"Anomaly Detection",
				"Clustering",
				"Conformal Prediction",
			],
			url: "/posts/pattern-discovery-engine",
		},
	],
	es: [
		{
			id: "py-code-mode",
			title: "De llamadas MCP a programas Python: construyendo CodeModePy",
			date: "Dec 20, 2026",
			description:
				"Code Mode para Python: APIs tipadas generadas desde herramientas MCP y programas escritos por modelos ejecutados en tres ejecutores con garantías de aislamiento honestas.",
			category: "Article",
			cover: "/images/blog/code-mode-py/01-tool-calls-vs-code-mode-es.jpeg",
			tags: ["Python", "MCP", "Agentes IA", "Code Mode", "Sandboxing", "Open Source"],
			url: "/posts/py-code-mode",
		},
		/* {
			id: "architecture-of-an-agent-based-soc",
			title: "Por qué un solo modelo no bastaba: arquitectura de un SOC basado en agentes",
			date: "Dec 17, 2026",
			description:
				"Orquestación DAG, modelos locales, skills, artefactos y observabilidad para automatizar operaciones de seguridad sin perder el control.",
			category: "Article",
			cover: "/images/blog/engineering-the-hive-soc-sentinel/01-evolution-es.jpeg",
			tags: [
				"Sistemas Multi-Agente",
				"IA Local",
				"Ciberseguridad",
				"Python",
				"RAG",
				"LLMOps",
			],
			url: "/posts/architecture-of-an-agent-based-soc",
		}, */
		{
			id: "fine-tuning-pipeline",
			title: "Cuando el RAG se queda corto: ingeniería, errores y realidad detrás de Fine Tuning Pipeline",
			date: "Dec 4, 2026",
			description: "Por qué monté un toolkit en Python para adaptar SLMs con QLoRA y Ollama: dónde la Fase 1 voló, dónde la Fase 2 falló y lo que costó hacerle dos preguntas.",
			category: "Article",
			cover: "/images/blog/fine-tuning-pipeline/02-pipeline-architecture-es.jpeg",
			tags: [
				"Python",
				"SLM",
				"QLoRA",
				"Ollama",
				"RAG",
				"Fine-Tuning",
			],
			url: "/posts/fine-tuning-pipeline",
		},
		{
			id: "pattern-discovery-engine",
			title: "De experimentos de Machine Learning a una biblioteca de detección de patrones en Python",
			date: "Nov 11, 2026",
			description: "El desarrollo de Pattern Discovery Engine: clustering, detección de anomalías, calibración conformal y aprendizaje de patrones.",
			category: "Article",
			cover: "/images/blog/pattern-discovery-engine/01-clustering-pca-hdbscan-es.png",
			tags: [
				"Python",
				"Machine Learning",
				"Detección de Anomalías",
				"Clustering",
				"Predicción Conformal",
			],
			url: "/posts/pattern-discovery-engine",
		},
	],
};
