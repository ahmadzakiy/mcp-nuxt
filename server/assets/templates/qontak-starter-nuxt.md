# CLAUDE.md — Pixel Qontak Starter (Nuxt)

Nuxt 4 SPA — UI prototype for Mekari Qontak using the **Mekari Pixel** Qontak chat layout (Qontak-branded navbar + inbox sidebar). Use this file as the source of truth for conventions in this kit.

## Stack

- **Nuxt 4**, **Vue 3** (Composition API + `<script setup>`) + **TypeScript**
- **@mekari/pixel3** (latest, via `@mekari/pixel3-nuxt`) — UI components, design tokens, PostCSS (Pixel-only, **no Tailwind**)
- File-based routing (Nuxt auto-routes from `app/pages/`)
- No Pinia, no i18n — app-wide menu/route state lives in `app/data/menu.ts` + `app/composables/useAppMenu.ts`; use plain composables for everything else

## Standards — MUST FOLLOW

- ALWAYS Composition API + `<script setup>`. NEVER Options API.
- Keep types alongside code. Prefer `interface` over `type` for object shapes.
- Define props as a separate `interface` (never inline) with a JSDoc `/** ... */` per prop, and use `withDefaults`:
  ```ts
  interface Props {
    /** What this does. */
    label?: string
  }
  const props = withDefaults(defineProps<Props>(), { label: '' })
  ```
- Emits: `const emit = defineEmits<{ change: [value: string]; close: [] }>()`. v-model: `defineModel<T>()`.
- camelCase props/emits in JS; kebab-case in templates. Use prop shorthand (`:count`) and slot shorthand (`#default`).
- ALWAYS named functions for methods; arrow functions only for callbacks.
- ALWAYS named exports (no default exports), except `.vue` SFCs and route pages.
- PascalCase component files/names, general→specific.
- ONLY comments that explain **why**, not what.

## Pixel (`Mp*`) — BLOCKING

**MANDATORY**: Before writing or editing any component, always call the Pixel skill & MCP first. NEVER guess `Mp*` component props, events, slots, or `MpIcon` `name` values. Icon names are typed as `IconName` (import from `@mekari/pixel3`) — cast dynamic strings: `:name="value as IconName"`. No Tailwind classes; style with Pixel's `css()` / design tokens.

`app/pixel-blocks/` is reserved for blocks installed via the Pixel MCP (`get-block`), tracked in `.pixel-hub/block-lock.json`. Do not add custom/hand-built components there — put those in `app/components/shared/` instead. The Pixel skill treats anything under `pixel-blocks/` as an already-installed block and reuses it directly without an MCP call, so mixing in custom code causes future sessions to misidentify it.

**Never re-fetch or overwrite an existing file under `pixel-blocks/`** by calling `get-block` again or running `pixel-hub block add --force` / `block update --force`, even if asked to "reinstall", "update", or "refresh" a block. Files there are frequently hand-customized after install (props, spacing, added popovers, etc. — see git history), and both `get-block` and the CLI's forced install fully replace file contents with no merge, silently discarding any edits. See `docs/pixel-hub.md` for the full tested behavior of each CLI command.

Overwriting a customized block is only allowed when both of these hold:

1. **The user has explicitly confirmed the overwrite** for that specific block, after being shown the diff (`npx @mekari/pixel-hub@latest block diff <name>`, read-only) — a prior blanket approval doesn't count.
2. **Before running it**, ensure the file is committed or the working tree is clean (`git status --short`) so it can be reverted; commit first if it isn't.

After the overwrite lands (registry version on disk), **re-apply the previous customizations on top of it** — don't leave the block reverted to stock. Diff the pre-overwrite version (from git) against the new registry version to see what the registry actually changed, then port the custom edits back in, adjusting for any upstream changes.

## Project structure

