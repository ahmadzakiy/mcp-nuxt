import {
  PUBLIC_CACHE,
  PixelError,
  blockToMarkdown,
  getBlockIndex,
  readBlock
} from "../utils/pixelContent";

export default defineMcpResource({
  uriTemplate: "pixel://blocks/{name}",
  title: "Pixel block",
  description:
    "Vue source of a ready-made Pixel page section, e.g. pixel://blocks/enterprise-data-table.",
  mimeType: "text/markdown",
  cache: PUBLIC_CACHE,
  list: async () =>
    (await getBlockIndex()).map((entry) => ({
      name: entry.rawName,
      uri: `pixel://blocks/${entry.rawName}`,
      description: entry.description,
      mimeType: "text/markdown"
    })),
  complete: async ({ argument }) => ({
    values: (await getBlockIndex())
      .map((entry) => entry.rawName)
      .filter((name) => name.startsWith(argument.value.toLowerCase()))
  }),
  handler: async (uri, { name }) => {
    const known = (await getBlockIndex()).some((entry) => entry.rawName === name);
    if (!known) {
      throw new PixelError(
        404,
        `Block '${name}' not found. List pixel://blocks/{name} resources or call get-block with "list all blocks".`
      );
    }
    return {
      contents: [
        {
          uri: uri.href,
          mimeType: "text/markdown",
          text: blockToMarkdown(await readBlock(name))
        }
      ]
    };
  }
});
