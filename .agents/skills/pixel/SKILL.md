---
name: pixel
description: Build Mekari Pixel 3 UI in Vue 3/Nuxt from Figma or text. Use when implementing components, validating props, applying design tokens, or checking token mode (2.1 vs 2.4).
license: Proprietary
compatibility: Requires a Vue 3/Nuxt project with @mekari/pixel3 installed.
metadata:
  author: design@mekari.com
  version: '2026.11.20'
  source: https://ai.mekari.design/skills?skill=pixel
---

# Pixel Design System

Build Pixel 3 UI with a low-noise workflow: verify setup, map the UI, validate props, apply token-safe styling, and ship runnable Vue/Nuxt code.

## Golden Rules

1. Import components from `@mekari/pixel3`
2. Use Pixel primitives, for example `Pixel.div` and `Pixel.main`, before raw HTML equivalents
3. Use CSS props for `MpFlex`, `MpScrollbar`, `MpSkeleton`, and `Pixel.*`
4. Use CSS function `css()` only when CSS props are unavailable and you need to apply custom styling to a `Mp*` component
5. Use `get-block` first for any reusable UI section (data table, page header, confirmation modal, etc). If a block matches, it is the composition blueprint — do not rebuild the section from loose components
6. Use `get-component` to verify a component's props, slot, emit, and usage example before guessing - do this for every `Mp*` component
7. Use `get-icon-name` to verify icon names for `MpIcon` — do not invent icon names
8. Use design tokens 2.4 by default — only use 2.1 if the Figma file is in 2.1 mode and the user confirms to keep it
9. Use design tokens with semantic names ex: `background.surface`, `text.default`, `pxl-space-md`, over raw color, spacing, or typography values
10. Use `MpFormControl` to wrap validated fields, for example `MpInput`, `MpSelect`, and `MpTextarea`
11. Follow the Pixel styling rules below. Breaking one does not raise an error: the style simply gets no CSS

## Pixel Styling Rules (required on Pixel 3 v2)

Pixel generates CSS at build time by reading your source, so a style gets CSS only if it can be read statically. On
Pixel 3 v2 breaking a rule below drops the style with no error. The rules also hold on v1, so follow them whatever the
version.

**1. Style props only on `MpFlex`, `MpSkeleton`, `MpScrollbar` and `Pixel.*`, in camelCase.** `<MpFlex alignItems="center">`
works. `<MpFlex align-items="center">`, `<MpText mt="2">` and `<MpPopoverContent w="200px">` render as plain HTML
attributes and do nothing. On any other `Mp*` component use `:class="css({ ... })"`; it overrides the component's own
recipe. Write `<MpFlex>`, not `<mp-flex>`.

**2. One class per property on an element.** When two `css()`, `cva` or `sva` classes on one element set the same
property, stylesheet order picks the winner, not class order. This covers arrays, object syntax
(`{ [activeClass]: isActive }`) and template strings. Merge the style objects in one call instead:

```vue
<template>
  <!-- Wrong: the active style wins only by luck -->
  <button :class="[optionClass, isActive ? optionActiveClass : '']">
    Option
  </button>

  <!-- Right: later objects win, falsy ones are ignored -->
  <button :class="css(optionStyles, isActive && optionActiveStyles)">
    Option
  </button>
</template>
```

- Keep the style objects as literals in the file that calls `css()`. If the styles live in another module, export a
  merged class from there.
- Wrap a non-boolean condition in `!!` (`!!error && errorStyles`): `css()` rejects an empty string.
- Shorthand and longhand are the same property: `bg`/`background`, `p`/`px`/`pl`, `border`/`borderColor`,
  `rounded`/`borderRadius`, `w`/`width`, `flex`/`flexGrow`/`flexShrink`/`flexBasis`. Classes that set different
  properties may be joined.

**3. Static values only.** `css({ width: props.width })`, ``css({ borderColor: `border.${tone}` })`` and a bound
style prop (`:justify="align"`) get no CSS. A ternary between literals is fine (`px: isCompact ? 3 : 4`). Put runtime
values in `:style` or a CSS variable.

**4. Templates, not render functions.** Style props passed through `h()` / `createVNode()` get no CSS. Write the
markup in a template or a small SFC; if a render function is unavoidable, pass `class: css({ ... })`.

**5. No type annotations on slot props in templates.** `#item="{ item }: { item: Item }"` makes the whole file fail to
parse (`js_parse_error` in the dev server), and any style in it can lose its CSS. Write `#item="{ item }"` and type
the data in `<script setup>`. Typed handler arguments, `as` casts and `#cell="{ row: r }"` are fine.

**6. Import `css`, `cx`, `cva` and `sva` from `@mekari/pixel3`**, not from `@mekari/pixel3-styled-system` or a local
re-export, which Pixel 3 v2 does not read. In Nuxt they are auto-imported.

Before finishing, these must print nothing (use the app's source folder, `src` or `app`), and the dev server must not
report `js_parse_error`:

```bash
grep -rnE "\b(h|createVNode)\(\s*(MpFlex|MpSkeleton|MpScrollbar|Pixel\.[a-zA-Z]+)\b" src
grep -rnE '(#[A-Za-z0-9_-]+|v-slot(:[A-Za-z0-9_-]+)?)="([A-Za-z0-9_$]+|\{[^}]*\}|\[[^]]*\])[[:space:]]*:' --include='*.vue' src
```

Upgrading an app from v1 to v2 is a separate job: use the `migrate-to-pixel-v2` skill.

## When loaded by `implement-to-pixel`

- Skip step 2 — plan already provided
- Before coding: verify `Pixel constraints` is present and filled. If blank, stop and ask — do not infer.
- Treat `Pixel constraints` as source of truth — do not re-derive from memory
- Start from step 3

## Workflow

### 1. Verify Setup

Read `references/setup.md` if package setup or token mode is unclear.

### 2. Analyze the Request

Produce a short component plan before coding:

- Figma: extract node ID, call `get_design_context` and `get_screenshot`.
- Text: break UI into sections, states, and interactions.

Read `references/validation.md` before generate code.

### 3. Create the UI

Read `references/components.md` for creating components and blocks.

### 4. Apply Styling

Read `references/styling.md` when deciding between CSS Props and `css()`.

### 5. Produce Final Code

Read `references/structure.md` before writing the final code.

## Installation & Updates

This skill is managed by the `pixel-hub` CLI. To install or update:

```bash
# Install (from your project root)
npx @mekari/pixel-hub skills install --skill pixel --agent claude-code --yes

# Update to latest
npx @mekari/pixel-hub skills update --skill pixel --yes
```

The CLI writes files to `.agents/skills/pixel/` and symlinks `.claude/skills/pixel/` for Claude Code.
Lock file: `.pixel-hub/skill-lock.json` — commit this so teammates can restore with `skills install --yes`.
