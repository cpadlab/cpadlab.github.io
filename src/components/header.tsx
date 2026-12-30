"use client";

import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { getPathname, Link, usePathname } from "@/i18n/navigation";

export const Header = () => {

	const locale = useLocale();
	const pathname = usePathname();
	const t = useTranslations("components.header");
	const [time, setTime] = useState("");

	const nextLocale = locale === "es" ? "en" : "es";
	const targetPathname = pathname === "/_not-found" ? "/" : pathname;
	const switchHref = getPathname({
		locale: nextLocale,
		href: targetPathname,
	});

	useEffect(() => {

		const updateTime = () => {
			setTime(
				new Date().toLocaleTimeString("en-GB", {
					timeZone: "Europe/Madrid",
					hour: "2-digit",
					minute: "2-digit",
					second: "2-digit",
					hour12: false,
					timeZoneName: "short",
				}),
			);
		};

		updateTime();
		const interval = setInterval(updateTime, 1000);
		return () => clearInterval(interval);

	}, []);

	return (
		<div className="md:max-w-[80%] mx-auto w-full">
			<header className="grid grid-cols-3 selection:bg-primary selection:text-background items-center md:m-8 m-4 md:mt-4 md:mb-0 mb-0">
				
				<Link href="/">Carlos Padilla</Link>

				<div className="justify-self-center flex flex-col items-center text-foreground/50">
					<time className="justify-self-center text-foreground/50" suppressHydrationWarning>{time || "--:--:-- CET"}</time>
					<p className="md:block hidden bg-primary text-background">36.8381° N · 2.4597° W</p>
				</div>

				<nav className="justify-self-end flex items-center gap-4">
					<Link className="transition-colors underline underline-offset-4 decoration-border hover:decoration-foreground/50 whitespace-nowrap md:block hidden" href="/">{t("home")}</Link>
					<Link className="transition-colors underline underline-offset-4 decoration-border hover:decoration-foreground/50 whitespace-nowrap md:block hidden" href="/projects">{t("projects")}</Link>
					<Link className="transition-colors underline underline-offset-4 decoration-border hover:decoration-foreground/50 whitespace-nowrap" href="/blog">{t("blog")}</Link>
					<div className="h-px -rotate-45 w-4 bg-foreground/25" />
					<NextLink className="transition-colors underline underline-offset-4 decoration-border hover:decoration-foreground/50 whitespace-nowrap" href={switchHref} hrefLang={nextLocale}>
						{nextLocale.toUpperCase()}
					</NextLink>
				</nav>

			</header>
		</div>
	);
};
