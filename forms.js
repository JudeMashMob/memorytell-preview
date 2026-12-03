document.addEventListener('submit',function(e){if(e.target.matches('.mt-review-form')){e.preventDefault();e.target.querySelector('[role=status]').textContent='Review form tested. No message was sent.';}});
(() => {
    const compact = window.matchMedia('(max-width: 1024px)');
    const menus = document.querySelectorAll('.mt-mobile-nav');
    const sync = () => {
        for (const button of document.querySelectorAll('.mt-form-slot input[type="submit"], .mt-form-slot .mt-review-form button[type="submit"]')) {
            const input = button.tagName === 'INPUT';
            const label = input ? button.value : button.textContent;
            if (label !== 'Submit' && !button.dataset.mtDefaultSubmit) continue;
            if (!button.dataset.mtDefaultSubmit) button.dataset.mtDefaultSubmit = label;
            const next = compact.matches ? 'Send enquiry' : button.dataset.mtDefaultSubmit;
            if (input) button.value = next;
            else button.textContent = next;
        }
        for (const menu of menus) menu.open = false;
    };
    for (const menu of menus) {
        menu.addEventListener('keydown', event => {
            if (event.key === 'Escape' && menu.open) {
                menu.open = false;
                menu.querySelector('summary').focus();
            }
        });
        menu.addEventListener('click', event => {
            if (event.target.closest('a')) menu.open = false;
        });
        document.addEventListener('click', event => {
            if (menu.open && !menu.contains(event.target)) menu.open = false;
        });
    }
    compact.addEventListener('change', sync);
    sync();
})();

(() => {
    if (document.body.classList.contains('elementor-editor-active')) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = window.matchMedia('(min-width: 1025px)');

    for (const video of document.querySelectorAll('.mt-hero-film[data-film-src]')) {
        const frame = video.closest('.mt-hero-photo');
        const hero = frame?.closest('.mt-hero');
        const poster = frame?.querySelector('img');
        if (!hero || !poster) continue;

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'mt-film-toggle';
        hero.append(button);
        let paused = reduced.matches || Boolean(navigator.connection?.saveData);
        let visible = false;
        let failed = false;
        let nextFrame = 0;
        let attempt = 0;

        function label() {
            button.textContent = video.paused ? 'Play film' : 'Pause film';
        }
        function position() {
            nextFrame = 0;
            const drift = Math.min(48, Math.max(0, -hero.getBoundingClientRect().top) * 0.12);
            frame.style.setProperty('--mt-film-y', drift.toFixed(2) + 'px');
        }
        function scroll() {
            if (!nextFrame) nextFrame = requestAnimationFrame(position);
        }
        function syncDrift() {
            window.removeEventListener('scroll', scroll);
            cancelAnimationFrame(nextFrame);
            nextFrame = 0;
            if (visible && !document.hidden && !video.paused && !reduced.matches && desktop.matches && video.hasAttribute('data-parallax')) {
                position();
                window.addEventListener('scroll', scroll, {passive:true});
            } else {
                frame.style.removeProperty('--mt-film-y');
            }
        }
        function sync() {
            const request = ++attempt;
            if (paused || failed || !visible || document.hidden) {
                video.pause();
                syncDrift();
                return;
            }
            if (!video.hasAttribute('src')) video.src = video.getAttribute('data-film-src');
            video.muted = true;
            video.play().catch(() => {
                if (request !== attempt) return;
                paused = true;
                label();
                syncDrift();
            });
        }
        button.addEventListener('click', () => {
            paused = !video.paused;
            sync();
        });
        video.addEventListener('playing', () => {
            video.hidden = false;
            label();
            syncDrift();
        });
        video.addEventListener('pause', () => { label(); syncDrift(); });
        video.addEventListener('error', () => {
            failed = true;
            video.hidden = button.hidden = true;
            sync();
        });
        reduced.addEventListener('change', () => {
            paused = reduced.matches || Boolean(navigator.connection?.saveData);
            if (reduced.matches) video.hidden = true;
            sync();
        });
        desktop.addEventListener('change', syncDrift);
        document.addEventListener('visibilitychange', sync);
        function crop() {
            video.style.objectPosition = getComputedStyle(poster).objectPosition;
        }
        new ResizeObserver(crop).observe(frame);
        new IntersectionObserver(entries => {
            visible = entries[0].isIntersecting;
            sync();
        }).observe(frame);
        crop();
        label();
    }
})();

/* The numbered artwork follows the actual ordered list in Elementor. */
(() => {
    if (document.body.classList.contains('elementor-editor-active')) return;
    for (const list of document.querySelectorAll('.mt-domain-list ol')) {
        const section = list.closest('.mt-pair');
        const rows = [...list.children].filter(row => row.tagName === 'LI');
        if (!section || !rows.length) continue;

        const track = document.createElement('div');
        track.className = 'mt-domain-track';
        const figure = document.createElement('div');
        figure.className = 'mt-domain-figure';
        figure.setAttribute('aria-hidden', 'true');
        const numeral = document.createElement('span');
        const name = document.createElement('span');
        numeral.className = 'mt-domain-digit';
        name.className = 'mt-domain-name';
        figure.append(numeral, name);
        list.before(track);
        track.append(figure, list);
        section.classList.add('mt-domain-section');

        let current = -1;
        let pending = false;
        function update() {
            pending = false;
            const rect = figure.getBoundingClientRect();
            const line = window.matchMedia('(min-width: 768px)').matches
                ? Math.min(window.innerHeight * 0.45, rect.top + rect.height * 0.65)
                : rect.bottom + Math.min(70, window.innerHeight * 0.1);
            let next = 0;
            for (let i = 1; i < rows.length; i++) {
                if (rows[i].getBoundingClientRect().top > line) break;
                next = i;
            }
            if (next === current) return;
            if (current >= 0) rows[current].removeAttribute('data-current');
            current = next;
            rows[next].setAttribute('data-current', '');
            numeral.textContent = String(next + 1);
            name.textContent = rows[next].textContent.trim();
        }
        function schedule() {
            if (!pending) { pending = true; requestAnimationFrame(update); }
        }
        update();
        new ResizeObserver(schedule).observe(track);
        new IntersectionObserver(([entry]) => {
            window.removeEventListener('scroll', schedule);
            if (entry.isIntersecting) window.addEventListener('scroll', schedule, {passive:true});
            schedule();
        }).observe(track);
        window.addEventListener('pageshow', schedule);
    }
})();
