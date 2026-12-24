import type { PortfolioData, SocialPlatform } from "@/types/portfolio";
import RollLink from "./roll-link";

const SOCIAL_LABELS: Record<SocialPlatform, string> = {
  instagram: "Instagram",
  linkedin: "LinkedIn",
  twitter: "X (Twitter)",
  behance: "Behance",
  artstation: "ArtStation",
  youtube: "YouTube",
};

interface AboutBioProps {
  data: PortfolioData;
}

const AboutBio = ({ data }: AboutBioProps) => {
  const paragraphs = data.artistBio
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      aria-label={`About ${data.artistName}`}
      className="flex w-full items-center justify-center bg-[#1B1B1B] px-6 pt-16 pb-28 sm:px-12 lg:min-h-screen lg:px-16 lg:py-28 xl:px-24"
    >
      <div className="w-full max-w-145">
        <header className="text-center">
          <h1 className="font-[Georgia,serif] text-3xl font-normal tracking-[0.01em] text-white sm:text-4xl">
            {data.artistName}
          </h1>
          <p className="mt-2.5 text-xs font-medium tracking-[0.06em] text-white/85 sm:text-[13px]">
            {data.artistRole}
          </p>
        </header>

        <div className="mt-10 space-y-5 text-left text-[13px] leading-[1.85] text-white/75 sm:mt-12">
          {paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center gap-8 sm:mt-14 sm:flex-row sm:items-start sm:justify-center sm:gap-20">
          {data.artistSocials.length > 0 && (
            <div>
              <h2 className="text-center text-[11px] tracking-[0.04em] text-white/45">
                Socials
              </h2>
              <ul className="mt-2.5 flex max-w-68 flex-wrap items-center justify-center gap-x-6 gap-y-2">
                {data.artistSocials.map(({ platform, url }) => (
                  <li key={`${platform}-${url}`}>
                    <RollLink
                      href={url}
                      label={SOCIAL_LABELS[platform] ?? platform}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium tracking-[0.02em] text-white/75 transition-colors duration-200 hover:text-white"
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="text-center">
            <h2 className="text-[11px] tracking-[0.04em] text-white/45">
              Email
            </h2>
            <div className="mt-2.5">
              <RollLink
                href={`mailto:${data.artistEmail}`}
                label={data.artistEmail}
                className="text-xs font-medium tracking-[0.02em] text-white/75 transition-colors duration-200 hover:text-white"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutBio;
