/* Publicitate: pozițiile din pagini, reclamele proprii și legătura cu AdSense. */
(function () {
    'use strict';
    const A = window.Admin, P = window.RevistaReclame, { esc, ic, $, date, db } = A;
    const STARI = { activa: ['Activă', 'p-publicat'], asteptare: ['În așteptare', 'p-ciorna'], dezactivata: ['Dezactivată', ''], programata: ['Programată', 'p-programat'], expirata: ['Expirată', 'p-cos'], oprita: ['Oprită', ''] };
    const pastila = s => `<span class="pastila ${STARI[s][1]}">${STARI[s][0]}</span>`;
    const stareReclama = r => !r.activ ? 'oprita' : r.data_sfarsit && r.data_sfarsit < P.astazi() ? 'expirata' : r.data_inceput > P.astazi() ? 'programata' : 'activa';
    const zi = d => A.dataScurta(`${d}T12:00:00`);
    const perioada = r => r.data_sfarsit ? `${zi(r.data_inceput)} – ${zi(r.data_sfarsit)}` : `din ${zi(r.data_inceput)}, fără sfârșit`;
    const config = () => P.completeaza(date.publicitate);
    async function salveaza(c, text) { await A.salveazaSetari('publicitate', c); if (text) A.mesaj(text); }

    const pasi = c => [
        [!!c.extern.client, 'Fă-ți cont pe adsense.google.com și adaugă site-ul. Titularul trebuie să aibă 18 ani; altfel, contul îl face un părinte.'],
        [c.extern.aprobat, 'Așteaptă aprobarea de la Google. Site-ul are nevoie de articole proprii și suficiente.'],
        [c.extern.consimtamant, 'În AdSense, pornește „Reclame automate” și mesajul de consimțământ pentru Europa.'],
        [P.externGata(c) && c.activ, 'Mai jos, la „Google AdSense”, lipește codul contului și bifează cele două confirmări. Apoi pornește publicitatea.']
    ].map(([gata, t]) => `<li class="${gata ? 'gata' : ''}">${t}${gata ? ' <b>Făcut</b>' : ''}</li>`).join('');

    function tablou(zona) {
        const c = config(), R = date.reclame;
        $('actiuni').innerHTML = `<a class="b" href="articole.html?spatii" target="_blank" rel="noopener">${ic('external-link')}<span>Vezi spațiile în pagină</span></a><a class="b b-p" href="#/publicitate/nou">${ic('plus')}<span>Reclamă proprie</span></a>`;
        const perPozitie = k => {
            if (c.pozitii[k].sursa === 'externa') return 'Continuu';
            const l = R.filter(r => r.pozitii.includes(k) && ['activa', 'programata'].includes(stareReclama(r)));
            return l.length ? l.map(r => `<span class="linie">${esc(perioada(r))}</span>`).join('') : '<span class="moale">Nicio reclamă</span>';
        };
        zona.innerHTML = `<section class="card pub-general"><div><h2>${c.activ ? 'Publicitatea este pornită' : 'Publicitatea este oprită'}</h2>
                <p class="moale">${c.activ ? 'Se văd numai pozițiile marcate „Activă”.' : 'Vizitatorii nu văd nicio reclamă, orice ai alege mai jos.'}</p></div>
                <button type="button" class="b ${c.activ ? '' : 'b-p'}" id="general">${c.activ ? 'Oprește toate reclamele' : 'Pornește publicitatea'}</button></section>
            <section class="card"><h2>Reclame automate de la Google</h2><p class="moale">Google alege reclamele, le pune în pagini și te plătește. Ai de făcut patru pași:</p>
                <ol class="pasi">${pasi(c)}</ol></section>
            <section class="card"><h2>Poziții</h2><div class="tabel-derulant"><table class="pozitii"><thead><tr><th>Poziție</th><th>Stare</th><th>Tipul reclamei</th><th>Pagini</th><th>Perioada</th><th><span class="ascuns">Pornit sau oprit</span></th></tr></thead><tbody>
                ${Object.entries(P.POZITII).map(([k, X]) => { const p = c.pozitii[k], [s, motiv] = P.stare(k, c, R); return `<tr data-k="${k}"><td><strong>${X.nume}</strong><small>${X.detalii}</small></td><td>${pastila(s)}<small>${motiv}</small></td>
                    <td><select data-sursa aria-label="Tipul reclamei: ${X.nume}"><option value="proprii">Proprie</option><option value="externa" ${p.sursa === 'externa' ? 'selected' : ''}>Google AdSense</option></select></td>
                    <td>${X.pagini.map(g => `<label class="bifa"><input type="checkbox" data-pag="${g}" ${p.pagini.includes(g) ? 'checked' : ''}> ${P.PAGINI[g]}</label>`).join('')}</td>
                    <td>${perPozitie(k)}</td><td><button type="button" class="b" data-comuta aria-pressed="${p.activ}">${p.activ ? 'Oprește' : 'Pornește'}</button></td></tr>`; }).join('')}</tbody></table></div></section>
            <section class="card"><h2>Reclame proprii</h2>${R.length ? `<div class="tabel-derulant"><table class="proprii"><thead><tr><th>Reclamă</th><th>Stare</th><th>Perioada</th><th>Poziții</th><th><span class="ascuns">Acțiuni</span></th></tr></thead><tbody>${R.map(r => `<tr data-id="${r.id}">
                <td><a class="el" href="#/publicitate/${r.id}"><span class="mini">${A.urlSigur(r.imagine) ? `<img src="${esc(r.imagine)}" alt="" loading="lazy">` : ic('image')}</span><span><strong>${esc(r.titlu)}</strong><small>${esc(r.eticheta)} · ${esc(new URL(r.link).hostname)}</small></span></a></td>
                <td>${pastila(stareReclama(r))}</td><td>${esc(perioada(r))}</td><td>${r.pozitii.map(k => P.POZITII[k]?.nume).filter(Boolean).join(', ') || '<span class="moale">Nicio poziție</span>'}</td>
                <td class="act"><button type="button" class="b" data-a="activ">${r.activ ? 'Oprește' : 'Pornește'}</button><a class="b-ic" href="#/publicitate/${r.id}" aria-label="Editează ${esc(r.titlu)}" title="Editează">${ic('pencil')}</a><button type="button" class="b-ic" data-a="sterge" aria-label="Șterge ${esc(r.titlu)}" title="Șterge">${ic('trash-2')}</button></td></tr>`).join('')}</tbody></table></div>`
                : '<p class="moale">Nu ai încă nicio reclamă proprie. Adaugă una pentru o colaborare sau o sponsorizare directă.</p>'}</section>
            <div class="doua"><section class="card"><h2>Google AdSense</h2><p>${c.extern.client ? `Cont: <b>${esc(c.extern.client)}</b>` : 'Neconectat. Completează după ce Google îți aprobă site-ul.'}</p>
                <form id="f-extern"><div class="camp"><label for="cod-cont">Codul contului</label><textarea id="cod-cont" rows="3" spellcheck="false" placeholder="Lipește codul primit de la Google">${esc(c.extern.client)}</textarea><small>Din codul lipit se păstrează doar identificatorul „ca-pub-…”. Restul nu este rulat pe site.</small></div>
                <div class="camp"><label class="bifa"><input type="checkbox" id="e-automat" ${c.extern.automat ? 'checked' : ''}> Reclame automate: Google alege locurile din pagină</label></div>
                <details class="blocuri" ${Object.values(c.pozitii).some(p => p.slot) ? 'open' : ''}><summary>Vreau să aleg eu locurile (opțional)</summary>
                ${Object.entries(P.POZITII).map(([k, X]) => `<div class="camp"><label for="slot-${k}">Blocul de anunțuri: ${X.nume.toLowerCase()}</label><input type="text" id="slot-${k}" data-slot="${k}" spellcheck="false" autocomplete="off" placeholder="Codul blocului sau cele 10 cifre" value="${esc(c.pozitii[k].slot)}"></div>`).join('')}</details>
                <div class="camp"><label class="bifa"><input type="checkbox" id="e-aprobat" ${c.extern.aprobat ? 'checked' : ''}> Google a aprobat site-ul</label><label class="bifa"><input type="checkbox" id="e-consim" ${c.extern.consimtamant ? 'checked' : ''}> Am activat în AdSense mesajul de consimțământ pentru Europa</label></div>
                <button class="b b-p">Salvează legătura</button></form></section>
            <section class="card"><h2>Rezultate</h2><dl class="rezultate"><div><dt>Impresii și clicuri</dt><dd>${P.externGata(c) ? 'Le vezi în contul AdSense.' : 'Fără date: AdSense nu este conectat.'}</dd></div><div><dt>Venituri</dt><dd>${P.externGata(c) ? 'Le vezi în contul AdSense.' : 'Fără date: AdSense nu este conectat.'}</dd></div><div><dt>Reclame proprii</dt><dd>Afișările și clicurile lor nu sunt măsurate.</dd></div></dl>
                <p class="nota moale">Panoul nu estimează venituri din numărul de vizitatori. Ca cifrele Google să apară aici ar fi nevoie de o conexiune oficială prin API, făcută de tine cu contul aprobat.</p>
                ${P.externGata(c) ? `<a class="b" href="https://adsense.google.com/" target="_blank" rel="noopener">${ic('external-link')} Deschide AdSense</a>` : ''}</section></div>`;

        $('general').addEventListener('click', e => A.cuButon(e.currentTarget, async () => { c.activ = !c.activ; await salveaza(c, c.activ ? 'Publicitatea a fost pornită.' : 'Toate reclamele au fost oprite.'); A.reia(); }));
        zona.querySelectorAll('[data-k]').forEach(tr => {
            const p = c.pozitii[tr.dataset.k];
            const dupa = (el, f, text) => A.cuButon(el, async () => { f(); try { await salveaza(c, text); } finally { if (!A.nesalvat) A.reia(); } });
            tr.querySelector('[data-comuta]').addEventListener('click', e => dupa(e.currentTarget, () => { p.activ = !p.activ; }, p.activ ? 'Poziția a fost oprită.' : 'Poziția a fost pornită.'));
            tr.querySelector('[data-sursa]').addEventListener('change', e => dupa(e.target, () => { p.sursa = e.target.value; }, 'Tipul reclamei a fost schimbat.'));
            tr.querySelectorAll('[data-pag]').forEach(i => i.addEventListener('change', () => dupa(i, () => { p.pagini = [...tr.querySelectorAll('[data-pag]:checked')].map(x => x.dataset.pag); }, 'Paginile au fost salvate.')));
        });
        zona.querySelector('.proprii')?.addEventListener('click', e => {
            const b = e.target.closest('[data-a]'); if (!b) return;
            const r = R.find(x => String(x.id) === b.closest('tr').dataset.id);
            A.cuButon(b, async () => {
                if (b.dataset.a === 'activ') { await A.unRand(db.from('reclame').update({ activ: !r.activ }).eq('id', r.id)); A.mesaj(r.activ ? 'Reclama a fost oprită.' : 'Reclama a fost pornită.'); await A.reincarca(); A.reia(); }
                else if (await sterge(r)) A.reia();
            });
        });
        $('f-extern').addEventListener('input', () => { A.nesalvat = true; });
        $('f-extern').addEventListener('submit', e => { e.preventDefault(); A.cuButon(e.submitter, async () => {
            const invalid = (el, m) => { const d = el.closest('details'); if (d) d.open = true; el.setAttribute('aria-invalid', 'true'); el.focus(); throw new Error(m); };
            e.target.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
            const brut = $('cod-cont').value.trim(), { client } = P.citesteCod(brut);
            if (brut && !client) invalid($('cod-cont'), 'Nu am găsit un cont AdSense valid. Codul conține „ca-pub-” și 16 cifre.');
            const nou = structuredClone(c);
            e.target.querySelectorAll('[data-slot]').forEach(i => {
                const v = i.value.trim(), x = P.citesteCod(v);
                if (v && !x.slot) invalid(i, 'Blocul de anunțuri are 10 cifre. Lipește codul lui întreg sau doar cifrele.');
                if (v && x.client && client && x.client !== client) invalid(i, 'Blocul de anunțuri aparține altui cont AdSense.');
                nou.pozitii[i.dataset.slot].slot = x.slot;
            });
            nou.extern = { client, aprobat: $('e-aprobat').checked, consimtamant: $('e-consim').checked, automat: $('e-automat').checked };
            if (!client && (nou.extern.aprobat || nou.extern.consimtamant)) invalid($('cod-cont'), 'Completează întâi codul contului.');
            await salveaza(nou, 'Legătura cu AdSense a fost salvată.'); A.nesalvat = false; A.reia();
        }); });
    }
    async function sterge(r) {
        if (!await A.confirma(`Ștergi reclama „${r.titlu}”?`, 'Dispare definitiv, împreună cu bannerul ei. Dacă vrei doar să nu se mai vadă, folosește „Oprește”.', 'Șterge', true)) return false;
        await A.unRand(db.from('reclame').delete().eq('id', r.id)); await A.reincarca(); await A.curataFisier(r.imagine); A.mesaj('Reclama a fost ștearsă.');
        return true;
    }

    function editor(zona, r) {
        const nou = !r; r ??= { eticheta: 'Publicitate', pozitii: ['sus'], data_inceput: P.astazi(), activ: true };
        A.titlu(nou ? 'Reclamă proprie nouă' : 'Editează reclama');
        $('actiuni').innerHTML = '<a class="b" href="#/publicitate">Înapoi la publicitate</a>';
        const text = (id, t, v, max, aj = '', cer = '') => `<div class="camp"><label for="${id}">${t}${cer ? ' <em>obligatoriu</em>' : ''}</label><input type="text" id="${id}" maxlength="${max}" value="${esc(v)}">${aj ? `<small>${aj}</small>` : ''}</div>`;
        zona.innerHTML = `<form id="formular" class="editare" novalidate><div class="card">${text('r-titlu', 'Titlu', r.titlu, 120, '', 1)}
                <div class="camp"><label for="r-desc">Descriere</label><textarea id="r-desc" rows="3" maxlength="240">${esc(r.descriere)}</textarea></div>
                ${text('r-link', 'Pagina sponsorului', r.link, 600, 'Adresa completă, de exemplu https://www.sponsor.ro', 1)}
                <div class="camp"><label for="r-img">Banner</label><div class="incarca-img banner"><div class="cadru-img"></div><input type="file" id="r-img" accept="${A.IMAGINI.map(x => '.' + x).join()}"><button type="button" class="b-text" data-scoate>${ic('x')} Scoate bannerul</button></div><small>Potrivit: 1200 × 300 pentru benzi, 600 × 500 pentru lateral. Bannerul se vede întreg, fără tăiere.</small></div></div>
            <div class="lateral-form"><section class="card"><h2>Afișare</h2><label class="bifa"><input type="checkbox" id="r-activ" ${r.activ ? 'checked' : ''}> Reclama este pornită</label>
                <div class="camp"><label for="r-de">De la</label><input type="date" id="r-de" value="${esc(r.data_inceput)}"></div><div class="camp"><label for="r-la">Până la, inclusiv</label><input type="date" id="r-la" value="${esc(r.data_sfarsit)}"><small>Gol înseamnă fără dată de sfârșit.</small></div>
                <fieldset class="camp"><legend>Poziții</legend>${Object.entries(P.POZITII).map(([k, X]) => `<label class="bifa"><input type="checkbox" data-poz="${k}" ${r.pozitii.includes(k) ? 'checked' : ''}> ${X.nume}</label>`).join('')}</fieldset>
                <div class="camp"><label for="r-et">Eticheta văzută de cititori</label><select id="r-et">${['Publicitate', 'Sponsorizat'].map(x => `<option ${x === r.eticheta ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
                <div class="butoane"><button class="b b-p">${nou ? 'Adaugă reclama' : 'Salvează modificările'}</button></div></section>${nou ? '' : `<button type="button" class="b-text pericol" id="sterge">${ic('trash-2')} Șterge reclama</button>`}</div></form>`;
        const F = $('formular'), inp = $('r-img'), sc = F.querySelector('[data-scoate]'); let scos = false;
        const arata = u => { F.querySelector('.cadru-img').innerHTML = u ? `<img src="${esc(u)}" alt="Bannerul ales">` : ic('image'); sc.hidden = !u; };
        arata(A.urlSigur(r.imagine));
        F.addEventListener('input', () => { A.nesalvat = true; });
        inp.addEventListener('change', () => { const f = inp.files[0]; if (!f) return; try { A.verifica(f, A.IMAGINI); scos = false; arata(URL.createObjectURL(f)); } catch (e) { inp.value = ''; A.mesaj(e.message, true); } });
        sc.addEventListener('click', () => { inp.value = ''; scos = true; arata(''); A.nesalvat = true; });
        $('sterge')?.addEventListener('click', e => A.cuButon(e.currentTarget, async () => { if (await sterge(r)) A.mergi('publicitate'); }));
        F.addEventListener('submit', e => { e.preventDefault(); A.cuButon(e.submitter, async () => {
            F.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
            const cere = (id, ok, m) => { if (!ok) { $(id).setAttribute('aria-invalid', 'true'); $(id).focus(); throw new Error(m); } };
            const titlu = $('r-titlu').value.trim(), de = $('r-de').value, la = $('r-la').value; let link = $('r-link').value.trim(), valid = false;
            if (link && !/^[a-z]+:/i.test(link)) link = `https://${link}`;
            try { const u = new URL(link); valid = /^https?:$/.test(u.protocol) && u.hostname.includes('.'); link = u.href; } catch { /* adresă greșită */ }
            cere('r-titlu', titlu, 'Scrie titlul reclamei.');
            cere('r-link', valid, 'Scrie o adresă web validă pentru sponsor.');
            cere('r-de', de, 'Alege data de început.');
            cere('r-la', !la || la >= de, 'Data de sfârșit este înaintea celei de început.');
            const pozitii = [...F.querySelectorAll('[data-poz]:checked')].map(x => x.dataset.poz);
            if (!pozitii.length) throw new Error('Alege cel puțin o poziție.');
            const rand = { titlu, descriere: $('r-desc').value.trim() || null, link, eticheta: $('r-et').value, pozitii, data_inceput: de, data_sfarsit: la || null, activ: $('r-activ').checked };
            if (scos) rand.imagine = null;
            let incarcat;
            try {
                if (inp.files[0]) rand.imagine = incarcat = await A.incarcaFisier(inp.files[0], 'reclame', { imagine: true, latime: 1200 });
                await A.unRand(nou ? db.from('reclame').insert(rand) : db.from('reclame').update(rand).eq('id', r.id));
            } catch (err) { if (incarcat) await A.curataFisier(incarcat); throw err; }
            A.nesalvat = false; await A.reincarca();
            if (r.imagine && 'imagine' in rand) await A.curataFisier(r.imagine);
            A.mesaj(config().activ ? 'Reclama a fost salvată.' : 'Reclama a fost salvată. Se va vedea după ce pornești publicitatea.');
            A.mergi('publicitate');
        }); });
        if (nou) $('r-titlu').focus();
    }

    A.sectiuni.publicitate = {
        titlu: 'Publicitate', icoana: 'megaphone',
        arata(zona, arg) {
            if (!date.reclame) { zona.innerHTML = `<div class="gol">${ic('triangle-alert')}<h2>Baza de date nu este pregătită</h2><p>Rulează fișierul supabase/003_publicitate_articole.sql, apoi reîncarcă pagina.</p></div>`; return; }
            if (arg === 'nou') return editor(zona, null);
            const r = arg && date.reclame.find(x => String(x.id) === arg);
            if (r) editor(zona, r); else tablou(zona);
        }
    };
})();
