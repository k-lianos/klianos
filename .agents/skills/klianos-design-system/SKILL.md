---
name: klianos-design-system
description: The klianos.com design system covers the charcoal and teal tokens, type scale, mobile-first layout, card and section anatomy, code-editor motif, motion, print, and the no-layer fallback. It also gives the verification steps a visual change must pass. Use it whenever you add or change anything visible on the klianos personal site, from a new section, card, badge, button, link row, or animation to colors, spacing, or responsive behavior, including small tweaks such as "make this look better on mobile", "add a testimonials block", or "restyle the footer". Use it even when the request doesn't mention design, as long as it touches index.html, styles.css, or fallback.css.
---

# klianos design system

klianos.com is a single dark page styled like a code editor: charcoal surfaces, one teal accent, Commissioner for prose, and
monospace for anything that reads as "code". A new feature succeeds when it looks as if it was always there, at 320 px and at
1280 px, still and animated, on screen and on paper, and in old browsers that get the hand-written fallback.

Use the existing material as the source of truth, and this skill to apply it:

| What                                                 | Where                                                       |
| ---------------------------------------------------- | ----------------------------------------------------------- |
| Color, font, and animation tokens                    | `@theme` in `styles.css`                                    |
| Living examples of every pattern                     | `index.html`, the nearest existing section to what you need |
| The static design for browsers without `@layer`      | `fallback.css`, starting with its header comment            |
| Project rules (no JS, fallback coupling, deployment) | `AGENTS.md`                                                 |
| Reviewed axe exceptions                              | `ACCESSIBILITY.md`                                          |
| Copy-ready class recipes for each component          | `references/patterns.md` in this skill                      |
| How to give a new component an old-browser fallback  | `references/fallback.md` in this skill                      |

When a recipe here disagrees with `index.html`, the page is right: it is what ships, and this file may be stale. Say so in your
report so the skill can be fixed.

## Workflow

1. **Read before building.** Read the `@theme` block and the section of `index.html` most like your feature. If you change or add
   markup in an area, read the `fallback.css` selectors for that area too. If the `tailwindcss` MCP tools are connected, use them
   to look up utilities rather than guessing; if they aren't, keep going with utilities and mention it.
2. **Compose from existing patterns.** Pick the recipes from `references/patterns.md` that fit: section shell, eyebrow, card with
   a title bar, chips, buttons, link rows, and disclosures. Reuse them as they are. A new visual idea is fine when the feature needs
   one, but build it from the same vocabulary of tokens, radii, borders, and mono labels so it doesn't read as foreign.
3. **Build for 320 px first**, then add `md:` and `lg:` for the larger layouts (see Layout below).
4. **Make the resting state complete.** Every animation must have a finished-looking state without motion, and the page must print
   well (see Motion and Print).
5. **Decide the fallback.** Every new section or component needs an explicit decision in `fallback.css`, even "existing rules
   cover it, checked". Follow `references/fallback.md`.
6. **Extend the tests where the feature adds risk.** Read `TESTING.md` first. The existing invariants (page overflow, reduced
   motion, print, axe) already cover new content. Some content they can't reach: anything inside a collapsible that clips, anything
   that must print expanded, or a new set of disclosures axe should scan open. In those cases extend the matching test in
   `tests/e2e.spec.js` rather than adding a new kind of test.
7. **Verify** with the checklist at the end. Look at the screenshots yourself. A green test run doesn't show what the page looks like.
8. **Keep the change scoped.** Don't edit `AGENTS.md`, the JSON-LD, `llms.txt`, or the nav as a side effect. If the feature seems to
   need one of them, propose it in your report.

## Hard constraints

These follow from how the site is built. Breaking one is a defect, not a matter of style.

- **No JavaScript.** The budget is zero and `check-dist` fails the build otherwise. Get interactivity from HTML and CSS:
  `<details>`/`<summary>` (with `name=` for one-open-at-a-time groups), anchors, `:target`, `:has()`, and `group-*`/`peer-*`
  variants. If CSS genuinely can't do it, stop and ask the owner before writing a script.
