#!/usr/bin/env node
/*
 * Visual verification for a change to the klianos page.
 *
 * Serves the built dist/ (run `npm run build` first) and a fallback copy of it on their own ports (not 4173, so `npm test` can
 * still start its server), then writes screenshots and an overflow report:
 *
 *   modern-<w>.png          full page at 320, 390, 768, 1280
 *   reduced-<w>.png         full page with prefers-reduced-motion at 320 and 1280
 *   print-1280.png          full page with print media emulated
 *   fallback-<w>.png        the no-@layer fallback, simulated, at 320 and 1280
 *   *-<w>-section.png       the same, cropped to --selector, when one is given
 *   report.txt              horizontal overflow per run, plus elements wider than the viewport
 *
 * The fallback run is a SIMULATION: the built CSS with every @layer block removed and the
 * `@supports not (all:revert-layer)` gate forced on. It approximates an old engine; it does not prove one.
 *
 * Usage (from the repo root or a worktree of it):
 *   node .agents/skills/klianos-design-system/scripts/screens.mjs [--out=<dir>] [--selector=<css>] [--open=<css>]
 *
 *   --out       where to write images (default: tmp/screens)
 *   --selector  element to crop extra screenshots to, e.g. '#contact'
 *   --open      a <details> selector to open before capturing, e.g. '#experience details' (all matches open, even in a name= group)
 */
import { chromium } from '@playwright/test';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';

const args = Object.fromEntries(
    process.argv.slice(2).map(a => {
        const [k, ...v] = a.replace(/^--/, '').split('=');
        return [k, v.join('=') || true];
    }),
);
const root = process.cwd();
const dist = join(root, 'dist');
const out = resolve(root, args.out || 'tmp/screens');
const selector = typeof args.selector === 'string' ? args.selector : null;
const openSel = typeof args.open === 'string' ? args.open : null;

if (!existsSync(join(dist, 'index.html'))) {
    console.error('dist/index.html not found. Run `npm run build` first.');
    process.exit(1);
}
mkdirSync(out, { recursive: true });

// ── Fallback copy: strip every @layer, force the gate on ──────────────────────
function stripLayers(css) {
    let res = '';
    let i = 0;
    while (i < css.length) {
        const at = css.indexOf('@layer', i);
        if (at === -1) {
            res += css.slice(i);
            break;
        }
        res += css.slice(i, at);
        let j = at + 6;
        while (j < css.length && css[j] !== '{' && css[j] !== ';') j++;
        if (css[j] === ';') {
            i = j + 1;
            continue;
        }
        let depth = 0;
        for (; j < css.length; j++) {
            const c = css[j];
            if (c === '"' || c === "'") {
                const end = css.indexOf(c, j + 1);
                j = end === -1 ? css.length : end;
            } else if (c === '{') depth++;
            else if (c === '}' && --depth === 0) break;
        }
        i = j + 1;
    }
    return res;
}

const fbDir = join(tmpdir(), `klianos-fallback-${process.pid}`);
rmSync(fbDir, { recursive: true, force: true });
cpSync(dist, fbDir, { recursive: true });
let gateFound = false;
for (const f of readdirSync(join(fbDir, 'assets')).filter(f => f.endsWith('.css'))) {
    const p = join(fbDir, 'assets', f);
    let css = readFileSync(p, 'utf8');
    gateFound ||= /@supports\s+not\s+\(all:\s*revert-layer\)/.test(css);
    css = stripLayers(css).replace(/@supports\s+not\s+\(all:\s*revert-layer\)/g, '@supports (display:block)');
    writeFileSync(p, css);
}

// ── Static servers ────────────────────────────────────────────────────────────
const types = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
    '.webmanifest': 'application/manifest+json',
    '.json': 'application/json',
    '.txt': 'text/plain',
    '.xml': 'application/xml',
};
function serve(dir) {
    const server = createServer((req, res) => {
        const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        let file = normalize(join(dir, path));
        if (!file.startsWith(dir)) return res.writeHead(403).end();
        if (path.endsWith('/')) file = join(file, 'index.html');
        if (!existsSync(file)) return res.writeHead(404).end();
        res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
        res.end(readFileSync(file));
    });
    return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}
const modernSrv = await serve(dist);
const fallbackSrv = await serve(fbDir);
const url = s => `http://127.0.0.1:${s.address().port}/`;

// ── Captures ──────────────────────────────────────────────────────────────────
const report = [];
const browser = await chromium.launch();

async function capture(name, srv, width, { reducedMotion = 'no-preference', media = 'screen' } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion });
    const page = await ctx.newPage();
    await page.emulateMedia({ media });
    await page.goto(url(srv), { waitUntil: 'networkidle' });
    // Drop `name` first: in an exclusive <details name> group the browser would keep only the last one open.
    if (openSel)
        await page.$$eval(openSel, els =>
            els.forEach(e => {
                e.removeAttribute('name');
                e.open = true;
            }),
        );
    // Let entrance animations (0.8s rise) and disclosure transitions settle.
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const wide = [];
        for (const el of document.querySelectorAll('body *')) {
            const r = el.getBoundingClientRect();
            if (r.width && (r.right > vw + 1 || r.left < -1)) {
                // Skip children of something already listed, and elements clipped by an overflow container.
                let p = el.parentElement,
                    clipped = false;
                while (p && p !== document.body) {
                    const o = getComputedStyle(p).overflowX;
                    if (o !== 'visible') {
                        clipped = true;
                        break;
                    }
                    p = p.parentElement;
                }
                if (!clipped && !wide.some(w => w.el.contains(el)))
                    wide.push({
                        el,
                        d: `${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 4).join('.')} → right ${Math.round(r.right)}`,
                    });
            }
        }
        return {
            overflow: document.documentElement.scrollWidth > vw,
            scrollWidth: document.documentElement.scrollWidth,
            vw,
            wide: wide.slice(0, 8).map(w => w.d),
        };
    });
    report.push(
        `${name.padEnd(16)} ${info.overflow ? `OVERFLOW (scrollWidth ${info.scrollWidth} > ${info.vw})` : 'no horizontal overflow'}` +
            (info.wide.length ? `\n    unclipped elements past the viewport edge:\n      ${info.wide.join('\n      ')}` : ''),
    );
    await page.screenshot({ path: join(out, `${name}.png`), fullPage: true });
    if (selector) {
        const el = await page.$(selector);
        // The sticky header and scroll bar would sit on top of the scrolled-to element; hide them for the crop only.
        if (el) await page.addStyleTag({ content: 'body > header, body > .fixed { visibility: hidden !important; }' });
        if (el) await el.screenshot({ path: join(out, `${name}-section.png`) });
        else report.push(`    selector ${selector} not found in ${name}`);
    }
    await ctx.close();
}

for (const w of [320, 390, 768, 1280]) await capture(`modern-${w}`, modernSrv, w);
for (const w of [320, 1280]) await capture(`reduced-${w}`, modernSrv, w, { reducedMotion: 'reduce' });
await capture('print-1280', modernSrv, 1280, { media: 'print' });
for (const w of [320, 1280]) await capture(`fallback-${w}`, fallbackSrv, w);

await browser.close();
modernSrv.close();
fallbackSrv.close();
rmSync(fbDir, { recursive: true, force: true });

if (!gateFound) report.unshift('WARNING: the @supports not (all:revert-layer) gate was not found in the built CSS.');
report.push('', 'fallback-* images are a simulation (layers stripped, gate forced on), not proof of old-browser behavior.');
writeFileSync(join(out, 'report.txt'), report.join('\n') + '\n');
console.log(report.join('\n'));
console.log(`\nScreenshots in ${out}`);
