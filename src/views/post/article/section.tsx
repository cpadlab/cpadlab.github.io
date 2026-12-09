import type { Locale } from "next-intl";
import type { BlogPost } from "@/types/blog";
import { PostFooter } from "./components/footer";
import { PostHeader } from "./components/header";
import { MarkdownRenderer } from "./components/markdown";

interface PostArticleSectionProps {
	post: BlogPost;
	content: string;
	readingTimeMinutes: number;
	publishedTime: string;
	locale: Locale;
}

export const PostArticleSection = ({
	post,
	content,
	readingTimeMinutes,
	publishedTime,
	locale,
}: PostArticleSectionProps) => {
	return (
		<article className="mx-auto w-full max-w-4xl min-w-0 px-4 py-4">
			<PostHeader post={post} locale={locale} publishedTime={publishedTime} readingTimeMinutes={readingTimeMinutes} />
			<MarkdownRenderer content={content} />
			<PostFooter />
		</article>
	);
};
