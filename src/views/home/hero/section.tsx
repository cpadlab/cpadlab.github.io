import { HomeHeroContent } from "./components/content"
import { HomeHeroDithering } from "./components/dithering"

export const HomeHeroSection = () => {
    return (
        <section>
            <HomeHeroDithering />
            <HomeHeroContent />
        </section>
    )
}
