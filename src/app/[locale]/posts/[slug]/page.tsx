import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { getPostById } from "@/utils/blog";
import { getAllStaticPostParams, getPostContent } from "@/utils/posts";
import { PostArticleSection } from "@/views/post/article/section";
import { PostHeroSection } from "@/views/post/hero/section";

type Props = {
	params: Promise<{ locale: string; slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
	return getAllStaticPostParams();
}

export default async function PostPage({ params }: Props) {
	
	const { locale, slug } = await params;

	if (!hasLocale(routing.locales, locale)) {
		notFound();
	}

	setRequestLocale(locale);

	const post = getPostById(locale, slug);
	const postContent = getPostContent(locale, slug);

	if (!post || !postContent) {
		notFound();
	}

	const publishedTime = Date.parse(post.date)
		? new Date(post.date).toISOString()
		: post.date;

	return (
		<main className="selection:bg-primary selection:text-background">
			<PostHeroSection />
			<PostArticleSection post={post} content={postContent.content} readingTimeMinutes={postContent.readingTimeMinutes} publishedTime={publishedTime} locale={locale} />
		</main>
	);
}
