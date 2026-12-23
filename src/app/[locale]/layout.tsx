import type { Metadata } from "next";
import { Hedvig_Letters_Sans, Hedvig_Letters_Serif, IBM_Plex_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import Script from "next/script";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { CookieBanner } from "@/components/cookies";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { HeroBanner } from "@/components/hero-banner";
import { WebVitals } from "@/components/web-vitals";
import { getAlternateLanguages, getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/utils/feeds";
import "../globals.css";

const hedvigSans = Hedvig_Letters_Sans({ variable: "--font-hedvig-sans", subsets: ["latin"], weight: "400" });
const hedvigSerif = Hedvig_Letters_Serif({ variable: "--font-hedvig-serif", subsets: ["latin"] });
const ibmPlexMono = IBM_Plex_Mono({ variable: "--font-ibm-plex-mono", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export function generateStaticParams() {
	return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {

	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "metadata" });
	const pathname = getPathname({ locale, href: "/" });

	return {
		metadataBase: new URL(SITE_URL),
		title: { default: t("title.default"), template: t("title.template") },
		description: t("description"),
		applicationName: t("application_name"),
		authors: [{ name: "Carlos Padilla", url: SITE_URL }],
		creator: "Carlos Padilla",
		alternates: {
			canonical: pathname,
			languages: getAlternateLanguages("/"),
			types: {
				"application/rss+xml": `${SITE_URL}/rss.xml`,
				"application/atom+xml": `${SITE_URL}/atom.xml`,
			},
		},
		robots: {
			index: true,
			follow: true,
			googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
		},
		openGraph: {
			type: "website",
			locale: t("open_graph.locale"),
			url: pathname === "/" ? SITE_URL : `${SITE_URL}${pathname}`,
			siteName: t("open_graph.site_name"),
			title: t("open_graph.title"),
			description: t("open_graph.description"),
		},
		twitter: { card: "summary_large_image", title: t("open_graph.title"), description: t("open_graph.description") },
	};
}

type Props = Readonly<{
	children: React.ReactNode;
	params: Promise<{ locale: string }>;
}>;

export default async function LocaleLayout({ children, params }: Props) {
	
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();

	setRequestLocale(locale);
	const messages = await getMessages();

	return (
		<html lang={locale} className={`${hedvigSans.variable} ${hedvigSerif.variable} ${ibmPlexMono.variable} h-full antialiased`}>
			<head>
				<Script id="google-consent-init" strategy="afterInteractive">
					{`
						window.dataLayer = window.dataLayer || [];
						function gtag(){dataLayer.push(arguments);}
						var hasConsent = false;
						try {
							hasConsent = localStorage.getItem("cookie_consent") === "accepted";
						} catch (e) {}
						gtag('consent', 'default', {
							'analytics_storage': hasConsent ? 'granted' : 'denied',
							'ad_storage': hasConsent ? 'granted' : 'denied',
							'ad_user_data': hasConsent ? 'granted' : 'denied',
							'ad_personalization': hasConsent ? 'granted' : 'denied'
						});
						gtag('js', new Date());
						gtag('config', 'GTM-KMFCHKPF');
					`}
				</Script>
				<Script id="gtm-script" src="https://www.googletagmanager.com/gtag/js?id=GTM-KMFCHKPF" strategy="afterInteractive" />
			</head>
			<body className="min-h-full flex flex-col font-sans">
				<NextIntlClientProvider messages={messages}>
					<Header />
					<HeroBanner />
					<main className="flex-1">{children}</main>
					<Footer />
					<CookieBanner />
					<WebVitals />
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
