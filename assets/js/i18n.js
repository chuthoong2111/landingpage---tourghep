/* =========================================================
   i18n – page content lives in /lang/<code>.json
   ---------------------------------------------------------
   Markup hooks (values are dot paths into the JSON, e.g. "journey.days.0.title"):
     data-i18n="key"         → text (keeps icons/child elements, replaces the text part)
     data-i18n-html="key"    → innerHTML (for <p>, <strong>, <br> …)
     data-i18n-list="key"    → <li> items from an array
     data-i18n-attr="alt:key,placeholder:key2"  → attributes
   Language: ?lang=fr  >  saved choice  >  browser language  >  "en"
   Add a language: copy lang/en.json → lang/xx.json, translate, add "xx" to LANGS
   and a <button data-lang="xx"> in the header.
   NOTE: JSON is loaded with fetch → open the site through a web server
   (any hosting, or VS Code "Live Server" locally), not as file://.
   ========================================================= */
(function () {
    'use strict';

    const LANGS = ['en', 'fr', 'it'];
    const DEFAULT = 'en';
    const STORE = 'tt-lang';
    const listeners = [];
    const cache = {};
    let dict = null;
    let current = document.documentElement.lang || DEFAULT;

    const get = (key, obj = dict) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

    function detect() {
        const q = new URLSearchParams(location.search).get('lang');
        if (q && LANGS.includes(q)) return q;
        try { const s = localStorage.getItem(STORE); if (s && LANGS.includes(s)) return s; } catch (e) { /* private mode */ }
        const nav = (navigator.language || '').slice(0, 2).toLowerCase();
        return LANGS.includes(nav) ? nav : DEFAULT;
    }

    function load(lang) {
        if (cache[lang]) return Promise.resolve(cache[lang]);
        return fetch(`lang/${lang}.json`, { cache: 'no-cache' })
            .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then((json) => (cache[lang] = json));
    }

    // replace only the text part of an element that also holds icons / child elements
    function setText(el, value) {
        if (el.getAttribute('data-text') !== null) el.setAttribute('data-text', value);
        if (!el.children.length) { el.textContent = value; return; }
        const texts = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.nodeValue.trim());
        if (texts.length) {
            const n = texts[texts.length - 1];
            const lead = n.nodeValue.match(/^\s*/)[0];
            const trail = n.nodeValue.match(/\s*$/)[0];
            n.nodeValue = lead + value + trail;
        } else {
            el.appendChild(document.createTextNode(' ' + value));
        }
    }

    function apply(root = document) {
        if (!dict) return;
        root.querySelectorAll('[data-i18n]').forEach((el) => {
            const v = get(el.getAttribute('data-i18n'));
            if (v != null) setText(el, v);
        });
        root.querySelectorAll('[data-i18n-html]').forEach((el) => {
            const v = get(el.getAttribute('data-i18n-html'));
            if (v != null) el.innerHTML = v;
        });
        root.querySelectorAll('[data-i18n-list]').forEach((el) => {
            const v = get(el.getAttribute('data-i18n-list'));
            if (Array.isArray(v)) el.innerHTML = v.map((x) => `<li>${x}</li>`).join('');
        });
        root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
            el.getAttribute('data-i18n-attr').split(',').forEach((pair) => {
                const [attr, key] = pair.split(':').map((s) => s.trim());
                const v = get(key);
                if (v != null) el.setAttribute(attr, v);
            });
        });
        if (root === document && dict.meta) {
            document.documentElement.lang = dict.meta.lang || current;
            if (dict.meta.title) document.title = dict.meta.title;
            const md = document.querySelector('meta[name="description"]');
            if (md && dict.meta.description) md.setAttribute('content', dict.meta.description);
        }
        document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === current)));
    }

    function setLang(lang, { save = true } = {}) {
        if (!LANGS.includes(lang)) lang = DEFAULT;
        return load(lang).then((json) => {
            const changed = lang !== current || !dict;
            dict = json;
            current = lang;
            if (save) { try { localStorage.setItem(STORE, lang); } catch (e) { /* ignore */ } }
            apply();
            if (changed) listeners.forEach((fn) => fn(lang, dict));
            return dict;
        }).catch((err) => {
            console.warn('[i18n] could not load lang/' + lang + '.json – serve the site over http(s).', err);
        });
    }

    window.I18N = {
        langs: LANGS,
        get lang() { return current; },
        get dict() { return dict; },
        /** t('nav.open', 'Open menu') – value at a dot path, or the fallback */
        t: (key, fallback) => { const v = dict ? get(key) : undefined; return v == null ? fallback : v; },
        apply,
        setLang,
        onChange: (fn) => listeners.push(fn),
        ready: null
    };

    // language buttons (header)
    document.addEventListener('click', (e) => {
        const b = e.target.closest('[data-lang]');
        if (!b) return;
        e.preventDefault();
        setLang(b.dataset.lang);
        const url = new URL(location.href);
        url.searchParams.set('lang', b.dataset.lang);
        history.replaceState(null, '', url);
    });

    window.I18N.ready = setLang(detect(), { save: false });
})();
