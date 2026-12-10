import { escapeXml, getFeedEntries, SITE_URL } from "@/utils/feeds";

export const dynamic = "force-static";

export function GET() {

	const entries = getFeedEntries();
	const updated = entries[0]?.isoDate ?? new Date().toISOString();

	const entriesXml = entries
		.map(
			(entry) => `  <entry>
    <id>${escapeXml(entry.url)}</id>
    <title>${escapeXml(entry.title)}</title>
    <link href="${escapeXml(entry.url)}" rel="alternate" />
    <updated>${entry.isoDate}</updated>
    <summary>${escapeXml(entry.description)}</summary>
    <author>
      <name>Carlos Padilla</name>
      <uri>${SITE_URL}</uri>
    </author>
    ${entry.tags.map((tag) => `<category term="${escapeXml(tag)}" />`).join("\n    ")}
  </entry>`,
		)
		.join("\n");

	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${SITE_URL}/atom.xml</id>
  <title>Carlos Padilla — Blog</title>
  <subtitle>Technical writeups on software engineering, cybersecurity automations, Python libraries, and AI systems.</subtitle>
  <link href="${SITE_URL}/atom.xml" rel="self" type="application/atom+xml" />
  <link href="${SITE_URL}/blog" rel="alternate" type="text/html" />
  <updated>${updated}</updated>
  <author>
    <name>Carlos Padilla</name>
    <uri>${SITE_URL}</uri>
  </author>
${entriesXml}
</feed>
`;

	return new Response(xml, {
		headers: {
			"Content-Type": "application/atom+xml; charset=utf-8",
		},
	});
    
}
