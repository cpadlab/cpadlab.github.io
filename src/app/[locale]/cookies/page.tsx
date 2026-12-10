import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getAlternateLanguages, getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { BackLink } from "@/views/blog/components/back-link";
import { ManageCookiesButton } from "@/views/cookies/manage-button";
import { PostHeroSection } from "@/views/post/hero/section";

type Props = {
	params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {

	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "pages.cookies.metadata" });
	const pathname = getPathname({ locale, href: "/cookies" });

	return {
		title: t("title"),
		description: t("description"),
		robots: { index: false, follow: true },
		alternates: { canonical: pathname, languages: getAlternateLanguages("/cookies") },
	};
}

export default async function CookiesPage({ params }: Props) {

	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);
	const t = await getTranslations("pages.cookies");

	return (
		<main className="selection:bg-primary selection:text-background">

			<PostHeroSection />

			<article className="mx-auto w-full max-w-4xl min-w-0 px-4 py-4">

				<header className="mb-8 space-y-3 border-b border-border pb-6">
					<BackLink href="/" label={t("back_to_home")} />
					<h1 className="font-serif md:text-3xl text-2xl pt-2">{t("title")}</h1>
					<p className="text-muted-foreground leading-relaxed">{t("last_updated")}</p>
				</header>

				<div className="space-y-8 leading-relaxed text-foreground/75">

					<section className="space-y-2">
						<h2 className="font-serif text-xl text-foreground">{t("sections.what_are_cookies.title")}</h2>
						<p>{t("sections.what_are_cookies.content")}</p>
					</section>

					<section className="space-y-2">
						<h2 className="font-serif text-xl text-foreground">{t("sections.used_cookies.title")}</h2>
						<p>{t("sections.used_cookies.intro")}</p>
						<ul className="list-disc pl-5 space-y-2">
							<li>
								<strong className="text-foreground">{t("sections.used_cookies.essential_label")}</strong>{" "}
								{t("sections.used_cookies.essential_description")}
							</li>
							<li>
								<strong className="text-foreground">{t("sections.used_cookies.analytics_label")}</strong>{" "}
								{t("sections.used_cookies.analytics_description")}
							</li>
						</ul>
					</section>

					<section className="space-y-3">
						<h2 className="font-serif text-xl text-foreground">{t("sections.analytics_details.title")}</h2>
						<div className="border border-border rounded-xl overflow-x-auto">
							<table className="w-full text-left text-sm">
								<thead className="bg-muted border-b border-border text-foreground text-xs uppercase">
									<tr>
										<th className="p-3">{t("sections.analytics_details.table.identifier")}</th>
										<th className="p-3">{t("sections.analytics_details.table.provider")}</th>
										<th className="p-3">{t("sections.analytics_details.table.purpose")}</th>
										<th className="p-3">{t("sections.analytics_details.table.duration")}</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border">
									<tr>
										<td className="p-3 text-foreground">{t("sections.analytics_details.rows.ga.identifier")}</td>
										<td className="p-3">{t("sections.analytics_details.rows.ga.provider")}</td>
										<td className="p-3">{t("sections.analytics_details.rows.ga.purpose")}</td>
										<td className="p-3">{t("sections.analytics_details.rows.ga.duration")}</td>
									</tr>
									<tr>
										<td className="p-3 text-foreground">{t("sections.analytics_details.rows.consent.identifier")}</td>
										<td className="p-3">{t("sections.analytics_details.rows.consent.provider")}</td>
										<td className="p-3">{t("sections.analytics_details.rows.consent.purpose")}</td>
										<td className="p-3">{t("sections.analytics_details.rows.consent.duration")}</td>
									</tr>
								</tbody>
							</table>
						</div>
					</section>

					<section className="space-y-3">
						<h2 className="font-serif text-xl text-foreground">{t("sections.manage_consent.title")}</h2>
						<p>{t("sections.manage_consent.description")}</p>
						<div className="pt-1">
							<ManageCookiesButton />
						</div>
					</section>

					<section className="space-y-2">
						<h2 className="font-serif text-xl text-foreground">{t("sections.browser_control.title")}</h2>
						<p>{t("sections.browser_control.description")}</p>
					</section>
				</div>

				<div className="mt-12 border-t border-border pt-6">
					<BackLink href="/" label={t("back_to_home")} />
				</div>

			</article>
			
		</main>
	);
}
