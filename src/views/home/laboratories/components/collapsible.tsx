"use client";

import { ChevronDownIcon } from "@keyline-icons/react";
import { createContext, type ReactNode, useContext, useState } from "react";
import { Link } from "@/i18n/navigation";

const LabAccordionContext = createContext<{ openId: string | null; setOpenId: (id: string | null) => void } | null>(null);

export const LabAccordionProvider = ({ children }: { children: ReactNode }) => {
	const [openId, setOpenId] = useState<string | null>(null);
	return <LabAccordionContext.Provider value={{ openId, setOpenId }}>{children}</LabAccordionContext.Provider>;
};

export const LabCollapsible = ({ title, href, external, description, header, children }: { title: string; href: string; external?: boolean; description: string; header: ReactNode; children: ReactNode }) => {
	
	const accordion = useContext(LabAccordionContext);
	const open = accordion?.openId === href;
	const heading = <h3 className="md:text-3xl text-xl font-serif">{title}</h3>;

	return (
		<div className="md:space-y-4">
			
			{header}

			<div>
				<button type="button" onClick={() => accordion?.setOpenId(open ? null : href)} aria-expanded={open} className="group flex w-full cursor-pointer items-center gap-2 text-left transition-colors hover:text-primary md:hidden">
					<ChevronDownIcon className={`size-4 shrink-0 text-foreground/50 transition-[color,rotate] duration-300 ease-out group-hover:text-primary ${open ? "rotate-180" : ""}`} />
					{heading}
				</button>
				<div className="hidden md:block">
					{external ? <a target="_blank" rel="noopener noreferrer" href={href} className="transition-colors hover:text-primary">{heading}</a> : <Link href={href} className="transition-colors hover:text-primary">{heading}</Link>}
				</div>
				<p className="line-clamp-2 min-h-12 text-muted-foreground md:text-foreground">{description}</p>
			</div>

			<div className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-out md:mt-0 md:block md:opacity-100 ${open ? "mt-4 mb-2 grid-rows-[1fr] opacity-100" : "mt-0 grid-rows-[0fr] opacity-0"}`}>
				<div className="overflow-hidden md:overflow-visible">
					<div className="space-y-4">{children}</div>
				</div>
			</div>
			
		</div>
	);
};
