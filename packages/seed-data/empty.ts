import type { TokenType } from "@repo/contracts/type";

export type EmptyProjectTemplate = {
  key: string;
  name: string;
  category: TokenType["category"];
  kind: TokenType["kind"];
  parentKey: string | null;
};

export const EMPTY_PROJECT_TOKEN_TYPES: readonly EmptyProjectTemplate[] = [
  {
    key: "primitiveColor",
    name: "Base",
    category: "color",
    kind: "primitive",
    parentKey: null,
  },
  {
    key: "semanticSurface",
    name: "surface",
    category: "color",
    kind: "semantic",
    parentKey: null,
  },
  {
    key: "semanticSurfaceInteractive",
    name: "interactive",
    category: "color",
    kind: "semantic",
    parentKey: "semanticSurface",
  },
  {
    key: "semanticSurfaceFeedback",
    name: "feedback",
    category: "color",
    kind: "semantic",
    parentKey: "semanticSurface",
  },
  {
    key: "semanticContent",
    name: "content",
    category: "color",
    kind: "semantic",
    parentKey: null,
  },
  {
    key: "semanticContentInteractive",
    name: "interactive",
    category: "color",
    kind: "semantic",
    parentKey: "semanticContent",
  },
  {
    key: "semanticContentFeedback",
    name: "feedback",
    category: "color",
    kind: "semantic",
    parentKey: "semanticContent",
  },
  {
    key: "semanticStroke",
    name: "stroke",
    category: "color",
    kind: "semantic",
    parentKey: null,
  },
  {
    key: "semanticStrokeInteractive",
    name: "interactive",
    category: "color",
    kind: "semantic",
    parentKey: "semanticStroke",
  },
  {
    key: "semanticStrokeFeedback",
    name: "feedback",
    category: "color",
    kind: "semantic",
    parentKey: "semanticStroke",
  },
  {
    key: "primitiveFontSize",
    name: "font-size",
    category: "typography",
    kind: "primitive",
    parentKey: null,
  },
  {
    key: "primitiveFontWeight",
    name: "font-weight",
    category: "typography",
    kind: "primitive",
    parentKey: null,
  },
  {
    key: "primitiveLineHeight",
    name: "line-height",
    category: "typography",
    kind: "primitive",
    parentKey: null,
  },
  {
    key: "semanticTypography",
    name: "Typography",
    category: "typography",
    kind: "semantic",
    parentKey: null,
  },
  {
    key: "primitiveEaseIn",
    name: "ease-in",
    category: "motion",
    kind: "primitive",
    parentKey: null,
  },
  {
    key: "primitiveEaseOut",
    name: "ease-out",
    category: "motion",
    kind: "primitive",
    parentKey: null,
  },
  {
    key: "primitiveEaseInOut",
    name: "ease-in-out",
    category: "motion",
    kind: "primitive",
    parentKey: null,
  },
  {
    key: "primitiveSpacingScale",
    name: "scale",
    category: "spacing",
    kind: "primitive",
    parentKey: null,
  },
  {
    key: "semanticPadding",
    name: "padding",
    category: "spacing",
    kind: "semantic",
    parentKey: null,
  },
  {
    key: "semanticMargin",
    name: "margin",
    category: "spacing",
    kind: "semantic",
    parentKey: null,
  },
  {
    key: "semanticGap",
    name: "gap",
    category: "spacing",
    kind: "semantic",
    parentKey: null,
  },
  {
    key: "semanticPaddingComponent",
    name: "component",
    category: "spacing",
    kind: "semantic",
    parentKey: "semanticPadding",
  },
  {
    key: "semanticPaddingLayout",
    name: "layout",
    category: "spacing",
    kind: "semantic",
    parentKey: "semanticPadding",
  },
  {
    key: "semanticPaddingInline",
    name: "inline",
    category: "spacing",
    kind: "semantic",
    parentKey: "semanticPadding",
  },
  {
    key: "semanticMarginComponent",
    name: "component",
    category: "spacing",
    kind: "semantic",
    parentKey: "semanticMargin",
  },
  {
    key: "semanticMarginLayout",
    name: "layout",
    category: "spacing",
    kind: "semantic",
    parentKey: "semanticMargin",
  },
  {
    key: "semanticMarginInline",
    name: "inline",
    category: "spacing",
    kind: "semantic",
    parentKey: "semanticMargin",
  },
  {
    key: "semanticGapComponent",
    name: "component",
    category: "spacing",
    kind: "semantic",
    parentKey: "semanticGap",
  },
  {
    key: "semanticGapLayout",
    name: "layout",
    category: "spacing",
    kind: "semantic",
    parentKey: "semanticGap",
  },
  {
    key: "semanticGapInline",
    name: "inline",
    category: "spacing",
    kind: "semantic",
    parentKey: "semanticGap",
  },
  {
    key: "primitiveRadiusScale",
    name: "scale",
    category: "radius",
    kind: "primitive",
    parentKey: null,
  },
  {
    key: "semanticRadiusComponent",
    name: "component",
    category: "radius",
    kind: "semantic",
    parentKey: null,
  },
  {
    key: "semanticRadiusModal",
    name: "modal",
    category: "radius",
    kind: "semantic",
    parentKey: "semanticRadiusComponent",
  },
  {
    key: "semanticRadiusCard",
    name: "card",
    category: "radius",
    kind: "semantic",
    parentKey: "semanticRadiusComponent",
  },
  {
    key: "semanticRadiusButton",
    name: "button",
    category: "radius",
    kind: "semantic",
    parentKey: "semanticRadiusComponent",
  },
  {
    key: "semanticRadiusInputField",
    name: "input-field",
    category: "radius",
    kind: "semantic",
    parentKey: "semanticRadiusComponent",
  },
  {
    key: "primitiveLightElevation",
    name: "light-elevation",
    category: "shadow",
    kind: "primitive",
    parentKey: null,
  },
  {
    key: "primitiveDarkElevation",
    name: "dark-elevation",
    category: "shadow",
    kind: "primitive",
    parentKey: null,
  },
  {
    key: "semanticShadowComponent",
    name: "component",
    category: "shadow",
    kind: "semantic",
    parentKey: null,
  },
  {
    key: "semanticShadowLayout",
    name: "layout",
    category: "shadow",
    kind: "semantic",
    parentKey: null,
  },
  {
    key: "semanticShadowModal",
    name: "modal",
    category: "shadow",
    kind: "semantic",
    parentKey: "semanticShadowComponent",
  },
  {
    key: "semanticShadowCard",
    name: "card",
    category: "shadow",
    kind: "semantic",
    parentKey: "semanticShadowComponent",
  },
  {
    key: "semanticShadowSidebar",
    name: "sidebar",
    category: "shadow",
    kind: "semantic",
    parentKey: "semanticShadowLayout",
  },
  {
    key: "semanticShadowHeader",
    name: "header",
    category: "shadow",
    kind: "semantic",
    parentKey: "semanticShadowLayout",
  },
];

export function cloneEmptyProjectTokenTypes(
  projectId: string,
  idMap?: Readonly<Record<string, string>>,
): TokenType[] {
  const idByKey = new Map<string, string>();

  for (const template of EMPTY_PROJECT_TOKEN_TYPES) {
    const id = idMap?.[template.key] ?? crypto.randomUUID();
    idByKey.set(template.key, id);
  }

  return EMPTY_PROJECT_TOKEN_TYPES.map((template) => ({
    id: idByKey.get(template.key)!,
    projectId,
    parentTypeId: template.parentKey ? (idByKey.get(template.parentKey) ?? null) : null,
    category: template.category,
    name: template.name,
    kind: template.kind,
  }));
}
