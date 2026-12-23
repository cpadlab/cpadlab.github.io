"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "@keyline-icons/react";
import useEmblaCarousel from "embla-carousel-react";
import { Children, type ReactNode, useCallback, useEffect, useState } from "react";

export const LaboratoriesSlider = ({ children }: { children: ReactNode }) => {

	const [emblaRef, emblaApi] = useEmblaCarousel({
		loop: true,
		align: "start",
		slidesToScroll: 1,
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

			<div className="overflow-hidden" ref={emblaRef}>
				<div className="-ml-8 flex">
					{slides.map((slide, index) => (
						<div key={index} className="min-w-0 flex-[0_0_100%] pl-8 md:flex-[0_0_50%]">
							{slide}
						</div>
					))}
				</div>
			</div>

			<div className="flex items-center justify-center gap-3">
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
