/* Catalogul proiectelor: filtre după concurs, clasă, premiu și căutare; statistici calculate din proiectele publicate. */
(async function () {
    'use strict';
    const R = window.Revista, { esc, ic } = R, $ = id => document.getElementById(id), PE_PAGINA = 4;
    const zona = $('lista'); let pagina = 1, proiecte;
    R.titluPagina('Proiectele elevilor');
    zona.innerHTML = R.schelet(2);
    R.setariGata.then(s => { $('text-proiecte').textContent = s.acasa.text_proiecte; });
    try { proiecte = await R.incarca('proiecte'); } catch (e) { document.querySelector('.right-sidebar-column').hidden = true; return R.eroare(zona, e); }
    const val = c => [...new Set(proiecte.map(p => String(p[c] ?? '').trim()).filter(Boolean))];
    const umple = (id, toate, o) => { $(id).innerHTML = `<option value="">${toate}</option>` + o.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join(''); };
    const ro = (a, b) => a.localeCompare(b, 'ro');
    umple('concurs', 'Toate concursurile', val('concurs').sort(ro).map(v => [v, v]));
    umple('clasa', 'Toate clasele', val('clasa').sort((a, b) => a - b).map(v => [v, R.clasaText(v)]));
    umple('premiu', 'Toate premiile', val('premiu').sort(ro).map(v => [v, v]));
    const elevi = new Set(proiecte.flatMap(p => String(p.elev || '').split(',')).map(R.normalizeaza).filter(Boolean)).size;
    $('cifre').innerHTML = [['file-lines', proiecte.length, 'Proiecte'], ['users', elevi, 'Elevi implicați'], ['trophy', val('concurs').length, 'Concursuri']]
        .map(([i, n, t]) => `<div class="stat-box">${ic(i)}<p><strong>${R.numar(n)}</strong>${t}</p></div>`).join('');
    const deosebite = proiecte.filter(p => p.proiect_deosebit === true);
    $('deosebite').innerHTML = deosebite.slice(0, 5).map(p => `<a class="pop-art-item" href="${R.linkProiect(p)}">${R.img(p.imagine_url, 'proiect')}<span><strong>${esc(p.nume_proiect)}</strong><span class="auriu">${ic('star')} ${esc(p.premiu || 'Recomandat')}</span></span></a>`).join('');
    $('deosebite').parentElement.hidden = !deosebite.length;
    const pictograma = f => /^PPTX?$/.test(f) ? 'file-powerpoint' : /^DOCX?$/.test(f) ? 'file-word' : /^(ZIP|RAR)$/.test(f) ? 'file-zipper' : f === 'PDF' ? 'file-pdf' : 'file';
    const card = p => {
        const f = (p.tip_fisier || '').toUpperCase();
        return `<article class="catalog-project-card"><div class="catalog-proj-img">${R.img(p.imagine_url, 'proiect')}${f ? `<span class="file-badge">${esc(f)}</span>` : ''}</div>
            <div class="catalog-proj-body"><h3>${esc(p.nume_proiect)}</h3>${p.concurs ? `<p class="proj-detail">${ic('award')} ${esc(p.concurs)}</p>` : ''}
            ${p.premiu ? `<p class="premiu">${ic('trophy')} ${esc(p.premiu)}</p>` : ''}<p class="proj-detail">${ic('user')} ${esc([p.elev && `Elevi: ${p.elev}`, R.clasaText(p.clasa)].filter(Boolean).join(' | '))}</p>
            <div class="proj-footer"><span class="file-size">${f ? `${ic(pictograma(f))} Format ${esc(f)}` : ''}</span><a class="btn-action-proj" href="${R.linkProiect(p)}" aria-label="Deschide proiectul ${esc(p.nume_proiect)}">DESCHIDE</a></div></div></article>`;
    };
    function afiseaza() {
        const cuv = R.normalizeaza($('cauta').value).split(/\s+/).filter(Boolean);
        const l = proiecte.filter(p => ['concurs', 'clasa', 'premiu'].every(c => !$(c).value || String(p[c] ?? '').trim() === $(c).value)
            && cuv.every(c => R.normalizeaza([p.nume_proiect, p.elev, p.concurs, p.descriere].join(' ')).includes(c)));
        const pagini = Math.max(1, Math.ceil(l.length / PE_PAGINA));
        pagina = Math.min(pagina, pagini);
        if (l.length) zona.innerHTML = l.slice((pagina - 1) * PE_PAGINA, pagina * PE_PAGINA).map(card).join('');
        else if (!proiecte.length) R.gol(zona, 'Primele proiecte apar în curând');
        else {
            R.gol(zona, 'Niciun proiect găsit', 'Schimbă filtrele sau cuvintele căutate.', '<button type="button" class="btn">Șterge filtrele</button>');
            zona.querySelector('button').addEventListener('click', () => { $('filtre').reset(); pagina = 1; afiseaza(); });
        }
        R.paginare($('paginare'), pagini, pagina, p => { pagina = p; afiseaza(); $('filtre').scrollIntoView(); });
    }
    $('filtre').addEventListener('input', () => { pagina = 1; afiseaza(); });
    $('filtre').addEventListener('submit', e => e.preventDefault());
    afiseaza();
})();
