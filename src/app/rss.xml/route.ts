import { escapeXml, getFeedEntries, SITE_URL } from "@/utils/feeds";

export const dynamic = "force-static";

export function GET() {
    
	const entries = getFeedEntries();
	const lastBuildDate = entries[0]?.rfc822Date ?? new Date().toUTCString();

	const itemsXml = entries
		.map(
			(entry) => `    <item>
      <title>${escapeXml(entry.title)}</title>
      <link>${escapeXml(entry.url)}</link>
      <guid isPermaLink="true">${escapeXml(entry.url)}</guid>
      <pubDate>${entry.rfc822Date}</pubDate>
      <description>${escapeXml(entry.description)}</description>
      ${entry.tags.map((tag) => `<category>${escapeXml(tag)}</category>`).join("\n      ")}
    </item>`,
		)
		.join("\n");

	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Carlos Padilla — Blog</title>
    <link>${SITE_URL}/blog</link>
    <description>Technical writeups on software engineering, cybersecurity automations, Python libraries, and AI systems.</description>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

	return new Response(xml, {
		headers: {
			"Content-Type": "application/rss+xml; charset=utf-8",
		},
	});

}
