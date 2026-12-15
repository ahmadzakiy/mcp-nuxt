import Fuse from "fuse.js";

export type DocumentationEntry = {
  rawName: string;
  slugName: string;
  keyName: string;
  section: string;
  description: string;
  path?: string; // folder path in pixel-hub (blocks/templates)
  pages?: string; // entry file relative to the folder (templates, e.g. CLAUDE.md)
  files?: string; // comma-separated source files (blocks)
  keywords?: string; // comma-separated synonyms for fuzzy search
  components?: string; // comma-separated Pixel components used
  product?: string; // Mekari product (Jurnal, Qontak, Enterprise, General)
  layout?: string; // layout shell structure
  framework?: string; // vue or nuxt (templates)
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, "-");

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const toSearchKey = (value: string, stripPattern: RegExp) =>
  slugify(value).replace(stripPattern, "");

export const toSearchQuery = (value: string, stripPattern: RegExp) => ({
  slugName: slugify(value),
  keyName: toSearchKey(value, stripPattern)
});

const ANNOTATION_KEYS = [
  "Path",
  "Pages",
  "Files",
  "Description",
  "Keywords",
  "Components",
  "Product",
  "Layout",
  "Framework"
] as const;
type AnnotationKey = (typeof ANNOTATION_KEYS)[number];

function parseAnnotationLine(
  line: string
): { key: AnnotationKey; value: string } | null {
  for (const key of ANNOTATION_KEYS) {
    if (line.startsWith(`${key}:`)) {
      return { key, value: line.slice(key.length + 1).trim() };
    }
  }
  return null;
}

export const buildDocumentationIndex = ({
  fileContent,
  headerPrefix,
  keyStripPattern
}: {
  fileContent: string;
  headerPrefix: string;
  keyStripPattern: RegExp;
}) => {
  const sections = fileContent.split(
    new RegExp(`\\n(?=${escapeRegExp(headerPrefix)})`)
  );

  return sections
    .map((section) => {
      const lines = section.split("\n");
      const firstLine = lines[0]?.trim() || "";

      if (!firstLine.startsWith(headerPrefix)) {
        return null;
      }

      const rawName = firstLine.slice(headerPrefix.length).trim();

      const annotations: Partial<Record<Lowercase<AnnotationKey>, string>> =
        {};
      for (const line of lines.slice(1)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const parsed = parseAnnotationLine(trimmed);
        if (parsed) {
          annotations[parsed.key.toLowerCase() as Lowercase<AnnotationKey>] =
            parsed.value;
        }
      }

      // Use the Description: field, or the first plain line of the section
      const description =
        annotations.description ||
        lines
          .slice(1)
          .map((l) => l.trim())
          .find(
            (l) => l.length > 0 && !l.startsWith("#") && !parseAnnotationLine(l)
          ) ||
        "";

      return {
        rawName,
        slugName: slugify(rawName),
        keyName: toSearchKey(rawName, keyStripPattern),
        section,
        description,
        path: annotations.path,
        pages: annotations.pages,
        files: annotations.files,
        keywords: annotations.keywords,
        components: annotations.components,
        product: annotations.product,
        layout: annotations.layout,
        framework: annotations.framework
      };
    })
    .filter((entry): entry is DocumentationEntry => entry !== null);
};

export const findBestMatches = <T extends { slugName: string; keyName: string }>(
  entries: T[],
  query: { slugName: string; keyName: string },
  { limit = 10 }: { limit?: number } = {}
) => {
  const exact = entries.find(
    (entry) =>
      entry.slugName === query.slugName || entry.keyName === query.keyName
  );

  if (exact) {
    return [exact];
  }

  const startsWith = entries.filter(
    (entry) =>
      entry.slugName.startsWith(query.slugName) ||
      entry.keyName.startsWith(query.keyName)
  );

  if (startsWith.length > 0) {
    return startsWith.slice(0, limit);
  }

  return entries
    .filter(
      (entry) =>
        entry.slugName.includes(query.slugName) ||
        entry.keyName.includes(query.keyName)
    )
    .slice(0, limit);
};

export const isListAllIntent = (query: string, singularType: string) => {
  const normalized = query.trim().toLowerCase();
  const pluralType = `${singularType}s`;
  const typePattern = new RegExp(`\\b(${singularType}|${pluralType})\\b`);

  if (normalized === "" || normalized === "all") return true;

  // "get all components", "give me every component", "all available components"
  if (/\b(all|every)\b/.test(normalized) && typePattern.test(normalized))
    return true;

  // "list components", "show the templates", "fetch available blocks"
  const shortIntentPattern = new RegExp(
    `^(list|show|get|fetch|display|find)\\s+(all\\s+|the\\s+|available\\s+)?(${singularType}|${pluralType})$`
  );
  return shortIntentPattern.test(normalized);
};

export const findBestMatchesFuzzy = <T extends DocumentationEntry>(
  entries: T[],
  rawQuery: string,
  { tokenSearch = false, limit }: { tokenSearch?: boolean; limit?: number } = {}
): T[] => {
  // Collapse 3+ consecutive identical chars ("butonnn" → "buton")
  const normalizedQuery = rawQuery.replace(/(.)\1{2,}/g, "$1");

  const fuse = new Fuse(entries, {
    keys: [
      { name: "rawName", weight: 2 },
      { name: "slugName", weight: 1.5 },
      { name: "keywords", weight: 1.5 },
      { name: "keyName", weight: 1 },
      { name: "components", weight: 1 },
      { name: "product", weight: 1 },
      { name: "framework", weight: 1 },
      { name: "description", weight: 0.5 }
    ],
    useTokenSearch: tokenSearch,
    threshold: 0.4,
    ignoreLocation: true,
    includeScore: true,
    minMatchCharLength: 2
  });

  const results = fuse.search(normalizedQuery, limit ? { limit } : {});

  if (results.length > 0) {
    return results.map((r) => r.item);
  }

  // Fallback to exact/prefix/includes matching
  return findBestMatches(entries, toSearchQuery(normalizedQuery, /[-/]/g));
};

const entryWords = (entry: DocumentationEntry) =>
  new Set(
    [entry.rawName, entry.product, entry.framework, entry.keywords]
      .join(" ")
      .toLowerCase()
      .split(/[\s,-]+/)
      .filter(Boolean)
  );

/**
 * For a fuzzy match list, pick one entry or return null when the caller must
 * refine: the only match, an exact name hit, or the only entry that contains
 * every query word ("jurnal vue" → jurnal-starter, not jurnal-starter-nuxt).
 */
export const pickSingleMatch = <T extends DocumentationEntry>(
  matches: T[],
  query: string
): T | null => {
  if (matches.length === 1) return matches[0];
  const q = query.trim().toLowerCase();
  const exact = matches.find(
    (m) =>
      m.rawName.toLowerCase() === q ||
      m.slugName === q.replace(/\s+/g, "-") ||
      m.keyName === q.replace(/[\s-]/g, "")
  );
  if (exact) return exact;

  const words = q.split(/[\s,-]+/).filter(Boolean);
  const covering = matches.filter((m) => {
    const known = entryWords(m);
    return words.every((word) => known.has(word));
  });
  return covering.length === 1 ? covering[0] : null;
};
