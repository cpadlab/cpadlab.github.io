import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getPostById } from "@/utils/blog";
import { SITE_URL } from "@/utils/feeds";
import { getAllStaticPostParams, getPostContent, hasPostContent } from "@/utils/posts";
import { PostArticleSection } from "@/views/post/article/section";
import { PostHeroSection } from "@/views/post/hero/section";

type Props = {
	params: Promise<{ locale: string; slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
	return getAllStaticPostParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {

	const { locale, slug } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);

	const post = getPostById(locale, slug);
	if (!post || !hasPostContent(locale, slug)) notFound();

	const href = `/posts/${slug}`;
	const pathname = getPathname({ locale, href });
	const languages = Object.fromEntries(
		routing.locales
			.filter((targetLocale) => getPostById(targetLocale, slug) && hasPostContent(targetLocale, slug))
			.map((targetLocale) => [targetLocale, getPathname({ locale: targetLocale, href })]),
	);

	const publishedTime = Date.parse(post.date) ? new Date(post.date).toISOString() : undefined;

	return {
		title: post.title,
		description: post.description,
		authors: [{ name: "Carlos Padilla", url: SITE_URL }],
		...(post.tags?.length > 0 && { keywords: post.tags }),
		alternates: { canonical: pathname, languages },
		openGraph: {
			type: "article",
			title: post.title,
			description: post.description,
			url: `${SITE_URL}${pathname}`,
			authors: ["Carlos Padilla"],
			...(publishedTime && { publishedTime }),
			...(post.tags?.length > 0 && { tags: post.tags }),
			...(post.cover && { images: [{ url: post.cover }] }),
		},
		twitter: {
			card: "summary_large_image",
			title: post.title,
			description: post.description,
			...(post.cover && { images: [post.cover] }),
		},
	};

}

export default async function PostPage({ params }: Props) {
	
	const { locale, slug } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);

	const post = getPostById(locale, slug);
	const postContent = getPostContent(locale, slug);
	if (!post || !postContent) notFound();

	const pathname = getPathname({ locale, href: `/posts/${slug}` });
	const publishedTime = Date.parse(post.date) ? new Date(post.date).toISOString() : post.date;

	const jsonLd = {
		"@context": "https://schema.org",
		"@type": "BlogPosting",
		headline: post.title,
		description: post.description,
		datePublished: publishedTime,
		url: `${SITE_URL}${pathname}`,
		author: { "@type": "Person", name: "Carlos Padilla", url: SITE_URL },
		...(post.cover && { image: `${SITE_URL}${post.cover}` }),
		...(post.tags?.length > 0 && { keywords: post.tags.join(", ") }),
	};

	return (
		<main className="selection:bg-primary selection:text-background">
			<script
				type="application/ld+json"
				// biome-ignore lint/security/noDangerouslySetInnerHtml: Structured JSON-LD metadata for search engines.
				dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
			/>
			<PostHeroSection />
			<PostArticleSection post={post} content={postContent.content} readingTimeMinutes={postContent.readingTimeMinutes} publishedTime={publishedTime} locale={locale} />
		</main>
	);
}
