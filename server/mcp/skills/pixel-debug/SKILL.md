---
name: pixel-debug
description: 'Diagnose Pixel 3 UI that renders wrong — find the real cause before changing code. Use whenever a rendered result looks off: doubled or missing padding, an unexpected gap, overlapping or misplaced elements, a dead click target, a style change that had no effect, or a colour or size that does not match the design. Covers one component, a block, or a whole page, and applies when the report arrives only as a screenshot, a DOM snippet, an `mp-*` class, or a `data-pixel-component` attribute — including when it is phrased as "fix this". Also for AI-generated UI that missed the design system, and for deciding whether a bug is a Pixel bug or a usage bug. Diagnose here, then hand the fix to `pixel`.'
license: Proprietary
compatibility: Requires a Vue 3/Nuxt project with @mekari/pixel3 installed. Pixel MCP recommended.
metadata:
  author: design@mekari.com
  version: '2026.11.16'
  source: https://ai.mekari.design/skills?skill=pixel-debug
---

# Pixel debug

Wrong-looking Pixel UI almost never means Pixel is broken. It means the code stopped using Pixel
somewhere — find where, then fix at that point rather than nudging a margin until it looks right.
The nudge is what turns one bug into page-wide drift: the structure stays wrong and is now also
covered in patches.

## The one question

> **Is this content inside the Pixel component, or stuck next to it?**

Pixel handles spacing, click targets, and accessible names _inside_ its components. Move content
outside — into a wrapper, or a sibling — and all three break at once: spacing doubles, the click
target disconnects, the screen reader loses the label. One misplacement, three symptoms, which is
why these reports arrive sounding like three separate bugs.

## Sort the bug before fixing it

| Class                                      | What happened                                                    | Typical symptom                                |
| ------------------------------------------ | ---------------------------------------------------------------- | ---------------------------------------------- |
| **1 — Not a Pixel component**              | Hand-rolled from raw `<div>` / `<button>` / `<table>`            | Structure wildly off; colors not in the system |
| **2 — Right component, wrong composition** | Content wrapped, appended as a sibling, or slot left empty       | Doubled spacing, overlap, dead click target    |
| **3 — Right structure, wrong values**      | Custom CSS, inline styles, hardcoded values, or wrong token mode | Slightly off from the design                   |

Class 2 dominates, and a screenshot cannot resolve it — a screenshot shows the symptom, never the
nesting. Ask for a DOM snippet including one parent level, or the source.

Fix at the cause: replace hand-rolled components rather than patching them (1), move content into
the right slot and delete the wrapper (2), remove custom CSS in favour of a prop or a semantic 2.4
token (3). Structure before values — correcting the structure usually removes the reason the
custom CSS existed.

## Read this before concluding anything

`references/pixel-traps.md` — the things that mislead a careful reader: zero-size elements that
still cost a flex gap, gap that DevTools renders like padding, `:class` that silently does nothing
because a component sets `inheritAttrs: false`, Pixel's own atomic classes mistaken for overrides,
flat pages caused by a missing content shell rather than a taste violation, `v-model` on a
single checkbox, and, on Pixel 3 v2, a class that renders with no CSS behind it.

These are the failure modes worth carrying in a skill. Slot names, prop tables, and usage examples
are not — call `get-component("<name>")` and read the slot table instead of trusting any document,
including this one. MCP owns prop, slot, and event names; reference files own which values to use
and any product-level workaround.

## If the Pixel MCP is not connected, that is part of the diagnosis

Skills installed with `npx @mekari/pixel-hub skills install` are committed to the repo, so they are
present on any clone. The Pixel MCP is per-user configuration and is not — it is the one
prerequisite that actually goes missing.

When it is missing, do not treat it as a mere inconvenience to route around. Building Pixel UI
without it means every prop and slot in that session was guessed, which is exactly how class 1 and
class 2 bugs get written. So say it plainly: the bug on screen is likely a symptom, the whole file
is suspect, and connecting the MCP prevents the next ten reports rather than this one.

Then keep going — the installed package is on disk:

```bash
# works with npm, yarn, bun (hoisted) and pnpm (.pnpm store)
D=$(find node_modules -path "*@mekari/pixel3-checkbox/dist/*" -name "*.mjs" | head -1)
grep -o 'slots\.[a-zA-Z]*' "$D" | sort -u     # e.g. slots.default, slots.description
```

Props come from the matching `.d.ts`; `https://docs.mekari.design/components/<name>.html` is the
same documentation the MCP serves. Slower, not worse — it reads the exact installed version. For
blocks, `pixel-blocks/`, `src/pixel-blocks/`, or `app/pixel-blocks/` shows what is already
installed.

Nothing else in this skill depends on the MCP: the one question, the three classes,
`pixel-traps.md`, `dom-scan.js`, and `intake.md` all stand alone.

## Scan a rendered page

`scripts/dom-scan.js` runs the structural checks over a live page and returns hits as JSON — paste
it into the console or run it via `javascript_tool`. Prefer it over writing the scan fresh: its
filters encode two mistakes that are easy to repeat and expensive to publish. Output is a list of
leads; confirm each against the source before calling anything a bug.

## Scope

Same classes at every scale; only the place you look changes.

| Symptom                                                                 | Scope     | Go to                                 |
| ----------------------------------------------------------------------- | --------- | ------------------------------------- |
| One control renders wrong                                               | Component | `get-component` + `pixel-traps.md`    |
| A section is assembled oddly, or reinvents something that exists        | Block     | `get-block("list all")`               |
| Layout reads flat, cards used for list rows, missing empty/error states | Page      | `pixel-traps.md`, then `mekari-taste` |

Two rules at block scope. Installed block files are often hand-customized, so a difference from
the registry is not automatically a bug — read `git log` first. And never "fix" a block by
re-fetching it: `get-block` and `block add --force` replace contents wholesale with no merge.

## Report the cause, not just the patch

Name the class and the rule that was broken. The person reporting it will hit the same shape next
week, and a diff without a cause teaches nothing.

`references/intake.md` covers what to ask a designer and which evidence actually settles it.

## Related

- **`pixel`** — owns building and fixing; hand over once the cause is named
- **`mekari-taste`** — owns page-level patterns and visual principles
- **`migrate-to-pixel-v2`** — owns app-wide breakage after upgrading to Pixel 3 v2
