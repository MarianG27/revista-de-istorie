/* Catalogul de proiecte: filtre, căutare, statistici, paginare. */
(function () {
    'use strict';
    const R = window.Revista;
    const PE_PAGINA = 4;
    const $ = id => document.getElementById(id);
    let proiecte = [], filtrate = [], pagina = 1;

    const link = p => `proiect.html?id=${encodeURIComponent(p.id)}`;
    const poza = p => R.esc(R.urlSigur(p.imagine_url, R.IMG.proiect));
    const valori = camp => [...new Set(proiecte.map(p => String(p[camp] ?? '').trim()).filter(Boolean))];

    function umpleSelect(id, toate, optiuni) {
        $(id).innerHTML = `<option value="">${toate}</option>` +
            optiuni.map(([v, t]) => `<option value="${R.esc(v)}">${R.esc(t)}</option>`).join('');
    }

    function filtreaza() {
        const conc = $('filtru-concurs').value, cls = $('filtru-clasa').value, prem = $('filtru-premiu').value;
        const text = R.normalizeaza($('cautare-text').value);
        const egal = (camp, v) => !v || String(camp ?? '').trim() === v;
        filtrate = proiecte.filter(p => egal(p.concurs, conc) && egal(p.clasa, cls) && egal(p.premiu, prem) &&
            (!text || R.normalizeaza(p.nume_proiect).includes(text) || R.normalizeaza(p.elev).includes(text)));
        afiseaza(1);
    }

    function pictograma(f) {
        if (/^PPTX?$/.test(f)) return 'fa-file-powerpoint';
        if (/^DOCX?$/.test(f)) return 'fa-file-word';
        if (/^(ZIP|RAR)$/.test(f)) return 'fa-file-zipper';
        if (f === 'PDF') return 'fa-file-pdf';
        return 'fa-file';
    }

    function afiseaza(p) {
        pagina = p;
        const grila = $('proiecte-target-grid');
        const curente = filtrate.slice((p - 1) * PE_PAGINA, p * PE_PAGINA);
        if (curente.length === 0) R.afiseazaGol(grila, 'Niciun proiect găsit.');
        else grila.innerHTML = curente.map(pr => {
            const f = (pr.tip_fisier || 'PDF').toUpperCase();
            return `<div class="catalog-project-card">
                <div class="catalog-proj-img">
                    <img src="${poza(pr)}" data-rezerva="proiect" alt="${R.esc(pr.nume_proiect)}" loading="lazy">
                    <span class="file-badge ${R.esc(f.toLowerCase())}">${R.esc(f)}</span>
                </div>
                <div class="catalog-proj-body">
                    <h4>${R.esc(pr.nume_proiect)}</h4>
                    <p class="proj-detail"><i class="fa-solid fa-award"></i> ${R.esc(pr.concurs || 'Eveniment')}</p>
                    ${pr.premiu ? `<p class="proj-premiu-gold"><i class="fa-solid fa-trophy"></i> ${R.esc(pr.premiu)}</p>` : ''}
                    <p class="proj-detail"><i class="fa-solid fa-user"></i> Elevi: ${R.esc(pr.elev || '-')} | ${R.esc(R.clasaText(pr.clasa))}</p>
                    <div class="proj-footer">
                        <span class="file-size"><i class="fa-solid ${pictograma(f)}"></i> Format ${R.esc(f)}</span>
                        <a href="${link(pr)}" class="btn-action-proj">DESCHIDE</a>
                    </div>
                </div>
            </div>`;
        }).join('');
        paginare();
    }

    function paginare() {
        const zona = $('paginatie-container');
        const n = Math.ceil(filtrate.length / PE_PAGINA);
        zona.innerHTML = '';
        if (n <= 1) return;
        const buton = (html, tinta, clasa, eticheta) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = clasa;
            b.innerHTML = html;
            b.setAttribute('aria-label', eticheta);
            b.disabled = tinta < 1 || tinta > n;
            b.addEventListener('click', () => {
                afiseaza(tinta);
                document.querySelector('.advanced-filter-bar').scrollIntoView({ behavior: 'smooth' });
            });
            zona.appendChild(b);
        };
        buton('<i class="fa-solid fa-chevron-left"></i>', pagina - 1, 'pag-btn', 'Pagina anterioară');
        for (let i = 1; i <= n; i++) buton(i, i, 'pag-number' + (i === pagina ? ' active' : ''), `Pagina ${i}`);
        buton('<i class="fa-solid fa-chevron-right"></i>', pagina + 1, 'pag-btn', 'Pagina următoare');
    }

    function statistici(concursuri) {
        const elevi = new Set(proiecte.flatMap(p => String(p.elev || '').split(',')).map(R.normalizeaza).filter(Boolean));
        $('stat-total-proiecte').textContent = proiecte.length;
        $('stat-total-elevi').textContent = elevi.size;
        $('stat-total-concursuri').textContent = concursuri.length;
    }

    function deosebite() {
        const el = $('proiecte-deosebite-target');
        const lista = proiecte.filter(p => p.proiect_deosebit === true);
        if (lista.length === 0) return R.afiseazaGol(el, 'Fără proiecte recomandate.');
        el.innerHTML = lista.map(p => `
            <a class="pop-art-item" href="${link(p)}">
                <img src="${poza(p)}" data-rezerva="proiect" alt="" loading="lazy">
                <div class="pop-art-meta"><h5>${R.esc(p.nume_proiect)}</h5>
                    <span class="text-gold"><i class="fa-solid fa-star"></i> ${R.esc(p.premiu || 'Recomandat')}</span></div>
            </a>`).join('');
    }

    async function porneste() {
        try { proiecte = await R.incarcaTabel('proiecte'); }
        catch (err) {
            R.afiseazaEroare($('proiecte-target-grid'), err);
            return R.afiseazaGol($('proiecte-deosebite-target'), 'Indisponibil momentan.');
        }
        const ro = (a, b) => a.localeCompare(b, 'ro');
        const concursuri = valori('concurs').sort(ro);
        umpleSelect('filtru-concurs', 'TOATE CONCURSURILE', concursuri.map(c => [c, c.toUpperCase()]));
        umpleSelect('filtru-premiu', 'TOATE PREMIILE', valori('premiu').sort(ro).map(c => [c, c.toUpperCase()]));
        umpleSelect('filtru-clasa', 'TOATE CLASELE', valori('clasa').sort((a, b) => a - b).map(c => [c, R.clasaText(c)]));
        statistici(concursuri);
        deosebite();
        ['filtru-concurs', 'filtru-clasa', 'filtru-premiu'].forEach(id => $(id).addEventListener('change', filtreaza));
        $('cautare-text').addEventListener('input', filtreaza);
        filtreaza();
    }
    document.addEventListener('DOMContentLoaded', porneste);
})();
