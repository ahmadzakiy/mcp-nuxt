import { normalizeComponentName } from "../utils/normalizeComponentName";
import {
  PIXEL_DOCS_URL,
  PUBLIC_CACHE,
  PixelError,
  componentSlug,
  getComponentIndex
} from "../utils/pixelContent";

export default defineMcpResource({
  uriTemplate: "pixel://components/{name}",
  title: "Pixel component",
  description:
    "Props, slots, events and usage examples of one Pixel 3 component, e.g. pixel://components/button.",
  mimeType: "text/markdown",
  cache: PUBLIC_CACHE,
  list: async () =>
    (await getComponentIndex()).map((entry) => ({
      name: componentSlug(entry),
      title: `Mp${normalizeComponentName(entry.rawName)}`,
      uri: `pixel://components/${componentSlug(entry)}`,
      description: entry.description,
      mimeType: "text/markdown"
    })),
  complete: async ({ argument }) => ({
    values: (await getComponentIndex())
      .map(componentSlug)
      .filter((slug) => slug.startsWith(argument.value.toLowerCase()))
  }),
  handler: async (uri, { name }) => {
    const entry = (await getComponentIndex()).find(
      (component) => componentSlug(component) === name
    );
    if (!entry) {
      throw new PixelError(
        404,
        `Component '${name}' not found. List pixel://components/{name} resources or call get-component with "list all".`
      );
    }
    return {
      contents: [
        {
          uri: uri.href,
          mimeType: "text/markdown",
          text: `${entry.section.trim()}\n\nDocs: ${PIXEL_DOCS_URL}/components/${name}.html\n`
        }
      ]
    };
  }
});
