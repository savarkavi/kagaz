import { PortfolioData } from "@/types/portfolio";
import type { IconType } from "react-icons";
import {
  FaArtstation,
  FaBehance,
  FaInstagram,
  FaLinkedin,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";

const SOCIAL_ICONS: Record<string, IconType> = {
  instagram: FaInstagram,
  linkedin: FaLinkedin,
  twitter: FaXTwitter,
  behance: FaBehance,
  artstation: FaArtstation,
  youtube: FaYoutube,
};

interface FooterProps {
  data: PortfolioData;
}

const Footer = ({ data }: FooterProps) => {
  return (
    <footer className="pointer-events-none fixed bottom-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-5 text-white sm:px-8 sm:py-6">
      {data.artistSocials.length > 0 && (
        <div className="pointer-events-auto flex items-center gap-3">
          <span className="text-[10px] font-medium tracking-[0.08em] uppercase text-white/90">
            Follow
          </span>
          <div className="flex items-center gap-2.5">
            {data.artistSocials.map(({ platform, url }) => {
              const Icon = SOCIAL_ICONS[platform.toLowerCase()];

              return (
                <a
                  key={platform}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={platform}
                  className="text-white/85 transition-colors duration-200 hover:text-white"
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </div>
      )}
      <p className="pointer-events-auto ml-auto text-[10px] font-medium tracking-[0.08em] uppercase text-white/85">
        © {data.artistName} 2026
      </p>
    </footer>
  );
};

export default Footer;
