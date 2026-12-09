import type { Locale } from "next-intl";
import { getTranslations } from "next-intl/server";
import type { BlogPost } from "@/types/blog";
import { formatDate } from "@/utils/dates";
import { BackLink } from "@/views/blog/components/back-link";

interface PostHeaderProps {
	post: BlogPost;
	locale: Locale;
	publishedTime: string;
	readingTimeMinutes: number;
}

export const PostHeader = async ({
	post,
	locale,
	publishedTime,
	readingTimeMinutes,
}: PostHeaderProps) => {

	const t = await getTranslations("pages.post");

	return (
		<header className="mb-8 space-y-3 border-b border-border pb-6">
			
			<BackLink href="/blog" label={t("back_to_blog")} />
			<h1 className="font-serif md:text-3xl text-2xl pt-2">{post.title}</h1>

			<div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 font-mono text-xs uppercase text-muted-foreground">
				<time dateTime={publishedTime}>{formatDate(post.date, locale)}</time>
				<span aria-hidden="true">/</span>
				<span>{post.category}</span>
				<span aria-hidden="true">/</span>
				<span>{t("reading_time", { minutes: readingTimeMinutes })}</span>
			</div>

			<p className="text-muted-foreground leading-relaxed">{post.description}</p>

			{post.tags?.length > 0 && (
				<ul className="flex flex-wrap gap-2 pt-1">
					{post.tags.map((tag) => (
						<li key={tag} className="py-1 rounded-xl text-xs bg-muted px-2">{tag}</li>
					))}
				</ul>
			)}

		</header>
	);
};
