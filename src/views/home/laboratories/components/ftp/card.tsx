import { FineTuningPipelineContent } from "./content"
import { FineTuningPipelineVisual } from "./pattern"

export const FineTuningPipelineCard = () => {
    return (
        <div className="md:grid flex flex-col-reverse md:grid-cols-2 md:gap-8 gap-4 md:items-center">
            <FineTuningPipelineVisual />
            <FineTuningPipelineContent />
        </div>
    )
}
