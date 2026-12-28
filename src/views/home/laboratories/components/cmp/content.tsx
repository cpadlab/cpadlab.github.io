import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/button-link";
import { LabCollapsible } from "../collapsible";

export const CodeModePyContent = async () => {
	
	const t = await getTranslations("pages.home.laboratories");

	return (
		<LabCollapsible title={t("cmp.title")} href="/posts/py-code-mode" description={t("cmp.description")}
			header={
				<div className="hidden items-center gap-2 text-foreground/50 font-serif md:flex">
					<p>01 / 2026</p>
					<div className="block h-px flex-1 bg-border" />
				</div>
			}
		>

			<ul className="divide-y divide-border border-y border-border">
				<li className="flex items-center justify-between gap-2 py-2">
					<p>{t("labels.domain")}</p>
					<div className="flex flex-wrap gap-2">
						<p className="py-1 rounded-xl text-xs bg-muted px-2">{t("cmp.domain")}</p>
					</div>
				</li>
				<li className="flex items-center justify-between gap-2 py-2">
					<p>{t("labels.core")}</p>
					<div className="flex flex-wrap gap-2">
						<p className="py-1 rounded-xl text-xs bg-muted px-2">Python</p>
						<p className="py-1 rounded-xl text-xs bg-muted px-2">MCP</p>
						<p className="py-1 rounded-xl text-xs bg-muted px-2">JSON Schema</p>
					</div>
				</li>
				<li className="flex items-center justify-between gap-2 py-2">
					<p>{t("labels.methods")}</p>
					<div className="flex flex-wrap gap-2">
						<p className="py-1 rounded-xl text-xs bg-muted px-2">Code Mode</p>
						<p className="py-1 rounded-xl text-xs bg-muted px-2">{t("cmp.methods.codegen")}</p>
					</div>
				</li>
				<li className="flex items-center justify-between gap-2 py-2">
					<p>{t("labels.focus")}</p>
					<div className="flex flex-wrap gap-2">
						<p className="py-1 rounded-xl text-xs bg-muted px-2">{t("cmp.focus.sandboxing")}</p>
						<p className="py-1 rounded-xl text-xs bg-muted px-2">{t("cmp.focus.broker")}</p>
					</div>
				</li>
			</ul>

			<div className="flex flex-wrap items-center gap-2 text-xs text-background">
				<ButtonLink label={t("actions.source_code")} href="https://github.com/cpadlab/pycodemode" />
				<ButtonLink className="bg-border! text-foreground!" label={t("actions.read_article")} href="/posts/py-code-mode" />
				<ButtonLink className="bg-transparent! border border-border text-foreground! hover:bg-muted transition-colors" label={t("actions.pypi")} href="https://pypi.org/project/codemodepy/" />
			</div>

		</LabCollapsible>
	);
};
