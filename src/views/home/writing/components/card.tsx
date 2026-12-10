import { ArrowRightIcon } from "@keyline-icons/react";
import type { Locale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { BlogPostPreview } from "@/types/blog";
import { getInternalPostHref, isExternalUrl } from "@/utils/blog";
import { formatDate } from "@/utils/dates";

interface Props {
	post: BlogPostPreview;
	locale: Locale;
	readingTimeMinutes: number | null;
	featured?: boolean;
	index?: number;
}

export const HomeWritingCard = async ({
	post,
	locale,
	readingTimeMinutes,
	featured = false,
	index = 0,
}: Props) => {

	const t = await getTranslations("pages.home.writing");
	const hasUrl = Boolean(post.url && post.url.trim() !== "");
	const external = hasUrl && isExternalUrl(post.url);
	const href = hasUrl ? getInternalPostHref(post.url) : undefined;

	const cardContent = featured ? (
		<div className="flex h-full flex-col justify-between gap-6 rounded-2xl bg-muted p-6 md:p-8 transition-colors group-hover:bg-muted/80">
			
			<div className="space-y-4">
				
				<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
					<span className="uppercase tracking-wider text-foreground/70">{t("latest")}</span>
					<div className="flex items-center gap-2">
						<time dateTime={post.date}>{formatDate(post.date, locale)}</time>
						{readingTimeMinutes !== null && (
							<>
								<span aria-hidden="true">·</span>
								<span>{t("reading_time", { minutes: readingTimeMinutes })}</span>
							</>
						)}
					</div>
				</div>

				<h3 className="font-serif md:text-3xl text-2xl leading-tight text-foreground transition-colors group-hover:text-primary">{post.title}</h3>
				<p className="text-foreground/75 leading-relaxed">{post.description}</p>

			</div>

			<div className="space-y-4">
				
				{post.tags?.length > 0 && (
					<ul className="flex flex-wrap gap-1.5">
						{post.tags.map((tag) => (
							<li key={tag} className="py-1 rounded-xl text-xs bg-background px-2">
								#{tag}
							</li>
						))}
					</ul>
				)}

				{hasUrl && (
					<div className="inline-flex items-center gap-1.5 text-sm text-foreground underline underline-offset-4 decoration-border transition-colors group-hover:decoration-foreground/50">
						<span>{t("read_article")}</span>
						<ArrowRightIcon aria-hidden="true" className="size-3.5" />
					</div>
				)}

			</div>

		</div>
	) : (
		<div className="space-y-2.5 py-5 first:pt-0 last:pb-0">
			
			<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">	
				<div className="flex items-center gap-2">
					<span className="font-serif text-foreground/50">{String(index + 1).padStart(2, "0")}</span>
					<span aria-hidden="true">/</span>
					<time dateTime={post.date}>{formatDate(post.date, locale)}</time>
					{readingTimeMinutes !== null && (
						<>
							<span aria-hidden="true">·</span>
							<span>{t("reading_time", { minutes: readingTimeMinutes })}</span>
						</>
					)}
				</div>
				<ArrowRightIcon aria-hidden="true" className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
			</div>

			<h3 className="font-serif md:text-xl text-lg text-foreground underline underline-offset-4 decoration-border transition-colors group-hover:decoration-foreground/50">{post.title}</h3>
			<p className="line-clamp-2 text-sm text-foreground/75 leading-relaxed">{post.description}</p>

			{post.tags?.length > 0 && (
				<ul className="flex flex-wrap gap-2 pt-0.5">
					{post.tags.map((tag) => (
						<li key={tag} className="py-1 rounded-xl text-xs bg-muted px-2">
							#{tag}
						</li>
					))}
				</ul>
			)}

		</div>
	);

	return (
		<article className={featured ? "h-full" : undefined}>
			{hasUrl && !external && href ? (
				<Link href={href} className="group block h-full">
					{cardContent}
				</Link>
			) : (
				<a href={hasUrl ? post.url : undefined} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} className="group block h-full">
					{cardContent}
				</a>
			)}
		</article>
	);
};
