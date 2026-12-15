# Breaking changes and fixes

The numbers match the "What breaks" table in `SKILL.md`.

## 1. Two `css()` classes for the same property

When one element gets two classes that set the same property, the order in `:class` does not pick the winner. The
order of the generated stylesheet does, and that order changed in v2. A base class plus a state class is the usual
shape, so selected, active and disabled states are what break.

```vue
<!-- Before: both classes set `bg` and `color`; the active one wins only if the stylesheet puts it last -->
<template>
  <button :class="[optionClass, isActive ? optionActiveClass : '']">
    Option
  </button>
</template>

<script setup lang="ts">
const optionClass = css({ bg: 'transparent', color: 'text.default' })
const optionActiveClass = css({ bg: 'background.brand', color: 'text.link' })
</script>
```

Merge the style **objects** in one `css()` call. Later objects win and falsy arguments are ignored, so the element
gets one class per property:

```vue
<!-- After -->
<template>
  <button :class="css(optionStyles, isActive && optionActiveStyles)">
    Option
  </button>
</template>

<script setup lang="ts">
const optionStyles = { bg: 'transparent', color: 'text.default' }
const optionActiveStyles = { bg: 'background.brand', color: 'text.link' }
</script>
```

- Wrap a non-boolean condition in `!!` (`!!error && errorStyles`): the `css()` types take `false`, `null` and
  `undefined`, not an empty string.
- Keep the style objects as **literals in the same file**, so the extractor can see them.
- Count shorthand and longhand as the same property: `bg`/`background`, `p`/`px`/`pl`, `border`/`borderColor`,
  `rounded`/`borderRadius`, `w`/`width`, and `flex` against `flexGrow`/`flexShrink`/`flexBasis`. Overlaps that a
  quick scan misses: a `flexShrink: 0` class joined with a `flex: 1` class, and `textAlign` set by two classes on
  one cell.
- The same applies to a `cva` / `sva` class joined with a `css()` class: add the style to the recipe as a variant.

## 2. Style props passed through render functions

v2 reads style props from templates and JSX, **not from `h()`**. The class still renders (`mp-h_128px`) but has no
CSS unless the same value is used somewhere else.

```ts
// Before: `height` gets no CSS and the skeleton collapses
h(MpSkeleton, { width: '100%', height: '128px', rounded: 'xl' })
```

Move the markup into a template, usually a small SFC:

```vue
<template>
  <div :class="wideOnly ? wideOnlyClass : undefined" aria-hidden="true">
    <MpSkeleton width="100%" height="128px" rounded="xl" />
  </div>
</template>
```

Only when a render function is unavoidable (a chart tooltip callback, say), keep `h()` and pass the styles through a
literal `css()` call:

```ts
h(MpSkeleton, { class: css({ width: '100%', height: '128px', rounded: 'xl' }) })
```

## 3. Type annotations on slot props

v2 cannot parse a type annotation on a slot prop in a template. It reports `js_parse_error` and **styles anywhere in
that file can lose their CSS**. Which ones is unpredictable: the slot, the rest of the template, or `<script setup>`.

```vue
<!-- Before -->
<template #default="suggestion: ChannelSuggestion">…</template>
<template #item="{ item }: { item: Item }">…</template>

<!-- After -->
<template #default="suggestion">…</template>
<template #item="{ item }">…</template>
```

Fine as they are: typed handler arguments (`@click="(e: MouseEvent) => open(e)"`), `as` casts, and renaming while
destructuring (`#cell="{ row: r }"`).

## 4. Imports from `@mekari/pixel3-styled-system`

Imports from `@mekari/pixel3` are unchanged. Only if the app imports the styled-system package directly:

| v1                                                                             | v2                                                                 |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `Token`, `ColorToken`, `ColorPalette`, … from `/tokens`                        | from `/types`                                                      |
| `createStyleContext` from `/jsx`                                               | `createRecipeContext` or `createSlotRecipeContext`                 |
| `getFlexStyle`, `getStackStyle`, … from `/patterns`                            | `flexRaw`, `stackRaw`, …                                           |
| type `RecipeConfig` / `SlotRecipeConfig`                                       | `RecipeDefinition` / `SlotRecipeDefinition` from `@pandacss/types` |
| types `PixelVariantProps`, `CssProperties`, `RecipeVariantFn`, `TokenCategory` | removed                                                            |

