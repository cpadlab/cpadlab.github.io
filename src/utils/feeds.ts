import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getAllPosts, isExternalUrl } from "@/utils/blog";
import { hasPostContent } from "@/utils/posts";

export const SITE_URL = (
	process.env.NEXT_PUBLIC_SITE_URL || "https://cpadlab.github.io"
).replace(/\/+$/, "");

export interface FeedEntry {
	id: string;
	title: string;
	description: string;
	url: string;
	isoDate: string;
	rfc822Date: string;
	locale: string;
	tags: string[];
}

export function escapeXml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");
}

export function getFeedEntries(): FeedEntry[] {
	const entries: FeedEntry[] = [];

	for (const locale of routing.locales) {
		for (const post of getAllPosts(locale)) {

			if (!hasPostContent(locale, post.id)) continue;

			const url = isExternalUrl(post.url)
				? post.url
				: `${SITE_URL}${getPathname({ locale, href: `/posts/${post.id}` })}`;

			const parsed = Date.parse(post.date);
			const dateObj = Number.isNaN(parsed)
				? new Date()
				: new Date(parsed);

			entries.push({
				id: `${locale}:${post.id}`,
				title: post.title,
				description: post.description,
				url,
				isoDate: dateObj.toISOString(),
				rfc822Date: dateObj.toUTCString(),
				locale,
				tags: post.tags,
			});
			
		}
	}

	return entries.sort(
		(a, b) => Date.parse(b.isoDate) - Date.parse(a.isoDate),
	);

}
