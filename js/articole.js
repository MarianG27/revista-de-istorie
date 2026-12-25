/* Pagina Articole: articolul principal, epocile, căutarea, ordonarea și lista încărcată treptat.
   Alegerile rămân în adresă, deci pot fi trimise ca link. */
(async function () {
    'use strict';
    const R = window.Revista, { esc, ic } = R, $ = id => document.getElementById(id), PRIMELE = 3, LOT = 8;
    /* Imaginile epocilor: opere în domeniul public, de pe Wikimedia Commons. */
    const EPOCI = [
        ['romani', ['istoria romanilor'], 'Marea Adunare Națională de la Alba Iulia, 1 decembrie 1918, foto: Samoilă Mârza', 'AsambleaDeAlbaIulia19181201.jpg'],
        ['universala', ['istoria universala', 'istorie universala'], 'Abraham Ortelius, „Typus Orbis Terrarum”, 1570', 'OrteliusWorldMap1570.jpg'],
        ['antichitate', ['antichitate', 'antichitatea'], 'Mozaicul lui Alexandru (detaliu), Pompeii, Muzeul Național de Arheologie din Napoli', 'Battle_of_Issus_mosaic_-_Museo_Archeologico_Nazionale_-_Naples_2013-05-16_16-25-06_BW.jpg'],
        ['medie', ['evul mediu', 'istorie medievala', 'istoria medievala'], 'Tapiseria de la Bayeux (detaliu), secolul al XI-lea', 'Bayeux_Tapestry_scene57_Harold_death.jpg'],
        ['moderna', ['epoca moderna', 'istoria moderna', 'istorie moderna'], 'Adolph Menzel, „Laminorul”, 1872–1875', 'Adolph_Menzel_-_Eisenwalzwerk_-_Google_Art_Project.jpg'],
        ['personalitati', ['personalitati istorice', 'personalitati'], 'Jacques-Louis David, „Împăratul Napoleon în cabinetul său de la Tuileries”, 1812', 'Jacques-Louis_David_-_The_Emperor_Napoleon_in_His_Study_at_the_Tuileries_-_Google_Art_Project.jpg'],
        ['contemporana', ['istorie contemporana', 'istoria contemporana', 'epoca contemporana'], 'Buzz Aldrin pe Lună, 1969, foto: Neil Armstrong / NASA', 'Aldrin_Apollo_11_original.jpg']
    ];
    const url = new URLSearchParams(location.search);
    const f = { categorie: url.get('categorie') || '', text: url.get('text') || '', sortare: url.get('sortare') === 'citite' ? 'citite' : 'recente' };
    let vizibile = PRIMELE + LOT;
    R.titluPagina('Articole');
    $('epoci').innerHTML = R.schelet(7); $('lista').innerHTML = R.schelet(3);
    R.setariGata.then(s => { $('descriere').textContent = s.descriere; });

    let articole, categorii;
    try {
        [articole, categorii] = await Promise.all([R.incarca('articole', { complet: true }), R.incarca('categorii').catch(() => []),
            /* Reclamele se așază odată cu lista, ca textul să nu sară; nu le așteptăm însă mai mult de două secunde. */
            Promise.race([R.reclameGata, new Promise(r => setTimeout(r, 2000))])]);
    } catch (e) {
        for (const id of ['coperta', 'zona-epoci']) $(id).hidden = true;
        document.querySelector('.unelte-lista').hidden = true;
        return R.eroare($('lista'), e);
    }

    const norm = R.normalizeaza, minute = a => Math.max(1, Math.round(String(a.continut || '').trim().split(/\s+/).length / 200));
    const detalii = a => `<p class="detalii"><time datetime="${esc(a.publicat_la)}">${R.dataRo(a.publicat_la)}</time><span>${minute(a)} min de lectură</span></p>`;
    const caut = new Map(articole.map(a => [a, norm([a.titlu, a.autor, a.categorie, a.descriere, a.continut].join(' '))]));

    // ---------- Articolul principal ----------
    const principal = articole.find(a => a.recomandat) || articole[0];
    if (principal) $('coperta').innerHTML = `<figure><a href="${R.linkArticol(principal)}" tabindex="-1" aria-hidden="true">${R.img(principal.imagine, 'articol', '', { prioritar: true, marimi: '(max-width: 900px) 92vw, 900px', focus: principal.focalizare })}</a>
            ${principal.sursa_imagine ? `<figcaption>${esc(principal.sursa_imagine)}</figcaption>` : ''}</figure>
        <div class="coperta-text">${principal.categorie ? `<p class="categorie">${esc(principal.categorie)}</p>` : ''}<h2><a href="${R.linkArticol(principal)}">${esc(principal.titlu)}</a></h2>
            <p class="rezumat">${esc(R.extras(principal.rezumat, 170))}</p>${detalii(principal)}<a class="btn-coperta" href="${R.linkArticol(principal)}">Citește articolul ${ic('arrow-right')}</a></div>`;
    else $('coperta').hidden = true;

    // ---------- Epocile ----------
    const nume = new Map();
    [...categorii.map(c => c.nume), ...articole.map(a => a.categorie)].filter(Boolean).forEach(n => { if (!nume.has(norm(n))) nume.set(norm(n), n); });
    const epoca = k => EPOCI.findIndex(e => e[1].includes(k));
    const lista = [...nume].map(([k, n]) => {
        const ale = articole.filter(a => norm(a.categorie) === k), i = epoca(k);
        return { k, n, i: i < 0 ? 99 : i, cate: ale.length, poza: i >= 0 ? `assets/cat-${EPOCI[i][0]}.webp` : ale[0]?.imagine, focus: i >= 0 ? '' : ale[0]?.focalizare };
    }).filter(c => c.cate || c.i < 99).sort((a, b) => a.i - b.i || a.n.localeCompare(b.n, 'ro'));
    $('epoci').innerHTML = lista.map(c => `<button type="button" class="epoca" data-c="${esc(c.n)}">${R.img(c.poza, 'articol', '', { marimi: '240px', focus: c.focus })}
        <span class="epoca-text"><strong>${esc(c.n)}</strong><small>${c.cate ? R.plural(c.cate, 'articol', 'articole') : 'În pregătire'}</small></span></button>`).join('');
    $('zona-epoci').hidden = !lista.length;
    $('surse').innerHTML = lista.filter(c => c.i < 99).map(c => `<li>${esc(c.n)}: <a href="https://commons.wikimedia.org/wiki/File:${encodeURI(EPOCI[c.i][3])}" target="_blank" rel="noopener">${esc(EPOCI[c.i][2])}</a>, domeniu public.</li>`).join('')
        + articole.filter(a => a.sursa_imagine).map(a => `<li>${esc(a.titlu)}: ${esc(a.sursa_imagine)}.</li>`).join('');

    // ---------- Lateral ----------
    const citite = articole.filter(a => a.vizualizari > 0).sort((a, b) => b.vizualizari - a.vizualizari).slice(0, 5);
    $('populare').innerHTML = citite.map(a => `<li><a href="${R.linkArticol(a)}">${esc(a.titlu)}</a><small>${R.plural(+a.vizualizari, 'citire', 'citiri')}</small></li>`).join('');
    $('zona-citite').hidden = !citite.length;

    // ---------- Lista ----------
    const card = (a, lat) => `<article class="card-articol${lat ? ' lat' : ''}"><a class="card-poza" href="${R.linkArticol(a)}" tabindex="-1" aria-hidden="true">${R.img(a.imagine, 'articol', '', { marimi: lat ? '(max-width: 700px) 92vw, 620px' : '(max-width: 700px) 92vw, 480px', focus: a.focalizare })}</a>
        <div>${a.categorie ? `<p class="categorie">${esc(a.categorie)}</p>` : ''}<h3><a href="${R.linkArticol(a)}">${esc(a.titlu)}</a></h3><p class="rezumat">${esc(R.extras(a.rezumat, lat ? 200 : 130))}</p>${detalii(a)}
        <a class="citeste" href="${R.linkArticol(a)}" aria-label="Citește mai mult: ${esc(a.titlu)}">Citește mai mult ${ic('arrow-right')}</a></div></article>`;
    /* Cu un număr impar, primul card ocupă tot rândul, ca grila să nu rămână știrbă. */
    const grila = l => l.map((a, i) => card(a, l.length % 2 === 1 && !i)).join('');

    function afiseaza() {
        const k = norm(f.categorie), cuv = norm(f.text).split(/\s+/).filter(Boolean), filtrat = !!(k || cuv.length);
        const l = articole.filter(a => (!k || norm(a.categorie) === k) && cuv.every(c => caut.get(a).includes(c)) && (filtrat || f.sortare === 'citite' || articole.length === 1 || a !== principal));
        if (f.sortare === 'citite') l.sort((a, b) => (b.vizualizari || 0) - (a.vizualizari || 0));
        document.querySelectorAll('.epoca').forEach(b => b.setAttribute('aria-pressed', norm(b.dataset.c) === k));
        $('toate').hidden = !filtrat;
        $('titlu-lista').textContent = cuv.length ? 'Rezultatele căutării' : k ? nume.get(k) || f.categorie : f.sortare === 'citite' ? 'Cele mai citite' : 'Cele mai recente';
        $('numar').textContent = filtrat ? `${R.plural(l.length, 'articol găsit', 'articole găsite')}${cuv.length && k ? ` în ${nume.get(k) || f.categorie}` : ''}` : '';
        const arat = l.slice(0, vizibile), unu = arat.length <= PRIMELE + 1 ? arat : arat.slice(0, PRIMELE), doi = arat.slice(unu.length);
        if (l.length) $('lista').innerHTML = grila(unu);
        else if (!articole.length) R.gol($('lista'), 'Primele articole apar în curând');
        else {
            const goala = k && !cuv.length && lista.some(c => c.k === k && !c.cate);
            R.gol($('lista'), goala ? 'Aici nu sunt încă articole' : 'Niciun articol găsit', goala ? 'Până apare primul, poți citi din celelalte epoci.' : 'Încearcă alte cuvinte sau altă epocă.', '<button type="button" class="btn">Arată toate articolele</button>');
            $('lista').querySelector('button').addEventListener('click', () => { reseteaza(); $('titlu-lista').scrollIntoView({ block: 'center' }); });
        }
        $('lista-2').innerHTML = grila(doi);
        $('loc-grup').classList.toggle('fara-loc', !doi.length);
        $('zona-mai-multe').hidden = l.length <= vizibile;
        const q = new URLSearchParams();
        if (f.categorie) q.set('categorie', f.categorie);
        if (f.text) q.set('text', f.text);
        if (f.sortare === 'citite') q.set('sortare', 'citite');
        history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
        return unu.length;
    }
    function reseteaza() { f.categorie = f.text = ''; $('cauta').value = ''; vizibile = PRIMELE + LOT; afiseaza(); }
    $('epoci').addEventListener('click', e => {
        const b = e.target.closest('.epoca'); if (!b) return;
        f.categorie = norm(f.categorie) === norm(b.dataset.c) ? '' : b.dataset.c;
        vizibile = PRIMELE + LOT; afiseaza();
        $('zona-lista').scrollIntoView({ block: 'start' });
    });
    $('toate').addEventListener('click', reseteaza);
    $('cauta').value = f.text; $('sortare').value = f.sortare;
    $('cauta').addEventListener('input', e => { f.text = e.target.value.trim(); vizibile = PRIMELE + LOT; afiseaza(); });
    $('sortare').addEventListener('change', e => { f.sortare = e.target.value; vizibile = PRIMELE + LOT; afiseaza(); });
    $('mai-multe').addEventListener('click', () => {
        const vechi = vizibile; vizibile += LOT;
        const n = afiseaza();
        /* Tastatura continuă de la primul articol nou. */
        document.querySelectorAll('#lista-2 h3 a')[vechi - n]?.focus({ preventScroll: true });
    });
    afiseaza();
    if (f.categorie) $('epoci').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
})();
