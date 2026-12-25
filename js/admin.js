/* Panoul de administrare. Drepturile de scriere sunt verificate de Supabase (RLS), nu aici. */
(function () {
    'use strict';
    const R = window.Revista;
    const { db, esc } = R;
    const $ = id => document.getElementById(id);
    const date = { articole: [], proiecte: [], subiecte_bac: [], categorii: [] };

    // ---------- Utilitare ----------
    let ascunde;
    function mesaj(text, eroare = false) {
        const el = $('admin-msg');
        el.textContent = text;
        el.classList.toggle('eroare', eroare);
        clearTimeout(ascunde);
        ascunde = setTimeout(() => { el.textContent = ''; }, eroare ? 10000 : 4000);
    }

    /* Rulează o operație cu butonul blocat; orice eroare ajunge la utilizator. */
    async function cuButon(btn, operatie) {
        if (btn) btn.disabled = true;
        try { await operatie(); }
        catch (err) {
            console.error('[Admin]', err);
            mesaj(`Operația nu a reușit: ${err.message || err}`, true);
        } finally { if (btn) btn.disabled = false; }
    }

    async function cere(promisiune) {
        const { data, error } = await promisiune;
        if (error) throw error;
        return data;
    }

    /* RLS poate refuza o modificare fără eroare, întorcând 0 rânduri: verificăm explicit. */
    async function modificaUnRand(promisiune) {
        const randuri = await cere(promisiune.select('id'));
        if (!randuri?.length) throw new Error('Niciun rând nu a fost modificat. Verifică dacă ești autentificat și dacă elementul mai există.');
    }

    async function incarcaFisier(fisier, dosar) {
        const ext = fisier.name.includes('.') ? fisier.name.split('.').pop().toLowerCase() : 'bin';
        const cale = `${dosar}/${crypto.randomUUID()}.${ext}`;
        const zona = db.storage.from(R.cfg.BUCKET);
        await cere(zona.upload(cale, fisier));
        return zona.getPublicUrl(cale).data.publicUrl;
    }

    // ---------- Autentificare ----------
    async function arataPanoul() {
        $('auth-sec').style.display = 'none';
        $('admin-panel').style.display = 'block';
        await cuButon(null, reincarca);
    }

    $('auth-sec').addEventListener('submit', async e => {
        e.preventDefault();
        const btn = e.submitter;
        btn.disabled = true;
        $('auth-msg').textContent = '';
        try {
            await cere(db.auth.signInWithPassword({ email: $('admin-email').value.trim(), password: $('admin-pass').value }));
            $('admin-pass').value = '';
            await arataPanoul();
        } catch (err) {
            $('auth-msg').textContent = /invalid login/i.test(err.message) ? 'Email sau parolă greșită.' : R.mesajEroare(err);
        } finally { btn.disabled = false; }
    });

    $('btn-logout').addEventListener('click', async () => {
        if (!confirm('Sigur vrei să te deconectezi din panoul de admin?')) return;
        await db.auth.signOut({ scope: 'local' });
        window.location.reload();
    });

    // ---------- File (tab-uri) ----------
    function arataTab(id) {
        document.querySelectorAll('.section').forEach(s => s.classList.toggle('active', s.id === id));
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === id));
    }
    document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => arataTab(b.dataset.tab)));

    // ---------- Încărcarea datelor ----------
    async function reincarca() {
        const [articole, proiecte, subiecte, categorii] = await Promise.all([
            cere(db.from('articole').select('*').order('created_at', { ascending: false })),
            cere(db.from('proiecte').select('*').order('created_at', { ascending: false })),
            cere(db.from('subiecte_bac').select('*').order('created_at', { ascending: false })),
            cere(db.from('categorii').select('*').order('nume'))
        ]);
        Object.assign(date, { articole, proiecte, subiecte_bac: subiecte, categorii });
        LISTE.forEach(afiseazaLista);
        afiseazaContinut();
    }

    // ---------- Liste dropdown ----------
    /* Categoriile au tabel propriu. Concursurile, anii și sesiunile vin din conținutul publicat;
       cele adăugate, dar încă nefolosite, se păstrează în browserul administratorului. */
    const LISTE = [
        { tip: 'categorie', tabel: 'articole', camp: 'categorie', select: 'art-categorie', zona: 'admin-categories-list', input: 'new-cat-input', btn: 'btn-add-cat-direct', gol: '-- Selectează o Categorie --' },
        { tip: 'concurs', tabel: 'proiecte', camp: 'concurs', local: 'rev_concursuri', cheie: 'nume', initial: ['Olimpiadă', 'Concurs Național', 'Proiect Școlar'], select: 'proj-concurs', zona: 'admin-contests-list', input: 'new-conc-input', btn: 'btn-add-conc-direct', gol: '-- Selectează un Concurs --' },
        { tip: 'an', tabel: 'subiecte_bac', camp: 'an', numeric: true, local: 'bac_ani', cheie: 'an', initial: [2026, 2025, 2024], select: 'sub-an', zona: 'admin-ani-list', input: 'new-an-input', btn: 'btn-add-an-direct', gol: '-- Alege Anul --' },
        { tip: 'sesiune', tabel: 'subiecte_bac', camp: 'sesiune', local: 'bac_sesiuni', cheie: 'nume', initial: ['Sesiunea Iunie', 'Model Oficial'], select: 'sub-sesiune', zona: 'admin-sesiuni-list', input: 'new-sesiune-input', btn: 'btn-add-sesiune-direct', gol: '-- Alege Sesiunea --' }
    ];

    function citesteLocal(l) {
        try {
            const v = JSON.parse(localStorage.getItem(l.local));
            if (Array.isArray(v)) return v.map(x => String(x[l.cheie]));
        } catch { /* valoare coruptă: revenim la lista inițială */ }
        return l.initial.map(String);
    }
    const scrieLocal = (l, valori) => localStorage.setItem(l.local,
        JSON.stringify(valori.map(v => ({ [l.cheie]: l.numeric ? +v : v }))));

    function valoriLista(l) {
        const folosite = date[l.tabel].map(r => String(r[l.camp] ?? '')).filter(Boolean);
        const baza = l.local ? citesteLocal(l) : date.categorii.map(c => c.nume);
        const toate = [...new Set([...baza, ...folosite])];
        return l.numeric ? toate.sort((a, b) => b - a) : toate.sort((a, b) => a.localeCompare(b, 'ro'));
    }

    function afiseazaLista(l) {
        const valori = valoriLista(l);
        const select = $(l.select), ales = select.value;
        select.innerHTML = `<option value="">${l.gol}</option>` + valori.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
        select.value = valori.includes(ales) ? ales : '';
        $(l.zona).innerHTML = valori.map(v => `<div class="admin-cat-tag"><span>${esc(v)}</span><div>
            <button type="button" class="cat-action-btn" data-act="edit" data-v="${esc(v)}" title="Modifică" aria-label="Modifică ${esc(v)}">✏️</button>
            <button type="button" class="cat-action-btn" data-act="sterge" data-v="${esc(v)}" title="Șterge" aria-label="Șterge ${esc(v)}">❌</button>
        </div></div>`).join('') || '<p>Lista este goală.</p>';
    }

    function valideaza(l, brut) {
        const v = String(brut ?? '').trim();
        if (!v) return null;
        if (l.numeric && !/^(19|20)\d\d$/.test(v)) throw new Error('Introdu un an valid, de exemplu 2027.');
        if (valoriLista(l).some(x => R.normalizeaza(x) === R.normalizeaza(v))) throw new Error(`„${v}” există deja în listă.`);
        return v;
    }

    async function adaugaInLista(l) {
        const v = valideaza(l, $(l.input).value);
        if (!v) return;
        if (l.local) scrieLocal(l, [...citesteLocal(l), v]);
        else await cere(db.from('categorii').insert([{ nume: v }]));
        $(l.input).value = '';
        await reincarca();
        mesaj(`„${v}” a fost adăugat în listă.`);
    }

    async function redenumeste(l, vechi) {
        const brut = prompt(`Schimbă „${vechi}” în:`, vechi);
        if (brut === null || brut.trim() === vechi) return;
        const nou = valideaza(l, brut);
        if (!nou) return;
        const tip = v => (l.numeric ? +v : v);
        /* Întâi conținutul: dacă eșuează, lista rămâne neschimbată și operația poate fi reluată. */
        await cere(db.from(l.tabel).update({ [l.camp]: tip(nou) }).eq(l.camp, tip(vechi)));
        if (l.local) scrieLocal(l, citesteLocal(l).map(v => (v === vechi ? nou : v)));
        else await cere(db.from('categorii').update({ nume: nou }).eq('nume', vechi));
        await reincarca();
        mesaj(`„${vechi}” a devenit „${nou}”.`);
    }

    async function stergeDinLista(l, v) {
        const folosit = await cere(db.from(l.tabel).select('id').eq(l.camp, l.numeric ? +v : v));
        if (folosit.length) throw new Error(`„${v}” este folosit de ${folosit.length} element(e) publicate. Modifică-le sau șterge-le mai întâi.`);
        if (!confirm(`Sigur dorești să ștergi „${v}” din listă?`)) return;
        if (l.local) scrieLocal(l, citesteLocal(l).filter(x => x !== v));
        else await modificaUnRand(db.from('categorii').delete().eq('nume', v));
        await reincarca();
        mesaj(`„${v}” a fost șters din listă.`);
    }

    LISTE.forEach(l => {
        $(l.btn).addEventListener('click', e => cuButon(e.currentTarget, () => adaugaInLista(l)));
        $(l.input).addEventListener('keydown', e => { if (e.key === 'Enter') $(l.btn).click(); });
        $(l.zona).addEventListener('click', e => {
            const b = e.target.closest('[data-act]');
            if (b) cuButon(b, () => (b.dataset.act === 'edit' ? redenumeste : stergeDinLista)(l, b.dataset.v));
        });
    });

    // ---------- Elevi ----------
    function randElev(valoare = '', primul = false) {
        const row = document.createElement('div');
        row.className = 'elev-input-row';
        row.innerHTML = '<input type="text" class="proj-elev-nume" placeholder="Nume și Prenume Elev" aria-label="Nume elev" required>' +
            (primul ? '' : '<button type="button" class="btn-remove-elev" aria-label="Elimină elevul">❌</button>');
        row.querySelector('input').value = valoare;
        row.querySelector('button')?.addEventListener('click', () => row.remove());
        return row;
    }
    function punElevi(lista) {
        $('elevi-inputs-container').replaceChildren(...lista.map((n, i) => randElev(n, i === 0)));
    }
    $('btn-adauga-elev').addEventListener('click', () => $('elevi-inputs-container').append(randElev()));

    // ---------- Formulare ----------
    function alegeInSelect(id, valoare) {
        const s = $(id), v = String(valoare ?? '');
        if (v && ![...s.options].some(o => o.value === v)) s.add(new Option(v, v));
        s.value = v;
    }

    const FORMULARE = {
        articole: {
            form: 'form-articol', id: 'articol-id-hidden', tab: 'articol-sec', titlu: 'form-title-articol', submit: 'btn-submit-articol', anuleaza: 'btn-anuleaza-edit-art', indicii: '#poza-veche-hint',
            texte: ['Adaugă un Articol Nou', 'Publică Articolul', 'Modifică Articolul', 'Articolul'],
            fisiere: [{ input: 'art-imagine', camp: 'imagine', dosar: 'articole', lipsa: 'Selectează o imagine pentru articol.' }],
            nume: a => a.titlu, detalii: a => `Epocă: ${a.categorie || 'Fără'}`,
            citeste: () => ({
                titlu: $('art-titlu').value.trim(), categorie: $('art-categorie').value, autor: $('art-autor').value.trim(),
                continut: $('art-continut').value.trim(), recomandat: $('art-recomandat').checked
            }),
            umple: a => {
                $('art-titlu').value = a.titlu || '';
                alegeInSelect('art-categorie', a.categorie);
                $('art-autor').value = a.autor || '';
                $('art-continut').value = a.continut || '';
                $('art-recomandat').checked = a.recomandat === true;
            }
        },
        proiecte: {
            form: 'form-proiect', id: 'proiect-id-hidden', tab: 'proiect-sec', titlu: 'form-title-proiect', submit: 'btn-submit-proiect', anuleaza: 'btn-anuleaza-edit-proj', indicii: '.edit-hint-proj',
            texte: ['Adaugă un Proiect Nou (Elev)', 'Publică Proiectul', 'Modifică Proiectul Existent', 'Proiectul'],
            fisiere: [
                { input: 'proj-imagine', camp: 'imagine_url', dosar: 'proiecte/coperte', lipsa: 'Selectează imaginea de copertă.' },
                { input: 'proj-fisier', camp: 'fisier_url', dosar: 'proiecte/documente', lipsa: 'Selectează fișierul proiectului.', tip: 'tip_fisier' }
            ],
            nume: p => p.nume_proiect, detalii: p => `Elevi: ${p.elev || '-'} | ${p.premiu ? '🏆 ' + p.premiu : 'Fără premiu'}`,
            citeste: () => ({
                nume_proiect: $('proj-nume').value.trim(),
                elev: [...document.querySelectorAll('.proj-elev-nume')].map(i => i.value.trim()).filter(Boolean).join(', '),
                clasa: $('proj-clasa').value, concurs: $('proj-concurs').value, premiu: $('proj-premiu').value.trim(),
                proiect_deosebit: $('proj-deosebit').checked
            }),
            umple: p => {
                $('proj-nume').value = p.nume_proiect || '';
                alegeInSelect('proj-clasa', p.clasa);
                alegeInSelect('proj-concurs', p.concurs);
                $('proj-premiu').value = p.premiu || '';
                $('proj-deosebit').checked = p.proiect_deosebit === true;
                punElevi((p.elev || '').split(',').map(e => e.trim()));
            },
            goleste: () => punElevi([''])
        },
        subiecte_bac: {
            form: 'form-subiect', id: 'subiect-id-hidden', tab: 'subiect-sec', titlu: 'form-title-subiect', submit: 'btn-submit-subiect', anuleaza: 'btn-anuleaza-edit-sub', indicii: '.edit-hint-sub',
            texte: ['Adaugă un Subiect BAC Nou', 'Salvează Subiect BAC', 'Modifică Subiectul BAC', 'Subiectul'],
            fisiere: [{ input: 'sub-fisier', camp: 'fisier_url', dosar: 'subiecte_bac', lipsa: 'Selectează fișierul PDF sau documentul subiectului.' }],
            nume: s => s.profil || 'Fără Titlu', detalii: s => `An: ${s.an} | Sesiune: ${s.sesiune}`,
            /* Titlul subiectului este salvat în coloana „profil”, ca până acum. */
            citeste: () => ({ an: +$('sub-an').value, sesiune: $('sub-sesiune').value, profil: $('sub-titlu').value.trim() }),
            umple: s => { $('sub-titlu').value = s.profil || ''; alegeInSelect('sub-an', s.an); alegeInSelect('sub-sesiune', s.sesiune); }
        }
    };

    function modFormular(f, editare) {
        $(f.titlu).textContent = editare ? f.texte[2] : f.texte[0];
        $(f.submit).textContent = editare ? 'Salvează Modificările' : f.texte[1];
        $(f.anuleaza).style.display = editare ? 'inline-block' : 'none';
        document.querySelectorAll(f.indicii).forEach(el => { el.style.display = editare ? 'inline' : 'none'; });
    }
    function reseteaza(f) {
        $(f.form).reset();
        $(f.id).value = '';
        f.goleste?.();
        modFormular(f, false);
    }

    async function salveaza(tabel, f) {
        const id = $(f.id).value;
        const rand = f.citeste();
        /* Verificăm toate fișierele înainte de a încărca vreunul, ca să nu rămână fișiere orfane. */
        const alese = f.fisiere.map(d => ({ ...d, fisier: $(d.input).files[0] }));
        const lipsa = !id && alese.find(d => !d.fisier);
        if (lipsa) throw new Error(lipsa.lipsa);
        for (const d of alese) {
            if (!d.fisier) continue;
            rand[d.camp] = await incarcaFisier(d.fisier, d.dosar);
            if (d.tip) rand[d.tip] = d.fisier.name.split('.').pop().toUpperCase();
        }
        await modificaUnRand(id ? db.from(tabel).update(rand).eq('id', id) : db.from(tabel).insert([rand]));
        reseteaza(f);
        await reincarca();
        mesaj(`${f.texte[3]} a fost ${id ? 'actualizat' : 'publicat'}.`);
    }

    const ZONE = { articole: 'liste-articole', proiecte: 'liste-proiecte', subiecte_bac: 'liste-subiecte' };
    function afiseazaContinut() {
        for (const [tabel, f] of Object.entries(FORMULARE)) {
            $(ZONE[tabel]).innerHTML = date[tabel].map(r => `<div class="item-card">
                <div class="item-info"><h4>${esc(f.nume(r))}</h4><p>${esc(f.detalii(r))}</p></div>
                <div class="item-actions">
                    <button type="button" class="btn-modifica" data-act="edit" data-id="${esc(r.id)}">Modifică</button>
                    <button type="button" class="btn-sterge" data-act="sterge" data-id="${esc(r.id)}">Șterge</button>
                </div></div>`).join('') || '<p>Nu există conținut publicat.</p>';
        }
    }

    for (const [tabel, f] of Object.entries(FORMULARE)) {
        $(f.form).addEventListener('submit', e => {
            e.preventDefault();
            cuButon($(f.submit), () => salveaza(tabel, f));
        });
        $(f.anuleaza).addEventListener('click', () => reseteaza(f));
        $(ZONE[tabel]).addEventListener('click', e => {
            const b = e.target.closest('[data-act]');
            const rand = b && date[tabel].find(r => String(r.id) === b.dataset.id);
            if (!rand) return;
            if (b.dataset.act === 'edit') {
                reseteaza(f);
                $(f.id).value = rand.id;
                f.umple(rand);
                modFormular(f, true);
                arataTab(f.tab);
                window.scrollTo({ top: 0 });
            } else if (confirm(`Ștergi definitiv „${f.nume(rand)}”?`)) {
                cuButon(b, async () => {
                    await modificaUnRand(db.from(tabel).delete().eq('id', rand.id));
                    if ($(f.id).value === String(rand.id)) reseteaza(f);
                    await reincarca();
                    mesaj(`${f.texte[3]} a fost șters.`);
                });
            }
        });
        reseteaza(f);
    }

    // Dacă sesiunea este încă validă, intrăm direct în panou.
    db.auth.getSession().then(({ data }) => { if (data.session) arataPanoul(); });
})();
