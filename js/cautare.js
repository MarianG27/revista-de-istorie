/* Căutare în articole, proiecte și resurse BAC; diacriticele nu contează. */
(async function () {
    'use strict';
    const R = window.Revista, { esc } = R, zona = document.getElementById('rezultate'), q = (R.param('q') || '').trim();
    R.titluPagina('Căutare');
    if (q.length < 2) return R.gol(zona, 'Ce cauți?', 'Scrie cel puțin două caractere în caseta de căutare.');
    document.getElementById('termen').textContent = `Rezultatele căutării pentru: „${q}”`;
    const cuv = R.normalizeaza(q).split(/\s+/), are = (...c) => { const t = R.normalizeaza(c.join(' ')); return cuv.every(x => t.includes(x)); };
    const r = await Promise.allSettled([R.incarca('articole', { complet: true }), R.incarca('proiecte'), R.incarca('subiecte_bac')]);
    if (r.every(x => x.status === 'rejected')) return R.eroare(zona, r[0].reason);
    const [art, pro, bac] = r.map(x => x.value || []);
    const grup = (i, t, l) => l.length ? `<section class="section-group"><h2>${R.ic(i)} ${t} (${l.length})</h2>${l.join('')}</section>` : '';
    const rand = (href, t, d, tip) => `<a class="result-item" href="${href}"><span><strong>${esc(t)}</strong>${esc(d)}</span><span class="badge-type">${tip}</span></a>`;
    const scor = a => are(a.titlu) ? 0 : 1;
    const html = grup('newspaper', 'Articole', art.filter(a => are(a.titlu, a.categorie, a.autor, a.continut)).sort((a, b) => scor(a) - scor(b)).map(a => rand(R.linkArticol(a), a.titlu, R.extras(a.rezumat, 110), 'Articol')))
        + grup('scroll', 'Proiectele elevilor', pro.filter(p => are(p.nume_proiect, p.elev, p.concurs, p.premiu, p.descriere)).map(p => rand(R.linkProiect(p), p.nume_proiect, [p.elev, p.concurs].filter(Boolean).join(' · '), 'Proiect')))
        + grup('graduation-cap', 'Subiecte BAC', bac.filter(b => are('BAC bacalaureat istorie subiect', b.an, b.sesiune, b.profil, b.descriere)).map(b => rand(R.linkSubiect(b), R.numeSubiect(b), b.sesiune || b.descriere || '', R.TIP_BAC[b.tip] || 'Subiect')));
    if (html) zona.innerHTML = html;
    else R.gol(zona, 'Niciun rezultat', `Nu am găsit nimic pentru „${q}”. Încearcă un cuvânt mai scurt sau mai general.`, '<a class="btn" href="articole.html">Răsfoiește articolele</a>');
    if (r.some(x => x.status === 'rejected')) zona.insertAdjacentHTML('afterbegin', '<p class="moale">O parte din conținut nu a putut fi căutată acum.</p>');
})();
