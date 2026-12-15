// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  ssr: false,
  compatibilityDate: "2025-07-15",
  devtools: {
    enabled: process.env.NODE_ENV === "development"
  },
  runtimeConfig: {
    // API keys are set only at runtime through NUXT_OPENROUTER_API_KEY and
    // NUXT_AI_GATEWAY_API_KEY, so they never end up in the build output.
    // "gateway" (AI Gateway) or "openrouter"
    aiProvider: process.env.AI_PROVIDER || "gateway",
    openrouterApiKey: "",
    openrouterModel:
      process.env.OPENROUTER_MODEL || "deepseek/deepseek-v4-flash",
    aiGatewayApiKey: "",
    aiGatewayBaseUrl: process.env.AI_GATEWAY_BASE_URL || "",
    aiGatewayModel:
      process.env.AI_GATEWAY_MODEL || "deepseek/deepseek-v4-flash",
    // Base URL of the MCP server the chat API connects to
    pixelMcpBaseUrl:
      process.env.PIXEL_MCP_BASE_URL || "https://pixel-mcp.netlify.app"
  },
  modules: ["@comark/vue", "@nuxtjs/mcp-toolkit", "nuxt-llms"],
  // /llms.txt, prerendered at build. mcp-toolkit appends an "MCP Server"
  // section from server/mcp/index.ts (name, description, endpoint URL).
  llms: {
    domain: "https://pixel-mcp.netlify.app",
    title: "Mekari Pixel 3 MCP",
    description:
      "MCP server for the Mekari Pixel 3 design system (Vue 3/Nuxt): components, design tokens, icons, blocks, starter templates and agent skills.",
    sections: [
      {
        title: "Pixel docs",
        links: [
          {
            title: "Mekari Pixel 3 documentation",
            href: "https://docs.mekari.design"
          },
          {
            title: "Agent skills",
            description: "Pixel skills to preview or download as zip",
            href: "https://pixel-mcp.netlify.app/skills"
          }
        ]
      }
    ]
  },
  // @comark/vue does not register prose components globally
  components: [
    { path: "~/components/prose", global: true, pathPrefix: false },
    "~/components"
  ],
  css: ["~/assets/css/pixel.css"],
  postcss: {
    plugins: {
      "@mekari/pixel3-postcss": {
        include: [
          "./app/**/*.{js,jsx,ts,tsx,vue}" // Nuxt 4 app directory
        ]
      }
    }
  },
  nitro: {
    // Nuxt 4 still uses Nitro. Use the Netlify preset:
    preset: "netlify",
    experimental: {
      asyncContext: true
    },
    bundledStorage: [],
    externals: {
      inline: ["@ai-sdk/mcp", "ai"]
    }
  },
  // Tools, resources and prompts live in server/mcp; server metadata and
  // instructions in server/mcp/index.ts; skills in server/mcp/skills are
  // served over the MCP skills extension. Content comes from `pnpm sync`.
  mcp: {
    version: "1.0.0",
    name: "pixel3-mcp-server",
    route: "/mcp",
    dir: "mcp",
    // Server Card at /mcp/server-card and /.well-known/ai-catalog.json
    discovery: true,
    // `send-feedback` tool: agents report missing or confusing tools.
    // Reports are logged by the server (Netlify function logs).
    feedback: true
  }
});
