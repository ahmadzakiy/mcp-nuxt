import { z } from "zod";

export default defineMcpPrompt({
  title: "Create Vue Component with Pixel 3",
  description:
    "Generate Vue component from natural language description using Pixel 3 design system. No Figma required - purely text-to-code implementation.",
  inputSchema: z.object({
    description: z
      .string()
      .describe(
        "What to create (e.g., 'a login form with email, password, and reset button' or 'a user profile card with avatar and edit button')"
      )
  }),
  handler: ({ description }) => `
## Create: ${description}

**Required Skills:**
- Use **Pixel** skill to implement the design with Pixel 3 components

**Required MCP:**
- Use **Pixel** MCP for component documentation and design token reference

**Workflow:**
- Analyze what components are needed
- Use Pixel MCP tools (get-component, get-docs) for documentation
- Check get-block for a ready-made section before building one from scratch
- Generate complete Vue SFC with proper structure
- Apply Design Token 2.4
- Use Pixel Skill to follow all Pixel design system guidelines
`
});
