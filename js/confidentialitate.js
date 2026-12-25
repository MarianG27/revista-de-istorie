/* Butonul prin care vizitatorul oprește sau repornește statistica pe dispozitivul lui. */
(function () {
    'use strict';
    const b = document.getElementById('comuta-statistici'), t = document.getElementById('stare-statistici');
    const arata = () => {
        const oprit = localStorage.getItem('fara-statistici') === '1';
        t.textContent = oprit ? 'Vizitele de pe acest dispozitiv nu sunt numărate.' : 'Vizitele de pe acest dispozitiv sunt numărate anonim.';
        b.textContent = oprit ? 'Permite numărarea' : 'Nu mă număra';
    };
    b.addEventListener('click', () => {
        if (localStorage.getItem('fara-statistici') === '1') localStorage.removeItem('fara-statistici');
        else { localStorage.setItem('fara-statistici', '1'); localStorage.removeItem('vizitator'); localStorage.removeItem('sesiune'); }
        arata();
    });
    arata();
})();

/* Paragraful despre Google apare doar cât timp există reclame Google pe site. */
window.Revista.publicitateSetari.then(v => {
    const P = window.RevistaReclame, c = P.completeaza(v);
    document.getElementById('reclame-google').hidden = !(c.activ && P.externGata(c) && Object.values(c.pozitii).some(p => p.activ && p.sursa === 'externa' && p.slot));
});
