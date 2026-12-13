import type { PortfolioData } from "@/types/portfolio";
import AboutBio from "../components/about-bio";
import AboutPortrait from "../components/about-portrait";

interface AboutViewProps {
  data: PortfolioData;
}

const AboutView = ({ data }: AboutViewProps) => {
  return (
    <main className="grid min-h-screen w-full grid-cols-1 lg:grid-cols-2">
      <AboutPortrait
        src={data.artistPortrait}
        alt={`Portrait of ${data.artistName}`}
      />
      <AboutBio data={data} />
    </main>
  );
};

export default AboutView;
