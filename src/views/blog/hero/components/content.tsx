import { getTranslations } from "next-intl/server";

export const BlogHeroContent = async () => {
	
	const t = await getTranslations("pages.blog");

	return (
		<div className="mx-auto px-4 py-4 z-10 space-y-2 relative">
			<h1 className="md:text-3xl text-xl">
				{t.rich("title", {
					serif: (chunks) => (
						<span className="font-serif">{chunks}</span>
					),
				})}
			</h1>
			<p>{t("description")}</p>
		</div>
	);
};