- **Tailwind utilities on the element.** `styles.css` holds only imports, `@source`, `@theme`, and keyframes, so don't add CSS
  rules there. The one exception is `fallback.css`, inside its `@supports not (all: revert-layer)` gate.
- **Theme tokens only for color.** Don't use Tailwind's default palette (`gray-400`, `teal-500`, and so on) and don't use raw hex
  in classes. The site is dark only, so there are no `dark:` variants. If a feature truly needs a new color, ask before adding a
  token. A new token has to go into `@theme`, every fallback rule that inlines it, and the print check.
- **No third-party requests.** Fonts are self-hosted, icons are inline SVG, and images go in `images/`, referenced as
  `/images/<name>`.
- **Don't invent career facts.** Copy about work history comes from the owner (see "Site content" in `AGENTS.md`). Use clearly
  marked placeholder text and ask, rather than writing plausible-sounding history.

## Color

Surfaces step up in lightness as they come forward: page, then section band, then card.

| Token                | Value          | Use it for                                                                                               |
| -------------------- | -------------- | -------------------------------------------------------------------------------------------------------- |
| `canvas`             | `#101416`      | Page background; text on an accent fill (`text-canvas` on `bg-accent` only); chip wells (`bg-canvas/40`) |
| `surface`            | `#171d20`      | Section bands (`border-t border-line bg-surface`), header, footer, large panels                          |
| `elevated`           | `#1e272b`      | Cards; open or hover states inside cards (`bg-elevated/60`, `/40`)                                       |
| `line`               | `#2b363b`      | Every border, divider, and ring; underline decoration at rest                                            |
| `ink`                | `#f1f5f9`      | Headings, names, primary labels, links within prose                                                      |
| `muted`              | `#9ca3af`      | Body copy, descriptions, meta lines, chips, inactive nav                                                 |
| `accent`             | `#2dd4bf`      | Eyebrows, emphasis words, roles, dates, bullets, focus rings, primary buttons, hover color               |
| `accent-hover`       | `#14b8a6`      | Hover fill of solid accent buttons only                                                                  |
| `keyword` / `string` | violet / amber | Code syntax inside code panels only, never for UI meaning                                                |

Accent is the only chromatic color in the UI, and that scarcity is what makes it work. Use it for one emphasis per block (a phrase,
a role, a date), not whole paragraphs. Body text is `text-muted`, and headings and key labels are `text-ink`. Opacity modifiers
already in use, such as `bg-accent/5`, `/10`, `/12`, `border-accent/40`, `/50`, `/60`, `ring-accent/40`, `bg-canvas/40`, and
`bg-elevated/40`, `/60`, are fine to reuse. Prefer them over inventing new steps.

## Typography

Commissioner (`font-sans`, the default) is for prose and headings. `font-mono` is the code voice for eyebrows, file names, nav,
meta lines, chips, dates, and terminal prompts. Above `sm`, the root font size is 106.25%, so rem sizes grow slightly on larger
screens.

| Role                      | Classes                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------- |
| Section heading (`h2`)    | `mt-4 text-4xl font-bold tracking-tight md:text-5xl`                                         |
| Display heading (contact) | `text-[clamp(2.75rem,10vw,6rem)] leading-none font-extrabold tracking-tight` (use sparingly) |
| Sub-block heading (`h3`)  | `text-3xl font-bold tracking-tight` or `text-2xl font-bold tracking-tight`                   |
| Card title (`h3`)         | `text-xl/7 font-bold text-ink`; in tight cards `text-lg/6 … sm:text-xl/7`                    |
| Lead statement            | `text-2xl/9 font-semibold tracking-tight text-ink md:text-3xl/10`                            |
| Large body                | `text-lg/8 text-muted`, measure `max-w-2xl`                                                  |
| Body                      | inherits `text-base/7`; set `text-muted`                                                     |
| Small list / secondary    | `text-sm text-muted`                                                                         |
| Eyebrow                   | `font-mono text-sm text-accent` with a `size-4` icon                                         |
| Meta / title-bar label    | `font-mono text-xs text-muted`                                                               |

