import { getLocale, getTranslations } from "next-intl/server";
import { experiences } from "@/assets/content/experience";
import { routing } from "@/i18n/routing";
import { ExperienceCard } from "./components/card";

export const HomeExperienceSection = async () => {
	const locale = await getLocale();
	const t = await getTranslations("pages.home.experience");
	const data = experiences[locale] ?? experiences[routing.defaultLocale];

	return (
		<div className="md:max-w-[80%] mx-auto">
			<section className="m-4 space-y-6 mx-auto selection:bg-primary selection:text-background px-4 py-4">
				
				<div className="flex flex-col md:flex-row md:items-baseline justify-between gap-2 border-b border-border pb-4">
					<h2 className="font-serif md:text-2xl text-lg"><span className="text-primary">02.</span> {t("title")}</h2>
					<p className="text-xs uppercase text-muted-foreground">{t("span")}</p>
				</div>

				<ul className="divide-y divide-border">
					{data.map((item) => (
						<ExperienceCard key={item.company} data={item} projectsLabel={t("projects_label")} />
					))}
				</ul>
				
			</section>
		</div>
	);
};
