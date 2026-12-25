/* Pagina unui articol: text, cuprins, articolul anterior și următor, articole asemănătoare. */
(async function () {
    'use strict';
    const R = window.Revista, { esc, ic } = R, zona = document.getElementById('articol');
    let lista;
    try { lista = await R.incarca('articole', { complet: true }); } catch (e) { return R.eroare(zona, e); }
    const i = lista.findIndex(x => String(x.id) === R.param('id')), a = lista[i];
    if (!a) return R.gol(zona, 'Articolul nu a fost găsit', 'Este posibil să fi fost retras sau linkul să fie greșit.', '<a class="btn" href="articole.html">Vezi toate articolele</a>');
    await R.setariGata;
    R.titluPagina(a.titlu);
    document.querySelector('meta[name="description"]').content = R.extras(a.rezumat, 155);
    const { html, cuprins } = window.RevistaText.formateaza(a.continut), k = R.normalizeaza(a.categorie);
    const alte = lista.filter(x => x !== a), asemanatoare = [...alte.filter(x => R.normalizeaza(x.categorie) === k), ...alte.filter(x => R.normalizeaza(x.categorie) !== k)].slice(0, 2);
    const vecin = (x, t, c) => x ? `<a class="${c}" href="${R.linkArticol(x)}"><small>${t}</small>${esc(x.titlu)}</a>` : '<span></span>';
    zona.innerHTML = `<article>
        <a class="link-inapoi" href="articole.html">${ic('arrow-left')} Toate articolele</a>
        ${a.categorie ? `<a class="eticheta-categorie" href="${R.linkCategorie(a.categorie)}">${esc(a.categorie)}</a>` : ''}
        <h1 class="single-article-title">${esc(a.titlu)}</h1>${a.descriere ? `<p class="articol-descriere">${esc(a.descriere)}</p>` : ''}
        <div class="article-meta">${R.meta(a)}</div>
        ${R.urlSigur(a.imagine) ? R.img(a.imagine, 'articol', a.titlu, { clasa: 'single-article-hero', prioritar: true }) : ''}
        ${cuprins.length >= 3 ? `<nav class="cuprins" aria-label="Cuprins"><h2>Cuprins</h2><ol>${cuprins.map(c => `<li class="n${c.h}"><a href="#${c.id}">${esc(c.text)}</a></li>`).join('')}</ol></nav>` : ''}
        <div class="proza single-article-content">${html}</div></article>
        ${alte.length ? `<nav class="vecini" aria-label="Alte articole">${vecin(lista[i + 1], 'Articolul anterior', 'ant')}${vecin(lista[i - 1], 'Articolul următor', 'urm')}</nav>` : ''}`;
    if (asemanatoare.length) zona.insertAdjacentHTML('afterend', `<section class="single-article-container asemanatoare"><h2 class="section-sub-title">Articole asemănătoare</h2><div class="inner-articles-grid">${asemanatoare.map(R.cardArticol).join('')}</div></section>`);
    R.numaraVizita(a.id);
})();
