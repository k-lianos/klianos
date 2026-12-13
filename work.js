const work = document.querySelector('#work');
const historyList = work.querySelector('#work-history');

// Keep native disclosures in the no-layer design and browsers without modal dialogs.
if (getComputedStyle(work).getPropertyValue('--color-canvas') && window.HTMLDialogElement?.prototype.showModal && window.ResizeObserver) {
    enhance();
}

function enhance() {
    const clone = id => work.querySelector(id).content.cloneNode(true);
    const view = clone('#career-map');
    const find = selector => view.querySelector(selector);
    const [filters, board] = view.querySelectorAll('[role=group]');
    const wires = board.querySelector('svg');
    const dock = find('[data-dock]');
    const sheet = find('dialog');
    const panel = find('#role-panel');
    const position = find('[role=status]');
    const symbol = find('[data-symbol]');
    const [previous, next, close] = panel.querySelectorAll('button');
    const scroller = find('[role=region]');
    const desktop = matchMedia('(min-width:64rem)');
    const all = filters.firstElementChild.textContent;
    const extra = document.createElement('button');
    const normalize = tag => (tag.startsWith('Angular ') ? 'Angular' : tag);
    // DOM and tab order stay newest first. Grid positions trace the path from the top right.
    const placements = [3, 2, 1, 4, 5, 6, 9, 8, 7];
    const roles = [...historyList.querySelectorAll('details')].map((entry, i) => {
        const [company, title, dates] = [...entry.querySelector('h3').children].map(el => el.textContent.trim());
        const name = company.split(/ — | \(/)[0];
        const tags = [...entry.querySelectorAll('li')].map(el => el.textContent.trim());
        const topics = [...entry.dataset.topics.split(' '), ...tags.map(normalize)];
        const years = [...new Set(dates.match(/\d{4}|Present/g))].join(' – ');
        const node = clone('#career-node').firstElementChild;
        const col = (placements[i] - 1) % 3;
        const cell = document.createElement('div');
        cell.style.setProperty('--order', placements[i]);
        cell.className = 'relative w-3/4 max-w-64 odd:justify-self-end sm:order-(--order) sm:w-full sm:max-w-none';
        const icon = node.querySelector('svg');
        icon.classList.add(entry.dataset.iconColor);
        icon.querySelector('path').setAttribute('d', entry.dataset.icon);
        if (i) node.querySelector('span').remove();
        node.querySelector('b').textContent = name;
        node.lastElementChild.textContent = years;
        const hint = document.createElement('span');
        hint.id = 'preview-' + i;
        hint.className =
            'absolute z-10 w-56 max-w-[125%] rounded-xl border border-accent/50 bg-surface p-3 text-left text-sm text-ink shadow-xl ' +
            (i >= 6 ? 'bottom-full ' : 'top-full ') +
            (i % 2 ? 'right-0 ' : 'left-0 ') +
            (col === 2 ? 'sm:right-0 sm:left-auto' : 'sm:left-0 sm:right-auto');
        hint.hidden = true;
        hint.textContent = title;
        const stack = document.createElement('span');
        stack.className = 'mt-1 block font-mono text-xs text-accent';
        stack.textContent = tags.join(' · ');
        hint.append(stack);
        node.setAttribute('aria-describedby', hint.id);
        cell.append(node, hint);
        board.append(cell);
        return { cell, node, icon, hint, company, name, title, dates, topics, entry };
    });

    let active = roles[0],
        matches = roles,
        filter = all,
        preview;
    let edges = [];

    function highlight(role) {
        preview = role;
        for (const item of roles) {
            item.hint.hidden = item !== role;
            const dim = item !== role && (!matches.includes(item) || (role && item !== active));
            item.icon.classList.toggle('opacity-60', Boolean(dim));
            item.node.classList.toggle('bg-surface!', Boolean(dim));
            item.node.classList.toggle('text-muted', Boolean(dim));
            item.cell.classList.toggle('z-10', item === role);
        }
        for (const { line, ends } of edges) {
            const hot = ends.includes(role) || ends.includes(active);
            line.setAttribute('class', hot ? 'stroke-accent' : filter === all ? 'stroke-muted/60' : 'stroke-accent/60');
        }
    }

    // Only remeasure on resize or filter changes. Paths start at the older role.
    function draw() {
        const points = matches.map(({ cell }) => ({
            x: cell.offsetLeft + cell.offsetWidth / 2,
            y: cell.offsetTop + cell.offsetHeight / 2,
            w: cell.offsetWidth / 2,
            h: cell.offsetHeight / 2,
        }));
        wires.replaceChildren();
        const svg = (tag, attrs) => {
            const el = document.createElementNS(wires.namespaceURI, tag);
            for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
            wires.append(el);
            return el;
        };
        edges = matches.slice(1).map((older, i) => {
            const a = points[i + 1],
                b = points[i];
            let x = a.x,
                y = a.y,
                u = b.x,
                v = b.y;
            let path;
            if (Math.abs(y - v) < 2 && Math.abs(x - u) < 4 * a.w) {
                const sign = Math.sign(u - x);
                x += sign * a.w;
                u -= sign * b.w;
                path = `M${x} ${y} H${u}`;
            } else if (Math.abs(y - v) < 2 || y - v > 4 * a.h) {
                // Skipped rows run along the outside rail. Cross a skipped column in the row gap.
                if (Math.abs(y - v) < 2) {
                    const shift = (y > board.clientHeight / 2 ? -1 : 1) * a.h;
                    y += shift;
                    v += shift;
                    path = `M${x} ${y} c0 ${shift * 0.55} ${u - x} ${shift * 0.55} ${u - x} 0`;
                } else {
                    const rail = x > board.clientWidth / 2 ? board.clientWidth - 8 : 8;
                    y -= a.h;
                    v += b.h;
                    path = `M${x} ${y} Q${x} ${y - 13} ${x + (rail - x) * 0.2} ${y - 13} H${rail} V${v + 13} H${u + (rail - u) * 0.2} ${v + 13} Q${u} ${v + 13} ${u} ${v}`;
                }
            } else {
                y -= a.h;
                v += b.h;
                const mid = (y + v) / 2;
                const bend = Math.abs(x - u) < 2 ? (x > board.clientWidth / 2 ? 20 : -20) : 0;
                path = `M${x} ${y} C${x + bend} ${mid} ${u + bend} ${mid} ${u} ${v}`;
            }
            const line = svg('path', { d: path });
            svg('path', {
                d: path,
                pathLength: 100,
                'stroke-dasharray': '7 93',
                'stroke-width': 3,
                class: 'animate-edge stroke-accent motion-reduce:hidden',
            });
            for (const [cx, cy] of [
                [x, y],
                [u, v],
            ])
                svg('circle', { cx, cy, r: 3, class: 'fill-canvas stroke-accent' });
            return { line, ends: [older, matches[i]] };
        });
        highlight(preview);
    }

    function select(role) {
        active = role;
        for (const item of roles) item.node.setAttribute('aria-pressed', item === active);
        position.textContent = `Role ${matches.indexOf(role) + 1} / ${matches.length}`;
        const announced = document.createElement('span');
        announced.className = 'sr-only';
        announced.textContent = ' · ' + role.name;
        position.append(announced);
        previous.disabled = next.disabled = matches.length === 1;
        symbol.setAttribute('d', role.entry.dataset.icon);
        const article = document.createElement('article');
        if (scroller.querySelector('h3')) article.className = 'animate-select';
        const content = role.entry.querySelector('div').cloneNode(true);
        content.className = 'space-y-4 pb-2';
        const location = content.querySelector('p');
        location.className = 'font-mono text-xs/5 text-muted';
        location.prepend(role.dates, document.createElement('br'));
        const rest = role.company.slice(role.name.length).replace(/^ — /, '');
        const heading = clone('#role-heading');
        const [name, company, title] = heading.children;
        name.textContent = role.name;
        if (rest) company.textContent = rest;
        else company.remove();
        title.textContent = role.title;
        article.append(heading);
        for (const li of content.querySelectorAll('li')) {
            const button = document.createElement('button');
            button.className =
                'min-h-11 rounded-md border border-line bg-elevated px-2 font-mono text-xs text-ink hover:border-accent/50 hover:text-accent aria-pressed:border-accent aria-pressed:text-accent';
            button.textContent = li.textContent.trim();
            button.setAttribute('aria-pressed', normalize(button.textContent) === filter);
            li.className = '';
            li.replaceChildren(button);
        }
        article.append(content);
        scroller.querySelector('article').replaceWith(article);
        scroller.scrollTop = 0;
        highlight();
    }

    function choose(topic, role = active) {
        filter = topic;
        matches = topic === all ? roles : roles.filter(item => item.topics.includes(topic));
        extra.remove();
        if (![...filters.children].some(b => b.textContent === topic)) {
            extra.textContent = topic;
            filters.append(extra);
        }
        for (const button of filters.children) button.setAttribute('aria-pressed', button.textContent === topic);
        work.querySelector('#role-count').textContent = matches.length + (matches.length === 1 ? ' role' : ' roles');
        select(matches.includes(role) ? role : matches[0]);
        draw();
    }

    filters.onclick = e => {
        if (e.target.matches('button')) choose(e.target.textContent);
    };
    scroller.onclick = e => {
        if (!e.target.matches('button')) return;
        const topic = normalize(e.target.textContent);
        if (sheet.open) sheet.close();
        choose(topic === filter ? all : topic);
        filters.querySelector('[aria-pressed=true]').focus({ preventScroll: desktop.matches });
    };
    const step = delta => select(matches[(matches.indexOf(active) + delta + matches.length) % matches.length]);
    previous.onclick = () => step(-1);
    next.onclick = () => step(1);
    close.onclick = () => sheet.close();
    // Restoring focus on Escape must not put a preview over the next touch target.
    sheet.onclose = () => highlight();
    for (const role of roles) {
        const { node } = role;
        role.cell.onpointerenter = e => {
            if (e.pointerType === 'mouse') highlight(role);
        };
        role.cell.onpointerleave = node.onblur = () => highlight();
        node.onfocus = () => {
            if (node.matches(':focus-visible')) highlight(role);
        };
        node.onclick = () => {
            if (matches.includes(role)) select(role);
            else choose(all, role);
            if (!desktop.matches) {
                sheet.showModal();
                close.focus();
            }
        };
    }
    // A pointer preview can be open while keyboard focus is elsewhere.
    document.addEventListener('keydown', e => {
        if (preview && e.key === 'Escape') highlight();
    });
    function layout() {
        if (sheet.open) sheet.close();
        (desktop.matches ? dock : sheet).append(panel);
        for (const { node } of roles) node.setAttribute('aria-haspopup', desktop.matches ? 'false' : 'dialog');
    }
    desktop.addEventListener('change', layout);
    layout();
    historyList.before(view);
    choose(all);
    new ResizeObserver(draw).observe(board);
    historyList.classList.add('hidden');
}
