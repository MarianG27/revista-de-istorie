/* Articole, proiecte, resurse BAC și listele lor: listare, editare, ciorne, programare, coș. */
(function () {
    'use strict';
    const A = window.Admin, { esc, ic, $, date, db } = A;
    const ROMANE = { 9: 'IX', 10: 'X', 11: 'XI', 12: 'XII' };

    // ---------- Descrierea celor trei tipuri de conținut ----------
    const TIP = {
        articole: {
            tabel: 'articole', titlu: 'Articole', icoana: 'newspaper', nou: 'Articol nou', edit: 'Editează articolul', gen: ['Articolul', 'publicat', 'șters', 'mutat', 'restaurat', 'salvat'], pagina: 'articol',
            nume: r => r.titlu, poza: r => r.imagine, detalii: r => [r.categorie, r.autor], stea: 'recomandat', steaText: 'Recomandat',
            campuri: [
                { c: 'titlu', t: 'Titlu', cer: 'ciorna', max: 200 },
                { c: 'descriere', t: 'Descriere scurtă', tip: 'arie', max: 300, ajutor: 'Apare în liste și sub titlu. Dacă rămâne goală, se folosește începutul textului.' },
                { c: 'continut', t: 'Text', tip: 'editor', cer: 'publica' }],
            lateral: [
                { c: 'categorie', t: 'Categorie', tip: 'lista', lista: 'categorii', cer: 'publica' }, { c: 'autor', t: 'Autor', max: 120 },
                { c: 'imagine', t: 'Imagine principală', tip: 'imagine', dosar: 'articole', variante: true },
                { c: 'focalizare', t: 'Partea importantă a pozei', tip: 'optiuni', optiuni: [['50% 20%', 'Sus'], ['50% 80%', 'Jos'], ['20% 50%', 'Stânga'], ['80% 50%', 'Dreapta']], gol: 'Centru', ajutor: 'Rămâne vizibilă când poza este tăiată pe carduri. Poți da clic și direct pe poză.' },
                { c: 'sursa_imagine', t: 'Sursa pozei', max: 250, ajutor: 'Autorul și licența, de exemplu: Foto: Ion Pop, CC BY-SA 4.0. Apare sub poză.' },
                { c: 'recomandat', t: 'Articol recomandat', tip: 'bifa', ajutor: 'Apare în partea de sus a primei pagini.' }]
        },
        proiecte: {
            tabel: 'proiecte', titlu: 'Proiecte', icoana: 'scroll-text', nou: 'Proiect nou', edit: 'Editează proiectul', gen: ['Proiectul', 'publicat', 'șters', 'mutat', 'restaurat', 'salvat'], pagina: 'proiect',
            nume: r => r.nume_proiect, poza: r => r.imagine_url, detalii: r => [r.elev, r.concurs], stea: 'proiect_deosebit', steaText: 'Proiect deosebit',
            campuri: [
                { c: 'nume_proiect', t: 'Numele proiectului', cer: 'ciorna', max: 200 },
                { c: 'elev', t: 'Elevi', cer: 'publica', max: 400, ajutor: 'Desparte numele prin virgulă.' },
                { c: 'descriere', t: 'Descriere', tip: 'editor', scurt: true },
                { c: 'fisier_url', t: 'Fișierul proiectului', tip: 'fisier', dosar: 'proiecte/documente', cer: 'publica', format: 'tip_fisier' }],
            lateral: [
                { c: 'clasa', t: 'Clasa', tip: 'optiuni', cer: 'publica', optiuni: Object.entries(ROMANE).map(([v, r]) => [v, `Clasa a ${r}-a`]) },
                { c: 'concurs', t: 'Concurs sau eveniment', tip: 'lista', lista: 'concursuri', cer: 'publica' }, { c: 'premiu', t: 'Premiu', max: 120 },
                { c: 'imagine_url', t: 'Copertă', tip: 'imagine', dosar: 'proiecte/coperte' },
                { c: 'proiect_deosebit', t: 'Proiect deosebit', tip: 'bifa', ajutor: 'Apare primul pe prima pagină.' }]
        },
        resurse: {
            tabel: 'subiecte_bac', titlu: 'Bacalaureat', icoana: 'graduation-cap', nou: 'Resursă nouă', edit: 'Editează resursa', gen: ['Resursa', 'publicată', 'ștearsă', 'mutată', 'restaurată', 'salvată'], pagina: 'vizualizare-subiect',
            /* Titlul este ținut în coloana „profil”, ca în versiunea inițială a site-ului. */
            nume: r => r.profil || 'Fără titlu', detalii: r => [{ subiect: 'Subiect', barem: 'Barem', resursa: 'Resursă' }[r.tip], r.an, r.sesiune],
            campuri: [
                { c: 'profil', t: 'Titlu', cer: 'ciorna', max: 200 }, { c: 'descriere', t: 'Descriere', tip: 'arie', max: 300 },
                { c: 'fisier_url', t: 'Document', tip: 'fisier', dosar: 'subiecte_bac', permise: A.DOCUMENTE, cer: 'publica' }],
            lateral: [
                { c: 'tip', t: 'Tip', tip: 'optiuni', cer: 'ciorna', optiuni: [['subiect', 'Subiect'], ['barem', 'Barem'], ['resursa', 'Altă resursă']] },
                { c: 'an', t: 'Anul', tip: 'lista', lista: 'ani', numeric: true, ajutor: 'Poate lipsi la resursele generale.' }, { c: 'sesiune', t: 'Sesiunea', tip: 'lista', lista: 'sesiuni' }]
        }
    };
    const stare = r => r.status === 'publicat' && new Date(r.publicat_la) > new Date() ? 'programat' : r.status;
    const STARI = { publicat: 'Publicat', programat: 'Programat', ciorna: 'Ciornă', cos: 'În coș' };
    const pastila = r => `<span class="pastila p-${stare(r)}">${STARI[stare(r)]}</span>`;
    const zicere = (T, k) => `${T.gen[0]} a fost ${T.gen[k]}`;

    // ---------- Listele de valori (categorii, concursuri, ani, sesiuni) ----------
    const LISTE = {
        categorii: { t: 'Categorii de articole', tabel: 'articole', camp: 'categorie', nou: 'Categorie nouă' },
        concursuri: { t: 'Concursuri', tabel: 'proiecte', camp: 'concurs', nou: 'Concurs nou', vechi: ['rev_concursuri', 'nume'], initial: ['Olimpiadă', 'Concurs Național', 'Proiect Școlar'] },
        ani: { t: 'Ani BAC', tabel: 'subiecte_bac', camp: 'an', numeric: true, nou: 'An nou', vechi: ['bac_ani', 'an'], initial: ['2026', '2025', '2024'] },
        sesiuni: { t: 'Sesiuni BAC', tabel: 'subiecte_bac', camp: 'sesiune', nou: 'Sesiune nouă', vechi: ['bac_sesiuni', 'nume'], initial: ['Sesiunea Iunie', 'Model Oficial'] }
    };
    function salvate(k) {
        if (k === 'categorii') return date.categorii.map(c => c.nume);
        if (Array.isArray(date.liste[k])) return date.liste[k].map(String);
        /* Panoul vechi ținea aceste liste doar în browser: le preluăm dacă există. */
        try { const v = JSON.parse(localStorage.getItem(LISTE[k].vechi[0])); if (Array.isArray(v)) return v.map(x => String(x[LISTE[k].vechi[1]])); } catch { /* valoare coruptă */ }
        return LISTE[k].initial;
    }
    function valori(k) {
        const L = LISTE[k], t = [...new Set([...salvate(k), ...date[L.tabel].map(r => String(r[L.camp] ?? '').trim()).filter(Boolean)])];
        return L.numeric ? t.sort((a, b) => b - a) : t.sort((a, b) => a.localeCompare(b, 'ro'));
    }
    function valideaza(k, brut) {
        const v = String(brut ?? '').trim();
        if (!v) throw new Error('Scrie un nume.');
        if (v.length > 120) throw new Error('Numele este prea lung.');
        if (LISTE[k].numeric && !/^(19|20)\d\d$/.test(v)) throw new Error('Scrie un an valid, de exemplu 2027.');
        if (valori(k).some(x => A.normalizeaza(x) === A.normalizeaza(v))) throw new Error(`„${v}” există deja.`);
        return v;
    }
    async function adauga(k, brut) {
        const v = valideaza(k, brut);
        if (k === 'categorii') { await A.unRand(db.from('categorii').insert({ nume: v })); date.categorii = await A.cere(db.from('categorii').select('*').order('nume')); }
        else await A.salveazaSetari('liste', { ...date.liste, [k]: [...salvate(k), v] });
        return v;
    }
    /* Meniul și setările țin categoriile după nume: le actualizăm la redenumire sau ștergere. */
    async function actualizeazaMeniul(vechi, nou) {
        const c = date.site.categorii_meniu;
        if (!Array.isArray(c) || !c.includes(vechi)) return;
        await A.salveazaSetari('site', { ...date.site, categorii_meniu: c.map(x => x === vechi ? nou : x).filter(Boolean) });
    }
    A.categorii = () => valori('categorii');

    A.sectiuni.liste = {
        titlu: 'Categorii și liste', icoana: 'list',
        arata(zona) {
            zona.innerHTML = `<div class="doua">${Object.entries(LISTE).map(([k, L]) => `<section class="card" data-l="${k}"><h2>${L.t}</h2>
                <ul class="valori">${valori(k).map(v => { const n = date[L.tabel].filter(r => String(r[L.camp] ?? '').trim() === v).length; return `<li><span>${esc(v)} <small>${n ? A.plural(n, 'element', 'elemente') : 'nefolosit'}</small></span>
                    <button type="button" class="b-ic" data-a="edit" data-v="${esc(v)}" aria-label="Redenumește ${esc(v)}">${ic('pencil')}</button><button type="button" class="b-ic" data-a="sterge" data-v="${esc(v)}" aria-label="Șterge ${esc(v)}">${ic('trash-2')}</button></li>`; }).join('') || '<li class="moale">Lista este goală.</li>'}</ul>
                <form class="rand-form"><input aria-label="${L.nou}" placeholder="${L.nou}" ${L.numeric ? 'inputmode="numeric"' : ''} required><button class="b">Adaugă</button></form></section>`).join('')}</div>`;
            zona.querySelectorAll('[data-l]').forEach(s => {
                const k = s.dataset.l, L = LISTE[k];
                s.querySelector('form').addEventListener('submit', e => { e.preventDefault(); A.cuButon(e.submitter, async () => { const v = await adauga(k, e.target.elements[0].value); A.mesaj(`„${v}” a fost adăugat.`); A.reia(); }); });
                s.addEventListener('click', e => {
                    const b = e.target.closest('[data-a]'); if (!b) return;
                    const v = b.dataset.v, tip = x => L.numeric ? +x : x;
                    A.cuButon(b, async () => {
                        if (b.dataset.a === 'edit') {
                            const brut = await A.intreaba(`Redenumește „${v}”`, v);
                            if (brut === null || brut === v) return;
                            if (A.normalizeaza(brut) !== A.normalizeaza(v)) valideaza(k, brut); else if (!brut) return;
                            /* Întâi conținutul: dacă eșuează, lista rămâne neschimbată și operația poate fi reluată. */
                            await A.cere(db.from(L.tabel).update({ [L.camp]: tip(brut) }).eq(L.camp, tip(v)));
                            if (k === 'categorii') { await A.cere(db.from('categorii').update({ nume: brut }).eq('nume', v)); await actualizeazaMeniul(v, brut); }
                            else await A.salveazaSetari('liste', { ...date.liste, [k]: salvate(k).map(x => x === v ? brut : x) });
                            A.mesaj(`„${v}” se numește acum „${brut}”.`);
                        } else {
                            const n = date[L.tabel].filter(r => String(r[L.camp] ?? '').trim() === v).length;
                            if (n) throw new Error(`„${v}” este folosit de ${A.plural(n, 'element', 'elemente')} (inclusiv ciorne și coș). Schimbă-le mai întâi.`);
                            if (!await A.confirma(`Ștergi „${v}”?`, 'Valoarea dispare din listă. Conținutul publicat nu este afectat.', 'Șterge', true)) return;
                            if (k === 'categorii') { await A.unRand(db.from('categorii').delete().eq('nume', v)); await actualizeazaMeniul(v, null); }
                            else await A.salveazaSetari('liste', { ...date.liste, [k]: salvate(k).filter(x => x !== v) });
                            A.mesaj(`„${v}” a fost șters.`);
                        }
                        await A.reincarca(); A.reia();
                    });
                });
            });
        }
    };

    // ---------- Tabelul cu elemente ----------
    const FILE = { toate: 'Toate', publicate: 'Publicate', programate: 'Programate', ciorne: 'Ciorne', cos: 'Coș' };
    const inFila = (r, f) => f === 'toate' ? r.status !== 'cos' : stare(r) === { publicate: 'publicat', programate: 'programat', ciorne: 'ciorna', cos: 'cos' }[f];
    function lista(ruta, T, zona, fila) {
        $('actiuni').innerHTML = `<a class="b b-p" href="#/${ruta}/nou">${ic('plus')}<span>${T.nou}</span></a>`;
        zona.innerHTML = `<div class="unelte"><div class="file" role="group" aria-label="Stare">${Object.entries(FILE).map(([k, t]) => `<a href="#/${ruta}${k === 'toate' ? '' : '/' + k}" ${k === fila ? 'aria-current="true"' : ''}>${t} <small>${date[T.tabel].filter(r => inFila(r, k)).length}</small></a>`).join('')}</div>
            <input type="search" id="cauta" placeholder="Caută" aria-label="Caută în listă"></div><div id="tabel"></div>`;
        function arata() {
            const q = A.normalizeaza($('cauta').value), l = date[T.tabel].filter(r => inFila(r, fila) && A.normalizeaza([T.nume(r), ...T.detalii(r)].join(' ')).includes(q));
            if (!l.length) {
                $('tabel').innerHTML = `<div class="gol">${ic(fila === 'cos' ? 'trash-2' : 'inbox')}<h2>${q ? 'Niciun rezultat' : fila === 'cos' ? 'Coșul este gol' : 'Nimic aici încă'}</h2>${q || fila === 'cos' ? '' : `<a class="b b-p" href="#/${ruta}/nou">${T.nou}</a>`}</div>`;
                return;
            }
            $('tabel').innerHTML = `<table class="elemente"><thead><tr><th>Titlu</th><th>Stare</th><th>${fila === 'programate' ? 'Se publică' : 'Data'}</th>${T.tabel === 'articole' ? '<th class="nr">Citiri</th>' : ''}<th><span class="ascuns">Acțiuni</span></th></tr></thead><tbody>${l.map(r => `<tr data-id="${r.id}">
                <td><a class="el" href="#/${ruta}/${r.id}">${T.poza ? `<span class="mini">${A.urlSigur(T.poza(r)) ? `<img src="${esc(T.poza(r))}" alt="" loading="lazy">` : ic('image')}</span>` : ''}<span><strong>${esc(T.nume(r) || 'Fără titlu')}</strong><small>${esc(T.detalii(r).filter(Boolean).join(' · '))}</small></span></a></td>
                <td>${pastila(r)}</td><td>${r.status === 'publicat' ? A.dataScurta(r.publicat_la) : `Modificat ${A.dataScurta(r.actualizat_la)}`}</td>${T.tabel === 'articole' ? `<td class="nr" data-e="citiri">${A.numar(r.vizualizari)}</td>` : ''}
                <td class="act">${r.status === 'cos' ? `<button type="button" class="b" data-a="restaureaza">Restaurează</button><button type="button" class="b b-pericol" data-a="definitiv">Șterge definitiv</button>`
                : `${T.stea ? `<button type="button" class="b-ic ${r[T.stea] ? 'activ' : ''}" data-a="stea" aria-pressed="${!!r[T.stea]}" aria-label="${T.steaText}" title="${T.steaText}">${ic('star')}</button>` : ''}
                   ${stare(r) === 'publicat' ? `<a class="b-ic" href="${T.pagina}.html?id=${r.id}" target="_blank" rel="noopener" aria-label="Vezi pe site" title="Vezi pe site">${ic('external-link')}</a>` : ''}
                   <a class="b-ic" href="#/${ruta}/${r.id}" aria-label="Editează" title="Editează">${ic('pencil')}</a><button type="button" class="b-ic" data-a="cos" aria-label="Mută la coș" title="Mută la coș">${ic('trash-2')}</button>`}</td></tr>`).join('')}</tbody></table>`;
        }
        arata();
        $('cauta').addEventListener('input', arata);
        $('tabel').addEventListener('click', e => {
            const b = e.target.closest('[data-a]'); if (!b) return;
            const r = date[T.tabel].find(x => String(x.id) === b.closest('tr').dataset.id);
            A.cuButon(b, async () => {
                if (b.dataset.a === 'stea') await A.unRand(db.from(T.tabel).update({ [T.stea]: !r[T.stea] }).eq('id', r.id));
                if (b.dataset.a === 'cos' && !await laCos(T, r)) return;
                if (b.dataset.a === 'restaureaza') { await A.unRand(db.from(T.tabel).update({ status: 'ciorna' }).eq('id', r.id)); A.mesaj(`${zicere(T, 4)} ca ciornă.`); }
                if (b.dataset.a === 'definitiv') {
                    if (!await A.confirma(`Ștergi definitiv „${T.nume(r)}”?`, 'Dispar textul și fișierele încărcate. Nu există cale de întoarcere.', 'Șterge definitiv', true)) return;
                    await A.unRand(db.from(T.tabel).delete().eq('id', r.id));
                    await A.reincarca();
                    for (const c of [...T.campuri, ...T.lateral].filter(x => ['imagine', 'fisier'].includes(x.tip))) await A.curataFisier(r[c.c]);
                    A.mesaj(`${zicere(T, 2)} definitiv.`);
                }
                await A.reincarca(); A.reia();
            });
        });
    }
    async function laCos(T, r) {
        if (!await A.confirma(`Muți la coș „${T.nume(r)}”?`, 'Nu se mai vede pe site, dar îl poți restaura din Coș.', 'Mută la coș', true)) return false;
        await A.unRand(db.from(T.tabel).update({ status: 'cos' }).eq('id', r.id));
        A.mesaj(`${zicere(T, 3)} la coș.`);
        return true;
    }

    // ---------- Formularul de editare ----------
    const laLocal = v => { const d = new Date(v); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
    const BARA = [['bold', 'Text gros', '**', '**'], ['italic', 'Cursiv', '*', '*'], ['heading', 'Subtitlu', '\n## ', ''], ['list', 'Listă', '\n- ', ''], ['quote', 'Citat', '\n> ', ''], ['link', 'Link', '[', '](https://)'], ['image', 'Imagine în text', null]];
    function camp(f, v) {
        const id = `c-${f.c}`, cer = f.cer ? ' <em>obligatoriu</em>' : '', aj = f.ajutor ? `<small id="${id}-a">${f.ajutor}</small>` : '', ar = f.ajutor ? `aria-describedby="${id}-a"` : '';
        const et = `<label for="${id}">${f.t}${cer}</label>`;
        if (f.tip === 'bifa') return `<div class="camp"><label class="bifa"><input type="checkbox" id="${id}" ${v ? 'checked' : ''} ${ar}> ${f.t}</label>${aj}</div>`;
        if (f.tip === 'arie') return `<div class="camp">${et}<textarea id="${id}" rows="3" maxlength="${f.max}" ${ar}>${esc(v)}</textarea>${aj}</div>`;
        if (f.tip === 'editor') return `<div class="camp">${et}<div class="editor"><div class="editor-bara" role="toolbar" aria-label="Formatare">${BARA.map(([i, t], n) => `<button type="button" class="b-ic" data-f="${n}" aria-label="${t}" title="${t}">${ic(i)}</button>`).join('')}
            <button type="button" class="b-text" data-prev aria-pressed="false">${ic('eye')} Previzualizează</button></div><textarea id="${id}" rows="${f.scurt ? 7 : 20}">${esc(v)}</textarea><div class="previz proza" hidden></div></div><small class="numar-cuvinte"></small></div>`;
        if (f.tip === 'optiuni' || f.tip === 'lista') {
            const o = f.tip === 'lista' ? valori(f.lista).map(x => [x, x]) : f.optiuni, a = String(v ?? '');
            if (a && !o.some(x => x[0] === a)) o.push([a, f.c === 'focalizare' ? 'Punct ales pe poză' : a]);
            return `<div class="camp">${et}<div class="rand-form"><select id="${id}" ${ar}>${f.c === 'tip' ? '' : `<option value="">${f.gol || 'Alege'}</option>`}${o.map(([x, t]) => `<option value="${esc(x)}" ${x === a ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>${f.tip === 'lista' ? `<button type="button" class="b-ic" data-adauga="${f.lista}" data-la="${id}" aria-label="${LISTE[f.lista].nou}" title="${LISTE[f.lista].nou}">${ic('plus')}</button>` : ''}</div>${aj}</div>`;
        }
        if (f.tip === 'imagine') return `<div class="camp">${et}<div class="incarca-img" data-c="${f.c}"><div class="cadru-img"></div><input type="file" id="${id}" accept="${A.IMAGINI.map(x => '.' + x).join()}"><button type="button" class="b-text" data-scoate>${ic('x')} Scoate imaginea</button></div></div>`;
        if (f.tip === 'fisier') return `<div class="camp">${et}<div class="incarca-doc" data-c="${f.c}"><p class="doc-curent"></p><input type="file" id="${id}" accept="${(f.permise || Object.keys(A.TIPURI)).map(x => '.' + x).join()}"><small>Formate: ${(f.permise || Object.keys(A.TIPURI)).join(', ').toUpperCase()}. Cel mult 50 MB.</small></div></div>`;
        return `<div class="camp">${et}<input type="text" id="${id}" value="${esc(v)}" maxlength="${f.max || 200}" ${ar}>${aj}</div>`;
    }
    function editor(ruta, T, zona, r) {
        const nou = !r, toate = [...T.campuri, ...T.lateral], scoase = new Set(), s = nou ? 'nou' : stare(r);
        r ??= { tip: 'subiect' };
        A.titlu(nou ? T.nou : T.edit);
        $('actiuni').innerHTML = `${s === 'publicat' ? `<a class="b" href="${T.pagina}.html?id=${r.id}" target="_blank" rel="noopener">${ic('external-link')}<span>Vezi pe site</span></a>` : ''}<a class="b" href="#/${ruta}">Înapoi la listă</a>`;
        const publicat = ['publicat', 'programat'].includes(s);
        zona.innerHTML = `<form id="formular" class="editare" novalidate><div class="card">${T.campuri.map(f => camp(f, r[f.c] ?? '')).join('')}</div>
            <div class="lateral-form"><section class="card"><h2>Publicare</h2><p>${nou ? 'Nu este salvat încă.' : `${pastila(r)} <small>modificat ${A.dataOra(r.actualizat_la)}</small>`}</p>
                <div class="camp"><label for="publicat_la">Data publicării</label><input type="datetime-local" id="publicat_la" value="${publicat ? laLocal(r.publicat_la) : ''}"><small id="publicare-ajutor"></small></div>
                <div class="butoane"><button class="b b-p" type="submit" data-st="publicat"></button><button class="b" type="submit" data-st="ciorna">${publicat ? 'Retrage ca ciornă' : 'Salvează ciorna'}</button></div></section>
            <section class="card">${T.lateral.map(f => camp(f, r[f.c] ?? '')).join('')}</section>
            ${nou ? '' : `<button type="button" class="b-text pericol" id="la-cos">${ic('trash-2')} Mută la coș</button>`}</div></form>`;
        const F = $('formular'), bPub = F.querySelector('[data-st=publicat]');
        const ajutor = () => {
            const v = $('publicat_la').value, viitor = v && new Date(v) > new Date();
            $('publicare-ajutor').textContent = viitor ? 'Va apărea singur pe site la această dată.' : v ? '' : 'Gol înseamnă acum. O dată viitoare programează publicarea.';
            bPub.textContent = viitor ? 'Programează' : publicat ? 'Salvează modificările' : 'Publică';
        };
        ajutor(); $('publicat_la').addEventListener('input', ajutor);
        F.addEventListener('input', () => { A.nesalvat = true; });
        /* Enter într-un câmp nu publică din greșeală. */
        F.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) e.preventDefault(); });

        F.querySelectorAll('.incarca-img').forEach(z => {
            const c = z.dataset.c, inp = z.querySelector('input'), sc = z.querySelector('[data-scoate]');
            const arata = u => { z.querySelector('.cadru-img').innerHTML = u ? `<img src="${esc(u)}" alt="Imaginea aleasă">` : ic('image'); sc.hidden = !u; };
            arata(A.urlSigur(r[c]));
            inp.addEventListener('change', () => { const f = inp.files[0]; if (!f) return; try { A.verifica(f, A.IMAGINI); scoase.delete(c); arata(URL.createObjectURL(f)); } catch (e) { inp.value = ''; A.mesaj(e.message, true); } });
            sc.addEventListener('click', () => { inp.value = ''; scoase.add(c); arata(''); A.nesalvat = true; });
        });
        const foc = $('c-focalizare'), poza = F.querySelector('[data-c=imagine] .cadru-img');
        if (foc && poza) {
            const aseaza = () => { poza.style.setProperty('--foc', foc.value || '50% 50%'); };
            aseaza(); foc.addEventListener('change', aseaza); poza.classList.add('cu-focus');
            poza.addEventListener('click', e => {
                if (!poza.querySelector('img')) return;
                const b = poza.getBoundingClientRect(), pr = (v, a, l) => Math.round(Math.min(1, Math.max(0, (v - a) / l)) * 100), v = `${pr(e.clientX, b.left, b.width)}% ${pr(e.clientY, b.top, b.height)}%`;
                foc.querySelector('[data-punct]')?.remove();
                const o = new Option('Punct ales pe poză', v, true, true); o.dataset.punct = ''; foc.add(o); aseaza(); A.nesalvat = true;
            });
        }
        F.querySelectorAll('.incarca-doc').forEach(z => {
            const u = A.urlSigur(r[z.dataset.c]), def = toate.find(f => f.c === z.dataset.c), inp = z.querySelector('input');
            z.querySelector('.doc-curent').innerHTML = u ? `${ic('file-text')} <a href="${esc(u)}" target="_blank" rel="noopener">Fișierul actual (${esc(A.extensie(new URL(u).pathname).toUpperCase())})</a>. Alege altul doar dacă vrei să îl înlocuiești.` : 'Niciun fișier încărcat.';
            inp.addEventListener('change', () => { try { if (inp.files[0]) A.verifica(inp.files[0], def.permise || Object.keys(A.TIPURI)); } catch (e) { inp.value = ''; A.mesaj(e.message, true); } });
        });
        F.querySelectorAll('.editor').forEach(z => {
            const t = z.querySelector('textarea'), p = z.querySelector('.previz'), nr = z.parentElement.querySelector('.numar-cuvinte'), bp = z.querySelector('[data-prev]');
            const numara = () => { nr.textContent = t.value.trim() ? A.plural(t.value.trim().split(/\s+/).length, 'cuvânt', 'cuvinte') : 'Trei subtitluri sau mai multe creează automat un cuprins.'; };
            const pune = (a, b, implicit) => { t.focus(); const i = t.selectionStart, sel = t.value.slice(i, t.selectionEnd) || implicit; if (a.startsWith('\n') && (!i || t.value[i - 1] === '\n')) a = a.slice(1); document.execCommand('insertText', false, a + sel + b); t.setSelectionRange(i + a.length, i + a.length + sel.length); };
            numara(); t.addEventListener('input', numara);
            z.querySelector('.editor-bara').addEventListener('click', e => {
                const b = e.target.closest('[data-f]'); if (!b) return;
                const [, nume, a, c] = BARA[b.dataset.f];
                if (a !== null) return pune(a, c, nume.toLowerCase());
                const inp = Object.assign(document.createElement('input'), { type: 'file', accept: A.IMAGINI.map(x => '.' + x).join() });
                inp.addEventListener('change', () => A.cuButon(b, async () => { const u = await A.incarcaFisier(inp.files[0], 'articole/text', { imagine: true }); t.focus(); t.setSelectionRange(t.selectionEnd, t.selectionEnd); document.execCommand('insertText', false, `\n\n![descriere](${u})\n\n`); }));
                inp.click();
            });
            bp.addEventListener('click', () => { const d = p.hidden; p.hidden = !d; t.hidden = d; bp.setAttribute('aria-pressed', d); if (d) p.innerHTML = window.RevistaText.formateaza(t.value).html || '<p>Textul este gol.</p>'; z.querySelectorAll('[data-f]').forEach(b => { b.disabled = d; }); });
        });
        F.querySelectorAll('[data-adauga]').forEach(b => b.addEventListener('click', () => A.cuButon(b, async () => {
            const v = await A.intreaba(LISTE[b.dataset.adauga].nou, ''); if (!v) return;
            await adauga(b.dataset.adauga, v);
            $(b.dataset.la).add(new Option(v, v, true, true)); A.nesalvat = true; A.mesaj(`„${v}” a fost adăugat în listă.`);
        })));
        $('la-cos')?.addEventListener('click', e => A.cuButon(e.currentTarget, async () => { if (await laCos(T, r)) { await A.reincarca(); A.mergi(ruta); } }));

        F.addEventListener('submit', e => {
            e.preventDefault();
            const st = e.submitter?.dataset.st || 'ciorna', b = e.submitter;
            A.cuButon(b, async () => {
                F.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
                const rand = { status: st }, fisiere = [];
                for (const f of toate) {
                    const el = $(`c-${f.c}`), areFis = ['imagine', 'fisier'].includes(f.tip);
                    let gol;
                    if (areFis) { const x = el.files[0]; if (x) fisiere.push([f, x]); else if (scoase.has(f.c)) rand[f.c] = null; gol = !x && (scoase.has(f.c) || !r[f.c]); }
                    else if (f.tip === 'bifa') rand[f.c] = el.checked;
                    else { const v = el.value.trim(); gol = !v; rand[f.c] = v ? (f.numeric ? +v : v) : (f.c === 'continut' ? '' : null); }
                    if (gol && (f.cer === 'ciorna' || (f.cer && st === 'publicat'))) { el.setAttribute('aria-invalid', 'true'); el.focus(); throw new Error(`Completează câmpul „${f.t}”.`); }
                }
                const d = $('publicat_la').value;
                /* Data rămâne neatinsă dacă nu a fost schimbată (câmpul nu arată secundele). */
                if (st === 'publicat' && !(publicat && d === laLocal(r.publicat_la))) rand.publicat_la = d ? new Date(d).toISOString() : new Date().toISOString();
                if (publicat && st === 'ciorna' && !await A.confirma('Retragi de pe site?', 'Devine ciornă și nu mai poate fi văzut de vizitatori până la o nouă publicare.', 'Retrage')) return;
                const incarcate = [];
                try {
                    for (const [f, x] of fisiere) {
                        rand[f.c] = await A.incarcaFisier(x, f.dosar, { imagine: f.tip === 'imagine', variante: f.variante });
                        incarcate.push(rand[f.c]);
                        if (f.format) rand[f.format] = A.extensie(x.name).toUpperCase();
                    }
                    const salvat = await A.unRand(nou ? db.from(T.tabel).insert(rand) : db.from(T.tabel).update(rand).eq('id', r.id));
                    A.nesalvat = false;
                    await A.reincarca();
                    for (const f of toate) if (['imagine', 'fisier'].includes(f.tip) && r[f.c] && r[f.c] !== salvat[f.c]) await A.curataFisier(r[f.c]);
                    A.mesaj(st === 'ciorna' ? 'Ciorna a fost salvată.' : new Date(salvat.publicat_la) > new Date() ? `Publicarea este programată pentru ${A.dataOra(salvat.publicat_la)}.` : `${zicere(T, publicat ? 5 : 1)}.`);
                    A.mergi(`${ruta}/${salvat.id}`);
                } catch (err) { for (const u of incarcate) await A.curataFisier(u); throw err; }
            });
        });
        if (nou) $(`c-${T.campuri[0].c}`).focus();
    }

    for (const [ruta, T] of Object.entries(TIP)) A.sectiuni[ruta] = {
        titlu: T.titlu, icoana: T.icoana,
        arata(zona, arg) {
            if (arg === 'nou') return editor(ruta, T, zona, null);
            if (/^\d+$/.test(arg || '')) {
                const r = date[T.tabel].find(x => String(x.id) === arg);
                if (r) return editor(ruta, T, zona, r);
                zona.innerHTML = `<div class="gol">${ic('inbox')}<h2>Elementul nu mai există</h2><a class="b" href="#/${ruta}">Înapoi la listă</a></div>`;
                return;
            }
            lista(ruta, T, zona, FILE[arg] ? arg : 'toate');
        }
    };
})();
