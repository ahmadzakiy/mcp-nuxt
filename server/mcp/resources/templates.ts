import {
  PUBLIC_CACHE,
  PixelError,
  getTemplateIndex,
  readTemplateGuide
} from "../utils/pixelContent";

export default defineMcpResource({
  uriTemplate: "pixel://templates/{name}",
  title: "Pixel starter template",
  description:
    "Setup guide of a Pixel starter project per Mekari product, e.g. pixel://templates/jurnal-starter-nuxt.",
  mimeType: "text/markdown",
  cache: PUBLIC_CACHE,
  list: async () =>
    (await getTemplateIndex()).map((entry) => ({
      name: entry.rawName,
      uri: `pixel://templates/${entry.rawName}`,
      description: `${entry.product} starter (${entry.framework})`,
      mimeType: "text/markdown"
    })),
  complete: async ({ argument }) => ({
    values: (await getTemplateIndex())
      .map((entry) => entry.rawName)
      .filter((name) => name.startsWith(argument.value.toLowerCase()))
  }),
  handler: async (uri, { name }) => {
    const known = (await getTemplateIndex()).some(
      (entry) => entry.rawName === name
    );
    if (!known) {
      throw new PixelError(
        404,
        `Template '${name}' not found. List pixel://templates/{name} resources or call get-template with "list all templates".`
      );
    }
    return {
      contents: [
        {
          uri: uri.href,
          mimeType: "text/markdown",
          text: await readTemplateGuide(name)
        }
      ]
    };
  }
});
