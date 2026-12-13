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
    const board = find('[role=group]');
    const wires = board.querySelector('svg');
    const dock = find('[data-dock]');
    const sheet = find('dialog');
    const panel = find('#role-panel');
    const position = find('[role=status]');
    const symbol = find('[data-symbol]');
    const [previous, next, close] = panel.querySelectorAll('button');
    const scroller = find('[role=region]');
    const desktop = matchMedia('(min-width:64rem)');
    // DOM and tab order stay newest first. Grid positions trace the path from the top right.
    const placements = [3, 2, 1, 4, 5, 6, 9, 8, 7];
    const roles = [...historyList.querySelectorAll('details')].map((entry, i) => {
        const [company, title, dates] = [...entry.querySelector('h3').children].map(el => el.textContent.trim());
        const name = company.split(/ — | \(/)[0];
        const tags = [...entry.querySelectorAll('li')].map(el => el.textContent.trim());
        const years = [...new Set(dates.match(/\d{4}|Present/g))].join(' – ');
        const node = clone('#career-node').firstElementChild;
        const col = (placements[i] - 1) % 3;
        const cell = document.createElement('div');
        cell.style.setProperty('--order', placements[i]);
        cell.className = 'relative w-[96%] odd:justify-self-end sm:order-(--order) sm:w-full sm:max-w-none';
        const icon = node.querySelector('svg');
        icon.classList.add(entry.dataset.iconColor);
        icon.querySelector('path').setAttribute('d', entry.dataset.icon);
        if (i) node.querySelector('span').remove();
        node.querySelector('b').textContent = name;
        node.querySelector('[data-years]').textContent = years;
        node.querySelector('[data-role-title]').textContent = title;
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
        return { cell, node, icon, hint, company, name, title, dates, entry };
    });

    let active = roles[0],
        preview;
    let edges = [];

    function highlight(role) {
        preview = role;
        for (const item of roles) {
            item.hint.hidden = item !== role;
            const dim = role && item !== role && item !== active;
            item.icon.classList.toggle('opacity-60', Boolean(dim));
            item.node.classList.toggle('bg-surface!', Boolean(dim));
            item.node.classList.toggle('text-muted', Boolean(dim));
            item.cell.classList.toggle('z-10', item === role);
        }
        for (const { line, ends } of edges) {
            const hot = ends.includes(role) || ends.includes(active);
            line.setAttribute('class', hot ? 'stroke-accent' : 'stroke-muted/60');
        }
    }

    // Paths start at the older role.
    function draw() {
        const points = roles.map(({ cell }) => ({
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
        edges = roles.slice(1).map((older, i) => {
            const a = points[i + 1],
                b = points[i];
            let x = a.x,
                y = a.y,
                u = b.x,
                v = b.y;
            let path;
            if (Math.abs(y - v) < 2) {
                const sign = Math.sign(u - x);
                x += sign * a.w;
                u -= sign * b.w;
                path = `M${x} ${y} H${u}`;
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
            return { line, ends: [older, roles[i]] };
        });
        highlight(preview);
    }

    function select(role) {
        active = role;
        for (const item of roles) item.node.setAttribute('aria-pressed', item === active);
        position.textContent = `Role ${roles.indexOf(role) + 1} / ${roles.length}`;
        const announced = document.createElement('span');
        announced.className = 'sr-only';
        announced.textContent = ' · ' + role.name;
        position.append(announced);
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
        article.append(heading, content);
        scroller.querySelector('article').replaceWith(article);
        scroller.scrollTop = 0;
        highlight();
    }

    const step = delta => select(roles[(roles.indexOf(active) + delta + roles.length) % roles.length]);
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
            select(role);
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
    const map = view.firstElementChild;
    const controls = work.querySelector('#work-view');
    const [timelineButton, mapButton] = controls.children;
    select(active);
    historyList.before(view);
    const observer = new ResizeObserver(draw);
    function switchView(showMap) {
        map.hidden = !showMap;
        historyList.classList.toggle('hidden', showMap);
        timelineButton.setAttribute('aria-pressed', !showMap);
        mapButton.setAttribute('aria-pressed', showMap);
        if (showMap) {
            observer.observe(board);
        } else {
            observer.disconnect();
        }
    }
    timelineButton.onclick = () => switchView(false);
    mapButton.onclick = () => switchView(true);
    switchView(true);
    controls.hidden = false;
}
