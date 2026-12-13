import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const OVERFLOW_WIDTHS = [320, 390, 768, 1280];
const NAV_HREFS = ['#about', '#expertise', '#work', '#education', '#contact'];

// ── Tier 2: geometry invariants ──────────────────────────────────────────────

for (const width of OVERFLOW_WIDTHS) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/');
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        expect(overflow, `scrollWidth > clientWidth at ${width}px`).toBe(false);
    });
}

test('sticky header stays at top after scrolling', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await page.waitForTimeout(100);
    const header = page.locator('header').first();
    const box = await header.boundingBox();
    expect(box).not.toBeNull();
    // Sticky: must stay near the top of the viewport even mid-page.
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeLessThanOrEqual(20);
    // All nav links must still be hit-testable.
    for (const link of await header.locator('nav a').all()) {
        await expect(link).toBeVisible();
    }
});

test('all nav links fully visible at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    expect(await page.locator('nav').evaluate(nav => nav.scrollWidth <= nav.clientWidth)).toBe(true);
    for (const href of NAV_HREFS) {
        const link = page.locator(`header nav a[href="${href}"]`);
        await expect(link).toBeVisible();
        const box = await link.boundingBox();
        // Link must be fully inside the viewport width.
        expect(box.x, `${href} link starts off-screen`).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, `${href} link overflows viewport`).toBeLessThanOrEqual(320 + 1);
    }
});

test('anchor scroll offset: section headings clear the sticky header', async ({ page }) => {
    await page.goto('/');

    // The header is sticky; its bottom edge is constant regardless of scroll position.
    const headerBottom = await page.evaluate(() => document.querySelector('header').getBoundingClientRect().bottom);

    for (const href of NAV_HREFS) {
        await page.click(`header nav a[href="${href}"]`);
        // Wait for smooth-scroll to settle (scroll-smooth is on <html>).
        await page.waitForTimeout(600);
        const id = href.slice(1);
        const sectionTop = await page.evaluate(id => document.getElementById(id).getBoundingClientRect().top, id);
        expect(sectionTop, `#${id} should start at or below the sticky header (bottom: ${headerBottom}px)`).toBeGreaterThanOrEqual(
            headerBottom - 5,
        );
    }
});

test('open work entries keep their content inside the entry at 320px', async ({ page }) => {
    await page.route('**/assets/*.js', route => route.abort());
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');

    // Each entry clips its expanded content for the open/close animation, so content that is too wide is cut off instead of
    // scrolling the page. Page overflow can't see that; compare the edges of each element, and of the text itself, with the entry's.
    const entries = page.locator('#work details');
    for (let i = 0; i < (await entries.count()); i++) {
        const entry = entries.nth(i);
        if (!(await entry.evaluate(el => el.open))) await entry.locator('summary').click();
        await expect(entry).toHaveJSProperty('open', true);
        const cutOff = await entry.evaluate(el => {
            const box = el.getBoundingClientRect();
            const outside = r => r.width > 0 && (r.left < box.left - 1 || r.right > box.right + 1);
            // Clipping by an overflow container inside the entry (screen-reader-only text, say) is intended.
            const clippedInside = node => {
                for (let a = node.parentElement; a && a !== el; a = a.parentElement)
                    if (getComputedStyle(a).overflowX !== 'visible') return true;
                return false;
            };
            const found = [];
            for (const root of [...el.children].filter(c => c.tagName !== 'SUMMARY')) {
                for (const child of [root, ...root.querySelectorAll('*')]) {
                    if (child.checkVisibility() && !clippedInside(child) && outside(child.getBoundingClientRect())) {
                        found.push(`<${child.tagName.toLowerCase()}> ${child.textContent.trim().slice(0, 40)}`);
                    }
                }
                // An unbreakable word overflows its element without widening the element's box, so measure the text too.
                const text = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
                for (let node = text.nextNode(); node; node = text.nextNode()) {
                    if (!node.textContent.trim() || !node.parentElement.checkVisibility() || clippedInside(node)) continue;
                    const range = document.createRange();
                    range.selectNodeContents(node);
                    if ([...range.getClientRects()].some(outside)) found.push(`text "${node.textContent.trim().slice(0, 40)}"`);
                }
            }
            return found;
        });
        expect(cutOff, `content cut off in work entry ${i + 1}`).toEqual([]);
    }
});

