
import Link from "next/link";
import { ArrowUpRightIcon } from "@keyline-icons/react";

interface ButtonLinkProps {
    label: string;
    href: string;
    className?: string;
}

export const ButtonLink = ({ label, href, className = "" }: ButtonLinkProps) => {
    return (
        <Link href={href} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noopener noreferrer" : undefined} className={`group inline-flex items-center gap-1 rounded-xl bg-primary px-2 py-1 text-xs text-background ${className}`}>
            
            <span>{label}</span>

            <span className="relative size-4 overflow-hidden">
                <ArrowUpRightIcon className="absolute inset-0 size-3.5 transition-transform duration-300 ease-in-out group-hover:translate-x-full group-hover:-translate-y-full" />
                <ArrowUpRightIcon className="absolute inset-0 size-3.5 -translate-x-full translate-y-full transition-transform duration-300 ease-in-out group-hover:translate-x-0 group-hover:translate-y-0" />
            </span>

        </Link>
    );
};
