/* Rezultatele căutării globale: articole, proiecte și subiecte BAC. */
(function () {
    'use strict';
    const R = window.Revista;

    function grup(pictograma, titlu, randuri) {
        if (randuri.length === 0) return '';
        return `<section class="section-group"><h3><i class="fa-solid ${pictograma}"></i> ${titlu} (${randuri.length})</h3>${randuri.join('')}</section>`;
    }
    const rand = (href, titlu, detaliu, tip, clasa) => `
        <a class="result-item" href="${href}">
            <div class="result-info"><h4>${R.esc(titlu)}</h4><p>${R.esc(detaliu)}</p></div>
            <span class="badge-type ${clasa}">${tip}</span>
        </a>`;

    document.addEventListener('DOMContentLoaded', async () => {
        const zona = document.getElementById('results-target');
        const termen = (new URLSearchParams(location.search).get('q') || '').trim();
        document.getElementById('search-term-text').textContent = termen || '…';
        document.querySelector('form.search-box').elements.q.value = termen;
        if (termen.length < 2) return R.afiseazaGol(zona, 'Scrie cel puțin 2 caractere în caseta de căutare.');

        /* Toate cuvintele căutate trebuie să apară, în orice ordine. */
        const cuvinte = R.normalizeaza(termen).split(/\s+/);
        const gasit = (...campuri) => {
            const t = R.normalizeaza(campuri.join(' '));
            return cuvinte.every(c => t.includes(c));
        };
        const rez = await Promise.allSettled(['articole', 'proiecte', 'subiecte_bac'].map(t => R.incarcaTabel(t)));
        if (rez.every(r => r.status === 'rejected')) return R.afiseazaEroare(zona, rez[0].reason);
        const [art, proj, bac] = rez.map(r => r.value || []);

        const html =
            grup('fa-newspaper', 'Articole', art.filter(a => gasit(a.titlu, a.categorie, a.autor, a.continut))
                .map(a => rand(`articol.html?id=${encodeURIComponent(a.id)}`, a.titlu, `Categorie: ${a.categorie || 'General'}`, 'Articol', ''))) +
            grup('fa-scroll', 'Proiectele elevilor', proj.filter(p => gasit(p.nume_proiect, p.elev, p.concurs, p.premiu))
                .map(p => rand(`proiect.html?id=${encodeURIComponent(p.id)}`, p.nume_proiect, `Realizat de: ${p.elev || 'Elev'}`, 'Proiect', 'badge-proiect'))) +
            grup('fa-graduation-cap', 'Subiecte BAC', bac.filter(b => gasit('BAC bacalaureat istorie', b.an, b.sesiune, b.profil))
                .map(b => rand(R.linkSubiect(b), `BAC Istorie ${b.an} - ${b.sesiune}`, b.profil || 'Toate profilurile', 'Subiect BAC', 'badge-bac')));
        const partial = rez.some(r => r.status === 'rejected')
            ? '<p class="stare-mesaj">O parte din conținut nu a putut fi căutată acum.</p>' : '';
        if (html) zona.innerHTML = partial + html;
        else R.afiseazaGol(zona, `Nu s-a găsit niciun rezultat pentru „${termen}”. Încearcă alte cuvinte cheie.`);
    });
})();