// Text that is laid out but can't be seen, because it or an ancestor has opacity 0 or visibility: hidden. Playwright's
// toBeVisible() counts opacity 0 as visible, so it can't catch a resting state that only an animation would have revealed.
function invisibleText(page) {
    return page.evaluate(() =>
        [...document.body.querySelectorAll('*')]
            .filter(el => [...el.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim()))
            .filter(el => el.checkVisibility() && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
            .filter(el => !el.closest('[aria-hidden="true"]'))
            .map(el => `<${el.tagName.toLowerCase()}> ${el.textContent.trim().slice(0, 40)}`),
    );
}

test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    for (const width of [320, 1280]) {
        test(`no text left invisible and no overflow at ${width}px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/');
            expect(await invisibleText(page)).toEqual([]);
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
            expect(overflow, `scrollWidth > clientWidth at ${width}px`).toBe(false);
        });
    }
});

test('print: every work entry expanded and no text left invisible', async ({ page }) => {
    await page.emulateMedia({ media: 'print' });
    await page.goto('/');
    expect(await invisibleText(page)).toEqual([]);

    // A collapsed entry either skips rendering its content or clips it to zero height, so the content sticks out of the entry.
    const collapsed = await page.locator('#work details').evaluateAll(entries =>
        entries
            .map((entry, i) => ({
                i,
                box: entry.getBoundingClientRect(),
                content: [...entry.children].filter(c => c.tagName !== 'SUMMARY'),
            }))
            .filter(({ box, content }) => content.some(c => !c.checkVisibility() || c.getBoundingClientRect().bottom > box.bottom + 1))
            .map(({ i }) => `work entry ${i + 1}`),
    );
    expect(collapsed).toEqual([]);
});

// ── Tier 3: accessibility ─────────────────────────────────────────────────────

// The reviewed exceptions in ACCESSIBILITY.md, each limited to one rule and the elements it names.
const DISCLOSURE_SUMMARIES = '#work summary';
const FOCUSABLE =
    'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])';

async function axeViolations(page, scope) {
    const scan = () => (scope ? new AxeBuilder({ page }).include(scope) : new AxeBuilder({ page }));
    // The enhanced panel has no reviewed exceptions, so run every rule in one scan.
    const scans =
        scope === '#role-panel'
            ? [scan()]
            : [
                  scan().disableRules(['label-content-name-mismatch']),
                  scan().withRules(['label-content-name-mismatch']).exclude(DISCLOSURE_SUMMARIES),
              ];
    const violations = [];
    for (const builder of scans) violations.push(...(await builder.analyze()).violations);
    return violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`);
}

test.describe('accessibility', () => {
    // Elements rest at their final colors, so contrast is measured after the fade-in, not during it.
    test.use({ reducedMotion: 'reduce' });

    for (const width of [320, 1280]) {
        test(`no axe violations at ${width}px with each work entry open`, async ({ page }) => {
            test.slow(); // Two axe passes per disclosure, across nine entries.
            await page.route('**/assets/*.js', route => route.abort());
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/');
            expect(await axeViolations(page), 'whole page').toEqual([]);

            const entries = page.locator('#work details');
            for (let i = 0; i < (await entries.count()); i++) {
                const entry = entries.nth(i);
                if (!(await entry.evaluate(el => el.open))) await entry.locator('summary').click();
                await expect(entry).toHaveJSProperty('open', true);
                expect(await axeViolations(page, '#work details[open]'), `work entry ${i + 1}`).toEqual([]);
            }
        });
    }

    // axe only marks this for manual review, which the scans above do not fail on.
    test('nothing inside aria-hidden is focusable', async ({ page }) => {
        await page.goto('/');
        await expect(page.locator(`[aria-hidden="true"] :is(${FOCUSABLE}), [aria-hidden="true"]:is(${FOCUSABLE})`)).toHaveCount(0);
    });
});

test.describe('career map', () => {
    test.use({ reducedMotion: 'reduce' });

    test('keyboard previews and role navigation keep the map in place', async ({ page }) => {
        await page.goto('/#work');
        const board = page.getByRole('group', { name: 'Career map' });
        const nodes = board.getByRole('button');
        const panel = page.locator('#role-panel');
        const selected = board.locator('[aria-pressed=true]');
        await expect(nodes).toHaveCount(9);
        await expect(selected).toContainText('Vimachem');
        await expect(board.locator('svg > path[pathLength]')).toHaveCount(8);
        await nodes.first().focus();
        await page.keyboard.press('Tab');
        await expect(nodes.nth(1)).toBeFocused();
        await expect(nodes.nth(1)).toHaveAccessibleDescription(/Software Architect.*IndexedDB/);
        await expect(board.getByText(/IndexedDB/)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(board.getByText(/IndexedDB/)).toBeHidden();
        await page.keyboard.press('Enter');
        await expect(panel).toContainText('Senior Software Engineer, 2019–2022');
        const geometry = () => board.evaluate(el => [el.offsetTop, el.offsetWidth, el.offsetHeight]);
        const box = await geometry();
        const scroll = await page.evaluate(() => window.scrollY);
        await panel.getByLabel('Next role').click();
        expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
        await expect(selected).toContainText('Blueground');
        await expect(panel).toContainText('Role 3 / 9');
        await panel.getByLabel('Previous role').click();
        await expect(panel).toContainText('KEYES');
        await expect(panel.getByText('IndexedDB', { exact: true })).toBeVisible();
        await expect(panel.locator('article button')).toHaveCount(0);
        await panel.getByLabel('Previous role').click();
        await panel.getByLabel('Previous role').click();
        await expect(selected).toContainText('ALEYU');
        await expect(panel.getByRole('link')).toHaveAttribute(
            'href',
            await page.locator('#work-history details').last().locator('a').getAttribute('href'),
        );
        expect(await geometry()).toEqual(box);
        await page.getByRole('button', { name: 'Timeline' }).click();
        await expect(board).toBeHidden();
        await expect(page.locator('#work-history summary:visible')).toHaveCount(9);
        await page.getByRole('button', { name: 'Interactive map' }).click();
        await expect(selected).toContainText('ALEYU');
        expect(await board.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    });

    for (const width of [320, 768, 1280]) {
        test(`all roles readable and accessible at ${width}px`, async ({ page }) => {
            test.slow(width !== 768, 'Scan each role with axe');
            await page.setViewportSize({ width, height: 800 });
            await page.goto('/#work');
            expect(await axeViolations(page)).toEqual([]);
            const panel = page.locator('#role-panel');
            await expect(page.getByRole('button', { name: 'Interactive map' })).toHaveAttribute('aria-pressed', 'true');
            await expect(page.locator('#work-history')).toBeHidden();
            const board = page.getByRole('group', { name: 'Career map' });
            const first = board.getByRole('button').first();
            await first.click();
            for (const entry of await page.locator('#work-history details').all()) {
                await expect(panel).toContainText(await entry.locator('div > div').innerText());
                expect(await panel.getByRole('region').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
                if (width !== 768) expect(await axeViolations(page, '#role-panel')).toEqual([]);
                await panel.getByLabel('Next role').click();
            }
            if (width < 1024) {
                await page.keyboard.press('Escape');
                await expect(first).toBeFocused();
                await expect(board.getByText(/Frontend architecture · Build tooling/)).toBeHidden();
                await board.getByRole('button').nth(1).click();
                await expect(panel.getByText('Angular 6 → 21', { exact: true })).toBeVisible();
                await panel.getByLabel('Close role details').click();
                await expect(page.getByRole('dialog')).toBeHidden();
                await expect(board.getByRole('button').nth(1)).toBeFocused();
            }
        });
    }

    test('all roles and links remain available without JavaScript', async ({ browser }) => {
        const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
        await page.goto('/#work');
        const entries = page.locator('#work details');
        await expect(entries).toHaveCount(9);
        for (const entry of await entries.all()) {
            if (!(await entry.evaluate(el => el.open))) await entry.locator('summary').click();
            await expect(entry.locator('div > div')).toBeVisible();
            for (const link of await entry.locator('a').all()) await expect(link).toBeVisible();
        }
        await page.close();
    });
});

test.describe('education', () => {
    test('print includes both universities regardless of selection', async ({ page }) => {
        await page.goto('/#education');
        await page.locator('[data-city=London]').click();
        await page.emulateMedia({ media: 'print' });
        await expect(page.locator('#education a:visible')).toHaveCount(2);
        await expect(page.locator('[data-train]')).toBeHidden();
    });
    test('both university links and supporting lists work without JavaScript', async ({ browser }) => {
        const page = await browser.newPage({ javaScriptEnabled: false });
        await page.goto('/#education');
        const section = page.locator('#education');
        await expect(section.locator('a:visible')).toHaveCount(2);
        await expect(section.locator('li:visible')).toHaveCount(6);
        await expect(section.locator('[data-city]:visible')).toHaveCount(2);
        await page.close();
    });
});

for (const width of OVERFLOW_WIDTHS) {
    test(`education selections preserve geometry and localize only their section at ${width}px`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/#education');
        const section = page.locator('#education');
        const [liverpool, london] = await section.locator('[data-city]').all();
        const train = section.locator('[data-train] img');
        const university = section.locator('[aria-current=true] a');
        await expect(section.locator('a:visible')).toHaveCount(2);
        const outside = () => page.locator('header, #about, #expertise, #work, #contact, footer').allTextContents();
        const original = await outside();
        await expect(liverpool).toHaveAttribute('aria-pressed', 'true');
        await expect(university).toHaveAttribute('href', 'https://www.liverpool.ac.uk/');
        await expect(section.locator('[data-locale=en]')).toHaveAttribute('aria-pressed', 'true');
        await page.evaluate(() => document.fonts.ready);
        const box = () => section.locator('[data-universities]').evaluate(el => [el.offsetWidth, el.offsetHeight]);
        const originalBox = await box();
        const position = () =>
            train.evaluate((el, vertical) => {
                const rect = el.getBoundingClientRect(),
                    scene = el.closest('[data-rail]').getBoundingClientRect();
                return vertical ? (rect.y + rect.height / 2 - scene.y) / scene.height : (rect.x + rect.width / 2 - scene.x) / scene.width;
            }, width < 681);
        expect(await position()).toBeCloseTo(0.25);
        await london.hover();
        await london.focus();
        await expect(liverpool).toHaveAttribute('aria-pressed', 'true');
        await london.press('Enter');
        expect(await position()).toBeCloseTo(0.75);
        expect(await box()).toEqual(originalBox);
        await expect(university).toHaveAttribute('href', 'https://www.lse.ac.uk/');
        await expect(section.locator('a:visible')).toHaveCount(2);
        for (const [locale, heading] of [
            ['el', 'Εκπαίδευση'],
            ['fr', 'Formation'],
            ['en', 'Education'],
        ]) {
            await section.locator('[data-locale=' + locale + ']').press('Space');
            await expect(section).toHaveAttribute('lang', locale);
            await expect(section.locator('h2')).toHaveText(heading);
            await expect(london).toHaveAttribute('aria-pressed', 'true');
            expect(await position()).toBeCloseTo(0.75);
            expect(
                await section.evaluate(el =>
                    [...el.querySelectorAll('button, li')].every(node => node.scrollWidth <= node.clientWidth + 1),
                ),
            ).toBe(true);
        }
        expect(await outside()).toEqual(original);
        await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
        await liverpool.click();
        expect(await position()).toBeCloseTo(0.25);
        if (width === 320 || width === 1280) expect(await axeViolations(page, '#education')).toEqual([]);
    });
}

test('the train travels only on a city change and medals stay still', async ({ page }) => {
    await page.goto('/#education');
    const section = page.locator('#education');
    const train = section.locator('[data-train]');
    for (const city of ['London', 'Liverpool']) {
        await section.locator('[data-city=' + city + ']').click();
        const motion = await train.evaluate(el => el.getAnimations().map(a => a.effect.getTiming().duration));
        expect(motion).toEqual([1650]);
        await train.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    }
    await section.locator('[data-locale=el]').click();
    expect(await train.evaluate(el => el.getAnimations().length)).toBe(0);
    for (const medal of await section.locator('li img').all()) {
        await medal.hover();
        expect(await medal.evaluate(el => el.closest('li').getAnimations({ subtree: true }).length)).toBe(0);
    }
});

test('phone visitors can scan roles before tapping and read the profile without sideways scrolling', async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('figure img')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('main a[href^="mailto:"]').first()).toBeInViewport({ ratio: 1 });
    for (const card of await page.locator('#expertise > div > ul > li').all()) {
        await expect(card.getByText(/^services\//)).toBeVisible();
        const example = card.locator('div[aria-hidden="true"] > .bg-canvas');
        await expect(example).toBeVisible();
        expect(await example.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await page.locator('nav a[href="#work"]').tap();
    const nodes = page.getByRole('group', { name: 'Career map' }).getByRole('button');
    for (const [i, title] of (await page.locator('#work-history [id$="-role"]').allTextContents()).entries()) {
        await expect(nodes.nth(i).getByText(title.trim(), { exact: true })).toBeVisible();
    }
    await nodes.nth(1).tap();
    await page.getByRole('button', { name: 'Close role details' }).tap();
    await expect(nodes.nth(1)).toBeFocused();
    expect(await page.locator('#about [role=region]').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.close();
});
