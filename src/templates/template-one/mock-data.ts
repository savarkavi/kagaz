import type { PortfolioData } from "@/types/portfolio";

export const TEMPLATE_ONE_MOCK_DATA: PortfolioData = {
  artistName: "Katsushika Hokusai",
  artistRole: "Painter & Illustrator",
  artistLocation: "TOKYO, JAPAN",
  artistEmail: "studio@katsushikahokusai.jp",
  artistPortrait: "/templates/template-one/painter-img.png",
  artistLogo: "/templates/template-one/artist-logo.png",
  artistBio: [
    "Katsushika Hokusai (1760–1849) is a Tokyo-based Edo-period ukiyo-e painter, printmaker, and illustrator whose tireless devotion to draftsmanship reshaped Japanese visual art. Working under more than thirty artist names across seven decades, he continually reinvented his line, color, and composition.",
    "Over the course of his career, he created landmark series including Thirty-Six Views of Mount Fuji, The Great Wave off Kanagawa, Remarkable Views of Bridges in Various Provinces, and the multi-volume Hokusai Manga sketchbooks. Blending traditional woodblock technique with keen observation of perspective and pigment, his prints traveled far beyond Japan to inspire generations of artists worldwide.",
    "Driven by a lifelong desire to capture the vitality of everyday life alongside the scale of the natural world, Hokusai treats every brushstroke as a study in movement and stillness—turning fleeting moments of water, wind, and mountain light into enduring visual stories.",
  ].join("\n\n"),
  artistSocials: [
    { platform: "instagram", url: "https://instagram.com/katsushika.hokusai" },
    { platform: "linkedin", url: "https://linkedin.com/in/katsushika-hokusai" },
    { platform: "twitter", url: "https://x.com/hokusai_edo" },
  ],
  artworks: [
    {
      mediaUrl: "/templates/template-one/work-01.jpg",
      mediaType: "image",
      title: "The great wave",
      info: "Fugaku sanjūrokkei, 1830-32",
      category: "paintings",
    },
    {
      mediaUrl: "/templates/template-one/work-02.jpg",
      mediaType: "image",
      title: "Umezawa Manor in Sagami Province",
      info: "Fugaku sanjūrokkei, 1830-32",
      category: "paintings",
    },
    {
      mediaUrl: "/templates/template-one/work-03.jpg",
      mediaType: "image",
      title: "Nakahara in Sagami Province",
      info: "Fugaku sanjūrokkei, 1830-32",
      category: "paintings",
    },
    {
      mediaUrl: "/templates/template-one/work-04.jpg",
      mediaType: "image",
      title: "Senju kagai yori chōbō no Fuji",
      info: "Fugaku sanjūrokkei, 1830-32",
      category: "paintings",
    },
    {
      mediaUrl: "/templates/template-one/work-05.jpg",
      mediaType: "image",
      title: "Hodogaya on the Tōkaidō",
      info: "Fugaku sanjūrokkei, 1830-32",
      category: "paintings",
    },
    {
      mediaUrl: "/templates/template-one/work-06.jpg",
      mediaType: "image",
      title: "Senju kagai yori chōbō no Fuji",
      info: "Fugaku sanjūrokkei, 1830-32",
      category: "illustrations",
    },
    {
      mediaUrl: "/templates/template-one/work-07.jpg",
      mediaType: "image",
      title: "Mitsui Shop at Surugachō in Edo",
      info: "Fugaku sanjūrokkei, 1830-32",
      category: "illustrations",
    },
    {
      mediaUrl: "/templates/template-one/work-08.jpg",
      mediaType: "image",
      title: "Kōzuke Sano funabashi no kozu",
      info: "Remarkable Views of Bridges in Various Provinces, 1830",
      category: "illustrations",
    },
    {
      mediaUrl: "/templates/template-one/work-09.jpg",
      mediaType: "image",
      title:
        "Still Life: Double Cherry-Blossom Branch, Telescope, Sweet Fish, and Tissue Case",
      info: "1804-13",
      category: "illustrations",
    },
    {
      mediaUrl: "/templates/template-one/work-10.jpg",
      mediaType: "image",
      title: "Album of Sketches",
      info: "19th century",
      category: "illustrations",
    },
  ],
  customFields: {},
};
