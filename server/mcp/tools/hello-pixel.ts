import { z } from "zod";

export default defineMcpTool({
  description: "A simple test tool",
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false
  },
  inputSchema: z
    .object({
      name: z.string().describe("The name of the user to greet")
    })
    .meta({ examples: [{ name: "World" }, { name: "Pixel" }] }),
  handler: ({ name }) => `Hello ${name}, welcome to Pixel MCP Server`
});
