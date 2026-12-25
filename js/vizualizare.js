/* Afișarea unui subiect BAC (PDF sau document). */
(function () {
    'use strict';
    const R = window.Revista;
    const $ = id => document.getElementById(id);

    /* Linkurile vechi (?url=...) merg în continuare, dar numai spre fișierele revistei,
       ca pagina să nu poată fi folosită pentru a afișa documente străine. */
    function dinLinkVechi(p) {
        const url = R.urlSigur(p.get('url'));
        return url.startsWith(`${R.cfg.SUPABASE_URL}/storage/`)
            ? { url, titlu: p.get('titlu') || 'Subiect Bacalaureat' } : null;
    }

    document.addEventListener('DOMContentLoaded', async () => {
        const p = new URLSearchParams(location.search);
        const zona = $('pdf-container');
        let doc = dinLinkVechi(p);
        if (!doc && p.get('id')) {
            try {
                const s = (await R.incarcaTabel('subiecte_bac')).find(x => String(x.id) === p.get('id'));
                const url = R.urlSigur(s?.fisier_url);
                if (url) doc = { url, titlu: `${s.profil || 'BAC Istorie'} ${s.an} - ${s.sesiune}` };
            } catch (err) {
                $('document-title').textContent = 'Subiect indisponibil';
                return R.afiseazaEroare(zona, err);
            }
        }
        if (!doc) {
            $('document-title').textContent = 'Subiectul nu a fost găsit';
            zona.innerHTML = '<div class="stare-mesaj"><p>Este posibil să fi fost șters sau linkul să fie greșit.</p><a href="bac.html">Vezi toate subiectele</a></div>';
            return;
        }
        $('document-title').textContent = doc.titlu.toUpperCase();
        document.title = `${doc.titlu} - Revista de Istorie`;

        const ext = new URL(doc.url).pathname.split('.').pop().toLowerCase();
        const descarca = new URL(doc.url);
        descarca.searchParams.set('download', `${doc.titlu}.${ext}`);
        $('download-button').href = descarca.href;
        $('download-button').hidden = false;

        /* Pe calculator folosim cititorul PDF al browserului. Pe telefoane acesta lipsește sau
           arată doar prima pagină, iar fișierele Word nu pot fi afișate direct: acolo rămâne Google Docs Viewer. */
        const direct = ext === 'pdf' && navigator.pdfViewerEnabled && !matchMedia('(pointer: coarse)').matches;
        const cadru = document.createElement('iframe');
        cadru.title = doc.titlu;
        cadru.src = direct ? doc.url : `https://docs.google.com/viewer?embedded=true&url=${encodeURIComponent(doc.url)}`;
        zona.appendChild(cadru);
    });
})();
