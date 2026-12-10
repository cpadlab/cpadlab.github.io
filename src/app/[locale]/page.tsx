import { HomeExperienceSection } from "@/views/home/experience/section";
import { HomeHeroSection } from "@/views/home/hero/section";
import { HomeLaboratoriesSection } from "@/views/home/laboratories/section";
import { HomeWritingSection } from "@/views/home/writing/section";

export default function Home() {
    return (
        <div>
            <HomeHeroSection />
            <div className="flex justify-center mx-4">
                <div className="h-px bg-border w-full md:max-w-[80%]" />
            </div>
            <HomeLaboratoriesSection />
            <div className="flex justify-center mx-4">
                <div className="h-px bg-border w-full md:max-w-[80%]" />
            </div>
            <HomeExperienceSection />
            <div className="flex justify-center mx-4">
                <div className="h-px bg-border w-full md:max-w-[80%]" />
            </div>
            <HomeWritingSection />
        </div>
    );
}
