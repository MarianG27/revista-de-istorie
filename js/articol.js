/* Pagina de citire: deschidere cu fotografie, text, coloană laterală, distribuire și continuarea lecturii.
   Zonele [data-reclama] se creează aici; publicitate.js le completează după ce se termină R.articolGata. */
window.Revista.articolGata = (async function () {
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
    const minute = Math.max(1, Math.round(String(a.continut || '').trim().split(/\s+/).length / 200));
    const alte = lista.filter(x => x !== a), vecini = [[lista[i + 1], 'Articolul anterior'], [lista[i - 1], 'Articolul următor']].filter(v => v[0]);
    const rest = alte.filter(x => !vecini.some(v => v[0] === x));
    const asemanatoare = [...rest.filter(x => R.normalizeaza(x.categorie) === k), ...rest.filter(x => R.normalizeaza(x.categorie) !== k)].slice(0, 3);
    const citite = [...alte].sort((x, y) => y.vizualizari - x.vizualizari).slice(0, 4);
    const adresa = `${location.origin}${location.pathname}?id=${encodeURIComponent(a.id)}`, u = encodeURIComponent(adresa);

    const poza = R.urlSigur(a.imagine);
    zona.className = 'articol-pagina';
    zona.innerHTML = `<article>
        <header class="deschidere${poza ? '' : ' fara-poza'}">
            <div class="deschidere-text"><a class="link-inapoi" href="articole.html">${ic('arrow-left')} Toate articolele</a>
                <div>${a.categorie ? `<a class="deschidere-categorie" href="${R.linkCategorie(a.categorie)}">${esc(a.categorie)}</a>` : ''}
                <h1>${esc(a.titlu)}</h1>${a.descriere ? `<p class="deschidere-descriere">${esc(a.descriere)}</p>` : ''}</div>
                <p class="deschidere-date">${a.autor ? `<span>De ${esc(a.autor)}</span>` : ''}<time datetime="${esc(a.publicat_la)}">${R.dataRo(a.publicat_la)}</time><span>${minute} min de lectură</span></p></div>
            ${poza ? `<figure>${R.img(a.imagine, 'articol', a.titlu, { prioritar: true, marimi: '(max-width: 900px) 100vw, 56vw', focus: a.focalizare })}${a.sursa_imagine ? `<figcaption>${esc(a.sursa_imagine)}</figcaption>` : ''}</figure>` : ''}
        </header>
        <div class="container"><div data-reclama="sus" hidden></div>
        <div class="articol-coloane"><div class="articol-corp">
            <div class="proza single-article-content">${html}</div>
            <div class="distribuie"><strong>Trimite articolul</strong><a href="https://wa.me/?text=${encodeURIComponent(`${a.titlu} ${adresa}`)}" target="_blank" rel="noopener">WhatsApp</a><a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a><button type="button" id="copiaza">Copiază linkul</button><span role="status" class="ascuns-vizual"></span></div>
        </div>
        <aside class="articol-lateral" aria-label="Mai multe din revistă">
            ${cuprins.length >= 3 ? `<nav aria-label="Cuprins"><h2>Cuprins</h2><ol class="cuprins-lista">${cuprins.map(c => `<li class="n${c.h}"><a href="#${c.id}">${esc(c.text)}</a></li>`).join('')}</ol></nav>` : ''}
            ${citite.length ? `<section><h2>Cele mai citite</h2><ol class="citite">${citite.map(x => `<li><a href="${R.linkArticol(x)}">${R.img(x.imagine, 'articol', '', { marimi: '96px', focus: x.focalizare })}<span>${esc(x.titlu)}</span></a></li>`).join('')}</ol></section>` : ''}
            <div data-reclama="lateral" hidden></div>
        </aside></div></div></article>
        ${vecini.length ? `<nav class="container continua" aria-label="Continuă lectura"><h2>Continuă lectura</h2><div class="continua-lista${vecini.length === 1 ? ' unul' : ''}">${vecini.map(([x, t]) => `<a href="${R.linkArticol(x)}">${R.img(x.imagine, 'articol', '', { marimi: '(max-width: 700px) 92vw, 620px', focus: x.focalizare })}<span><small>${t}</small><strong>${esc(x.titlu)}</strong></span></a>`).join('')}</div></nav>` : ''}
        <div class="container"><div data-reclama="final" hidden></div></div>
        ${asemanatoare.length === 3 ? `<section class="container asemanatoare"><h2>Articole asemănătoare</h2><div class="asemanatoare-lista">${asemanatoare.map(x => `<article><a href="${R.linkArticol(x)}" tabindex="-1" aria-hidden="true">${R.img(x.imagine, 'articol', '', { focus: x.focalizare })}</a><p>${esc(x.categorie)}</p><h3><a href="${R.linkArticol(x)}">${esc(x.titlu)}</a></h3></article>`).join('')}</div></section>` : ''}`;

    /* Reclama din text apare numai în articole lungi, între două paragrafe, niciodată lângă o fotografie. */
    const corp = zona.querySelector('.proza'), p = [...corp.children].filter(x => x.tagName === 'P');
    if (p.length >= 4) {
        const loc = p.slice(1, -1).map((x, n) => [Math.abs(n + 2 - p.length / 2), x]).filter(([, x]) => x.nextElementSibling?.tagName === 'P').sort((x, y) => x[0] - y[0])[0];
        loc?.[1].insertAdjacentHTML('afterend', '<div data-reclama="text" hidden></div>');
    }

    document.getElementById('copiaza').addEventListener('click', async e => {
        const b = e.currentTarget, st = b.nextElementSibling;
        try { await navigator.clipboard.writeText(adresa); b.textContent = st.textContent = 'Link copiat'; }
        catch { b.textContent = st.textContent = 'Nu s-a putut copia'; }
        setTimeout(() => { b.textContent = 'Copiază linkul'; st.textContent = ''; }, 2500);
    });
    R.numaraVizita(a.id);
})();
