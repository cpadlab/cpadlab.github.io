"use client";

import { useTranslations } from "next-intl";
import { TextLink } from "./links/link";
import { PersonalLink } from "./links/personal";
import { TRCLink } from "./links/trc";

export const HomeHeroContent = () => {
    
    const t = useTranslations("pages.hero");

    return (
        <div className="mx-auto max-w-xl px-8 py-10 z-10 space-y-2 relative">
      
            <h1 className="md:text-3xl text-xl">{t.rich("title", { personal: () => <PersonalLink /> })}</h1>
            <p>{t.rich("summary", { trc: () => <TRCLink /> })}</p>
            <p>
                {t.rich("contact", {
                    github: (chunks) => ( <TextLink href="https://github.com/cpadlab/" label={String(chunks)} /> ),
                    linkedin: (chunks) => ( <TextLink href="https://www.linkedin.com/in/cpadilla10/" label={String(chunks)} /> ),
                    email: (chunks) => ( <TextLink href="mailto:cpadlab@proton.me" label={String(chunks)} /> ),
                })}
            </p>

        </div>
    );
};