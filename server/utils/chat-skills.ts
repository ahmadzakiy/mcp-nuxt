import { dynamicTool } from "ai";
import type { MCPClient } from "@ai-sdk/mcp";
import { z } from "zod";

export type SkillSummary = { name: string; uri: string; description: string };

const SKILL_ENTRY = /^skill:\/\/(.+)\/SKILL\.md$/;

/**
 * Skills served by the Pixel MCP server. The AI SDK client speaks the 2025
 * protocol, where every SKILL.md is listed as an ordinary skill:// resource.
 */
export async function listSkills(client: MCPClient): Promise<SkillSummary[]> {
  const skills: SkillSummary[] = [];
  let cursor: string | undefined;
  do {
    const page = await client.listResources({
      params: cursor ? { cursor } : {}
    });
    for (const resource of page.resources) {
      const name = resource.uri.match(SKILL_ENTRY)?.[1];
      if (name) {
        skills.push({
          name,
          uri: resource.uri,
          description: resource.description ?? ""
        });
      }
    }
    cursor = page.nextCursor;
  } while (cursor);
  return skills;
}

/** System prompt section that lists skills by name and description only. */
export function skillsPrompt(skills: SkillSummary[]) {
  if (skills.length === 0) return "";
  const list = skills
    .map((skill) => `- ${skill.name} (${skill.uri}): ${skill.description}`)
    .join("\n");
  return `

## Pixel skills
Skills hold Pixel workflows and rules. When a request matches a skill below, call read-skill with its SKILL.md URI before answering, follow it, and read files it references only when you need them. Skip skills for small talk and simple lookups.
${list}`;
}

/** Tool that reads one skill file over MCP, limited to the listed skills. */
export function createReadSkillTool(
  client: MCPClient,
  skills: SkillSummary[]
) {
  const roots = skills.map((skill) => `skill://${skill.name}/`);

  return dynamicTool({
    description:
      "Read a Pixel skill file: its SKILL.md, or a file the SKILL.md references. Relative paths resolve against the skill folder, e.g. skill://pixel/references/components.md.",
    inputSchema: z.object({
      uri: z
        .string()
        .describe("skill:// URI of the file, e.g. skill://pixel/SKILL.md")
    }),
    execute: async (input) => {
      const { uri } = input as { uri: string };
      if (uri.includes("..") || !roots.some((root) => uri.startsWith(root))) {
        throw new Error(
          `Unknown skill file '${uri}'. Available: ${skills.map((s) => s.uri).join(", ")}`
        );
      }
      const result = await client.readResource({ uri });
      return result.contents
        .map((content) => ("text" in content ? content.text : ""))
        .join("\n");
    },
    toModelOutput: ({ output }) => ({ type: "text", value: String(output) })
  });
}
