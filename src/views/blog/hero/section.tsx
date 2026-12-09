import { BlogHeroContent } from "./components/content";
import { BlogHeroDithering } from "./components/dithering";

export const BlogHeroSection = () => {
	return (
		<section>
			<BlogHeroDithering />
			<BlogHeroContent />
		</section>
	);
};
