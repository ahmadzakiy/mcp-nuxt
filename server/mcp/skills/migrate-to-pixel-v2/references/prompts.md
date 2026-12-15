# Prompt guide

The audit, fix and verify steps as three prompts. Follow them yourself, in order, in the app's repository; each is
also self-contained, so the user can paste one into another agent session. `$SRC` is defined inside the audit.

| Prompt | Edits code? | When                                           |
| ------ | ----------- | ---------------------------------------------- |
| Audit  | **No**      | After the upgrade, and after every later merge |
| Fix    | Yes         | After the user picks findings from the audit   |
| Verify | No          | After the fixes                                |

## Audit (report only)

```txt
Audit this app for breakage after upgrading to Pixel 3 v2. Report only; do not edit files.

$SRC = the app's source folders (app/, src/, or components/ pages/ layouts/). Skip node_modules, .nuxt,
.output and dist. grep only finds candidates: open each hit, confirm it, report file:line, and list dropped
hits with the reason.

BREAKING (must fix)
1. Node 22.12+. Check node -v, engines.node, .nvmrc/.node-version, Dockerfile FROM, CI images.
   ">=22.0.0" or "node:22" is not enough.
2. One version of each Pixel package. @mekari/pixel3, -postcss and -nuxt all on the same 2.x (a pre-release
   such as 2.0.0-next.1 counts), and `pnpm why @mekari/pixel3-styled-system` (or npm ls) shows exactly one
   version. Remove any v1 patch of @mekari/pixel3-postcss.
3. Imports from @mekari/pixel3-styled-system:
   grep -rnE "from ['\"]@mekari/pixel3-styled-system" $SRC
   Token types move from /tokens to /types; createStyleContext -> createRecipeContext /
   createSlotRecipeContext; getXxxStyle -> xxxRaw; RecipeConfig / SlotRecipeConfig -> RecipeDefinition /
   SlotRecipeDefinition (@pandacss/types); PixelVariantProps, CssProperties, RecipeVariantFn and
   TokenCategory are removed. Not breaking, but suggest it: css, cx, cva and sva can be imported from
   @mekari/pixel3. Then run the type check (vue-tsc --noEmit or nuxi typecheck).
4. css / cx / cva / sva are extracted only when imported from @mekari/pixel3 or @mekari/pixel3-styled-system.
   A local re-export (export { css } from '@mekari/pixel3' in a utils file, imported elsewhere) gets no CSS:
   grep -rnE "import[[:space:]]*\{[^}]*\b(css|cx|cva|sva)\b[^}]*\}[[:space:]]*from[[:space:]]*['\"][^'\"]+['\"]" --include='*.vue' --include='*.ts' --include='*.js' $SRC | grep -vE "from[[:space:]]*['\"]@mekari/pixel3(-styled-system/css)?['\"]"
   grep -rnE "export[[:space:]]*\{[^}]*\b(css|cx|cva|sva)\b" --include='*.ts' --include='*.js' $SRC
   Ignore cva from class-variance-authority (another library). The grep reads single-line imports only; also
   open any multi-line import that mentions css, cx, cva or sva. Fix: import from @mekari/pixel3.
5. Style props in render functions get no CSS:
   grep -rnE "\b(h|createVNode)\(\s*(MpFlex|MpSkeleton|MpScrollbar|Pixel\.[a-zA-Z]+)\b" $SRC
   Fix: move the markup to a template or a small SFC; if h() must stay, use class: css({ ... }).
6. A type annotation on a slot prop breaks parsing of the whole file, and any style in it can lose its CSS:
   grep -rnE '(#[A-Za-z0-9_-]+|v-slot(:[A-Za-z0-9_-]+)?)="([A-Za-z0-9_$]+|\{[^}]*\}|\[[^]]*\])[[:space:]]*:' --include='*.vue' $SRC
   Fine: typed handler arguments, `as` casts, `{ row: r }`. Fix: remove the annotation.
7. Two css() / cva() / sva() classes that set the same property on one element. Stylesheet order picks
   the winner, not class order, and that order changed in v2:
   grep -rnE ':class="(\[|\{[^"]*\[|`)' --include='*.vue' $SRC; grep -rnE '\bcx\(' $SRC
   Work per file: resolve each class to its style object once, then read each hit to its closing bracket
   (many span several lines). Report only real overlaps, naming the properties, and count shorthands
   (bg/background, p/px/pl, border/borderColor, rounded/borderRadius, w/width, flex/flexGrow/flexShrink).
   Fix: css(baseStyles, cond && activeStyles) with literal objects in the same file; wrap non-boolean
   conditions in !!.
8. If the dev server runs, load one page and read the pixel3-postcss warning: js_parse_error is breaking
   (usually check 6); nested_property is informational, list the files.

CHECK VISUALLY (no code bug, the layout may change)
9. MpFlex shorthands (justify / align / direction / wrap / basis / grow / shrink) now always apply. List the
   distinct values:
   for p in justify align direction wrap basis grow shrink; do grep -rhoE "<(MpFlex|mp-flex)[^>]*[[:space:]]$p=\"[^\"]*\"" --include='*.vue' $SRC | grep -oE "$p=\"[^\"]*\"" | sort | uniq -c; done
   Flag values the app never writes as plain CSS (for example justify="end" or justify="start").
   Style props on the kebab-case <mp-flex> tag now apply too. List every use with attributes:
   grep -rnE "<mp-flex[[:space:]]+[^>]+" --include='*.vue' $SRC
   Flag attributes that are style props (maxW, w, h, p, m, gap, bg ...), not plain HTML (class, id, data-*).
10. MpText size="h1|h2|h3" with a weight other than semiBold (weight now applies); MpInput size="sm"
    variant="unstyled" and MpButton variant="unstyled" inside MpTextlink (same variant winner in every app);
    token('spacing.-N') now returns a negative value.

NUXT ONLY (a warning to resolve, not a break)
11. @mekari/pixel3-nuxt 2.x auto-imports cva and sva. An app that already auto-imports its own gets a
    duplicate auto-import name; explicit imports keep working:
    grep -rnE "export (const|function|default function) (cva|sva)\b" --include='*.ts' --include='*.js' $SRC
    grep -rnE "\b(cva|sva)\b" nuxt.config.ts nuxt.config.js 2>/dev/null

SKIP (same as v1): postcss / nuxt config options, Mp* props and slots, auto-imported css(), kebab-case style
props, runtime values in css().

REPORT: a summary table (check -> OK / BREAKING n / VISUAL n); then each finding with file:line, the code,
why it breaks and a short before/after fix; then the dropped hits; then what you could not check and why.
End by asking which findings to fix.
```

Check 7 over-matches the most: a class array matters only if both classes set the same property.

## Fix the chosen findings

Replace the bracketed part with the numbers from the audit report.

```txt
Apply only these findings from the Pixel 3 v2 audit: [e.g. 4, 5, 7]. Touch nothing else, and do not change
postcss/nuxt config or the design token mode.

For each finding, BREAKING before VISUAL, fix it at the source:
- Joined classes: merge into one css(base, cond && active) call with literal style objects in the same file; wrap
  non-boolean conditions in !!. Count shorthands as the same property (flex vs flexGrow/flexShrink/flexBasis).
- Style props in h(): move the markup into a template or a small SFC; if h() must stay, use class: css({ ... }).
- Slot prop annotations: remove the annotation.
- Style functions imported from a local module: import them from @mekari/pixel3 instead.
Never add !important, a wrapper element or an override class to hide a missing style.
Do NOT restore the old look for VISUAL findings (MpFlex shorthands, MpText heading weight, variant winners). Leave
them and list them for a person to check.

One change set per finding, so each can be reviewed or reverted alone. Do not commit.
Finish with, per finding: files changed, what you did, anything you were unsure about.
```

## Verify

```txt
Verify the Pixel 3 v2 migration. Do not edit files.
1. Run the type check (vue-tsc --noEmit or nuxi typecheck). If it has errors, compare the count with the
   pre-upgrade commit and report only new ones.
2. Start the dev server, load one page, and copy the pixel3-postcss "Style extraction reported ..." summary
   word for word. Any js_parse_error is a failure: list file:line. nested_property is informational (motion-v
   <Motion :transition> is a known false positive). An esbuild 'Expected ";" but found "}"' build warning is
   harmless.
3. Re-run audit checks 3 to 7; report the new hit counts next to the old ones.
4. For each page the audit marked VISUAL, say whether you loaded it. If you did not, say so; do not describe how it
   looks.
Finish with: what you ran, what passed, what you could not check and why.
```

A clean type check and warning summary show the app builds and extracts. They do not show the pages look right: the
VISUAL pages still need a person, and drawers, modals, hover states and dynamic routes are easy to miss.
