import { type WorkExperience } from "@/types/experience"
import { BriefcaseIcon, DotIcon, GitBranchIcon } from "@keyline-icons/react"

interface Props {
    data: WorkExperience
}

export const ExperienceCard = ({ data } : Props) => {
    return (
        <li className="pb-2 space-y-1">
            
            <div className="flex md:flex-row flex-col-reverse flex-wrap md:items-center md:gap-2">
                <p className="text-foreground/50">{data.dates} <i>({data.location})</i></p>
                <div className="flex flex-wrap items-center gap-2">
                    <a href={data.url} target="_blank" rel="noopener noreferrer" className="font-serif transition-colors underline underline-offset-4 decoration-border hover:decoration-foreground/50 whitespace-nowrap">
                        <img className="size-4 inline-block align-[-2px] mr-1 rounded-sm" src={data.logo} alt={`${data.company} Logo`} />
                        <span className="text-foreground">{data.company}</span>
                    </a>
                    <p>{data.job}</p>
                </div>
            </div>

            {data.projects && (
                <div className="text-foreground/50 space-y-1">
                    <p className="font-bold">Projects:</p>
                    <ul className="list-disc pl-8 space-y-1">
                        {data.projects.map((item, index) => (
                            <li key={index}>
                                <div className="flex items-center gap-1.5">
                                    <p>{item.year}</p>
                                    <p>{item.name}</p>
                                </div>
                                <p>{item.description}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            
        </li>
    )
}
