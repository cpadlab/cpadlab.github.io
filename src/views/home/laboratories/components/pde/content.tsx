import { getTranslations } from "next-intl/server"
import { ButtonLink } from "@/components/button-link"
import { LabCollapsible } from "../collapsible"

export const PatternDiscoveryEngineContent = async () => {

    const t = await getTranslations("pages.home.laboratories");

    return (
        <LabCollapsible title={t("pde.title")} href="/posts/pattern-discovery-engine" description={t("pde.description")}
            header={
                <div className="hidden items-center gap-2 text-foreground/50 font-serif md:flex">
                    <p>02 / 2026</p>
                    <div className="block h-px flex-1 bg-border" />
                </div>
            }
        >

            <ul className="divide-y divide-border border-y border-border">
                <li className="flex items-center justify-between gap-2 py-2">
                    <p>{t("labels.domain")}</p>
                    <div className="flex flex-wrap gap-2">
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">{t("pde.domain")}</p>
                    </div>
                </li>
                <li className="flex items-center justify-between gap-2 py-2">
                    <p>{t("labels.core")}</p>
                    <div className="flex flex-wrap gap-2">
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">Python</p>
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">NumPy</p>
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">SciPy</p>
                    </div>
                </li>
                <li className="flex items-center justify-between gap-2 py-2">
                    <p>{t("labels.methods")}</p>
                    <div className="flex flex-wrap gap-2">
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">{t("pde.methods.clustering")}</p>
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">{t("pde.methods.conformal")}</p>
                    </div>
                </li>
                <li className="flex items-center justify-between gap-2 py-2">
                    <p>{t("labels.focus")}</p>
                    <div className="flex flex-wrap gap-2">
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">{t("pde.focus.anomaly")}</p>
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">{t("pde.focus.pattern")}</p>
                    </div>
                </li>
            </ul>
            
            <div className="flex flex-wrap items-center gap-2 text-xs text-background">
                <ButtonLink label={t("actions.source_code")} href="https://github.com/cpadlab/pde" />
                <ButtonLink className="bg-border! text-foreground!" label={t("actions.read_article")} href="/posts/pattern-discovery-engine" />
                <ButtonLink className="bg-transparent! border border-border text-foreground! hover:bg-muted transition-colors" label={t("actions.pypi")} href="https://pypi.org/project/cp-pde" />
            </div>
            
        </LabCollapsible>
    )
}
