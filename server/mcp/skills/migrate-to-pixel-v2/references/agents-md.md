# Agent instructions section

Copy the block below into the app's `AGENTS.md` or `CLAUDE.md`, markers included. The markers let a later run find
and replace it instead of adding a second copy. Keep it short: it is the floor for repos that do not install the
`pixel` skill, and the skill holds the full rules, examples and self-checks.

```md
<!-- pixel-v2-rules:start -->

## Pixel 3 v2 styling rules

Full rules, examples and self-checks: the `pixel` skill. If it is not installed, follow at least these. Breaking one
does not raise an error; the style simply gets no CSS.

- One class per property on an element: `css(base, cond && active)`, never `:class="[base, cond ? active : '']"`.
- Style props only on `MpFlex`, `MpSkeleton`, `MpScrollbar`, `Pixel.*`, in camelCase. Elsewhere use `:class="css({ ... })"`.
- Static values only in style props and `css()`: no props, no `` `border.${tone}` ``. Runtime values go in `:style`.
- No style props inside `h()` / `createVNode()`: write a template.
- No type annotations on slot props in templates (`#item="{ item }: { item: Item }"`).
- Import `css`, `cx`, `cva`, `sva` from `@mekari/pixel3` only.

<!-- pixel-v2-rules:end -->
```
