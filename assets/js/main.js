/* =========================================================
   Tropicana Travel – landing page interactions
   Requires: GSAP 3 + ScrollTrigger, svg-data.js
   ========================================================= */
(function () {
    'use strict';

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
    // text from lang/<code>.json (see i18n.js); falls back to the given English string
    const t = (key, fallback) => (window.I18N ? window.I18N.t(key, fallback) : fallback);

    /* ---------- 0. Inject inline SVGs (so their inner paths can be animated) ---------- */
    const SVG = window.SVG_DATA || {};
    $$('[data-svg]').forEach((el) => {
        const markup = SVG[el.dataset.svg];
        if (markup) el.innerHTML = markup;
    });

    if (hasGsap) gsap.registerPlugin(ScrollTrigger);

    /* =====================================================
       1. LOADER – svg-animation 3d : coin toss
       ===================================================== */
    const loader = $('#loader');
    const coin = $('#loaderCoin');
    const coinShadow = $('#loaderShadow');
    let introPlayed = false;

    function finishLoading() {
        document.body.classList.remove('is-loading');
        if (loader) loader.remove();
        playIntro();
    }

    function runLoader() {
        const skip = /[?&]noloader\b/.test(location.search);
        if (!loader || !hasGsap || reduceMotion || skip) { finishLoading(); return; }

        // Build coin thickness: stacked edge discs along Z
        const edge = $('.coin__edge', coin);
        const depth = 12;
        for (let i = 1; i < depth; i++) {
            const e = edge.cloneNode();
            e.style.transform = `translateZ(${i - depth / 2}px)`;
            coin.insertBefore(e, edge);
        }
        edge.style.transform = `translateZ(${depth / 2 - 1}px)`;

        // ready = hero image decoded + web fonts ready (capped), NOT window.load (which waits for every image)
        let loaded = false;
        const heroImg = $('.hero__bg');
        const heroReady = heroImg && !heroImg.complete
            ? new Promise((res) => { heroImg.addEventListener('load', res, { once: true }); heroImg.addEventListener('error', res, { once: true }); })
            : Promise.resolve();
        const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
        Promise.race([Promise.all([heroReady, fontsReady]), new Promise((res) => setTimeout(res, 2500))])
            .then(() => { loaded = true; });
        const minTime = 1100;
        const start = performance.now();

        gsap.set(coin, { transformPerspective: 900, rotationX: 0, y: 0 });

        const toss = () => {
            const tl = gsap.timeline({
                onComplete: () => {
                    const ready = loaded && performance.now() - start > minTime;
                    if (!ready) { toss(); return; }
                    land();
                }
            });
            tl.to(coin, { y: -150, duration: 0.55, ease: 'power2.out' }, 0)
                .to(coin, { y: 0, duration: 0.55, ease: 'power2.in' }, 0.55)
                .to(coin, { rotationX: '+=720', duration: 1.1, ease: 'none' }, 0)
                .to(coinShadow, { scale: 0.45, opacity: 0.35, duration: 0.55, ease: 'power2.out' }, 0)
                .to(coinShadow, { scale: 1, opacity: 1, duration: 0.55, ease: 'power2.in' }, 0.55);
        };

        // the toss always ends on the front face (rotationX multiple of 360);
        // the final flip adds 180° so the coin lands - and zooms - on the LOGO face (back face).
        const land = () => {
            gsap.timeline({ onComplete: finishLoading })
                .to(coin, { y: -70, rotationX: '+=180', duration: 0.45, ease: 'power2.out' })
                .to(coin, { y: 0, duration: 0.4, ease: 'bounce.out' })
                .to(coinShadow, { scale: 0.7, opacity: 0.6, duration: 0.45, ease: 'power2.out' }, 0)
                .to(coinShadow, { scale: 1, opacity: 1, duration: 0.4, ease: 'power2.in' }, 0.45)
                .to(coin, { scale: 1.2, duration: 0.45, ease: 'back.out(2)' }, '+=0.25')
                .to(coinShadow, { opacity: 0, duration: 0.3 }, '<')
                .to('.loader__text', { autoAlpha: 0, y: 10, duration: 0.3 }, '<')
                .to(coin, { scale: 16, duration: 0.7, ease: 'power3.in' }, '+=0.15')
                .to(coin, { opacity: 0, duration: 0.3, ease: 'none' }, '-=0.3')
                .to(loader, { autoAlpha: 0, duration: 0.45 }, '-=0.35');
        };

        toss();
        // Safety net
        setTimeout(() => { if (document.body.classList.contains('is-loading')) finishLoading(); }, 7000);
    }

    /* =====================================================
       2. HEADER – scroll state, mobile menu, active link
       ===================================================== */
    const header = $('#siteHeader');
    const navToggle = $('#navToggle');
    const nav = $('#mainNav');

    const setHeaderH = () => document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
    const onScroll = () => {
        const was = header.classList.contains('is-scrolled');
        const now = window.scrollY > 40;
        if (was !== now) header.classList.toggle('is-scrolled', now);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', setHeaderH);
    header.addEventListener('transitionend', setHeaderH);
    onScroll();
    setHeaderH();

    const setMenu = (open) => {
        nav.classList.toggle('is-open', open);
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.setAttribute('aria-label', open ? t('nav.close', 'Close menu') : t('nav.open', 'Open menu'));
    };
    navToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        setMenu(!nav.classList.contains('is-open'));
    });
    $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('click', (e) => {
        if (nav.classList.contains('is-open') && !nav.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false); });
    window.matchMedia('(min-width: 1101px)').addEventListener('change', () => setMenu(false));

    const navLinks = $$('.main-nav__item');
    const setActive = (id) => navLinks.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === '#' + id));
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); });
        }, { rootMargin: '-45% 0px -50% 0px' });
        ['overview', 'itinerary', 'why-us', 'testimonial'].forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });
    }

    /* =====================================================
       3. HERO h1 glow – gradient follows pointer
       ===================================================== */
    const glow = $('.hero-glow');
    const hero = $('.hero');
    if (glow && hero && !reduceMotion) {
        hero.addEventListener('pointermove', (e) => {
            const r = glow.getBoundingClientRect();
            const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
            const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
            glow.style.setProperty('--gradient-x', x.toFixed(2) + '%');
            glow.style.setProperty('--gradient-y', y.toFixed(2) + '%');
        });
        hero.addEventListener('pointerleave', () => {
            glow.style.removeProperty('--gradient-x');
            glow.style.removeProperty('--gradient-y');
        });
    }

    /* =====================================================
       4. INTRO after loader
       ===================================================== */
    function playIntro() {
        if (introPlayed) return;
        introPlayed = true;
        if (!hasGsap || reduceMotion) return;

        gsap.timeline()
            .from('.hero__bg', { scale: 1.15, duration: 2.2, ease: 'power3.out' }, 0)
            .from(window.matchMedia('(min-width: 1101px)').matches ? '.site-header__inner > *' : '.logo, .nav-toggle',
                { y: -30, autoAlpha: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out', clearProps: 'transform,opacity,visibility' }, 0.1)
            .from('.hero__eyebrow', { y: 30, duration: 0.8, ease: 'power3.out' }, 0.3)
            .from('.hero__h1', { y: 50, duration: 1, ease: 'power3.out' }, 0.4)
            .from('.hero__badges li', { scale: 0, autoAlpha: 0, stagger: 0.12, duration: 0.6, ease: 'back.out(2)' }, 0.6)
            .from('.intro__media', { y: 80, autoAlpha: 0, duration: 1.1, ease: 'power3.out' }, 0.5);
    }

    if (!hasGsap || reduceMotion) {
        document.documentElement.classList.add('no-gsap');
        finishLoading();
        initNonGsap();
        return;
    }

    /* =====================================================
       5. line-img-one / line-img-two – sequential reveal on scroll
       ===================================================== */
    const mm = gsap.matchMedia();
    const colOne = $$('.line-img-one .img-item');
    const colTwo = $$('.line-img-two .img-item');
    // order: L1, R1, L2, R2, L3, R3
    const sequence = [];
    for (let i = 0; i < Math.max(colOne.length, colTwo.length); i++) {
        if (colOne[i]) sequence.push(colOne[i]);
        if (colTwo[i]) sequence.push(colTwo[i]);
    }

    // every image gets its own entry: side, rotation direction, pivot and clip direction
    const ENTRIES = [
        { x: -90, y: 60, rotation: -18, origin: '0% 100%', clip: 'inset(0% 100% 0% 0%)' },   // L1  ↺ from left
        { x: 90, y: 60, rotation: 18, origin: '100% 100%', clip: 'inset(0% 0% 0% 100%)' },   // R1  ↻ from right
        { x: -40, y: 140, rotation: 14, origin: '100% 0%', clip: 'inset(100% 0% 0% 0%)' },   // L2  ↻ from below
        { x: 40, y: -100, rotation: -14, origin: '0% 0%', clip: 'inset(0% 0% 100% 0%)' },    // R2  ↺ from above
        { x: -110, y: 0, rotation: 24, rotationY: -40, origin: '50% 50%', clip: 'inset(0% 0% 0% 100%)' }, // L3 spin-in
        { x: 110, y: 80, rotation: -24, rotationY: 40, origin: '50% 50%', clip: 'inset(0% 100% 0% 0%)' }  // R3 spin-in
    ];
    const revealFrom = (el, i) => {
        const e = ENTRIES[i % ENTRIES.length];
        return {
            autoAlpha: 0,
            x: e.x,
            y: e.y,
            rotation: e.rotation,
            rotationY: e.rotationY || 0,
            transformOrigin: e.origin,
            scale: 0.8,
            clipPath: e.clip
        };
    };
    // resting tilt of each image (order L1, R1, L2, R2, L3, R3) – they stay at different angles
    const TILTS = [-6, 5, 4, -7, -3, 6];
    const revealTo = (i) => ({ autoAlpha: 1, x: 0, y: 0, rotation: TILTS[i % TILTS.length], rotationY: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)', ease: 'power3.out', force3D: 'auto' });

    mm.add('(min-width: 1101px)', () => {
        // every image – the first one too – appears one after another as you scroll.
        // The grid already overlaps the hero, so the timeline starts at the very first scroll pixel when it is in view.
        sequence.forEach((el, i) => gsap.set(el, revealFrom(el, i)));
        const grid = $('.intro__grid');
        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: grid,
                start: () => Math.max(0, grid.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.9),
                end: 'bottom 75%',
                scrub: 1,
                invalidateOnRefresh: true
            }
        });
        sequence.forEach((el, i) => tl.to(el, { ...revealTo(i), duration: 1 }, i * 0.6));

        // subtle parallax between the two columns
        gsap.to('.line-img-one', { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.intro', start: 'top bottom', end: 'bottom top', scrub: true } });
        gsap.to('.line-img-two', { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.intro', start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    mm.add('(max-width: 1100px)', () => {
        sequence.forEach((el, i) => gsap.set(el, revealFrom(el, i)));
        ScrollTrigger.batch(sequence, {
            start: 'top 90%',
            once: true,
            onEnter: (batch) => batch.forEach((el, k) => gsap.to(el, { ...revealTo(sequence.indexOf(el)), duration: 0.9, delay: k * 0.15 }))
        });
    });

    /* decorative coin in intro (svg-animation 3d) */
    const introCoinSvg = $('.intro__coin svg');
    if (introCoinSvg) {
        gsap.set(introCoinSvg, { transformPerspective: 800 });
        gsap.to(introCoinSvg, { rotationY: 360, duration: 9, ease: 'none', repeat: -1 });
        gsap.to('.intro__coin', { rotation: 360, ease: 'none', scrollTrigger: { trigger: '.intro', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    }

    /* hero background parallax */
    gsap.to('.hero__bg', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* =====================================================
       6. Generic reveals
       ===================================================== */
    $$('.section-title').forEach((t) => {
        gsap.from(t, { y: 40, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: t, start: 'top 88%', once: true } });
    });
    ScrollTrigger.batch('.gallery-card, .item-hotel, .price-card, .services, .why__video, .reviews__head p', {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => gsap.from(batch, { y: 60, autoAlpha: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' })
    });
    ScrollTrigger.batch('.bubble', {
        start: 'top 92%',
        once: true,
        onEnter: (batch) => gsap.from(batch, { scale: 0.4, autoAlpha: 0, duration: 0.9, stagger: 0.12, ease: 'back.out(1.8)' })
    });

    /* price counters */
    $$('.price-card__amount[data-count]').forEach((el) => {
        const target = +el.dataset.count;
        const obj = { v: 0 };
        ScrollTrigger.create({
            trigger: el, start: 'top 90%', once: true,
            onEnter: () => gsap.to(obj, {
                v: target, duration: 1.4, ease: 'power2.out',
                onUpdate: () => { el.textContent = 'AUD ' + Math.round(obj.v).toLocaleString('en-US'); }
            })
        });
    });

    /* =====================================================
       7. svg-animation-rotato – rotating text + icon
       ===================================================== */
    const rotato = $('.svg-animation-rotato svg');
    if (rotato) {
        const ring = rotato.querySelector('[id="BEST VALUE"]');
        const star = rotato.querySelector('[id="Star 2"]');
        const c = '47.0162 47.0162';
        if (ring) gsap.to(ring, { rotation: 360, svgOrigin: c, duration: 10, ease: 'none', repeat: -1 });
        if (star) {
            gsap.to(star, { rotation: -360, svgOrigin: c, duration: 6, ease: 'none', repeat: -1 });
            gsap.to(star, { scale: 1.35, svgOrigin: c, duration: 0.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        }
        gsap.to('.rotato-arrow', { x: -6, y: 4, rotation: -8, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }

    /* =====================================================
       8. svg animation-line – skyline drawn as one wiggly line
       ===================================================== */
    const sky = $('.svg-animation-line svg');
    if (sky) {
        const shapes = $$('path, line', sky);
        shapes.forEach((p) => {
            const len = typeof p.getTotalLength === 'function' ? p.getTotalLength() : 1000;
            p.dataset.len = len;
            const isLine = p.tagName.toLowerCase() === 'line';
            gsap.set(p, {
                attr: isLine ? {} : { 'fill-opacity': 0, stroke: '#9aa3ab', 'stroke-width': 1.2, 'stroke-linejoin': 'round' },
                strokeDasharray: len,
                strokeDashoffset: len
            });
        });
        // draw from the centre outwards: sort by horizontal distance to centre
        const box = sky.viewBox.baseVal;
        const cx = box.x + box.width / 2;
        const sorted = shapes.slice().sort((a, b) => {
            const ba = a.getBBox(), bb = b.getBBox();
            return Math.abs(ba.x + ba.width / 2 - cx) - Math.abs(bb.x + bb.width / 2 - cx);
        });
        const tl = gsap.timeline({
            scrollTrigger: { trigger: '.why__bubbles-wrap', start: 'top 75%', end: 'bottom 85%', scrub: 1.2 }
        });
        tl.to(sorted, { strokeDashoffset: 0, duration: 3, ease: 'none', stagger: { each: 0.05 } })
            .to(sorted.filter((p) => p.tagName.toLowerCase() === 'path'), { attr: { 'fill-opacity': 0.2, 'stroke-opacity': 0 }, duration: 1, ease: 'none' });
    }

    /* =====================================================
       9. map-animation + detail-tour – day-by-day route drawing
       ===================================================== */
    initMap();

    function initMap() {
        const svg = $('.map-animation__svg svg');
        const days = $$('.item-day');
        const steps = $$('#mapSteps li');
        if (!svg || !days.length) return;

        const q = (sel) => svg.querySelector(sel);
        const qa = (list) => list.map(q).filter(Boolean);

        // Route config (layer names from Figma: Line1, line2, Line3, line4, line4_2 …)
        const plan = {
            1: { lines: [['#Vector_63', 1]], show: ['#Vector_64', '#Group_35', '#Group_38', '#Group_25', '[id="Day 1,2"]'], focus: '#Group_38' },
            2: { lines: [], show: [], focus: '#Group_38' },
            3: { lines: [['#line2', -1]], show: ['#Group_39', '#Group_27', '[id="Day 3"]'], focus: '#Group_39' },
            4: { lines: [['#Line3', -1], ['#Vector_68', 1], ['#Vector_67', 1]], show: ['#Vector_69', '#Group_37', '#Group_41', '#Group_29', '#Group_43', '#Group_31', '[id="Day 4,5,6,7"]'], focus: '#Group_43' },
            5: { lines: [], show: [], focus: '#Group_43' },
            6: { lines: [], show: [], focus: '#Group_43' },
            7: { lines: [], show: [], focus: '#Group_43' },
            8: { lines: [['#Vector_76', 1]], show: ['#Vector_77', '#Group_46', '[id="Day 8"]'], focus: '#Group_46' }
        };


        // ping ring that marks the current day's location
        const NS = 'http://www.w3.org/2000/svg';
        const ping = document.createElementNS(NS, 'circle');
        ping.setAttribute('class', 'map-ping');
        ping.setAttribute('r', '6');
        ping.setAttribute('fill', 'none');
        ping.setAttribute('stroke', '#F47727');
        ping.setAttribute('stroke-width', '2.5');
        ping.setAttribute('opacity', '0');
        svg.appendChild(ping);
        const pingTween = gsap.fromTo(ping, { attr: { r: 6 }, opacity: 0.9 }, { attr: { r: 26 }, opacity: 0, duration: 1.4, ease: 'power2.out', repeat: -1, paused: true });

        const setCurrent = (n) => {
            days.forEach((d) => d.classList.toggle('is-active', +d.dataset.day === n));
            steps.forEach((s, i) => {
                s.classList.toggle('is-done', i + 1 < n);
                s.classList.toggle('is-current', i + 1 === n);
            });
            const f = q(plan[n] && plan[n].focus);
            if (f) {
                const b = f.getBBox();
                ping.setAttribute('cx', b.x + b.width / 2);
                ping.setAttribute('cy', b.y + b.height / 2);
                pingTween.restart();
            }
        };

        // current day (all screen sizes)
        days.forEach((day) => {
            const n = +day.dataset.day;
            if (!plan[n]) return;
            ScrollTrigger.create({
                trigger: day,
                start: 'top 55%',
                end: 'bottom 55%',
                onToggle: (self) => { if (self.isActive) setCurrent(n); }
            });
        });

        // route drawing – desktop only (mobile shows the full map, no line animation)
        gsap.matchMedia().add('(min-width: 901px)', () => {
            Object.values(plan).forEach((p) => {
                p.lines.forEach(([sel, dir]) => {
                    const path = q(sel);
                    if (!path) return;
                    const len = path.getTotalLength();
                    gsap.set(path, { strokeDasharray: len, strokeDashoffset: len * dir });
                });
                if (p.show.length) gsap.set(qa(p.show), { autoAlpha: 0, scale: 0.4, transformOrigin: '50% 50%' });
            });
            days.forEach((day) => {
                const p = plan[+day.dataset.day];
                if (!p || (!p.lines.length && !p.show.length)) return;
                const tl = gsap.timeline({
                    scrollTrigger: { trigger: day, start: 'top 80%', end: 'top 30%', scrub: 0.8 }
                });
                p.lines.forEach(([sel]) => {
                    const path = q(sel);
                    if (path) tl.to(path, { strokeDashoffset: 0, duration: 1, ease: 'none' });
                });
                const shows = qa(p.show);
                if (shows.length) tl.to(shows, { autoAlpha: 1, scale: 1, duration: 0.5, stagger: 0.08, ease: 'back.out(2.5)' }, p.lines.length ? '-=0.3' : 0);
            });
            return () => {
                // clear dash styles so the full route shows on mobile
                Object.values(plan).forEach((p) => p.lines.forEach(([sel]) => { const el = q(sel); if (el) gsap.set(el, { clearProps: 'strokeDasharray,strokeDashoffset' }); }));
            };
        });

        // click a step number → scroll to that day
        steps.forEach((s, i) => {
            s.style.cursor = 'pointer';
            s.addEventListener('click', () => {
                if (!days[i]) return;
                const offset = (header.offsetHeight || 0) + (window.innerWidth <= 900 ? $('#mapSteps').offsetHeight + 12 : 24);
                window.scrollTo({ top: days[i].getBoundingClientRect().top + window.scrollY - offset, behavior: 'smooth' });
            });
        });
    }

    /* =====================================================
       10. slider-testimonial – GSAP infinite marquee (left → right)
       ===================================================== */
    const track = $('#testimonialTrack');
    if (track) {
        $$('.review-card', track).forEach((card) => {
            const clone = card.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            $$('img', clone).forEach((img) => { img.loading = 'eager'; });
            track.appendChild(clone);
        });
        const slider = $('#testimonialSlider');
        const wrap = slider.closest('.slider-wrap') || slider;
        const BASE = 36;          // px/s – default drift, left → right
        let loopW = track.scrollWidth / 2;
        let x = -loopW / 2;
        let vel = BASE;
        let target = BASE;
        let boost = 0;            // extra velocity from arrow clicks (decays)
        let visible = false;
        let hovering = false;

        const cursor = $('.slider-cursor', wrap);
        const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        if (cursor && finePointer) wrap.classList.add('has-cursor');
        const moveX = cursor ? gsap.quickTo(cursor, 'x', { duration: 0.6, ease: 'power3.out' }) : null;
        const moveY = cursor ? gsap.quickTo(cursor, 'y', { duration: 0.6, ease: 'power3.out' }) : null;
        const setArrows = (dir, fast) => {
            if (cursor) {
                cursor.classList.toggle('is-left', dir < 0);
                cursor.classList.toggle('is-fast', !!fast);
            }
        };
        let lastDir = 1;

        // pointer position: left half → move left, right half → move right; near the edges → faster
        wrap.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'touch') return;
            hovering = true;
            const r = wrap.getBoundingClientRect();
            if (cursor) {
                const px = e.clientX - r.left, py = e.clientY - r.top;
                if (!cursor.classList.contains('is-visible')) gsap.set(cursor, { x: px, y: py });
                moveX(px); moveY(py);
                cursor.classList.add('is-visible');
                cursor.classList.toggle('is-card', !!e.target.closest('.review-card'));
            }
            const rel = ((e.clientX - r.left) / r.width) * 2 - 1;      // -1 … 1
            const dir = rel < 0 ? -1 : 1;
            const a = Math.abs(rel);
            const speed = a < 0.12 ? BASE * 0.25 : BASE * (0.6 + 4.4 * Math.pow(a, 3));  // ~3× at the edges
            target = dir * speed;
            lastDir = dir;
            setArrows(dir, a > 0.75);
        });
        wrap.addEventListener('pointerleave', () => {
            hovering = false;
            if (cursor) cursor.classList.remove('is-visible');
            target = lastDir * BASE;
            setArrows(lastDir, false);
        });
        // click on the empty area = push in the cursor's direction (cards open the review modal)
        wrap.addEventListener('click', (e) => {
            if (!finePointer || e.target.closest('.review-card')) return;
            boost = lastDir * 520;
            if (cursor) { cursor.classList.add('is-press'); setTimeout(() => cursor.classList.remove('is-press'), 160); }
        });
        // pause while a review is open
        const reviewDlg = $('#reviewModal');
        if (reviewDlg) {
            reviewDlg.addEventListener('review:open', () => { visible = false; });
            reviewDlg.addEventListener('close', () => { visible = onScreen.isActive; });
        }

        gsap.ticker.add((time, dtMs) => {
            if (!visible) return;
            const dt = Math.min(dtMs, 64) / 1000;
            vel += (target - vel) * Math.min(1, dt * 2.2);   // softer speed changes
            boost *= Math.pow(0.12, dt);              // decays in ~1.5s
            x += (vel + boost) * dt;
            if (x > 0) x -= loopW;
            if (x < -loopW) x += loopW;
            gsap.set(track, { x });
        });
        window.addEventListener('resize', () => { loopW = track.scrollWidth / 2; });
        window.addEventListener('load', () => { loopW = track.scrollWidth / 2; });
        // pause when off-screen
        const onScreen = ScrollTrigger.create({ trigger: slider, start: 'top bottom', end: 'bottom top', onToggle: (st) => { visible = st.isActive && !(reviewDlg && reviewDlg.open); } });
        visible = onScreen.isActive;
    }

    /* =====================================================
       11. plan animation zoom in
       ===================================================== */
    gsap.fromTo('.enquire__bg img', { scale: 1 }, { scale: 1.35, ease: 'none', scrollTrigger: { trigger: '.enquire', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.enquire-form', { y: 80, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.enquire-form', start: 'top 85%', once: true } });

    initCommon();
    runLoader();

    // re-measure once fonts & images are in
    window.addEventListener('load', () => ScrollTrigger.refresh());
    if (window.I18N) window.I18N.onChange(() => {
        const st = $('#formStatus'); if (st) { st.textContent = ''; st.className = 'form-status'; }
        requestAnimationFrame(() => { window.dispatchEvent(new Event('resize')); ScrollTrigger.refresh(); });
    });

    /* =====================================================
       Shared (works without GSAP)
       ===================================================== */
    function initNonGsap() {
        initCommon();
        // static mode: keep the images tilted at their resting angles
        const tilts = [-6, 5, 4, -7, -3, 6];
        const one = $$('.line-img-one .img-item'), two = $$('.line-img-two .img-item');
        one.forEach((el, i) => { el.style.rotate = tilts[i * 2] + 'deg'; });
        two.forEach((el, i) => { el.style.rotate = tilts[i * 2 + 1] + 'deg'; });
    }

    function initCommon() {
        initLightbox();
        initHotelModal();
        initReviewModal();
        initVideo();
        initForm();
    }

    /* ---------- galeries-img lightbox ---------- */
    function initLightbox() {
        const cards = $$('#gallery .gallery-card');
        const box = $('#lightbox');
        if (!cards.length || !box) return;
        const img = $('.lightbox__img', box);
        const cap = $('.lightbox__caption', box);
        const count = $('.lightbox__count', box);
        let index = 0;
        let lastFocus;

        const show = (i) => {
            index = (i + cards.length) % cards.length;
            const c = cards[index];
            img.src = c.dataset.full;
            img.alt = c.dataset.caption;
            cap.textContent = c.dataset.caption;
            count.textContent = `${index + 1} / ${cards.length}`;
            if (window.gsap) gsap.fromTo(img, { autoAlpha: 0, scale: 0.96 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'power2.out' });
        };
        const open = (i) => {
            lastFocus = document.activeElement;
            box.hidden = false;
            document.body.style.overflow = 'hidden';
            show(i);
            $('.lightbox__close', box).focus();
        };
        const close = () => {
            box.hidden = true;
            document.body.style.overflow = '';
            if (lastFocus) lastFocus.focus();
        };

        cards.forEach((c, i) => c.addEventListener('click', () => open(i)));
        $('.lightbox__close', box).addEventListener('click', close);
        $('.lightbox__nav--prev', box).addEventListener('click', () => show(index - 1));
        $('.lightbox__nav--next', box).addEventListener('click', () => show(index + 1));
        box.addEventListener('click', (e) => { if (e.target === box || e.target.classList.contains('lightbox__figure')) close(); });
        document.addEventListener('keydown', (e) => {
            if (box.hidden) return;
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowLeft') show(index - 1);
            if (e.key === 'ArrowRight') show(index + 1);
        });
        // swipe
        let sx = null;
        box.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
        box.addEventListener('touchend', (e) => {
            if (sx === null) return;
            const dx = e.changedTouches[0].clientX - sx;
            if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
            sx = null;
        });
    }

    /* ---------- item-hotel modal ---------- */
    function initHotelModal() {
        // content (city, name, address, description, features) comes from lang/<code>.json → hotels.items.<id>
        // NOTE: address / description are placeholder copy – replace them with the official hotel information in the JSON files.
        const IMAGES = { hanoi: 'assets/img/hotel-1.webp', halong: 'assets/img/hotel-2.webp', hoian: 'assets/img/hotel-3.webp' };
        const dlg = $('#hotelModal');
        if (!dlg) return;
        const fill = (id, h) => {
            $('#hotelModalImg').src = IMAGES[id];
            $('#hotelModalImg').alt = h.name;
            $('#hotelModalCity').textContent = h.modalCity || h.city;
            $('#hotelModalTitle').textContent = h.name;
            $('#hotelModalAddress').textContent = h.address;
            $('#hotelModalDesc').textContent = h.desc;
            $('#hotelModalFeatures').innerHTML = (h.features || []).map((f) => `<li>${f}</li>`).join('');
        };
        $$('.item-hotel').forEach((btn) => btn.addEventListener('click', () => {
            const id = btn.dataset.hotel;
            const h = t('hotels.items.' + id);
            if (!h) return;
            fill(id, h);
            if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
            document.body.style.overflow = 'hidden';
        }));
        const close = () => { dlg.close ? dlg.close() : dlg.removeAttribute('open'); };
        dlg.addEventListener('close', () => { document.body.style.overflow = ''; });
        $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', close));
        dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); }); // backdrop click
    }

    /* ---------- slider-testimonial: click a review → modal ---------- */
    function initReviewModal() {
        const dlg = $('#reviewModal');
        const track = $('#testimonialTrack');
        if (!dlg || !track) return;
        // a real "Read more" button on every card (keyboard + screen readers); clones stay out of the tab order
        $$('.review-card', track).forEach((card) => {
            if ($('.review-card__more', card)) return;
            card.insertAdjacentHTML('beforeend', '<button type="button" class="review-card__more" data-i18n="reviews.readMore">' + t('reviews.readMore', 'Read more') + '</button>');
            if (card.getAttribute('aria-hidden') === 'true') $('.review-card__more', card).tabIndex = -1;
        });
        const open = (card) => {
            const imgs = $$('.review-card__img img', card);
            $('#reviewModalImg').src = imgs[0] ? imgs[0].currentSrc || imgs[0].src : '';
            $('#reviewModalImg').alt = '';
            const badge = $('#reviewModalBadge');
            if (imgs[1]) { badge.src = imgs[1].src; badge.alt = imgs[1].alt; badge.hidden = false; } else badge.hidden = true;
            $('#reviewModalName').textContent = ($('h3', card) || {}).textContent || '';
            $('#reviewModalMeta').innerHTML = ($('.review-card__meta', card) || {}).innerHTML || '';
            $('#reviewModalText').innerHTML = ($('.review-card__text', card) || {}).innerHTML || '';
            $('#reviewModalText').scrollTop = 0;
            dlg.dispatchEvent(new Event('review:open'));
            if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
            document.body.style.overflow = 'hidden';
        };
        // delegated, so cloned (marquee) cards work too
        track.addEventListener('click', (e) => { const c = e.target.closest('.review-card'); if (c) open(c); });
        const close = () => { dlg.close ? dlg.close() : dlg.removeAttribute('open'); };
        dlg.addEventListener('close', () => { document.body.style.overflow = ''; });
        $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', close));
        dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    }

    /* ---------- video buttons (set data-video to a YouTube or .mp4 URL) ---------- */
    function initVideo() {
        const modal = $('#videoModal');
        if (!modal) return;
        const frame = $('.video-modal__frame', modal);
        const close = () => { modal.hidden = true; frame.innerHTML = ''; document.body.style.overflow = ''; };
        $$('.play-btn').forEach((btn) => btn.addEventListener('click', () => {
            const url = btn.dataset.video;
            if (!url) return;
            const yt = url.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
            frame.innerHTML = yt
                ? `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1" allow="autoplay; encrypted-media; fullscreen" allowfullscreen title="Video"></iframe>`
                : `<video src="${url}" controls autoplay playsinline></video>`;
            modal.hidden = false;
            document.body.style.overflow = 'hidden';
        }));
        $('.lightbox__close', modal).addEventListener('click', close);
        modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) close(); });
    }

    /* ---------- enquiry form ---------- */
    function initForm() {
        const form = $('#enquireForm');
        const status = $('#formStatus');
        if (!form) return;
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            let ok = true;
            $$('[required]', form).forEach((f) => {
                const valid = f.checkValidity() && f.value.trim() !== '';
                f.classList.toggle('is-invalid', !valid);
                if (!valid) ok = false;
            });
            status.className = 'form-status ' + (ok ? 'is-ok' : 'is-error');
            status.textContent = ok
                ? t('enquire.ok', 'Thank you! Your request has been received – our travel consultant will contact you shortly.')
                : t('enquire.error', 'Please complete all required fields (*).');
            if (ok) form.reset();
        });
        form.addEventListener('input', (e) => e.target.classList.remove('is-invalid'));
        const syncChecks = () => $$('.check input', form).forEach((i) => i.closest('.check').classList.toggle('is-checked', i.checked));
        form.addEventListener('change', syncChecks);
        form.addEventListener('reset', () => setTimeout(syncChecks));
    }
})();
