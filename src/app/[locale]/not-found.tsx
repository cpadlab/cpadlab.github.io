import { ArrowLeftIcon } from "@keyline-icons/react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations("pages.not_found.metadata");
	return {
		title: t("title"),
		description: t("description"),
		robots: { index: false, follow: false },
	};
}

export default async function NotFound() {

	const t = await getTranslations("pages.not_found");

	return (
		<div className="md:max-w-[80%] mx-auto w-full px-4 py-12 selection:bg-primary selection:text-background">
			<div className="max-w-xl space-y-4">
				
				<p className="text-xs uppercase text-primary">{t("status")}</p>
				<h1 className="font-serif md:text-4xl text-2xl text-foreground">{t("title")}</h1>
				<p className="text-foreground/75 leading-relaxed">{t("description")}</p>
				
				<div className="pt-2">
					<Link href="/" className="inline-flex items-center gap-1.5 text-sm text-foreground/75 transition-colors hover:text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground/50">
						<ArrowLeftIcon aria-hidden="true" className="size-4" />
						<span>{t("cta")}</span>
					</Link>
				</div>

			</div>
		</div>
	);
}
