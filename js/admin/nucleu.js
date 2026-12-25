/* Nucleul panoului: conexiune, mesaje, confirmări, fișiere, navigare.
   Drepturile sunt verificate de baza de date (RLS + tabelul administratori), nu de acest cod. */
(function () {
    'use strict';
    const cfg = window.REVISTA_CONFIG, esc = window.RevistaText.esc, ic = window.icoana;
    const db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY);
    const $ = id => document.getElementById(id);
    const date = { articole: [], proiecte: [], subiecte_bac: [], categorii: [], reclame: null, publicitate: {}, site: {}, panou: {}, liste: {} };

    const normalizeaza = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const numar = n => Number(n || 0).toLocaleString('ro-RO');
    const plural = (n, unu, multe) => n === 1 ? `1 ${unu}` : `${numar(n)} ${n % 100 >= 20 || (n && n % 100 === 0) ? 'de ' : ''}${multe}`;
    const dataOra = v => v ? new Date(v).toLocaleString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
    const dataScurta = v => v ? new Date(v).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
    const urlSigur = u => { try { return u && /^https?:$/.test(new URL(u, location.href).protocol) ? u : ''; } catch { return ''; } };

    // ---------- Mesaje și confirmări ----------
    function mesaj(text, eroare = false) {
        const m = document.createElement('div');
        m.className = `mesaj ${eroare ? 'm-eroare' : ''}`;
        m.innerHTML = `${ic(eroare ? 'triangle-alert' : 'circle-check')}<span>${esc(text)}</span><button type="button" aria-label="Închide">${ic('x')}</button>`;
        m.querySelector('button').addEventListener('click', () => m.remove());
        $('mesaje').append(m);
        setTimeout(() => m.remove(), eroare ? 12000 : 4500);
    }
    function confirma(titlu, text, buton = 'Confirmă', pericol = false) {
        const d = $('dialog');
        d.innerHTML = `<form method="dialog"><h2>${esc(titlu)}</h2><p>${esc(text)}</p><div class="dialog-butoane">
            <button class="b" value="nu" autofocus>Renunță</button><button class="b ${pericol ? 'b-pericol' : 'b-p'}" value="da">${esc(buton)}</button></div></form>`;
        d.returnValue = '';
        d.showModal();
        return new Promise(gata => d.addEventListener('close', () => gata(d.returnValue === 'da'), { once: true }));
    }
    function intreaba(titlu, valoare) {
        const d = $('dialog');
        d.innerHTML = `<form method="dialog"><h2>${esc(titlu)}</h2><input id="raspuns" aria-label="${esc(titlu)}" autofocus><div class="dialog-butoane">
            <button type="button" class="b" data-nu>Renunță</button><button class="b b-p" value="da">Salvează</button></div></form>`;
        $('raspuns').value = valoare; d.returnValue = '';
        d.querySelector('[data-nu]').addEventListener('click', () => d.close('nu'));
        d.showModal();
        return new Promise(gata => d.addEventListener('close', () => gata(d.returnValue === 'da' ? $('raspuns').value.trim() : null), { once: true }));
    }
    function explica(err) {
        const m = String(err?.message || err);
        if (/row-level security|permission denied|42501/i.test(m + err?.code)) return 'Baza de date a refuzat operația. Deconectează-te și intră din nou.';
        if (/fetch|network|timeout/i.test(m)) return 'Baza de date nu răspunde. Verifică internetul și încearcă din nou.';
        if (/JWT|token/i.test(m)) return 'Sesiunea a expirat. Autentifică-te din nou.';
        if (/mime type|not supported/i.test(m)) return 'Acest tip de fișier nu este acceptat.';
        return m;
    }
    async function cuButon(btn, operatie) {
        if (btn) { if (btn.disabled) return; btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
        try { return await operatie(); }
        catch (err) { console.error('[Admin]', err); mesaj(`Nu a reușit: ${explica(err)}`, true); }
        finally { if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); } }
    }

    // ---------- Bază de date ----------
    async function cere(p) { const { data, error } = await p; if (error) throw error; return data; }
    /* RLS poate refuza fără eroare, întorcând 0 rânduri: verificăm explicit. */
    async function unRand(p) {
        const r = await cere(p.select());
        if (!r?.length) throw new Error('Niciun rând nu a fost modificat. Elementul nu mai există sau sesiunea a expirat.');
        return r[0];
    }
    async function reincarca() {
        const [articole, proiecte, subiecte_bac, categorii, setari, reclame] = await Promise.all([
            ...['articole', 'proiecte', 'subiecte_bac'].map(t => cere(db.from(t).select('*').order('created_at', { ascending: false }))),
            cere(db.from('categorii').select('*').order('nume')), cere(db.from('setari').select('cheie,valoare')),
            db.from('reclame').select('*').order('created_at', { ascending: false }).then(({ data, error }) => { if (error && !/42P01|PGRST205/.test(error.code)) throw error; return data; })]);
        Object.assign(date, { articole, proiecte, subiecte_bac, categorii, reclame });
        for (const k of ['site', 'panou', 'liste', 'publicitate']) date[k] = setari.find(s => s.cheie === k)?.valoare || {};
    }
    async function salveazaSetari(cheie, valoare) {
        await unRand(db.from('setari').upsert({ cheie, valoare, actualizat_la: new Date().toISOString() }, { onConflict: 'cheie' }));
        date[cheie] = structuredClone(valoare);
    }

    // ---------- Fișiere ----------
    const TIPURI = {
        avif: 'image/avif', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', pdf: 'application/pdf',
        doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ppt: 'application/vnd.ms-powerpoint',
        pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', zip: 'application/zip', mp4: 'video/mp4'
    };
    const IMAGINI = ['avif', 'webp', 'jpg', 'jpeg', 'png', 'gif'], DOCUMENTE = ['pdf', 'doc', 'docx'];
    const extensie = n => (n.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();
    async function panza(fisier, latime, patrat) {
        const img = await createImageBitmap(fisier).catch(() => { throw new Error('Fișierul nu este o imagine validă.'); });
        const f = Math.min(1, latime / Math.max(img.width, patrat ? img.height : 0)), c = document.createElement('canvas');
        const w = Math.max(1, Math.round(img.width * f)), h = Math.max(1, Math.round(img.height * f));
        c.width = patrat ? latime : w; c.height = patrat ? latime : h;
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
        g.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
        return c;
    }
    const inBlob = (c, tip, q) => new Promise((ok, nu) => c.toBlob(b => b ? ok(b) : nu(new Error('Imaginea nu a putut fi prelucrată.')), tip, q));
    /* Pozele mari sunt micșorate în browser înainte de încărcare. */
    async function optimizeaza(fisier, latime) {
        if (extensie(fisier.name) === 'gif') { await panza(fisier, 10); return fisier; }
        const b = await inBlob(await panza(fisier, latime), 'image/webp', 0.82);
        /* Unele browsere nu pot scrie WebP și întorc PNG. */
        if (b.type !== 'image/webp' || b.size >= fisier.size && fisier.size < 6e5) return fisier;
        return new File([b], 'imagine.webp', { type: 'image/webp' });
    }
    function verifica(fisier, permise) {
        const e = extensie(fisier.name);
        if (!permise.includes(e)) throw new Error(`„${fisier.name}” nu este acceptat. Formate permise: ${permise.join(', ').toUpperCase()}.`);
        if (fisier.size > 50 * 1048576) throw new Error('Fișierul depășește 50 MB.');
        if (!fisier.size) throw new Error('Fișierul este gol.');
    }
    async function incarcaFisier(fisier, dosar, { imagine = false, latime = 1600, variante = false } = {}) {
        verifica(fisier, imagine ? IMAGINI : Object.keys(TIPURI));
        const original = fisier;
        if (imagine) fisier = await optimizeaza(fisier, latime);
        const e = extensie(fisier.name), mica = variante && e === 'webp' && fisier !== original, cale = `${dosar}/${crypto.randomUUID()}${mica ? '-v' : ''}.${e}`;
        const zona = db.storage.from(cfg.BUCKET);
        /* Varianta de 720 px se încarcă prima: adresa „-v.webp” promite că există și cea mică. */
        if (mica) await cere(zona.upload(cale.replace(/\.webp$/, '-720.webp'), new File([await inBlob(await panza(original, 720), 'image/webp', 0.78)], 'f.webp', { type: 'image/webp' }), { cacheControl: '31536000' }));
        await cere(zona.upload(cale, new File([fisier], `f.${e}`, { type: TIPURI[e] }), { cacheControl: '31536000' }));
        return zona.getPublicUrl(cale).data.publicUrl;
    }
    /* Șterge fișierul doar dacă nimic altceva din site nu îl mai folosește. */
    async function curataFisier(url) {
        const baza = `${cfg.SUPABASE_URL}/storage/v1/object/public/${cfg.BUCKET}/`;
        if (!url?.startsWith(baza)) return;
        if (JSON.stringify([date.articole, date.proiecte, date.subiecte_bac, date.site, date.reclame]).includes(url)) return;
        const { error } = await db.storage.from(cfg.BUCKET).remove([decodeURIComponent(url.slice(baza.length))].flatMap(c => /-v\.webp$/.test(c) ? [c, c.replace(/\.webp$/, '-720.webp')] : [c]));
        if (error) console.warn('[Admin] Fișierul vechi nu a fost șters:', error.message);
    }

    // ---------- Listă reordonabilă (tragere cu mouse-ul sau butoane sus/jos) ----------
    function ordonabil(zona, elemente, rand, laSchimbare) {
        let tras = null;
        const muta = (de, la) => { if (la < 0 || la >= elemente.length || de === la) return; elemente.splice(la, 0, elemente.splice(de, 1)[0]); arata(); laSchimbare(); };
        function arata() {
            zona.innerHTML = '';
            elemente.forEach((x, i) => {
                const r = document.createElement('div');
                r.className = 'ord'; r.draggable = false;
                r.innerHTML = `<span class="ord-maner" title="Trage pentru a muta" aria-hidden="true">${ic('grip-vertical')}</span><div class="ord-corp"></div>
                    <button type="button" class="b-ic" aria-label="Mută mai sus" ${i ? '' : 'disabled'}>${ic('chevron-up')}</button><button type="button" class="b-ic" aria-label="Mută mai jos" ${i < elemente.length - 1 ? '' : 'disabled'}>${ic('chevron-down')}</button>`;
                rand(x, r.querySelector('.ord-corp'), () => { elemente.splice(elemente.indexOf(x), 1); arata(); laSchimbare(); });
                const [sus, jos] = r.querySelectorAll(':scope > .b-ic');
                const cuFocus = (la, cls) => { muta(i, la); zona.children[la]?.querySelectorAll(':scope > .b-ic')[cls]?.focus(); };
                sus.addEventListener('click', () => cuFocus(i - 1, 0)); jos.addEventListener('click', () => cuFocus(i + 1, 1));
                r.querySelector('.ord-maner').addEventListener('pointerdown', () => { r.draggable = true; });
                r.addEventListener('dragstart', e => { tras = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); r.classList.add('tras'); });
                r.addEventListener('dragend', () => { r.draggable = false; r.classList.remove('tras'); tras = null; });
                r.addEventListener('dragover', e => { if (tras !== null) { e.preventDefault(); r.classList.add('tinta'); } });
                r.addEventListener('dragleave', () => r.classList.remove('tinta'));
                r.addEventListener('drop', e => { e.preventDefault(); r.classList.remove('tinta'); if (tras !== null) muta(tras, i); });
                zona.append(r);
            });
        }
        arata();
        return arata;
    }

    // ---------- Navigare ----------
    const sectiuni = {};
    const A = { db, date, cfg, $, esc, ic, normalizeaza, numar, plural, dataOra, dataScurta, urlSigur, mesaj, confirma, intreaba, explica, cuButon, cere, unRand, reincarca,
        salveazaSetari, incarcaFisier, curataFisier, verifica, panza, inBlob, extensie, IMAGINI, DOCUMENTE, TIPURI, ordonabil, sectiuni, nesalvat: false, utilizator: null };
    const NAV = [['', ['panou', 'statistici']], ['Conținut', ['articole', 'proiecte', 'resurse', 'liste']], ['Site', ['personalizare', 'publicitate', 'setari']]];
    let rutaCurenta = '', ignora = false;
    const ruta = () => location.hash.replace(/^#\/?/, '') || 'panou';

    function deseneazaNav() {
        $('nav').innerHTML = NAV.map(([g, s]) => `${g ? `<p>${g}</p>` : ''}<ul>${s.map(k => `<li><a href="#/${k}">${ic(sectiuni[k].icoana)}<span>${sectiuni[k].titlu}</span></a></li>`).join('')}</ul>`).join('')
            + `<ul class="nav-jos"><li><a href="index.html" target="_blank" rel="noopener">${ic('external-link')}<span>Vezi site-ul</span></a></li></ul>`;
    }
    async function navigheaza() {
        if (ignora) { ignora = false; return; }
        const r = ruta();
        if (A.nesalvat && r !== rutaCurenta) {
            const tinta = location.hash;
            ignora = true; location.hash = `#/${rutaCurenta}`;
            if (!await confirma('Ai modificări nesalvate', 'Dacă pleci acum, modificările se pierd.', 'Pleacă fără salvare', true)) return;
            A.nesalvat = false; location.hash = tinta;
            return;
        }
        const [nume, arg] = r.split('/');
        const s = sectiuni[nume];
        if (!s) { location.hash = '#/panou'; return; }
        rutaCurenta = r; A.nesalvat = false; A.laPlecare?.(); A.laPlecare = null;
        document.querySelectorAll('#nav a').forEach(a => a.getAttribute('href') === `#/${nume}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
        meniu(false);
        $('titlu').textContent = s.titlu; $('actiuni').innerHTML = '';
        document.title = `${s.titlu} | Administrare`;
        const zona = document.createElement('main');
        zona.id = 'continut'; zona.tabIndex = -1; zona.innerHTML = '<p class="se-incarca">Se încarcă…</p>';
        $('continut').replaceWith(zona);
        scrollTo(0, 0);
        try { await s.arata(zona, arg); }
        catch (err) {
            console.error('[Admin]', err);
            zona.innerHTML = `<div class="gol">${ic('triangle-alert')}<h2>Nu s-a putut încărca</h2><p>${esc(explica(err))}</p><button type="button" class="b">Reîncearcă</button></div>`;
            zona.querySelector('button').addEventListener('click', () => A.reia());
        }
    }
    A.reia = () => { A.nesalvat = false; return navigheaza(); };
    A.mergi = r => { A.nesalvat = false; if (ruta() === r) navigheaza(); else location.hash = `#/${r}`; };
    A.titlu = t => { $('titlu').textContent = t; };
    function meniu(d) { $('lateral').classList.toggle('deschis', d); $('btn-lateral').setAttribute('aria-expanded', d); }
    A.meniu = meniu;
    A.deseneazaMarca = () => {
        const s = window.RevistaSetari.completeaza(date.site), l = urlSigur(s.logo);
        document.querySelectorAll('[data-marca]').forEach(e => { e.innerHTML = l ? `<img src="${esc(l)}" alt="${esc(s.titlu)}">` : `<span>${esc(s.titlu)}</span>`; });
        if (urlSigur(s.favicon)) { const f = document.querySelector('link[rel="icon"]'); f.removeAttribute('type'); f.href = s.favicon; }
    };
    A.porneste = () => { deseneazaNav(); A.deseneazaMarca(); addEventListener('hashchange', navigheaza); return navigheaza(); };
    addEventListener('beforeunload', e => { if (A.nesalvat) e.preventDefault(); });
    window.Admin = A;
})();
