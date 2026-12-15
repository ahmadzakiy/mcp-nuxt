/**
 * Pixel DOM triage scan.
 *
 * Paste into the browser console on a rendered page, or run via
 * javascript_tool on a Browser pane tab. Returns a JSON summary of the four
 * checks from references/pixel-traps.md.
 *
 * The filters here encode two mistakes that are easy to make and expensive to
 * publish — read the comments before loosening them.
 *
 * Everything it returns is a LEAD, not a verdict. Confirm each hit against the
 * source and, for empty slot wrappers, against a measurement.
 */
;(() => {
  // Pixel emits variant-prefixed atomic classes — `hover:mp-bg_...`,
  // `disabled:nextTheme:mp-c_...`. They do not START with `mp-` but they are
  // Pixel's own. Matching on starts-with turned 36 real hits into 115 on a
  // real page. Match on contains.
  const isForeignClass = (c) => !c.includes('mp-') && c !== 'group'

  // Two Pixel-authored shapes to exclude:
  //  1. Anything carrying a `--mp-*` declaration. Pixel writes its token var
  //     alongside whatever a prop produced, so `--mp-text-color: …;
  //     -webkit-line-clamp: 2` is the `line-clamp` prop rendering — not a
  //     hand-written override.
  //  2. Runtime positioning on floating and panel elements.
  const RUNTIME_STYLE =
    /^(display|position|left|top|transform|will-change|width|min-width|max-width|height|padding-top|padding-bottom)\s*:/
  const isForeignStyle = (s) => {
    if (!s) return false
    if (s.includes('--mp')) return false
    return s
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .some((d) => !RUNTIME_STYLE.test(d))
  }

  const px = [...document.querySelectorAll('[data-pixel-component]')]
  const nameOf = (el) => el.dataset.pixelComponent

  // Check 2 — slot wrapper rendered with nothing in it. Measured against the
  // parent's gap rather than its own box, because both real cases that motivated
  // this check measured 0x0 and both still cost 12px.
  const emptySlots = [...document.querySelectorAll('[class*="__label"],[class*="__description"]')]
    .filter((el) => el.textContent.trim() === '')
    .map((el) => {
      const r = el.getBoundingClientRect()
      const parent = el.parentElement
      const ps = parent ? getComputedStyle(parent) : null
      // A zero-size element is NOT free. Flex and grid gaps apply between
      // items regardless of their size, so an empty wrapper that is still a
      // flex item silently occupies one full gap. That is precisely the
      // reported checkbox bug: root measured 28px = 16px control + 12px gap +
      // 0px label. Judging by bounding box alone would have called it harmless.
      const isFlexItem = !!ps && ['flex', 'inline-flex', 'grid', 'inline-grid'].includes(ps.display)
      const gapPx = ps ? parseFloat(ps.columnGap || ps.gap) || 0 : 0
      const own = getComputedStyle(el)
      const boxed =
        parseFloat(own.marginLeft) || parseFloat(own.marginRight) || parseFloat(own.padding) || 0
      return {
        wrapper: [...el.classList].find((c) => c.includes('__')),
        component: nameOf(el.closest('[data-pixel-component]') || el) || null,
        size: `${Math.round(r.width)}x${Math.round(r.height)}`,
        parentGap: ps ? ps.gap : null,
        costsSpace: r.width > 0 || r.height > 0 || (isFlexItem && gapPx > 0) || boxed > 0,
        costReason:
          r.width > 0 || r.height > 0
            ? 'occupies its own box'
            : isFlexItem && gapPx > 0
              ? `zero-size but still a flex item — consumes the parent's ${gapPx}px gap`
              : boxed > 0
                ? 'zero-size but has margin or padding'
                : 'no measurable cost',
      }
    })

  // Check 3 — a Pixel component nested inside the same semantic tag.
  // Pixel's checkbox root IS a <label>; wrapping it in another one is invalid
  // HTML and breaks the click target.
  const invalidNesting = px
    .filter(
      (el) =>
        el.parentElement &&
        el.parentElement.tagName === el.tagName &&
        ['LABEL', 'BUTTON', 'A'].includes(el.tagName),
    )
    .map((el) => ({ component: nameOf(el), tag: el.tagName }))

  // Check 4 — genuine foreign classes or non-token inline styles.
  const overridden = px
    .map((el) => ({
      component: nameOf(el),
      classes: [...el.classList].filter(isForeignClass),
      style: (el.getAttribute('style') || '').trim(),
    }))
    .filter((h) => h.classes.length > 0 || isForeignStyle(h.style))

  const tally = (arr, key) =>
    arr.reduce((acc, x) => ((acc[x[key]] = (acc[x[key]] || 0) + 1), acc), {})

  return JSON.stringify(
    {
      url: location.pathname,
      pixelComponents: px.length,
      // Check 1 is not machine-checkable from the DOM alone: a hand-rolled
      // component simply is not in `px`. Compare this count against what the
      // page visibly contains, and inspect anything that renders like a Pixel
      // component but never appears here.
      emptySlotWrappers: {
        total: emptySlots.length,
        costingSpace: emptySlots.filter((e) => e.costsSpace),
        harmless: tally(
          emptySlots.filter((e) => !e.costsSpace),
          'wrapper',
        ),
      },
      invalidNesting,
      overridden: { total: overridden.length, sample: overridden.slice(0, 12) },
    },
    null,
    1,
  )
})()
