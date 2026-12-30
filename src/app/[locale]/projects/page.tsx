import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getAlternateLanguages, getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/utils/feeds";
import { ProjectsHeroSection } from "@/views/projects/hero/section";
import { ProjectsListSection } from "@/views/projects/list/section";

type Props = {
	params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {

	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "pages.projects.metadata" });
	const pathname = getPathname({ locale, href: "/projects" });

	return {
		title: t("title"),
		description: t("description"),
		alternates: { canonical: pathname, languages: getAlternateLanguages("/projects") },
		openGraph: { title: t("title"), description: t("description"), url: `${SITE_URL}${pathname}`, type: "website" },
		twitter: { card: "summary_large_image", title: t("title"), description: t("description") },
	};

}

export default async function ProjectsPage({ params }: Props) {

	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);

	return (
		<div className="md:max-w-[80%] mx-auto">
			<div className="selection:bg-primary selection:text-background">
				<ProjectsHeroSection />
				<div className="h-px mx-4 bg-border" />
				<ProjectsListSection />
			</div>
		</div>
	);
}
