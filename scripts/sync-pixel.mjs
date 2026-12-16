#!/usr/bin/env node
// Syncs Pixel content into this repo so the MCP server never reads outside it.
//
// Sources (override with env vars, see .env.example):
//   PIXEL3_PATH     pixel3 repo      → llmstxt/*.txt
//   PIXEL_HUB_PATH  pixel-hub repo   → llms-blocks.txt, llms-templates.txt,
//                                       blocks/, templates/, skills/
//
// Output (commit it; the build and Netlify only read these):
//   server/assets/llms/*.txt            manifests and docs read by MCP tools
//   server/assets/blocks/<name>.json    block source files, text only
//   server/assets/templates/<name>.md   template setup guide (CLAUDE.md)
//   server/mcp/skills/<name>/           skills, served over MCP as skill://
//   public/skills/<name>.zip            skill downloads for the /skills page
//   app/data/skills.json                skill list for the /skills page
//   .agents/skills/<name>/              agent skills for working on this repo
//                                       (AGENT_SKILLS), linked in .claude/skills
//
// Run: pnpm sync

import {
  cp,
  mkdir,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile
} from "node:fs/promises";
import { createWriteStream, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ZipArchive } from "archiver";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pixel3 = resolve(root, process.env.PIXEL3_PATH || "../../dev/pixel3");
const pixelHub = resolve(
  root,
  process.env.PIXEL_HUB_PATH || "../../dev/pixel-ai/pixel-hub"
);

const PIXEL3_LLMS = [
  "llms-components.txt",
  "llms-docs.txt",
  "llms-icons.txt",
  "llms-design-tokens-21.txt",
  "llms-design-tokens-24.txt"
];
const HUB_LLMS = ["llms-blocks.txt", "llms-templates.txt"];
// pixel-hub skills also installed as agent skills for this repo
const AGENT_SKILLS = ["implement-to-pixel", "mekari-taste", "pixel"];
const BINARY = /\.(png|jpe?g|gif|webp|ico|svg|woff2?|ttf|eot|otf)$/i;

const out = {
  llms: join(root, "server/assets/llms"),
  blocks: join(root, "server/assets/blocks"),
  templates: join(root, "server/assets/templates"),
  skills: join(root, "server/mcp/skills"),
  zips: join(root, "public/skills"),
  skillList: join(root, "app/data/skills.json"),
  agentSkills: join(root, ".agents/skills"),
  claudeSkills: join(root, ".claude/skills")
};

function assertDir(path, label, envName) {
  if (!existsSync(path)) {
    console.error(`✗ ${label} not found at ${path}. Set ${envName}.`);
    process.exit(1);
  }
}

async function resetDir(path) {
  await rm(path, { recursive: true, force: true });
  await mkdir(path, { recursive: true });
}

/** Parse "# <prefix><name>" sections with "Key: value" lines from an llms manifest. */
function parseManifest(content, prefix) {
  return content
    .split(new RegExp(`\\n(?=# ${prefix})`))
    .filter((section) => section.startsWith(`# ${prefix}`))
    .map((section) => {
      const [header, ...lines] = section.split("\n");
      const entry = { name: header.slice(`# ${prefix}`.length).trim() };
      for (const line of lines) {
        const match = line.match(/^(\w+):\s*(.*)$/);
        if (match) entry[match[1].toLowerCase()] = match[2].trim();
      }
      return entry;
    });
}

/** Read `name` and `description` from SKILL.md frontmatter. */
function parseFrontmatter(raw) {
  const block = raw.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const field = (key) =>
    block
      .match(new RegExp(`^${key}:\\s*(.*)$`, "m"))?.[1]
      ?.trim()
      .replace(/^["']|["']$/g, "") ?? "";
  return { name: field("name"), description: field("description") };
}

async function listFiles(dir, base = dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name);
      return entry.isDirectory() ? listFiles(path, base) : [path.slice(base.length + 1)];
    })
  );
  return files.flat().sort();
}

