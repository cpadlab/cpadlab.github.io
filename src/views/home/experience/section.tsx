import { experiences } from "@/assets/content/experience";
import { routing } from "@/i18n/routing";
import { getLocale, getTranslations } from "next-intl/server";
import { ExperienceCard } from "./components/card";

export const HomeExperienceSection = async () => {

    const locale = await getLocale();
    const t = getTranslations("pages.home.experience");
    const data = experiences[locale] ?? experiences[routing.defaultLocale];


    return (
        <div className="md:max-w-[80%] mx-auto">
            <section className="m-4 space-y-2 mx-auto selection:bg-primary selection:text-background grid md:grid-cols-3 md:gap-8 px-4 py-4">
                
                <h2 className="font-serif md:text-2xl text-lg">Where I've been building things</h2>
                <ul className="divide-y divide-border col-span-2 space-y-2">
                    {data.map((item, index) => (
                        <ExperienceCard key={index} data={item} />
                    ))}
                </ul>

            </section>
        </div>
    )
}