Add `text-pretty` to multi-line headings and paragraphs, and `tabular-nums` to dates and counts. Don't reuse the hero `h1`'s
fluid sizing; it was tuned for one name.

## Layout and mobile

- **Section shell:** `py-16 md:py-24`, and inside it `mx-auto max-w-6xl px-5 md:px-8`. A section is either on canvas (no
  background class) or a band (`border-t border-line bg-surface`).
- **Breakpoints:** unprefixed classes are the phone design. `md:` (768) is the main switch, for bigger type, more padding, and
  side-by-side layouts. `lg:` adds multi-column grids (`lg:grid-cols-3`, `lg:grid-cols-[minmax(0,1fr)_28rem]`). `sm:` is for
  small refinements only, and `xl:` is almost unused.
- **Supported widths:** 320 px and up, with no horizontal scrolling at 320, 390, 768, or 1280. Horizontal overflow has been this
  site's most frequent real bug, so design against it:
    - Grid tracks use `minmax(0,1fr)`, not `1fr`, and flex children that hold text get `min-w-0`.
    - Long unbreakable strings (emails, URLs) get `wrap-anywhere` or `truncate` in a single-line row.
    - Scrolling sideways is allowed only on purpose, inside a region with `tabindex="0" role="region" aria-label="…"`, a
      `focus-visible` outline, and `overflow-x-auto`, like the About code panel.
- **Touch targets:** standalone links are at least `min-h-11` (44 px), icon-only buttons `size-11`, and list rows `min-h-16`.
- **One markup, responsive classes.** Prefer one element with responsive utilities. Duplicating content as a `md:hidden` copy plus
  a `hidden md:block` copy is a last resort, used in work entries, and every duplicate also needs handling in `fallback.css`,
  because old browsers otherwise show both.
- **Navigation is full.** The header nav is a plain row of five mono links that must fit at 360 px with no menu, because a menu
  would need JS. Adding a sixth link probably breaks that. Ask before adding one, and test at 320 and 360.
- **Sticky header:** anchor targets clear it through `scroll-pt-24` on `<html>`. A new section with an `id` gets that
  automatically. Don't add your own offsets.

## Shape, depth, and hover

- Radii: `rounded-3xl` for cards, `rounded-[2.5rem]` for the one big contact panel, `rounded-2xl` for rows inside cards,
  `rounded-md` for chips, and `rounded-full` for buttons, badges, avatars, and icon wells. In the fallback, **`rounded-3xl` means
  "card"**, so don't put it on something that isn't one.
- Borders: `border border-line` is the default; use `border-dashed` for internal separators. Borders turn accent only on hover or
  open states (`hover:border-accent/40`).
- Shadow: `shadow-xl shadow-black/30` for panels that float (the About code card, the contact panel), and `shadow-lg` for the
  header pill. Most cards have no shadow.
- Hover: cards use `transition duration-300 hover:-translate-y-1 hover:border-accent/40`, text links use
  `hover:text-accent`, and solid buttons use `hover:bg-accent-hover`. Hover only decorates; nothing is reachable only on hover.

## The code-editor motif

This motif is what makes the site look like this site and not a generic dark template. Each section is presented as a file: a
mono eyebrow with an icon and a file name (`about.md`, `skills.json`, `work.log`, `contact.sh`), and a matching suffix on its nav
link. Cards get a title bar holding a mono path on the left and a counter or meta value on the right (`services/architecture.ts`
… `01`). Some blocks carry a prompt line (`~/klianos ❯ git log --graph`) or a status bar (`0 problems`, `TypeScript · UTF-8`).

