"use client";

import { ArrowUpRightIcon } from "@keyline-icons/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { socialMediaLinks } from "@/assets/content/social-media";
import { Link } from "@/i18n/navigation";

export const Footer = () => {

	const t = useTranslations("components.footer");
	const [madridTime, setMadridTime] = useState("");
	const [currentYear, setCurrentYear] = useState(2026);
	const [currentDateTime, setCurrentDateTime] = useState("");

	useEffect(() => {
		const updateTime = () => {
			const now = new Date();
			setCurrentYear(now.getFullYear());
			setMadridTime(
				now.toLocaleTimeString("en-GB", {
					timeZone: "Europe/Madrid",
					hour: "2-digit",
					minute: "2-digit",
					second: "2-digit",
					hour12: false,
					timeZoneName: "short",
				}),
			);
			setCurrentDateTime(
				new Intl.DateTimeFormat("en-CA", {
					timeZone: "Europe/Madrid",
					year: "numeric",
					month: "2-digit",
					day: "2-digit",
					hour: "2-digit",
					minute: "2-digit",
					second: "2-digit",
					hour12: false,
				}).format(now),
			);
		};

		updateTime();
		const interval = setInterval(updateTime, 1000);
		return () => clearInterval(interval);

	}, []);

	return (
		<footer className="mt-8 w-full selection:bg-primary selection:text-background">
			
			<div className="flex justify-center mx-4">
				<div className="h-px bg-border w-full md:max-w-[80%]" />
			</div>

			<div className="md:max-w-[80%] mx-auto px-4 py-10">
				<div className="grid gap-8 md:grid-cols-12 pb-8">
					
					<div className="md:col-span-6 space-y-3">
						<Link href="/" className="inline-block font-serif md:text-2xl text-xl text-foreground transition-opacity hover:opacity-75">
							<span>Carlos Padilla</span>
							<span className="text-primary">.</span>
						</Link>
						<p className="max-w-sm text-sm text-foreground/75 leading-relaxed">{t("tagline")}</p>
						<p className="text-xs text-muted-foreground">
							{t("based_in")}{" "}
							<time dateTime={currentDateTime} suppressHydrationWarning>
								{madridTime || "--:--:-- CET"}
							</time>
						</p>
					</div>

					<nav aria-label={t("explore")} className="md:col-span-3 space-y-3">
						<p className="text-xs uppercase text-muted-foreground">{t("explore")}</p>
						<ul className="space-y-2 text-sm">
							<li>
								<Link href="/" className="text-foreground/75 transition-colors underline underline-offset-4 decoration-border hover:text-foreground hover:decoration-foreground/50">
									<span>{t("home")}</span>
								</Link>
							</li>
							<li>
								<Link href="/projects" className="text-foreground/75 transition-colors underline underline-offset-4 decoration-border hover:text-foreground hover:decoration-foreground/50">
									<span>{t("projects")}</span>
								</Link>
							</li>
							<li>
								<Link href="/blog" className="text-foreground/75 transition-colors underline underline-offset-4 decoration-border hover:text-foreground hover:decoration-foreground/50">
									<span>{t("blog")}</span>
								</Link>
							</li>
							<li>
								<Link href="/cookies" className="text-foreground/75 transition-colors underline underline-offset-4 decoration-border hover:text-foreground hover:decoration-foreground/50">
									<span>{t("cookie_policy")}</span>
								</Link>
							</li>
						</ul>
					</nav>

					<nav aria-label={t("connect")} className="md:col-span-3 space-y-3">
						<p className="text-xs uppercase text-muted-foreground">{t("connect")}</p>
						<ul className="space-y-2 text-sm">
							{socialMediaLinks.map((item) => {
								const isEmail = item.type === "email";
								return (
									<li key={item.name}>
										<a href={item.url} {...(!isEmail && { target: "_blank", rel: "noopener noreferrer external me" })} aria-label={isEmail ? `${item.name} (${item.url.replace("mailto:", "")})` : t("opens_in_new_tab", { name: item.name })} className="inline-flex items-center gap-1 text-foreground/75 transition-colors underline underline-offset-4 decoration-border hover:text-foreground hover:decoration-foreground/50">
											<span>{item.name}</span>
											{!isEmail && (
												<ArrowUpRightIcon aria-hidden="true" className="size-3.5 text-muted-foreground" />
											)}
										</a>
									</li>
								);
							})}
						</ul>
					</nav>

				</div>

				<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground">
					<p>© {currentYear} Carlos Padilla. {t("rights")}</p>
					<div className="flex flex-wrap items-center gap-4">
						<a href="/rss.xml" className="w-fit transition-colors underline underline-offset-4 decoration-border hover:text-foreground hover:decoration-foreground/50">RSS</a>
						<a href="/atom.xml" className="w-fit transition-colors underline underline-offset-4 decoration-border hover:text-foreground hover:decoration-foreground/50">Atom</a>
						<Link href="/cookies" className="w-fit transition-colors underline underline-offset-4 decoration-border hover:text-foreground hover:decoration-foreground/50">
							{t("cookie_policy")}
						</Link>
					</div>
				</div>
				
			</div>
		</footer>
	);
};
