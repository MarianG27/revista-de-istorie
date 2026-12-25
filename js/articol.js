/* Pagina unui articol. */
(function () {
    'use strict';
    const R = window.Revista;
    const $ = id => document.getElementById(id);

    /* O vizualizare se numără o singură dată pe sesiune de browser pentru fiecare articol. */
    async function contorizeaza(id) {
        const cheie = `vazut-${id}`;
        if (sessionStorage.getItem(cheie)) return;
        const { error } = await R.db.rpc('incrementeaza_vizualizari', { articol_id: id });
        if (error) console.warn('[Revista] Vizualizarea nu a fost numărată:', error.message);
        else sessionStorage.setItem(cheie, '1');
    }

    async function porneste() {
        const id = new URLSearchParams(location.search).get('id');
        const zona = $('articol-zona');
        let a;
        try {
            a = id && (await R.incarcaTabel('articole')).find(x => String(x.id) === id);
        } catch (err) { return R.afiseazaEroare(zona, err); }
        if (!a) {
            zona.innerHTML = `<div class="stare-mesaj"><h1>Articolul nu a fost găsit</h1>
                <p>Este posibil să fi fost șters sau linkul să fie greșit.</p><a class="btn-citeste" href="articole.html">VEZI TOATE ARTICOLELE</a></div>`;
            return;
        }
        document.title = `${a.titlu} - Revista de Istorie`;
        const img = R.urlSigur(a.imagine || a.imagine_url);
        zona.innerHTML = `
            <a class="link-inapoi" href="articole.html"><i class="fa-solid fa-arrow-left"></i> Toate articolele</a>
            <span class="eticheta-categorie">${R.esc((a.categorie || 'Istorie').toUpperCase())}</span>
            <h1 class="single-article-title">${R.esc(a.titlu)}</h1>
            <div class="article-meta">
                <span><i class="fa-solid fa-user"></i> de ${R.esc(a.autor || 'Admin')}</span>
                <span><i class="fa-solid fa-calendar-days"></i> ${R.dataRo(a.created_at)}</span>
            </div>
            ${img ? `<img src="${R.esc(img)}" data-rezerva="articol" alt="${R.esc(a.titlu)}" class="single-article-hero">` : ''}
            <div class="single-article-content">${R.esc(a.continut)}</div>`;
        contorizeaza(a.id);
    }
    document.addEventListener('DOMContentLoaded', porneste);
})();
