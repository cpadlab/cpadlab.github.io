import { ArrowLeft } from "@keyline-icons/react";
import { Link } from "@/i18n/navigation";

interface BackLinkProps {
	href: string;
	label: string;
}

export const BackLink = ({ href, label }: BackLinkProps) => {
	return (
		<Link href={href} className="inline-flex items-center gap-1.5 text-sm text-foreground/50 transition-colors hover:text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground/50">
			<ArrowLeft aria-hidden="true" className="size-4" />
			<span>{label}</span>
		</Link>
	);
};
