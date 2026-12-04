import Image from "next/image";

interface AboutPortraitProps {
  src: string;
  alt: string;
}

const AboutPortrait = ({ src, alt }: AboutPortraitProps) => {
  return (
    <div className="relative h-[60vh] w-full overflow-hidden bg-[#111111] lg:sticky lg:top-0 lg:h-screen">
      <Image
        src={src}
        alt={alt}
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 50vw"
        className="object-cover object-[50%_25%] select-none lg:object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-b from-black/30 via-transparent to-black/30"
      />
    </div>
  );
};

export default AboutPortrait;
