"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { IoGlobeOutline } from "react-icons/io5";
import RollLink from "./roll-link";
import { PortfolioData } from "@/types/portfolio";

interface HeaderProps {
  data: PortfolioData;
  basePath: string;
  subpage?: string;
  isPreview?: boolean;
}

const Header = ({
  data,
  basePath,
  subpage,
  isPreview = false,
}: HeaderProps) => {
  const pathname = usePathname();

  const items = [
    { label: "Home", href: basePath, subpage: undefined },
    { label: "Works", href: `${basePath}/works`, subpage: "works" },
    { label: "About", href: `${basePath}/about`, subpage: "about" },
  ];

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-50 flex items-start justify-between px-6 py-4 text-white sm:px-8">
      <div className="pointer-events-auto flex flex-col gap-0.5 text-[10px] leading-[1.35] font-medium tracking-[0.08em] uppercase text-white/90">
        <span>{data.artistRole}</span>
        <span className="flex items-center gap-1 text-white/75">
          <IoGlobeOutline className="size-3 shrink-0" aria-hidden="true" />
          <span>{data.artistLocation}</span>
        </span>
      </div>

      <div className="relative h-12 w-24">
        <Image
          src={data.artistLogo}
          alt="logo"
          fill
          className="object-contain"
        />
      </div>

      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto flex items-center gap-5 sm:gap-7"
      >
        {items.map((item) => {
          const isActive = isPreview
            ? subpage === item.subpage
            : pathname === item.href;

          return (
            <RollLink
              key={item.href}
              href={item.href}
              label={item.label}
              className={`text-[10px] font-medium tracking-[0.08em] uppercase transition-colors duration-200 ${
                isActive ? "text-white" : "text-white/75 hover:text-white"
              }`}
            />
          );
        })}
      </nav>
    </header>
  );
};

export default Header;
