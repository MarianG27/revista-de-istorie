/* Afișarea unei resurse BAC. */
(async function () {
    'use strict';
    const R = window.Revista, zona = document.getElementById('document'), cap = document.getElementById('titlu-document');
    let doc = null, id = null;
    /* Linkurile vechi (?url=...) merg numai spre fișierele revistei, ca pagina să nu poată afișa documente străine. */
    const vechi = R.urlSigur(R.param('url'));
    if (vechi.startsWith(`${R.cfg.SUPABASE_URL}/storage/`)) doc = { url: vechi, titlu: R.param('titlu') || 'Subiect Bacalaureat' };
    else if (R.param('id')) {
        try {
            const s = (await R.incarca('subiecte_bac')).find(x => String(x.id) === R.param('id')), url = R.urlSigur(s?.fisier_url);
            if (url) { doc = { url, titlu: [R.numeSubiect(s), s.sesiune].filter(Boolean).join(', '), descriere: s.descriere }; id = s.id; }
        } catch (e) { cap.textContent = 'Subiect indisponibil'; return R.eroare(zona, e); }
    }
    if (!doc) {
        cap.textContent = 'Subiectul nu a fost găsit';
        return R.gol(zona, 'Document negăsit', 'Este posibil să fi fost retras sau linkul să fie greșit.', '<a class="btn" href="bac.html">Vezi toate resursele</a>');
    }
    await R.setariGata;
    R.titluPagina(doc.titlu); cap.textContent = doc.titlu;
    const ext = new URL(doc.url).pathname.split('.').pop().toLowerCase(), desc = new URL(doc.url);
    desc.searchParams.set('download', `${doc.titlu}.${ext}`);
    const b = document.getElementById('descarca');
    b.href = desc.href; b.hidden = false;
    /* Telefoanele nu pot afișa PDF în pagină, iar fișierele Word nu pot fi afișate direct nicăieri: acolo folosim Google Docs Viewer. */
    const direct = ext === 'pdf' && navigator.pdfViewerEnabled && !matchMedia('(pointer: coarse)').matches, c = document.createElement('iframe');
    c.title = doc.titlu;
    c.src = direct ? doc.url : `https://docs.google.com/viewer?embedded=true&url=${encodeURIComponent(doc.url)}`;
    zona.append(c);
    if (id) R.numaraVizita(id);
})();
