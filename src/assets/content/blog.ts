import type { Locale } from "next-intl";
import type { BlogPostList } from "@/types/blog";

export const blogPosts: Record<Locale, BlogPostList> = {
	en: [
		/* {
			id: "engineering-the-hive-soc-sentinel",
			title: "Why One Model Wasn't Enough: Engineering the Hive Behind SOC Sentinel",
			date: "Dec 9, 2026",
			description:
				"Internal architecture, local inference bottlenecks, task DAGs, SLM/LLM routing, and GridFS artifacts behind SOC Sentinel's multi-agent orchestration engine.",
			category: "Article",
			cover: "/images/blog/engineering-the-hive-soc-sentinel/01-architecture-stack-en.png",
			tags: [
				"Multi-Agent Systems",
				"Local AI",
				"Cybersecurity",
				"Python",
				"RAG",
				"LLMOps",
			],
			url: "/posts/engineering-the-hive-soc-sentinel",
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
		/* {
			id: "engineering-the-hive-soc-sentinel",
			title: "Por qué un solo modelo no bastaba: ingeniería detrás del Hive de SOC Sentinel",
			date: "Dec 9, 2026",
			description:
				"Arquitectura interna, cuellos de botella en inferencia local, DAGs de tareas, enrutamiento SLM/LLM y artefactos GridFS detrás del motor multi-agente de SOC Sentinel.",
			category: "Article",
			cover: "/images/blog/engineering-the-hive-soc-sentinel/01-architecture-stack-es.png",
			tags: [
				"Sistemas Multi-Agente",
				"IA Local",
				"Ciberseguridad",
				"Python",
				"RAG",
				"LLMOps",
			],
			url: "/posts/engineering-the-hive-soc-sentinel",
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
