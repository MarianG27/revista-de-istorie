/* Funcții comune tuturor paginilor publice și panoului de administrare. */
(function () {
    'use strict';
    const cfg = window.REVISTA_CONFIG;
    const db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY);

    const IMG = {
        articol: 'https://images.unsplash.com/photo-1599733589046-10c005739ef9?auto=format&fit=crop&q=80&w=1200',
        proiect: 'https://images.unsplash.com/photo-1547483238-f400e65ccd56?auto=format&fit=crop&q=80&w=1200',
        bac: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&q=80&w=400'
    };

    /* Textul din baza de date este pus în pagină doar prin esc(), ca ghilimelele sau
       semnul < dintr-un titlu să nu strice pagina. */
    function esc(v) {
        return String(v ?? '').replace(/[&<>"']/g, c => (
            { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    /* Acceptă doar adrese http(s); altfel întoarce varianta de rezervă. */
    function urlSigur(url, rezerva = '') {
        if (!url) return rezerva;
        try {
            const u = new URL(url, window.location.href);
            return /^https?:$/.test(u.protocol) ? u.href : rezerva;
        } catch { return rezerva; }
    }

    /* Căutare fără diferență între litere mari/mici și cu/fără diacritice. */
    function normalizeaza(t) {
        return String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    }

    function dataRo(v) {
        const d = v ? new Date(v) : null;
        return d && !isNaN(d) ? d.toLocaleDateString('ro-RO') : 'Recent';
    }

    function extras(text, n) {
        const t = String(text ?? '').replace(/\s+/g, ' ').trim();
        return t.length > n ? t.slice(0, n).trimEnd() + '…' : t;
    }

    const ROMANE = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII'];
    function clasaText(c) {
        if (c === null || c === undefined || c === '') return 'Clasă nespecificată';
        if (String(c) === '0') return 'Clasa pregătitoare';
        if (String(c) === '1') return 'Clasa I';
        return ROMANE[+c] ? `Clasa a ${ROMANE[+c]}-a` : `Clasa ${c}`;
    }

    function mesajEroare(err) {
        const m = String(err?.message || err || '');
        if (/fetch|network|abort|timeout|timed out/i.test(m)) {
            return 'Baza de date a revistei nu răspunde momentan. Încearcă din nou peste câteva minute.';
        }
        return 'Conținutul nu a putut fi încărcat. Încearcă din nou.';
    }

    /* Afișează o eroare vizibilă, cu buton de reîncercare, în loc de „Se încarcă...” la nesfârșit. */
    function afiseazaEroare(el, err) {
        console.error('[Revista] Eroare la încărcare:', err);
        if (!el) return;
        el.innerHTML = `<div class="stare-mesaj" role="alert">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <p>${esc(mesajEroare(err))}</p>
            <button type="button" class="btn-reincearca">Reîncearcă</button></div>`;
        el.querySelector('button').addEventListener('click', () => window.location.reload());
    }

    function afiseazaGol(el, text) {
        if (el) el.innerHTML = `<div class="stare-mesaj"><p>${esc(text)}</p></div>`;
    }

    /* Copia de rezervă: un fișier JSON actualizat zilnic (vezi .github/workflows/backup.yml).
       Este folosit numai când baza de date nu răspunde. */
    let copiePromisiune;
    function copieRezerva() {
        copiePromisiune ??= fetch('data/copie-rezerva.json').then(r => {
            if (!r.ok) throw new Error('Copia de rezervă lipsește');
            return r.json();
        });
        return copiePromisiune;
    }

    function anuntaCopie(dataCopie) {
        if (document.getElementById('anunt-copie')) return;
        const d = document.createElement('div');
        d.id = 'anunt-copie';
        d.className = 'anunt-copie';
        d.textContent = `Baza de date nu răspunde momentan. Vezi conținutul salvat la ${dataRo(dataCopie)}; unele imagini și fișiere pot lipsi.`;
        document.body.prepend(d);
    }

    async function incarcaTabel(tabel, coloanaOrdine = 'created_at', crescator = false) {
        try {
            const { data, error } = await db.from(tabel).select('*')
                .order(coloanaOrdine, { ascending: crescator })
                .abortSignal(AbortSignal.timeout(cfg.TIMP_MAXIM_MS));
            if (error) throw error;
            return data || [];
        } catch (err) {
            console.warn(`[Revista] ${tabel}: folosesc copia de rezervă.`, err);
            let copie;
            try { copie = await copieRezerva(); } catch { throw err; }
            if (!Array.isArray(copie.tabele?.[tabel])) throw err;
            anuntaCopie(copie.salvat_la);
            return copie.tabele[tabel];
        }
    }

    function linkSubiect(sub) {
        return `vizualizare-subiect.html?id=${encodeURIComponent(sub.id)}`;
    }

    /* Imaginile care nu se mai încarcă sunt înlocuite o singură dată cu cea de rezervă. */
    document.addEventListener('error', e => {
        const img = e.target;
        if (!(img instanceof HTMLImageElement) || !img.dataset.rezerva) return;
        const tip = img.dataset.rezerva;
        delete img.dataset.rezerva;
        img.src = IMG[tip];
    }, true);

    /* Antet: meniul de telefon și căutarea globală. */
    document.addEventListener('DOMContentLoaded', () => {
        const btn = document.querySelector('.nav-toggle');
        const nav = document.querySelector('.main-nav');
        btn?.addEventListener('click', () => {
            btn.setAttribute('aria-expanded', nav.classList.toggle('is-open'));
        });
        document.querySelectorAll('form.search-box').forEach(f => f.addEventListener('submit', e => {
            if (f.elements.q.value.trim().length < 2) {
                e.preventDefault();
                f.elements.q.focus();
            }
        }));
    });

    window.Revista = { db, cfg, IMG, esc, urlSigur, normalizeaza, dataRo, extras, clasaText,
        mesajEroare, afiseazaEroare, afiseazaGol, incarcaTabel, linkSubiect };
})();
