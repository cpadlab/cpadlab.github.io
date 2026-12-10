import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getAlternateLanguages, getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getPostsByCategory } from "@/utils/blog";
import { SITE_URL } from "@/utils/feeds";
import { BlogArticlesSection } from "@/views/blog/articles/section";
import { BlogHeroSection } from "@/views/blog/hero/section";

type Props = {
	params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {

	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "pages.blog.metadata" });
	const pathname = getPathname({ locale, href: "/blog" });

	return {
		title: t("title"),
		description: t("description"),
		alternates: {
			canonical: pathname,
			languages: getAlternateLanguages("/blog"),
			types: {
				"application/rss+xml": `${SITE_URL}/rss.xml`,
				"application/atom+xml": `${SITE_URL}/atom.xml`,
			},
		},
		openGraph: { title: t("title"), description: t("description"), url: `${SITE_URL}${pathname}`, type: "website" },
		twitter: { card: "summary_large_image", title: t("title"), description: t("description") },
	};

}

export default async function BlogPage({ params }: Props) {
	
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);
	const t = await getTranslations("pages.blog");
	const articles = getPostsByCategory(locale, "Article");

	return (
		<div className="md:max-w-[80%] mx-auto">
			<div className="selection:bg-primary selection:text-background">
				<BlogHeroSection />
				<div className="h-px mx-4 bg-border" />
				<BlogArticlesSection needCategory={false} title={t("sections.articles.title")} description={t("sections.articles.description")} posts={articles} emptyMessage={t("sections.articles.empty_message")} />
			</div>
		</div>
	);
}
