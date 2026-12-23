"use client";

import { Dithering } from "@paper-design/shaders-react";

export const HeroBanner = () => {
	return (
		<div className="md:max-w-[80%] mx-auto w-full px-4 my-2 overflow-hidden">
			<Dithering className="block w-full max-w-full overflow-hidden rounded-xl md:h-62.5 h-35" colorBack="#ffffff" colorFront="#ca3500" speed={1} scale={0.6} type="8x8" shape="simplex" size={2} />
		</div>
	);
};
