async function scanFriends() {
    const filter = '__FILTER__';
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    const tab = () => [...document.querySelectorAll('[role="tab"]')].find(el =>
        el.offsetWidth && (el.id.toLowerCase().endsWith('-' + filter) ||
        el.innerText.trim().toLowerCase().replace(/\s+\d+$/, '') === filter));
    const rows = () => [...document.querySelectorAll(
        '[data-list-item-id^="people___"], [data-list-item-id^="friends___"], [class*="peopleListItem" i]'
    )].filter(el => el.offsetWidth && !el.closest('[aria-hidden="true"]'));
    const home = document.querySelector('a[href="/channels/@me"]');
    if (!tab() && home) home.click();
    let clicked = false;
    for (let i = 0; i < 40; i++) {
        const target = tab();
        if (target?.getAttribute('aria-selected') === 'true') break;
        if (target && !clicked) {
            target.click();
            clicked = true;
        }
        await sleep(75);
    }
    if (tab()?.getAttribute('aria-selected') !== 'true')
        throw new Error('Cannot verify Discord Friends tab: ' + filter);
    const found = new Map();
    let scroller;
    let initial;
    let complete = false;
    try {
        for (let step = 0; step < 40; step++) {
            const visible = rows();
            if (!visible.length) {
                if (document.querySelector('main [class*="emptyState"]')) {
                    complete = true;
                    break;
                }
                await sleep(75);
                continue;
            }
            if (!scroller) {
                scroller = visible[0].parentElement;
                while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowY))
                    scroller = scroller.parentElement;
                if (scroller) {
                    initial = scroller.scrollTop;
                    if (initial) {
                        scroller.scrollTop = 0;
                        await sleep(100);
                        continue;
                    }
                }
            }
            for (const el of visible) {
                const label = el.innerText.trim().split('\n')[0].trim();
                const username = el.querySelector('[class*="discriminator" i]')?.textContent?.trim();
                const id = el.getAttribute('data-list-item-id') || el.id || null;
                const key = username || id || label;
                if (label && !found.has(key))
                    found.set(key, {label, id, secondary_label: username || null, item_type:'friend'});
            }
            if (!scroller || scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) {
                complete = true;
                break;
            }
            if (found.size >= 200) break;
            scroller.scrollTop += Math.max(1, Math.floor(scroller.clientHeight * .8));
            await sleep(100);
        }
    } finally {
        if (scroller && initial !== undefined) scroller.scrollTop = initial;
    }
    return {items: [...found.values()].slice(0,200), total: found.size, complete};
}
