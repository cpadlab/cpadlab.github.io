import { HomeHeroContent } from "./components/content"
import { HomeHeroDithering } from "./components/dithering"

export const HomeHeroSection = () => {
    return (
        <section className="md:max-w-[80%] mx-auto">
            <HomeHeroDithering />
            <HomeHeroContent />
        </section>
    )
}
