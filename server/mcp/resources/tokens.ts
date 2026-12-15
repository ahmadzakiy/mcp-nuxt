import {
  PUBLIC_CACHE,
  PixelError,
  readPixelAsset
} from "../utils/pixelContent";

const VERSIONS: Record<string, { file: string; description: string }> = {
  "2.4": {
    file: "llms/llms-design-tokens-24.txt",
    description: "Design tokens 2.4 (latest, light/dark). Use for new work."
  },
  "2.1": {
    file: "llms/llms-design-tokens-21.txt",
    description: "Design tokens 2.1 (legacy). Only for projects still on 2.1."
  }
};

export default defineMcpResource({
  uriTemplate: "pixel://tokens/{version}",
  title: "Pixel design tokens",
  description:
    "Every Pixel design token of one version: pixel://tokens/2.4 (latest) or pixel://tokens/2.1 (legacy).",
  mimeType: "text/markdown",
  cache: PUBLIC_CACHE,
  list: () =>
    Object.entries(VERSIONS).map(([version, { description }]) => ({
      name: `tokens-${version}`,
      title: `Design tokens ${version}`,
      uri: `pixel://tokens/${version}`,
      description,
      mimeType: "text/markdown"
    })),
  complete: ({ argument }) => ({
    values: Object.keys(VERSIONS).filter((v) => v.startsWith(argument.value))
  }),
  handler: async (uri, { version }) => {
    const entry = VERSIONS[version];
    if (!entry) {
      throw new PixelError(404, "Use pixel://tokens/2.4 or pixel://tokens/2.1.");
    }
    return {
      contents: [
        {
          uri: uri.href,
          mimeType: "text/markdown",
          text: await readPixelAsset(entry.file)
        }
      ]
    };
  }
});
