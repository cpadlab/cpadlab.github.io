import { CodeModePyCard } from "@/views/home/laboratories/components/cmp/card";
import { FineTuningPipelineCard } from "@/views/home/laboratories/components/ftp/card";
import { PatternDiscoveryEngineCard } from "@/views/home/laboratories/components/pde/card";
import { SatellitesCard } from "@/views/home/laboratories/components/sat/card";

export const ProjectsListSection = () => {
	return (
		<section className="m-4 space-y-12 mx-auto selection:bg-primary selection:text-background px-4 py-4">
			<SatellitesCard />
			<CodeModePyCard />
			<PatternDiscoveryEngineCard />
			<FineTuningPipelineCard />
		</section>
	);
};
