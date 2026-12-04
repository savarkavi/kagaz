export const TEMPLATE_IDS = ["template-one"] as const;

export type TemplateId = (typeof TEMPLATE_IDS)[number];

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  tagline: string;
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: "template-one",
    name: "Template One",
    tagline: "Editorial / Classic",
  },
];

export function isTemplateId(value: string): value is TemplateId {
  return (TEMPLATE_IDS as readonly string[]).includes(value);
}
