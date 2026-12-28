"use client";

import { ArrowRightIcon } from "@keyline-icons/react";
import { useState } from "react";
import { ButtonLink } from "@/components/button-link";
import { Link } from "@/i18n/navigation";
import { LabAccordionProvider, LabCollapsible } from "./collapsible";

export interface LabAction {
	label: string;
	href: string;
	external?: boolean;
}

export interface LabItem {
	id: string;
	year: string;
	title: string;
	description: string;
	href: string;
	external?: boolean;
	domain: string;
	core: string[];
	methods: string[];
	focus: string[];
	actions: LabAction[];
}

export interface LabLabels {
	domain: string;
	core: string;
	methods: string;
	focus: string;
}

const LabLink = ({ href, external, className, children }: { href: string; external?: boolean; className?: string; children: React.ReactNode }) => {
	return external ? (
		<a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
	) : (
		<Link href={href} className={className}>{children}</Link>
	);
};

const LabDetails = ({ lab, labels, chipClass = "bg-muted" }: { lab: LabItem; labels: LabLabels; chipClass?: string }) => {
	return (
		<>

			<ul className="divide-y divide-border border-y border-border">
				<li className="flex items-center justify-between gap-2 py-2">
					<p>{labels.domain}</p>
					<div className="flex flex-wrap gap-2">
						<p className={`rounded-xl px-2 py-1 text-xs ${chipClass}`}>{lab.domain}</p>
					</div>
				</li>
				<li className="flex items-center justify-between gap-2 py-2">
					<p>{labels.core}</p>
					<div className="flex flex-wrap gap-2">
						{lab.core.map((item) => <p key={item} className={`rounded-xl px-2 py-1 text-xs ${chipClass}`}>{item}</p>)}
					</div>
				</li>
				<li className="flex items-center justify-between gap-2 py-2">
					<p>{labels.methods}</p>
					<div className="flex flex-wrap gap-2">
						{lab.methods.map((item) => <p key={item} className={`rounded-xl px-2 py-1 text-xs ${chipClass}`}>{item}</p>)}
					</div>
				</li>
				<li className="flex items-center justify-between gap-2 py-2">
					<p>{labels.focus}</p>
					<div className="flex flex-wrap gap-2">
						{lab.focus.map((item) => <p key={item} className={`rounded-xl px-2 py-1 text-xs ${chipClass}`}>{item}</p>)}
					</div>
				</li>
			</ul>

			<div className="flex flex-wrap items-center gap-2 text-xs text-background">
				{lab.actions.map((action, i) => (
					<ButtonLink key={action.href} label={action.label} href={action.href} className={i === 1 ? "bg-border! text-foreground!" : i === 2 ? "bg-transparent! border border-border text-foreground! hover:bg-muted transition-colors" : ""} />
				))}
			</div>

		</>
	);
};

export const LaboratoriesShowcase = ({ labs, labels }: { labs: LabItem[]; labels: LabLabels }) => {

	const [activeId, setActiveId] = useState(labs[0]?.id ?? "");
	const activeIndex = Math.max(0, labs.findIndex((lab) => lab.id === activeId));
	const active = labs[activeIndex] ?? labs[0];

	if (!active) return null;

	return (
		<>

			<LabAccordionProvider>
				<div className="flex flex-col gap-2 md:hidden">
					{labs.map((lab, index) => {
						const showYear = lab.year !== labs[index - 1]?.year;
						return (
							<div key={lab.id} className="min-w-0">
								{showYear && (
									<div className="mb-4 flex items-center gap-2 font-serif text-foreground/50">
										<p>{lab.year}</p>
										<div className="block h-px flex-1 bg-border" />
									</div>
								)}
								<LabCollapsible title={lab.title} href={lab.href} external={lab.external} description={lab.description} header={null}>
									<LabDetails lab={lab} labels={labels} chipClass="bg-muted" />
								</LabCollapsible>
							</div>
						);
					})}
				</div>
			</LabAccordionProvider>

			<div className="hidden md:grid md:grid-cols-2 md:items-stretch md:gap-8">

				<div className="flex flex-col">
					{labs.map((lab, index) => {
						const isActive = lab.id === active.id;
						const showYear = lab.year !== labs[index - 1]?.year;
						const isLastInGroup = lab.year !== labs[index + 1]?.year;
						return (
							<div key={lab.id}>
								{showYear && (
									<div className={`flex items-center gap-2 font-serif text-foreground/50 ${index > 0 ? "pt-6" : ""}`}>
										<p>{lab.year}</p>
										<div className="block h-px flex-1 bg-border" />
									</div>
								)}
								<button type="button" onClick={() => setActiveId(lab.id)} onMouseEnter={() => setActiveId(lab.id)} aria-pressed={isActive} className={`group w-full cursor-pointer text-left transition-colors ${showYear ? "pt-4 pb-5" : "py-5"} ${isLastInGroup ? "" : "border-b border-border"} ${isActive ? "text-foreground" : "text-foreground/60 hover:text-foreground"}`}>
									<div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
										<span className="uppercase">{lab.domain}</span>
										<ArrowRightIcon aria-hidden="true" className={`size-3.5 transition-all duration-200 ${isActive ? "translate-x-0.5 text-primary opacity-100" : "opacity-0 group-hover:translate-x-0.5 group-hover:opacity-60"}`} />
									</div>
									<h3 className={`mt-1.5 font-serif text-xl transition-colors ${isActive ? "text-foreground" : "text-foreground/75 group-hover:text-foreground"}`}>{lab.title}</h3>
									<p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{lab.description}</p>
								</button>
							</div>
						);
					})}
				</div>

				<div className="rounded-2xl bg-muted p-8">
					<div className="grid overflow-hidden">
						{labs.map((lab, index) => {
							const isActive = index === activeIndex;
							const position = isActive ? "translate-y-0 opacity-100" : index < activeIndex ? "-translate-y-full pointer-events-none opacity-0" : "translate-y-full pointer-events-none opacity-0";
							return (
								<article key={lab.id} aria-hidden={!isActive} className={`col-start-1 row-start-1 flex h-full flex-col justify-between gap-4 transition-[translate,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${position}`}>
									<div className="space-y-4">
										<div className="flex items-center gap-2 font-serif text-foreground/50">
											<p>{String(index + 1).padStart(2, "0")} / {lab.year}</p>
											<div className="block h-px flex-1 bg-border" />
										</div>

										<div>
											<LabLink href={lab.href} external={lab.external} className="transition-colors hover:text-primary">
												<h3 className="font-serif text-3xl">{lab.title}</h3>
											</LabLink>
											<p className="text-foreground/75">{lab.description}</p>
										</div>
									</div>

									<div className="space-y-4">
										<LabDetails lab={lab} labels={labels} chipClass="bg-background" />
									</div>
								</article>
							);
						})}
					</div>
				</div>

			</div>
			
		</>
	);
};
