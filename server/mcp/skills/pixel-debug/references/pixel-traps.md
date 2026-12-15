# Pixel traps

Things that mislead a careful reader. Each one was hit for real in a Mekari product repo, and each
costs an hour if you do not know it. Everything else about diagnosing Pixel — reading slot tables, checking
props — you can get from `get-component`, so this file only carries what MCP will not tell you.

## A zero-size element is not free

Flex and grid gaps apply between items regardless of size, so an empty wrapper that is still a
flex item silently occupies one full gap. Two measured cases:

- Checkbox with its label text moved out to a sibling `<span>`: root measured **28px = 16px
  control + 12px gap + 0px label**.
- A deliberately label-less `<MpToggle />` in a right-aligned table cell: root measures **42px for
  a 30px control**, so the switch lands 28px from the cell edge while every other column ends at
  16px.

Judging by bounding box alone clears both. Check the parent's `column-gap`, not the element's box.

Vue's empty-slot placeholder `<!---->` inside a rendered `mp-*__label` is what points you here.

## The report will say "padding" when it is gap

Pixel spaces these components with flex `gap` (`.mp-checkbox__root` uses `--mp-spacing-3` = 12px),
and DevTools draws gap with the same hatched overlay it uses for padding. A designer reading that
overlay reports "padding 12" in perfectly good faith.

Do not hunt for a padding declaration — there is none. Say this in the answer, because the wording
mismatch is what made the bug hard to describe.

## `:class` on a Pixel component often does nothing

Many Pixel components declare `inheritAttrs: false` and merge attributes onto an inner element —
usually the hidden `<input>` — not the visible root. Currently: toggle, checkbox, radio, input,
select, autocomplete, modal, popover, tooltip, scrollbar, skeleton. Re-check before relying on it:

```bash
# works with npm, yarn, bun (hoisted) and pnpm (.pnpm store)
find node_modules -path "*@mekari/pixel3-*/dist/*.mjs" -exec grep -l "inheritAttrs" {} + \
  | sed 's|.*@mekari/||;s|/dist.*||' | sort -u
```

So this looks right and changes nothing:

```vue
<MpToggle :class="css({ gap: '0' })" />
<!-- lands on the hidden input -->
```

Reach the root from the parent instead:

```vue
<MpFlex
  justifyContent="flex-end"
  :class="css({ '& .mp-toggle__root': { gap: '0' } })"
>
  <MpToggle :id="`toggle-${topic.id}`" v-model:is-checked="topic.tracked" />
</MpFlex>
```

No `!important` needed — `css()` output lands in the `pixel_utilities` layer, declared last in
`@layer pixel_reset, pixel_base, pixel_tokens, pixel_recipes, pixel_utilities`.

The same behaviour has an upside: `aria-label` does reach the input, which is where an accessible
name belongs. Attrs go to the _control_; styling the _frame_ has to come from outside.

Two implications. If someone says "I already tried that and it didn't work", check this before
doubting them. And an ineffective `:class` left on a component is itself a clue — someone hit a
real layout bug and patched at the wrong level.

## Pixel's own atomic classes are not overrides

Pixel emits variant-prefixed classes that do **not** start with `mp-`:

```
hover:mp-bg_background.success.hovered
disabled:nextTheme:hasIcon:[&:not([data-has-label=true])]:mp-bg_transparent
```

One `MpButton` can carry twenty. Filtering on "does not start with `mp-`" flagged 115 false
positives on one real page. Match on **contains** `mp-`. Also benign: `group` (pairs with
`groupHover:`), and inline styles containing `--mp-` (Pixel writing its own token vars).

## A flat page is often a missing shell, not a taste violation

The `general-layout-mekari-screen-*` blocks wrap page content in a stage shell — `background.stage`,
a top and left border, a top-left radius, and page padding. Some projects extract that shell into a
shared class (e.g. a `contentAreaClass` in a layout composable). A page that renders content outside
it sits directly on the app-shell surface and reads as one flat tone.

Check the layout wrapper before pointing anyone at visual principles — it is one missing class, and
citing five principles when the fix is a single import makes the principles look like bureaucracy.

Generalize the instinct: before blaming a pattern violation, grep for an existing correct page of
the same type and diff against it. A working precedent explains more than a principle.

## `v-model` on a single checkbox does not work

`model-value` on `MpCheckbox` is an **array**, for checkbox _groups_ where each member carries a
`value`. A single boolean checkbox uses `:is-checked` with `@change`:

```vue
<MpCheckbox
  id="cca-subaccount"
  :is-checked="isSubAccount"
  @change="(val: boolean) => (isSubAccount = val)"
>
  Make this a sub-account
</MpCheckbox>
```

Reaching for `v-model` is the obvious reflex and produces a checkbox that never updates. The
broader lesson: Vue's usual conventions do not always survive contact with a component's prop
table. Read the table.

## On Pixel 3 v2, a class can render with no CSS behind it

Check `@mekari/pixel3` in `package.json` first. On `2.x`, a style that "had no effect" often has a class on the
element (`mp-h_128px`, say) and no rule for it, because the extractor never saw the style. The element looks right
in the source and wrong in the browser, which is why it reads like a Pixel bug. Four causes, in order of how often
they show up:

- **Two `css()` classes setting the same property on one element.** `:class="[base, isActive ? active : '']"`:
  stylesheet order picks the winner, not class order, so the state style loses. Fix:
  `css(baseStyles, isActive && activeStyles)`.
- **Style props passed through `h()`.** Move the markup into a template.
- **A type annotation on a slot prop** (`#item="{ item }: { item: Item }"`). The whole file may lose styles, and the
  dev server prints `js_parse_error` with the file and line. Remove the annotation.
- **`css` imported from a local re-export** instead of `@mekari/pixel3`. v2 only reads Pixel import paths.

In DevTools, select the element, find the class in the Styles pane, and see whether any rule matches. No rule means
extraction, not cascade. For a whole app rather than one element, use `migrate-to-pixel-v2`.

The opposite surprise is not a bug: on v2, `MpFlex` shorthands (`justify`, `align`, `direction`, …) and style props
on `<mp-flex>` always apply. A layout that "moved after the upgrade" may be the prop finally doing what it says.
