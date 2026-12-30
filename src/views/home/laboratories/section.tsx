import { ArrowRightIcon } from "@keyline-icons/react"
import { getTranslations } from "next-intl/server"
import { Link } from "@/i18n/navigation"
import { LaboratoriesShowcase, type LabItem } from './components/showcase'

export const HomeLaboratoriesSection = async () => {

    const t = await getTranslations("pages.home.laboratories");

    const labels = {
        domain: t("labels.domain"),
        core: t("labels.core"),
        methods: t("labels.methods"),
        focus: t("labels.focus"),
    };

    const labs: LabItem[] = [
        {
            id: "sat",
            year: "2027",
            title: t("sat.title"),
            description: t("sat.description"),
            href: "https://cpadlab.github.io/satellites/",
            external: true,
            domain: t("sat.domain"),
            core: ["React", "MapLibre GL", "TypeScript"],
            methods: [t("sat.methods.orbital"), t("sat.methods.passes")],
            focus: [t("sat.focus.ux"), t("sat.focus.realtime")],
            actions: [
                { label: t("actions.live_demo"), href: "https://cpadlab.github.io/satellites/", external: true },
                { label: t("actions.source_code"), href: "https://github.com/cpadlab/satellites", external: true },
            ],
        },
        {
            id: "cmp",
            year: "2026",
            title: t("cmp.title"),
            description: t("cmp.description"),
            href: "/posts/py-code-mode",
            domain: t("cmp.domain"),
            core: ["Python", "MCP", "JSON Schema"],
            methods: ["Code Mode", t("cmp.methods.codegen")],
            focus: [t("cmp.focus.sandboxing"), t("cmp.focus.broker")],
            actions: [
                { label: t("actions.source_code"), href: "https://github.com/cpadlab/pycodemode", external: true },
                { label: t("actions.read_article"), href: "/posts/py-code-mode" },
                { label: t("actions.pypi"), href: "https://pypi.org/project/codemodepy/", external: true },
            ],
        },
        {
            id: "pde",
            year: "2026",
            title: t("pde.title"),
            description: t("pde.description"),
            href: "/posts/pattern-discovery-engine",
            domain: t("pde.domain"),
            core: ["Python", "NumPy", "SciPy"],
            methods: [t("pde.methods.clustering"), t("pde.methods.conformal")],
            focus: [t("pde.focus.anomaly"), t("pde.focus.pattern")],
            actions: [
                { label: t("actions.source_code"), href: "https://github.com/cpadlab/pde", external: true },
                { label: t("actions.read_article"), href: "/posts/pattern-discovery-engine" },
                { label: t("actions.pypi"), href: "https://pypi.org/project/cp-pde", external: true },
            ],
        },
        {
            id: "ftp",
            year: "2026",
            title: t("ftp.title"),
            description: t("ftp.description"),
            href: "https://github.com/cpadlab/ft-pipeline",
            external: true,
            domain: t("ftp.domain"),
            core: ["Python", "PyTorch", "Hugging Face"],
            methods: ["QLoRA", "SFT", t("ftp.methods.synthetic")],
            focus: ["LoRA Merge", "Ollama"],
            actions: [
                { label: t("actions.source_code"), href: "https://github.com/cpadlab/ft-pipeline", external: true },
                { label: t("actions.read_article"), href: "/posts/fine-tuning-pipeline" },
            ],
        },
    ];

    return (
        <div className="md:max-w-[80%] mx-auto">
            <section className="m-4 space-y-6 mx-auto selection:bg-primary selection:text-background px-4 py-4">
            
                <div>
                    <h2 className="font-serif md:text-2xl text-lg"><span className='text-primary'>01.</span> {t("title")}</h2>
                    <p>{t("description")}</p>
                </div>

                <LaboratoriesShowcase labs={labs} labels={labels} />

                <div>
                    <Link href="/projects" className="inline-flex items-center gap-1.5 text-xs uppercase text-muted-foreground transition-colors hover:text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground/50">
                        <span>{t("view_all")}</span>
                        <ArrowRightIcon aria-hidden="true" className="size-3.5" />
                    </Link>
                </div>

            </section>    
        </div>
    )
}
