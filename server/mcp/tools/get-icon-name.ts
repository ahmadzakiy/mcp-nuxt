import { z } from "zod";
import Fuse from "fuse.js";
import { PIXEL_DOCS_URL, readPixelAsset } from "../utils/pixelContent";
import { isListAllIntent } from "../utils/searchDocumentation";

const ICON_DOCS_URL = `${PIXEL_DOCS_URL}/components/icon.html`;

export default defineMcpTool({
  description: `Find valid icon names for the MpIcon component's name prop.
Never guess icon names — they have exact strings that change between releases.
Pass intent in plain language: "close", "calendar", "user profile", "arrow down".
- No input or "list all" → returns all icons grouped by category
- Keyword → fuzzy matches by intent
Returns exact name strings ready to use as the name prop value.`,
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: z
    .object({
      query: z
        .string()
        .optional()
        .describe(
          'Icon name to search for (e.g. "delete", "edit"), or omit / pass "list all" to list every icon grouped by category'
        )
    })
    .meta({
      examples: [
        { query: "delete" },
        { query: "edit" },
        { query: "close" },
        { query: "list all icons" }
      ]
    }),
  async handler({ query = "" }) {
    const fileContent = await readPixelAsset("llms/llms-icons.txt");

    if (isListAllIntent(query, "icon")) {
      return {
        query,
        content: fileContent.trim(),
        documentationUrl: ICON_DOCS_URL
      };
    }

    // Icon names are the lines starting with "- "
    const icons = fileContent
      .split("\n")
      .filter((line) => line.startsWith("- "))
      .map((line) => ({ name: line.slice(2).trim() }));

    const fuse = new Fuse(icons, {
      keys: ["name"],
      useTokenSearch: true,
      threshold: 0.3,
      ignoreLocation: true,
      minMatchCharLength: 2
    });

    const normalized = query
      .toLowerCase()
      .trim()
      .replace(/(.)\1{2,}/g, "$1");
    const matches = fuse.search(normalized).map((r) => r.item.name);

    if (matches.length === 0) {
      throw new Error(
        `No icon found matching '${query}'. Use "list all icons" to see available icon names.`
      );
    }

    return {
      query,
      matches,
      total: matches.length,
      documentationUrl: ICON_DOCS_URL
    };
  }
});
