import { CodeModePyContent } from "./content";
import { CodeModePyPattern } from "./pattern";

export const CodeModePyCard = () => {
	return (
		<div className="md:grid flex flex-col md:grid-cols-2 md:gap-8 gap-4 md:items-center">
			<CodeModePyContent />
			<CodeModePyPattern />
		</div>
	);
};
