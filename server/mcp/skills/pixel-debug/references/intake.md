# Intake

Most of these reports arrive from a designer or PM as a screenshot and a sentence. This file
covers how to get to a diagnosable report quickly, without making the reporter feel interrogated.

## What a screenshot can and cannot settle

A rendered screenshot shows the symptom. It never shows nesting, so it can suggest a failure class
but cannot confirm one — and class 2, the most common, is _defined_ by nesting. Acting on a
screenshot alone means guessing.

Evidence ranked by usefulness:

1. **The Vue source** — settles it immediately.
2. **An Inspect Element capture including one parent level** — nearly as good, and easier for a
   designer to produce than finding the file.
3. **A rendered screenshot alone** — enough to form a hypothesis, not to act on one.

The parent level is the part people leave out, and it is the part that matters. Ask for it
specifically: "can you expand one level up in the inspector and re-screenshot?" is a smaller
request than it sounds, and it usually ends the investigation on the spot.

## Questions, in order

Stop at the first one that lands — they are ordered so the earlier answers make the later ones
unnecessary.

| #   | Question                                                    | What it separates                                                   |
| --- | ----------------------------------------------------------- | ------------------------------------------------------------------- |
| 1   | Is this an `Mp*` component, or a `<div>` the AI wrote?      | Class 1 from everything else. A Cmd+F for the component name works. |
| 2   | Is the text inside the component, or stuck next to it?      | Class 2 — the highest-yield question                                |
| 3   | Did the AI call the Pixel MCP or skill before writing this? | If not, every prop is a guess and the whole file is suspect         |
| 4   | Is there custom CSS, `style`, or a class attached to it?    | Class 3 overrides                                                   |
| 5   | Token mode 2.1 or 2.4?                                      | Small color and spacing offsets when structure is already clean     |

Question 3 changes the scope of the investigation rather than the diagnosis. If the MCP was never
called, expect more than one bug in that file, and check the neighbours before declaring it fixed.

## Questions that no longer earn their place

Two questions were standard and have stopped being useful:

- **"Which Pixel version?"** — the version is pinned in `package.json` and the MCP serves docs for
  the live version. The reporter neither knows nor needs to. Read it yourself instead: on
  `@mekari/pixel3` 2.x, a style that "had no effect" has its own short list of causes (see
  `pixel-traps.md`). The question worth asking the reporter is token mode, question 5.
- **"Can I see a usage example?"** — `get-component` already returns usage. When the output is
  still wrong, the cause is that the MCP was skipped, or that the component was wrapped wrong
  despite correct usage. Neither is solved by another example.

Asking these costs a round trip and returns nothing, and it trains reporters that debugging is
about versions rather than structure.

## Answering back

When the diagnosis is done, give the reporter the cause, not only the patch — otherwise the same
bug returns next week in a different component. One line is enough: which class, and which
structural rule was broken.

## Telling the AI what to do next

If a designer asks how to get the AI to fix it, steer them away from "please fix the padding".
That invites patching a structure that is already wrong, and each patch makes the next diagnosis
harder.

A better instruction names the mechanism:

> "Which Pixel component should this be? Check the MCP first, then rewrite it using that
> component's slots — don't attach elements outside it."

## Prevention

Cheaper than any of the above, and worth mentioning when the same bug recurs:

- Pixel starter templates ship a `CLAUDE.md` that requires calling the Pixel skill and MCP before
  writing any component. If the repo has no such rule, add one — sessions that skip it reliably
  produce the composition bugs above.
- An opening prompt that says "use Pixel 3, call the MCP first, don't hand-roll components, don't
  write custom CSS, put content in slots" prevents most of class 1 and class 2 outright.
- For any repeating section, ask for a block before loose components.
