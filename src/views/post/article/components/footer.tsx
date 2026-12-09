import { getTranslations } from "next-intl/server";
import { BackLink } from "@/views/blog/components/back-link";

export const PostFooter = async () => {
	
	const t = await getTranslations("pages.post");

	return (
		<div className="mt-12 border-t border-border pt-6">
			<BackLink href="/blog" label={t("back_to_blog")} />
		</div>
	);
};
