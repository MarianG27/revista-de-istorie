/* Pagina unui proiect. */
(async function () {
    'use strict';
    const R = window.Revista, { esc, ic } = R, zona = document.getElementById('proiect');
    let p;
    try { p = (await R.incarca('proiecte')).find(x => String(x.id) === R.param('id')); } catch (e) { return R.eroare(zona, e); }
    if (!p) return R.gol(zona, 'Proiectul nu a fost găsit', 'Este posibil să fi fost retras sau linkul să fie greșit.', '<a class="btn" href="proiecte.html">Vezi toate proiectele</a>');
    await R.setariGata;
    R.titluPagina(p.nume_proiect);
    const fisier = R.urlSigur(p.fisier_url), f = (p.tip_fisier || '').toUpperCase();
    const det = [['user', 'Elevi: ', p.elev], ['graduation-cap', '', R.clasaText(p.clasa)], ['award', 'Concurs: ', p.concurs], ['trophy', 'Premiu: ', p.premiu], ['calendar-days', 'Publicat: ', R.dataRo(p.publicat_la)]].filter(x => x[2]);
    zona.innerHTML = `<a class="link-inapoi" href="proiecte.html">${ic('arrow-left')} Toate proiectele</a>
        <div class="project-single-hero">${R.img(p.imagine_url, 'proiect', p.nume_proiect, { prioritar: true })}${f ? `<span class="file-badge">${esc(f)}</span>` : ''}</div>
        <h1>${esc(p.nume_proiect)}</h1>
        <div class="project-meta-box">${det.map(([i, t, v]) => `<p>${ic(i)}${t}<strong>${esc(v)}</strong></p>`).join('')}</div>
        ${p.descriere ? `<div class="proza">${window.RevistaText.formateaza(p.descriere).html}</div>` : ''}
        <div class="download-section">${fisier ? `<p>Apasă pe butonul de mai jos pentru a deschide sau descărca materialul complet realizat.</p>
            <a class="btn-download-main" href="${esc(fisier)}" target="_blank" rel="noopener">${ic('cloud-arrow-down')} Deschide proiectul</a>` : '<p>Acest proiect nu are un fișier atașat.</p>'}</div>`;
    R.numaraVizita(p.id);
})();
