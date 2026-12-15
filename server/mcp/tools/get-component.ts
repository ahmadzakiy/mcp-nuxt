import { z } from "zod";
import {
  normalizeComponentName,
  toComponentTag
} from "../utils/normalizeComponentName";
import { PIXEL_DOCS_URL, getComponentIndex } from "../utils/pixelContent";
import {
  findBestMatchesFuzzy,
  isListAllIntent,
  type DocumentationEntry
} from "../utils/searchDocumentation";

const isDescriptiveQuery = (query: string) =>
  query.trim().split(/\s+/).length > 2;

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "in",
  "on",
  "at",
  "to",
  "for",
  "of",
  "with",
  "by",
  "from",
  "and",
  "or",
  "is",
  "are",
  "be",
  "that",
  "this",
  "i",
  "want",
  "need",
  "show",
  "me",
  "give",
  "get",
  "inside",
  "within",
  "which",
  "use",
  "used",
  "using"
]);

const stripStopWords = (query: string) =>
  query
    .trim()
    .split(/\s+/)
    .filter((word) => !STOP_WORDS.has(word.toLowerCase()))
    .join(" ");

const toComponentDoc = (match: DocumentationEntry) => {
  const tag = toComponentTag(match.rawName);
  return {
    name: normalizeComponentName(match.rawName),
    componentName: tag,
    documentation: match.section.trim(),
    documentationUrl: `${PIXEL_DOCS_URL}/components/${tag.slice(3)}.html`
  };
};

export default defineMcpTool({
  description: `Get props, slots, events and usage examples for any Pixel 3 component.
Always call this before using a component — never guess prop names, they change between releases.
- Single name → exact component (accepts any format: "Button", "MpButton", "mp-button")
- Natural language (3+ words) → returns multiple relevant components
- "list all" → returns all available component names
Returns prop table, slot list, events, and copy-paste Vue examples.`,
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: z
    .object({
      componentName: z
        .string()
        .describe(
          'Component name (e.g. "Button", "MpButton", "mp-button") or a description (e.g. "a delete button inside a modal")'
        )
    })
    .meta({
      examples: [
        { componentName: "Button" },
        { componentName: "mp-input" },
        { componentName: "a delete button inside a modal" },
        { componentName: "list all components" }
      ]
    }),
  async handler({ componentName }) {
    const componentIndex = await getComponentIndex();

    if (isListAllIntent(componentName, "component")) {
      return {
        total: componentIndex.length,
        components: componentIndex.map((component) => ({
          name: normalizeComponentName(component.rawName),
          description: component.description
        })),
        message: `Found ${componentIndex.length} components in documentation.`
      };
    }

    // Natural language description → token search, return multiple components
    if (isDescriptiveQuery(componentName)) {
      const matches = findBestMatchesFuzzy(
        componentIndex,
        stripStopWords(componentName) || componentName,
        { tokenSearch: true, limit: 5 }
      );

      if (matches.length === 0) {
        throw new Error(
          `No components found matching '${componentName}'. Try a component name like 'Button' or 'Modal'.`
        );
      }

      return {
        query: componentName,
        componentsFound: matches.length,
        components: matches.map(toComponentDoc)
      };
    }

    // Single component name → best fuzzy match
    const [match] = findBestMatchesFuzzy(componentIndex, componentName);
    if (!match) {
      throw new Error(
        `Component '${componentName}' not found in documentation. Check the name or use "list all components".`
      );
    }

    return toComponentDoc(match);
  }
});
