const DATE_LOCALE_MAP: Record<string, string> = {
	en: "en-GB",
	es: "es-ES",
};

export function formatDate(date: string, locale = "en"): string {
	
	const parsedDate = new Date(date);

	if (Number.isNaN(parsedDate.getTime())) {
		return date;
	}

	return new Intl.DateTimeFormat(DATE_LOCALE_MAP[locale] ?? "en-GB", {
		day: "2-digit",
		month: "short",
		year: "numeric",
	}).format(parsedDate);

}
