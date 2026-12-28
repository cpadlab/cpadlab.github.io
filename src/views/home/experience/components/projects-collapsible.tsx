"use client";

import { ChevronDownIcon } from "@keyline-icons/react";
import { type ReactNode, useId, useState } from "react";

export const ExperienceProjectsCollapsible = ({ label, count, children }: { label: string; count: number; children: ReactNode }) => {
	
	const [ open, setOpen ] = useState(false);
	const panelId = useId();

	return (
		<div className="md:col-span-2 md:space-y-3">
			
			<button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={panelId} className="group flex w-full cursor-pointer items-center justify-between gap-2 text-left text-[11px] uppercase text-muted-foreground transition-colors hover:text-primary md:hidden">
				<span className="inline-flex items-center gap-1.5">
					<ChevronDownIcon aria-hidden="true" className={`size-3.5 shrink-0 transition-[color,rotate] duration-300 ease-out group-hover:text-primary ${open ? "rotate-180" : ""}`} />
					<span>{label}</span>
					<span className="text-foreground/40">({count})</span>
				</span>
			</button>

			<p className="hidden text-[11px] uppercase text-muted-foreground md:block">{label}</p>

			<div id={panelId} className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-out md:mt-0 md:block md:opacity-100 ${open ? "mt-3 grid-rows-[1fr] opacity-100" : "mt-0 grid-rows-[0fr] opacity-0"}`}>
				<div className="overflow-hidden md:overflow-visible">
					{children}
				</div>
			</div>

		</div>
	);
};