`cva` and `sva` are now exported from `@mekari/pixel3` next to `css` and `cx`; prefer that over
`@mekari/pixel3-styled-system/css`, which keeps working. Run the type check afterwards: these surface there, not at
runtime.

## 5. Style functions imported from anywhere else

v2 extracts `css`, `cx`, `cva` and `sva` only when they are imported from `@mekari/pixel3` or
`@mekari/pixel3-styled-system`. v1 matched more loosely. With a local re-export, the class still renders but gets no
CSS:

```ts
// utils/styles.ts
export { css } from '@mekari/pixel3'

// Component.vue: extracted on v1, not on v2
import { css } from '~/utils/styles'
```

Import straight from `@mekari/pixel3`. `cva` from `class-variance-authority` is a different library that Pixel never
extracted; leave it alone.

**Nuxt.** `@mekari/pixel3-nuxt` 2.x auto-imports `css`, `cx`, `cva`, `sva` and `token`, and the PostCSS plugin
extracts them without an import statement. An app that already auto-imports its own `cva` or `sva` (a composable or
another module) now gets a duplicate auto-import name; explicit imports keep working.

## Visual changes: report, do not patch

Not bugs. Props now do what they say, so layouts that relied on them being ignored will move.

- **`MpFlex` shorthands** always apply: `direction`, `align`, `justify`, `wrap`, `basis`, `grow` and `shrink`, which
  set `flexDirection`, `alignItems`, `justifyContent`, `flexWrap`, `flexBasis`, `flexGrow` and `flexShrink`. In v1 a
  value only worked if the same value appeared somewhere else in the app. Style props on the kebab-case `<mp-flex>`
  tag apply too, and so do **responsive values**: a column `MpFlex` with a row value at `sm` now really becomes a
  row from that breakpoint. Values must be literals or a ternary between literals; a bound value (`:justify="x"`)
  gets no CSS in either version, so use `:style` for it.
- **`MpText` `size="h1" | "h2" | "h3"` with `weight`**: `weight` now wins. v1 kept the heading's semibold.
- **Recipe variants that set the same property**: v1 picked the winner by file scan order, so it varied per app. v2
  picks one winner everywhere. Seen with `MpInput size="sm" variant="unstyled"`, and with an unstyled `MpButton`
  inside `MpTextlink`.
- **`token()`**: negative spacing tokens (`spacing.-4`, …) return the negative value, and tokens that returned
  `undefined` in v1 now resolve.

## Dev server and build output

The first request may print a summary with the file and line of each warning, up to five per code:

```txt
Style extraction reported 9 warnings: {"nested_property":7,"js_parse_error":2}
  js_parse_error <file>:<line>:<column> Expected `,` or `)` but found `:`. …
```

| Output                                            | Meaning                                                                                    |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `js_parse_error`                                  | **Fix it.** Part of the file was not parsed. Usually a slot annotation (pattern 3)         |
| `nested_property`                                 | A value that is not CSS, e.g. motion-v `<Motion :transition="{ duration }">`. List; no fix |
| esbuild `Expected ";" but found "}"` during build | Harmless: a generated `@layer` statement without its semicolon. Browsers accept it         |

## Troubleshooting

| Symptom                                                            | Fix                                                                                     |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `ERR_REQUIRE_ESM` inside `@mekari/pixel3-postcss`                  | Node is older than 22.12                                                                |
| `@mekari/pixel3@^2` fails with `E404`                              | v2 is still pre-release; install from `@next` until `latest` is `2.x`                   |
| `nuxt.config.ts` type check fails on `process`                     | Add `@types/node` as a dev dependency                                                   |
| Some component variants have no styles                             | Two `@mekari/pixel3-styled-system` versions installed; dedupe                           |
| A selected, active or disabled state lost its style                | Pattern 1                                                                               |
| A style written in `h()` is missing                                | Pattern 2                                                                               |
| `js_parse_error` for a file                                        | Pattern 3                                                                               |
| `css()` styles missing in files that import it from a local module | Pattern 5                                                                               |
| `vue-tsc` reports many errors                                      | Compare the count with v1 on the same commit; pre-existing errors are not the migration |
