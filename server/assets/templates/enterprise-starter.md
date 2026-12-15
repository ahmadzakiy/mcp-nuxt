# CLAUDE.md — Pixel Enterprise Starter

> **Maintainers:** edit only `CLAUDE.md`. Run `bun gen-agent-rules` to sync `.windsurfrules` and `.cursor/rules/pixel-conventions.mdc`.

Vue 3 starter using the **Mekari Pixel** enterprise layout. Use this file as the source of truth for conventions in this kit.

## Stack

- **Vue 3** (Composition API + `<script setup>`) + **TypeScript**
- **@mekari/pixel3** — UI components, design tokens, PostCSS (Pixel-only, **no Tailwind**)
- **vue-router** (explicit routes), **Pinia** (state), **vue-i18n** (i18n, composition mode)
- **Vite** (dev/build) · **oxc** (`oxlint` type-aware + `oxfmt`) · **Bun** (package manager/runner)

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
- PascalCase component files/names, general→specific: `SearchInputClear.vue` not `ClearSearchInput.vue`.
- ONLY comments that explain **why**, not what.

## Pixel (`Mp*`) — BLOCKING

NEVER guess `Mp*` component props, events, slots, or `MpIcon` `name` values. Verify against the Pixel docs / component source before using. Icon names are typed as `IconName` (import from `@mekari/pixel3`) — cast dynamic strings: `:name="value as IconName"`. No Tailwind classes; style with Pixel's `css()` / design tokens.

## Project structure

```
src/
├── main.ts                 # createApp → PixelPlugin → registerPlugins → theme → mount
├── App.vue                 # <RouterView/>
├── plugins/                # router.ts, pinia.ts, i18n.ts + index.ts (registerPlugins)
├── layouts/                # top-level layouts: default.vue (app shell) · blank.vue (no chrome)
├── pages/                  # route pages (content only) + feature sub-modules (e.g. example/)
├── components/             # UI components, grouped (header, main-nav, page, table, …) with index.ts barrels
├── composables/            # use* logic
├── stores/                 # Pinia stores (*.store.ts)
├── utils/                  # pure helpers, constants, types
├── i18n/                   # createI18n messages (locales/en.json, id.json)
└── styles/main.css         # Pixel CSS layer stack
```

- Routes are declared **explicitly** in `src/plugins/router.ts`. Page filenames mirror their route path (file-based by _convention_, not auto-routing). `[...path].vue` is the catch-all.
- **Top-level layouts** live in `src/layouts/`: `default.vue` (app shell — HeaderBar + MainNav) and `blank.vue` (no chrome — full-height surface, for login/error/full-screen pages). Pick a layout by making it the `component` of a parent route and nesting pages as its `children`. Most routes sit under `default.vue` today; mount a route tree under `blank.vue` when it shouldn't show the app shell.
- **Feature sub-modules**: a feature that grows its own pages/logic lives in a self-contained folder under `pages/` — a `<feature>.routes.ts` at the module root (named `RouteRecordRaw[]`, spread into the central router), route pages in the module's `pages/` subfolder, and anything used **only** by that feature (`components/`, `composables/`, `utils/`, data/types) co-located inside it. Promote to the global `@/components` · `@/composables` · `@/utils` only when shared across features. See `pages/example/` and `src/pages/CLAUDE.md`.
- Theme: Pixel **next** tokens + **enterprise** product theme are applied once in `main.ts` (`setNextTheme` + `setProductTheme("enterprise")`).

## i18n

- Composition mode (`legacy: false`, `globalInjection: true`). Use `$t("key")` in templates or `useI18n()` in script.
- `en` is the default/fallback. When adding a key, add it to **ALL** locales (`src/i18n/locales/{en,id}.json`) and translate.

## Tooling

- `bun run dev | build | preview | typecheck | lint | lint:fix | format | format:check`
- **oxc — scope to changed files while iterating.** Format/lint/fix only what you changed, never the whole project per edit:
  - Format: `bunx oxfmt <path>` · Check: `bunx oxlint --type-aware <path>` · Auto-fix: `bunx oxlint --type-aware --fix <path>`
  - Find changed files with `git diff --name-only` / `git diff --cached --name-only` and target only those.
  - NEVER run `oxfmt` or `oxlint --fix` across the whole repo for per-edit cleanup (avoid `bun run format`, `bun run lint:fix`, `oxfmt .`) — it reformats unrelated files.
  - The repo-wide scripts (`bun run lint` · `format:check` · `format`) are for full-project / CI checks.
- `noUnusedLocals` is intentionally `false` (vendored Pixel layout components use string template refs).

## Assets

Brand logos/illustrations use the Mekari CDN (`https://cdn.mekari.design/...`). Local assets go in `public/` (e.g. `public/enterprise/banner.png`).

## AI Skills (Claude Code)

For implementing screens from PRDs or Figma, install the Pixel AI skills:

```bash
npx @mekari/pixel-hub skills install --skill implement-to-pixel --skill pixel --agent claude-code --yes
```

- **implement-to-pixel** — translates a PRD (Confluence URL or pasted text) or Figma design into Vue/Nuxt code using Pixel 3. Runs an imagination phase (wireframes + plan) for PRDs before generating code.
- **pixel** — validates Pixel 3 component props, design tokens, and code structure. Also loadable standalone for quick component questions.

Skills are written to `.agents/skills/` and symlinked into `.claude/skills/`. Commit `.pixel-hub/skill-lock.json` so teammates can restore with `skills install --yes`.
