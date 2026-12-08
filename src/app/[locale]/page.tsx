import { HomeExperienceSection } from "@/views/home/experience/section";
import { HomeHeroSection } from "@/views/home/hero/section";

export default function Home() {
    return (
        <div>
            <HomeHeroSection />
            <div className="h-px mx-4 bg-border" />
            <HomeExperienceSection />
        </div>
    );
}
