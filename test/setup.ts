// Stand-ins for the Nuxt server auto-imports that MCP definitions use, so
// they run in Vitest without a Nitro build.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  defineMcpPrompt,
  defineMcpResource,
  defineMcpTool
} from "@nuxtjs/mcp-toolkit/server";

const assetsDir = join(import.meta.dirname, "../server/assets");

/** `useStorage('assets:server')` backed by the synced files on disk. */
function useStorage() {
  return {
    async getItem(key: string) {
      const text = await readFile(join(assetsDir, key), "utf8").catch(
        () => null
      );
      if (text === null) return null;
      return key.endsWith(".json") ? JSON.parse(text) : text;
    }
  };
}

Object.assign(globalThis, {
  defineMcpTool,
  defineMcpResource,
  defineMcpPrompt,
  useStorage
});
