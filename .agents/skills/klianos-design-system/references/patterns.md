# Pattern recipes

These are copy-ready class lists taken from `index.html`. Line references drift, so search the page for a distinctive class
string to find the live original. If a recipe here and the page disagree, follow the page.

Contents: section shell · heading row with meta · eyebrow · card with title bar · card grid · chips and badges · buttons and
links · link-list rows · disclosure (details) · code panel · bullets · footer-style meta row

---

## Section shell

```html
<!-- ─────────────────────────────  Talks  ───────────────────────────── -->
<section id="talks" aria-labelledby="talks-heading" class="border-t border-line bg-surface py-16 md:py-24">
    <div class="mx-auto max-w-6xl px-5 md:px-8">
        <!-- heading row, then content -->
    </div>
</section>
```

Leave out `border-t border-line bg-surface` for a section that sits on canvas. Look at the neighbours. The order today is hero
(canvas), about (band), expertise (band), experience (canvas, with education inside it), and contact (canvas with a surface panel), so pick
whatever keeps neighbouring bands from blurring together. The fallback styles `main > section` and `main > section > div`
generically, so keep that direct-child structure.

## Heading row with meta

```html
<div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
    <div>
        <p class="flex items-center gap-2 font-mono text-sm text-accent print:hidden">
            <svg
                class="size-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            >
                …
            </svg>
            talks.md
        </p>
        <h2 id="talks-heading" class="mt-4 text-4xl font-bold tracking-tight md:text-5xl">Talks</h2>
    </div>
    <p class="font-mono text-sm text-muted">3 talks · 2 conferences</p>
</div>
<!-- content starts with mt-10 -->
```

The meta line is optional. When a section has one, its heading row is the first `div` in the container, and the fallback matches
it as `#id > div > div:first-child` for named sections only. A new section needs its id added to that selector list (see
`fallback.md`).

## Eyebrow

`<p class="flex items-center gap-2 font-mono text-sm text-accent print:hidden"><svg class="size-4" …/>name.ext</p>`

The fallback hooks it as `section div > p.font-mono.text-accent:first-child`, so keep it as the first child of its wrapper.

## Card with title bar

```html
<li
    class="flex flex-col overflow-hidden rounded-3xl border border-line bg-elevated transition duration-300 hover:-translate-y-1 hover:border-accent/40 print:break-inside-avoid"
>
    <div class="flex items-center justify-between border-b border-line px-5 py-2.5 font-mono text-xs text-muted md:px-6 print:hidden">
        <span class="flex items-center gap-2"
            ><span class="size-1.5 rounded-full bg-accent" aria-hidden="true"></span>talks/angular-signals.md</span
        >
        <span>01</span>
    </div>
    <div class="flex-1 p-6 md:p-8">
        <h3 class="text-xl/7 font-bold text-ink">Title</h3>
        <p class="mt-2 text-muted">One or two sentences.</p>
    </div>
</li>
```

