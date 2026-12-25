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
