import { FineTuningPipelineContent } from "./content"
import { FineTuningPipelineVisual } from "./pattern"

export const FineTuningPipelineCard = () => {
    return (
        <div className="md:grid flex flex-col md:grid-cols-2 md:gap-8 gap-4 md:items-center">
            <FineTuningPipelineContent />
            <FineTuningPipelineVisual />
        </div>
    )
}
