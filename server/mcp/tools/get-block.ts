import { z } from "zod";
import { getBlockIndex, readBlock } from "../utils/pixelContent";
import {
  findBestMatchesFuzzy,
  isListAllIntent,
  pickSingleMatch
} from "../utils/searchDocumentation";

export default defineMcpTool({
  description: `Get Vue source code for a reusable Pixel block — a ready-made page section you copy into an existing project.
Blocks are production-ready Vue components: data tables, sidebar navs, inbox lists, activity logs, form layouts.
- No input or "list all" → returns all blocks with product tags and descriptions
- Block name or product → returns the full Vue source files (e.g. "enterprise data table", "qontak inbox", "jurnal")
- Natural language → fuzzy matches by product, layout type, or use case
Use when adding a self-contained UI section to an existing project. For a full project scaffold use get-template instead.`,
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: z
    .object({
      blockName: z
        .string()
        .describe(
          'Block name, product, or use case (e.g. "enterprise data table", "qontak inbox sidebar", "jurnal activity log", "list all blocks")'
        )
    })
    .meta({
      examples: [
        { blockName: "list all blocks" },
        { blockName: "enterprise data table" },
        { blockName: "qontak inbox sidebar" },
        { blockName: "jurnal activity log" }
      ]
    }),
  async handler({ blockName }) {
    const blockIndex = await getBlockIndex();

    if (isListAllIntent(blockName, "block")) {
      return {
        total: blockIndex.length,
        blocks: blockIndex.map((b) => ({
          name: b.rawName,
          description: b.description,
          product: b.product,
          keywords: b.keywords,
          files: b.files
        })),
        message: `Found ${blockIndex.length} blocks. Call get-block with a specific name to get the full Vue source.`
      };
    }

    const matches = findBestMatchesFuzzy(blockIndex, blockName, {
      tokenSearch: true
    });

    if (matches.length === 0) {
      throw new Error(
        `Block '${blockName}' not found. Available: ${blockIndex.map((b) => b.rawName).join(", ")}`
      );
    }

    const match = pickSingleMatch(matches, blockName);
    if (!match) {
      return {
        query: blockName,
        message: `Found ${matches.length} blocks matching '${blockName}'. Please refine your query.`,
        matches: matches.map((b) => ({
          name: b.rawName,
          description: b.description,
          product: b.product
        }))
      };
    }

    const block = await readBlock(match.rawName);
    return { name: block.name, files: block.files };
  }
});
