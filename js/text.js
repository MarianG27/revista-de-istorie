/* Transformă textul articolelor în HTML. Textul este întâi neutralizat, apoi formatat, deci
   nimic scris în panou nu poate introduce cod în pagină.
   Semne: ## subtitlu, ### subtitlu mic, **gros**, *cursiv*, - listă, 1. listă, > citat, [text](link), ![descriere](imagine) */
(function () {
    'use strict';
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const LINK = '((?:https?:\\/\\/|mailto:)[^\\s)]+|[\\w-]+\\.html[^\\s)]*)';
    function inLinie(t) {
        return esc(t)
            .replace(new RegExp(`\\[([^\\]]+)\\]\\(${LINK}\\)`, 'g'), (_, x, u) => `<a href="${u}"${/^http/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${x}</a>`)
            .replace(/\*\*(?=\S)([^*]+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(?=\S)([^*]+?)\*/g, '<em>$1</em>');
    }
    function formateaza(text) {
        const cuprins = [], html = [];
        let lista = null, paragraf = [], citat = [];
        const inchide = () => {
            if (paragraf.length) html.push(`<p>${paragraf.map(inLinie).join('<br>')}</p>`);
            if (citat.length) html.push(`<blockquote>${citat.map(inLinie).join('<br>')}</blockquote>`);
            if (lista) html.push(`<${lista.tip}>${lista.r.map(x => `<li>${inLinie(x)}</li>`).join('')}</${lista.tip}>`);
            paragraf = []; citat = []; lista = null;
        };
        for (const brut of String(text ?? '').replace(/\r/g, '').split('\n')) {
            const l = brut.trim();
            let m;
            if (!l) inchide();
            else if ((m = l.match(/^(##+)\s+(.+)/))) {
                inchide();
                const id = `sectiunea-${cuprins.length + 1}`, h = m[1].length === 2 ? 2 : 3;
                cuprins.push({ id, h, text: m[2].replace(/\*/g, '') });
                html.push(`<h${h} id="${id}">${inLinie(m[2])}</h${h}>`);
            } else if ((m = l.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)$/))) {
                inchide();
                html.push(`<figure><img src="${esc(m[2])}" alt="${esc(m[1])}" loading="lazy">${m[1] ? `<figcaption>${esc(m[1])}</figcaption>` : ''}</figure>`);
            } else if ((m = l.match(/^[-•]\s+(.+)/)) || (m = l.match(/^\d+[.)]\s+(.+)/))) {
                const tip = /^\d/.test(l) ? 'ol' : 'ul';
                if (lista?.tip !== tip) { inchide(); lista = { tip, r: [] }; }
                lista.r.push(m[1]);
            } else if ((m = l.match(/^>\s?(.*)/))) { if (!citat.length) inchide(); citat.push(m[1]); }
            else { if (!paragraf.length) inchide(); paragraf.push(l); }
        }
        inchide();
        return { html: html.join('\n'), cuprins };
    }
    window.RevistaText = { formateaza, esc };
})();