- Use `rounded-3xl` (the fallback's card hook), `overflow-hidden` (so the title bar follows the radius), and `border-b` on the
  title bar (the fallback's title-bar hook).
- An optional status bar at the bottom: `flex items-center justify-between border-t border-line px-5 py-2.5 font-mono text-xs
text-muted print:hidden`.
- A floating variant (one featured card): add `shadow-xl shadow-black/30`.
- A card on a `bg-surface` band uses `bg-elevated`. A card on canvas can also use `bg-elevated`. Use `bg-surface` only for a card
  on canvas that should feel lighter, like the hero portrait card.

## Card grid

`<ul class="mt-10 grid gap-4 lg:grid-cols-3">`, with a `lg:col-span-2` item for a wide card. Two-up from tablet:
`md:grid-cols-2`. Inside a card that splits text from a visual, use `grid gap-6 md:grid-cols-[minmax(0,1fr)_auto]`.

## Chips and badges

| Kind                      | Classes                                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| Tag chip (skills, topics) | `rounded-md border border-line bg-canvas/40 px-2 py-0.5 font-mono text-xs text-muted`          |
| Status badge ("Now")      | `rounded-full bg-accent/12 px-2 py-0.5 font-mono text-[0.6875rem]/4 font-semibold text-accent` |
| Outline badge (degree)    | `rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold text-accent ring-1 ring-accent/40` |

Chip lists use `flex flex-wrap gap-1.5`. When the chips are a real list, use `<ul>` with `<li class="rounded-md …">`, because the
fallback styles `li.rounded-md`.

## Buttons and links

| Kind                          | Classes                                                                                                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primary (solid pill)          | `inline-flex items-center gap-3 rounded-full bg-accent px-6 py-3 font-semibold text-canvas transition hover:bg-accent-hover`                                                          |
| Secondary (mono outline pill) | `rounded-full border border-line px-5 py-3 font-mono text-sm text-ink transition hover:border-accent/60 hover:text-accent`, content `<span class="text-accent">$</span> cat work.log` |
| Icon button                   | `flex size-11 items-center justify-center rounded-full text-ink transition hover:bg-elevated hover:text-accent` plus `aria-label`                                                     |
| Link in prose                 | `font-medium text-ink underline decoration-line underline-offset-4 transition hover:text-accent hover:decoration-accent`                                                              |
| Standalone link (in a card)   | `inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4`                                                                                              |
| Quiet link (footer)           | `inline-flex min-h-11 items-center gap-1.5 text-ink transition hover:text-accent`                                                                                                     |

Use one primary button per section at most. Group buttons with `flex flex-wrap items-center gap-x-4 gap-y-3`. If a button holds
a long unbreakable string, add `max-w-full wrap-anywhere` and give the icon `shrink-0`.

## Link-list rows (contact channels)

```html
<address class="not-italic overflow-hidden rounded-3xl border border-line bg-elevated print:break-inside-avoid">
    <p class="flex items-center justify-between border-b border-line px-5 py-2.5 font-mono text-xs text-muted print:hidden">
        <span>channels --list</span><span>4</span>
    </p>
    <ul class="divide-y divide-line">
        <li>
            <a class="group flex min-h-16 items-center gap-4 px-5 py-3 transition hover:bg-surface" href="…" rel="noopener" target="_blank">
                <span
                    class="grid size-10 shrink-0 place-items-center rounded-full bg-canvas text-ink ring-1 ring-line transition group-hover:text-accent group-hover:ring-accent/40"
                    ><svg class="size-4 …" aria-hidden="true">…</svg></span
                >
                <span class="min-w-0 flex-1">
                    <span class="block font-semibold text-ink">Label</span>
                    <span class="block truncate font-mono text-xs text-muted">detail</span>
                </span>
                <svg class="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent print:hidden" …>
                    ↗
                </svg>
            </a>
        </li>
    </ul>
</address>
```

`min-w-0 flex-1` plus `truncate` is what keeps a long URL from widening the row at 320 px.

## Disclosure (expand and collapse without JS)

Copy a work entry's `<details>` and `<summary>` class lists from `#experience ol` exactly. They carry the height transition
(`[interpolate-size:allow-keywords]`, `[&::details-content]:…`), reduced-motion overrides, print expansion, marker removal, and
forced-colors focus. Key parts:

- `<details name="group">` makes the group exclusive (one open at a time), natively.
- On the summary: `cursor-pointer list-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent
forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-2 forced-colors:focus-visible:-outline-offset-2
forced-colors:focus-visible:outline-[Highlight] [&::-webkit-details-marker]:hidden`.
- The chevron: `group-open:rotate-180 group-open:border-accent/50 group-open:text-accent … print:hidden`.
- Content that clips during the animation can hide overflow from page-level checks, so check open entries at 320 px with
  `--open=`.

## Code panel

Use this to present data as source code (the About card): line numbers in an `aria-hidden` `<ol>`, `<pre><code>` with
`text-keyword` for keywords, `text-string` for strings, and `text-accent` for numbers and types. The scroll wrapper is
`tabindex="0" role="region" aria-label="…" class="flex overflow-x-auto py-5 font-mono text-[0.6875rem]/6
focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:text-[0.8125rem]/7"`. Every line must
still read as true content, because screen readers read the code.

## Bullets

```html
<ul class="mt-4 space-y-1.5 text-sm text-muted">
    <li class="flex gap-2.5"><span class="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true"></span>Item text</li>
</ul>
```

## Meta row (footer style)

`flex flex-wrap items-center justify-between gap-x-6 gap-y-1 font-mono text-xs text-muted`. Hide secondary items below `md` with
`hidden md:block` rather than letting them wrap awkwardly.
