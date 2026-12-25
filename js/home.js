/* Pagina principală: caruselul, proiectele, ultimele articole și subiectele BAC.
   Ordinea, titlurile și vizibilitatea secțiunilor vin din Admin > Personalizare. */
(async function () {
    'use strict';
    const R = window.Revista, { esc, ic } = R, zona = document.getElementById('acasa');
    const s = await R.setariGata, a = s.acasa;
    R.titluPagina('');
    document.getElementById('titlu-acasa').textContent = s.titlu;
    document.querySelector('meta[name="description"]').content = s.descriere;

    /* Secțiunile late stau lângă o secțiune îngustă vecină, cele înguste rămase își împart rândul. */
    const LATE = ['principal', 'recente'], vizibile = a.sectiuni.filter(x => x.vizibil !== false);
    function aranjeaza() {
        const el = [...zona.querySelectorAll('[data-s]')].sort((x, y) => x.dataset.i - y.dataset.i), lat = e => LATE.includes(e.dataset.s);
        zona.querySelectorAll('.acasa-rand').forEach(r => r.replaceWith(...r.children));
        for (let i = 0; i < el.length;) {
            const rand = document.createElement('div'), urm = el[i + 1];
            let n = 1, clasa = 'unul';
            if (urm && lat(el[i]) !== lat(urm)) { n = 2; clasa = lat(el[i]) ? '' : 'invers'; }
            else if (urm && !lat(el[i])) { while (el[i + n] && !lat(el[i + n])) n++; clasa = 'egale'; }
            rand.className = `acasa-rand ${clasa}`;
            rand.append(...el.slice(i, i + n));
            zona.append(rand);
            i += n;
        }
    }
    zona.innerHTML = vizibile.map((x, i) => `<section class="${{ principal: 'hero-slider', proiecte: 'sidebar-projects' }[x.id] || ''}" data-s="${x.id}" data-i="${i}">${R.schelet(1)}</section>`).join('');
    aranjeaza();
    const pune = (id, html) => {
        const el = zona.querySelector(`[data-s="${id}"]`);
        if (!el) return;
        if (html) el.innerHTML = html; else { el.remove(); aranjeaza(); }
    };
    const titlu = id => esc(vizibile.find(x => x.id === id)?.titlu || '');
    const cap = (id, pictograma, link) => `<div class="section-title-container"><h2 class="section-title">${ic(pictograma)} ${titlu(id)}</h2>${link ? `<a class="btn-vezi-toate" href="${link}">Vezi toate ${ic('arrow-right-long')}</a>` : ''}</div>`;
    const laEroare = (ids, e) => ids.forEach(id => R.eroare(zona.querySelector(`[data-s="${id}"]`), e));

    function carusel(lista, populare) {
        const el = zona.querySelector('[data-s="principal"]');
        if (!el) return;
        el.setAttribute('aria-label', vizibile.find(x => x.id === 'principal').titlu);
        el.innerHTML = `<div class="slider-track">${lista.map((x, i) => `<div class="slider-item">
            ${R.img(i ? x.imagine : a.imagine || x.imagine, 'articol', '', { clasa: 'slider-fundal', prioritar: !i, marimi: '(max-width: 992px) 92vw, 900px', focus: !i && a.imagine ? '' : x.focalizare })}
            <div class="slider-content"><div class="insigne">${populare.includes(x.id) ? `<span class="insigna pal">${ic('fire')} Articol popular</span>` : ''}${x.recomandat || !i ? `<span class="insigna">${ic('star')} Recomandat</span>` : ''}</div>
            <h2 class="slider-title">${esc(x.titlu)}</h2><p class="slider-excerpt">${esc(R.extras(x.rezumat, 140))}</p>
            <a class="btn-citeste" href="${R.linkArticol(x)}">Citește articolul</a></div></div>`).join('')}</div>
            ${lista.length > 1 ? `<div class="slider-dots">${lista.map((x, i) => `<button type="button" class="dot" aria-label="Articolul ${i + 1} din ${lista.length}"></button>`).join('')}</div>` : ''}`;
        const banda = el.querySelector('.slider-track'), slide = [...banda.children], puncte = [...el.querySelectorAll('.dot')];
        let index = 0, ceas;
        const muta = n => {
            index = (n + slide.length) % slide.length;
            banda.style.transform = `translateX(-${index * 100}%)`;
            slide.forEach((x, i) => { x.inert = i !== index; }); /* slide-urile ascunse nu se pot accesa cu Tab */
            puncte.forEach((p, i) => p.toggleAttribute('aria-current', i === index));
        };
        const opreste = () => clearInterval(ceas), porneste = () => {
            opreste();
            if (slide.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) ceas = setInterval(() => muta(index + 1), 5000);
        };
        puncte.forEach((p, i) => p.addEventListener('click', () => muta(i)));
        el.addEventListener('mouseenter', opreste); el.addEventListener('mouseleave', porneste);
        el.addEventListener('focusin', opreste); el.addEventListener('focusout', porneste);
        let x0 = null;
        el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; opreste(); }, { passive: true });
        el.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) muta(index + (d < 0 ? 1 : -1)); porneste(); });
        muta(0); porneste();
    }

    const articole = Promise.all([R.incarca('articole'), R.incarca('categorii').catch(() => [])]).then(([art, cat]) => {
        if (!art.length) {
            pune('recente', `${cap('recente', 'compass-drafting')}<div class="stare"><p>Momentan nu au fost publicate articole.</p></div>`);
            return ['principal', 'categorii', 'citite'].forEach(id => pune(id, ''));
        }
        const citite = art.filter(x => x.vizualizari > 0).sort((x, y) => y.vizualizari - x.vizualizari);
        const p = art.find(x => x.id === a.articol_principal) || art.find(x => x.recomandat) || art[0];
        const inCarusel = [...new Set([p, ...art.filter(x => x.recomandat), ...citite])].slice(0, 4);
        carusel(inCarusel, citite.slice(0, 3).map(x => x.id));
        /* Întâi articolele care nu sunt în carusel, apoi restul, până la 4. */
        const jos = [...new Set([...art.filter(x => !inCarusel.includes(x)), ...art])].slice(0, 4);
        pune('recente', `${cap('recente', 'compass-drafting', 'articole.html')}<div class="articles-grid">${jos.map(x => `<a class="article-card" href="${R.linkArticol(x)}">
            <span class="article-img-wrapper">${R.img(x.imagine, 'articol', '', { marimi: '(max-width: 576px) 92vw, 300px', focus: x.focalizare })}${x.categorie ? `<span class="epoch-badge">${esc(x.categorie)}</span>` : ''}</span>
            <span class="article-card-content"><h3>${esc(x.titlu)}</h3><span class="article-date">${ic('calendar')} ${R.dataRo(x.publicat_la)}</span></span></a>`).join('')}</div>`);
        const nume = new Map();
        [...cat.map(c => c.nume), ...art.map(x => x.categorie)].filter(Boolean).forEach(n => { const k = R.normalizeaza(n); if (!nume.has(k)) nume.set(k, n); });
        const cu = [...nume].map(([k, n]) => [n, art.filter(x => R.normalizeaza(x.categorie) === k).length]).filter(x => x[1]);
        pune('categorii', cu.length ? `${cap('categorii', 'list')}<ul class="categories-list">${cu.map(([n, c]) => `<li><a href="${R.linkCategorie(n)}">${esc(n)}<span class="cat-count">${R.plural(c, 'articol', 'articole')}</span></a></li>`).join('')}</ul>` : '');
        pune('citite', citite.length ? `${cap('citite', 'eye')}<div class="pop-articles-list">${R.listaPopulare(citite.slice(0, 4))}</div>` : '');
    }).catch(e => laEroare(['principal', 'recente', 'categorii', 'citite'], e));

    const proiecte = R.incarca('proiecte').then(l => pune('proiecte', `<div class="sidebar-header"><h2>${ic('scroll')} ${titlu('proiecte')}</h2></div>
        <div class="projects-list">${l.slice(0, 2).map(p => `<article class="project-card">${R.img(p.imagine_url, 'proiect')}<div><h3>${esc(p.nume_proiect)}</h3>
            <p class="author-info">${esc([p.elev, R.clasaText(p.clasa)].filter(Boolean).join(', '))}</p>${p.concurs ? `<p class="contest-info">${esc(p.concurs)}</p>` : ''}
            ${p.premiu ? `<p class="premiu">${ic('trophy')} ${esc(p.premiu)}</p>` : ''}<a class="btn-vezi" href="${R.linkProiect(p)}" aria-label="Vezi proiectul ${esc(p.nume_proiect)}">Vezi proiect ${ic('arrow-right-long')}</a></div></article>`).join('') || '<p class="stare">Niciun proiect momentan.</p>'}</div>
        <a class="btn-toate-proiectele" href="proiecte.html">Vezi toate proiectele</a>`)).catch(e => laEroare(['proiecte'], e));

    const bac = R.incarca('subiecte_bac').then(l => {
        l.sort((x, y) => (y.an || 0) - (x.an || 0));
        pune('bac', `${cap('bac', 'graduation-cap', 'bac.html')}<div class="bac-home-grid">${l.slice(0, 3).map(x => `<a class="bac-card" href="${R.linkSubiect(x)}"><img src="assets/bac.webp" alt="" loading="lazy">
            <span class="bac-card-info"><h3>${esc(R.numeSubiect(x))}</h3><p>${ic('calendar-days')} ${esc(x.sesiune || R.TIP_BAC[x.tip] || '')}</p></span></a>`).join('') || '<p class="stare">Momentan nu au fost publicate subiecte.</p>'}</div>`);
    }).catch(e => laEroare(['bac'], e));
    await Promise.all([articole, proiecte, bac]);
    zona.setAttribute('aria-busy', 'false');
})();