function zipDir(src, dest, folderName) {
  return new Promise((done, fail) => {
    const output = createWriteStream(dest);
    const archive = new ZipArchive({ zlib: { level: 9 } });
    output.on("close", done);
    archive.on("error", fail);
    archive.pipe(output);
    archive.directory(src, folderName);
    archive.finalize();
  });
}

async function syncLlms() {
  await resetDir(out.llms);
  for (const file of PIXEL3_LLMS) {
    await cp(join(pixel3, "llmstxt", file), join(out.llms, file));
  }
  for (const file of HUB_LLMS) {
    await cp(join(pixelHub, file), join(out.llms, file));
  }
  console.log(`✓ llms: ${PIXEL3_LLMS.length + HUB_LLMS.length} files`);
}

async function syncBlocks() {
  await resetDir(out.blocks);
  const manifest = await readFile(join(out.llms, "llms-blocks.txt"), "utf8");
  const blocks = parseManifest(manifest, "Block: ");

  for (const block of blocks) {
    const folder = join(pixelHub, block.path ?? `blocks/${block.name}`);
    const fileNames = (block.files ?? "")
      .split(",")
      .map((file) => file.trim())
      .filter((file) => file && !BINARY.test(file));

    const files = {};
    for (const file of fileNames) {
      files[file] = await readFile(join(folder, file), "utf8");
    }
    await writeFile(
      join(out.blocks, `${block.name}.json`),
      JSON.stringify({ name: block.name, files })
    );
  }
  console.log(`✓ blocks: ${blocks.length}`);
}

async function syncTemplates() {
  await resetDir(out.templates);
  const manifest = await readFile(join(out.llms, "llms-templates.txt"), "utf8");
  const templates = parseManifest(manifest, "Template: ");

  for (const template of templates) {
    const folder = join(pixelHub, template.path ?? `templates/${template.name}`);
    await cp(
      join(folder, template.pages ?? "CLAUDE.md"),
      join(out.templates, `${template.name}.md`)
    );
  }
  console.log(`✓ templates: ${templates.length}`);
}

async function syncSkills() {
  await resetDir(out.skills);
  await resetDir(out.zips);

  const src = join(pixelHub, "skills");
  const names = (await readdir(src, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort();

  const list = [];
  for (const name of names) {
    const dest = join(out.skills, name);
    await cp(join(src, name), dest, { recursive: true });
    await zipDir(dest, join(out.zips, `${name}.zip`), name);

    const skillMd = await readFile(join(dest, "SKILL.md"), "utf8");
    const { description } = parseFrontmatter(skillMd);
    list.push({ name, description, files: await listFiles(dest), skillMd });
  }

  await mkdir(dirname(out.skillList), { recursive: true });
  await writeFile(out.skillList, `${JSON.stringify(list, null, 2)}\n`);
  console.log(`✓ skills: ${names.join(", ")}`);
}

/** Copy AGENT_SKILLS into .agents/skills and link them for Claude Code. */
async function syncAgentSkills() {
  await mkdir(out.claudeSkills, { recursive: true });
  for (const name of AGENT_SKILLS) {
    const dest = join(out.agentSkills, name);
    await rm(dest, { recursive: true, force: true });
    await cp(join(out.skills, name), dest, { recursive: true });

    const link = join(out.claudeSkills, name);
    await rm(link, { recursive: true, force: true });
    await symlink(`../../.agents/skills/${name}`, link);
  }
  console.log(`✓ agent skills: ${AGENT_SKILLS.join(", ")}`);
}

assertDir(join(pixel3, "llmstxt"), "pixel3 llmstxt", "PIXEL3_PATH");
assertDir(join(pixelHub, "skills"), "pixel-hub", "PIXEL_HUB_PATH");

await syncLlms();
await syncBlocks();
await syncTemplates();
await syncSkills();
await syncAgentSkills();
