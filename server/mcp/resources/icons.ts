import { PUBLIC_CACHE, readPixelAsset } from "../utils/pixelContent";

export default defineMcpResource({
  uri: "pixel://icons",
  title: "Pixel icon names",
  description:
    "Every valid MpIcon name, grouped by category. Use these exact strings for the name prop.",
  mimeType: "text/markdown",
  cache: PUBLIC_CACHE,
  handler: async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: "text/markdown",
        text: await readPixelAsset("llms/llms-icons.txt")
      }
    ]
  })
});
