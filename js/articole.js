/* Pagina de articole: articol recomandat, categorii, căutare, paginare, articole populare.
   Filtrele rămân în adresă, deci pot fi trimise ca link. */
(async function () {
    'use strict';
    const R = window.Revista, { esc, ic } = R, $ = id => document.getElementById(id), PE_PAGINA = 8;
    const zona = $('lista'), url = new URLSearchParams(location.search);
    const f = { categorie: url.get('categorie') || '', text: url.get('text') || '', pagina: Math.max(1, parseInt(url.get('pagina')) || 1) };
    R.titluPagina('Articole');
    zona.innerHTML = R.schelet(4);
    let articole, categorii;
    try { [articole, categorii] = await Promise.all([R.incarca('articole', { complet: true }), R.incarca('categorii').catch(() => [])]); }
    catch (e) { document.querySelectorAll('.sidebar-widget').forEach(x => { x.hidden = true; }); return R.eroare(zona, e); }
    const nume = new Map();
    [...categorii.map(c => c.nume), ...articole.map(a => a.categorie)].filter(Boolean).forEach(n => { if (!nume.has(R.normalizeaza(n))) nume.set(R.normalizeaza(n), n); });
    const cate = k => articole.filter(a => R.normalizeaza(a.categorie) === k).length;
    const ordonate = [...nume].sort((a, b) => a[1].localeCompare(b[1], 'ro'));
    $('filtre-categorii').innerHTML = [['', 'Toate'], ...ordonate.map(([, n]) => [n, n])].map(([v, t]) => `<button type="button" class="filter-btn" data-c="${esc(v)}">${esc(t)}</button>`).join('');
    $('categorii').innerHTML = ordonate.map(([k, n]) => `<li><button type="button" data-c="${esc(n)}">${esc(n)}<span class="cat-count">${R.plural(cate(k), 'articol', 'articole')}</span></button></li>`).join('')
        + `<li><button type="button" data-c="">TOTAL ARTICOLE<span class="cat-count">${articole.length}</span></button></li>`;
    const citite = articole.filter(a => a.vizualizari > 0).sort((a, b) => b.vizualizari - a.vizualizari).slice(0, 3);
    $('populare').innerHTML = R.listaPopulare(citite);
    $('populare').parentElement.hidden = !citite.length;
    $('cauta').value = f.text;
    const rec = articole.find(a => a.recomandat) || articole[0];
    if (rec) $('recomandat').innerHTML = `${R.img(rec.imagine, 'articol', '', { prioritar: true })}<div class="featured-horiz-content"><span class="feat-badge">Articol recomandat</span>
        ${rec.categorie ? `<span class="feat-epoch">${esc(rec.categorie)}</span>` : ''}<h2>${esc(rec.titlu)}</h2><div class="article-meta">${R.meta(rec)}</div>
        <p>${esc(R.extras(rec.rezumat, 160))}</p><a class="btn-citeste-art" href="${R.linkArticol(rec)}">Citește articolul ${ic('arrow-right')}</a></div>`;

    function afiseaza(derulare) {
        const k = R.normalizeaza(f.categorie), cuv = R.normalizeaza(f.text).split(/\s+/).filter(Boolean);
        const l = articole.filter(a => (!k || R.normalizeaza(a.categorie) === k) && cuv.every(c => R.normalizeaza([a.titlu, a.autor, a.categorie, a.continut].join(' ')).includes(c)));
        const pagini = Math.max(1, Math.ceil(l.length / PE_PAGINA));
        f.pagina = Math.min(f.pagina, pagini);
        document.querySelectorAll('.filter-btn').forEach(b => b.setAttribute('aria-pressed', R.normalizeaza(b.dataset.c) === k));
        $('recomandat').hidden = !rec || !!cuv.length || (!!k && R.normalizeaza(rec.categorie) !== k);
        $('titlu-lista').textContent = cuv.length ? `Rezultate: ${R.plural(l.length, 'articol', 'articole')}` : k ? nume.get(k) || f.categorie : 'Toate articolele';
        if (l.length) zona.innerHTML = l.slice((f.pagina - 1) * PE_PAGINA, f.pagina * PE_PAGINA).map(R.cardArticol).join('');
        else if (!articole.length) R.gol(zona, 'Primele articole apar în curând');
        else {
            R.gol(zona, 'Niciun articol găsit', 'Încearcă alte cuvinte sau altă categorie.', '<button type="button" class="btn">Arată toate articolele</button>');
            zona.querySelector('button').addEventListener('click', () => { Object.assign(f, { categorie: '', text: '', pagina: 1 }); $('cauta').value = ''; afiseaza(); });
        }
        R.paginare($('paginare'), pagini, f.pagina, p => { f.pagina = p; afiseaza(true); });
        const q = new URLSearchParams();
        if (f.categorie) q.set('categorie', f.categorie);
        if (f.text) q.set('text', f.text);
        if (f.pagina > 1) q.set('pagina', f.pagina);
        history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
        if (derulare) $('titlu-lista').scrollIntoView({ block: 'start' });
    }
    [$('filtre-categorii'), $('categorii')].forEach((z, i) => z.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { f.categorie = b.dataset.c; f.pagina = 1; afiseaza(!!i); } }));
    $('cauta').addEventListener('input', e => { f.text = e.target.value.trim(); f.pagina = 1; afiseaza(); });
    afiseaza();
})();
