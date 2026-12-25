/* Pagina de articole: categorii, căutare, articol recomandat, paginare, articole populare. */
(function () {
    'use strict';
    const R = window.Revista;
    const PE_PAGINA = 8;
    const $ = id => document.getElementById(id);
    let articole = [], categorii = [], filtrate = [];
    let categorie = 'toate', text = '', pagina = 1;

    const poza = a => R.esc(R.urlSigur(a.imagine || a.imagine_url, R.IMG.articol));
    const link = a => `articol.html?id=${encodeURIComponent(a.id)}`;
    const meta = a => `<span><i class="fa-solid fa-user"></i> ${R.esc(a.autor || 'Admin')}</span>
        <span><i class="fa-solid fa-calendar-days"></i> ${R.dataRo(a.created_at)}</span>`;

    function alegeCategoria(cheie) {
        categorie = cheie;
        document.querySelectorAll('#dynamic-categories-list .filter-btn').forEach(b =>
            b.classList.toggle('active', b.dataset.categorie === cheie));
        aplica();
    }

    function construiesteCategorii() {
        const lista = $('dynamic-categories-list');
        lista.innerHTML = [['toate', 'Toate'], ...categorii.map(c => [R.normalizeaza(c), c])]
            .map(([cheie, nume]) => `<button type="button" class="filter-btn" data-categorie="${R.esc(cheie)}">${R.esc(nume.toUpperCase())}</button>`).join('');
        const lateral = categorii.map(c => {
            const n = articole.filter(a => R.normalizeaza(a.categorie) === R.normalizeaza(c)).length;
            return `<li><button type="button" data-categorie="${R.esc(R.normalizeaza(c))}"><span>${R.esc(c)}</span>
                <span class="cat-count">${n} ${n === 1 ? 'articol' : 'articole'}</span></button></li>`;
        }).join('');
        $('lista-categorii-public').innerHTML = lateral +
            `<li class="cat-total"><button type="button" data-categorie="toate"><span>TOTAL ARTICOLE</span><span class="cat-count">${articole.length}</span></button></li>`;
        [lista, $('lista-categorii-public')].forEach(el => el.addEventListener('click', e => {
            const b = e.target.closest('[data-categorie]');
            if (b) alegeCategoria(b.dataset.categorie);
        }));
        initSageti(lista);
    }

    function initSageti(lista) {
        const st = $('slide-left'), dr = $('slide-right');
        const verifica = () => {
            st.hidden = lista.scrollLeft <= 5;
            dr.hidden = lista.scrollLeft >= lista.scrollWidth - lista.clientWidth - 5;
        };
        st.addEventListener('click', () => lista.scrollBy({ left: -200 }));
        dr.addEventListener('click', () => lista.scrollBy({ left: 200 }));
        lista.addEventListener('scroll', verifica);
        window.addEventListener('resize', verifica);
        document.fonts?.ready.then(verifica);
        verifica();
    }

    function aplica() {
        filtrate = articole.filter(a =>
            (categorie === 'toate' || R.normalizeaza(a.categorie) === categorie) &&
            (!text || [a.titlu, a.continut, a.autor].some(c => R.normalizeaza(c).includes(text))));
        afiseazaRecomandat();
        afiseazaPagina(1);
    }

    function afiseazaRecomandat() {
        const zona = $('articol-recomandat');
        const a = articole.find(x => x.recomandat === true) || articole[0];
        zona.hidden = !a || !!text || (categorie !== 'toate' && R.normalizeaza(a.categorie) !== categorie);
        if (zona.hidden) return;
        zona.innerHTML = `
            <img src="${poza(a)}" data-rezerva="articol" alt="${R.esc(a.titlu)}">
            <div class="featured-horiz-content">
                <span class="feat-badge">ARTICOL RECOMANDAT</span>
                <span class="feat-epoch">${R.esc((a.categorie || 'Istorie').toUpperCase())}</span>
                <h3>${R.esc(a.titlu)}</h3>
                <div class="article-meta">${meta(a)}</div>
                <p>${R.esc(R.extras(a.continut, 160))}</p>
                <a href="${link(a)}" class="btn-citeste-art">CITEȘTE ARTICOLUL <i class="fa-solid fa-arrow-right"></i></a>
            </div>`;
    }

    function afiseazaPagina(p) {
        pagina = p;
        const curente = filtrate.slice((p - 1) * PE_PAGINA, p * PE_PAGINA);
        if (curente.length === 0) R.afiseazaGol($('grila-articole'), 'Nu s-a găsit niciun articol.');
        else $('grila-articole').innerHTML = curente.map(a => `
            <article class="grid-art-card">
                <div class="grid-art-img">
                    <img src="${poza(a)}" data-rezerva="articol" alt="${R.esc(a.titlu)}" loading="lazy">
                    <div class="art-badges">
                        ${a.recomandat === true ? '<span class="art-badge-tag art-badge-recomandat">RECOMANDAT</span>' : ''}
                        <span class="art-badge-tag">${R.esc((a.categorie || 'Istorie').toUpperCase())}</span>
                    </div>
                </div>
                <div class="grid-art-info">
                    <h4>${R.esc(a.titlu)}</h4>
                    <div class="art-meta-small">${meta(a)}</div>
                    <p>${R.esc(R.extras(a.continut, 100))}</p>
                    <a href="${link(a)}" class="read-more-link">CITEȘTE ARTICOLUL <i class="fa-solid fa-arrow-right"></i></a>
                </div>
            </article>`).join('');

        const pagini = Math.ceil(filtrate.length / PE_PAGINA);
        const zona = $('paginare-articole');
        zona.innerHTML = '';
        for (let i = 1; pagini > 1 && i <= pagini; i++) {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = i;
            b.className = 'pag-number' + (i === pagina ? ' active' : '');
            b.addEventListener('click', () => {
                afiseazaPagina(i);
                document.querySelector('.section-sub-title').scrollIntoView({ behavior: 'smooth' });
            });
            zona.appendChild(b);
        }
    }

    function afiseazaPopulare() {
        const top = [...articole].sort((a, b) => (b.vizualizari || 0) - (a.vizualizari || 0)).slice(0, 3);
        $('lista-articole-populare-sidebar').innerHTML = top.map((a, i) => `
            <a class="pop-art-item" href="${link(a)}">
                <span class="pop-number">${i + 1}</span>
                <img src="${poza(a)}" data-rezerva="articol" alt="" loading="lazy">
                <div class="pop-art-meta"><h5>${R.esc(a.titlu)}</h5>
                    <span><i class="fa-solid fa-eye"></i> ${a.vizualizari || 0} vizualizări</span></div>
            </a>`).join('');
    }

    async function porneste() {
        try {
            const [arts, cats] = await Promise.all([
                R.incarcaTabel('articole'),
                /* Fără tabelul de categorii pagina merge oricum, cu cele găsite în articole. */
                R.incarcaTabel('categorii', 'nume', true).catch(e => { console.error(e); return []; })
            ]);
            articole = arts;
            const unice = new Map();
            [...cats.map(c => c.nume), ...arts.map(a => a.categorie)].filter(Boolean)
                .forEach(n => { if (!unice.has(R.normalizeaza(n))) unice.set(R.normalizeaza(n), n.trim()); });
            categorii = [...unice.values()].sort((a, b) => a.localeCompare(b, 'ro'));
        } catch (err) {
            $('articol-recomandat').hidden = true;
            return R.afiseazaEroare($('grila-articole'), err);
        }
        construiesteCategorii();
        afiseazaPopulare();
        alegeCategoria('toate');
        $('cautare-articol').addEventListener('input', e => { text = R.normalizeaza(e.target.value); aplica(); });
    }
    document.addEventListener('DOMContentLoaded', porneste);
})();
