import type { ComponentType } from "react";
import type { PortfolioData, TemplateProps } from "@/types/portfolio";
import TemplateOne from "./template-one";
import { TEMPLATE_ONE_MOCK_DATA } from "./template-one/mock-data";

export interface TemplateEntry {
  component: ComponentType<TemplateProps>;
  mockData: PortfolioData;
}

export const TEMPLATES_REGISTRY: Record<string, TemplateEntry> = {
  "template-one": {
    component: TemplateOne,
    mockData: TEMPLATE_ONE_MOCK_DATA,
  },
};
