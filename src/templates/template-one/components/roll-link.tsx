import Link from "next/link";
import { cn } from "@/lib/utils";

interface RollLinkProps {
  href: string;
  label: string;
  className?: string;
  target?: string;
  rel?: string;
}

const RollLink = ({ href, label, className, target, rel }: RollLinkProps) => {
  const sharedClassName = cn(
    "group relative inline-flex overflow-hidden leading-[1.2] align-top",
    className,
  );

  const content = (
    <span className="relative block motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover:-translate-y-full motion-safe:group-focus-visible:-translate-y-full">
      <span className="block">{label}</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-full left-0 block text-white"
      >
        {label}
      </span>
    </span>
  );

  if (href.startsWith("http") || href.startsWith("mailto:")) {
    return (
      <a href={href} target={target} rel={rel} className={sharedClassName}>
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className={sharedClassName}>
      {content}
    </Link>
  );
};

export default RollLink;
