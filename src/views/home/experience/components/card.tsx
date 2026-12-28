import type { WorkExperience } from "@/types/experience";
import { ExperienceProjectsCollapsible } from "./projects-collapsible";

interface Props {
	data: WorkExperience;
	projectsLabel: string;
}

export const ExperienceCard = ({ data, projectsLabel }: Props) => {
	
	const hasProjects = Boolean(data.projects && data.projects.length > 0);

	if (hasProjects && data.projects) {
		return (
			<li className="py-6 first:pt-0 last:pb-0">
				<div className="grid md:grid-cols-3 gap-3 md:gap-8">
					
					<div className="space-y-1.5">
						<p className="text-xs text-muted-foreground">{data.dates} · {data.location}</p>
						<div>
							<a href={data.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-serif md:text-2xl text-xl text-foreground transition-colors underline underline-offset-4 decoration-border hover:decoration-foreground/50">
								<img width={20} height={20} className="size-5 shrink-0 rounded-sm object-contain" src={data.logo} alt={`${data.company} Logo`} />
								<span>{data.company}</span>
							</a>
						</div>
						<p className="text-sm text-foreground/75">{data.job}</p>
					</div>

					<ExperienceProjectsCollapsible label={projectsLabel} count={data.projects.length}>
						<ul className="divide-y divide-border">
							{data.projects.map((item) => (
								<li key={item.name} className="grid sm:grid-cols-5 gap-1.5 sm:gap-6 py-4 first:pt-0 last:pb-0">
									<div className="sm:col-span-2 space-y-0.5">
										<h3 className="font-serif text-lg text-foreground leading-snug">{item.name}</h3>
										<p className="text-xs text-muted-foreground">{item.year}</p>
									</div>
									<p className="sm:col-span-3 text-sm text-foreground/75 leading-relaxed">{item.description}</p>
								</li>
							))}
						</ul>
					</ExperienceProjectsCollapsible>

				</div>
			</li>
		);
	}

	return (
		<li className="py-5 last:pb-0">
			<div className="grid md:grid-cols-3 gap-2 md:gap-8 md:items-center">
				<p className="text-xs text-muted-foreground">{data.dates} · {data.location}</p>
				<div>
					<a href={data.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-serif md:text-xl text-lg text-foreground transition-colors underline underline-offset-4 decoration-border hover:decoration-foreground/50">
						<img width={20} height={20} className="size-5 shrink-0 rounded-sm object-contain" src={data.logo} alt={`${data.company} Logo`}/>
						<span>{data.company}</span>
					</a>
				</div>
				<p className="text-sm text-foreground/75 md:text-right">{data.job}</p>
			</div>
		</li>
	);
};
