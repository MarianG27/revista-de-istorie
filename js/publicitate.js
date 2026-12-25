/* Publicitatea: definiția pozițiilor (folosită și în panou) și afișarea lor pe paginile publice.
   Reclamele externe pornesc doar cu un cod AdSense real, după ce administratorul confirmă aprobarea contului.
   Codul lipit în panou nu este rulat niciodată: din el se iau numai cele două numere. */
(function () {
    'use strict';
    const PAGINI = { articole: 'Articole', index: 'Prima pagină', articol: 'Pagina unui articol', proiecte: 'Proiectele elevilor', bac: 'Subiecte BAC' };
    const POZITII = {
        sus: { nume: 'Sub zona principală', detalii: 'Bandă orizontală, sub articolul principal sau sub titlul articolului citit.', pagini: ['articole', 'articol'] },
        grup: { nume: 'Între grupuri de articole', detalii: 'După primele trei articole din listă, când mai urmează și altele.', pagini: ['articole'] },
        text: { nume: 'În textul articolului', detalii: 'La mijlocul textului, numai în articolele cu cel puțin patru paragrafe.', pagini: ['articol'] },
        lateral: { nume: 'Lateral', detalii: 'Coloana din dreapta, doar pe ecrane late.', pagini: ['articole', 'articol'] },
        final: { nume: 'La finalul paginii', detalii: 'După lista de articole sau după textul articolului.', pagini: ['articole', 'index', 'articol', 'proiecte', 'bac'] }
    };
    const eClient = v => /^ca-pub-\d{16}$/.test(v), eSlot = v => /^\d{10}$/.test(v);
    function completeaza(v) {
        const o = v && typeof v === 'object' ? v : {}, e = o.extern || {};
        return {
            activ: o.activ === true,
            extern: { client: eClient(e.client) ? e.client : '', aprobat: e.aprobat === true, consimtamant: e.consimtamant === true, automat: e.automat !== false },
            pozitii: Object.fromEntries(Object.entries(POZITII).map(([k, P]) => {
                const p = o.pozitii?.[k] || {};
                return [k, { activ: p.activ !== false, sursa: p.sursa === 'externa' ? 'externa' : 'proprii', slot: eSlot(p.slot) ? p.slot : '',
                    pagini: Array.isArray(p.pagini) ? p.pagini.filter(x => P.pagini.includes(x)) : P.pagini.filter(x => ['articole', 'articol'].includes(x)) }];
            }))
        };
    }
    /* Ia identificatorii dintr-un cod AdSense lipit întreg sau scriși direct. */
    function citesteCod(text) {
        const t = String(text || '');
        const client = t.match(/(?:ca-)?pub-(\d{16})(?!\d)/), slot = t.match(/data-ad-slot\s*=\s*["'](\d{10})["']/) || t.trim().match(/^(\d{10})$/);
        return { client: client ? `ca-pub-${client[1]}` : '', slot: slot ? slot[1] : '' };
    }
    const externGata = c => !!(c.extern.client && c.extern.aprobat && c.extern.consimtamant);
    const astazi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Bucharest' });
    const inPerioada = r => { const z = astazi(); return r.data_inceput <= z && (!r.data_sfarsit || r.data_sfarsit >= z); };
    /* Starea unei poziții: activă, dezactivată sau în așteptare, cu motivul. */
    function stare(k, c, reclame) {
        const p = c.pozitii[k];
        if (!c.activ) return ['dezactivata', 'Publicitatea este oprită pe tot site-ul.'];
        if (!p.activ) return ['dezactivata', 'Poziția este oprită.'];
        if (!p.pagini.length) return ['asteptare', 'Nu este aleasă nicio pagină.'];
        if (p.sursa === 'externa') {
            if (!c.extern.client) return ['asteptare', 'Lipsește codul contului AdSense.'];
            if (!c.extern.aprobat) return ['asteptare', 'Contul AdSense nu este confirmat ca aprobat.'];
            if (!c.extern.consimtamant) return ['asteptare', 'Lipsește mesajul de consimțământ.'];
            return p.slot ? ['activa', 'Reclamele sunt alese de Google.'] : ['asteptare', c.extern.automat ? 'Fără bloc propriu: Google alege singur locurile din pagină.' : 'Lipsește codul blocului de anunțuri.'];
        }
        const n = reclame.filter(r => r.activ && inPerioada(r) && r.pozitii.includes(k)).length;
        return n ? ['activa', n === 1 ? 'O reclamă proprie în perioada ei.' : `${n} reclame proprii, afișate pe rând.`] : ['asteptare', 'Nicio reclamă proprie activă azi aici.'];
    }
    window.RevistaReclame = { PAGINI, POZITII, completeaza, citesteCod, stare, inPerioada, externGata, astazi };

    // ---------- Afișarea pe paginile publice ----------
    const R = window.Revista;
    if (!R) return;
    const pagina = document.body.dataset.pagina, S = window.RevistaSetari;
    const lat = matchMedia('(min-width: 1000px)').matches;
    /* Administratorul autentificat poate vedea unde sunt spațiile: articole.html?spatii */
    const arataSpatii = R.param('spatii') !== null && (() => { try { return Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k)); } catch { return false; } })();
    let scriptGoogle = false;
    /* Un singur script pentru tot. Cu reclamele automate pornite în AdSense, el alege și locurile. */
    function pornesteGoogle(c) {
        if (!scriptGoogle) {
            scriptGoogle = true;
            /* Publicul are și minori: cerem reclame nepersonalizate. */
            (window.adsbygoogle = window.adsbygoogle || []).requestNonPersonalizedAds = 1;
            const s = document.createElement('script');
            s.async = true; s.crossOrigin = 'anonymous';
            s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${c.extern.client}`;
            document.head.append(s);
        }
    }
    function externa(c, slot, format) {
        pornesteGoogle(c);
        const ins = document.createElement('ins');
        ins.className = 'adsbygoogle'; ins.style.display = 'block';
        Object.assign(ins.dataset, { adClient: c.extern.client, adSlot: slot, adFormat: format, fullWidthResponsive: 'false' });
        return ins;
    }
    function proprie(r) {
        const a = document.createElement('a'), gazda = new URL(r.link).hostname.replace(/^www\./, '');
        a.className = 'reclama-proprie'; a.href = r.link; a.target = '_blank'; a.rel = 'sponsored noopener';
        a.innerHTML = `${R.urlSigur(r.imagine) ? `<img src="${R.esc(R.urlSigur(r.imagine))}" alt="" loading="lazy" decoding="async">` : ''}<span class="reclama-text"><strong>${R.esc(r.titlu)}</strong>${r.descriere ? `<span>${R.esc(r.descriere)}</span>` : ''}<small>${R.esc(gazda)}</small></span>`;
        return a;
    }
    function pune(zona, k, eticheta, continut) {
        zona.classList.add('reclama', `reclama-${k}`); zona.setAttribute('role', 'complementary'); zona.setAttribute('aria-label', eticheta);
        zona.innerHTML = `<p class="reclama-eticheta">${R.esc(eticheta)}</p>`;
        zona.append(continut); zona.hidden = false;
    }
    R.reclameGata = (async () => {
        const c = completeaza(await R.publicitateSetari);
        await R.articolGata;
        const zone = [...document.querySelectorAll('[data-reclama]')].filter(z => {
            const k = z.dataset.reclama;
            return (k !== 'lateral' || lat) && POZITII[k].pagini.includes(pagina);
        });
        if (S.previzualizare) return;
        if (arataSpatii) {
            return zone.forEach(z => { const d = document.createElement('div'); d.className = 'reclama-spatiu'; d.textContent = `Spațiu publicitar: ${POZITII[z.dataset.reclama].nume.toLowerCase()}. Vizitatorii nu văd acest chenar.`; pune(z, z.dataset.reclama, 'Spațiu publicitar', d); });
        }
        if (!c.activ) return;
        const local = /^(localhost|127\.|\[::1\])/.test(location.hostname) && !R.cfg.STATISTICI_LOCAL;
        if (externGata(c) && c.extern.automat && !local && PAGINI[pagina]) pornesteGoogle(c);
        const active = zone.filter(z => { const p = c.pozitii[z.dataset.reclama]; return p.activ && p.pagini.includes(pagina); });
        let lista = [];
        if (active.some(z => c.pozitii[z.dataset.reclama].sursa === 'proprii')) {
            try { lista = (await (await R.cere('reclame?select=*')).json()).filter(r => r.activ && inPerioada(r) && /^https?:\/\//i.test(r.link)); }
            catch (e) { console.warn('[Revista] Reclamele nu au putut fi citite:', e.message); }
        }
        const folosite = new Map();
        for (const z of active) {
            const k = z.dataset.reclama, p = c.pozitii[k];
            if (p.sursa === 'externa') {
                if (!externGata(c) || !p.slot || local) continue;
                pune(z, k, 'Publicitate', externa(c, p.slot, k === 'lateral' ? 'auto' : 'horizontal'));
                (window.adsbygoogle = window.adsbygoogle || []).push({});
                continue;
            }
            /* Când sunt mai multe reclame, alegem la întâmplare dintre cele mai puțin afișate în pagină. */
            const aici = lista.filter(r => r.pozitii.includes(k)), minim = Math.min(...aici.map(r => folosite.get(r.id) || 0));
            const libere = aici.filter(r => (folosite.get(r.id) || 0) === minim), r = libere[Math.floor(Math.random() * libere.length)];
            if (!r) continue;
            folosite.set(r.id, minim + 1);
            pune(z, k, r.eticheta, proprie(r));
        }
    })().catch(e => console.warn('[Revista] Publicitatea nu a putut fi afișată:', e));
})();
