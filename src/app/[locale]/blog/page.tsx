import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { getPostsByCategory } from "@/utils/blog";
import { BlogArticlesSection } from "@/views/blog/articles/section";
import { BlogHeroSection } from "@/views/blog/hero/section";

type Props = {
	params: Promise<{ locale: string }>;
};

export default async function BlogPage({ params }: Props) {
	
	const { locale } = await params;

	if (!hasLocale(routing.locales, locale)) {
		notFound();
	}

	setRequestLocale(locale);
	const t = await getTranslations("pages.blog");
	const articles = getPostsByCategory(locale, "Article");

	return (
		<div className="md:max-w-[80%] mx-auto">
			<main className="selection:bg-primary selection:text-background">
				<BlogHeroSection />
				<div className="h-px mx-4 bg-border" />
				<BlogArticlesSection needCategory={false} title={t("sections.articles.title")} description={t("sections.articles.description")} posts={articles} emptyMessage={t("sections.articles.empty_message")} />
			</main>
		</div>
	);
}
