import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { socialMediaLinks } from "@/assets/content/social-media";
import { getAlternateLanguages, getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/utils/feeds";
import { HomeExperienceSection } from "@/views/home/experience/section";
import { HomeHeroSection } from "@/views/home/hero/section";
import { HomeLaboratoriesSection } from "@/views/home/laboratories/section";
import { HomeWritingSection } from "@/views/home/writing/section";

type Props = {
	params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "pages.home.metadata" });
	const pathname = getPathname({ locale, href: "/" });

	return {
		title: { absolute: t("title") },
		description: t("description"),
		alternates: {
			canonical: pathname,
			languages: getAlternateLanguages("/"),
			types: {
				"application/rss+xml": `${SITE_URL}/rss.xml`,
				"application/atom+xml": `${SITE_URL}/atom.xml`,
			},
		},
		openGraph: { title: t("title"), description: t("description"), url: pathname === "/" ? SITE_URL : `${SITE_URL}${pathname}`, type: "website" },
		twitter: { card: "summary_large_image", title: t("title"), description: t("description") },
	};
}

export default async function Home({ params }: Props) {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);

	const sameAsProfiles = socialMediaLinks.filter((item) => item.type === "link").map((item) => item.url);

	const jsonLd = {
		"@context": "https://schema.org",
		"@graph": [
			{ "@type": "WebSite", name: "Carlos Padilla", url: SITE_URL, inLanguage: locale },
			{
				"@type": "Person",
				name: "Carlos Padilla",
				url: SITE_URL,
				sameAs: sameAsProfiles,
				jobTitle: "SOAR Cybersecurity Analyst",
				address: { "@type": "PostalAddress", addressLocality: "Almería", addressRegion: "Andalucía", addressCountry: "ES" },
			},
		],
	};

	return (
		<div>
			<script
				type="application/ld+json"
				// biome-ignore lint/security/noDangerouslySetInnerHtml: Structured JSON-LD metadata for search engines.
				dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
			/>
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
