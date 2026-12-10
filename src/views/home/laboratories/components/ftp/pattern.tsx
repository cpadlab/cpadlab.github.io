"use client";

import { ArrowRightIcon, CpuIcon, DatabaseIcon, FileTextIcon, GitMergeIcon, TerminalIcon } from "@keyline-icons/react";
import { useEffect, useState } from "react";

const stages = [
	{
		number: "01",
		title: "Source",
		detail: "PyMuPDF · Chunks",
		icon: FileTextIcon,
		command: "ft dataset --pdf-dir ./docs --min-content-chars 100",
		metrics: [
			{ label: "parser", value: "PyMuPDF" },
			{ label: "heading ratio", value: "1.12x" },
		],
	},
	{
		number: "02",
		title: "Synthetic data",
		detail: "JSONL · QA pairs",
		icon: DatabaseIcon,
		command:
			"ft dataset --pdf-dir ./docs --dataset-out data/dataset.jsonl --overwrite",
		metrics: [
			{ label: "pairs/chunk", value: "3 · dedup" },
			{ label: "output", value: "dataset.jsonl" },
		],
	},
	{
		number: "03",
		title: "Fine-tuning",
		detail: "QLoRA · SFT",
		icon: CpuIcon,
		command:
			"ft train --dataset data/dataset.jsonl --model Qwen/Qwen2.5-0.5B-Instruct --quantization 4bit",
		metrics: [
			{ label: "quant", value: "4-bit NF4" },
			{ label: "ceiling", value: "<= 4.5B params" },
		],
	},
	{
		number: "04",
		title: "Merge",
		detail: "SafeTensors · LoRA",
		icon: GitMergeIcon,
		command:
			"ft export --model models/base --adapter-dir outputs/run/adapter --output-dir outputs/run/merged",
		metrics: [
			{ label: "method", value: "merge_and_unload" },
			{ label: "output", value: "SafeTensors" },
		],
	},
	{
		number: "05",
		title: "Deployment",
		detail: "Ollama · Modelfile",
		icon: TerminalIcon,
		command: "ollama create slm -f outputs/run/merged/Modelfile",
		metrics: [
			{ label: "artifact", value: "Modelfile" },
			{ label: "runtime", value: "Ollama · Local" },
		],
	},
];

export function FineTuningPipelineVisual() {
	
    const [activeIndex, setActiveIndex] = useState(2);
	const [isPaused, setIsPaused] = useState(false);

	useEffect(() => {

		const reduceMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		if (reduceMotion || isPaused) return;

		const interval = setInterval(() => {
			setActiveIndex((prev) => (prev + 1) % stages.length);
		}, 2800);

		return () => clearInterval(interval);

	}, [isPaused]);

	const activeStage = stages[activeIndex];

	return (
		<section aria-label="Fine Tuning Pipeline workflow" onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)} className="relative w-full overflow-hidden bg-muted rounded-2xl p-4 md:p-8">
			<div className="relative z-10 flex flex-col justify-between gap-4 md:aspect-[1.55/1]">
				
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-muted-foreground">
					<span className="tracking-[0.16em]">
						{"FT_PIPELINE // WORKFLOW"}
					</span>
					<span>STAGE {activeStage.number} / 05</span>
				</div>

				<div className="my-auto flex flex-col gap-4">
					<div className="grid grid-cols-1 gap-2 sm:grid-cols-5 sm:gap-1.5">
						{stages.map((stage, index) => {
                            const Icon = stage.icon;
							const isActive = index === activeIndex;
							return (
								<div key={stage.number} className="min-w-0 flex items-center gap-1">
									<button type="button" onClick={() => setActiveIndex(index)} onFocus={() => setActiveIndex(index)} aria-pressed={isActive} className={`w-full min-w-0 text-left rounded-xl p-2.5 transition-colors cursor-pointer ${isActive ? "bg-background shadow-xs ring-1 ring-primary/30" : "bg-background/55 hover:bg-background/90"}`}>
										<div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 min-w-0">
											<div className="flex items-center justify-between sm:w-full shrink-0">
												<span className={`flex size-7 items-center justify-center rounded-lg transition-colors ${ isActive ? "bg-primary/10 text-primary" : "bg-muted text-foreground/70" }`}>
													<Icon size={15} strokeWidth={1.5} />
												</span>
												<span className="hidden sm:inline font-mono text-[10px] text-muted-foreground">{stage.number}</span>
											</div>
											<div className="w-full min-w-0 space-y-0.5">
												<p className="font-serif text-sm leading-tight text-foreground truncate">{stage.title}</p>
												<p className="font-mono text-[10px] text-muted-foreground truncate">{stage.detail}</p>
											</div>
										</div>
									</button>
									{index !== stages.length - 1 && (
										<ArrowRightIcon aria-hidden="true" size={12} strokeWidth={1.5} className="hidden sm:block shrink-0 text-muted-foreground/60" />
									)}
								</div>
							);
						})}
					</div>

					<div className="rounded-xl bg-background p-4 space-y-3">
						<div className="flex items-center justify-between gap-2 font-mono text-[11px]">
							<div className="flex items-center gap-2 min-w-0">
								<span className="size-1.5 rounded-full bg-primary shrink-0" />
								<code className="truncate text-foreground">$ {activeStage.command}</code>
							</div>
							<span className="shrink-0 text-[10px] uppercase text-muted-foreground">{activeStage.title}</span>
						</div>
						<div className="grid grid-cols-2 gap-2 border-t border-border pt-2.5 font-mono text-[10px]">
							{activeStage.metrics.map((metric) => (
								<div key={metric.label} className="flex items-center justify-between gap-2 rounded-lg bg-muted/70 px-2.5 py-1.5 min-w-0">
									<span className="text-muted-foreground truncate">{metric.label}</span>
									<span className="text-foreground font-medium truncate">{metric.value}</span>
								</div>
							))}
						</div>
					</div>
                    
				</div>

				<div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-muted-foreground">
					<span>PDF → JSONL → QLORA → SAFETENSORS → OLLAMA</span>
					<span className="text-primary">LOCAL INFERENCE</span>
				</div>

			</div>
		</section>
	);
}
