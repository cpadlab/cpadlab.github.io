"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { initAnalytics } from "@/lib/firebase/config";

const COOKIE_CONSENT_KEY = "cookie_consent";

const updateGoogleConsent = (granted: boolean) => {
	if (
		typeof window !== "undefined" &&
		typeof (window as unknown as { gtag?: (...args: unknown[]) => void })
			.gtag === "function"
	) {
		(window as unknown as { gtag: (...args: unknown[]) => void }).gtag(
			"consent",
			"update",
			{
				analytics_storage: granted ? "granted" : "denied",
				ad_storage: granted ? "granted" : "denied",
				ad_user_data: granted ? "granted" : "denied",
				ad_personalization: granted ? "granted" : "denied",
			},
		);
	}
};

export const CookieBanner = () => {

	const t = useTranslations("components.cookies");
	const [isVisible, setIsVisible] = useState(false);

	useEffect(() => {
		
		let timer: ReturnType<typeof setTimeout> | undefined;

		try {
			const consent = localStorage.getItem(COOKIE_CONSENT_KEY);

			if (consent === "accepted") {
				updateGoogleConsent(true);
				void initAnalytics();
			} else if (!consent) {
				timer = setTimeout(() => {
					setIsVisible(true);
				}, 800);
			}
		} catch {}

		const handleOpenSettings = () => {
			setIsVisible(true);
		};

		window.addEventListener("open-cookie-settings", handleOpenSettings);
		return () => {
			if (timer) clearTimeout(timer);
			window.removeEventListener(
				"open-cookie-settings",
				handleOpenSettings,
			);
		};

	}, []);

	const handleAccept = () => {

		try {
			localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
		} catch {}

		updateGoogleConsent(true);
		void initAnalytics();
		setIsVisible(false);

	};

	const handleDecline = () => {

		try {
			localStorage.setItem(COOKIE_CONSENT_KEY, "declined");
		} catch {}

		updateGoogleConsent(false);
		setIsVisible(false);

	};

	if (!isVisible) {
		return null;
	}

	return (
		<aside aria-label={t("aria_label")} className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-50 rounded-2xl border border-border bg-background/95 backdrop-blur-md p-5 shadow-lg space-y-3 selection:bg-primary selection:text-background">
			
			<div className="space-y-1">
				<div className="flex items-center justify-between gap-2">
					<h2 className="font-serif text-base text-foreground">{t("title")}</h2>
					<span className="text-xs text-muted-foreground">{t("badge")}</span>
				</div>
				<p className="text-xs leading-relaxed text-foreground/75">{t("description")}</p>
			</div>

			<div className="flex items-center justify-between gap-3 pt-1">
				<Link href="/cookies" className="text-xs text-muted-foreground transition-colors hover:text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground/50">
					<span>{t("policy_link")}</span>
				</Link>
				<div className="flex items-center gap-2">
					<button type="button" onClick={handleDecline} className="rounded-xl bg-muted px-3 py-1.5 text-xs text-foreground transition-opacity hover:opacity-80 cursor-pointer">
						<span>{t("decline")}</span>
					</button>
					<button type="button" onClick={handleAccept} className="rounded-xl bg-foreground px-3 py-1.5 text-xs text-background transition-opacity hover:opacity-85 cursor-pointer" >
						<span>{t("accept")}</span>
					</button>
				</div>
			</div>

		</aside>
	);
};
