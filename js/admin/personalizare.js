/* Personalizarea site-ului, cu previzualizare înainte de salvare. */
(function () {
    'use strict';
    const A = window.Admin, S = window.RevistaSetari, { esc, ic, $ } = A;
    const FILE = { identitate: 'Identitate', aspect: 'Culori și fonturi', acasa: 'Prima pagină', meniu: 'Meniu', subsol: 'Subsol' };
    const CULORI = { fundal: 'Fundal (hârtie)', carduri: 'Antet și carduri', inchis: 'Culoarea principală', accent: 'Culoarea de accent', text: 'Text' };
    let s = null, fila = 'identitate', fisiere = {};

    const ia = (o, c) => c.split('.').reduce((x, k) => x[k], o);
    const pune = (o, c, v) => { const k = c.split('.'), u = k.pop(); (k.length ? ia(o, k.join('.')) : o)[u] = v; };
    const text = (c, t, { arie, aj, tip = 'text', max = 300 } = {}) => `<div class="camp"><label for="p-${c}">${t}</label>${arie ? `<textarea id="p-${c}" data-c="${c}" rows="3" maxlength="${max}">${esc(ia(s, c))}</textarea>` : `<input id="p-${c}" type="${tip}" data-c="${c}" maxlength="${max}" value="${esc(ia(s, c))}">`}${aj ? `<small>${aj}</small>` : ''}</div>`;
    const imagine = (c, t, aj) => `<div class="camp"><label for="p-${c}">${t}</label><div class="incarca-img ${c === 'acasa.imagine' ? '' : 'logo'}" data-img="${c}"><div class="cadru-img"></div><input id="p-${c}" type="file" accept="${A.IMAGINI.map(x => '.' + x).join()}"><button type="button" class="b-text" data-scoate>${ic('x')} Scoate</button></div><small>${aj}</small></div>`;

    const PANOURI = {
        identitate: () => `${text('titlu', 'Titlul site-ului', { max: 80 })}${text('descriere', 'Descrierea site-ului', { arie: true, aj: 'Apare în Google și în subsol.' })}
            ${imagine('logo', 'Logo', 'PNG sau WebP cu fundal transparent. Proporțiile se păstrează. Fără logo, antetul arată titlul scris.')}
            ${imagine('favicon', 'Pictograma din browser (favicon)', 'Dacă lipsește când încarci logo-ul, este creată automat din el.')}
            <button type="button" class="b" id="din-logo">Creează favicon din logo</button>`,
        aspect: () => `<div class="culori">${Object.entries(CULORI).map(([k, t]) => `<div class="camp"><label for="p-culori.${k}">${t}</label><div class="culoare"><input type="color" id="p-culori.${k}" data-c="culori.${k}" value="${s.culori[k]}"><input type="text" data-hex="${k}" value="${s.culori[k]}" maxlength="7" aria-label="${t}, cod"></div></div>`).join('')}</div>
            <p class="moale">Culoarea textului se întunecă sau se deschide automat unde contrastul ar fi prea mic pentru citit.</p>
            ${[['font_titlu', 'Fontul titlurilor'], ['font_text', 'Fontul textului']].map(([c, t]) => `<div class="camp"><label for="p-${c}">${t}</label><select id="p-${c}" data-c="${c}">${Object.keys(S.FONTURI).map(f => `<option ${f === s[c] ? 'selected' : ''}>${f}</option>`).join('')}</select></div>`).join('')}`,
        acasa: () => `${text('acasa.mesaj', 'Mesajul din bara de sus', { max: 160 })}
            <div class="camp"><label for="p-principal">Articolul principal</label><select id="p-principal"><option value="">Automat: cel mai nou articol recomandat</option>${publicate().map(a => `<option value="${a.id}" ${a.id === s.acasa.articol_principal ? 'selected' : ''}>${esc(a.titlu)}</option>`).join('')}</select></div>
            <fieldset class="camp"><legend>Articole recomandate</legend><small>Apar în caruselul de pe prima pagină, după cel principal (cel mult 4). Bifa se salvează imediat.</small><div class="lista-bife">${publicate().map(a => `<label class="bifa"><input type="checkbox" data-rec="${a.id}" ${a.recomandat ? 'checked' : ''}> ${esc(a.titlu)}</label>`).join('') || '<p class="moale">Niciun articol publicat.</p>'}</div></fieldset>
            ${imagine('acasa.imagine', 'Imaginea principală', 'Înlocuiește poza articolului principal. Dacă lipsește, se folosește poza articolului.')}
            <div class="camp"><span class="et">Secțiuni: ordine, titlu, vizibilitate</span><div id="ord-sectiuni"></div></div>
            ${text('acasa.text_proiecte', 'Textul de sub titlul paginii Proiectele elevilor', { arie: true })}${text('acasa.text_bac', 'Textul de sub titlul paginii Subiecte BAC', { arie: true })}`,
        meniu: () => `<div class="camp"><span class="et">Linkurile din meniu</span><div id="ord-meniu"></div><button type="button" class="b" id="plus-meniu">${ic('plus')} Adaugă link</button><small>Pagini din site (articole.html, articole.html?categorie=Antichitate) sau adrese complete (https://…).</small></div>
            <fieldset class="camp"><legend>Categorii afișate sub meniu</legend><div class="lista-bife">${A.categorii().map(c => `<label class="bifa"><input type="checkbox" data-cat="${esc(c)}" ${s.categorii_meniu.includes(c) ? 'checked' : ''}> ${esc(c)}</label>`).join('') || '<p class="moale">Nu există categorii.</p>'}</div></fieldset>`,
        subsol: () => `${text('footer.descriere', 'Text de prezentare', { arie: true, aj: 'Gol înseamnă descrierea site-ului.' })}${text('footer.email', 'Email de contact', { tip: 'email', max: 120, aj: 'Va fi vizibil public.' })}${text('footer.citat', 'Citat', { max: 200 })}${text('footer.autor', 'Autorul citatului', { max: 80 })}${text('footer.copyright', 'Drepturi de autor', { max: 160, aj: '{an} este înlocuit cu anul curent.' })}
            <div class="camp"><span class="et">Linkuri utile</span><div id="ord-linkuri"></div><button type="button" class="b" id="plus-linkuri">${ic('plus')} Adaugă link</button></div>`
    };
    const publicate = () => A.date.articole.filter(a => a.status === 'publicat');

    let cronometru;
    function schimbat() {
        A.nesalvat = true; $('stare-salvare').textContent = 'Modificări nesalvate';
        clearTimeout(cronometru); cronometru = setTimeout(previzualizeaza, 500);
    }
    function previzualizeaza() {
        const f = $('previzualizare'); if (!f) return;
        const p = structuredClone(s);
        for (const c in fisiere) if (fisiere[c]) pune(p, c, fisiere[c].url);
        sessionStorage.setItem('revista-previzualizare', JSON.stringify(p));
        const y = f.contentWindow?.scrollY || 0;
        f.onload = () => setTimeout(() => f.contentWindow?.scrollTo(0, y), 300);
        f.src = `index.html?previzualizare=${Date.now()}`;
    }
    function linkValid(l) { try { return /^(https?|mailto):$/.test(new URL(l, location.href).protocol) && !/^\s*$/.test(l) && (/^(https?:\/\/|mailto:)/.test(l) || /^[\w-]+\.html([?#].*)?$/.test(l)); } catch { return false; } }
    function randuriLinkuri(idZona, lista, cuVizibil) {
        const arata = A.ordonabil($(idZona), lista, (x, el, scoate) => {
            el.innerHTML = `<div class="link-rand">${cuVizibil ? `<input type="checkbox" aria-label="Vizibil" title="Vizibil" ${x.vizibil !== false ? 'checked' : ''}>` : ''}<input type="text" aria-label="Text" placeholder="Text" maxlength="60" value="${esc(x.text)}"><input type="text" aria-label="Adresă" placeholder="articole.html" maxlength="300" value="${esc(x.link)}"><button type="button" class="b-ic" aria-label="Șterge linkul">${ic('trash-2')}</button></div>`;
            const i = [...el.querySelectorAll('input')], l = i.pop(), t = i.pop();
            t.addEventListener('input', () => { x.text = t.value; schimbat(); });
            l.addEventListener('input', () => { x.link = l.value.trim(); l.toggleAttribute('aria-invalid', !linkValid(x.link)); schimbat(); });
            if (cuVizibil) i[0].addEventListener('change', () => { x.vizibil = i[0].checked; schimbat(); });
            el.querySelector('button').addEventListener('click', scoate);
        }, schimbat);
        return () => { lista.push({ text: '', link: '', vizibil: true }); arata(); $(idZona).lastElementChild.querySelector('input[type=text]').focus(); };
    }

    function deseneaza() {
        $('panou-fila').innerHTML = PANOURI[fila]();
        document.querySelectorAll('[data-fila]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fila === fila));
        const z = $('panou-fila');
        z.querySelectorAll('[data-c]').forEach(i => i.addEventListener('input', () => {
            pune(s, i.dataset.c, i.value);
            const h = i.type === 'color' && z.querySelector(`[data-hex="${i.dataset.c.split('.')[1]}"]`); if (h) h.value = i.value;
            schimbat();
        }));
        z.querySelectorAll('[data-hex]').forEach(i => i.addEventListener('input', () => {
            const ok = /^#[0-9a-f]{6}$/i.test(i.value); i.toggleAttribute('aria-invalid', !ok);
            if (ok) { s.culori[i.dataset.hex] = i.value; i.previousElementSibling.value = i.value; schimbat(); }
        }));
        z.querySelectorAll('[data-img]').forEach(b => {
            const c = b.dataset.img, inp = b.querySelector('input'), sc = b.querySelector('[data-scoate]');
            const arata = () => { const u = fisiere[c]?.url || A.urlSigur(ia(s, c)); b.querySelector('.cadru-img').innerHTML = u ? `<img src="${esc(u)}" alt="">` : ic('image'); sc.hidden = !u; };
            arata();
            inp.addEventListener('change', () => A.cuButon(null, async () => {
                const f = inp.files[0]; if (!f) return;
                A.verifica(f, A.IMAGINI); await A.panza(f, 10);
                fisiere[c] = { fisier: f, url: URL.createObjectURL(f) };
                if (c === 'logo' && !s.favicon && !fisiere.favicon) { await favicon(); return; }
                arata(); schimbat();
            }));
            sc.addEventListener('click', () => { delete fisiere[c]; pune(s, c, ''); inp.value = ''; arata(); schimbat(); });
        });
        $('din-logo')?.addEventListener('click', e => A.cuButon(e.currentTarget, favicon));
        $('p-principal')?.addEventListener('change', e => { s.acasa.articol_principal = +e.target.value || null; schimbat(); });
        z.querySelectorAll('[data-rec]').forEach(i => i.addEventListener('change', () => A.cuButon(i, async () => {
            try { await A.unRand(A.db.from('articole').update({ recomandat: i.checked }).eq('id', i.dataset.rec)); } catch (e) { i.checked = !i.checked; throw e; }
            A.date.articole.find(a => String(a.id) === i.dataset.rec).recomandat = i.checked;
            A.mesaj(i.checked ? 'Articol marcat ca recomandat.' : 'Articolul nu mai este recomandat.'); previzualizeaza();
        })));
        z.querySelectorAll('[data-cat]').forEach(i => i.addEventListener('change', () => { s.categorii_meniu = [...z.querySelectorAll('[data-cat]:checked')].map(x => x.dataset.cat); schimbat(); }));
        if ($('ord-sectiuni')) A.ordonabil($('ord-sectiuni'), s.acasa.sectiuni, (x, el) => {
            el.innerHTML = `<div class="link-rand"><input type="checkbox" aria-label="Afișează secțiunea ${esc(S.SECTIUNI[x.id])}" ${x.vizibil !== false ? 'checked' : ''}><input type="text" maxlength="80" aria-label="Titlul secțiunii ${esc(S.SECTIUNI[x.id])}" value="${esc(x.titlu)}"></div>`;
            const [v, t] = el.querySelectorAll('input');
            v.addEventListener('change', () => { x.vizibil = v.checked; schimbat(); }); t.addEventListener('input', () => { x.titlu = t.value; schimbat(); });
        }, schimbat);
        if ($('ord-meniu')) $('plus-meniu').addEventListener('click', randuriLinkuri('ord-meniu', s.meniu, true));
        if ($('ord-linkuri')) $('plus-linkuri').addEventListener('click', randuriLinkuri('ord-linkuri', s.footer.linkuri, false));
    }
    async function favicon() {
        const sursa = fisiere.logo?.fisier || (s.logo && await fetch(s.logo).then(r => r.blob()));
        if (!sursa) throw new Error('Încarcă întâi un logo.');
        const b = await A.inBlob(await A.panza(sursa, 128, true), 'image/png');
        fisiere.favicon = { fisier: new File([b], 'favicon.png', { type: 'image/png' }), url: URL.createObjectURL(b), brut: true };
        deseneaza(); schimbat();
    }
    function valideaza() {
        if (!s.titlu.trim()) throw new Error('Titlul site-ului nu poate fi gol.');
        for (const [n, l] of [['meniu', s.meniu], ['subsol', s.footer.linkuri]]) for (const x of l) {
            if (!x.text.trim() || !linkValid(x.link)) { fila = n; deseneaza(); throw new Error(`Verifică linkul „${x.text || x.link || 'fără nume'}”: are nevoie de text și de o adresă validă.`); }
        }
        if (!s.meniu.some(x => x.vizibil !== false)) throw new Error('Lasă cel puțin un link vizibil în meniu.');
        if (s.footer.email && !/^\S+@\S+\.\S+$/.test(s.footer.email)) throw new Error('Emailul de contact nu este valid.');
    }
    async function salveaza() {
        valideaza();
        const vechi = S.completeaza(A.date.site), nou = structuredClone(s), incarcate = [];
        try {
            for (const c in fisiere) {
                const u = await A.incarcaFisier(fisiere[c].fisier, 'site', fisiere[c].brut ? {} : { imagine: true, latime: { logo: 640, favicon: 256 }[c] || 1800 });
                incarcate.push(u); pune(nou, c, u);
            }
            await A.salveazaSetari('site', nou);
        } catch (e) { for (const u of incarcate) await A.curataFisier(u); throw e; }
        s = nou; fisiere = {}; A.nesalvat = false; S.tineMinte(nou);
        for (const c of ['logo', 'favicon', 'acasa.imagine']) if (ia(vechi, c) && ia(vechi, c) !== ia(nou, c)) await A.curataFisier(ia(vechi, c));
        A.deseneazaMarca(); deseneaza(); previzualizeaza();
        $('stare-salvare').textContent = 'Toate modificările sunt salvate';
        A.mesaj('Site-ul a fost actualizat.');
    }
    A.sectiuni.personalizare = {
        titlu: 'Personalizare', icoana: 'palette',
        arata(zona) {
            s = S.completeaza(A.date.site); fisiere = {};
            $('actiuni').innerHTML = `<span id="stare-salvare" class="moale"></span><button type="button" class="b b-p" id="salveaza">Salvează pe site</button>`;
            zona.innerHTML = `<div class="personalizare"><div><div class="file" role="group" aria-label="Ce personalizezi">${Object.entries(FILE).map(([k, t]) => `<button type="button" data-fila="${k}">${t}</button>`).join('')}</div>
                <section class="card" id="panou-fila"></section><button type="button" class="b-text pericol" id="implicit">${ic('rotate-ccw')} Revino la aspectul inițial</button></div>
                <section class="previzualizare"><div class="previz-cap"><h2>Previzualizare</h2><div class="file" role="group" aria-label="Dimensiune"><button type="button" data-lat="1280" aria-pressed="true">Calculator</button><button type="button" data-lat="390" aria-pressed="false">Telefon</button></div></div><div class="previz-cadru"><iframe id="previzualizare" title="Previzualizarea primei pagini"></iframe></div></section></div>`;
            const cadru = zona.querySelector('.previz-cadru'), f = $('previzualizare'); let lat = 1280;
            const scala = () => { const k = Math.min(1, cadru.clientWidth / lat); f.style.cssText = `width:${lat}px;height:${cadru.clientHeight / k}px;transform:scale(${k});margin-left:${Math.max(0, (cadru.clientWidth - lat * k) / 2)}px`; };
            new ResizeObserver(scala).observe(cadru);
            zona.querySelectorAll('[data-lat]').forEach(b => b.addEventListener('click', () => { lat = +b.dataset.lat; zona.querySelectorAll('[data-lat]').forEach(x => x.setAttribute('aria-pressed', x === b)); scala(); }));
            zona.querySelectorAll('[data-fila]').forEach(b => b.addEventListener('click', () => { fila = b.dataset.fila; deseneaza(); }));
            $('salveaza').addEventListener('click', e => A.cuButon(e.currentTarget, salveaza));
            $('implicit').addEventListener('click', async () => {
                if (!await A.confirma('Revii la aspectul inițial?', 'Se resetează culorile, fonturile, textele, meniul și subsolul. Logo-ul și favicon-ul rămân. Nimic nu se schimbă pe site până nu salvezi.', 'Resetează', true)) return;
                const { logo, favicon: fv } = s; s = S.completeaza({ logo, favicon: fv }); delete fisiere['acasa.imagine']; deseneaza(); schimbat();
            });
            deseneaza(); previzualizeaza();
        }
    };
})();
