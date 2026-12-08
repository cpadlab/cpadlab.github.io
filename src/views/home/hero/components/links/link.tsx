
type TextLinkProps = {
    href: string;
    label: string;
};

export const TextLink = ({ href, label }: TextLinkProps) => {
    return (
        <a href={href} target="_blank" rel="noopener noreferrer" className="transition-colors underline underline-offset-4 decoration-border hover:decoration-foreground/50">
            <span className="text-foreground">{label}</span>
        </a>
    );
};