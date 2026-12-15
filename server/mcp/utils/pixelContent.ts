import { toComponentTag } from "./normalizeComponentName";
import {
  buildDocumentationIndex,
  type DocumentationEntry
} from "./searchDocumentation";

/** Public Pixel 3 documentation site, used for `documentationUrl` fields. */
export const PIXEL_DOCS_URL = "https://docs.mekari.design";

/** Client cache hint for synced content: it only changes on deploy. */
export const PUBLIC_CACHE = { ttlMs: 3_600_000, cacheScope: "public" } as const;

const cache = new Map<string, Promise<unknown>>();

/**
 * Read a file that `pnpm sync` wrote to `server/assets/`, e.g.
 * `llms/llms-components.txt`. Text files resolve to a string, JSON files to
 * the parsed value. Cached per process in production; read fresh in dev so a
 * re-sync shows up without a restart.
 */
export function readPixelAsset<T = string>(key: string): Promise<T> {
  const cached = cache.get(key);
  if (cached && !import.meta.dev) return cached as Promise<T>;

  const value = useStorage("assets:server")
    .getItem(key)
    .then((item) => {
      if (item == null) {
        throw new Error(`Missing server asset '${key}'. Run pnpm sync.`);
      }
      return item;
    });
  value.catch(() => cache.delete(key));
  cache.set(key, value);
  return value as Promise<T>;
}

const indexes = new Map<
  string,
  { content: string; entries: DocumentationEntry[] }
>();

/** Parse an llms manifest once per content version. */
async function loadIndex(
  file: string,
  headerPrefix: string,
  keyStripPattern: RegExp
) {
  const content = await readPixelAsset(file);
  const hit = indexes.get(file);
  if (hit?.content === content) return hit.entries;

  const entries = buildDocumentationIndex({
    fileContent: content,
    headerPrefix,
    keyStripPattern
  });
  indexes.set(file, { content, entries });
  return entries;
}

export const getComponentIndex = () =>
  loadIndex("llms/llms-components.txt", "# ", /[-/]/g);

export const getBlockIndex = () =>
  loadIndex("llms/llms-blocks.txt", "# Block: ", /-/g);

export const getTemplateIndex = () =>
  loadIndex("llms/llms-templates.txt", "# Template: ", /-/g);

/** URI-safe component name: "Data Table" → "data-table". */
export const componentSlug = (entry: DocumentationEntry) =>
  toComponentTag(entry.rawName).slice(3);

export type BlockSource = { name: string; files: Record<string, string> };

/** Text source files of a block; binary assets are left out at sync time. */
export const readBlock = (name: string) =>
  readPixelAsset<BlockSource>(`blocks/${name}.json`);

/** A template's setup guide (its CLAUDE.md). */
export const readTemplateGuide = async (name: string) =>
  (await readPixelAsset(`templates/${name}.md`)).trim();

const FENCE_LANG: Record<string, string> = { vue: "vue", ts: "ts", js: "js" };

/** One Markdown document with every block file in a fenced code block. */
export function blockToMarkdown(block: BlockSource) {
  const files = Object.entries(block.files).map(([path, source]) => {
    const lang = FENCE_LANG[path.split(".").pop() ?? ""] ?? "";
    return `## ${path}\n\n\`\`\`${lang}\n${source.trimEnd()}\n\`\`\``;
  });
  return `# Block: ${block.name}\n\n${files.join("\n\n")}\n`;
}

/**
 * An error the toolkit passes to the client with its message and status,
 * like an H3 error, instead of hiding it as an internal failure. A 4xx thrown
 * from a resource or prompt becomes JSON-RPC -32602 (not found / invalid).
 * Plain `Error` messages are only shown in development.
 */
export class PixelError extends Error {
  // Read by nitro-mcp-toolkit to recognise H3 errors (h3 v1 shape)
  static __h3_error__ = true;

  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "PixelError";
  }
}
