"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "@keyline-icons/react";
import useEmblaCarousel from "embla-carousel-react";
import { Children, isValidElement, type ReactNode, useCallback, useEffect, useState } from "react";
import { LabAccordionProvider } from "./collapsible";

export const LaboratoriesSlider = ({ children, years = [] }: { children: ReactNode; years?: string[] }) => {

	const [emblaRef, emblaApi] = useEmblaCarousel({
		loop: true,
		align: "start",
		slidesToScroll: 1,
		breakpoints: {
			"(max-width: 767px)": { active: false },
		},
	});
	const [selected, setSelected] = useState(0);
	const slides = Children.toArray(children);

	const onSelect = useCallback(() => {
		if (emblaApi) setSelected(emblaApi.selectedScrollSnap());
	}, [emblaApi]);

	useEffect(() => {
		
		if (!emblaApi) return;

		onSelect();
		emblaApi.on("select", onSelect);
		emblaApi.on("reInit", onSelect);

		return () => {
			emblaApi.off("select", onSelect);
			emblaApi.off("reInit", onSelect);
		};

	}, [emblaApi, onSelect]);

	return (
		<div className="space-y-6">

			<div className="md:overflow-hidden" ref={emblaRef}>
				<LabAccordionProvider>
					<div className="flex flex-col gap-2 md:-ml-8 md:flex-row md:gap-0">
						{slides.map((slide, index) => {
							const year = years[index];
							const showMobileYear = Boolean(year && year !== years[index - 1]);
							return (
								<div key={isValidElement(slide) && slide.key != null ? slide.key : index} className="min-w-0 md:flex-[0_0_50%] md:pl-8">
									{showMobileYear && (
										<div className="mb-4 flex items-center gap-2 text-foreground/50 font-serif md:hidden">
											<p>{year}</p>
											<div className="block h-px flex-1 bg-border" />
										</div>
									)}
									{slide}
								</div>
							);
						})}
					</div>
				</LabAccordionProvider>
			</div>

			<div className="hidden items-center justify-center gap-3 md:flex">
				<button type="button" aria-label="Previous laboratory" onClick={() => emblaApi?.scrollPrev()} className="cursor-pointer flex size-7 items-center justify-center rounded-lg border border-border bg-muted/40 transition-colors hover:bg-muted">
					<ArrowLeftIcon className="size-3.5" />
				</button>
				<p className="font-mono text-xs text-foreground/60">{String(selected + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</p>
				<button type="button" aria-label="Next laboratory" onClick={() => emblaApi?.scrollNext()} className="cursor-pointer flex size-7 items-center justify-center rounded-lg border border-border bg-muted/40 transition-colors hover:bg-muted">
					<ArrowRightIcon className="size-3.5" />
				</button>
			</div>

		</div>
	);
};
