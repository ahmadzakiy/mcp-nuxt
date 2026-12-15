import { z } from "zod";
import { getTemplateIndex, readTemplateGuide } from "../utils/pixelContent";
import {
  findBestMatchesFuzzy,
  isListAllIntent,
  pickSingleMatch
} from "../utils/searchDocumentation";

export default defineMcpTool({
  description: `Get a Pixel starter template — a fully runnable project with layout, routing, state management, and i18n wired up.
Templates are production-ready project scaffolds for Mekari products (Jurnal, Qontak, Talenta, Enterprise, General).
- No input or "list all" → returns all templates with product and framework tags
- Product name → returns the matching template(s) (e.g. "jurnal", "qontak", "enterprise", "general")
- Product + framework → returns exact template (e.g. "jurnal vue", "qontak nuxt")
- Natural language → fuzzy matches (e.g. "jurnal dashboard nuxt", "enterprise admin")
Use when starting a new project from scratch. For adding a UI section to an existing project use get-block instead.`,
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: z
    .object({
      templateName: z
        .string()
        .describe(
          'Template name, product, or framework (e.g. "jurnal vue", "qontak nuxt", "enterprise", "list all templates")'
        )
    })
    .meta({
      examples: [
        { templateName: "list all templates" },
        { templateName: "jurnal vue" },
        { templateName: "qontak nuxt" },
        { templateName: "enterprise" }
      ]
    }),
  async handler({ templateName }) {
    const templateIndex = await getTemplateIndex();

    if (isListAllIntent(templateName, "template")) {
      return {
        total: templateIndex.length,
        templates: templateIndex.map((t) => ({
          name: t.rawName,
          product: t.product,
          framework: t.framework,
          keywords: t.keywords
        })),
        message: `Found ${templateIndex.length} templates. Call get-template with a specific name to get the full setup guide.`
      };
    }

    const matches = findBestMatchesFuzzy(templateIndex, templateName, {
      tokenSearch: true
    });

    if (matches.length === 0) {
      throw new Error(
        `Template '${templateName}' not found. Available: ${templateIndex.map((t) => t.rawName).join(", ")}`
      );
    }

    const match = pickSingleMatch(matches, templateName);
    if (!match) {
      return {
        query: templateName,
        message: `Found ${matches.length} templates matching '${templateName}'. Please refine your query.`,
        matches: matches.map((t) => ({
          name: t.rawName,
          product: t.product,
          framework: t.framework
        }))
      };
    }

    return {
      name: match.rawName,
      documentation: await readTemplateGuide(match.rawName)
    };
  }
});
