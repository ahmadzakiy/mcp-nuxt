import { z } from "zod";
import Fuse from "fuse.js";
import { PIXEL_DOCS_URL, readPixelAsset } from "../utils/pixelContent";

const TOKEN_QUERY =
  /token|design.?token|2\.1|2\.4|v2\.1|v2\.4|semantic.?token|color.?system|spacing|design.?system/i;
const TOKEN_21_QUERY = /2\.1|v2\.1|old.?token|legacy.?token/i;
const TOKEN_24_QUERY = /2\.4|v2\.4|new.?token|latest.?token|next.?theme/i;

type DocSection = { title: string; content: string };

export default defineMcpTool({
  description: `Search Pixel setup guides, theming, and design token documentation.
Use for: initial project setup, enabling dark mode, understanding token versions (2.1 vs 2.4),
writing custom styles, migration guides, and general Pixel questions.
Not for component props — use get-component for that.
Not for block or template code — use get-block or get-template for that.`,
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
        .describe(
          'Your question or search query (e.g. "how to setup Pixel", "difference between token 2.1 and 2.4", "dark mode")'
        )
    })
    .meta({
      examples: [
        { query: "how to setup Pixel" },
        { query: "difference between token 2.1 and 2.4" },
        { query: "MpButton usage" },
        { query: "dark mode theming" }
      ]
    }),
  async handler({ query }) {
    const isTokenQuery = TOKEN_QUERY.test(query);
    const results: DocSection[] = [];

    if (isTokenQuery) {
      results.push(...(await getTokenDocs(query)));
    }

    const sections = splitIntoSections(
      await readPixelAsset("llms/llms-docs.txt")
    ).map((content) => ({ title: extractTitle(content), content }));

    const fuse = new Fuse(sections, {
      keys: [
        { name: "title", weight: 3 },
        { name: "content", weight: 1 }
      ],
      useTokenSearch: true,
      threshold: 0.4,
      ignoreLocation: true,
      includeScore: true,
      minMatchCharLength: 2
    });

    // Collapse 3+ consecutive identical chars ("butonnn" → "buton")
    const docsQuery = query.replace(/(.)\1{2,}/g, "$1");
    results.push(
      ...fuse
        .search(docsQuery, { limit: isTokenQuery ? 3 : 5 })
        .map((r) => r.item)
    );

    if (results.length === 0) {
      return {
        query,
        found: false,
        message:
          "No specific documentation found for your query. Here are some suggestions:",
        suggestions: [
          'For setup: "how to setup Pixel library" or "installation guide"',
          'For components: use get-component with "MpButton"',
          'For Design Token 2.4: "design token 2.4" or "latest tokens"',
          'For Design Token 2.1: "design token 2.1" or "legacy tokens"',
          'For token comparison: "difference between token 2.1 and 2.4"',
          'For theming: "how to use dark mode" or "theme management"',
          'For styling: "how to write custom styles" or "CSS props"'
        ],
        documentationUrl: `${PIXEL_DOCS_URL}/`
      };
    }

    return {
      query,
      found: true,
      resultsCount: results.length,
      results: results.map((r) => ({
        title: r.title,
        content: r.content.trim()
      })),
      documentationUrl: `${PIXEL_DOCS_URL}/`
    };
  }
});

/** Token docs for the query: 2.1, 2.4, or both side by side. Defaults to 2.4. */
async function getTokenDocs(query: string): Promise<DocSection[]> {
  const wants21 = TOKEN_21_QUERY.test(query);
  const wants24 = TOKEN_24_QUERY.test(query);

  if (wants21 && wants24) {
    const [token21, token24] = await Promise.all([
      readPixelAsset("llms/llms-design-tokens-21.txt"),
      readPixelAsset("llms/llms-design-tokens-24.txt")
    ]);
    return [
      {
        title: "Design Tokens v2.1 vs v2.4 Comparison",
        content: `# Design Tokens Comparison\n\n## Design Token 2.1 (Legacy)\n${token21.substring(0, 2000)}\n\n## Design Token 2.4 (Latest)\n${token24.substring(0, 2000)}\n\n**Recommendation:** Use Design Token 2.4 for new projects. Enable with \`setNextTheme(true)\`.`
      }
    ];
  }

  if (wants21) {
    return [
      {
        title: "Design Tokens v2.1 (Legacy)",
        content: await readPixelAsset("llms/llms-design-tokens-21.txt")
      }
    ];
  }

  return [
    {
      title: "Design Tokens v2.4 (Latest)",
      content: await readPixelAsset("llms/llms-design-tokens-24.txt")
    }
  ];
}

function splitIntoSections(content: string): string[] {
  return content
    .split(/\n(?=#{1,2} [^#])/)
    .filter((section) => section.trim().length > 0);
}

function extractTitle(section: string): string {
  const heading = section.split("\n").find((line) => /^#{1,3} /.test(line));
  return heading ? heading.replace(/^#{1,3} /, "").trim() : "Untitled Section";
}
