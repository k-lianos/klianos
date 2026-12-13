# Giving a feature its old-browser fallback

Browsers without cascade layers (Chrome < 99, Firefox < 97, Safari < 15.4, and many TVs) ignore every Tailwind rule, because all of
them sit inside `@layer`. They see only `fallback.css`, a hand-written static version of the design, gated by
`@supports not (all: revert-layer)`. The HTML is shared, so new markup appears in those browsers styled only by whatever fallback
rules happen to match it. **Read the header comment of `fallback.css` first.** It lists the CSS features you may use there and
the class names that act as hooks.

## What existing rules already do to new markup

Knowing these tells you how much work your feature needs.

| Your markup                                                                                                                                        | What the fallback does to it                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aria-hidden="true"` (outside a link) or `.hidden`                                                                                                 | `display: none !important`, so decoration and desktop-only copies disappear                                                                             |
| `aria-hidden` inside an `<a>`, not `.hidden`                                                                                                       | Kept visible as `inline-block` (icon-only links)                                                                                                        |
| `.sr-only`                                                                                                                                         | Visually hidden                                                                                                                                         |
| `text-ink`, `text-muted`, `text-accent`, `bg-canvas`, `bg-surface`, `bg-elevated`, `bg-accent`, `font-mono`, `text-xs`, `text-sm`, `font-semibold` | Their token color or size, inlined                                                                                                                      |
| `.rounded-3xl`                                                                                                                                     | A card: border, 1.5rem radius, elevated background, 1.25rem padding on each direct child                                                                |
| `.rounded-3xl > .border-b` / `> .border-t`                                                                                                         | A mono title bar or status bar, laid out with flexbox                                                                                                   |
| `span.rounded-full`, `span.rounded-md`, `li.rounded-md`                                                                                            | A chip: inline-block, bordered, mono `0.75rem`. A `rounded-full` span that isn't a chip (an icon well) gets chip styling too unless it is `aria-hidden` |
| `main > section`, `main > section > div`                                                                                                           | Section padding and a centered `60rem` column with `1.25rem` side padding                                                                               |
| `section h2`, and `section div > p.font-mono.text-accent:first-child`                                                                              | Section heading size and the eyebrow's spacing                                                                                                          |
| Any `<svg>`                                                                                                                                        | `1.25em` square. Illustrative SVGs that aren't `aria-hidden` show at icon size                                                                          |
| Grid utilities (`grid`, `grid-cols-*`, `gap-*`)                                                                                                    | **Nothing**: the fallback has no grid, so items stack in block flow                                                                                     |
| Flex utilities (`flex`, `justify-between`)                                                                                                         | Only `justify-between` is hooked; everything else is block flow                                                                                         |

## Decide

1. **Covered already?** A section that follows the section shell, with cards built as `rounded-3xl` and title bars, chips, and
   mono meta, often reads fine with zero new rules. Check it in the simulated screenshots before writing any.
2. **Needs small additions?** The usual ones are adding your section id to the shared heading-row selector list, so the eyebrow,
   heading, and meta line align:
    ```css
    #expertise > div > div:first-child,
    #work > div > div:first-child,
    #education > div > div:first-child,
    #talks > div > div:first-child { … }
    ```
    (and the same for its `> p` rule), plus a column layout for a grid of cards.
3. **Needs its own block?** Add a commented block under its own banner (`/* ─── Talks ─── */`) in page order, scoped by the
   section id.

The aim is readable content and usable links with the site's palette, not a pixel copy. Leave out decoration and animation.

## Constraints inside the gate

Write for the old engines, not the build target. You can use block flow, floats, flexbox **without `gap`** (use margins),
`calc()`, `min-width` media queries in `em` (the file uses `40em` and `60em`), and solid hex colors through
`--theme(--color-x inline)`. Don't use grid, custom properties, `inset`, logical properties (`margin-inline` and the like),
`aspect-ratio`, `clamp()`, or alpha colors. Lightning CSS may rewrite those into forms old engines can't parse. Keep every rule
inside the single `@supports not (all: revert-layer) { … }` block, because an unlayered rule outside it would override the
modern design in every current browser.

Two-column cards in the fallback, following the idiom `#expertise` and `#education` already use (flex-wrap plus
`justify-content: space-between`, with widths from `calc` instead of `gap`):

```css
#talks > div > ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    margin: 0;
    padding: 0;
    list-style: none;
}

#talks > div > ul > li {
    width: 100%;
}

/* inside the existing @media (min-width: 40em) block, not a new one */
#talks > div > ul > li {
    width: -webkit-calc(50% - 0.5rem);
    width: calc(50% - 0.5rem);
}
```

Put breakpoint rules into the file's existing `@media (min-width: 40em)` and `(min-width: 60em)` blocks near the end of the
gate, rather than starting new media blocks.

## Selectors are coupled to structure

Fallback selectors use `>`, `+`, `~`, `:first-child`, and `:nth-child`. Adding a wrapper `div`, changing a `p` to a `div`, or
reordering siblings can silently break a rule for a different part of the page. After a structural edit, search `fallback.css`
for the ids and element chains around your change. The `.hidden`/`.sr-only`/`aria-hidden` rules and their link exception have to
stay together. After an edit, check that the header name, the hero icon links, and the mobile copy of a work entry still show.

## Check

The `fallback-320` and `fallback-1280` images from `scripts/screens.mjs` are a simulation: the built CSS with layers stripped and
the gate forced on. In those images, check for readable text on charcoal, visible teal links, cards that look like cards, no
giant SVGs, and nothing duplicated. Report the result as a simulation. If you have a real old browser, that's better, so say
which one you used.