```
app/
├── app.vue                 # <NuxtLayout><NuxtPage/></NuxtLayout>, setNextTheme(true)
├── layouts/                # default.vue (navbar + sidebar shell) · blank.vue (no chrome)
├── pages/                  # file-based routes (index.vue → /), built pages get their own folder,
│                           # [...slug].vue is the catch-all placeholder for unbuilt menu routes — see app/pages/
├── components/             # flat UI components + index.ts barrel — app-shell pieces live here
│   ├── navbar/ · sidebar/  # shell chrome
│   └── template/           # DefaultPageContent/BoxedPageContent/TabsPageContent — copy-then-build scaffolds
├── composables/            # usePixelLayout, useAppThemeSwitcher, useAppMenu (route-driven menu state)
├── data/                   # menu.ts (APP_MENU_GROUPS) + constants.ts
├── utils/                  # types.ts, string.ts
└── assets/                 # Pixel CSS layer stack
```

- **Routing**: file-based via Nuxt — drop a `.vue` file under `app/pages/` and it becomes a route automatically (`index.vue` → `/`). `[...slug].vue` catches every menu link that doesn't have a built page yet (renders a titled placeholder) so nothing 404s — replace it with a real folder as pages get built. No manual `routes: []` array to maintain. See `app/pages/CLAUDE.md` for the layout/`<main>`-nesting rule and feature sub-module convention.
- **Menu**: `app/data/menu.ts` (`APP_MENU_GROUPS`) drives the sidebar, the child-submenu panel, and route-active state, all read via `useAppMenu()`. Add a nav item there and drop a matching page under `app/pages/` — the shell picks it up automatically, no manual wiring in `layouts/default.vue`.
- **Empty pages**: every route generated from the menu starts as an unbuilt scaffold — `<DefaultPageContent />` (or `BoxedPageContent`/`TabsPageContent` for grid/tabbed layouts) from `@/components/template/`. To build a page: copy the scaffold's content into the target `app/pages/**/index.vue` file and replace the placeholder; never edit the `template/` components themselves.
- **Layouts**: `default.vue` (app shell) is the default; opt a page into `blank.vue` (no chrome) via `definePageMeta({ layout: "blank" })`.
- **Theme**: Pixel **next** tokens applied once in `app.vue` (`setNextTheme(true)`).

## Tooling

- `bun run dev | build | generate | preview | typecheck | lint | lint:fix | format | format:check`
- Lint: `eslint .` (flat config in `eslint.config.mjs`, built on `.nuxt/eslint.config.mjs` + `eslint-config-prettier`). Format: `prettier --write .`.
  - Scope to changed files while iterating: `bunx eslint <path>` · `bunx eslint <path> --fix` · `bunx prettier --write <path>`.
  - Find changed files with `git diff --name-only` / `git diff --cached --name-only` and target only those.
  - The repo-wide scripts (`bun run lint` · `format:check` · `format`) are for full-project / CI checks.

## Assets

Brand logos/illustrations use the Mekari CDN (`https://cdn.mekari.design/...`). Local assets go in `public/` (e.g. `public/notification.png`).

## AI Skills (Claude Code)

Pixel MCP + skills come from the `pixel@pixel-hub` Claude Code plugin, pre-enabled via `.claude/settings.json`. Open `claude` in this project and accept the one-time prompt — nothing to install, nothing to copy.

- **pixel** — validates Pixel 3 component props, design tokens, and code structure. Also loadable standalone for quick component questions.
- **implement-to-pixel** — translates a PRD (Confluence URL or pasted text) or Figma design into Vue/Nuxt code using Pixel 3. Runs an imagination phase (wireframes + plan) for PRDs before generating code.
- **mekari-taste** — imagination sub-skill: reads a PRD, draws wireframes, drafts a plan.
- **pixel-debug** — diagnoses rendered Pixel UI that looks wrong before changing code.

Updates install themselves: `.claude/settings.json` turns on auto-update for the `pixel-hub` marketplace, so Claude Code pulls a new plugin version in the background and asks you to run `/reload-plugins`. To update right away: `claude plugin update pixel@pixel-hub`, then restart. Check with `/plugins` (plugin enabled), `/mcp` (server `pixel` connected), `/pixel` (skill loads).
