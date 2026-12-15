---
name: migrate-to-pixel-v2
description: 'Migrate a Vue/Nuxt app from Pixel 3 v1 to Pixel 3 v2 (the Panda CSS v2 style engine, @mekari/pixel3 2.x) or audit one that already upgraded. Use when upgrading @mekari/pixel3, @mekari/pixel3-postcss or @mekari/pixel3-nuxt to 2.x, when styles go missing after the upgrade (a selected or disabled state that lost its style, a collapsed skeleton, js_parse_error or nested_property warnings, MpFlex layouts that shifted), or when asked for a Pixel v2 migration plan, audit or prompt. Not for design token 2.1 vs 2.4, which is unrelated.'
license: Proprietary
compatibility: Requires a Vue 3/Nuxt app on @mekari/pixel3 1.x or 2.x. Pixel 3 v2 needs Node.js 22.12 or newer.
metadata:
  author: design@mekari.com
  version: '2026.11.20'
  source: https://ai.mekari.design/skills?skill=migrate-to-pixel-v2
---

# Migrate to Pixel 3 v2

Pixel 3 v2 moves style extraction to Panda CSS v2, whose parser is written in Rust, so the dev server starts several
times faster. Component names and props, `css`, `cx`, `token`, `Pixel`, the PostCSS options and the `mekariPixel`
Nuxt options do not change, and most apps upgrade with no code change. What breaks is a short list of patterns. Find
them with an audit, not by editing on a hunch.

**"v2" here is the style engine, not design token 2.4.** Token mode (`setNextTheme`, `background.surface`) belongs
to the `pixel` skill. Upgrading one never requires touching the other.

## 1. Read the release state

Do not assume which version is current. Ask the registry:

```bash
npm view @mekari/pixel3 dist-tags
```

While `latest` is `1.x`, v2 exists only on the `next` tag and `@mekari/pixel3@^2` fails with `E404`: install from
`@next`. Once `latest` is `2.x`, use `^2`.

| Package                        | v2  | Notes                                            |
| ------------------------------ | --- | ------------------------------------------------ |
| `@mekari/pixel3`               | 2.x | These three always share one version             |
| `@mekari/pixel3-postcss`       | 2.x |                                                  |
| `@mekari/pixel3-nuxt` (Nuxt)   | 2.x |                                                  |
| `@mekari/pixel3-styled-system` | 1.x | Transitive through `@mekari/pixel3`; exactly one |
| `@mekari/pixel3-theme`         | 1.x | Transitive                                       |

If the app is already on 2.x, skip to step 3.

## 2. Upgrade

1. **Node 22.12+** for `dev` and `build`. Check `node -v`, `engines.node`, `.nvmrc` / `.node-version`, the
   Dockerfile `FROM` and CI images. `>=22.0.0` and `node:22` admit 22.0–22.11, which fail with `ERR_REQUIRE_ESM`
   inside `@mekari/pixel3-postcss`.
2. **Upgrade the Pixel packages together**, with the project's own package manager. Nothing new to install:
   `@mekari/pixel3-postcss` brings Panda.

   Pick the command by what step 1 showed:

   ```bash
   # v2 is pre-release (latest is 1.x)
   npm install @mekari/pixel3@next @mekari/pixel3-postcss@next                            # Vue + Vite
   npm install @mekari/pixel3@next @mekari/pixel3-postcss@next @mekari/pixel3-nuxt@next   # Nuxt

   # v2 is stable (latest is 2.x)
   npm install @mekari/pixel3@^2 @mekari/pixel3-postcss@^2                                # Vue + Vite
   npm install @mekari/pixel3@^2 @mekari/pixel3-postcss@^2 @mekari/pixel3-nuxt@^2         # Nuxt
   ```

   With pnpm, bun or yarn, use `pnpm add`, `bun add` or `yarn add` with the same package specs.

3. **Exactly one `@mekari/pixel3-styled-system`** (`npm ls`, `pnpm why`, `yarn why`). v2 CSS needs the v2 runtime;
   a mix leaves some variants unstyled. Remove any hand patch of `@mekari/pixel3-postcss` left from v1.
4. **`@types/node` as a direct dev dependency.** Panda v1 pulled it in; without it `nuxt.config.ts` fails type
   checking on `process`.
5. Restart the dev server. Config files stay as they are, including the entry CSS
   `@layer pixel_reset, pixel_base, pixel_tokens, pixel_recipes, pixel_utilities;`.

## 3. Audit, then fix, then verify

1. **Audit, read-only.** Work through the audit in [references/prompts.md](references/prompts.md). Show the
   findings and **ask which to fix** before touching code.
2. **Fix the chosen findings**, breaking before visual. Patterns and before/after code are in
   [references/breaking-changes.md](references/breaking-changes.md).
3. **Verify** with the verify prompt. Say plainly what you ran and what you could not.

## 4. Add the rules to the app's agent instructions

New code is what reintroduces the patterns below, so the app's own agent instructions should carry the rules. Not
every tool loads the `pixel` skill; most read `AGENTS.md` or `CLAUDE.md`.

1. Find the file the repo already uses: `AGENTS.md`, `CLAUDE.md`, or both. If there is neither, propose creating
   `AGENTS.md`.
2. Show the section from [references/agents-md.md](references/agents-md.md) and **ask before writing it**: it is the
   project's configuration, not app code.
3. Write it between its markers. If the markers are already there, replace what is between them instead of adding a
   second copy.

## What breaks

| #   | Pattern                                                                                        | Symptom                                          |
| --- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 1   | Two `css()` / `cva()` classes setting one property on one element                              | Selected / active / disabled state loses styles  |
| 2   | Style props inside `h()` / `createVNode()`                                                     | Class renders, no CSS: the skeleton collapses    |
| 3   | Type annotation on a slot prop in a template                                                   | `js_parse_error`; styles anywhere in the file go |
| 4   | Imports from `@mekari/pixel3-styled-system/*` (`/tokens`, `createStyleContext`, `getXxxStyle`) | Type errors, missing exports                     |
| 5   | `css` / `cx` / `cva` / `sva` imported from a local re-export                                   | Not extracted: v2 only reads Pixel import paths  |

Pattern 1 is by far the most common. It shows up as selected options, table column overrides (`whiteSpace`, `px`)
and disabled cursors that lose their styles.

Some layouts also change **without a bug**: `MpFlex` shorthands (`direction`, `align`, `justify`, `wrap`, `basis`,
`grow`, `shrink`), responsive values and style props on `<mp-flex>` now always apply, `MpText` heading `weight`
applies, and conflicting recipe variants resolve the same way in every app. These are the props doing what they
say.

## Rules

- **Audit before edit.** `grep` finds candidates, not bugs. Open every hit, confirm it, report `file:line`, and list
  dropped hits with the reason. A class array only matters if both classes set the same property.
- **Do not restore the old look.** Report visual changes for a person to sign off; no overrides to undo them.
- **Fix at the source.** Move `h()` markup into a template, merge competing styles into one `css()` call, delete
  the slot annotation. No `!important`, no wrapper element.
- **Leave configuration alone.** `postcss.config.cjs` and `mekariPixel` options are unchanged in v2.
- **Audit again after every merge from the main branch.** New code keeps reintroducing pattern 1.
- **No commits or pushes** unless the user asks.

## Related

- **`pixel`**: building Pixel UI and design tokens. Its styling rules already avoid every pattern above.
- **`pixel-debug`**: one component that renders wrong, after the app is on v2.
