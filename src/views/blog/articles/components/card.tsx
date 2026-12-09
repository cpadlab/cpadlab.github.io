import type { Locale } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { BlogPostPreview } from "@/types/blog";
import { getInternalPostHref, isExternalUrl } from "@/utils/blog";
import { formatDate } from "@/utils/dates";

interface BlogArticleCardProps {
	post: BlogPostPreview;
	locale: Locale;
	needCategory: boolean;
}

export const BlogArticleCard = ({
	post,
	locale,
	needCategory,
}: BlogArticleCardProps) => {

	const hasUrl = Boolean(post.url && post.url.trim() !== "");
	const external = hasUrl && isExternalUrl(post.url);
	const rowClassName = `block py-4 first:pt-0 space-y-1.5 group ${
		hasUrl ? "cursor-pointer" : "cursor-default"
	}`;

	const innerContent = (
		<>

			<div className="flex flex-wrap items-center gap-2 font-mono text-xs text-foreground/50">
				<time dateTime={post.date}>{formatDate(post.date, locale)}</time>
				{needCategory && (
					<>
						<span aria-hidden="true">/</span>
						<span className="uppercase">{post.category}</span>
					</>
				)}
			</div>

			<h3 className={`font-serif md:text-xl text-lg text-foreground transition-colors ${hasUrl ? "underline underline-offset-4 decoration-border group-hover:decoration-foreground" : ""}`}>{post.title}</h3>
			<p className="line-clamp-2 text-foreground/75">{post.description}</p>

			{post.tags?.length > 0 && (
				<ul className="flex flex-wrap gap-2 pt-1">
					{post.tags.map((tag) => (
						<li key={tag} className="py-1 rounded-xl text-xs bg-muted px-2">{tag}</li>
					))}
				</ul>
			)}

		</>
	);

	return (
		<li>
			<article>
				{hasUrl && !external ? (
					<Link
						href={getInternalPostHref(post.url)}
						className={rowClassName}
					>
						{innerContent}
					</Link>
				) : (
					<a
						href={hasUrl ? post.url : undefined}
						target={external ? "_blank" : undefined}
						rel={external ? "noopener noreferrer" : undefined}
						className={rowClassName}
					>
						{innerContent}
					</a>
				)}
			</article>
		</li>
	);
};
