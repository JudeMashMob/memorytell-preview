document.addEventListener('submit',function(e){if(e.target.matches('.mt-review-form')){e.preventDefault();e.target.querySelector('[role=status]').textContent='Review form tested. No message was sent.';}});
/* Mobile menu: a full-screen panel that fades in and out. */
(() => {
    for (const menu of document.querySelectorAll('.mt-mobile-nav')) {
        const summary = menu.querySelector('summary');
        menu.open = true;
        summary.setAttribute('aria-expanded', 'false');
        const setOpen = open => {
            menu.classList.toggle('is-open', open);
            summary.setAttribute('aria-expanded', String(open));
        };
        summary.addEventListener('click', event => {
            event.preventDefault();
            setOpen(!menu.classList.contains('is-open'));
        });
        menu.addEventListener('keydown', event => {
            if (event.key === 'Escape' && menu.classList.contains('is-open')) {
                setOpen(false);
                summary.focus();
            }
        });
        menu.addEventListener('click', event => {
            if (event.target.closest('nav a')) setOpen(false);
        });
    }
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

/* Build notes from Pete, 14 Dec 2026: sticky header, text reveals, floaty
   images and the footer that sits underneath the page. */
(() => {
    if (document.body.classList.contains('elementor-editor-active')) return;
    const root = document.documentElement;
    root.classList.add('mt-js');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wide = window.matchMedia('(min-width: 768px)');

    /* Sticky header. It moves out of the masthead so it can stay on screen. */
    const header = document.querySelector('.mt-header-slot');
    const hero = document.querySelector('.mt-hero');
    if (header) {
        document.body.prepend(header);
        header.classList.add('is-fixed');
        const stick = () => {
            // On phones the dark text block follows the photo, so the bar turns solid after the photo.
            const edge = (!wide.matches && hero?.querySelector('.mt-hero-photo')) || hero;
            const bottom = edge ? edge.getBoundingClientRect().bottom : 0;
            header.classList.toggle('is-stuck', bottom <= header.offsetHeight);
            root.style.setProperty('--mt-header-h', header.offsetHeight + 'px');
        };
        window.addEventListener('scroll', stick, {passive:true});
        window.addEventListener('resize', stick);
        stick();
    }

    /* Text fades up as it comes into view. */
    const textSelector = '.mt-quote-text, .mt-quote-credit, .mt-h1, .mt-h2, .mt-intro, .mt-hero-note, .mt-copy, .mt-footnote, .mt-caption, .mt-cta, .mt-contact-heading, .mt-contact-intro, .mt-single-copy > .elementor-widget, .mt-evidence-column > .elementor-widget';
    const texts = [...document.querySelectorAll(textSelector)].filter(el => !el.closest('.mt-responsive'));
    const reveal = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('is-in');
            reveal.unobserve(entry.target);
        }
    }, {rootMargin:'0px 0px -8% 0px'});
    for (const el of new Set(texts)) {
        const siblings = [...el.parentElement.children].filter(child => texts.includes(child));
        el.style.setProperty('--mt-delay', Math.min(siblings.indexOf(el), 4) * 0.08 + 's');
        el.classList.add('mt-reveal');
        reveal.observe(el);
    }

    /* Round images drift a little slower than the page. Where one picture holds
       several circles, each circle becomes its own layer with its own speed. */
    const movers = [];
    const shaped = '.mt-art-col:not(.mt-art-waveform):not(.mt-art-pathway):not(.mt-art-comparison):not(.mt-art-executive-function):not(.mt-art-screen) .mt-art';
    // Neighbouring pictures move at different speeds, which gives the pages some depth.
    const pace = {'mt-art-approach-portrait':0.04, 'mt-art-consultation':0.13, 'mt-art-at-home':0.07, 'mt-art-couple':0.1};
    for (const art of document.querySelectorAll(shaped)) {
        const name = Object.keys(pace).find(key => art.closest('.' + key));
        movers.push({el:art, rate:pace[name] ?? 0.08});
    }

    async function layer(art) {
        const img = art.querySelector('img');
        const mask = img && getComputedStyle(img).maskImage || img && getComputedStyle(img).webkitMaskImage || '';
        const url = mask.match(/url\("?([^")]+)"?\)/)?.[1];
        if (!url) return;
        const svg = new DOMParser().parseFromString(await (await fetch(url)).text(), 'image/svg+xml').documentElement;
        const circles = [...svg.querySelectorAll('circle')];
        if (circles.length < 2) return;
        const box = svg.getAttribute('viewBox');
        const holder = img.parentElement;
        holder.classList.add('mt-layered');
        // Circles later in the mask file sit on top. Each one sets its own speed, and its own photo if it needs one.
        circles.forEach(circle => {
            const one = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" preserveAspectRatio="none">${circle.outerHTML}</svg>`;
            const copy = img.cloneNode();
            copy.alt = '';
            if (circle.dataset.src) { copy.removeAttribute('srcset'); copy.src = circle.dataset.src; }
            copy.className = 'mt-layer';
            const ref = `url("data:image/svg+xml,${encodeURIComponent(one)}")`;
            copy.style.webkitMask = copy.style.mask = `${ref} center/100% 100% no-repeat`;
            holder.append(copy);
            movers.push({el:copy, rate:Number(circle.dataset.rate) || 0.08, layer:true});
        });
        img.style.opacity = '0'; // still there for screen readers
        const index = movers.findIndex(m => m.el === art);
        if (index >= 0) movers.splice(index, 1);
        schedule();
    }
    document.querySelectorAll(':is(.mt-art-voices,.mt-art-chuck-feeney,.mt-art-corrina-grimes) .mt-art').forEach(art => layer(art).catch(() => {}));

    let pending = false;
    function drift() {
        pending = false;
        const still = reduced.matches;
        const scale = wide.matches ? 1 : 0.6; // gentler on phones
        const middle = window.innerHeight / 2;
        for (const {el, rate, layer} of movers) {
            if (still) { el.style.removeProperty(layer ? 'transform' : '--mt-y'); continue; }
            const rect = (layer ? el.parentElement : el).getBoundingClientRect();
            if (rect.bottom < -200 || rect.top > window.innerHeight + 200) continue;
            const shift = (-(rect.top + rect.height / 2 - middle) * rate * scale).toFixed(1) + 'px';
            if (layer) el.style.transform = `translate3d(0, ${shift}, 0)`;
            else el.style.setProperty('--mt-y', shift);
        }
    }
    function schedule() {
        if (!pending) { pending = true; requestAnimationFrame(drift); }
    }
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    schedule();

    /* Contact form and footer sit underneath the page and are revealed as it lifts away.
       Only when they fit on screen; otherwise they scroll normally. */
    const footer = document.querySelector('.mt-footer-slot');
    if (footer) {
        function fit() {
            root.classList.remove('mt-footer-reveal');
            document.body.style.removeProperty('padding-bottom');
            const height = footer.offsetHeight;
            if (wide.matches && height < window.innerHeight - 40) {
                root.classList.add('mt-footer-reveal');
                document.body.style.paddingBottom = height + 'px';
            }
        }
        new ResizeObserver(fit).observe(footer);
        window.addEventListener('resize', fit);
        fit();
        // The contact link scrolls to the bottom, where the form is revealed.
        document.addEventListener('click', event => {
            const link = event.target.closest('a[href$="#contact"]');
            if (!link || !root.classList.contains('mt-footer-reveal')) return;
            event.preventDefault();
            window.scrollTo({top:document.documentElement.scrollHeight, behavior:reduced.matches ? 'auto' : 'smooth'});
            history.replaceState(null, '', '#contact');
        });
        if (location.hash === '#contact') window.addEventListener('load', () => window.scrollTo(0, document.documentElement.scrollHeight));
    }
})();
