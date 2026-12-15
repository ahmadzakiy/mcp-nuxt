# CLAUDE.md — Pixel General Starter

> **Maintainers:** edit only `CLAUDE.md`. Run `bun gen-agent-rules` to sync `.windsurfrules` and `.cursor/rules/pixel-conventions.mdc`.

Vue 3 starter using the **Mekari Pixel** general layout (navbar + collapsible sidebar). Use this file as the source of truth for conventions in this kit.

## Stack

- **Vue 3** (Composition API + `<script setup>`) + **TypeScript**
- **@mekari/pixel3** — UI components, design tokens, PostCSS (Pixel-only, **no Tailwind**)
- **vue-router** (explicit routes), **Pinia** (state), **vue-i18n** (i18n, composition mode)
- **Vite** (dev/build) · **ESLint** + **Prettier** · **Bun** (package manager/runner)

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

NEVER guess `Mp*` component props, events, slots, or `MpIcon` `name` values. Verify against the Pixel docs / component source before using. Icon names are typed as `IconName` (import from `@mekari/pixel3`) — cast dynamic strings: `:name="value as IconName"`. No Tailwind classes; style with Pixel's `css()` / design tokens.

## Project structure

```
src/
├── main.ts                 # createApp → PixelPlugin → registerPlugins → theme → mount
├── App.vue                 # <RouterView/>
├── plugins/                # router.ts, pinia.ts, i18n.ts + index.ts (registerPlugins)
├── layouts/                # default.vue (navbar + sidebar shell) · blank.vue (no chrome)
├── pages/                  # route pages (content only) + feature sub-modules
│   └── examples/           # Example feature module
│       ├── index.vue       # /examples — data list with filter, search, pagination, and delete
│       ├── detail.vue      # /examples/detail?id=N — record description list view
│       └── form.vue        # /examples/form — create record form with validation
├── components/             # UI components (flat) + index.ts barrel — app-shell pieces live here
├── composables/            # use* logic (usePixelLayout, useAppThemeSwitcher)
├── stores/                 # Pinia stores (*.store.ts)
├── utils/                  # pure helpers, constants, types (menus.ts, types.ts)
├── i18n/                   # createI18n messages (locales/en.json, id.json)
└── styles/main.css         # Pixel CSS layer stack
```

- Routes are declared **explicitly** in `src/plugins/router.ts`; pages nest under a layout route. Page filenames mirror their route path (file-based by _convention_, not auto-routing).
- **Top-level layouts** in `src/layouts/`: `default.vue` (app shell) and `blank.vue` (no chrome — login/error/full-screen). Pick one by making it a parent route's `component` and nesting pages as `children`.
- **Page guidelines** — match what the screen does to the right pattern:
  - Page listing many records → `src/pages/examples/index.vue`
  - Page for creating/editing a record → `src/pages/examples/form.vue`
  - Page showing one record with many fields → `src/pages/examples/detail.vue`
- **Feature sub-modules**: a feature that grows its own pages/logic lives in a self-contained folder under `pages/` with its own `<feature>.routes.ts` (spread into the router), optional `layouts/`, and feature-only `components/`·`composables/`·`utils/`. Promote to the global folders only when shared. See `src/pages/CLAUDE.md`.
- Theme: Pixel **next** tokens applied once in `main.ts` (`setNextTheme(true)`).

## i18n

- Composition mode (`legacy: false`, `globalInjection: true`). Use `$t("key")` in templates or `useI18n()` in script.
- `en` is the default/fallback. When adding a key, add it to **ALL** locales (`src/i18n/locales/{en,id}.json`) and translate.

## Tooling

- `bun run dev | build | preview | typecheck | lint | lint:fix | format | format:check`
- **Lint/format — scope to changed files while iterating.** Only lint/format what you changed, never the whole project per edit:
  - Lint: `bunx eslint <path>` · Auto-fix: `bunx eslint --fix <path>`
  - Format: `bunx prettier --write <path>` · Check: `bunx prettier --check <path>`
  - Find changed files with `git diff --name-only` / `git diff --cached --name-only` and target only those.
  - NEVER run lint or format across the whole repo for per-edit cleanup — it touches unrelated files.
  - The repo-wide scripts (`bun run lint` · `bun run lint:fix` · `bun run format` · `bun run format:check`) are for full-project / CI checks.
- `noUnusedLocals` is intentionally `false` (vendored Pixel layout components use string template refs).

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
