/**
 * Splits a component name into words, handling camelCase, PascalCase,
 * kebab-case, snake_case, and space-separated boundaries.
 */
const splitWords = (value: string): string[] =>
  value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[-_]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

/**
 * Removes a leading Mp/mp/mp- prefix (case-insensitive).
 */
const stripMpPrefix = (name: string): string => {
  if (/^mp-/i.test(name)) return name.slice(3);
  if (/^mp/i.test(name) && name.length > 2) return name.slice(2);
  return name;
};

/**
 * Normalizes component names by removing Mp prefixes (case-insensitive)
 * and producing PascalCase while preserving multi-word boundaries.
 *
 * @example
 * normalizeComponentName('MpButton')      // 'Button'
 * normalizeComponentName('mpbutton')      // 'Button'
 * normalizeComponentName('mp-data-table') // 'DataTable'
 * normalizeComponentName('MpButtonGroup') // 'ButtonGroup'
 * normalizeComponentName('button')        // 'Button'
 */
export function normalizeComponentName(componentName: string): string {
  const stripped = stripMpPrefix(componentName.trim());
  return splitWords(stripped)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join("");
}

/**
 * Produces the kebab-case Vue tag for a component, e.g. 'mp-data-table'.
 *
 * @example
 * toComponentTag('Button')    // 'mp-button'
 * toComponentTag('DataTable') // 'mp-data-table'
 */
export function toComponentTag(rawName: string): string {
  const kebab = splitWords(stripMpPrefix(rawName.trim()))
    .map((word) => word.toLowerCase())
    .join("-");
  return `mp-${kebab}`;
}
