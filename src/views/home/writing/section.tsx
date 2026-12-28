import { ArrowRightIcon } from "@keyline-icons/react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getRecentPosts } from "@/utils/blog";
import { getPostContent } from "@/utils/posts";
import { HomeWritingCard } from "./components/card";

export const HomeWritingSection = async () => {
	
	const locale = await getLocale();
	const t = await getTranslations("pages.home.writing");
	const posts = getRecentPosts(locale, 3);

	if (posts.length === 0) {
		return null;
	}

	const [featuredPost, ...otherPosts] = posts;
	const featuredContent = getPostContent(locale, featuredPost.id);

	return (
		<div className="md:max-w-[80%] mx-auto">
			<section className="m-4 space-y-6 mx-auto selection:bg-primary selection:text-background px-4 py-4">
				
				<div>
					<h2 className="font-serif md:text-2xl text-lg">
						<span className="text-primary">03.</span> {t("title")}
					</h2>
				</div>

				<ul className="divide-y divide-border md:hidden">
					{posts.map((post, index) => {
						const postContent = getPostContent(locale, post.id);
						return (
							<li key={post.id} className="py-6 first:pt-0 last:pb-0">
								<HomeWritingCard post={post} locale={locale} readingTimeMinutes={postContent?.readingTimeMinutes ?? null} index={index} />
							</li>
						);
					})}
				</ul>

				<div className={`hidden md:grid gap-8 ${otherPosts.length > 0 ? "md:grid-cols-2" : ""}`}>
					
					<HomeWritingCard post={featuredPost} locale={locale} readingTimeMinutes={ featuredContent?.readingTimeMinutes ?? null} featured={true} />

					{otherPosts.length > 0 && (
						<ul className="divide-y divide-border flex flex-col justify-center">
							{otherPosts.map((post, index) => {
								const postContent = getPostContent(locale, post.id);
								return (
									<li key={post.id} className="py-6 first:pt-0 last:pb-0">
										<HomeWritingCard post={post} locale={locale} readingTimeMinutes={ postContent?.readingTimeMinutes ?? null} index={index + 1} />
									</li>
								);
							})}
						</ul>
					)}

				</div>

				<div>
					<Link href="/blog" className="inline-flex items-center gap-1.5 text-xs uppercase text-muted-foreground transition-colors hover:text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground/50">
						<span>{t("view_all")}</span>
						<ArrowRightIcon aria-hidden="true" className="size-3.5" />
					</Link>
				</div>

			</section>
		</div>
	);
};
