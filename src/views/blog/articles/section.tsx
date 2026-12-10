import { getLocale, getTranslations } from "next-intl/server";
import type { BlogPostPreview } from "@/types/blog";
import { BlogArticleCard } from "./components/card";

interface BlogArticlesSectionProps {
	title: string;
	description: string;
	needCategory: boolean;
	posts: BlogPostPreview[];
	emptyMessage?: string;
}

export const BlogArticlesSection = async ({
	title,
	description,
	posts,
	needCategory,
	emptyMessage,
}: BlogArticlesSectionProps) => {

	const locale = await getLocale();
	const t = await getTranslations("pages.blog");
	const headingId = `blog-${title.toLowerCase().replace(/\s+/g, "-")}`;

	return (
		<section aria-labelledby={headingId} className="m-4 space-y-2 mx-auto selection:bg-primary selection:text-background grid md:grid-cols-3 grid-cols-1 md:gap-8 gap-4 px-4 py-4">
			
			<div className="space-y-2">
				<h2 id={headingId} className="font-serif md:text-2xl text-lg">{title}</h2>
				<p className="text-foreground/50">{description}</p>
				<p className="font-mono text-xs text-muted-foreground w-full">
					{t("posts_count", {
						count: posts.length.toString().padStart(2, "0"),
					})}
				</p>
			</div>

			{posts.length > 0 ? (
				<ul className="divide-y divide-border col-span-2 space-y-2">
					{posts.map((post) => (
						<BlogArticleCard key={post.id} post={post} locale={locale} needCategory={needCategory} />
					))}
				</ul>
			) : (
				<div className="col-span-2 border-t border-border py-4">
					<p className="text-sm text-muted-foreground">{emptyMessage ?? t("sections.articles.empty_message")}</p>
				</div>
			)}
			
		</section>
	);
};
