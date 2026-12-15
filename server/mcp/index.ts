import { defineMcpServer } from "@nuxtjs/mcp-toolkit/server";

// What clients see about the Pixel MCP server. Skills need no wiring here:
// every folder in server/mcp/skills/ is served to every caller as skill://.
export default defineMcpServer({
  title: "Mekari Pixel 3",
  description:
    "Components, design tokens, icons, ready-made blocks, starter templates and agent skills for the Mekari Pixel 3 design system (Vue 3/Nuxt).",
  websiteUrl: "https://pixel-mcp.netlify.app",
  icons: [
    {
      src: "https://pixel-mcp.netlify.app/favicon.ico",
      mimeType: "image/x-icon"
    }
  ],
  instructions: `Official source for the Mekari Pixel 3 design system (Vue 3/Nuxt).
- Components: call get-component before using any component. Never guess prop, slot or event names.
- Icons: call get-icon-name before setting MpIcon's name prop. Never guess icon names.
- Page sections (data tables, sidebars, inbox lists, forms): call get-block before building one from scratch.
- New project: call get-template for the product (Jurnal, Qontak, Talenta, Enterprise, General) and framework (vue, nuxt).
- Setup, theming, dark mode, design tokens 2.1 vs 2.4: call get-docs. Use token 2.4 unless the project is on 2.1.
- Skills: before implementing UI, load skill://pixel/SKILL.md. For a PRD or Figma screen load skill://implement-to-pixel/SKILL.md; for UI that renders wrong load skill://pixel-debug/SKILL.md.
- Resources under pixel:// hold the same content for clients that attach it directly.
If no tool covers what you need, call send-feedback.`
});
