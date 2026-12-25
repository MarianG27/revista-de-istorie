/* Panoul principal și pagina de statistici. Toate cifrele vin din funcția statistici() din baza de date. */
(function () {
    'use strict';
    const A = window.Admin, { esc, ic, numar, $ } = A;
    const PAGINI = { index: 'Prima pagină', articole: 'Lista articolelor', articol: 'Articol', proiecte: 'Lista proiectelor', proiect: 'Proiect', bac: 'Bacalaureat', 'vizualizare-subiect': 'Subiect BAC', despre: 'Despre revistă', 'rezultate-cautare': 'Căutare', confidentialitate: 'Confidențialitate' };
    const ia = zile => A.cere(A.db.rpc('statistici', { p_zile: zile }));
    const ziRo = z => new Date(`${z}T12:00:00`).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' });

    /* Compară cu perioada anterioară numai dacă statistica exista deja pe toată durata ei. */
    function schimbare(acum, inainte, inceput, zileInapoi, fata) {
        if (!inceput || new Date(inceput) > Date.now() - zileInapoi * 864e5) return `<span class="sch">Încă fără perioadă de comparație</span>`;
        if (!inainte) return `<span class="sch">${acum ? `Nicio vizită ${fata}` : 'Fără schimbare'}</span>`;
        const p = Math.round((acum - inainte) / inainte * 100);
        if (!p) return `<span class="sch">${ic('minus')} La fel ca ${fata}</span>`;
        return `<span class="sch ${p > 0 ? 'sus' : 'jos'}">${ic(p > 0 ? 'trending-up' : 'trending-down')} ${p > 0 ? 'Creștere' : 'Scădere'} ${numar(Math.abs(p))}% față de ${fata}</span>`;
    }
    const cifra = (t, v, jos = '') => `<div class="cifra"><h2>${t}</h2><strong>${numar(v)}</strong>${jos}</div>`;

    // ---------- Grafic ----------
    function grafic(el, serie) {
        const W = Math.max(300, el.clientWidth), H = 260, st = 38, dr = 12, sus = 12, jos = 28;
        const max = Math.max(4, ...serie.map(d => d.vizualizari));
        const pas0 = max / 4, m = 10 ** Math.floor(Math.log10(pas0)), pas = Math.max(1, [1, 2, 2.5, 5, 10].map(x => x * m).find(x => x >= pas0 && Number.isInteger(x)) || Math.ceil(pas0));
        const top = Math.ceil(max / pas) * pas, x = i => st + i * (W - st - dr) / Math.max(1, serie.length - 1), y = v => sus + (1 - v / top) * (H - sus - jos);
        const linie = k => serie.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d[k]).toFixed(1)}`).join('');
        const cate = Math.min(serie.length, Math.floor(W / 90)), sar = Math.max(1, Math.ceil(serie.length / cate));
        let grila = '';
        for (let v = 0; v <= top; v += pas) grila += `<line x1="${st}" x2="${W - dr}" y1="${y(v)}" y2="${y(v)}" class="g-linie"/><text x="${st - 8}" y="${y(v) + 4}" text-anchor="end">${numar(v)}</text>`;
        const axa = serie.map((d, i) => (serie.length - 1 - i) % sar ? '' : `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === serie.length - 1 ? 'end' : i ? 'middle' : 'start'}">${ziRo(d.zi)}</text>`).join('');
        el.innerHTML = `<div class="legenda"><span><i class="c1"></i>Vizualizări</span><span><i class="c2"></i>Vizitatori unici</span></div>
            <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Vizualizări și vizitatori unici pe zile. Valorile sunt și în tabelul de sub grafic.">${grila}${axa}
            <path d="${linie('vizualizari')}" class="l1"/><path d="${linie('vizitatori')}" class="l2"/>
            <g class="cursor" visibility="hidden"><line y1="${sus}" y2="${H - jos}"/><circle r="5" class="p1"/><circle r="5" class="p2"/></g></svg><div class="indicatie" hidden></div>
            <details><summary>Arată ca tabel</summary><div class="tabel-derulant"><table><thead><tr><th>Ziua</th><th class="nr">Vizualizări</th><th class="nr">Vizitatori unici</th></tr></thead><tbody>${[...serie].reverse().map(d => `<tr><td>${ziRo(d.zi)}</td><td class="nr">${numar(d.vizualizari)}</td><td class="nr">${numar(d.vizitatori)}</td></tr>`).join('')}</tbody></table></div></details>`;
        const svg = el.querySelector('svg'), cur = el.querySelector('.cursor'), ind = el.querySelector('.indicatie');
        svg.addEventListener('pointermove', e => {
            const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(serie.length - 1, Math.round((e.clientX - r.left - st) / (W - st - dr) * (serie.length - 1)))), d = serie[i];
            cur.setAttribute('visibility', 'visible');
            cur.children[0].setAttribute('x1', x(i)); cur.children[0].setAttribute('x2', x(i));
            [['vizualizari', 1], ['vizitatori', 2]].forEach(([k, n]) => { cur.children[n].setAttribute('cx', x(i)); cur.children[n].setAttribute('cy', y(d[k])); });
            ind.hidden = false;
            ind.innerHTML = `<strong>${ziRo(d.zi)}</strong><span><i class="c1"></i>${numar(d.vizualizari)} vizualizări</span><span><i class="c2"></i>${numar(d.vizitatori)} vizitatori</span>`;
            const lat = ind.offsetWidth;
            ind.style.left = `${x(i) + 14 + lat > W ? Math.max(0, x(i) - 14 - lat) : x(i) + 14}px`;
        });
        svg.addEventListener('pointerleave', () => { cur.setAttribute('visibility', 'hidden'); ind.hidden = true; });
    }
    function traseaza(zona, serie) {
        if (!zona) return;
        let lat = 0;
        const o = new ResizeObserver(() => { if (zona.clientWidth && zona.clientWidth !== lat) { lat = zona.clientWidth; grafic(zona, serie); } });
        o.observe(zona);
    }
    const golMic = t => `<p class="moale">${t}</p>`;
    const numePagina = p => p.titlu ? `${PAGINI[p.pagina]}: ${p.titlu}` : PAGINI[p.pagina] || p.pagina;
    /* Bare cu valoarea scrisă lângă ele. */
    const bare = (l, k, nume) => l.length ? `<ol class="bare">${l.map(x => `<li><span>${esc(nume(x))}</span><b>${numar(x[k])}</b><i style="width:${Math.max(1, x[k] / l[0][k] * 100)}%"></i></li>`).join('')}</ol>` : golMic('Încă nu sunt date pentru această perioadă.');
    const surse = s => bare(s.surse, 'sesiuni', x => x.sursa || 'Acces direct sau sursă necunoscută');
    const topArticole = s => { const l = s.articole.filter(a => a.vizualizari).slice(0, 8); return bare(l, 'vizualizari', x => x.titlu); };

    // ---------- Panou ----------
    const publicate = t => A.date[t].filter(r => r.status === 'publicat' && new Date(r.publicat_la) <= new Date()).length;
    const ciorne = () => ['articole', 'proiecte', 'subiecte_bac'].reduce((s, t) => s + A.date[t].filter(r => r.status === 'ciorna').length, 0);
    const TABELE = { articole: 'articolul', proiecte: 'proiectul', subiecte_bac: 'resursa', categorii: 'categoria', setari: 'setările site-ului', reclame: 'reclama' };
    const WIDGETURI = {
        vizitatori_azi: ['Vizitatori astăzi', 'mic', s => cifra('Vizitatori astăzi', s.azi.vizitatori, schimbare(s.azi.vizitatori, s.ieri.vizitatori, s.inceput, 2, 'ieri la aceeași oră'))],
        vizualizari_azi: ['Vizualizări astăzi', 'mic', s => cifra('Vizualizări astăzi', s.azi.vizualizari, schimbare(s.azi.vizualizari, s.ieri.vizualizari, s.inceput, 2, 'ieri la aceeași oră'))],
        vizitatori_7: ['Vizitatori în ultimele 7 zile', 'mic', s => cifra('Vizitatori în ultimele 7 zile', s.z7.vizitatori, schimbare(s.z7.vizitatori, s.z7_ant.vizitatori, s.inceput, 14, 'cele 7 zile anterioare'))],
        vizitatori_30: ['Vizitatori în ultimele 30 de zile', 'mic', s => cifra('Vizitatori în ultimele 30 de zile', s.z30.vizitatori, schimbare(s.z30.vizitatori, s.z30_ant.vizitatori, s.inceput, 60, 'cele 30 de zile anterioare'))],
        articole: ['Articole publicate', 'mic', () => cifra('Articole publicate', publicate('articole'), '<a href="#/articole">Deschide lista</a>')],
        proiecte: ['Proiecte publicate', 'mic', () => cifra('Proiecte publicate', publicate('proiecte'), '<a href="#/proiecte">Deschide lista</a>')],
        resurse: ['Resurse BAC publicate', 'mic', () => cifra('Resurse BAC publicate', publicate('subiecte_bac'), '<a href="#/resurse">Deschide lista</a>'), false],
        ciorne: ['Ciorne', 'mic', () => cifra('Ciorne', ciorne(), '<a href="#/articole/ciorne">Ciornele articolelor</a>')],
        trafic: ['Grafic de trafic', 'lat', () => '<h2>Trafic în ultimele 30 de zile</h2><div class="grafic" data-grafic></div>'],
        citite: ['Cele mai citite articole', 'mediu', s => `<h2>Cele mai citite articole <small>30 de zile</small></h2>${topArticole(s)}`],
        activitate: ['Activitate recentă', 'mediu', (s, j) => `<h2>Activitate recentă</h2>${j.length ? `<ul class="jurnal">${j.map(x => `<li><span><b>${esc(x.actiune[0].toUpperCase() + x.actiune.slice(1))}</b> ${TABELE[x.tabel] || esc(x.tabel)}${x.titlu ? ` „${esc(x.titlu)}”` : ''}</span><time>${A.dataOra(x.moment)}</time></li>`).join('')}</ul>` : golMic('Aici apar modificările făcute din panou.')}`],
        pagini: ['Cele mai vizitate pagini', 'mediu', s => `<h2>Cele mai vizitate pagini <small>30 de zile</small></h2>${bare(s.pagini.slice(0, 8), 'vizualizari', numePagina)}`, false],
        surse: ['Surse de trafic', 'mediu', s => `<h2>Surse de trafic <small>30 de zile</small></h2>${surse(s)}`, false]
    };
    function ordineWidgeturi() {
        const l = (Array.isArray(A.date.panou.widgeturi) ? A.date.panou.widgeturi : []).filter(w => WIDGETURI[w?.id]).map(w => ({ id: w.id, vizibil: w.vizibil !== false }));
        for (const id in WIDGETURI) if (!l.some(w => w.id === id)) l.push({ id, vizibil: WIDGETURI[id][3] !== false });
        return l;
    }
    function reimprospatare(btn, zona) {
        btn.addEventListener('click', () => A.cuButon(btn, async () => { await A.reincarca(); await A.reia(); }));
        const t = setInterval(() => { if (document.visibilityState === 'visible' && !A.nesalvat && zona.isConnected && !zona.querySelector('details[open]')) A.reia(); }, 180000);
        A.laPlecare = () => clearInterval(t);
    }

    A.sectiuni.panou = {
        titlu: 'Panou', icoana: 'layout-dashboard',
        async arata(zona, mod) {
            if (mod === 'aranjare') return aranjare(zona);
            const [s, j] = await Promise.all([ia(30), A.cere(A.db.from('jurnal').select('*').order('moment', { ascending: false }).limit(8))]);
            $('actiuni').innerHTML = `<button type="button" class="b" id="improspateaza">${ic('rotate-ccw')}<span>Actualizează</span></button><a class="b" href="#/panou/aranjare">${ic('settings')}<span>Aranjează</span></a><a class="b b-p" href="#/articole/nou">${ic('plus')}<span>Articol nou</span></a>`;
            const v = ordineWidgeturi().filter(w => w.vizibil);
            zona.innerHTML = v.length ? `<div class="widgeturi">${v.map(w => `<section class="card w-${WIDGETURI[w.id][1]}" data-w="${w.id}">${WIDGETURI[w.id][2](s, j)}</section>`).join('')}</div>`
                : `<div class="gol">${ic('layout-dashboard')}<h2>Panoul este gol</h2><p>Alege ce vrei să vezi aici.</p><a class="b" href="#/panou/aranjare">Aranjează panoul</a></div>`;
            traseaza(zona.querySelector('[data-grafic]'), s.serie);
            reimprospatare($('improspateaza'), zona);
        }
    };
    function aranjare(zona) {
        A.titlu('Aranjează panoul');
        const l = ordineWidgeturi();
        $('actiuni').innerHTML = `<a class="b" href="#/panou">Renunță</a><button type="button" class="b b-p" id="salveaza">Salvează</button>`;
        zona.innerHTML = '<section class="card ingust"><p class="moale">Bifează ce vrei să apară pe prima pagină și mută elementele în ordinea dorită.</p><div id="w"></div></section>';
        A.ordonabil($('w'), l, (x, el) => {
            el.innerHTML = `<label class="bifa"><input type="checkbox" ${x.vizibil ? 'checked' : ''}> ${WIDGETURI[x.id][0]}</label>`;
            el.querySelector('input').addEventListener('change', e => { x.vizibil = e.target.checked; A.nesalvat = true; });
        }, () => { A.nesalvat = true; });
        $('salveaza').addEventListener('click', e => A.cuButon(e.currentTarget, async () => { await A.salveazaSetari('panou', { widgeturi: l }); A.mesaj('Panoul a fost salvat.'); A.mergi('panou'); }));
    }

    // ---------- Statistici ----------
    A.sectiuni.statistici = {
        titlu: 'Statistici', icoana: 'chart-column',
        async arata(zona, arg) {
            const zile = [7, 30, 90, 365].includes(+arg) ? +arg : 30, s = await ia(zile), P = `cele ${A.plural(zile, 'zi', 'zile')} anterioare`;
            $('actiuni').innerHTML = `<button type="button" class="b" id="improspateaza">${ic('rotate-ccw')}<span>Actualizează</span></button>`;
            zona.innerHTML = `
            <div class="cifre">${cifra('Vizitatori astăzi', s.azi.vizitatori, schimbare(s.azi.vizitatori, s.ieri.vizitatori, s.inceput, 2, 'ieri la aceeași oră'))}
                ${cifra('Vizualizări astăzi', s.azi.vizualizari, schimbare(s.azi.vizualizari, s.ieri.vizualizari, s.inceput, 2, 'ieri la aceeași oră'))}
                ${cifra('Vizitatori în 7 zile', s.z7.vizitatori, schimbare(s.z7.vizitatori, s.z7_ant.vizitatori, s.inceput, 14, 'cele 7 zile anterioare'))}
                ${cifra('Vizitatori în 30 de zile', s.z30.vizitatori, schimbare(s.z30.vizitatori, s.z30_ant.vizitatori, s.inceput, 60, 'cele 30 de zile anterioare'))}</div>
            <div class="file" role="group" aria-label="Perioada">${[[7, '7 zile'], [30, '30 de zile'], [90, '90 de zile'], [365, 'Un an']].map(([z, t]) => `<a href="#/statistici/${z}" ${z === zile ? 'aria-current="true"' : ''}>${t}</a>`).join('')}</div>
            <section class="card"><h2>Evoluția traficului</h2><div class="rezumat"><span><b>${numar(s.per.vizualizari)}</b> vizualizări ${schimbare(s.per.vizualizari, s.per_ant.vizualizari, s.inceput, 2 * zile, P)}</span>
                <span><b>${numar(s.per.vizitatori)}</b> vizitatori unici</span><span><b>${numar(s.per.sesiuni)}</b> sesiuni</span></div><div class="grafic" data-grafic></div></section>
            <div class="doua"><section class="card"><h2>Cele mai vizitate pagini</h2>${bare(s.pagini, 'vizualizari', numePagina)}</section>
                <section class="card"><h2>Surse de trafic</h2>${surse(s)}<p class="moale nota">Se numără sesiuni. Multe aplicații (de exemplu WhatsApp) nu transmit de unde vine vizitatorul, așa că apar ca acces direct.</p></section></div>
            <section class="card"><h2>Vizite pe fiecare articol</h2><div class="tabel-derulant"><table><thead><tr><th>Articol</th><th class="nr">Vizualizări în perioadă</th><th class="nr">Cititori unici</th><th class="nr">Citiri în total</th></tr></thead>
                <tbody>${s.articole.map(a => `<tr><td>${esc(a.titlu)}</td><td class="nr">${numar(a.vizualizari)}</td><td class="nr">${numar(a.cititori)}</td><td class="nr">${numar(a.total)}</td></tr>`).join('') || '<tr><td colspan="4">Niciun articol publicat.</td></tr>'}</tbody></table></div></section>
            <section class="card definitii"><h2>Ce înseamnă cifrele</h2><dl>
                <div><dt>Vizualizare</dt><dd>o deschidere a unei pagini. Reîncărcarea paginii este o vizualizare nouă.</dd></div>
                <div><dt>Vizitator unic</dt><dd>un browser de pe un dispozitiv, numărat o dată în perioadă. Aceeași persoană pe telefon și pe calculator înseamnă doi vizitatori.</dd></div>
                <div><dt>Sesiune</dt><dd>paginile deschise de un vizitator fără o pauză mai mare de 30 de minute.</dd></div>
                <div><dt>Citiri în total</dt><dd>contorul afișat pe site, care crește cel mult o dată pe sesiune și include vizitele dinaintea acestei statistici.</dd></div></dl>
                <p class="moale">${s.inceput ? `Statistica numără din ${A.dataOra(s.inceput)}.` : 'Statistica nu a înregistrat încă nicio vizită.'} Nu sunt incluse vizitele tale cât ești autentificat, roboții cunoscuți și cei care au ales să nu fie numărați, deci traficul real poate fi puțin mai mare.</p></section>`;
            traseaza(zona.querySelector('[data-grafic]'), s.serie);
            reimprospatare($('improspateaza'), zona);
        }
    };
})();
