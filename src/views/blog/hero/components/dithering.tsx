import { Dithering } from "@paper-design/shaders-react";

export const BlogHeroDithering = () => {
	return (
		<div aria-hidden={true} className="relative z-0 w-[calc(100%-2rem)] overflow-hidden pointer-events-none m-4 rounded-2xl">
			<Dithering className="w-full md:h-40 h-28" colorBack="#ffffff" colorFront="#ca3500" speed={1} scale={0.6} type="8x8" shape="simplex" size={2} />
		</div>
	);
};
