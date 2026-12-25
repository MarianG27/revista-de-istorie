/* Pagina unui proiect. */
(function () {
    'use strict';
    const R = window.Revista;

    document.addEventListener('DOMContentLoaded', async () => {
        const zona = document.getElementById('project-loader-container');
        const id = new URLSearchParams(location.search).get('id');
        let p;
        try {
            p = id && (await R.incarcaTabel('proiecte')).find(x => String(x.id) === id);
        } catch (err) { return R.afiseazaEroare(zona, err); }
        if (!p) {
            zona.innerHTML = `<div class="stare-mesaj"><h1>Proiectul nu a fost găsit</h1>
                <p>Este posibil să fi fost șters sau linkul să fie greșit.</p><a class="btn-citeste" href="proiecte.html">VEZI TOATE PROIECTELE</a></div>`;
            return;
        }
        document.title = `${p.nume_proiect} - Revista de Istorie`;
        const f = (p.tip_fisier || 'PDF').toUpperCase();
        const fisier = R.urlSigur(p.fisier_url);
        zona.innerHTML = `
            <div class="project-single-hero">
                <img src="${R.esc(R.urlSigur(p.imagine_url, R.IMG.proiect))}" data-rezerva="proiect" alt="${R.esc(p.nume_proiect)}">
                <span class="file-badge ${R.esc(f.toLowerCase())}">${R.esc(f)}</span>
            </div>
            <div class="project-single-header"><h1>${R.esc(p.nume_proiect)}</h1></div>
            <div class="project-meta-box">
                <div class="meta-item"><i class="fa-solid fa-user"></i> Elevi: <strong>${R.esc(p.elev || '-')}</strong></div>
                <div class="meta-item"><i class="fa-solid fa-graduation-cap"></i> <strong>${R.esc(R.clasaText(p.clasa))}</strong></div>
                <div class="meta-item"><i class="fa-solid fa-award"></i> Concurs: <strong>${R.esc(p.concurs || 'Eveniment')}</strong></div>
                ${p.premiu ? `<div class="meta-item"><i class="fa-solid fa-trophy"></i> Premiu: <strong>${R.esc(p.premiu)}</strong></div>` : ''}
            </div>
            <div class="download-section">${fisier ? `
                <p>Apasă pe butonul de mai jos pentru a deschide sau descărca materialul complet realizat.</p>
                <a href="${R.esc(fisier)}" target="_blank" rel="noopener" class="btn-download-main">
                    <i class="fa-solid fa-cloud-arrow-down"></i> DESCHIDE / DESCARCĂ PROIECTUL</a>`
                : '<p>Acest proiect nu are un fișier atașat.</p>'}
            </div>`;
    });
})();
