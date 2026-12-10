"use client";

import { useTranslations } from "next-intl";

type ManageCookiesButtonProps = {
	label?: string;
};

export const ManageCookiesButton = ({ label }: ManageCookiesButtonProps) => {
	
	const t = useTranslations("pages.cookies.sections.manage_consent");

	const handleOpen = () => {
		window.dispatchEvent(new CustomEvent("open-cookie-settings"));
	};

	return (
		<button type="button" onClick={handleOpen} className="rounded-xl bg-muted px-4 py-2 text-xs text-foreground transition-opacity hover:opacity-80 cursor-pointer">
			{label ?? t("button")}
		</button>
	);
};
