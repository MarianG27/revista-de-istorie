/* Resurse pentru Bacalaureat, filtrate și grupate pe ani. */
(async function () {
    'use strict';
    const R = window.Revista, { esc, ic } = R, $ = id => document.getElementById(id), zona = $('lista');
    R.titluPagina('Subiecte BAC');
    R.setariGata.then(s => { $('text-bac').textContent = s.acasa.text_bac; });
    zona.innerHTML = R.schelet(2);
    let l;
    try { l = await R.incarca('subiecte_bac'); } catch (e) { return R.eroare(zona, e); }
    const val = c => [...new Set(l.map(s => String(s[c] ?? '').trim()).filter(Boolean))];
    const umple = (id, toate, o) => { $(id).innerHTML = `<option value="">${toate}</option>` + o.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join(''); };
    const ro = (a, b) => a.localeCompare(b, 'ro');
    umple('an', 'Toți anii', val('an').sort((a, b) => b - a).map(v => [v, v]));
    umple('sesiune', 'Toate sesiunile', val('sesiune').sort(ro).map(v => [v, v]));
    umple('profil', 'Toate subiectele', val('profil').sort(ro).map(v => [v, v]));
    umple('tip', 'Toate tipurile', val('tip').map(v => [v, R.TIP_BAC[v] || v]));
    $('tip').closest('label').hidden = val('tip').length < 2;
    function afiseaza() {
        const x = l.filter(s => ['an', 'sesiune', 'profil', 'tip'].every(c => !$(c).value || String(s[c] ?? '').trim() === $(c).value));
        if (!x.length) {
            if (!l.length) return R.gol(zona, 'Primele resurse apar în curând');
            R.gol(zona, 'Niciun subiect găsit', 'Alege alt an sau altă sesiune.', '<button type="button" class="btn">Șterge filtrele</button>');
            return zona.querySelector('button').addEventListener('click', () => { $('filtre').reset(); afiseaza(); });
        }
        const ani = [...new Set(x.map(s => s.an || 0))].sort((a, b) => b - a);
        zona.innerHTML = ani.map(a => `<h2 class="year-separator">${a || 'Resurse generale'}</h2><div class="subjects-grid">${x.filter(s => (s.an || 0) === a).map(s => `<a class="subject-card" href="${R.linkSubiect(s)}"><h3>${esc(s.profil || 'BAC Istorie')}</h3>
            <p>${ic(R.normalizeaza(s.sesiune).includes('model') ? 'file-lines' : 'calendar-days')} ${esc([s.sesiune, s.tip && s.tip !== 'subiect' ? R.TIP_BAC[s.tip] : ''].filter(Boolean).join(' · ') || s.descriere || '')}</p></a>`).join('')}</div>`).join('');
    }
    $('filtre').addEventListener('input', afiseaza);
    $('filtre').addEventListener('submit', e => e.preventDefault());
    afiseaza();
})();
