import type { PortfolioData } from "@/types/portfolio";

export type PreviewSubpage = undefined | "works" | "about";

export type EditorToPreviewMessage =
  | {
      type: "KAGAZ_PREVIEW_DATA";
      data: PortfolioData;
    }
  | {
      type: "KAGAZ_PREVIEW_SUBPAGE";
      subpage: PreviewSubpage;
    };

export type PreviewToEditorMessage =
  | {
      type: "KAGAZ_PREVIEW_READY";
    }
  | {
      type: "KAGAZ_PREVIEW_SUBPAGE_CHANGE";
      subpage: PreviewSubpage;
    };
