import { Dithering } from "@paper-design/shaders-react";

export const HomeHeroDithering = () => {
    return (
        <div aria-hidden={true} className="relative z-0 w-[calc(100%-2rem)] overflow-hidden pointer-events-none m-4 rounded-2xl">
            <Dithering className="w-full" height={150} colorBack="#ffffff" colorFront="#ca3500" speed={1} scale={0.6} type="8x8" shape="simplex" size={2} />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-linear-to-b from-transparent via-background/50 to-background" />
        </div>
    );
};