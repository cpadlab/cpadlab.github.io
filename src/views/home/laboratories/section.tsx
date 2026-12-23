import { getTranslations } from "next-intl/server"
import { CodeModePyCard } from './components/cmp/card'
import { FineTuningPipelineCard } from './components/ftp/card'
import { PatternDiscoveryEngineCard } from './components/pde/card'
import { LaboratoriesSlider } from './components/slider'

export const HomeLaboratoriesSection = async () => {

    const t = await getTranslations("pages.home.laboratories");

    return (
        <div className="md:max-w-[80%] mx-auto">
            <section className="m-4 space-y-4 mx-auto selection:bg-primary selection:text-background px-4 py-4">
            
                <div>
                    <h2 className="font-serif md:text-2xl text-lg"><span className='text-primary'>01.</span> {t("title")}</h2>
                    <p>{t("description")}</p>
                </div>

                <LaboratoriesSlider>
                    <CodeModePyCard />
                    <PatternDiscoveryEngineCard />
                    <FineTuningPipelineCard />
                </LaboratoriesSlider>

            </section>    
        </div>
    )
}
