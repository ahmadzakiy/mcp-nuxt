# CLAUDE.md — Pixel Jurnal Starter (Nuxt)

> **Maintainers:** edit only `CLAUDE.md`. Run `bun gen-agent-rules` to sync `.windsurfrules` and `.cursor/rules/pixel-conventions.mdc`.

Nuxt 4 starter using the **Mekari Pixel** Jurnal layout (Jurnal-branded navbar with activity log + sidebar). Nuxt port of `kits/jurnal-starter` (Vite). Use this file as the source of truth for conventions in this kit.

## Stack

- **Nuxt 4** (Vue 3, Composition API + `<script setup>`) + **TypeScript**, `app/` source dir
- **@mekari/pixel3** via **`@mekari/pixel3-nuxt`** module — auto-imports `Mp*` + `usePixelTheme`/`css`, wires CSS + PostCSS + PixelPlugin (Pixel-only, **no Tailwind**)
- **@pinia/nuxt** (state) · **@nuxtjs/i18n** (i18n)
- **oxc** (`oxlint` type-aware + `oxfmt`) · **Bun** (package manager/runner)

## Standards — MUST FOLLOW

- ALWAYS Composition API + `<script setup>`. NEVER Options API.
- Keep types alongside code. Prefer `interface` over `type` for object shapes.
- Props: separate `interface` (never inline) + JSDoc `/** ... */` per prop + `withDefaults`. Emits: typed `defineEmits<{}>()`. v-model: `defineModel<T>()`.
- camelCase props/emits in JS; kebab-case in templates. Prop shorthand (`:count`) + slot shorthand (`#default`).
- Named functions for methods; arrow funcs only for callbacks. Named exports (except `.vue` SFCs / pages).
- PascalCase components, general→specific. Comments explain **why**, not what.

## Pixel (`Mp*`) — BLOCKING

NEVER guess `Mp*` props, events, slots, or `MpIcon` `name`. Verify against the Pixel docs / component source before using. Icon names are `IconName` (from `@mekari/pixel3`) — cast dynamic strings `:name="value as IconName"`. Style with Pixel `css()` tokens, not Tailwind.

## Imports & auto-import

- **Auto-imported** (no import needed): all `Mp*` components, `usePixelTheme`/`css` (Pixel module); Nuxt globals (`useRoute`, `navigateTo`, `definePageMeta`, `defineNuxtPlugin`); `$t`/`useI18n` (@nuxtjs/i18n); `defineStore` + `use*Store` (@pinia/nuxt); composables in `app/composables/`.
- **Explicit import** (our convention): local components via the `@/components` barrel. Nuxt's component auto-scan is **disabled** (`components: { dirs: [] }` in `nuxt.config.ts`) so they aren't double-registered. Import what you use, e.g. `import { PixelNavbar } from "@/components"`.

## Project structure

```
nuxt.config.ts             # modules (pixel/pinia/i18n) · alias @→app · ts overrides
i18n/locales/{en,id}.json  # @nuxtjs/i18n messages
public/notification.png
app/
├── app.vue                # <NuxtLayout><NuxtPage/></NuxtLayout>
├── plugins/pixel-theme.client.ts   # setNextTheme(true)
├── layouts/               # default.vue (navbar + sidebar shell) · blank.vue (no chrome)
├── pages/                 # auto-routed (index.vue → /)
├── components/             # flat UI components + index.ts barrel — app-shell pieces live here
├── composables/           # usePixelLayout, useAppThemeSwitcher
├── stores/                # Pinia (app.store.ts) — @pinia/nuxt auto-imports useAppStore
└── utils/                 # menus.ts, types.ts
```

- **Routing**: file-based auto-routing from `app/pages/` (`index.vue` → `/`). Add pages by dropping files in `app/pages/`.
- **Layouts**: `default.vue` (app shell) is implicit; `blank.vue` (no chrome) opt-in via `definePageMeta({ layout: 'blank' })`. Shell renders through `<NuxtLayout>` in `app.vue`.
- **Feature sub-module** (when a feature grows): co-locate pages in `app/pages/<feature>/`, a named layout in `app/layouts/<feature>.vue`, and feature-only components/data explicitly imported. Promote to global `@/components`·`@/composables`·`@/utils` only when shared.
- **Theme**: Pixel **next** tokens applied in `app/plugins/pixel-theme.client.ts` (client-only).
- **Rendering**: SPA (`ssr: false` in `nuxt.config.ts`) — Pixel's directives (`v-tooltip`/`v-mask`) and theme are client-only, and these kits are app shells (like the Vite originals). Flip to `true` only after making every component SSR-safe (guard `window`/`localStorage`).

## i18n

- `@nuxtjs/i18n`, `en` default/fallback, locales in `i18n/locales/{en,id}.json`. Use `$t("key")` in templates / `useI18n()` in script. Add new keys to **ALL** locales.

## Tooling

- `bun run dev | build | generate | preview | typecheck | lint | lint:fix | format | format:check`
- **oxc — scope to changed files while iterating.** Format/lint/fix only what you changed, never the whole project per edit:
  - Format: `bunx oxfmt <path>` · Check: `bunx oxlint --type-aware <path>` · Auto-fix: `bunx oxlint --type-aware --fix <path>`
  - Find changed files with `git diff --name-only` / `git diff --cached --name-only` and target only those.
  - NEVER run `oxfmt` or `oxlint --fix` across the whole repo for per-edit cleanup (avoid `bun run format`, `bun run lint:fix`, `oxfmt .`) — it reformats unrelated files.
  - The repo-wide scripts (`bun run lint` · `format:check` · `format`) are for full-project / CI checks.
- `postinstall` runs `nuxt prepare` (generates `.nuxt` types needed by typecheck/lint).
- TS strictness relaxed in `nuxt.config.ts` `typescript.tsConfig` to match the Vite kit (vendored Pixel components).

## Assets

Brand logos/illustrations use the Mekari CDN (`https://cdn.mekari.design/...`). Local assets go in `public/` (e.g. `public/notification.png`).

## AI Skills (Claude Code)

For implementing screens from PRDs or Figma, install the Pixel AI skills:

```bash
npx @mekari/pixel-hub skills install --skill implement-to-pixel --skill pixel --agent claude-code --yes
```

- **implement-to-pixel** — translates a PRD (Confluence URL or pasted text) or Figma design into Vue/Nuxt code using Pixel 3. Runs an imagination phase (wireframes + plan) for PRDs before generating code.
- **pixel** — validates Pixel 3 component props, design tokens, and code structure. Also loadable standalone for quick component questions.

Skills are written to `.agents/skills/` and symlinked into `.claude/skills/`. Commit `.pixel-hub/skill-lock.json` so teammates can restore with `skills install --yes`.
