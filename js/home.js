/* Pagina principală: slider, ultimele articole, proiecte și subiecte recente. */
(function () {
    'use strict';
    const R = window.Revista;
    const $ = id => document.getElementById(id);
    let index = 0, total = 0, cronometru;

    function pozaArticol(a) { return R.urlSigur(a.imagine || a.imagine_url, R.IMG.articol); }

    function afiseazaArticole(articole) {
        const grila = $('ultimele-articole');
        if (articole.length === 0) {
            $('main-hero-slider').hidden = true;
            R.afiseazaGol(grila, 'Momentan nu au fost publicate articole.');
            return;
        }
        const populare = articole.filter(a => a.vizualizari > 0).sort((a, b) => b.vizualizari - a.vizualizari);
        let recomandate = articole.filter(a => a.recomandat === true);
        const areRecomandat = recomandate.length > 0;
        if (!areRecomandat) recomandate = [articole[0]];

        const inSlider = new Map();
        recomandate.slice(0, 2).forEach(a => inSlider.set(a.id, a));
        populare.forEach(a => { if (inSlider.size < 4) inSlider.set(a.id, a); });
        const slideuri = [...inSlider.values()];
        construiesteSlider(slideuri, new Set(populare.slice(0, 3).map(a => a.id)), areRecomandat);

        /* Întâi articolele care nu sunt în slider; completăm până la 4 cu restul. */
        const jos = [...articole.filter(a => !inSlider.has(a.id)), ...inSlider.values()].slice(0, 4);
        grila.innerHTML = jos.map(a => `
            <a href="articol.html?id=${encodeURIComponent(a.id)}" class="article-card-link">
                <article class="article-card">
                    <div class="article-img-wrapper">
                        <img src="${R.esc(pozaArticol(a))}" data-rezerva="articol" alt="${R.esc(a.titlu)}" loading="lazy">
                        <span class="epoch-badge">${R.esc((a.categorie || 'Istorie').toUpperCase())}</span>
                    </div>
                    <div class="article-card-content">
                        <h4>${R.esc(a.titlu)}</h4>
                        <span class="article-date"><i class="fa-regular fa-calendar"></i> ${R.dataRo(a.created_at)}</span>
                    </div>
                </article>
            </a>`).join('');
    }

    function construiesteSlider(slideuri, populare, areRecomandat) {
        total = slideuri.length;
        const vagoane = slideuri.map((a, i) => {
            const insigne = [];
            if (populare.has(a.id)) insigne.push('<span class="badge-slider badge-popular"><i class="fa-solid fa-fire"></i> ARTICOL POPULAR</span>');
            if (a.recomandat === true || (!areRecomandat && i === 0)) insigne.push('<span class="badge-slider badge-recomandat"><i class="fa-solid fa-star"></i> RECOMANDAT</span>');
            return `<div class="slider-item" data-slide="${i}">
                <img class="slider-fundal" src="${R.esc(pozaArticol(a))}" data-rezerva="articol" alt="">
                <div class="slider-content">
                    <div class="badge-container">${insigne.join('')}</div>
                    <h2 class="slider-title">${R.esc(a.titlu)}</h2>
                    <p class="slider-excerpt">${R.esc(R.extras(a.continut, 140))}</p>
                    <a href="articol.html?id=${encodeURIComponent(a.id)}" class="btn-citeste">CITEȘTE ARTICOLUL</a>
                </div>
            </div>`;
        }).join('');
        const puncte = total > 1 ? slideuri.map((a, i) =>
            `<button type="button" class="dot" data-index="${i}" aria-label="Articolul ${i + 1} din ${total}"></button>`).join('') : '';
        $('slider-inner-target').innerHTML =
            `<div class="slider-track" id="home-slider-track">${vagoane}</div><div class="slider-dots">${puncte}</div>`;
        document.querySelectorAll('.slider-dots .dot').forEach(d =>
            d.addEventListener('click', () => { muta(+d.dataset.index); porneste(); }));
        muta(0);
        porneste();
        const slider = $('main-hero-slider');
        slider.addEventListener('mouseenter', () => clearInterval(cronometru));
        slider.addEventListener('mouseleave', porneste);
    }

    function muta(nou) {
        index = nou;
        $('home-slider-track').style.transform = `translateX(-${index * 100}%)`;
        document.querySelectorAll('.slider-dots .dot').forEach((d, i) => d.classList.toggle('active', i === index));
        /* Slide-urile ascunse nu trebuie să poată fi accesate cu tasta Tab. */
        document.querySelectorAll('.slider-item').forEach((s, i) => { s.inert = i !== index; });
    }

    function porneste() {
        clearInterval(cronometru);
        if (total < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        cronometru = setInterval(() => muta((index + 1) % total), 5000);
    }

    function afiseazaProiecte(proiecte) {
        const el = $('proiecte-recents-target');
        if (proiecte.length === 0) return R.afiseazaGol(el, 'Niciun proiect momentan.');
        el.innerHTML = proiecte.slice(0, 2).map(p => `
            <div class="project-card">
                <img src="${R.esc(R.urlSigur(p.imagine_url, R.IMG.proiect))}" data-rezerva="proiect" alt="${R.esc(p.nume_proiect)}" loading="lazy">
                <div class="project-info">
                    <h4>${R.esc(p.nume_proiect)}</h4>
                    <p class="author-info">${R.esc(p.elev || 'Elev')}, ${R.esc(R.clasaText(p.clasa))}</p>
                    <p class="contest-info">${R.esc(p.concurs || 'Concurs / Eveniment')}</p>
                    ${p.premiu ? `<p class="proj-premiu-gold"><i class="fa-solid fa-trophy"></i> ${R.esc(p.premiu)}</p>` : ''}
                    <a href="proiect.html?id=${encodeURIComponent(p.id)}" class="btn-vezi">VEZI PROIECT <i class="fa-solid fa-arrow-right-long"></i></a>
                </div>
            </div>`).join('');
    }

    function afiseazaSubiecte(subiecte) {
        const el = $('subiecte-bac-target');
        if (subiecte.length === 0) return R.afiseazaGol(el, 'Momentan nu au fost publicate subiecte de BAC.');
        el.innerHTML = subiecte.slice(0, 3).map(s => `
            <a class="bac-card" href="${R.linkSubiect(s)}">
                <img src="${R.IMG.bac}" alt="" loading="lazy">
                <div class="bac-card-info">
                    <h4>BAC Istorie ${R.esc(s.an)}</h4>
                    <p><i class="fa-solid fa-calendar-days"></i> ${R.esc(s.sesiune)}</p>
                </div>
            </a>`).join('');
    }

    /* Secțiunile se încarcă separat: dacă una eșuează, celelalte se afișează oricum. */
    function sectiune(tabel, afiseaza, tinte) {
        R.incarcaTabel(tabel).then(afiseaza).catch(err => tinte.forEach(t => R.afiseazaEroare($(t), err)));
    }
    document.addEventListener('DOMContentLoaded', () => {
        sectiune('articole', afiseazaArticole, ['slider-inner-target', 'ultimele-articole']);
        sectiune('proiecte', afiseazaProiecte, ['proiecte-recents-target']);
        sectiune('subiecte_bac', afiseazaSubiecte, ['subiecte-bac-target']);
    });
})();