Use it for structure (eyebrows, title bars, meta), not for content, which should stay plain prose. Make the names plausible for
the content (`testimonials.json`, `talks.md`). Mark decorative glyphs such as `❯` and status dots `aria-hidden="true"`, and add
`print:hidden` to title bars and prompt lines, because the chrome means nothing on paper.

## Icons

Use inline SVG in the Lucide style: `viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`, sized `size-4` (inline with text) or `size-5` (buttons).
Brand logos are filled paths with `fill-current`. Icons take their color from the text (`text-accent` on the parent or icon).
An icon-only link needs an `aria-label`.

## Motion

Motion is CSS only and must stop cleanly. The tokens are `animate-rise` (entrance), `animate-drift` (background glows),
`animate-blink`, `animate-fill`, `animate-edge`, and `animate-grow-x`/`-y` and `animate-reveal` (scroll-linked).

- `<body>` turns off every animation and transition under `motion-reduce:` and `print:`. So the **resting state is what
  reduced-motion and print users see**. The keyframes animate _from_ a hidden state to the natural one, and the natural state must
  look finished. If something only makes sense while moving (a ping or a pulse), hide it with `motion-reduce:hidden`.
- Scroll-linked animation must sit behind `supports-[animation-timeline:scroll()]:` or `supports-[animation-timeline:view()]:`.
  Without support the element shows its resting state, or stays `hidden` if it is pure decoration.
- Entrance staggering (`[animation-delay:…ms]`) belongs to the hero. Elsewhere, prefer a static layout with hover transitions
  around `duration-300`.

## Print

`<body>` forces black text, transparent backgrounds, and slate borders. Your job: add `print:hidden` to decoration and editor
chrome, `print:break-inside-avoid` to cards, and make sure collapsed content prints expanded, the way the work entries do with
their `print:[&::details-content]:…` classes. Avoid meaning carried only by color, since print removes it.

## Accessibility

- Sections use `<section id="x" aria-labelledby="x-heading">` with one `h2#x-heading`. Headings inside go to `h3`, and the order
  never skips a level.
- Links get the site's focus outline from `<body>` automatically. Any other focusable element (`summary`, a scroll region) needs
  `focus-visible:ring-2 focus-visible:ring-accent` or an outline, plus the `forced-colors:` outline used on the work summaries.
- External links take `rel="noopener" target="_blank"` and `<span class="sr-only"> (opens in a new tab)</span>` when the visible
  text doesn't already say so.
- Decorative duplicates and watermarks are `aria-hidden="true"`. Before silencing an axe finding, read `ACCESSIBILITY.md`, since
  some exceptions were kept on purpose and the test suite allows only those.

## Verification checklist

Run all of these before calling the feature done, and report which ones you ran and what you saw.

```sh
npm run build
node .agents/skills/klianos-design-system/scripts/screens.mjs --selector='#your-section' [--open='#your-section details']
npm run check-dist
npm test            # Playwright layout and axe suite; needs port 4173 free
npm run format:check
```

`screens.mjs` writes to `tmp/screens/` (gitignored) and prints an overflow report. It produces the modern page at 320, 390, 768,
and 1280, reduced motion at 320 and 1280, print, and a **simulated** fallback at 320 and 1280, each with a crop to your selector.
**Open the section crops and look at them.** For each one, check:

- Nothing overflows or clips, and long words wrap. The report must say "no horizontal overflow" for every run.
- The type scale, colors, and spacing match neighbouring sections, and accent appears once per block, not everywhere.
- In the reduced-motion shots everything is visible with no half-faded or missing pieces.
- In the print shot, text is black on white, the chrome is gone, and the content is complete.
- In the fallback shots the content is readable and styled like the rest of the fallback (cards, mono labels, no raw full-size
  SVGs), and links are visible.

If the feature changes overall page size noticeably, compare `gzip -c dist/assets/*.css | wc -c` before and after.

In your final report, say that the fallback check was a simulation (layers stripped, gate forced on), not a test in a real old
browser.
