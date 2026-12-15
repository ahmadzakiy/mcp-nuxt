// Contract tests: a real MCP client talks to the Pixel definitions in memory,
// on both protocol revisions. Content comes from server/assets (pnpm sync).
import { describe, expect, it } from "vitest";
import { createMcpHandler } from "@nuxtjs/mcp-toolkit/server";
import { createMcpTestClient, textOf } from "@nuxtjs/mcp-toolkit/testing";
import getBlock from "../server/mcp/tools/get-block";
import getComponent from "../server/mcp/tools/get-component";
import getDocs from "../server/mcp/tools/get-docs";
import getIconName from "../server/mcp/tools/get-icon-name";
import getTemplate from "../server/mcp/tools/get-template";
import blocks from "../server/mcp/resources/blocks";
import components from "../server/mcp/resources/components";
import icons from "../server/mcp/resources/icons";
import templates from "../server/mcp/resources/templates";
import tokens from "../server/mcp/resources/tokens";
import startPixelProject from "../server/mcp/prompts/start-pixel-project";
import usePixelBlock from "../server/mcp/prompts/use-pixel-block";

// Discovery names definitions after their file; explicit lists need a name
const named = <T extends object>(name: string, definition: T) => ({
  ...definition,
  name
});

const handler = createMcpHandler({
  name: "pixel3-mcp-server",
  version: "test",
  tools: [
    named("get-block", getBlock),
    named("get-component", getComponent),
    named("get-docs", getDocs),
    named("get-icon-name", getIconName),
    named("get-template", getTemplate)
  ],
  resources: [
    named("blocks", blocks),
    named("components", components),
    named("icons", icons),
    named("templates", templates),
    named("tokens", tokens)
  ],
  prompts: [
    named("start-pixel-project", startPixelProject),
    named("use-pixel-block", usePixelBlock)
  ]
});

const callJson = async (
  client: Awaited<ReturnType<typeof createMcpTestClient>>,
  name: string,
  args: Record<string, unknown>
) => {
  const result = await client.callTool({ name, arguments: args });
  expect(result.isError).toBeFalsy();
  return JSON.parse(textOf(result));
};

for (const era of ["modern", "legacy"] as const) {
  describe(`Pixel MCP (${era})`, () => {
    it("finds a component by any name format", async () => {
      await using client = await createMcpTestClient(handler, { era });
      const doc = await callJson(client, "get-component", {
        componentName: "MpButton"
      });
      expect(doc.componentName).toBe("mp-button");
      expect(doc.documentation).toContain("MpButton");
    });

    it("picks the template that matches product and framework", async () => {
      await using client = await createMcpTestClient(handler, { era });
      const template = await callJson(client, "get-template", {
        templateName: "jurnal vue"
      });
      expect(template.name).toBe("jurnal-starter");
    });

    it("returns block source files", async () => {
      await using client = await createMcpTestClient(handler, { era });
      const block = await callJson(client, "get-block", {
        blockName: "enterprise data table"
      });
      expect(Object.keys(block.files)).toContain("EnterpriseDataTable.vue");
    });

    it("returns exact icon names", async () => {
      await using client = await createMcpTestClient(handler, { era });
      const icons = await callJson(client, "get-icon-name", {
        query: "search"
      });
      expect(icons.matches).toContain("search");
    });

    it("rejects invalid tool arguments before the handler runs", async () => {
      await using client = await createMcpTestClient(handler, { era });
      const result = await client.callTool({
        name: "get-component",
        arguments: {}
      });
      expect(result.isError).toBe(true);
      expect(textOf(result)).toContain("componentName");
    });

    it("reads a component resource", async () => {
      await using client = await createMcpTestClient(handler, { era });
      const result = await client.readResource({
        uri: "pixel://components/button"
      });
      expect(textOf(result)).toContain("# Button");
    });

    it("answers an unknown resource with its message", async () => {
      await using client = await createMcpTestClient(handler, { era });
      await expect(
        client.readResource({ uri: "pixel://blocks/does-not-exist" })
      ).rejects.toThrow(/Block 'does-not-exist' not found/);
    });

    it("completes resource template variables", async () => {
      await using client = await createMcpTestClient(handler, { era });
      const { completion } = await client.complete({
        ref: { type: "ref/resource", uri: "pixel://tokens/{version}" },
        argument: { name: "version", value: "2" }
      });
      expect(completion.values).toEqual(["2.4", "2.1"]);
    });

    it("completes prompt arguments", async () => {
      await using client = await createMcpTestClient(handler, { era });
      const { completion } = await client.complete({
        ref: { type: "ref/prompt", name: "start-pixel-project" },
        argument: { name: "template", value: "qontak" }
      });
      expect(completion.values).toContain("qontak-starter-nuxt");
    });

    it("embeds the block in the use-pixel-block prompt", async () => {
      await using client = await createMcpTestClient(handler, { era });
      const prompt = await client.getPrompt({
        name: "use-pixel-block",
        arguments: { block: "jurnal-display-activity-log" }
      });
      const [attached, instructions] = prompt.messages;
      expect(attached?.content).toMatchObject({
        type: "resource",
        resource: { uri: "pixel://blocks/jurnal-display-activity-log" }
      });
      expect(instructions?.content).toMatchObject({ type: "text" });
    });

    it("refuses a prompt for an unknown block", async () => {
      await using client = await createMcpTestClient(handler, { era });
      await expect(
        client.getPrompt({ name: "use-pixel-block", arguments: { block: "x" } })
      ).rejects.toThrow(/Unknown block 'x'/);
    });
  });
}
