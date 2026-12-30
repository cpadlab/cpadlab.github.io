import { PatternDiscoveryEngineContent } from "./content"
import { PatternDiscoveryEnginePattern } from "./pattern"

export const PatternDiscoveryEngineCard = () => {
    return (
        <div className="md:grid flex flex-col md:grid-cols-2 md:gap-8 gap-4 md:items-center">
            <PatternDiscoveryEngineContent />
            <PatternDiscoveryEnginePattern />
        </div>
    )
}
