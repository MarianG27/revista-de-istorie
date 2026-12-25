/* Subiecte BAC: filtre construite din subiectele publicate și grupare pe ani. */
(function () {
    'use strict';
    const R = window.Revista;
    const $ = id => document.getElementById(id);
    let subiecte = [];

    function umple(id, toate, optiuni) {
        $(id).innerHTML = `<option value="">${toate}</option>` +
            optiuni.map(v => `<option value="${R.esc(v)}">${R.esc(v)}</option>`).join('');
    }
    const unice = camp => [...new Set(subiecte.map(s => String(s[camp] ?? '').trim()).filter(Boolean))];

    function afiseaza() {
        const an = $('yearSelect').value, ses = $('sessionSelect').value, titlu = $('titleSelect').value;
        const egal = (camp, v) => !v || String(camp ?? '').trim() === v;
        const lista = subiecte.filter(s => egal(s.an, an) && egal(s.sesiune, ses) && egal(s.profil, titlu));
        const zona = $('subjects-container');
        if (lista.length === 0) return R.afiseazaGol(zona, 'Nu a fost găsit niciun subiect conform filtrelor selectate.');
        const ani = [...new Set(lista.map(s => s.an))].sort((a, b) => b - a);
        zona.innerHTML = ani.map(a => `
            <div class="year-separator"><span>${R.esc(a)}</span></div>
            <div class="subjects-grid">${lista.filter(s => s.an === a).map(s => `
                <a class="subject-card" href="${R.linkSubiect(s)}">
                    <h4>${R.esc(s.profil || 'BAC Istorie')}</h4>
                    <p><i class="fa-solid ${R.normalizeaza(s.sesiune).includes('model') ? 'fa-file-lines' : 'fa-calendar-days'}"></i> ${R.esc(s.sesiune)}</p>
                </a>`).join('')}
            </div>`).join('');
    }

    document.addEventListener('DOMContentLoaded', async () => {
        try { subiecte = await R.incarcaTabel('subiecte_bac'); }
        catch (err) { return R.afiseazaEroare($('subjects-container'), err); }
        const ro = (a, b) => a.localeCompare(b, 'ro');
        umple('yearSelect', 'Toți anii', unice('an').sort((a, b) => b - a));
        umple('sessionSelect', 'Toate sesiunile', unice('sesiune').sort(ro));
        umple('titleSelect', 'Toate subiectele', unice('profil').sort(ro));
        ['yearSelect', 'sessionSelect', 'titleSelect'].forEach(id => $(id).addEventListener('change', afiseaza));
        afiseaza();
    });
})();
