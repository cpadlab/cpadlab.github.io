import { TextLink } from "./links/link"
import { PersonalLink } from "./links/personal"
import { TRCLink } from "./links/trc"

export const HomeHeroContent = () => {
    return (
        <div className="mx-auto max-w-xl px-8 py-10 z-10 space-y-2 relative">
            <h1 className="md:text-3xl text-xl">Hi! I'm <PersonalLink />, I build software, automate the tedious stuff, and break things along the way.</h1>
            <p>My work spans backend systems, interfaces and AI-powered tools. Currently hacking away on dev and security automations at <TRCLink />, and writing about what I learn.</p>
            <p>You can reach me on <TextLink href="https://github.com/cpadlab/" label="Github" />, <TextLink href="https://www.linkedin.com/in/cpadilla10/" label="LinkedIn" /> or by <TextLink href="mailto:cpadlab@proton.me" label="email" />.</p>
        </div>
    )
}