import { getTranslations } from "next-intl/server"
import { ButtonLink } from "@/components/button-link"

export const FineTuningPipelineContent = async () => {
    
    const t = await getTranslations("pages.home.laboratories");

    return (
        <div className="space-y-4">

            <div className="flex items-center gap-2 text-foreground/50 font-serif">
                <p>03 / 2026</p>
                <div className="block h-px flex-1 bg-border" />
            </div>
            
            <div>
                <a target="_blank" rel="noopener noreferrer" href="https://github.com/cpadlab/ft-pipeline" className="transition-colors hover:text-primary">
                    <h3 className="md:text-3xl text-xl font-serif">{t("ftp.title")}</h3>
                </a>
                <p className="line-clamp-2 min-h-12">{t("ftp.description")}</p>
            </div>
            
            <ul className="divide-y divide-border border-y border-border">
                <li className="flex items-center justify-between gap-2 py-2">
                    <p>{t("labels.domain")}</p>
                    <div className="flex flex-wrap gap-2">
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">{t("ftp.domain")}</p>
                    </div>
                </li>
                <li className="flex items-center justify-between gap-2 py-2">
                    <p>{t("labels.core")}</p>
                    <div className="flex flex-wrap gap-2">
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">Python</p>
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">PyTorch</p>
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">Hugging Face</p>
                    </div>
                </li>
                <li className="flex items-center justify-between gap-2 py-2">
                    <p>{t("labels.methods")}</p>
                    <div className="flex flex-wrap gap-2">
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">QLoRA</p>
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">SFT</p>
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">{t("ftp.methods.synthetic")}</p>
                    </div>
                </li>
                <li className="flex items-center justify-between gap-2 py-2">
                    <p>{t("labels.focus")}</p>
                    <div className="flex flex-wrap gap-2">
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">LoRA Merge</p>
                        <p className="py-1 rounded-xl text-xs bg-muted px-2">Ollama</p>
                    </div>
                </li>
            </ul>

            <div className="flex items-center gap-2 text-xs text-background">
                <ButtonLink label={t("actions.source_code")} href="https://github.com/cpadlab/ft-pipeline" />
                <ButtonLink className="bg-border! text-foreground!" label={t("actions.read_article")} href="/posts/fine-tuning-pipeline" />
            </div>

        </div>
    )
}
