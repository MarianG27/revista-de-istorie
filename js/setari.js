/* Setările site-ului: valorile implicite, verificarea lor și aplicarea culorilor și fonturilor.
   Se încarcă în <head>, ca pagina să apară direct cu aspectul ales în panoul de administrare. */
(function () {
    'use strict';
    const FONTURI = {
        'Newsreader': 'Georgia, serif', 'Playfair Display': 'Georgia, serif', 'EB Garamond': 'Georgia, serif',
        'Lora': 'Georgia, serif', 'Cinzel': 'Georgia, serif', 'Libre Franklin': 'Arial, sans-serif',
        'Inter': 'Arial, sans-serif', 'Source Sans 3': 'Arial, sans-serif'
    };
    const SECTIUNI = {
        principal: 'Articole recomandate', proiecte: 'Proiectele elevilor', recente: 'Ultimele articole',
        bac: 'Subiecte BAC', citite: 'Cele mai citite', categorii: 'Categorii'
    };
    const IMPLICITE = {
        titlu: 'Revista de Istorie',
        descriere: 'Articole, proiecte ale elevilor și subiecte pentru Bacalaureat la istorie.',
        logo: '', favicon: '',
        culori: { fundal: '#F6F1E7', carduri: '#FFFFFF', inchis: '#1F1711', accent: '#B5893F', text: '#2A211A' },
        font_titlu: 'Cinzel', font_text: 'Inter',
        acasa: {
            mesaj: '„Cine nu cunoaște trecutul, este condamnat să-l repete.” – George Santayana',
            imagine: '', articol_principal: null,
            sectiuni: Object.entries(SECTIUNI).map(([id, titlu]) => ({ id, titlu, vizibil: id !== 'citite' && id !== 'categorii' })),
            text_proiecte: 'Lucrări realizate de elevi la concursuri, olimpiade și proiecte școlare.',
            text_bac: 'Modele oficiale de subiecte pentru Bacalaureat la Istorie.'
        },
        meniu: [
            { text: 'Acasă', link: 'index.html', vizibil: true },
            { text: 'Articole', link: 'articole.html', vizibil: true },
            { text: 'Proiectele elevilor', link: 'proiecte.html', vizibil: true },
            { text: 'Subiecte BAC', link: 'bac.html', vizibil: true },
            { text: 'Despre revistă', link: 'despre.html', vizibil: true }
        ],
        categorii_meniu: [],
        footer: {
            citat: '„Istoria este învățătoarea vieții.”', autor: 'Cicero',
            descriere: '', email: '', copyright: '© {an} Revista de Istorie. Toate drepturile rezervate.', linkuri: []
        }
    };

    const eObiect = v => v && typeof v === 'object' && !Array.isArray(v);
    /* Completează setările salvate cu valorile implicite; tipurile neașteptate sunt ignorate. */
    function combina(baza, nou) {
        if (!eObiect(nou)) return structuredClone(baza);
        const r = {};
        for (const k of Object.keys(baza)) {
            const b = baza[k], n = nou[k];
            if (eObiect(b)) r[k] = combina(b, n);
            else if (Array.isArray(b)) r[k] = Array.isArray(n) ? structuredClone(n) : structuredClone(b);
            else r[k] = n === undefined || (b !== null && typeof n !== typeof b) ? b : n;
        }
        return r;
    }
    function completeaza(nou) {
        const s = combina(IMPLICITE, nou);
        for (const k in s.culori) if (!/^#[0-9a-f]{6}$/i.test(s.culori[k])) s.culori[k] = IMPLICITE.culori[k];
        if (!FONTURI[s.font_titlu]) s.font_titlu = IMPLICITE.font_titlu;
        if (!FONTURI[s.font_text]) s.font_text = IMPLICITE.font_text;
        s.acasa.sectiuni = s.acasa.sectiuni.filter(x => SECTIUNI[x?.id]);
        for (const x of IMPLICITE.acasa.sectiuni) if (!s.acasa.sectiuni.some(y => y.id === x.id)) s.acasa.sectiuni.push({ ...x });
        return s;
    }

    /* ----- Contrast: textele rămân lizibile orice culori ar fi alese în panou ----- */
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const lum = h => rgb(h).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
        .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const amesteca = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
    function lizibil(culoare, fundal, prag = 4.5) {
        const spre = lum(fundal) > 0.18 ? '#000000' : '#FFFFFF';
        for (let t = 0; t <= 1; t += 0.05) { const c = amesteca(culoare, spre, t); if (contrast(c, fundal) >= prag) return c; }
        return spre;
    }

    function aplica(s, el = document.documentElement) {
        const c = s.culori, umbra = amesteca(c.fundal, lizibil(c.text, c.fundal, 7), 0.05), v = {
            fundal: c.fundal, card: c.carduri, inchis: c.inchis, accent: c.accent,
            text: lizibil(c.text, c.fundal, 7), 'text-card': lizibil(c.text, c.carduri, 7),
            'text-moale': lizibil(amesteca(c.text, c.fundal, 0.35), umbra, 4.6),
            'accent-text': lizibil(c.accent, umbra), 'accent-pe-card': lizibil(c.accent, c.carduri),
            'pe-inchis': lizibil('#F3EADB', c.inchis, 7), 'pe-inchis-moale': lizibil('#C9BBA6', c.inchis, 4.6),
            'accent-pe-inchis': lizibil(c.accent, c.inchis), 'pe-accent': contrast('#1F1711', c.accent) >= contrast('#FFFFFF', c.accent) ? '#1F1711' : '#FFFFFF',
            linie: amesteca(c.fundal, lizibil(c.text, c.fundal, 7), 0.16), umbra,
            'font-titlu': `"${s.font_titlu}", ${FONTURI[s.font_titlu]}`, 'font-text': `"${s.font_text}", ${FONTURI[s.font_text]}`
        };
        for (const k in v) el.style.setProperty(`--${k}`, v[k]);
    }

    const CHEIE = 'revista-setari';
    function dinMemorie() { try { return JSON.parse(localStorage.getItem(CHEIE)); } catch { return null; } }
    function tineMinte(v) { try { localStorage.setItem(CHEIE, JSON.stringify(v)); } catch { /* navigare privată */ } }

    /* În panou, iframe-ul de previzualizare arată setările încă nesalvate. */
    const previzualizare = window !== window.top && new URLSearchParams(location.search).has('previzualizare');
    function dinPanou() { try { return JSON.parse(sessionStorage.getItem('revista-previzualizare')); } catch { return null; } }

    window.RevistaSetari = { previzualizare, IMPLICITE, SECTIUNI, FONTURI, completeaza, aplica, contrast, tineMinte, curente: completeaza(previzualizare ? dinPanou() : dinMemorie()) };
    aplica(window.RevistaSetari.curente);
})();
