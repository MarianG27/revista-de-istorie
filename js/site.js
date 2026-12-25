/* Baza comună a paginilor publice: citirea datelor, antetul, subsolul, carduri, statistica vizitelor.
   Paginile publice citesc direct prin REST; biblioteca Supabase (220 KB) se încarcă numai în panoul de administrare. */
(function () {
    'use strict';
    const cfg = window.REVISTA_CONFIG, S = window.RevistaSetari, esc = window.RevistaText.esc, ic = window.icoana;
    let setari = S.curente;

    // ---------- Utilitare ----------
    function urlSigur(url, rezerva = '') {
        if (!url) return rezerva;
        try { const u = new URL(url, location.href); return /^(https?|mailto):$/.test(u.protocol) || (S.previzualizare && u.protocol === 'blob:') ? u.href : rezerva; } catch { return rezerva; }
    }
    const normalizeaza = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    function dataRo(v) {
        const d = new Date(v);
        return !v || isNaN(d) ? '' : d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Bucharest' });
    }
    const numar = n => Number(n || 0).toLocaleString('ro-RO');
    /* Regula limbii române: 1 articol, 19 articole, 20 de articole. */
    const plural = (n, unu, multe) => n === 1 ? `1 ${unu}` : `${numar(n)} ${n % 100 >= 20 || (n && n % 100 === 0) ? 'de ' : ''}${multe}`;
    function extras(text, n) {
        const t = String(text ?? '').replace(/!\[[^\]]*(\]\([^)]*\)?|$)/g, ' ').replace(/[#*>\s]+/g, ' ').trim();
        return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t;
    }
    const ROMANE = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII'];
    const clasaText = c => c === null || c === undefined || c === '' ? '' : String(c) === '0' ? 'Clasa pregătitoare'
        : String(c) === '1' ? 'Clasa I' : ROMANE[+c] ? `Clasa a ${ROMANE[+c]}-a` : `Clasa ${c}`;
    const TIP_BAC = { subiect: 'Subiect', barem: 'Barem', resursa: 'Resursă' };
    const numeSubiect = s => [s.profil || 'BAC Istorie', s.an].filter(Boolean).join(' ');
    const param = n => new URLSearchParams(location.search).get(n);
    const linkArticol = a => `articol.html?id=${encodeURIComponent(a.id)}`;
    const linkProiect = p => `proiect.html?id=${encodeURIComponent(p.id)}`;
    const linkSubiect = s => `vizualizare-subiect.html?id=${encodeURIComponent(s.id)}`;
    const linkCategorie = c => `articole.html?categorie=${encodeURIComponent(c)}`;

    // ---------- Date ----------
    let copie;
    const copieRezerva = () => copie ??= fetch('data/copie-rezerva.json').then(r => { if (!r.ok) throw new Error('Copia de rezervă lipsește'); return r.json(); });
    function anuntaCopie(data) {
        if (document.getElementById('anunt-copie')) return;
        const d = document.createElement('div');
        d.id = 'anunt-copie'; d.className = 'anunt'; d.setAttribute('role', 'status');
        d.textContent = `Baza de date nu răspunde momentan. Vezi conținutul salvat la ${dataRo(data)}; unele imagini și fișiere pot lipsi.`;
        document.body.prepend(d);
    }
    async function cere(cale, optiuni = {}) {
        const r = await fetch(`${cfg.SUPABASE_URL}/rest/v1/${cale}`, {
            signal: AbortSignal.timeout(cfg.TIMP_MAXIM_MS), ...optiuni,
            headers: { apikey: cfg.SUPABASE_KEY, 'Content-Type': 'application/json', ...optiuni.headers }
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r;
    }
    const COLOANE = {
        articole: 'id,titlu,rezumat,imagine,focalizare,autor,categorie,recomandat,vizualizari,publicat_la,created_at',
        articole_complet: '*'
    };
    const pregateste = r => ({ ...r, publicat_la: r.publicat_la || r.created_at, rezumat: r.rezumat || extras(r.descriere || r.continut, 260) });
    async function incarca(tabel, { complet = false } = {}) {
        try {
            const col = COLOANE[complet ? `${tabel}_complet` : tabel] || '*';
            const ordine = tabel === 'categorii' ? 'nume' : 'publicat_la.desc';
            return (await (await cere(`${tabel}?select=${col}&order=${ordine}`)).json()).map(pregateste);
        } catch (err) {
            console.warn(`[Revista] ${tabel}: folosesc copia de rezervă.`, err.message);
            let c;
            try { c = await copieRezerva(); } catch { throw err; }
            if (!Array.isArray(c.tabele?.[tabel])) throw err;
            anuntaCopie(c.salvat_la);
            return c.tabele[tabel].map(pregateste).sort((a, b) => tabel === 'categorii' ? 0 : new Date(b.publicat_la) - new Date(a.publicat_la));
        }
    }

    // ---------- Stări: încărcare, gol, eroare ----------
    function eroare(el, err) {
        console.error('[Revista] Eroare la încărcare:', err);
        if (!el) return;
        el.innerHTML = `<div class="stare" role="alert">${ic('triangle-exclamation')}<h2>Conținutul nu a putut fi încărcat</h2>
            <p>Baza de date a revistei nu răspunde momentan. Încearcă din nou peste câteva minute.</p>
            <button type="button" class="btn">Reîncearcă</button></div>`;
        el.querySelector('button').addEventListener('click', () => location.reload());
    }
    function gol(el, titlu, text = '', actiune = '') {
        if (el) el.innerHTML = `<div class="stare"><h2>${esc(titlu)}</h2>${text ? `<p>${esc(text)}</p>` : ''}${actiune}</div>`;
    }
    const schelet = n => '<div class="schelet" aria-hidden="true"></div>'.repeat(n);

    // ---------- Elemente repetate ----------
    /* Conținutul fără poză, sau cu o poză care nu se mai încarcă, primește imaginea de rezervă a revistei. */
    const REZERVA = { articol: 'assets/rezerva-articol.webp', proiect: 'assets/rezerva-proiect.webp' };
    /* Imaginile „-v.webp” au și o variantă mică, „-v-720.webp”, folosită pe carduri și pe telefon. */
    const variante = (u, marimi) => /-v\.webp$/.test(u) ? ` srcset="${esc(u.replace(/\.webp$/, '-720.webp'))} 720w, ${esc(u)} 1280w" sizes="${marimi}"` : '';
    const focalizare = v => /^\d{1,3}% \d{1,3}%$/.test(v || '') ? ` style="object-position:${v}"` : '';
    const img = (url, tip, alt = '', { clasa = '', prioritar = false, marimi = '(max-width: 700px) 92vw, 440px', focus = '' } = {}) =>
        `<img src="${esc(urlSigur(url, REZERVA[tip]))}"${variante(urlSigur(url), marimi)}${focalizare(focus)} data-rezerva="${tip}" alt="${esc(alt)}"${clasa ? ` class="${clasa}"` : ''} decoding="async" ${prioritar ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
    document.addEventListener('error', e => {
        const tip = e.target instanceof HTMLImageElement && e.target.dataset.rezerva;
        if (tip) { delete e.target.dataset.rezerva; e.target.removeAttribute('srcset'); e.target.src = REZERVA[tip]; }
    }, true);
    const meta = a => `${a.autor ? `<span>${ic('user')} ${esc(a.autor)}</span>` : ''}<span>${ic('calendar-days')} <time datetime="${esc(a.publicat_la)}">${dataRo(a.publicat_la)}</time></span>`;
    const cardArticol = a => `<article class="grid-art-card"><div class="grid-art-img"><a href="${linkArticol(a)}" tabindex="-1" aria-hidden="true">${img(a.imagine, 'articol', '', { focus: a.focalizare })}</a>
        <div class="art-badges">${a.recomandat ? '<span class="art-badge-tag rec">Recomandat</span>' : ''}${a.categorie ? `<span class="art-badge-tag">${esc(a.categorie)}</span>` : ''}</div></div>
        <div class="grid-art-info"><h3><a href="${linkArticol(a)}">${esc(a.titlu)}</a></h3><div class="article-meta">${meta(a)}</div>
        <p>${esc(extras(a.rezumat, 100))}</p><a class="read-more-link" href="${linkArticol(a)}" aria-label="Citește articolul ${esc(a.titlu)}">Citește articolul ${ic('arrow-right')}</a></div></article>`;
    const listaPopulare = lista => lista.map((a, i) => `<a class="pop-art-item" href="${linkArticol(a)}"><span class="pop-number">${i + 1}</span>${img(a.imagine, 'articol', '', { marimi: '80px', focus: a.focalizare })}
        <span><strong>${esc(a.titlu)}</strong><span>${ic('eye')} ${plural(+a.vizualizari, 'vizualizare', 'vizualizări')}</span></span></a>`).join('');
    const citat = () => setari.footer.citat ? `${esc(setari.footer.citat)}${setari.footer.autor ? `<cite>— ${esc(setari.footer.autor)}</cite>` : ''}` : '';
    function paginare(zona, total, pagina, la) {
        zona.innerHTML = '';
        if (total < 2) return;
        const b = (html, tinta, et) => {
            const x = document.createElement('button');
            x.type = 'button'; x.innerHTML = html; x.setAttribute('aria-label', et);
            x.disabled = tinta < 1 || tinta > total;
            if (tinta === pagina) x.setAttribute('aria-current', 'page');
            x.addEventListener('click', () => la(tinta));
            zona.append(x);
        };
        b(ic('chevron-left'), pagina - 1, 'Pagina anterioară');
        for (let i = 1; i <= total; i++) {
            if (i === 1 || i === total || Math.abs(i - pagina) < 2) b(i, i, `Pagina ${i}`);
            else if (Math.abs(i - pagina) === 2) zona.insertAdjacentHTML('beforeend', '<span>…</span>');
        }
        b(ic('chevron-right'), pagina + 1, 'Pagina următoare');
    }

    // ---------- Antet și subsol ----------
    const paginaCurenta = document.body.dataset.pagina;
    const sectiuneMeniu = { articol: 'articole', proiect: 'proiecte', 'vizualizare-subiect': 'bac' }[paginaCurenta] || paginaCurenta;
    const linkuriMeniu = () => setari.meniu.filter(m => m?.vizibil !== false && m?.text && urlSigur(m.link)).map(m => {
        const activ = m.link === `${sectiuneMeniu}.html`;
        return `<li><a href="${esc(m.link)}"${activ ? ' aria-current="page"' : ''}>${esc(m.text)}</a></li>`;
    }).join('');
    /* Titlul se scrie pe două rânduri: primul cuvânt, apoi restul. */
    function marca() {
        const logo = urlSigur(setari.logo);
        if (logo) return `<img src="${esc(logo)}" alt="${esc(setari.titlu)}">`;
        const [prim, ...rest] = setari.titlu.trim().split(/\s+/);
        return `${ic('landmark')}<span><span class="logo-sus">${esc(prim)}</span>${rest.length ? ` <span class="logo-jos">${esc(rest.join(' '))}</span>` : ''}</span>`;
    }

    function deseneazaCadrul() {
        const s = setari, cat = s.categorii_meniu.filter(c => typeof c === 'string' && c), antet = document.getElementById('antet');
        const fav = urlSigur(s.favicon);
        if (fav) { const l = document.querySelector('link[rel="icon"]'); l.removeAttribute('type'); l.href = fav; }
        if (!antet) return; /* pagina unui document are bara ei */
        antet.innerHTML = `<a class="sari" href="#continut">Sari la conținut</a>
        <div class="top-bar"><div class="container top-bar-content"><p class="citat" id="mesaj-acasa">${esc(s.acasa.mesaj)}</p>
            <form class="search-box" action="rezultate-cautare.html" role="search">
                <input type="search" name="q" placeholder="Caută în site..." aria-label="Caută în site" value="${esc(paginaCurenta === 'rezultate-cautare' ? param('q') || '' : '')}">
                <button type="submit" aria-label="Caută">${ic('magnifying-glass')}</button></form></div></div>
        <div class="main-header"><div class="container header-content">
            <a class="logo" href="index.html" aria-label="${esc(s.titlu)}, prima pagină">${marca()}</a>
            <button type="button" class="nav-toggle" aria-label="Meniu" aria-expanded="false" aria-controls="meniu">${ic('bars')}</button>
            <nav class="main-nav" id="meniu" aria-label="Meniu principal"><ul>${linkuriMeniu()}</ul>
                ${cat.length ? `<div class="nav-categorii">${cat.map(c => `<a href="${linkCategorie(c)}"${paginaCurenta === 'articole' && normalizeaza(param('categorie')) === normalizeaza(c) ? ' aria-current="page"' : ''}>${esc(c)}</a>`).join('')}</div>` : ''}</nav>
        </div></div>`;
        const f = s.footer, linkuri = f.linkuri.filter(l => l?.text && urlSigur(l.link));
        document.getElementById('subsol').innerHTML = `<div class="container footer-content">
            <blockquote>${citat()}</blockquote>
            <div><h2>${esc(s.titlu)}</h2><p>${esc(f.descriere || s.descriere)}</p>${f.email ? `<p><a href="mailto:${esc(f.email)}">${esc(f.email)}</a></p>` : ''}</div>
            <div><nav aria-label="Linkuri utile"><h2>Linkuri utile</h2><ul>${linkuriMeniu()}${linkuri.map(l => `<li><a href="${esc(l.link)}">${esc(l.text)}</a></li>`).join('')}<li><a href="confidentialitate.html">Confidențialitate</a></li></ul></nav>
                <p class="copyright">${esc(f.copyright.replace('{an}', new Date().getFullYear()))}</p></div></div>`;
        const lateral = document.getElementById('citat-lateral');
        if (lateral) { lateral.innerHTML = citat(); lateral.hidden = !f.citat; }
        const btn = document.querySelector('.nav-toggle'), nav = document.getElementById('meniu');
        const comuta = d => { nav.classList.toggle('deschis', d); btn.setAttribute('aria-expanded', d); btn.innerHTML = ic(d ? 'xmark' : 'bars'); };
        btn.addEventListener('click', () => comuta(!nav.classList.contains('deschis')));
        nav.addEventListener('keydown', e => { if (e.key === 'Escape') { comuta(false); btn.focus(); } });
        document.querySelector('.search-box').addEventListener('submit', e => {
            const q = e.target.elements.q;
            if (q.value.trim().length < 2) { e.preventDefault(); q.focus(); }
        });
    }
    const titluPagina = t => { document.title = t ? `${t} | ${setari.titlu}` : setari.titlu; };

    /* Setările salvate se citesc la fiecare vizită; până sosesc, se folosesc cele ținute minte. */
    const randuriSetari = S.previzualizare ? Promise.resolve([]) : cere('setari?select=cheie,valoare&cheie=in.(site,publicitate)').then(r => r.json());
    /* Fără baza de date nu afișăm reclame. */
    const publicitateSetari = randuriSetari.then(l => l.find(x => x.cheie === 'publicitate')?.valoare).catch(() => null);
    const setariGata = (async () => {
        if (S.previzualizare) return setari;
        let v = null;
        try { v = (await randuriSetari).find(x => x.cheie === 'site')?.valoare ?? {}; }
        catch { try { v = (await copieRezerva()).tabele.setari?.find(x => x.cheie === 'site')?.valoare; } catch { /* rămân cele curente */ } }
        if (v) {
            const noi = S.completeaza(v);
            S.tineMinte(v);
            if (JSON.stringify(noi) !== JSON.stringify(setari)) {
                const vechi = setari.titlu;
                setari = noi; S.aplica(noi); deseneazaCadrul();
                document.title = document.title.replace(vechi, noi.titlu);
            }
        }
        return setari;
    })();

    // ---------- Statistica vizitelor (vezi confidentialitate.html) ----------
    const ZI = 864e5;
    const refuzat = () => { try { return localStorage.getItem('fara-statistici') === '1' || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1'; } catch { return true; } };
    function identificator(cheie, valabil, prelungeste) {
        let v = null;
        try { v = JSON.parse(localStorage.getItem(cheie)); } catch { /* valoare coruptă */ }
        const acum = Date.now(), nou = !v?.id || !(acum - v.t < valabil);
        if (nou) v = { id: crypto.randomUUID(), t: acum }; else if (prelungeste) v.t = acum;
        localStorage.setItem(cheie, JSON.stringify(v));
        return { id: v.id, nou };
    }
    function numaraVizita(element = null) {
        if (S.previzualizare) return;
        const local = /^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === 'file:';
        if ((local && !cfg.STATISTICI_LOCAL) || refuzat()) return;
        try {
            /* Vizitele administratorului autentificat nu se numără. */
            if (Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k))) return;
            const viz = identificator('vizitator', 90 * ZI, false), ses = identificator('sesiune', 30 * 6e4, true);
            let sursa = null;
            try { const h = new URL(document.referrer).hostname; if (h !== location.hostname) sursa = h.replace(/^www\./, ''); } catch { /* acces direct */ }
            cere('rpc/inregistreaza_vizita', { method: 'POST', keepalive: true, body: JSON.stringify({ p_vizitator: viz.id, p_sesiune: ses.id, p_pagina: paginaCurenta, p_element: element, p_sursa: ses.nou ? sursa : null }) })
                .catch(e => console.warn('[Revista] Vizita nu a fost numărată:', e.message));
        } catch { /* fără stocare locală nu numărăm */ }
    }

    // ---------- Pornire ----------
    deseneazaCadrul();
    const sus = document.createElement('button');
    sus.type = 'button'; sus.className = 'btn-sus'; sus.hidden = true; sus.setAttribute('aria-label', 'Înapoi la începutul paginii'); sus.innerHTML = ic('arrow-up');
    sus.addEventListener('click', () => { scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); document.querySelector('.logo')?.focus({ preventScroll: true }); });
    document.body.append(sus);
    addEventListener('scroll', () => { sus.hidden = scrollY < 700; }, { passive: true });
    if (!['articol', 'proiect', 'vizualizare-subiect'].includes(paginaCurenta)) numaraVizita();

    window.Revista = { cfg, esc, ic, urlSigur, normalizeaza, dataRo, numar, plural, extras, clasaText, TIP_BAC, numeSubiect, param, linkArticol, linkProiect, linkSubiect, linkCategorie,
        cere, publicitateSetari, incarca, setariGata, eroare, gol, schelet, img, meta, cardArticol, listaPopulare, paginare, titluPagina, numaraVizita };
})();
