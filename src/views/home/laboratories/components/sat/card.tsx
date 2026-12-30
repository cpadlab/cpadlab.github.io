import { SatellitesContent } from "./content";
import { SatellitesPattern } from "./pattern";

export const SatellitesCard = () => {
	return (
		<div className="md:grid flex flex-col md:grid-cols-2 md:gap-8 gap-4 md:items-center">
			<SatellitesContent />
			<SatellitesPattern />
		</div>
	);
};
