import { ArrowLeftIcon } from "@keyline-icons/react";
import type { Metadata } from "next";
import { Hedvig_Letters_Sans, Hedvig_Letters_Serif, IBM_Plex_Mono } from "next/font/google";
import Link from "next/link";
import { NextIntlClientProvider } from "next-intl";
import enMessages from "@/assets/locales/en.json";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import "./globals.css";

const hedvigSans = Hedvig_Letters_Sans({ variable: "--font-hedvig-sans", subsets: ["latin"], weight: "400" });
const hedvigSerif = Hedvig_Letters_Serif({ variable: "--font-hedvig-serif", subsets: ["latin"] });
const ibmPlexMono = IBM_Plex_Mono({ variable: "--font-ibm-plex-mono", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
	title: "404 - Page Not Found | Carlos Padilla",
	description: "The page you are looking for does not exist or has been moved.",
	robots: { index: false, follow: false },
};

export default function NotFound() {
	return (
		<html lang="en" className={`${hedvigSans.variable} ${hedvigSerif.variable} ${ibmPlexMono.variable} h-full antialiased`}>
			<body className="min-h-full flex flex-col font-sans">
				<NextIntlClientProvider locale="en" messages={enMessages} formats={{}} now={new Date(0)} timeZone="Europe/Madrid">
					<Header />
					<main className="flex-1 flex items-center">
						<div className="md:max-w-[80%] mx-auto w-full px-4 py-12 selection:bg-primary selection:text-background">
							<div className="max-w-xl space-y-4">
								<p className="text-xs uppercase text-primary">Status 404</p>
								<h1 className="font-serif md:text-4xl text-2xl text-foreground">404: Lost in the code.</h1>
								<p className="text-foreground/75 leading-relaxed">
									It looks like you&apos;ve reached a dead end. But don&apos;t worry—there&apos;s still plenty of code to explore.
								</p>
								<div className="pt-2">
									<Link href="/" className="inline-flex items-center gap-1.5 text-sm text-foreground/75 transition-colors hover:text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground/50">
										<ArrowLeftIcon aria-hidden="true" className="size-4" />
										<span>Let&apos;s keep exploring</span>
									</Link>
								</div>
							</div>
						</div>
					</main>
					<Footer />
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
