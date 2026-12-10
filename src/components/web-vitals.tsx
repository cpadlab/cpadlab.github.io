"use client";

import { useReportWebVitals } from "next/web-vitals";

export function WebVitals() {
	useReportWebVitals((metric) => {
		try {
			if (localStorage.getItem("cookie_consent") !== "accepted") return;
		} catch {
			return;
		}

		const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
		if (typeof gtag !== "function") return;

		gtag("event", metric.name, {
			value: Math.round(metric.name === "CLS" ? metric.value * 1000 : metric.value),
			event_label: metric.id,
			non_interaction: true,
		});
	});

	return null;
}
